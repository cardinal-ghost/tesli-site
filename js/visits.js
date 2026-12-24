// Visitor counting without cookies, accounts or personal data.
// It only adds 1 to a daily total: which page, and which post or site the visitor came from.
// A link such as …/tesli-site/?utm_source=instagram&utm_campaign=opening-post tells posts apart
// (make these links in the admin panel under "Visitors").
window.TesliVisits = (function () {
  "use strict";
  const URL_ = "https://plcxdfkpgeftnvmeadam.supabase.co/rest/v1/rpc/log_visit";
  const KEY = "sb_publishable_CTIVQXdOnYKvE6kvCdcFig_sOgvl0yI";
  const SITES = [[/instagram\.com$/, "instagram"], [/(facebook\.com|fb\.com|fb\.me)$/, "facebook"], [/tiktok\.com$/, "tiktok"],
    [/(^|\.)google\.[a-z.]+$/, "google"], [/(whatsapp\.com|wa\.me)$/, "whatsapp"], [/(t\.me|telegram\.org)$/, "telegram"],
    [/youtube\.com$/, "youtube"], [/bing\.com$/, "bing"], [/yandex\.[a-z.]+$/, "yandex"]];
  const clean = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };

  // count only real visitors on the live site: not local previews, and not a browser signed in to the admin panel
  const on = location.protocol === "https:" && !get(localStorage, "tesli-admin-auth");

  function origin() {
    const q = new URLSearchParams(location.search);
    if (q.get("utm_source")) return { source: clean(q.get("utm_source")) || "other", campaign: clean(q.get("utm_campaign")) };
    let host = "";
    try { host = new URL(document.referrer).hostname; } catch (e) {}
    if (!host || host === location.hostname) return { source: "direct", campaign: "" };
    if (host === "accounts.google.com" || host.endsWith(".supabase.co")) return { source: "direct", campaign: "" }; // back from sign-in
    const known = SITES.find(([re]) => re.test(host));
    return { source: known ? known[1] : clean(host.replace(/^www\./, "")) || "other", campaign: "" };
  }

  // where this visit began; kept until the tab is closed, so a later order is counted for the same post
  let from = null, first = false;
  try { from = JSON.parse(get(sessionStorage, "tesli-from") || "null"); } catch (e) {}
  if (!from || new URLSearchParams(location.search).get("utm_source")) {
    first = !from; from = origin();
    try { sessionStorage.setItem("tesli-from", JSON.stringify(from)); } catch (e) {}
  }

  function send(event, path) {
    if (!on) return;
    fetch(URL_, {
      method: "POST", keepalive: true,
      headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_event: event, p_path: path, p_source: from.source, p_campaign: from.campaign })
    }).catch(() => {});
  }
  let last = "";
  return {
    view(path) {
      path = String(path).toLowerCase().replace(/[^a-z0-9/_-]+/g, "").slice(0, 60);
      if (!path || path === last) return;
      last = path;
      if (first) { first = false; send("visit", path); }
      send("view", path);
    },
    order(path) { send("order", path); }
  };
})();
