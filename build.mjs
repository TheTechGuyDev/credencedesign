// Builds the website from content/content.json.
//   node build.mjs            -> dist/    (the live site, uploaded to public_html)
//   node build.mjs --preview  -> preview/ (every page inside one file, for sharing a preview)
import fs from 'node:fs';
import path from 'node:path';

const PREVIEW = process.argv.includes('--preview');
const OUT = PREVIEW ? 'preview' : 'dist';
const data = JSON.parse(fs.readFileSync('content/content.json', 'utf8'));
const { site, pages, faqs, featured, posts } = data;
const services = pages.filter(p => p.parent === 'service');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = n => fs.readFileSync(`icons/${n}.svg`, 'utf8').replace(/<!--.*?-->/gs, '').replace(/class="[^"]*"/, 'class="icon" aria-hidden="true"').replace(/\s+/g, ' ').trim();
const paras = t => [].concat(t).map(x => `<p>${esc(x)}</p>`).join('');

// Image sizes are read from the files so the page never jumps while loading
function size(name) {
  const b = fs.readFileSync(`static/images/${name}.webp`);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
}

let root = '';
const href = slug => PREVIEW ? `#${slug || 'home'}` : (root + (slug ? slug + '/' : '')) || './';
const src = name => `${PREVIEW ? '' : root}images/${name}.webp`;
const img = (name, alt, eager) => { const [w, h] = size(name); return `<img src="${src(name)}" alt="${esc(alt)}" width="${w}" height="${h}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`; };
const isDrawing = n => /plan|elevation/.test(n);
const heading = (s, tag = 'h2') => s.title ? `<div class="head">${`<${tag}>${esc(s.title)}</${tag}>`}${s.text ? `<p>${esc(s.text)}</p>` : ''}</div>` : '';

const blocks = {
  hero: s => `<section class="hero" data-slider>
    <div class="slides">${s.slides.map((n, i) => `<div class="slide${i ? '' : ' on'}">${img(n, '', !i)}</div>`).join('')}</div>
    <div class="wrap hero-text"><h1>${s.title.map(esc).join('<br>')}</h1>
      <ul>${s.services.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="dots"><button type="button" class="pause" aria-label="Pause slideshow">${icon('pause')}${icon('play')}</button>
      ${s.slides.map((_, i) => `<button type="button" class="dot${i ? '' : ' on'}" aria-label="Show photo ${i + 1} of ${s.slides.length}"></button>`).join('')}</div>
  </section>`,

  banner: s => `<section class="banner${s.text ? '' : ' short'}">${img(s.image, '', true)}<div class="wrap"><h1>${esc(s.title)}</h1>${s.text ? `<p>${esc(s.text)}</p>` : ''}</div></section>`,

  mosaic: s => `<section class="section"><div class="wrap mosaic">${s.items.map(x => {
    const card = `<div class="card"><h2>${esc(x.title)}</h2><p>${esc(x.text)}${x.strong ? ` <strong>${esc(x.strong)}</strong>` : ''}</p>${x.link ? `<a class="more" href="${href(x.link)}">See ${esc(pages.find(p => p.slug === x.link).nav)}${icon('chevron-right')}</a>` : ''}</div>`;
    const pic = `<div class="pic${isDrawing(x.image) || x.image.includes('slices') ? ' contain' : ''}">${img(x.image, x.alt)}</div>`;
    return `<div class="col reveal">${x.textFirst ? card + pic : pic + card}</div>`;
  }).join('')}</div></section>`,

  split: s => `<section class="section"><div class="wrap split reveal"><div class="pic contain">${img(s.image, s.alt)}</div>
    <div class="card"><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>${s.link ? `<a class="more" href="${href(s.link)}">See ${esc(s.title)}${icon('chevron-right')}</a>` : ''}</div></div></section>`,

  featured: s => `<section class="section tint"><div class="wrap">${heading(s)}${featured.filter((_, i) => s.only === undefined || i === s.only).map(f => `<article class="feature reveal">
    <div class="pair">${f.images.map(i => `<button type="button" class="zoom" data-full="${src(i.image)}" aria-label="Enlarge photo: ${esc(i.alt)}">${img(i.image, i.alt)}</button>`).join('')}</div>
    <h3>${esc(f.name)}</h3><p>${esc(f.text)}</p></article>`).join('')}</div></section>`,

  mission: s => `<section class="section"><div class="wrap purpose">
    <div class="row reveal"><div class="pic contain">${img(s.mission.image, s.mission.alt)}</div><div><h2>${esc(s.mission.title)}</h2><p>${esc(s.mission.text)}</p></div></div>
    <div class="row flip reveal"><div class="compare" data-compare style="--at:50%">
        ${img(s.vision.render, 'The finished design of the same building')}
        <div class="over">${img(s.vision.drawing, 'Elevation drawings of the building')}</div>
        <span class="tag left">Drawing</span><span class="tag right">Design</span><span class="handle">${icon('chevron-left')}${icon('chevron-right')}</span>
        <input type="range" min="0" max="100" value="50" aria-label="Slide between the drawing and the finished design"></div>
      <div><h2>${esc(s.vision.title)}</h2><p>${esc(s.vision.text)}</p></div></div></div></section>`,

  values: s => `<section class="section"><div class="wrap">${heading(s)}<ul class="values">${s.items.map(v => `<li class="reveal"><span class="chip">${icon(v.icon)}</span><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></li>`).join('')}</ul></div></section>`,

  services: s => `<section class="section"><div class="wrap">${heading(s)}<div class="services">${services.map(p => `<a class="service reveal" href="${href(p.slug)}">${img(p.card.image, '')}
    <span class="front">${icon(p.card.icon)}<span class="name">${esc(p.nav)}</span></span><span class="back"><span class="name">${esc(p.nav)}</span><span class="desc">${esc(p.card.text)}</span></span></a>`).join('')}</div></div></section>`,

  benefits: s => `<section class="section"><div class="wrap split"><div class="reveal"><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p></div>
    <ul class="card benefits reveal">${s.items.map(v => `<li><span class="round">${icon(v.icon)}</span><div><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></div></li>`).join('')}</ul></div></section>`,

  projects: s => `<section class="section"><div class="wrap">${heading(s)}<div class="projects n${s.items.length}">${s.items.map(p => `<button type="button" class="project zoom reveal${isDrawing(p.image) ? ' drawing' : ''}" data-full="${src(p.image)}" aria-label="Enlarge ${esc(p.name)} image">${img(p.image, p.alt)}<span>${esc(p.name)}</span></button>`).join('')}</div></div></section>`,

  process: s => `<section class="section"><div class="wrap">${heading(s)}<ol class="process">${s.items.map((p, i) => `<li class="card reveal"><span class="num">0${i + 1}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('')}</ol></div></section>`,

  statement: s => `<section class="section statement"><div class="wrap reveal"><h2>${esc(s.title)}</h2>${paras(s.text)}</div></section>`,

  gallery: s => `<section class="section"><div class="wrap">${heading(s)}<div class="gallery${s.drawings ? ' drawings' : ''}">${s.items.map(i => `<button type="button" class="zoom reveal" data-full="${src(i.image)}" aria-label="Enlarge: ${esc(i.alt)}">${img(i.image, i.alt)}</button>`).join('')}</div></div></section>`,

  posts: () => `<section class="section"><div class="wrap posts">${posts.map(p => `<article class="post-card reveal"><a href="${href(p.slug)}" tabindex="-1" aria-hidden="true">${img(p.image, '')}</a><div><time datetime="${p.date}">${date(p.date)}</time><h2><a href="${href(p.slug)}">${esc(p.title)}</a></h2><p>${esc(p.intro.split(/(?<=\.)\s/).slice(0, 2).join(' '))}</p><a class="more" href="${href(p.slug)}">Read the article${icon('chevron-right')}</a></div></article>`).join('')}</div></section>`,

  faq: s => `<section class="section"><div class="wrap split faq"><div class="reveal"><h2>${esc(s.title)}</h2>${s.text ? `<p>${esc(s.text)}</p>` : ''}</div>
    <div class="reveal">${s.items.map((k, i) => `<details name="faq"${i ? '' : ' open'}><summary>${esc(faqs[k].q)}${icon('chevron-down')}</summary><p>${esc(faqs[k].a)}</p></details>`).join('')}</div></div></section>`,

  contact: s => {
    const rows = [site.phone && ['Phone', `<a href="tel:${esc(site.phone.replace(/[^+\d]/g, ''))}">${esc(site.phone)}</a>`], site.email && ['Email', `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>`], site.address && ['Address', esc(site.address)]].filter(Boolean);
    return `<section class="section"><div class="wrap">${heading(s)}<div class="contact${rows.length || socials() ? '' : ' solo'}">
    ${rows.length || socials() ? `<div><h2>Get in Touch</h2><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>${socials()}</div>` : ''}
    <form class="card" action="${PREVIEW ? '#' : root + 'contact.php'}" method="post" data-contact${PREVIEW ? ' data-preview' : ''}>
      <div class="two"><label for="c-name">Full name<input id="c-name" name="name" autocomplete="name" required maxlength="100"></label>
      <label for="c-email">Email<input id="c-email" name="email" type="email" autocomplete="email" required maxlength="150"></label></div>
      <div class="two"><label for="c-phone">Phone (optional)<input id="c-phone" name="phone" type="tel" autocomplete="tel" maxlength="40"></label>
      <label for="c-service">What do you need?<select id="c-service" name="service">${services.map(p => `<option>${esc(p.nav)}</option>`).join('')}<option>Something else</option></select></label></div>
      <label for="c-message">Message<textarea id="c-message" name="message" rows="6" required maxlength="5000"></textarea></label>
      <label class="trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>
      <button class="btn" type="submit">Send message</button><p class="status" role="status"></p></form></div></div></section>`;
  },

  map: () => PREVIEW ? `<section class="map note"><p>The Google map of ${esc(site.mapQuery)} shows here on the live site.</p></section>`
    : `<section class="map"><iframe title="Map of ${esc(site.mapQuery)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent(site.address || site.mapQuery)}&amp;z=10&amp;output=embed"></iframe></section>`,
};

const date = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const names = { facebook: 'Facebook', twitter: 'X (Twitter)', instagram: 'Instagram', linkedin: 'LinkedIn' };
const socials = () => { const l = Object.entries(site.social).filter(([, u]) => /^https:\/\//.test(u)); return l.length ? `<ul class="social">${l.map(([k, u]) => `<li><a href="${esc(u)}" rel="noopener">${names[k]}</a></li>`).join('')}</ul>` : ''; };

const cta = () => `<section class="cta"><div class="wrap reveal"><h2>${esc(site.cta.title)}</h2><p>${esc(site.cta.text)}</p><a class="btn light" href="${href('contact-us')}">${esc(site.cta.button)}</a></div></section>`;

function header(cur) {
  const on = p => p.slug === cur ? ' aria-current="page"' : '';
  const link = p => `<li><a href="${href(p.slug)}"${on(p)} data-to="${p.slug || 'home'}">${esc(p.nav)}</a></li>`;
  const inServices = services.some(p => p.slug === cur) || cur === 'service';
  return `<a class="skip" href="#main">Skip to content</a><header class="top"><div class="wrap">
    <a class="logo" href="${href('')}" aria-label="${esc(site.name)}, home"><img src="${PREVIEW ? '' : root}images/logo-white.png" alt="" width="443" height="95"></a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${icon('menu')}${icon('x')}</button>
    <nav id="menu" aria-label="Main"><ul>${pages.filter(p => !p.parent && p.slug !== 'contact-us').map(p => p.slug === 'service'
      ? `<li class="has-sub"><button type="button" class="sub-toggle${inServices ? ' active' : ''}" data-services aria-expanded="false" aria-controls="sub">Services${icon('chevron-down')}</button><ul id="sub">${services.map(link).join('')}${link({ ...p, nav: 'All services' })}</ul></li>` : link(p)).join('')}</ul>
      <a class="btn light call" href="${href('contact-us')}" data-to="contact-us">Contact Us${icon('phone')}</a></nav></div></header>`;
}
const footer = () => `<footer><div class="wrap cols"><div><img src="${PREVIEW ? '' : root}images/logo-purple.png" alt="${esc(site.name)}" width="443" height="95" loading="lazy"><p>${esc(site.tagline)}</p>${socials()}</div>
    <div><h2>About Us</h2><ul><li><a href="${href('about')}">Our Story</a></li><li><a href="${href('gallery')}">Gallery</a></li><li><a href="${href('blog')}">Blog</a></li></ul></div>
    <div><h2>Services</h2><ul>${services.map(p => `<li><a href="${href(p.slug)}">${esc(p.nav)}</a></li>`).join('')}</ul></div>
    <div><h2>Help Centre</h2><ul><li><a href="${href('faqs')}">FAQ</a></li><li><a href="${href('contact-us')}">Contact Us</a></li></ul></div></div>
    <div class="wordmark" aria-hidden="true">Credence</div><p class="copy">Copyright © ${new Date().getFullYear()} ${esc(site.name)}</p></footer>
    <button class="to-top" type="button" aria-label="Back to top">${icon('arrow-up')}</button>
    <dialog class="lightbox" aria-label="Photo"><button type="button" class="close" aria-label="Close">${icon('x')}</button><button type="button" class="prev" aria-label="Previous photo">${icon('chevron-left')}</button><img alt=""><button type="button" class="next" aria-label="Next photo">${icon('chevron-right')}</button></dialog>`;

const pageBody = p => p.sections.map(s => blocks[s.type](s)).join('\n') + (p.noCta ? '' : cta());
const postBody = p => `<article class="post"><section class="banner">${img(p.image, '', true)}<div class="wrap"><h1>${esc(p.title)}</h1><p><time datetime="${p.date}">${date(p.date)}</time></p></div></section>
  <div class="wrap prose"><p class="lead">${esc(p.intro)}</p>${p.parts.map((x, i) => `<h2>${i + 1}. ${esc(x.title)}</h2><p>${esc(x.text)}</p><ul><li><strong>Idea:</strong> ${esc(x.idea)}</li><li><strong>Inspiration:</strong> ${esc(x.inspiration)}</li></ul>`).join('')}<p>${esc(p.outro)}</p><a class="more" href="${href('blog')}">Back to the blog${icon('chevron-right')}</a></div></article>${cta()}`;

function doc({ title, description, slug, body, noindex }) {
  const url = `${site.url}/${slug ? slug + '/' : ''}`, r = PREVIEW ? '' : root;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
${PREVIEW ? `<meta name="claude:search" content="Preview of the rebuilt Credence Design Build website: home, services, about, gallery, blog, FAQs and contact pages in one file. Visitors browse the pages with the top menu. Purple and lilac look with building photos and drawings.">` : ''}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#3b3759">
${noindex || PREVIEW ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(site.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${site.url}/images/share.jpg"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'GeneralContractor', name: site.name, url: site.url, image: `${site.url}/images/share.jpg`, ...(site.phone && { telephone: site.phone }), ...(site.email && { email: site.email }), ...(site.address && { address: site.address }) }).replace(/</g, '\\u003c')}</script>`}
<link rel="icon" href="${r}images/favicon.png" type="image/png">
<link rel="preload" href="${r}fonts/sen.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${r}style.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
${header(slug)}
<main id="main" tabindex="-1">${body}</main>
${footer()}
<script src="${r}site.js"></script>
</body>
</html>
`;
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync('static', OUT, { recursive: true });
const write = (f, s) => { fs.mkdirSync(path.dirname(`${OUT}/${f}`), { recursive: true }); fs.writeFileSync(`${OUT}/${f}`, s); };

if (PREVIEW) {
  for (const f of ['.htaccess', 'contact.php', 'config.sample.php']) fs.rmSync(`${OUT}/${f}`, { force: true });
  const all = [...pages.map(p => [p.slug || 'home', pageBody(p), p.title]), ...posts.map(p => [p.slug, postBody(p), p.title])];
  write('index.html', doc({ title: 'Credence Design Build website preview', description: 'Preview', slug: '', body: all.map(([id, b, t], i) => `<div data-page="${id}" data-title="${esc(t)}"${i ? ' hidden' : ''}>${b}</div>`).join('\n') }));
} else {
  for (const p of pages) { root = p.slug ? '../' : ''; write(p.slug ? `${p.slug}/index.html` : 'index.html', doc({ ...p, body: pageBody(p) })); }
  for (const p of posts) { root = '../'; write(`${p.slug}/index.html`, doc({ title: `${p.title} | ${site.name}`, description: p.intro.slice(0, 155), slug: p.slug, body: postBody(p) })); }
  root = process.env.BASE || '/'; // GitHub Pages serves the site from a subfolder
  write('404.html', doc({ title: `Page not found | ${site.name}`, description: 'Page not found', slug: '404', noindex: true, body: `<section class="section statement missing"><div class="wrap"><h1>This page doesn’t exist</h1><p>The link may be old. Start from the home page, or send us a message.</p><a class="btn" href="${root}">Go to the home page</a></div></section>` }));
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...pages, ...posts].map(p => `<url><loc>${site.url}/${p.slug ? p.slug + '/' : ''}</loc></url>`).join('\n')}\n</urlset>\n`);
}
console.log(`Built ${pages.length + posts.length} pages into ${OUT}/`);
