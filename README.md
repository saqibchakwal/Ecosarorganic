# ECOSAR — Cold-Pressed Mustard Oil Website

A fast, mobile-first, build-free e-commerce site (plain HTML, CSS, JavaScript). Open `index.html`
or deploy the folder to any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages, cPanel).

## Folder structure

```
index.html shop.html product.html story.html process.html recipes.html recipe.html
reviews.html faq.html contact.html cart.html policy.html
css/styles.css      design system (colours, type, components)
js/config.js        ALL owner-editable content: prices, stock, contacts, delivery, FAQs, videos, recipes, reviews
js/app.js           header/footer, cart, checkout, modals, video player, search, page sections
robots.txt sitemap.xml  .env.example
```

## Quick start

1. Open `js/config.js` and fill in: `contact.whatsapp` (digits only, e.g. `923001234567`), phone, email,
   address, social URLs, real prices (set `priceConfirmed: true`), delivery rules, and real FAQ answers.
2. Add real assets in `assets/` and point to them (`products[].images`, `images.hero`, `process[].img`,
   `recipes[].img`, `videos[]`, `social.posts`). Use WebP/AVIF, with videos on YouTube or optimised MP4.
3. Preview locally: `python3 -m http.server 8000` then open http://localhost:8000
4. When ready to launch set `demoMode: false`. This hides every demo badge, demo review, placeholder
   video slot and unconfirmed FAQ/comparison claim.
5. Replace `YOUR-DOMAIN.com` in `sitemap.xml`, `robots.txt` and the `<link rel="canonical">` tags
   (or set `siteUrl` in config.js, which updates canonical and Organization data via JavaScript).

## What works now vs. what needs a backend

| Feature | Status |
|---|---|
| Product catalogue, prices, stock, bundles (auto-calculated savings) | Works — edit `config.js` |
| Cart (persists in the browser), quantities, subtotal, delivery rules, total | Works |
| Checkout validation (PK mobile format, address, city, etc.) | Works |
| WhatsApp order handoff with full prefilled summary | Works once `contact.whatsapp` is set. Opening WhatsApp is NOT treated as a confirmed order |
| Website order submission, order reference, duplicate-submit protection | Works **only when `orderEndpoint` is set**. Without it the site clearly says the order was NOT placed. It never fakes success |
| Review and contact forms | Same: need `reviewEndpoint` / `contactEndpoint`, otherwise a WhatsApp fallback is offered |
| Videos (YouTube-nocookie, MP4, 9:16 and 16:9, lazy modal, fallback, no autoplay with sound) | Works; slots are placeholders until real videos are added |
| Product pages, quick view, search, FAQ accordion, recipes, SEO tags, sitemap | Works |
| Online payments, order database, owner login dashboard, email/SMS notifications | **Not built** — they need a server and provider accounts (see below) |

## Owner management (current workflow)

Because there is no server yet, the "admin panel" is `js/config.js`:

- **Prices / stock / descriptions / images:** edit `products[]`.
- **Bundles & promotions:** edit `bundles[]` (savings appear only if the bundle is cheaper than the items).
- **Reviews:** add approved items to `reviews[]` (genuine, consented only). Reject = don't add; remove = delete the entry.
- **FAQs, videos, recipes, delivery, contacts, announcement bar:** edit the matching section.

For a real login dashboard, orders database and notifications, the recommended next step is to move to
Next.js + a database (e.g. Supabase/Postgres) + auth, keeping `config.js` as the seed data. Keep secrets in
environment variables (see `.env.example`); never put keys in `config.js` or `app.js`.

## Order endpoint contract

`POST` JSON to `orderEndpoint`:
`{ ref, customer:{name,phone,address,city,area,notes,payment}, items:[{id,name,size,qty,unitPrice}], subtotal, delivery, total, currency:"PKR", createdAt }`
Respond with any 2xx status on success. Easiest options: a small serverless function, Make/Zapier webhook,
or a form service that emails/stores submissions. Always recalculate prices server-side before accepting payment.

## Launch checklist (items still needed from the business)

- [ ] Real logo and bottle photos for all four sizes; hero, field, process and kitchen photography
- [ ] Confirmed prices, stock, bundle contents and delivery charges/areas/timelines
- [ ] WhatsApp number, phone, email, address, social profile URLs
- [ ] The actual seed sourcing and cold-press process wording (then `processConfirmed: true`)
- [ ] Real FAQ answers (COD, delivery, returns, damaged parcels, best-before) and policy pages
- [ ] Real videos (YouTube IDs or MP4 + poster) and customer reviews with consent
- [ ] Tested recipes with photos
- [ ] Order endpoint (and payment provider, if online payment is wanted)
- [ ] Domain, HTTPS, Google Search Console, Lighthouse run on the live site (not yet measured)

## Notes on claims

The site avoids unverified claims (organic, unrefined, chemical-free, health benefits, certifications, review
counts). Keep it that way: only add a claim to `config.js` if you can evidence it.
