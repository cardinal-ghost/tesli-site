# How the Tesli site works

Three parts talk to one Supabase project (`plcxdfkpgeftnvmeadam`):

```
 Website (index.html)            Admin panel (admin/)            Supabase
 ─────────────────────           ─────────────────────           ───────────────────────────────
 menu, beans, cart       ──read──▶ products, settings
 "Send order"            ──rpc───▶ place_order()  ──writes──▶ orders + clients (+ customer link)
 "Continue with Google"  ──auth──▶ Google ─▶ auth.users ─trigger─▶ customers
 My account / My orders  ──read──▶ own customers row, own orders (RLS)
                                 sign in (email+password) ──▶ admins (role, permissions)
                                 Orders/Clients/Menu/...  ──▶ same tables, filtered by RLS
                                 Add/delete admin         ──▶ Edge Function admin-users
```

## 1. Website
| Function | File | What it does |
|---|---|---|
| Languages | `js/i18n.js`, `applyStrings()` | Every text has a key; switching language swaps texts and remembers the choice. |
| Day / night | `css/style.css` tokens, theme button | Follows the phone/PC setting until the visitor picks one. |
| Menu & beans | `loadRemote()` in `js/app.js` | Reads active products and site settings from Supabase. If offline, uses `js/data.js`. |
| Cart | `addToCart()`, `renderCart()` | Kept in the browser (localStorage) until the order is sent. |
| Send order | form submit → `place_order` | Supabase re-checks every price, saves the order and the client (by phone), returns the order number; then WhatsApp opens with the order text. |
| Google sign-up / sign-in | `initAuth()`, `#google-signin` | See section 3. |
| My account | `#account-drawer` | Shows Google photo/name/email, lets the customer save phone + address, lists their last 10 orders and status. |

## 2. Admin panel (`admin/`)
* Sign-in with email + password. The browser keeps the admin session under its own key (`tesli-admin-auth`), separate from customers.
* **Roles** (table `admins`):
  * **Main** – everything, plus *Admins* and *Activity log*. There must always be at least one active main admin (database blocks removing the last).
  * **Supporting** – only the sections the main admin ticks: Orders, Clients (+ Registered), Menu & beans, Reports & site info.
  * **Staff / barista** – Orders only; can change status, not the order contents (blocked by a database trigger).
* Sections: Dashboard (sales report), Orders (live updates), Clients, Registered (Google customers), Menu & beans, Site info, Admins, Activity log, My account.
* Creating/deleting admin logins needs the secret service key, so it runs in the Edge Function `supabase/functions/admin-users` — never in the browser.

## 3. Google registration — step by step
1. Visitor clicks **Continue with Google** → `supabase.auth.signInWithOAuth({ provider: 'google' })`.
2. The site first checks Supabase accepts Google; if not, it shows a friendly message instead of an error page.
3. Google asks the visitor to pick an account and agree; Google returns to Supabase, Supabase returns to the site with a session.
4. Supabase creates the user in `auth.users`. The trigger `private.handle_new_auth_user` immediately copies **email, name, photo, provider** into `public.customers`.
5. Every later sign-in updates `last_sign_in_at` (trigger `handle_auth_user_signin`).
6. The customer can add **phone** and **address**; these prefill the order form.
7. When a signed-in customer orders, `place_order` saves `orders.customer_id` and links the customer to their `clients` record, so admins see one history.

## 4. Security (Row Level Security)
| Who | Can see | Can change |
|---|---|---|
| Visitor (not signed in) | active menu, site info | only by sending an order through `place_order` |
| Google customer | own profile, own orders | own name, phone, address, language — not email, links or other people |
| Staff | orders | order status |
| Supporting admin | the sections given | the sections given |
| Main admin | everything | everything (deletes are permanent) |

Tested with fake users inside a rolled-back transaction: customers only see themselves, can't change email, can't see other customers' orders; staff can't see customers.

## 5. One-time setup still needed for Google
Needs access to the Supabase dashboard of project `plcxdfkpgeftnvmeadam`.
1. **Google Cloud Console** → new project "Tesli" → *Google Auth Platform / OAuth consent screen*: External, app name *Tesli*, support email, logo optional.
2. *Clients → Create client → Web application*:
   * Authorized JavaScript origins: `http://localhost:8080` and later your real domain.
   * Authorized redirect URI: `https://plcxdfkpgeftnvmeadam.supabase.co/auth/v1/callback`
3. Copy the **Client ID** and **Client secret**.
4. **Supabase** → Authentication → Sign In / Providers → **Google** → enable, paste both, save.
5. **Supabase** → Authentication → URL Configuration → Site URL = your real domain; Redirect URLs: add `http://localhost:8080/**` and `https://your-domain/**`.
6. Before launch: publish the Google consent screen and add a privacy-policy page link.
