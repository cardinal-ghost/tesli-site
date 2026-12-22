# Tesli online shop

Fresh roasted specialty coffee from Tesli (Tbilisi), shipped across Georgia.

- **Site:** plain HTML, CSS and JavaScript (`index.html`, `styles.css`, `app.js`). No build step.
- **Database:** Supabase project `tesli` (shared with the café site). Config in `config.js`.
- **Hosting:** Netlify, publishes this folder as-is (`netlify.toml`).

## How it works

| Part | Where |
|---|---|
| Coffees (beans, prices per size, notes in EN/KA) | `public.products` where `kind = 'bean'` and `active` |
| Shipping prices and delivery days per region | `public.shipping_regions` |
| Free-shipping threshold, subscription discount | `public.settings` keys `shop_free_shipping`, `shop_sub_discount` |
| Placing an order | `place_shop_order()` database function. It recomputes every price, discount and shipping fee on the server, so the browser can't change what's charged. |
| Order confirmation page | `get_shop_order(token)`: the link `/#order-<token>` is private to the customer |
| Orders | `public.orders` with `channel = 'shop'` (café orders have `channel = 'cafe'`) |
| Subscriptions | `public.subscriptions`, created automatically from subscription lines |

Order status flow: `new` → `preparing` (roasting and packing) → `ready` (shipped / ready for pickup) → `done` (delivered) or `cancelled`.

## Everyday tasks (Supabase dashboard → Table editor)

- **Add or change a coffee:** add a row in `products` with `kind = bean`, `prices` like `{"250": 42, "1000": 145}`, and names in `name`, `region`, `notes` (`{"en": ..., "ka": ...}`). Set `active = false` to hide it.
- **Change shipping prices:** edit `shipping_regions.fee`, `days_min`, `days_max`.
- **Ship an order:** in `orders`, set `status = ready` and fill in `tracking_no`. The customer sees it on their order page.

## Local preview

Open `index.html` in a browser, or run any static server in this folder.

## Database changes

SQL for the shop lives in `supabase/migrations/`. Apply new changes through the Supabase dashboard (SQL editor) or the Supabase CLI.

## Not built yet

- Card payments (Bank of Georgia / TBC). Today: cash on delivery, cash at pickup, bank transfer.
- Customer sign-in. Today customers follow orders by their private link.
- Order emails/SMS.
- A shop section in the admin panel (orders can be managed in the Supabase table editor meanwhile).
