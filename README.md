# Tesli — Coffee & seeds · website

Static site (HTML + CSS + JS, no build step). Vintage roastery look on a modern layout,
day/night themes, 4 languages (EN default, AZ, RU, KA), drink menu, bean shop and a cart
that sends the order to WhatsApp.

## Files
| File | What to edit |
|---|---|
| `js/data.js` | **WhatsApp number**, Instagram, map link, drinks, beans, prices (GEL) |
| `js/i18n.js` | All interface texts in EN / AZ / RU / KA |
| `css/style.css` | Colours (top of file: day `:root`, night `[data-theme="dark"]`), fonts, layout |
| `index.html` | Page structure |
| `css/site-nav.css` | The header, phone bar and "More" sheet, shared by the café page and the shop |
| `shop/` | The online shop: coffee, accessories, courses, subscriptions, offers (see `shop/README.md`) |
| `scripts/build-pages.mjs` | Makes a page for each product and `sitemap.xml`. Run `node scripts/build-pages.mjs` after adding, renaming or repricing a product, then upload the changed files |
| `js/visits.js` | Visitor counting without cookies. Results: admin panel → Visitors |
| `serve.ps1` | Local preview server |

## Supabase + admin panel
- Project: `plcxdfkpgeftnvmeadam` (URL and publishable key in `js/supabase-config.js`).
- Website reads menu, beans, address/hours/WhatsApp from Supabase and saves every order + client there
  (`place_order` function re-checks prices on the server). If Supabase is unreachable, the site falls back to `js/data.js`.
- Admin panel: `admin/index.html` (locally http://localhost:8080/admin/).
  - **First visit** shows "Create the main admin" — only works while no admin exists.
  - **Main admin**: everything, plus Admins and Activity log.
  - **Supporting admin**: only the sections the main admin ticks (Orders, Clients, Menu & beans, Reports & site info).
  - **Staff / barista**: Orders only, can change status, cannot edit order contents.
- Database: `supabase/setup.sql` (whole setup in one file) · history in `supabase/migrations/`.
  Admin account function: `supabase/functions/admin-users/`.
- Keep *Authentication → Sign In / Providers → Allow new users to sign up* **ON** — customers register with Google.
  Admin accounts are created only through the admin panel (`admin-users` function); Google sign-ups become customers, never admins.
- Customers: "Continue with Google" on the site → saved in `customers` (see `HOW-IT-WORKS.md`).
- Old project `cavtpmhwjtfemllegdum` is no longer used.

## Preview locally
```powershell
powershell -ExecutionPolicy Bypass -File tesli-site\serve.ps1
```
Then open http://localhost:8080

## Before going live
- [ ] Replace placeholder WhatsApp number `995500000000` in `js/data.js`
- [ ] Set real prices, address, opening hours, Instagram and Google Maps links
- [ ] Native-speaker proofread of Georgian (ka) and Russian (ru) texts
- [ ] Bean origins/notes are examples — replace with your actual green coffee lots
- [ ] Host it on any static host (GitHub Pages, Netlify, Cloudflare Pages) + a .ge domain
