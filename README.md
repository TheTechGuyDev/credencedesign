# Credence Design Build website

Static website for credencedesignbuild.ca. No WordPress and no database.

- `content/content.json`: all text, page sections, FAQs, blog posts and contact details
- `static/`: images, fonts, styles, scripts and the contact form handler
- `build.mjs`: turns the content into finished HTML pages in `dist/`

## Build

    node build.mjs

Upload everything inside `dist/` to `public_html`. Every push to `main` also updates the GitHub Pages copy.

## Contact form

On the server, copy `config.sample.php` to `config.php` and fill in both addresses. Never commit `config.php`.

## Phone, address and social links

These stay hidden until they are filled in under `site` in `content/content.json`.
