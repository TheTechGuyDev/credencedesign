# Credence Design Build website

Static website for credencedesignbuild.ca. No WordPress and no database.

- `content/content.json`: all text, page sections, FAQs, blog posts and contact details
- `static/`: images, fonts, styles, scripts and the contact form handler
- `build.mjs`: turns the content into finished HTML pages in `dist/`

## Build

    node build.mjs

Every push to `main` builds the site and uploads it to `public_html` on credencedesignbuild.ca, and updates the GitHub Pages copy. Uploading never deletes files on the server.

## Contact form

The host has PHP `mail()` switched off, so the form sends through the mailbox `website@credencedesignbuild.ca`. Messages go to the address in the `CONTACT_TO` repository secret, and `SMTP_PASSWORD` holds the mailbox password. The deploy writes them into `config.php` on the server. Never commit `config.php`.

## Phone, address and social links

These stay hidden until they are filled in under `site` in `content/content.json`.
