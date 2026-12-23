// Turns the content into web pages. Used by build.mjs to make the live site and
// by the admin to show a true preview, so it must not use any Node features.

export const slugOk = s => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) && s.length <= 90 && !['admin', 'images', 'fonts', 'content', 'cgi-bin', '404'].includes(s);
export const imageOk = n => /^[a-z0-9][a-z0-9-]{0,80}(\.(png|jpg|webp))?$/.test(n);
export const imageFile = n => n.includes('.') ? n : `${n}.webp`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shown = list => (list || []).filter(x => x && !x.hidden);
const lines = v => [].concat(v ?? []).filter(x => String(x).trim());

// assets: { icons: {name: svg}, images: {name: [width, height]} }
// opts:   { root: path to the site root, imageUrl: name => url, preview: true inside the admin }
export function createSite(data, assets, opts = {}) {
  const { site, faqs } = data;
  const pages = shown(data.pages), posts = shown(data.posts), featured = data.featured || [];
  const services = pages.filter(p => p.parent === 'service');
  const show = { phone: true, email: true, address: true, social: true, map: true, ...site.show };
  let root = opts.root ?? '';

  const icon = n => assets.icons[n] || '';
  const href = slug => (root + (slug ? slug + '/' : '')) || './';
  const page = slug => pages.find(p => p.slug === slug);
  const target = slug => pages.some(p => p.slug === slug) || posts.some(p => p.slug === slug);
  const src = n => opts.imageUrl ? opts.imageUrl(n) : `${root}images/${imageFile(n)}`;
  const img = (n, alt, eager) => {
    const size = n && imageOk(n) && assets.images[n];
    if (!size) return '';
    return `<img src="${esc(src(n))}" alt="${esc(alt)}" width="${size[0]}" height="${size[1]}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  };
  const whole = x => x.whole ?? /plan|elevation|slices/.test(x.image || '');
  const paras = t => lines(t).map(x => `<p>${esc(x)}</p>`).join('');
  const heading = s => s.title || s.text ? `<div class="head">${s.title ? `<h2>${esc(s.title)}</h2>` : ''}${s.text ? `<p>${esc(s.text)}</p>` : ''}</div>` : '';
  const more = x => x.link && target(x.link) ? `<a class="more" href="${href(x.link)}">${esc(x.linkText || `See ${page(x.link)?.nav || 'more'}`)}${icon('chevron-right')}</a>` : '';
  const date = d => { const t = new Date(d + 'T12:00:00Z'); return isNaN(t) ? '' : t.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }); };
  const zoom = (x, cls, inner, label) => `<button type="button" class="zoom${cls}" data-full="${esc(src(x.image))}" aria-label="${esc(label)}">${inner}</button>`;

  const names = { facebook: 'Facebook', twitter: 'X (Twitter)', instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube', tiktok: 'TikTok' };
  const socials = () => {
    const l = show.social ? Object.entries(site.social || {}).filter(([k, u]) => names[k] && /^https:\/\//.test(u)) : [];
    return l.length ? `<ul class="social">${l.map(([k, u]) => `<li><a href="${esc(u)}" rel="noopener">${names[k]}</a></li>`).join('')}</ul>` : '';
  };
  const contactRows = () => [
    show.phone && site.phone && ['Phone', `<a href="tel:${esc(site.phone.replace(/[^+\d]/g, ''))}">${esc(site.phone)}</a>`],
    show.email && site.email && ['Email', `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>`],
    show.address && site.address && ['Address', esc(site.address)],
  ].filter(Boolean);

  const blocks = {
    hero: s => `<section class="hero" data-slider>
    <div class="slides">${lines(s.slides).map((n, i) => `<div class="slide${i ? '' : ' on'}">${img(n, '', !i)}</div>`).join('')}</div>
    <div class="wrap hero-text"><h1>${lines(s.title).map(esc).join('<br>')}</h1>
      ${lines(s.services).length ? `<ul>${lines(s.services).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>
    ${lines(s.slides).length > 1 ? `<div class="dots"><button type="button" class="pause" aria-label="Pause slideshow">${icon('pause')}${icon('play')}</button>
      ${lines(s.slides).map((_, i, a) => `<button type="button" class="dot${i ? '' : ' on'}" aria-label="Show photo ${i + 1} of ${a.length}"></button>`).join('')}</div>` : ''}
  </section>`,

    banner: s => `<section class="banner${s.text ? '' : ' short'}">${img(s.image, '', true)}<div class="wrap"><h1>${esc(s.title)}</h1>${s.text ? `<p>${esc(s.text)}</p>` : ''}</div></section>`,

    mosaic: s => `<section class="section"><div class="wrap mosaic">${shown(s.items).map(x => {
      const card = `<div class="card"><h2>${esc(x.title)}</h2><p>${esc(x.text)}${x.strong ? ` <strong>${esc(x.strong)}</strong>` : ''}</p>${more(x)}</div>`;
      const pic = `<div class="pic${whole(x) ? ' contain' : ''}">${img(x.image, x.alt)}</div>`;
      return `<div class="col reveal">${x.textFirst ? card + pic : pic + card}</div>`;
    }).join('')}</div></section>`,

    split: s => `<section class="section"><div class="wrap split reveal"><div class="pic${whole(s) ? ' contain' : ''}">${img(s.image, s.alt)}</div>
    <div class="card"><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p>${more(s)}</div></div></section>`,

    featured: s => `<section class="section tint"><div class="wrap">${heading(s)}${featured.filter((f, i) => !f.hidden && (s.only === undefined || s.only === '' || i === Number(s.only))).map(f => `<article class="feature reveal">
    <div class="pair">${shown(f.images).map(i => zoom(i, '', img(i.image, i.alt), `Enlarge photo: ${i.alt || f.name}`)).join('')}</div>
    <h3>${esc(f.name)}</h3><p>${esc(f.text)}</p></article>`).join('')}</div></section>`,

    mission: s => `<section class="section"><div class="wrap purpose">
    <div class="row reveal"><div class="pic contain">${img(s.mission.image, s.mission.alt)}</div><div><h2>${esc(s.mission.title)}</h2><p>${esc(s.mission.text)}</p></div></div>
    <div class="row flip reveal"><div class="compare" data-compare style="--at:50%">
        ${img(s.vision.render, 'The finished design of the same building')}
        <div class="over">${img(s.vision.drawing, 'Elevation drawings of the building')}</div>
        <span class="tag left">Drawing</span><span class="tag right">Design</span><span class="handle">${icon('chevron-left')}${icon('chevron-right')}</span>
        <input type="range" min="0" max="100" value="50" aria-label="Slide between the drawing and the finished design"></div>
      <div><h2>${esc(s.vision.title)}</h2><p>${esc(s.vision.text)}</p></div></div></div></section>`,

    values: s => `<section class="section"><div class="wrap">${heading(s)}<ul class="values">${shown(s.items).map(v => `<li class="reveal"><span class="chip">${icon(v.icon)}</span><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></li>`).join('')}</ul></div></section>`,

    services: s => `<section class="section"><div class="wrap">${heading(s)}<div class="services">${services.filter(p => p.card).map(p => `<a class="service reveal" href="${href(p.slug)}">${img(p.card.image, '')}
    <span class="front">${icon(p.card.icon)}<span class="name">${esc(p.nav)}</span></span><span class="back"><span class="name">${esc(p.nav)}</span><span class="desc">${esc(p.card.text)}</span></span></a>`).join('')}</div></div></section>`,

    benefits: s => `<section class="section"><div class="wrap split"><div class="reveal"><h2>${esc(s.title)}</h2><p>${esc(s.text)}</p></div>
    <ul class="card benefits reveal">${shown(s.items).map(v => `<li><span class="round">${icon(v.icon)}</span><div><h3>${esc(v.title)}</h3><p>${esc(v.text)}</p></div></li>`).join('')}</ul></div></section>`,

    projects: s => { const items = shown(s.items); return `<section class="section"><div class="wrap">${heading(s)}<div class="projects n${items.length}">${items.map(p => zoom(p, ` project reveal${whole(p) ? ' drawing' : ''}`, `${img(p.image, p.alt)}<span>${esc(p.name)}</span>`, `Enlarge ${p.name} image`)).join('')}</div></div></section>`; },

    process: s => `<section class="section"><div class="wrap">${heading(s)}<ol class="process">${shown(s.items).map((p, i) => `<li class="card reveal"><span class="num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></li>`).join('')}</ol></div></section>`,

    statement: s => `<section class="section statement"><div class="wrap reveal">${s.title ? `<h2>${esc(s.title)}</h2>` : ''}${paras(s.text)}</div></section>`,

    gallery: s => `<section class="section"><div class="wrap">${heading(s)}<div class="gallery${s.drawings ? ' drawings' : ''}">${shown(s.items).map(i => zoom(i, ' reveal', img(i.image, i.alt), `Enlarge: ${i.alt || 'photo'}`)).join('')}</div></div></section>`,

    posts: () => `<section class="section"><div class="wrap posts">${[...posts].sort((a, b) => String(b.date).localeCompare(String(a.date))).map(p => `<article class="post-card reveal"><a href="${href(p.slug)}" tabindex="-1" aria-hidden="true">${img(p.image, '')}</a><div><time datetime="${esc(p.date)}">${date(p.date)}</time><h2><a href="${href(p.slug)}">${esc(p.title)}</a></h2><p>${esc(String(p.intro || '').split(/(?<=\.)\s/).slice(0, 2).join(' '))}</p><a class="more" href="${href(p.slug)}">Read the article${icon('chevron-right')}</a></div></article>`).join('') || '<p>New articles will appear here.</p>'}</div></section>`,

    faq: s => `<section class="section"><div class="wrap split faq"><div class="reveal"><h2>${esc(s.title)}</h2>${s.text ? `<p>${esc(s.text)}</p>` : ''}</div>
    <div class="reveal">${lines(s.items).filter(k => faqs[k]).map((k, i) => `<details name="faq"${i ? '' : ' open'}><summary>${esc(faqs[k].q)}${icon('chevron-down')}</summary><p>${esc(faqs[k].a)}</p></details>`).join('')}</div></div></section>`,

    contact: s => {
      const rows = contactRows(), soc = socials(), f = { name: 'Full name', email: 'Email', phone: 'Phone (optional)', service: 'What do you need?', other: 'Something else', message: 'Message', button: 'Send message', ...s.form };
      return `<section class="section"><div class="wrap">${heading(s)}<div class="contact${rows.length || soc ? '' : ' solo'}">
    ${rows.length || soc ? `<div><h2>${esc(s.details || 'Get in Touch')}</h2><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>${soc}</div>` : ''}
    <form class="card" action="${root}contact.php" method="post" data-contact>
      <div class="two"><label for="c-name">${esc(f.name)}<input id="c-name" name="name" autocomplete="name" required maxlength="100"></label>
      <label for="c-email">${esc(f.email)}<input id="c-email" name="email" type="email" autocomplete="email" required maxlength="150"></label></div>
      <div class="two"><label for="c-phone">${esc(f.phone)}<input id="c-phone" name="phone" type="tel" autocomplete="tel" maxlength="40"></label>
      <label for="c-service">${esc(f.service)}<select id="c-service" name="service">${services.map(p => `<option>${esc(p.nav)}</option>`).join('')}<option>${esc(f.other)}</option></select></label></div>
      <label for="c-message">${esc(f.message)}<textarea id="c-message" name="message" rows="6" required maxlength="5000"></textarea></label>
      <label class="trap" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label>
      <button class="btn" type="submit">${esc(f.button)}</button><p class="status" role="status"></p></form></div></div></section>`;
    },

    map: () => !show.map ? '' : opts.preview ? '<section class="map note"><p>The Google map shows here on the live site.</p></section>'
      : `<section class="map"><iframe title="Map of ${esc(site.mapQuery)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${encodeURIComponent((show.address && site.address) || site.mapQuery)}&amp;z=10&amp;output=embed"></iframe></section>`,
  };

  const logo = (n, alt, lazy) => { const [w, h] = assets.images[n] || [443, 95]; return `<img src="${esc(src(n))}" alt="${esc(alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''}>`; };
  const cta = () => site.cta.hidden || !page('contact-us') ? '' : `<section class="cta"><div class="wrap reveal"><h2>${esc(site.cta.title)}</h2><p>${esc(site.cta.text)}</p><a class="btn light" href="${href('contact-us')}">${esc(site.cta.button)}</a></div></section>`;

  function header(cur) {
    const link = p => `<li><a href="${href(p.slug)}"${p.slug === cur ? ' aria-current="page"' : ''}>${esc(p.label || p.nav)}</a></li>`;
    const inServices = services.some(p => p.slug === cur) || cur === 'service';
    const contact = page('contact-us');
    return `<a class="skip" href="#main">Skip to content</a><header class="top"><div class="wrap">
    <a class="logo" href="${href('')}" aria-label="${esc(site.name)}, home">${logo(site.logoLight, '')}</a>
    <button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu">${icon('menu')}${icon('x')}</button>
    <nav id="menu" aria-label="Main"><ul>${pages.filter(p => !p.parent && !p.noMenu && p.slug !== 'contact-us').map(p => p.slug === 'service' && services.length
      ? `<li class="has-sub"><button type="button" class="sub-toggle${inServices ? ' active' : ''}" aria-expanded="false" aria-controls="sub">${esc(p.nav)}${icon('chevron-down')}</button><ul id="sub">${services.filter(x => !x.noMenu).map(link).join('')}${link({ ...p, label: site.allServices || 'All services' })}</ul></li>` : link(p)).join('')}</ul>
      ${contact ? `<a class="btn light call" href="${href('contact-us')}">${esc(contact.nav)}${icon('phone')}</a>` : ''}</nav></div></header>`;
  }
  const footer = () => `<footer><div class="wrap cols"><div>${logo(site.logoDark, site.name, true)}<p>${esc(site.tagline)}</p>${site.footer.contact ? contactRows().map(([, v]) => `<p>${v}</p>`).join('') : ''}${socials()}</div>
    ${shown(site.footer.columns).map(c => `<div><h2>${esc(c.title)}</h2><ul>${shown(c.links).filter(l => target(l.page)).map(l => `<li><a href="${href(l.page)}">${esc(l.label)}</a></li>`).join('')}</ul></div>`).join('')}</div>
    ${site.footer.wordmark ? `<div class="wordmark" aria-hidden="true">${esc(site.footer.wordmark)}</div>` : ''}<p class="copy">${esc(site.footer.copyright.replace('{year}', new Date().getFullYear()))}</p></footer>
    <button class="to-top" type="button" aria-label="Back to top">${icon('arrow-up')}</button>
    <dialog class="lightbox" aria-label="Photo"><button type="button" class="close" aria-label="Close">${icon('x')}</button><button type="button" class="prev" aria-label="Previous photo">${icon('chevron-left')}</button><img alt=""><button type="button" class="next" aria-label="Next photo">${icon('chevron-right')}</button></dialog>`;

  const mark = (html, i) => opts.preview ? html.replace('<section', `<section data-s="${i}"`) : html;
  const pageBody = p => (p.sections || []).map((s, i) => s.hidden || !blocks[s.type] ? '' : mark(blocks[s.type](s), i)).join('\n') + (p.noCta ? '' : cta());
  const postBody = p => `<article class="post"><section class="banner">${img(p.image, '', true)}<div class="wrap"><h1>${esc(p.title)}</h1><p><time datetime="${esc(p.date)}">${date(p.date)}</time></p></div></section>
  <div class="wrap prose"><p class="lead">${esc(p.intro)}</p>${shown(p.parts).map((x, i) => `<h2>${p.numbered === false ? '' : `${i + 1}. `}${esc(x.title)}</h2>${paras(x.text)}${x.idea || x.inspiration ? `<ul>${x.idea ? `<li><strong>Idea:</strong> ${esc(x.idea)}</li>` : ''}${x.inspiration ? `<li><strong>Inspiration:</strong> ${esc(x.inspiration)}</li>` : ''}</ul>` : ''}`).join('')}${paras(p.outro)}<a class="more" href="${href('blog')}">Back to the blog${icon('chevron-right')}</a></div></article>${cta()}`;

  const colour = Object.entries({ purple: '--purple', navy: '--navy', lilac: '--lilac', violet: '--violet', sun: '--sun' }).filter(([k]) => /^#[0-9a-f]{6}$/i.test(site.colors?.[k] || '')).map(([k, v]) => `${v}:${site.colors[k]}`).join(';');
  const share = `${site.url}/images/${imageFile(site.share)}`;

  function doc({ title, description, slug, body, noindex }) {
    const url = `${site.url}/${slug ? slug + '/' : ''}`;
    const org = { '@context': 'https://schema.org', '@type': 'GeneralContractor', name: site.name, url: site.url, image: share, ...(show.phone && site.phone && { telephone: site.phone }), ...(show.email && site.email && { email: site.email }), ...(show.address && site.address && { address: site.address }) };
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="${esc(site.colors?.purple || '#3b3759')}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(site.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(share)}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(org).replace(/</g, '\\u003c')}</script>`}
<link rel="icon" href="${esc(src(site.icon))}">
<link rel="preload" href="${root}fonts/sen.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}style.css">
${colour ? `<style>:root{${colour}}</style>\n` : ''}${opts.preview ? '' : `<script>document.documentElement.classList.add('js')</script>\n`}</head>
<body>
${header(slug)}
<main id="main" tabindex="-1">${body}</main>
${footer()}
${opts.preview ? '' : `<script src="${root}site.js"></script>\n`}</body>
</html>
`;
  }

  return {
    pages, posts,
    page(slug) {
      if (opts.root === undefined) root = slug ? '../' : '';
      const p = page(slug), post = posts.find(x => x.slug === slug);
      if (p) return doc({ ...p, body: pageBody(p) });
      if (post) return doc({ title: `${post.title} | ${site.name}`, description: post.description || String(post.intro || '').slice(0, 155), slug, body: postBody(post) });
      return this.missing(root || '/');
    },
    missing(base) {
      root = base;
      const m = site.missing;
      return doc({ title: `Page not found | ${site.name}`, description: 'Page not found', slug: '404', noindex: true, body: `<section class="section statement missing"><div class="wrap"><h1>${esc(m.title)}</h1><p>${esc(m.text)}</p><a class="btn" href="${href('')}">${esc(m.button)}</a></div></section>` });
    },
  };
}
