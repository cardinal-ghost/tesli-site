(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;

  /* ---------- safe storage ---------- */
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- state ---------- */
  let lang = store.get("tesli-lang");
  if (!CONFIG.languages.includes(lang)) lang = CONFIG.defaultLang;

  let cart = [];
  try { cart = JSON.parse(store.get("tesli-cart") || "[]"); } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];

  let filter = "all";

  const LOCALES = { en: "en-GB", az: "az-Latn-AZ", ru: "ru-RU", ka: "ka-GE" };
  // Chrome has no Azerbaijani month names and would print "2026 M12 23"
  const AZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
  const longDate = (d) => lang === "az" ? `${d.getDate()} ${AZ_MONTHS[d.getMonth()]} ${d.getFullYear()}`
    : d.toLocaleDateString(LOCALES[lang] || "en-GB", { day: "numeric", month: "long", year: "numeric" });
  // texts that the admin panel can change (address, hours) override the built-in ones
  const REMOTE_TEXT = {};
  const t = (k) => (REMOTE_TEXT[k] && (REMOTE_TEXT[k][lang] || REMOTE_TEXT[k].en)) ||
    (STRINGS[lang] && STRINGS[lang][k]) || STRINGS.en[k] || k;

  /* Supabase client (site still works from js/data.js if it can't connect) */
  const sb = (window.supabase && window.TESLI_SUPABASE)
    ? window.supabase.createClient(window.TESLI_SUPABASE.url, window.TESLI_SUPABASE.key, {
        auth: { persistSession: true, detectSessionInUrl: true, storageKey: "tesli-customer-auth" }
      })
    : null;
  const loc = (obj) => (obj && (obj[lang] || obj.en)) || "";
  const money = (n) => `${n} ${CONFIG.currency}`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sizeLabel = (g) => (g >= 1000 ? `${g / 1000} ${t("unit_kg")}` : `${g} ${t("unit_g")}`);

  /* ==========================================================
     THEME — follows system until the visitor picks one
     ========================================================== */
  const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const effectiveTheme = () => root.getAttribute("data-theme") || (mq && mq.matches ? "dark" : "light");

  function syncThemeUI() {
    const dark = effectiveTheme() === "dark";
    root.classList.toggle("is-dark", dark);
    $("#theme-toggle").setAttribute("aria-label", t(dark ? "theme_to_light" : "theme_to_dark"));
    $("#theme-toggle").title = t(dark ? "theme_to_light" : "theme_to_dark");
  }
  $("#theme-toggle").addEventListener("click", () => {
    const next = effectiveTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    store.set("tesli-theme", next);
    syncThemeUI();
  });
  if (mq) {
    const onChange = () => { if (!store.get("tesli-theme")) syncThemeUI(); };
    mq.addEventListener ? mq.addEventListener("change", onChange) : mq.addListener(onChange);
  }

  /* ==========================================================
     LANGUAGE
     ========================================================== */
  function applyStrings() {
    root.lang = lang;
    $$("[data-i18n]").forEach((el) => {
      const val = t(el.dataset.i18n);
      if (val.includes("<")) el.innerHTML = val; else el.textContent = val;
    });
    $$("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
    $("#lang-select").value = lang;
    $("#today-date").textContent = longDate(new Date());
    syncThemeUI();
  }

  function setLang(l) {
    lang = l;
    store.set("tesli-lang", l);
    applyStrings();
    renderMenu();
    renderBeans();
    renderCart();
    if (session) loadMyOrders();
  }
  $("#lang-select").addEventListener("change", (e) => setLang(e.target.value));

  /* ==========================================================
     MENU (drinks)
     ========================================================== */
  function renderMenu() {
    $("#menu-list").innerHTML = DRINKS.map((d) => `
      <li class="menu-item" data-tag="${d.tag}" ${filter !== "all" && d.tag !== filter ? "hidden" : ""}>
        <div class="menu-row">
          <span class="menu-name">${esc(loc(d.name))}</span>
          <span class="menu-dots" aria-hidden="true"></span>
          <span class="menu-price">${money(d.price)}</span>
        </div>
        <p class="menu-desc">${esc(loc(d.desc))}</p>
        <button class="add-btn" type="button" data-add-drink="${d.id}">${esc(t("add"))}</button>
      </li>`).join("");
  }

  $("#menu-filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    filter = btn.dataset.filter;
    $$(".chip").forEach((c) => c.classList.toggle("is-on", c === btn));
    renderMenu();
  });

  $("#menu-list").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add-drink]");
    if (!btn) return;
    addToCart({ type: "drink", id: btn.dataset.addDrink });
    btn.textContent = t("added");
    btn.classList.add("done");
    setTimeout(() => { btn.textContent = t("add"); btn.classList.remove("done"); }, 1400);
  });

  /* ==========================================================
     BEANS
     ========================================================== */
  function renderBeans() {
    $("#bean-grid").innerHTML = BEANS.map((b) => {
      const sizes = Object.keys(b.prices).map(Number);
      const meter = [1, 2, 3, 4].map((i) => `<i class="${i <= b.roast ? "on" : ""}"></i>`).join("");
      return `
      <article class="bean-card reveal in" data-bean="${b.id}">
        <div class="bean-top" style="--tone:${b.tone}">
          <div class="bean-no">No. ${b.no}</div>
          <h3 class="bean-name">${esc(loc(b.country))}</h3>
          <div class="bean-region">${esc(loc(b.region))}</div>
        </div>
        <div class="bean-body">
          <dl class="bean-specs">
            <dt>${esc(t("label_process"))}</dt><dd>${esc(t("process_" + b.process))}</dd>
            <dt>${esc(t("label_roast"))}</dt><dd>${esc(t("roast_" + b.roast))}<span class="roast-meter" aria-hidden="true">${meter}</span></dd>
          </dl>
          <div class="notes" aria-label="${esc(t("label_notes"))}">${(loc(b.notes) || []).map((n) => `<span class="note">${esc(n)}</span>`).join("")}</div>
          <div class="bean-buy">
            <span class="bean-price">${money(b.prices[sizes[0]])}<small> / ${sizeLabel(sizes[0])}</small></span>
            <a class="btn btn-primary" href="shop/#p-${encodeURIComponent(b.id)}">${esc(t("buy_in_shop"))}</a>
          </div>
        </div>
      </article>`;
    }).join("");
    renderBeanRing();
  }

  /* ---------- Bean ring (Warp Carousel): one card per bean, price of a 250 g bag ---------- */
  let beanRing = null;
  const mixHex = (a, b, t) => {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = p(a), B = p(b);
    return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  };
  // 6 x 7 mesh: green-black panelling, the bean's own colour through the middle, a gold lamp lower right
  function beanMesh(tone) {
    const out = [];
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 6; i++) {
        const toneW = Math.max(0, 1 - Math.hypot(i - 2.2, j - 3) / 3.6);
        const goldW = Math.max(0, 1 - Math.hypot(i - 4.6, j - 5.4) / 2.4);
        let c = mixHex("#0c1611", tone, Math.min(1, toneW * 1.15));
        c = mixHex(c, "#d6ad62", goldW * 0.75);
        out.push(c);
      }
    return out;
  }
  function renderBeanRing() {
    const host = $("#bean-ring");
    if (!host || !window.WarpCarousel || !BEANS.length) return;
    const cards = BEANS.map((b) => {
      const sizes = Object.keys(b.prices).map(Number).sort((x, y) => x - y);
      const size = sizes.includes(250) ? 250 : sizes[0];
      return {
        title: `${loc(b.country)}\n${loc(b.region)}`,
        value: String(b.prices[size]),
        unit: CONFIG.currency,
        footer: `${sizeLabel(size)}, ${t("process_" + b.process).toLowerCase()}`,
        detail: "slider",
        level: ((Math.min(4, Math.max(1, b.roast)) - 0.5) / 4) * 100,
        labels: [t("roast_1"), t("roast_4")],
        numeral: ["#fbf1da", "#d9b46a"],
        accent: "#e8c98a",
        glow: mixHex(b.tone || "#8a5a2b", "#d6ad62", 0.35),
        mesh: beanMesh(b.tone || "#8a5a2b"),
      };
    });
    const opts = {
      cards,
      background: getComputedStyle(document.body).backgroundColor,
      font: '"Bodoni Moda", "Noto Serif Georgian", Georgia, serif',
      ariaLabel: t("ring_label"),
      interval: 4.5,
    };
    if (beanRing) beanRing.update(opts);
    else beanRing = WarpCarousel.mount(host, opts);
  }
  // the stage colour follows the page in day and night
  new MutationObserver(() => setTimeout(renderBeanRing, 520)).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  if (mq) mq.addEventListener && mq.addEventListener("change", () => setTimeout(renderBeanRing, 520));

  /* ==========================================================
     CART
     ========================================================== */
  const keyOf = (it) => it.type === "drink" ? `d:${it.id}` : `b:${it.id}:${it.size}:${it.grind}`;

  function describe(it) {
    if (it.type === "drink") {
      const d = DRINKS.find((x) => x.id === it.id);
      if (!d) return null;
      return { name: loc(d.name), meta: "", unit: d.price };
    }
    const b = BEANS.find((x) => x.id === it.id);
    if (!b || !b.prices[it.size]) return null;
    return {
      name: `${loc(b.country)} · ${loc(b.region)}`,
      meta: `${sizeLabel(it.size)} · ${t("grind_" + it.grind)}`,
      unit: b.prices[it.size]
    };
  }

  function saveCart() { store.set("tesli-cart", JSON.stringify(cart)); }

  function addToCart(item) {
    const k = keyOf(item);
    const found = cart.find((c) => keyOf(c) === k);
    if (found) found.qty += 1; else cart.push({ ...item, qty: 1 });
    saveCart();
    renderCart();
    const badge = $("#cart-count");
    badge.classList.remove("bump"); void badge.offsetWidth; badge.classList.add("bump");
    toast(t("toast_added"));
  }

  function cartTotal() {
    return cart.reduce((sum, it) => { const d = describe(it); return sum + (d ? d.unit * it.qty : 0); }, 0);
  }

  function renderCart() {
    cart = cart.filter((it) => describe(it));
    const count = cart.reduce((n, it) => n + it.qty, 0);
    $("#cart-count").textContent = count;
    // beans, gear and courses live in the shop's own cart: say so here, and count both in the bottom bar
    const inShop = SiteNav.shopCartCount();
    $("#shop-cart-link").hidden = !inShop;
    $("#shop-cart-link").textContent = t("cart_in_shop").replace("{n}", inShop);
    $$("[data-cart-total]").forEach((el) => { el.textContent = count + inShop || ""; });
    $("#cart-empty").hidden = cart.length > 0;
    $("#cart-list").innerHTML = cart.map((it, i) => {
      const d = describe(it);
      return `
      <li class="cart-item">
        <div>
          <div class="cart-item-name">${esc(d.name)}</div>
          ${d.meta ? `<div class="cart-item-meta">${esc(d.meta)}</div>` : ""}
        </div>
        <div class="cart-item-price">${money(d.unit * it.qty)}</div>
        <div class="qty">
          <button type="button" data-dec="${i}" aria-label="−">−</button>
          <span>${it.qty}</span>
          <button type="button" data-inc="${i}" aria-label="+">+</button>
        </div>
        <button class="remove" type="button" data-rm="${i}">${esc(t("remove"))}</button>
      </li>`;
    }).join("");
    $("#cart-total").textContent = money(cartTotal());
  }

  $("#cart-list").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.inc) cart[+b.dataset.inc].qty++;
    if (b.dataset.dec) { const it = cart[+b.dataset.dec]; it.qty--; if (it.qty < 1) cart.splice(+b.dataset.dec, 1); }
    if (b.dataset.rm) cart.splice(+b.dataset.rm, 1);
    saveCart();
    renderCart();
  });

  /* drawer open / close */
  const overlay = $("#overlay");
  let lastFocus = null, openDrawerEl = null;
  function openDrawer(el) {
    if (openDrawerEl) closeDrawer(true);
    lastFocus = document.activeElement;
    openDrawerEl = el;
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("show"));
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(() => { const b = el.querySelector(".drawer-head .icon-btn"); if (b) b.focus(); }, 50);
  }
  function closeDrawer(keepOverlay) {
    if (!openDrawerEl) return;
    openDrawerEl.classList.remove("open");
    openDrawerEl.setAttribute("aria-hidden", "true");
    openDrawerEl = null;
    if (keepOverlay === true) return;
    overlay.classList.remove("show");
    document.body.style.overflow = "";
    setTimeout(() => { if (!openDrawerEl) overlay.hidden = true; }, 300);
    if (lastFocus) lastFocus.focus();
  }
  $("#cart-open").addEventListener("click", () => openDrawer($("#drawer")));
  $("#tab-cart").addEventListener("click", () => openDrawer($("#drawer")));
  const openFromHash = () => { if (location.hash === "#cart") { history.replaceState(null, "", location.pathname + location.search); openDrawer($("#drawer")); } };
  window.addEventListener("hashchange", openFromHash);
  $("#cart-close").addEventListener("click", () => closeDrawer());
  $("#account-open").addEventListener("click", () => openDrawer($("#account-drawer")));
  $$("[data-close-drawer]").forEach((b) => b.addEventListener("click", () => closeDrawer()));
  overlay.addEventListener("click", () => closeDrawer());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });

  /* order form → WhatsApp */
  const form = $("#order-form");
  form.addEventListener("change", (e) => {
    if (e.target.name !== "method") return;
    const delivery = e.target.value === "delivery";
    $(".address-field", form).hidden = !delivery;
    $(".delivery-note", form).hidden = !delivery;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const sendBtn = $("#send-order");
    if (sendBtn.disabled) return;
    const err = $("#form-error");
    const fd = new FormData(form);
    const name = (fd.get("name") || "").trim();
    const phone = (fd.get("phone") || "").trim();
    const method = fd.get("method");
    const address = (fd.get("address") || "").trim();
    const note = (fd.get("note") || "").trim();

    if (!cart.length) { err.textContent = t("err_empty"); return; }
    if (!name || !phone) { err.textContent = t("err_required"); return; }
    if (method === "delivery" && !address) { err.textContent = t("err_address"); return; }
    err.textContent = "";

    // Open the WhatsApp tab now (inside the click), so pop-up blockers allow it
    const waWin = window.open("", "_blank");

    // 1) save the order + client in Supabase
    let orderNo = null;
    if (sb) {
      sendBtn.disabled = true;
      try {
        const { data, error } = await sb.rpc("place_order", {
          p_name: name, p_phone: phone, p_method: method, p_address: address,
          p_note: note, p_lang: lang,
          p_items: cart.map((it) => ({ id: it.id, qty: it.qty, size: it.size, grind: it.grind }))
        });
        if (error) throw error;
        orderNo = data && data.order_id;
        window.TesliVisits && TesliVisits.order("cafe");
      } catch (ex) {
        sendBtn.disabled = false;
        if (waWin) waWin.close();
        const code = String((ex && ex.message) || "");
        err.textContent = code.includes("too_many_orders") ? t("err_too_many") : t("err_server");
        return;
      }
      sendBtn.disabled = false;
    }

    // 2) hand the order over on WhatsApp
    const lines = [t("wa_greeting"), ""];
    if (orderNo) lines.unshift(`${t("wa_order")} #${orderNo}`);
    cart.forEach((it) => {
      const d = describe(it);
      lines.push(`• ${it.qty} × ${d.name}${d.meta ? ` (${d.meta})` : ""} — ${money(d.unit * it.qty)}`);
    });
    lines.push("", `${t("wa_total")}: ${money(cartTotal())}`, "");
    lines.push(`${t("wa_name")}: ${name}`);
    lines.push(`${t("wa_phone")}: ${phone}`);
    lines.push(`${t("wa_method")}: ${t(method === "delivery" ? "method_delivery" : "method_pickup")}`);
    if (method === "delivery") lines.push(`${t("wa_address")}: ${address}`);
    if (note) lines.push(`${t("wa_note")}: ${note}`);

    const url = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(lines.join("\n"))}`;
    if (waWin) { waWin.opener = null; waWin.location.href = url; } else { window.location.href = url; }

    if (orderNo) {
      cart = [];
      saveCart();
      renderCart();
      form.reset();
      $(".address-field", form).hidden = true;
      $(".delivery-note", form).hidden = true;
      toast(t("order_saved").replace("{n}", orderNo));
    }
  });

  /* ==========================================================
     CUSTOMER ACCOUNT — Google sign-in
     1. "Continue with Google" sends the visitor to Google via Supabase Auth.
     2. Google sends them back here; supabase-js reads the session from the URL.
     3. A database trigger has already created their row in public.customers.
     4. We load that row, show it, and prefill the order form.
     ========================================================== */
  let session = null, profile = null;

  async function loadProfile() {
    profile = null;
    if (!sb || !session) return;
    const u = session.user;
    let { data } = await sb.from("customers").select("*").eq("id", u.id).maybeSingle();
    if (!data) {
      // safety net if the sign-up trigger did not run (e.g. account existed before)
      const meta = u.user_metadata || {};
      const ins = await sb.from("customers").insert({
        id: u.id, email: u.email, provider: (u.app_metadata || {}).provider || "google",
        full_name: (meta.full_name || meta.name || "").slice(0, 80) || null,
        avatar_url: meta.avatar_url || meta.picture || null, lang
      }).select().maybeSingle();
      data = ins.data;
    }
    profile = data;
  }

  function renderAccount() {
    const signedIn = !!(session && profile);
    $("#acc-out").hidden = signedIn;
    $("#acc-in").hidden = !signedIn;
    const btn = $("#account-open"), av = $("#account-avatar");
    btn.classList.toggle("signed-in", signedIn && !!profile.avatar_url);
    av.hidden = !(signedIn && profile.avatar_url);
    if (!signedIn) return;

    if (profile.avatar_url) { av.src = profile.avatar_url; $("#acc-photo").src = profile.avatar_url; }
    $("#acc-photo").hidden = !profile.avatar_url;
    $("#acc-name").textContent = profile.full_name || profile.email || "";
    $("#acc-email").textContent = profile.email || "";
    const pf = $("#profile-form");
    pf.full_name.value = profile.full_name || "";
    pf.phone.value = profile.phone || "";
    pf.address.value = profile.address || "";

    // prefill the order form (only empty fields)
    const of = form.elements; // note: form.name would be the form's own name attribute
    if (!of["name"].value) of["name"].value = profile.full_name || "";
    if (!of["phone"].value) of["phone"].value = profile.phone || "";
    if (!of["address"].value) of["address"].value = profile.address || "";
    loadMyOrders();
  }

  async function loadMyOrders() {
    const list = $("#my-orders");
    if (!session) { list.innerHTML = ""; return; }
    const { data } = await sb.from("orders").select("id,created_at,total,status")
      .eq("customer_id", session.user.id).order("created_at", { ascending: false }).limit(10);
    list.innerHTML = (data || []).length ? data.map((o) => `
      <li class="cart-item">
        <div><div class="cart-item-name">#${o.id}</div>
          <div class="cart-item-meta">${esc(new Date(o.created_at).toLocaleDateString(LOCALES[lang] || "en-GB"))}</div></div>
        <div class="cart-item-price">${money(Number(o.total))}</div>
        <span class="my-order-status">${esc(t("st_" + o.status))}</span>
      </li>`).join("") : `<li class="cart-empty">${esc(t("acc_no_orders"))}</li>`;
  }

  async function refreshAuth(s) {
    session = s;
    try { await loadProfile(); } catch (e) { profile = null; }
    renderAccount();
  }

  async function initAuth() {
    if (!sb) { $("#account-open").hidden = true; return; }
    const { data } = await sb.auth.getSession();
    await refreshAuth(data.session);
    // defer: never await Supabase calls directly inside onAuthStateChange
    sb.auth.onAuthStateChange((evt, s) => { setTimeout(() => refreshAuth(s), 0); });
  }

  $("#google-signin").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    $("#acc-error").textContent = "";
    const fail = (why) => { b.disabled = false; $("#acc-error").textContent = t("acc_err"); console.warn("Google sign-in:", why); };
    const { data, error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: location.origin + location.pathname,
        queryParams: { prompt: "select_account" },
        skipBrowserRedirect: true // check first, so visitors never land on a raw error page
      }
    });
    if (error || !data || !data.url) return fail(error);
    try {
      const r = await fetch(data.url, { redirect: "manual" });
      if (r.type !== "opaqueredirect" && r.status >= 400) return fail(await r.text());
    } catch (ex) { /* network quirk: just try the redirect */ }
    location.href = data.url;
  });

  $("#profile-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, msg = $("#profile-msg");
    const upd = {
      full_name: f.full_name.value.trim().slice(0, 80) || null,
      phone: f.phone.value.trim().slice(0, 20) || null,
      address: f.address.value.trim().slice(0, 300) || null,
      lang
    };
    const { error } = await sb.from("customers").update(upd).eq("id", session.user.id);
    msg.classList.toggle("ok", !error);
    msg.textContent = error ? t("err_server") : t("acc_saved");
    if (!error) { Object.assign(profile, upd); $("#acc-name").textContent = profile.full_name || profile.email; }
  });

  $("#signout").addEventListener("click", async () => {
    await sb.auth.signOut();
    closeDrawer();
    toast(t("acc_signed_out"));
  });

  /* ==========================================================
     LIVE DATA FROM SUPABASE (menu, beans, contacts, hours)
     ========================================================== */
  async function loadRemote() {
    if (!sb) return;
    try {
      const [{ data: products, error: e1 }, { data: settings, error: e2 }] = await Promise.all([
        sb.from("products").select("*").eq("active", true).order("sort"),
        sb.from("settings").select("key,value")
      ]);
      if (e1 || e2) throw e1 || e2;

      const drinks = products.filter((p) => p.kind === "drink").map((p) => ({
        id: p.id, tag: p.tag || "black", price: Number(p.price), name: p.name, desc: p.description
      }));
      const beans = products.filter((p) => p.kind === "bean").map((p) => ({
        id: p.id, no: p.label_no || "", tone: p.tone || "#b5532a", roast: p.roast || 2,
        process: p.process || "washed", country: p.name, region: p.region, notes: p.notes,
        prices: Object.fromEntries(Object.entries(p.prices || {}).map(([k, v]) => [k, Number(v)]))
      }));
      DRINKS.splice(0, DRINKS.length, ...drinks);
      BEANS.splice(0, BEANS.length, ...beans);

      const s = Object.fromEntries(settings.map((r) => [r.key, r.value]));
      if (s.whatsapp) CONFIG.whatsapp = String(s.whatsapp).replace(/\D/g, "");
      if (s.instagram) CONFIG.instagram = s.instagram;
      if (s.map_url) CONFIG.mapUrl = s.map_url;
      if (s.address) REMOTE_TEXT.visit_address = s.address;
      if (s.hours_weekdays) REMOTE_TEXT.hours_weekdays = s.hours_weekdays;
      if (s.hours_weekend) REMOTE_TEXT.hours_weekend = s.hours_weekend;

      $("#map-link").href = CONFIG.mapUrl;
      $("#wa-link").href = `https://wa.me/${CONFIG.whatsapp}`;
      $("#ig-link").href = CONFIG.instagram;
      applyStrings();
      renderMenu();
      renderBeans();
      renderCart();
    } catch (ex) {
      console.warn("Tesli: using built-in menu (Supabase not reachable)", ex);
    }
  }

  /* ==========================================================
     MISC
     ========================================================== */
  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  $("#year").textContent = new Date().getFullYear();
  $("#map-link").href = CONFIG.mapUrl;
  $("#wa-link").href = `https://wa.me/${CONFIG.whatsapp}`;
  $("#ig-link").href = CONFIG.instagram;
  if ($("#partners-link")) $("#partners-link").href = `https://wa.me/${CONFIG.whatsapp}`;
  if (window.ScriptPartners && $("#partners")) ScriptPartners.mount($("#partners"));

  // reveal on scroll
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    $$(".reveal").forEach((el) => io.observe(el));
  } else {
    $$(".reveal").forEach((el) => el.classList.add("in"));
  }

  /* init */
  applyStrings();
  renderMenu();
  renderBeans();
  renderCart();
  loadRemote();
  initAuth();
  openFromHash();
  if (window.TesliVisits) TesliVisits.view("cafe");
})();
