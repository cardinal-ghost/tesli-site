(function () {
  "use strict";

  /* ==========================================================
     Basics
     ========================================================== */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => `${(Math.round(Number(n || 0) * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })} ₾`;
  const when = (d) => d ? new Date(d).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
  const dayIso = (d) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  const cfg = window.TESLI_SUPABASE;
  // own storage key, so an admin session never mixes with a customer's Google session on the website
  const sb = window.supabase.createClient(cfg.url, cfg.key, { auth: { storageKey: "tesli-admin-auth", detectSessionInUrl: false } });

  const LANGS = ["en", "az", "ru", "ka"];
  const PERMS = { orders: "Orders", clients: "Clients", menu: "Menu & beans", reports: "Reports & site info" };
  const ROLES = {
    main: { label: "Main admin", help: "Controls everything, including adding and removing admins." },
    support: { label: "Supporting admin", help: "Can only open the sections you tick below." },
    staff: { label: "Staff / barista", help: "Sees orders and changes their status. Nothing else." }
  };
  const STATUS = { new: "New", preparing: "Preparing", ready: "Ready", done: "Done", cancelled: "Cancelled" };
  const NEXT = { new: ["preparing", "Start preparing"], preparing: ["ready", "Mark ready"], ready: ["done", "Complete"] };

  let me = null;
  let currentView = null;

  const can = (p) => !!me && (me.role === "main" || (me.role === "staff" ? p === "orders" : (me.permissions || []).includes(p)));
  const isMain = () => !!me && me.role === "main";

  const ICONS = {
    dashboard: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    clients: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    customers: '<circle cx="12" cy="12" r="9"/><path d="M16.5 12.2h-4.3M16.5 12.2a4.6 4.6 0 1 1-1.4-3.4"/>',
    menu: '<path d="M5 9h12v5a6 6 0 0 1-12 0z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M9 3.5c-1 1.5 1 2.5 0 4M13 3.5c-1 1.5 1 2.5 0 4"/>',
    site: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    admins: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    activity: '<path d="M3 12h4l3 7 4-14 3 7h4"/>',
    account: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const VIEWS = [
    { id: "dashboard", label: "Dashboard", ok: () => can("reports"), render: viewDashboard },
    { id: "orders", label: "Orders", ok: () => can("orders"), render: viewOrders },
    { id: "clients", label: "Clients", ok: () => can("clients"), render: viewClients },
    { id: "customers", label: "Registered", ok: () => can("clients"), render: viewCustomers },
    { id: "menu", label: "Menu & beans", ok: () => can("menu"), render: viewMenu },
    { id: "site", label: "Site info", ok: () => can("reports"), render: viewSite },
    { id: "admins", label: "Admins", ok: isMain, render: viewAdmins },
    { id: "activity", label: "Activity log", ok: isMain, render: viewActivity },
    { id: "account", label: "My account", ok: () => true, render: viewAccount }
  ];

  /* ---------- toast & errors ---------- */
  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  const errText = (e) => {
    const m = String((e && (e.message || e.error_description)) || e || "Something went wrong");
    if (/row-level security|permission denied|not_allowed/i.test(m)) return "You don't have permission for this.";
    if (/duplicate key/i.test(m)) return "This already exists (duplicate).";
    return m;
  };

  /* ---------- edge function: admin accounts ---------- */
  async function fn(action, payload) {
    const { data, error } = await sb.functions.invoke("admin-users", { body: Object.assign({ action }, payload || {}) });
    if (error) {
      let msg = error.message;
      try { const j = await error.context.json(); msg = j.error || msg; } catch (e) {}
      throw new Error(msg);
    }
    return data;
  }

  /* ---------- dialog helper ---------- */
  function dialog({ title, body, submit = "Save", extra = "", onSubmit, onOpen }) {
    const dlg = $("#dlg");
    dlg.innerHTML = `
      <form novalidate>
        <header><h3>${esc(title)}</h3><button type="button" class="icon-btn" data-close aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header>
        <div class="dlg-body">${body}</div>
        <footer><p class="form-error"></p>
          <div class="dlg-actions">${extra}<button type="button" class="btn btn-ghost btn-sm" data-close>Cancel</button>
          ${onSubmit ? `<button type="submit" class="btn btn-primary btn-sm">${esc(submit)}</button>` : ""}</div>
        </footer>
      </form>`;
    const form = $("form", dlg);
    $$("[data-close]", dlg).forEach((b) => b.addEventListener("click", () => dlg.close()));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = $("button[type=submit]", form);
      btn.disabled = true;
      try { await onSubmit(new FormData(form), form); dlg.close(); }
      catch (ex) { $(".form-error", form).textContent = errText(ex); }
      finally { btn.disabled = false; }
    });
    if (onOpen) onOpen(form, dlg);
    dlg.showModal();
    return { form, dlg, error: (m) => { $(".form-error", form).textContent = m; } };
  }

  /* ==========================================================
     Theme (same behaviour as the website)
     ========================================================== */
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const effTheme = () => document.documentElement.getAttribute("data-theme") || (mq.matches ? "dark" : "light");
  const syncTheme = () => document.documentElement.classList.toggle("is-dark", effTheme() === "dark");
  $("#theme-toggle").addEventListener("click", () => {
    const next = effTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    store.set("tesli-theme", next);
    syncTheme();
  });
  mq.addEventListener("change", syncTheme);
  syncTheme();

  /* ==========================================================
     Screens: setup / login / app
     ========================================================== */
  function show(id) {
    ["loading", "setup", "login", "app"].forEach((s) => { $("#screen-" + s).hidden = s !== id; });
  }

  async function start() {
    const { data: { session } } = await sb.auth.getSession();
    if (session) return enter();
    try {
      const st = await fn("status");
      show(st && st.needs_setup ? "setup" : "login");
    } catch (e) {
      show("login");
    }
  }

  async function enter() {
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return show("login");
    const { data, error } = await sb.from("admins").select("*").eq("user_id", user.id).maybeSingle();
    if (error || !data || !data.active) {
      await sb.auth.signOut();
      show("login");
      $("#login-form .form-error").textContent = "This account has no active admin access.";
      return;
    }
    me = data;
    $("#me-name").textContent = me.full_name || me.email;
    $("#me-role").textContent = ROLES[me.role].label;
    buildNav();
    show("app");
    route();
    if (can("orders")) { subscribeOrders(); refreshNewCount(); }
  }

  $("#setup-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, fd = new FormData(f), err = $(".form-error", f);
    if (!String(fd.get("full_name")).trim()) { err.textContent = "Please enter your full name."; return; }
    if (!/^\S+@\S+\.\S+$/.test(String(fd.get("email")).trim())) { err.textContent = "Please enter a valid email."; return; }
    if (fd.get("password") !== fd.get("password2")) { err.textContent = "Passwords do not match."; return; }
    if (String(fd.get("password")).length < 8) { err.textContent = "Password must be at least 8 characters."; return; }
    const btn = $("button", f); btn.disabled = true; err.textContent = "Creating your account…";
    try {
      await fn("bootstrap", { email: fd.get("email"), password: fd.get("password"), full_name: fd.get("full_name") });
      const { error } = await sb.auth.signInWithPassword({ email: fd.get("email"), password: fd.get("password") });
      if (error) throw error;
      f.reset();
      await enter();
    } catch (ex) { err.textContent = errText(ex); }
    btn.disabled = false;
  });

  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, fd = new FormData(f), err = $(".form-error", f);
    const btn = $("button", f); btn.disabled = true; err.textContent = "";
    const { error } = await sb.auth.signInWithPassword({ email: fd.get("email"), password: fd.get("password") });
    btn.disabled = false;
    if (error) { err.textContent = /invalid/i.test(error.message) ? "Wrong email or password." : error.message; return; }
    f.reset();
    enter();
  });

  $("#logout").addEventListener("click", async () => {
    await sb.auth.signOut();
    location.hash = "";
    location.reload();
  });

  /* ==========================================================
     Navigation
     ========================================================== */
  function buildNav() {
    $("#side-nav").innerHTML = VIEWS.filter((v) => v.ok()).map((v) => `
      <a href="#${v.id}" data-view="${v.id}">
        <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[v.id]}</svg>
        <span class="lbl">${esc(v.label)}</span>
        ${v.id === "orders" ? '<span class="nav-badge" id="new-count"></span>' : ""}
      </a>`).join("");
  }

  function route() {
    if (!me) return;
    const allowed = VIEWS.filter((v) => v.ok());
    const v = allowed.find((x) => x.id === location.hash.slice(1)) || allowed[0];
    currentView = v.id;
    $$("#side-nav a").forEach((a) => a.classList.toggle("on", a.dataset.view === v.id));
    $("#view-title").textContent = v.label;
    const el = $("#view");
    el.innerHTML = '<p class="muted">Loading…</p>';
    Promise.resolve(v.render(el)).catch((e) => { el.innerHTML = `<div class="card form-error">${esc(errText(e))}</div>`; });
  }
  window.addEventListener("hashchange", route);

  /* ==========================================================
     Live orders
     ========================================================== */
  function subscribeOrders() {
    sb.channel("orders-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (p) => {
        if (p.eventType === "INSERT") {
          toast(`New order #${p.new.id} — ${p.new.customer_name}`);
          document.title = `(${p.new.id}) New order · Tesli Coffee Roasters admin`;
          setTimeout(() => { document.title = "Tesli Coffee Roasters admin"; }, 8000);
        }
        refreshNewCount();
        if (currentView === "orders") loadOrders();
      })
      .subscribe((status) => $("#live").classList.toggle("on", status === "SUBSCRIBED"));
  }
  async function refreshNewCount() {
    const { count } = await sb.from("orders").select("id", { count: "exact", head: true }).eq("status", "new");
    const b = $("#new-count");
    if (b) b.textContent = count ? String(count) : "";
  }

  /* ==========================================================
     DASHBOARD (reports)
     ========================================================== */
  async function viewDashboard(el) {
    el.innerHTML = `
      <div class="toolbar">
        <div class="seg" id="range">
          <button type="button" data-d="0">Today</button>
          <button type="button" data-d="6" class="on">7 days</button>
          <button type="button" data-d="29">30 days</button>
          <button type="button" data-d="89">90 days</button>
        </div>
      </div>
      <div id="dash"><p class="muted">Loading…</p></div>`;
    const load = async (days) => {
      const to = new Date(), from = new Date();
      from.setDate(to.getDate() - days);
      const { data: r, error } = await sb.rpc("sales_report", { p_from: dayIso(from), p_to: dayIso(to) });
      if (error) throw error;

      const map = Object.fromEntries((r.by_day || []).map((d) => [d.day, d]));
      const days_ = [];
      for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
        const k = dayIso(d);
        days_.push({ day: k, revenue: Number((map[k] || {}).revenue || 0), orders: Number((map[k] || {}).orders || 0) });
      }
      const max = Math.max(1, ...days_.map((d) => d.revenue));
      const method = r.by_method || {};

      $("#dash").innerHTML = `
        <div class="kpis">
          <div class="kpi"><div class="kpi-label">Revenue</div><div class="kpi-value">${money(r.revenue)}</div></div>
          <div class="kpi"><div class="kpi-label">Orders</div><div class="kpi-value">${r.orders}</div></div>
          <div class="kpi"><div class="kpi-label">Average order</div><div class="kpi-value">${money(r.avg)}</div></div>
          <div class="kpi"><div class="kpi-label">New clients</div><div class="kpi-value">${r.new_clients}</div></div>
        </div>
        <div class="grid-2" style="margin-top:16px">
          <div class="card">
            <h3>Revenue by day</h3>
            <div class="chart">${days_.map((d) => `
              <div class="bar"><span class="tip">${esc(d.day)} · ${money(d.revenue)} · ${d.orders} orders</span>
                <i style="height:${(d.revenue / max) * 100}%"></i></div>`).join("")}</div>
            <div class="chart-axis"><span>${esc(days_[0].day)}</span><span>${esc(days_[days_.length - 1].day)}</span></div>
            <p class="muted small" style="margin:12px 0 0">Pickup: ${method.pickup || 0} · Delivery: ${method.delivery || 0} · Cancelled: ${r.cancelled}</p>
          </div>
          <div class="card">
            <h3>Top items</h3>
            ${(r.top_items || []).length ? `<table class="tbl"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Revenue</th></tr></thead><tbody>
              ${r.top_items.map((t) => `<tr><td>${esc(t.name)}</td><td class="num">${t.qty}</td><td class="num">${money(t.revenue)}</td></tr>`).join("")}
            </tbody></table>` : '<p class="empty">No sales in this period yet.</p>'}
          </div>
        </div>`;
    };
    $("#range").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $$("#range button").forEach((x) => x.classList.toggle("on", x === b));
      load(Number(b.dataset.d)).catch((ex) => { $("#dash").innerHTML = `<p class="form-error">${esc(errText(ex))}</p>`; });
    });
    await load(6);
  }

  /* ==========================================================
     ORDERS
     ========================================================== */
  let ordersFilter = "active", ordersSearch = "";
  async function viewOrders(el) {
    el.innerHTML = `
      <div class="toolbar">
        <div class="seg" id="ord-filter">
          ${[["active", "Active"], ["done", "Done"], ["cancelled", "Cancelled"], ["all", "All"]].map(([k, l]) =>
            `<button type="button" data-f="${k}" class="${k === ordersFilter ? "on" : ""}">${l}</button>`).join("")}
        </div>
        <div class="grow"><input type="search" id="ord-search" placeholder="Search name or phone…" value="${esc(ordersSearch)}"></div>
      </div>
      <div class="orders" id="orders-list"></div>`;
    $("#ord-filter").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      ordersFilter = b.dataset.f;
      $$("#ord-filter button").forEach((x) => x.classList.toggle("on", x === b));
      loadOrders();
    });
    let t;
    $("#ord-search").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { ordersSearch = e.target.value.trim(); loadOrders(); }, 300); });
    $("#orders-list").addEventListener("click", onOrderAction);
    await loadOrders();
  }

  async function loadOrders() {
    const list = $("#orders-list");
    if (!list) return;
    let q = sb.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
    if (ordersFilter === "active") q = q.in("status", ["new", "preparing", "ready"]);
    else if (ordersFilter !== "all") q = q.eq("status", ordersFilter);
    const s = ordersSearch.replace(/[,()%*\\]/g, "");
    if (s) q = q.or(`customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%`);
    const { data, error } = await q;
    if (error) { list.innerHTML = `<p class="form-error">${esc(errText(error))}</p>`; return; }
    if (!data.length) { list.innerHTML = '<p class="empty" style="grid-column:1/-1">No orders here.</p>'; return; }
    list.innerHTML = data.map(orderCard).join("");
  }

  function orderCard(o) {
    const next = NEXT[o.status];
    const items = (o.items || []).map((i) => `
      <li><span>${i.qty} × ${esc(i.name)}${i.kind === "bean" ? ` <small>(${esc(i.size)} g · ${esc(i.grind)})</small>` : ""}</span>
      <span>${money(i.line_total)}</span></li>`).join("");
    return `
    <article class="order st-${o.status}" data-id="${o.id}">
      <div class="order-head">
        <div><div class="order-no">#${o.id}</div><div class="order-time">${when(o.created_at)}</div></div>
        <span class="status">${STATUS[o.status]}</span>
      </div>
      <div class="order-who">
        <b>${esc(o.customer_name)}</b>
        <a href="tel:${esc(o.customer_phone)}">${esc(o.customer_phone)}</a>
        <span>${o.method === "delivery" ? "🚚 Delivery" : "☕ Pickup at café"}${o.address ? ` — ${esc(o.address)}` : ""}</span>
      </div>
      <ul class="order-items">${items}</ul>
      ${o.note ? `<p class="order-note">${esc(o.note)}</p>` : ""}
      <div class="order-foot">
        <span class="order-total">${money(o.total)}</span>
        <div class="order-actions">
          ${next ? `<button class="btn btn-primary" data-set="${next[0]}">${next[1]}</button>` : ""}
          ${["new", "preparing", "ready"].includes(o.status) ? `<button class="btn btn-ghost" data-set="cancelled">Cancel</button>` : ""}
          ${["done", "cancelled"].includes(o.status) ? `<button class="btn btn-ghost" data-set="new">Reopen</button>` : ""}
          ${isMain() ? `<button class="btn btn-danger" data-del>Delete</button>` : ""}
        </div>
      </div>
    </article>`;
  }

  async function onOrderAction(e) {
    const b = e.target.closest("button"); if (!b) return;
    const id = Number(b.closest("[data-id]").dataset.id);
    b.disabled = true;
    try {
      if (b.dataset.set) {
        if (b.dataset.set === "cancelled" && !confirm(`Cancel order #${id}?`)) { b.disabled = false; return; }
        const { error } = await sb.from("orders").update({ status: b.dataset.set }).eq("id", id);
        if (error) throw error;
        toast(`Order #${id}: ${STATUS[b.dataset.set]}`);
      } else if (b.hasAttribute("data-del")) {
        if (!confirm(`Delete order #${id} permanently? This cannot be undone.`)) { b.disabled = false; return; }
        const { error } = await sb.from("orders").delete().eq("id", id);
        if (error) throw error;
        toast(`Order #${id} deleted`);
      }
      await loadOrders();
      refreshNewCount();
    } catch (ex) { toast(errText(ex)); b.disabled = false; }
  }

  /* ==========================================================
     CLIENTS
     ========================================================== */
  let clientsSearch = "";
  async function viewClients(el) {
    el.innerHTML = `
      <div class="toolbar"><div class="grow"><input type="search" id="cl-search" placeholder="Search name, phone or address…" value="${esc(clientsSearch)}"></div>
      <span class="pill" id="cl-count"></span></div>
      <div class="table-wrap" id="cl-table"></div>`;
    let t;
    $("#cl-search").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { clientsSearch = e.target.value.trim(); loadClients(); }, 300); });
    $("#cl-table").addEventListener("click", (e) => {
      const tr = e.target.closest("tr[data-id]"); if (tr) openClient(Number(tr.dataset.id));
    });
    await loadClients();
  }

  async function loadClients() {
    let q = sb.from("clients").select("*", { count: "exact" }).order("last_order_at", { ascending: false, nullsFirst: false }).limit(500);
    const s = clientsSearch.replace(/[,()%*\\]/g, "");
    if (s) q = q.or(`name.ilike.%${s}%,phone.ilike.%${s}%,address.ilike.%${s}%`);
    const { data, error, count } = await q;
    const box = $("#cl-table");
    if (!box) return;
    if (error) { box.innerHTML = `<p class="form-error" style="padding:16px">${esc(errText(error))}</p>`; return; }
    $("#cl-count").textContent = `${count || 0} clients`;
    box.innerHTML = data.length ? `<table class="tbl">
      <thead><tr><th>Name</th><th>Phone</th><th>Address</th><th class="num">Orders</th><th class="num">Spent</th><th>Last order</th></tr></thead>
      <tbody>${data.map((c) => `<tr class="click" data-id="${c.id}">
        <td><b>${esc(c.name)}</b>${c.admin_note ? ' <span title="Has a note">📝</span>' : ""}</td>
        <td>${esc(c.phone)}</td><td>${esc(c.address || "—")}</td>
        <td class="num">${c.orders_count}</td><td class="num">${money(c.total_spent)}</td><td>${when(c.last_order_at)}</td>
      </tr>`).join("")}</tbody></table>` : '<p class="empty">No clients yet. They appear here automatically when someone orders on the website.</p>';
  }

  async function openClient(id) {
    const { data: c, error } = await sb.from("clients").select("*").eq("id", id).single();
    if (error) return toast(errText(error));
    let history = "";
    if (can("orders")) {
      const { data: os } = await sb.from("orders").select("id,created_at,total,status,method").eq("client_id", id).order("created_at", { ascending: false }).limit(50);
      history = `<fieldset class="group"><legend>Order history</legend>${(os || []).length ? `<ul class="history">${os.map((o) =>
        `<li><span>#${o.id} · ${when(o.created_at)} · ${o.method}</span><span>${STATUS[o.status]} · <b>${money(o.total)}</b></span></li>`).join("")}</ul>` : '<p class="muted">No orders.</p>'}</fieldset>`;
    }
    dialog({
      title: c.name,
      body: `
        <div class="form-grid">
          <label>Name<input name="name" value="${esc(c.name)}" required maxlength="80"></label>
          <label>Phone<input name="phone" value="${esc(c.phone)}" required maxlength="20"></label>
          <label class="full">Address<input name="address" value="${esc(c.address || "")}" maxlength="300"></label>
          <label class="full">Private note (only admins see this)<textarea name="admin_note" rows="3" maxlength="1000">${esc(c.admin_note || "")}</textarea></label>
        </div>
        <p class="muted small" style="margin:0">${c.orders_count} orders · ${money(c.total_spent)} spent · client since ${when(c.created_at)}</p>
        ${history}`,
      extra: isMain() ? '<button type="button" class="btn btn-danger btn-sm left" id="cl-del">Delete client</button>' : "",
      onSubmit: async (fd) => {
        const { error: e } = await sb.from("clients").update({
          name: String(fd.get("name")).trim(), phone: String(fd.get("phone")).trim(),
          address: String(fd.get("address")).trim() || null, admin_note: String(fd.get("admin_note")).trim() || null
        }).eq("id", id);
        if (e) throw e;
        toast("Client saved");
        loadClients();
      },
      onOpen: (form, dlg) => {
        const del = $("#cl-del", form);
        if (del) del.addEventListener("click", async () => {
          if (!confirm(`Delete client "${c.name}" permanently? Their past orders stay, without the client link. This cannot be undone.`)) return;
          const { error: e } = await sb.from("clients").delete().eq("id", id);
          if (e) return toast(errText(e));
          dlg.close(); toast("Client deleted"); loadClients();
        });
      }
    });
  }

  /* ==========================================================
     REGISTERED CUSTOMERS (Google sign-in on the website)
     ========================================================== */
  async function viewCustomers(el) {
    const { data, error } = await sb.from("customers")
      .select("*, client:clients(orders_count,total_spent)")
      .order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    el.innerHTML = `
      <div class="toolbar"><div class="grow"><input type="search" id="cu-search" placeholder="Search name, email or phone…"></div>
        <span class="pill">${data.length} registered</span></div>
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th></th><th>Name</th><th>Email</th><th>Phone</th><th>Address</th><th class="num">Orders</th><th class="num">Spent</th><th>Registered</th><th>Last sign-in</th></tr></thead>
        <tbody id="cu-body"></tbody></table></div>
      <p class="muted small">People who signed up on the website with Google. Their orders and totals come from the linked client record (created on their first order).</p>`;
    const draw = (q) => {
      q = q.toLowerCase();
      const rows = data.filter((c) => !q || [c.full_name, c.email, c.phone].some((v) => String(v || "").toLowerCase().includes(q)));
      $("#cu-body").innerHTML = rows.map((c) => `<tr>
        <td>${c.avatar_url ? `<img src="${esc(c.avatar_url)}" alt="" referrerpolicy="no-referrer" style="width:32px;height:32px;border-radius:50%;object-fit:cover">` : ""}</td>
        <td><b>${esc(c.full_name || "—")}</b></td><td>${esc(c.email || "—")}</td><td>${esc(c.phone || "—")}</td>
        <td>${esc(c.address || "—")}</td>
        <td class="num">${c.client ? c.client.orders_count : 0}</td><td class="num">${money(c.client ? c.client.total_spent : 0)}</td>
        <td>${when(c.created_at)}</td><td>${when(c.last_sign_in_at)}</td></tr>`).join("") ||
        '<tr><td colspan="9" class="empty">Nobody has registered with Google yet.</td></tr>';
    };
    $("#cu-search").addEventListener("input", (e) => draw(e.target.value.trim()));
    draw("");
  }

  /* ==========================================================
     MENU & BEANS
     ========================================================== */
  async function viewMenu(el) {
    const { data, error } = await sb.from("products").select("*").order("sort");
    if (error) throw error;
    const drinks = data.filter((p) => p.kind === "drink"), beans = data.filter((p) => p.kind === "bean");
    const row = (p) => `
      <tr class="${p.active ? "" : "dim"}" data-id="${esc(p.id)}">
        <td class="num">${p.sort}</td>
        <td><b>${esc((p.name || {}).en || p.id)}</b><div class="muted small">${esc(p.id)}</div></td>
        <td>${p.kind === "drink" ? esc(p.tag) : `${esc((p.region || {}).en || "")}`}</td>
        <td class="num">${p.kind === "drink" ? money(p.price) : Object.entries(p.prices || {}).map(([g, v]) => `${g}g ${money(v)}`).join("<br>")}</td>
        <td><label class="switch" title="Visible on website"><input type="checkbox" data-toggle ${p.active ? "checked" : ""}><span></span></label></td>
        <td class="actions"><button class="btn btn-ghost btn-sm" data-edit>Edit</button></td>
      </tr>`;
    const table = (title, kind, rows) => `
      <div class="card">
        <div class="toolbar" style="justify-content:space-between;margin-bottom:12px"><h2 style="margin:0">${title}</h2>
          <button class="btn btn-primary btn-sm" data-new="${kind}">+ Add ${kind === "drink" ? "drink" : "bean"}</button></div>
        <div class="table-wrap"><table class="tbl"><thead><tr><th class="num">Sort</th><th>Name</th><th>${kind === "drink" ? "Type" : "Region"}</th><th class="num">Price</th><th>On site</th><th></th></tr></thead>
        <tbody>${rows.map(row).join("") || `<tr><td colspan="6" class="empty">Nothing yet.</td></tr>`}</tbody></table></div>
      </div>`;
    el.innerHTML = table("Drinks", "drink", drinks) + table("Roasted beans", "bean", beans) +
      '<p class="muted small">Changes appear on the website on the next page load. Turn an item off to hide it without deleting it.</p>';

    el.onclick = (e) => {
      const nb = e.target.closest("[data-new]");
      if (nb) return editProduct(null, nb.dataset.new);
      const eb = e.target.closest("[data-edit]");
      if (eb) return editProduct(data.find((p) => p.id === eb.closest("tr").dataset.id));
    };
    el.onchange = async (e) => {
      if (!e.target.matches("[data-toggle]")) return;
      const id = e.target.closest("tr").dataset.id;
      const { error: er } = await sb.from("products").update({ active: e.target.checked }).eq("id", id);
      if (er) { toast(errText(er)); e.target.checked = !e.target.checked; return; }
      e.target.closest("tr").classList.toggle("dim", !e.target.checked);
      toast(e.target.checked ? "Shown on website" : "Hidden from website");
    };
  }

  function langInputs(field, label, obj, opts = {}) {
    obj = obj || {};
    return `<fieldset class="group"><legend>${label}</legend><div class="form-grid">
      ${LANGS.map((l) => {
        const v = Array.isArray(obj[l]) ? obj[l].join(", ") : (obj[l] || "");
        return `<label><span class="lang-tag">${l.toUpperCase()}</span>${opts.area
          ? `<textarea name="${field}_${l}" rows="2" maxlength="300">${esc(v)}</textarea>`
          : `<input name="${field}_${l}" value="${esc(v)}" maxlength="120" ${opts.req && l === "en" ? "required" : ""}>`}</label>`;
      }).join("")}</div>${opts.hint ? `<p class="muted small" style="margin:0">${opts.hint}</p>` : ""}</fieldset>`;
  }
  const readLang = (fd, field, list) => Object.fromEntries(LANGS.map((l) => {
    const v = String(fd.get(`${field}_${l}`) || "").trim();
    return [l, list ? v.split(",").map((x) => x.trim()).filter(Boolean) : v];
  }).filter(([, v]) => (list ? v.length : v)));

  function editProduct(p, kind) {
    const isNew = !p;
    kind = p ? p.kind : kind;
    p = p || { kind, active: true, sort: 100, tag: "black", roast: 2, process: "washed", tone: "#b5532a", prices: { 250: "", 1000: "" } };
    const prices = p.prices || {};
    const body = `
      <div class="form-grid cols-4">
        <label class="full">Code (lowercase, used in links/orders)<input name="id" value="${esc(p.id || "")}" ${isNew ? "" : "readonly"} pattern="[a-z0-9-]{2,40}" required placeholder="e.g. honey-latte"></label>
        ${kind === "drink" ? `
          <label>Price ₾<input name="price" type="number" min="0" step="0.5" value="${esc(p.price ?? "")}" required></label>
          <label>Type<select name="tag">${["black", "milk", "cold"].map((t) => `<option ${p.tag === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>`
        : `
          <label>250 g price ₾<input name="p250" type="number" min="0" step="0.5" value="${esc(prices["250"] ?? "")}" required></label>
          <label>1 kg price ₾<input name="p1000" type="number" min="0" step="0.5" value="${esc(prices["1000"] ?? "")}"></label>
          <label>Roast<select name="roast">${[[1, "Light"], [2, "Medium"], [3, "Medium-dark"], [4, "Dark"]].map(([v, l]) => `<option value="${v}" ${p.roast == v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
          <label>Process<select name="process">${["washed", "natural", "honey"].map((t) => `<option ${p.process === t ? "selected" : ""}>${t}</option>`).join("")}</select></label>
          <label>Label colour<input name="tone" type="color" value="${esc(p.tone || "#b5532a")}" style="height:42px;padding:4px"></label>
          <label>Label No.<input name="label_no" value="${esc(p.label_no || "")}" maxlength="6"></label>`}
        <label>Sort order<input name="sort" type="number" value="${esc(p.sort)}"></label>
        <label class="check" style="align-self:end"><input type="checkbox" name="active" ${p.active ? "checked" : ""}> Show on website</label>
      </div>
      ${langInputs("name", kind === "drink" ? "Name" : "Country / name", p.name, { req: true })}
      ${kind === "drink"
        ? langInputs("desc", "Description", p.description, { area: true })
        : langInputs("region", "Region", p.region) + langInputs("notes", "Taste notes", p.notes, { hint: "Separate notes with commas, e.g. Caramel, Red apple, Cocoa" })}`;

    dialog({
      title: isNew ? `New ${kind}` : `Edit: ${(p.name || {}).en || p.id}`,
      body,
      extra: isNew ? "" : '<button type="button" class="btn btn-danger btn-sm left" id="pr-del">Delete</button>',
      onSubmit: async (fd) => {
        const id = String(fd.get("id")).trim();
        if (!/^[a-z0-9-]{2,40}$/.test(id)) throw new Error("Code: 2–40 lowercase letters, numbers or dashes.");
        const names = readLang(fd, "name");
        if (!names.en) throw new Error("English name is required.");
        const row = { id, kind, name: names, sort: Number(fd.get("sort") || 0), active: fd.get("active") === "on" };
        if (kind === "drink") {
          row.price = Number(fd.get("price"));
          if (!(row.price >= 0) || fd.get("price") === "") throw new Error("Price is required.");
          row.tag = fd.get("tag");
          row.description = readLang(fd, "desc");
        } else {
          row.prices = {};
          if (fd.get("p250") !== "") row.prices["250"] = Number(fd.get("p250"));
          if (fd.get("p1000") !== "") row.prices["1000"] = Number(fd.get("p1000"));
          if (!Object.keys(row.prices).length) throw new Error("Add at least one bag price.");
          row.roast = Number(fd.get("roast"));
          row.process = fd.get("process");
          row.tone = fd.get("tone");
          row.label_no = String(fd.get("label_no") || "").trim() || null;
          row.region = readLang(fd, "region");
          row.notes = readLang(fd, "notes", true);
        }
        const { error } = isNew ? await sb.from("products").insert(row) : await sb.from("products").update(row).eq("id", p.id);
        if (error) throw error;
        toast("Saved");
        route();
      },
      onOpen: (form, dlg) => {
        const del = $("#pr-del", form);
        if (del) del.addEventListener("click", async () => {
          if (!confirm(`Delete "${(p.name || {}).en || p.id}" permanently? Tip: turning it off hides it instead. This cannot be undone.`)) return;
          const { error } = await sb.from("products").delete().eq("id", p.id);
          if (error) return toast(errText(error));
          dlg.close(); toast("Deleted"); route();
        });
      }
    });
  }

  /* ==========================================================
     SITE INFO (settings)
     ========================================================== */
  async function viewSite(el) {
    const { data, error } = await sb.from("settings").select("key,value");
    if (error) throw error;
    const s = Object.fromEntries(data.map((r) => [r.key, r.value]));
    el.innerHTML = `
      <form class="card form" id="site-form">
        <h2>Contacts</h2>
        <div class="form-grid">
          <label>WhatsApp number (orders go here)<input name="whatsapp" value="${esc(s.whatsapp || "")}" placeholder="995555123456" required></label>
          <label>Instagram link<input name="instagram" value="${esc(s.instagram || "")}" type="url"></label>
          <label class="full">Google Maps link<input name="map_url" value="${esc(s.map_url || "")}" type="url"></label>
        </div>
        ${langInputs("address", "Address shown on site", s.address)}
        ${langInputs("hours_weekdays", "Opening hours — weekdays", s.hours_weekdays)}
        ${langInputs("hours_weekend", "Opening hours — weekend", s.hours_weekend)}
        <p class="form-error"></p>
        <div><button class="btn btn-primary" type="submit">Save site info</button></div>
      </form>`;
    $("#site-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), err = $(".form-error", e.target);
      const wa = String(fd.get("whatsapp")).replace(/\D/g, "");
      if (wa.length < 8) { err.textContent = "WhatsApp number: international format, digits only (e.g. 995555123456)."; return; }
      const rows = [
        { key: "whatsapp", value: wa },
        { key: "instagram", value: String(fd.get("instagram")).trim() },
        { key: "map_url", value: String(fd.get("map_url")).trim() },
        { key: "address", value: readLang(fd, "address") },
        { key: "hours_weekdays", value: readLang(fd, "hours_weekdays") },
        { key: "hours_weekend", value: readLang(fd, "hours_weekend") }
      ];
      const { error: er } = await sb.from("settings").upsert(rows);
      if (er) { err.textContent = errText(er); return; }
      err.textContent = "";
      toast("Site info saved — visible on the website after reload");
    });
  }

  /* ==========================================================
     ADMINS (main admin only)
     ========================================================== */
  const permBoxes = (selected) => `<div class="perm-list">${Object.entries(PERMS).map(([k, l]) =>
    `<label class="check"><input type="checkbox" name="perm" value="${k}" ${(selected || []).includes(k) ? "checked" : ""}> ${esc(l)}</label>`).join("")}</div>`;
  const roleSelect = (cur) => `<select name="role">${Object.entries(ROLES).map(([k, r]) => `<option value="${k}" ${k === cur ? "selected" : ""}>${r.label}</option>`).join("")}</select>`;
  function wireRole(form) {
    const sel = $("[name=role]", form), box = $(".perm-wrap", form), help = $(".role-help", form);
    const sync = () => { box.hidden = sel.value !== "support"; help.textContent = ROLES[sel.value].help; };
    sel.addEventListener("change", sync); sync();
  }

  async function viewAdmins(el) {
    const { data, error } = await sb.from("admins").select("*").order("created_at");
    if (error) throw error;
    el.innerHTML = `
      <div class="toolbar" style="justify-content:space-between">
        <p class="muted" style="margin:0">Main admins control everything. Supporting admins only see the sections you tick. Staff only handle orders.</p>
        <button class="btn btn-primary btn-sm" id="add-admin">+ Add admin</button>
      </div>
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th><th>Active</th><th></th></tr></thead>
        <tbody>${data.map((a) => `<tr class="${a.active ? "" : "dim"}" data-id="${a.user_id}">
          <td><b>${esc(a.full_name || "—")}</b>${a.user_id === me.user_id ? ' <span class="pill">You</span>' : ""}</td>
          <td>${esc(a.email)}</td>
          <td>${ROLES[a.role].label}</td>
          <td class="small">${a.role === "main" ? "Everything" : a.role === "staff" ? "Orders (status only)" : (a.permissions.map((p) => PERMS[p]).join(", ") || "Nothing yet")}</td>
          <td>${a.active ? "Yes" : "No"}</td>
          <td class="actions"><button class="btn btn-ghost btn-sm" data-edit>Edit</button></td>
        </tr>`).join("")}</tbody></table></div>`;

    $("#add-admin").addEventListener("click", () => dialog({
      title: "Add admin",
      submit: "Create admin",
      body: `
        <div class="form-grid">
          <label>Full name<input name="full_name" maxlength="80" required></label>
          <label>Email (their login)<input name="email" type="email" required autocomplete="off"></label>
          <label>Role${roleSelect("support")}</label>
          <label>Temporary password (8+ characters)<input name="password" type="text" minlength="8" required autocomplete="off"></label>
        </div>
        <p class="role-help"></p>
        <fieldset class="group perm-wrap"><legend>What can this supporting admin manage?</legend>${permBoxes(["orders"])}</fieldset>
        <p class="muted small" style="margin:0">Give them the email and temporary password in person or by message. They can change the password in “My account”.</p>`,
      onOpen: (form) => wireRole(form),
      onSubmit: async (fd) => {
        if (String(fd.get("password")).length < 8) throw new Error("Password must be at least 8 characters.");
        await fn("create", {
          full_name: fd.get("full_name"), email: fd.get("email"), password: fd.get("password"),
          role: fd.get("role"), permissions: fd.getAll("perm")
        });
        toast("Admin created");
        route();
      }
    }));

    el.querySelector("tbody").addEventListener("click", (e) => {
      if (!e.target.closest("[data-edit]")) return;
      const a = data.find((x) => x.user_id === e.target.closest("tr").dataset.id);
      const self = a.user_id === me.user_id;
      dialog({
        title: `Edit admin: ${a.full_name || a.email}`,
        body: `
          <div class="form-grid">
            <label>Full name<input name="full_name" value="${esc(a.full_name || "")}" maxlength="80"></label>
            <label>Role${roleSelect(a.role)}</label>
          </div>
          <p class="role-help"></p>
          <fieldset class="group perm-wrap"><legend>Access</legend>${permBoxes(a.permissions)}</fieldset>
          <label class="check"><input type="checkbox" name="active" ${a.active ? "checked" : ""} ${self ? "disabled" : ""}> Account active (turn off to block sign-in to the panel)</label>
          <fieldset class="group"><legend>Reset password</legend>
            <div class="toolbar"><div class="grow"><input name="newpass" type="text" minlength="8" placeholder="New temporary password" autocomplete="off"></div>
            <button type="button" class="btn btn-ghost btn-sm" id="ad-reset">Set password</button></div>
          </fieldset>`,
        extra: self ? "" : '<button type="button" class="btn btn-danger btn-sm left" id="ad-del">Delete admin</button>',
        onOpen: (form, dlg) => {
          wireRole(form);
          $("#ad-reset", form).addEventListener("click", async () => {
            const pw = $("[name=newpass]", form).value;
            if (pw.length < 8) return toast("Password must be at least 8 characters.");
            try { await fn("reset_password", { user_id: a.user_id, password: pw }); $("[name=newpass]", form).value = ""; toast("Password changed"); }
            catch (ex) { toast(errText(ex)); }
          });
          const del = $("#ad-del", form);
          if (del) del.addEventListener("click", async () => {
            if (!confirm(`Delete admin ${a.email}? Their sign-in account is removed permanently. This cannot be undone.`)) return;
            try { await fn("delete", { user_id: a.user_id }); dlg.close(); toast("Admin deleted"); route(); }
            catch (ex) { toast(errText(ex)); }
          });
        },
        onSubmit: async (fd) => {
          const role = fd.get("role");
          const upd = {
            full_name: String(fd.get("full_name") || "").trim() || null,
            role,
            permissions: role === "support" ? fd.getAll("perm") : [],
            active: self ? true : fd.get("active") === "on"
          };
          const { error: er } = await sb.from("admins").update(upd).eq("user_id", a.user_id);
          if (er) throw new Error(/at least one active main admin/.test(er.message) ? "There must always be at least one active main admin." : er.message);
          toast("Admin updated");
          if (self) { location.reload(); return; }
          route();
        }
      });
    });
  }

  /* ==========================================================
     ACTIVITY LOG (main admin only)
     ========================================================== */
  async function viewActivity(el) {
    const { data, error } = await sb.from("audit_log").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) throw error;
    const short = (d) => { const s = JSON.stringify(d || {}); return s.length > 220 ? s.slice(0, 220) + "…" : s; };
    el.innerHTML = `<div class="table-wrap"><table class="tbl">
      <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Where</th><th>Details</th></tr></thead>
      <tbody>${data.map((r) => `<tr>
        <td style="white-space:nowrap">${when(r.created_at)}</td><td>${esc(r.actor_email || "—")}</td>
        <td><span class="pill">${esc(r.action)}</span></td><td>${esc(r.table_name)} ${esc(r.row_id || "")}</td>
        <td><code class="json">${esc(short(r.details))}</code></td></tr>`).join("") ||
        '<tr><td colspan="5" class="empty">Nothing logged yet.</td></tr>'}</tbody></table></div>
      <p class="muted small">Shows the latest 300 changes made by admins (orders, clients, menu, site info, admins).</p>`;
  }

  /* ==========================================================
     MY ACCOUNT
     ========================================================== */
  function viewAccount(el) {
    const access = me.role === "main" ? "Everything" : me.role === "staff" ? "Orders (status only)" : (me.permissions.map((p) => PERMS[p]).join(", ") || "Nothing yet — ask the main admin");
    el.innerHTML = `
      <div class="card">
        <h2>${esc(me.full_name || me.email)}</h2>
        <p style="margin:0 0 6px">${esc(me.email)}</p>
        <p class="muted" style="margin:0">${ROLES[me.role].label} · Access: ${esc(access)}</p>
      </div>
      <form class="card form" id="pw-form" style="max-width:520px">
        <h2>Change password</h2>
        <label>New password<input name="p1" type="password" minlength="8" required autocomplete="new-password"></label>
        <label>Repeat new password<input name="p2" type="password" minlength="8" required autocomplete="new-password"></label>
        <p class="form-error"></p>
        <div><button class="btn btn-primary" type="submit">Update password</button></div>
      </form>`;
    $("#pw-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target), err = $(".form-error", e.target);
      if (fd.get("p1") !== fd.get("p2")) { err.textContent = "Passwords do not match."; return; }
      if (String(fd.get("p1")).length < 8) { err.textContent = "At least 8 characters."; return; }
      const { error } = await sb.auth.updateUser({ password: fd.get("p1") });
      if (error) { err.textContent = errText(error); return; }
      err.textContent = ""; e.target.reset(); toast("Password updated");
    });
  }

  /* ---------- go ---------- */
  sb.auth.onAuthStateChange((evt) => { if (evt === "SIGNED_OUT" && me) location.reload(); });
  start();
})();
