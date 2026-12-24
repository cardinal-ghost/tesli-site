// Tesli online shop — coffee beans shipped across Georgia.
// Design: Stitch "Tesli" design system. Data: Supabase (products, shipping_regions, settings).
// Texts: i18n.js (English, Russian, Georgian, Azerbaijani).
// Orders go through the place_shop_order() database function, which recomputes every price.
{
const I = window.TESLI_I18N, LANGS = I.langs.map(l => l[0]);
const GR = ["whole","espresso","moka","filter","press","turkish"];
const ERRS = ["invalid_name","invalid_phone","invalid_email","address_required","invalid_region","unknown_product","invalid_size","too_many_orders","invalid_payment","invalid_session"];

const cfg = window.TESLI_CONFIG, PH = cfg.photos || {};
// The session is shared with the café site (same address, same storage), so one Google sign-in works on both.
const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {auth:{persistSession:true, detectSessionInUrl:true, flowType:"implicit"}});
const AU = {s:null, prof:null, err:""};

// ALL = every product sold here; P = coffee beans, G = accessories ("gear"), K = barista courses
let ALL = [], P = [], G = [], K = [], RG = [], SET = {}, FREE = 80, DISC = .15;
const S = {cart:[], orders:[], lang:"en", form:{}, sub:{step:0,coffee:null,grind:"whole",amt:250,freq:4}, f:{roast:[],proc:[],origin:[],q:"",sort:"pop"}, gcat:"all", open:false, busy:false};
const $ = i => document.getElementById(i);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const t = (k, v={}) => (I.text[S.lang][k] ?? I.text.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? {free:FREE,disc:Math.round(DISC*100)}[x] ?? "");
const C = () => I.content[S.lang] || I.content.en;
const tx = o => (o && (o[S.lang] ?? o.en)) ?? "";
const ic = (n, cls="") => `<span class="ms ${cls}" aria-hidden="true">${n}</span>`;
const money = n => (Math.round(n*100)/100).toFixed(2).replace(/\.00$/, "") + "\u00a0₾";
const byId = id => ALL.find(p => p.id === id);
const nm = p => `${tx(p.name)} ${tx(p.region)}`.trim();
const notes = p => (p.notes && (p.notes[S.lang] ?? p.notes.en)) || [];
const sizes = p => Object.keys(p.prices || {}).map(Number).sort((a,b) => a-b);
const UNITS = {en:["g","kg"], ru:["г","кг"], ka:["გ","კგ"], az:["q","kq"]};
const sizeLabel = s => { const u = UNITS[S.lang] || UNITS.en; return s >= 1000 ? `${s/1000} ${u[1]}` : `${s} ${u[0]}`; };
const grindLabel = g => t("g_" + g);
const roastLabel = r => r ? t("roast" + r) : "";
const procLabel = p => p ? (I.text[S.lang]["p_" + p] || I.text.en["p_" + p] || p[0].toUpperCase() + p.slice(1)) : "";
const unit = (p, size, freq) => { const b = Number(p.prices[String(size)]); return freq ? Math.round(b*(1-DISC)*100)/100 : b; };
const fromPrice = p => t("from", {p:money(unit(p, sizes(p)[0]))});
const days = (a, b) => { const d = a === b ? String(a) : `${a}–${b}`; return d === "1" ? t("day1") : t("days", {d}); };
const today = () => { const d = new Date(); d.setHours(12,0,0,0); return d; };
const workDays = (d, n) => { let x = new Date(d); while (n > 0) { x.setDate(x.getDate()+1); if (x.getDay() !== 0) n--; } return x; };
// Chrome has no Azerbaijani month names and would print "M01"
const azDate = (d, time) => { const x = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {timeZone:"Asia/Tbilisi", day:"numeric", month:"numeric", weekday:"short", hour:"2-digit", minute:"2-digit"}).formatToParts(d).map(p => [p.type, p.value]));
  const day = `${x.day} ${["yan","fev","mar","apr","may","iyn","iyl","avq","sen","okt","noy","dek"][x.month - 1]}`;
  return time ? `${{Mon:"B.e.",Tue:"Ç.a.",Wed:"Ç.",Thu:"C.a.",Fri:"C.",Sat:"Ş.",Sun:"B."}[x.weekday]} ${day}, ${x.hour}:${x.minute}` : day; };
const fmt = d => S.lang === "az" ? azDate(new Date(d)) : new Date(d).toLocaleDateString(I.locale[S.lang] || "en-GB", {day:"numeric", month:"short"});
const photo = (k, alt) => PH[k] ? `<div class="ph"><img src="${esc(PH[k])}" alt="${esc(alt)}" loading="lazy" data-speed="-.08" data-scale="1.18"></div>` : "";
// the drawn line from the scroll-stroke effect (one long hand-drawn loop)
const LINE = "M876.605 394.131C788.982 335.917 696.198 358.139 691.836 416.303C685.453 501.424 853.722 498.43 941.95 409.714C1016.1 335.156 1008.64 186.907 906.167 142.846C807.014 100.212 712.699 198.494 789.049 245.127C889.053 306.207 986.062 116.979 840.548 43.3233C743.932 -5.58141 678.027 57.1682 672.279 112.188C666.53 167.208 712.538 172.943 736.353 163.088C760.167 153.234 764.14 120.924 746.651 93.3868C717.461 47.4252 638.894 77.8642 601.018 116.979C568.164 150.908 557 201.079 576.467 246.924C593.342 286.664 630.24 310.55 671.68 302.614C756.114 286.446 729.747 206.546 681.86 186.442C630.54 164.898 492 209.318 495.026 287.644C496.837 334.494 518.402 366.466 582.455 367.287C680.013 368.538 771.538 299.456 898.634 292.434C1007.02 286.446 1192.67 309.384 1242.36 382.258C1266.99 418.39 1273.65 443.108 1247.75 474.477C1217.32 511.33 1149.4 511.259 1096.84 466.093C1044.29 420.928 1029.14 380.576 1033.97 324.172C1038.31 273.428 1069.55 228.986 1117.2 216.384C1152.2 207.128 1188.29 213.629 1194.45 245.127C1201.49 281.062 1132.22 280.104 1100.44 272.673C1065.32 264.464 1044.22 234.837 1032.77 201.413C1019.29 162.061 1029.71 131.126 1056.44 100.965C1086.19 67.4032 1143.96 54.5526 1175.78 86.1513C1207.02 117.17 1186.81 143.379 1156.22 166.691C1112.57 199.959 1052.57 186.238 999.784 155.164C957.312 130.164 899.171 63.7054 931.284 26.3214C952.068 2.12513 996.288 3.87363 1007.22 43.58C1018.15 83.2749 1003.56 122.644 975.969 163.376C948.377 204.107 907.272 255.122 913.558 321.045C919.727 385.734 990.968 497.068 1063.84 503.35C1111.46 507.456 1166.79 511.984 1175.68 464.527C1191.52 379.956 1101.26 334.985 1030.29 377.017C971.109 412.064 956.297 483.647 953.797 561.655C947.587 755.413 1197.56 941.828 936.039 1140.66C745.771 1285.32 321.926 950.737 134.536 1202.19C-6.68295 1391.68 -53.4837 1655.38 131.935 1760.5C478.381 1956.91 1124.19 1515 1201.28 1997.83C1273.66 2451.23 100.805 1864.7 303.794 2668.89";
/* accessories & courses */
const varLabel = (p, s) => p.meta?.unit ? t("u_" + p.meta.unit, {n:s}) : "";
const sessDate = s => new Date(s.replace(" ", "T") + ":00+04:00");   // course times are Tbilisi time
const fmtSess = s => S.lang === "az" ? azDate(sessDate(s), true) : sessDate(s).toLocaleString(I.locale[S.lang] || "en-GB", {weekday:"short", day:"numeric", month:"short", hour:"2-digit", minute:"2-digit", timeZone:"Asia/Tbilisi"});
const openSess = p => (p.meta?.sessions || []).filter(s => sessDate(s) > Date.now());
const num = n => Number(n).toLocaleString(I.locale[S.lang] || "en-GB");
// line drawings in the Latte style: one stroke colour, no fill
const GEAR = {
  scale:`<rect x="16" y="60" width="88" height="32" rx="6"/><rect x="24" y="50" width="72" height="10" rx="3"/><rect x="42" y="69" width="36" height="13" rx="2"/><path d="M49 75h7M62 75h9"/>`,
  filter:`<path d="M26 36h68L70 94H50z"/><path d="M26 36l6-8h56l6 8"/><path d="M44 36l12 58M76 36L64 94"/>`,
  dripper:`<path d="M30 28h60L72 62H48z"/><path d="M22 28h76"/><path d="M90 36c12 0 12 16 0 16"/><path d="M42 62h36v6H42z"/><path d="M40 74h40v14a12 12 0 0 1-12 12H52a12 12 0 0 1-12-12z"/><path d="M80 78h4a6 6 0 0 1 0 12h-4"/>`,
  moka:`<path d="M38 62l-6 38h56l-6-38z"/><path d="M42 62l4-30h28l4 30"/><path d="M36 62h48"/><path d="M48 32h24l-2-6H50z"/><path d="M78 40h8c6 0 6 18-2 24l-4 2"/><path d="M44 40l-10-4"/>`,
  press:`<rect x="36" y="36" width="44" height="60" rx="4"/><path d="M58 16v34M48 16h20M36 50h44"/><path d="M80 46h8a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4h-8"/><path d="M32 100h52"/>`,
  kettle:`<path d="M36 54h48l6 44H30z"/><path d="M42 54c0-14 36-14 36 0"/><path d="M54 40h12"/><path d="M36 70C22 64 18 42 8 34"/><path d="M84 62h8a8 8 0 0 1 0 16h-6"/>`,
  jug:`<path d="M36 34h42l-4 62H42z"/><path d="M36 34l-12-6"/><path d="M78 42h8a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H76"/><path d="M40 52h36"/>`,
  grinder:`<rect x="40" y="58" width="40" height="40" rx="4"/><path d="M36 58h48"/><path d="M46 58l4-16h20l4 16"/><path d="M60 42V28h24"/><circle cx="90" cy="28" r="6"/>`,
  tamper:`<rect x="48" y="20" width="24" height="46" rx="12"/><path d="M55 66h10v14"/><path d="M34 80h52v12H34z"/>`,
  course:`<path d="M26 48h60v18a28 28 0 0 1-28 28h-4a28 28 0 0 1-28-28z"/><path d="M86 54h6a9 9 0 0 1 0 18h-8"/><path d="M56 74c-10-7-10-15-4-16 2 0 4 1 4 4 0-3 2-4 4-4 6 1 6 9-4 16z"/><path d="M42 36c0-7 6-7 6-14M58 36c0-7 6-7 6-14M74 36c0-7 6-7 6-14"/>`
};
const gearSVG = k => `<svg viewBox="0 0 120 120" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GEAR[k] || GEAR.dripper}</svg>`;
const thumb = p => p.kind === "bean" || cfg.productPhotos?.[p.id] ? pic(p) : `<span class="gthumb">${pic(p)}</span>`;
const galSrc = i => esc(cfg.gallery?.[i]?.src || PH.hero || "");
// Latte-style building blocks: script kicker over an upper-case title
const kick = (s, h, tag="h2") => `<p class="scr">${s}</p><${tag} class="caps">${h}</${tag}>`;
const hero = (src, s, h, p) => `<section class="lt-hero" style="background-image:linear-gradient(rgb(12 24 18/.6),rgb(12 24 18/.74)),url('${src}')"><div class="wrap">${kick(s, h, "h1")}${p ? `<p class="lt-sub">${p}</p>` : ""}</div></section>`;
const lineSVG = () => `<svg class="sline" viewBox="0 0 1278 2319" fill="none" overflow="visible" aria-hidden="true"><path d="${LINE}" pathLength="1" stroke-width="20" stroke-linecap="round"/></svg>`;
const gallery = () => (cfg.gallery || []).length ? `<section class="sec"><div class="shead"><div><span class="eyebrow">${t("gal_eb")}</span><h2>${t("gal_t")}</h2></div></div>
  <div class="egal">${cfg.gallery.map((g, n) => `<figure tabindex="0" class="${n === 0 ? "on" : ""}"><img src="${esc(g.src)}" alt="${esc(t(g.cap))}" loading="lazy" referrerpolicy="no-referrer"><figcaption><span>0${n+1}</span>${t(g.cap)}</figcaption></figure>`).join("")}</div></section>` : "";

function save(){ try { localStorage.setItem("tesli-lang", S.lang); localStorage.setItem("tesli-shop", JSON.stringify({cart:S.cart, orders:S.orders, lang:S.lang, form:{name:S.form.name,phone:S.form.phone,email:S.form.email,region:S.form.region,addr:S.form.addr,apt:S.form.apt}})); } catch(e) {} }

/* ---------- coffee bag illustration (kraft pouch with the product's own label) ---------- */
function shade(hex, a){ const n = parseInt((hex||"#7A4A2E").slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v*a))).toString(16).padStart(2,"0"); return "#" + f(n>>16) + f(n>>8&255) + f(n&255); }
const BAG_SERIF = "Bodoni Moda,Georgia,serif";
function bagSVG(p){
  const c = p.tone || "#9D3E0A", a = esc(p.name?.en || ""), b = (p.region?.en || "").split(" · ").slice(0, 2).map(esc);
  // the label is 92 wide: text that would come closer than 6 to its edge is squeezed to fit
  const fit = (txt, perLetter) => txt.length * perLetter > 80 ? `textLength="80" lengthAdjust="spacingAndGlyphs"` : "";
  return `<svg viewBox="0 0 200 250" role="img" aria-label="${esc(nm(p))}">
  <ellipse cx="100" cy="240" rx="80" ry="8" fill="#2A1E17" opacity=".18"/>
  <path d="M36 34h128l10 200q-74 10-148 0z" fill="#C9A77F"/>
  <path d="M134 34h30l10 200q-16 2-32 3z" fill="#A9875F" opacity=".75"/>
  <path d="M40 40 30 230" stroke="#E2C9A6" stroke-width="2" opacity=".7"/>
  <rect x="34" y="16" width="132" height="24" rx="2" fill="#B8956C"/>
  <path d="M34 30h132" stroke="#8F6E49" stroke-width="1" stroke-dasharray="3 3"/>
  <rect x="54" y="78" width="92" height="128" rx="3" fill="#FCF9F4"/>
  <rect x="54" y="78" width="92" height="10" fill="${c}"/>
  <text x="100" y="114" text-anchor="middle" font-family="${BAG_SERIF}" font-weight="600" font-size="22" fill="#1C1C19">Tesli</text>
  <text x="100" y="127" text-anchor="middle" font-family="${BAG_SERIF}" font-size="7" letter-spacing="1.1" fill="#56423A">COFFEE ROASTERS</text>
  <line x1="70" y1="136" x2="130" y2="136" stroke="#DDC0B6"/>
  <text x="100" y="155" text-anchor="middle" font-family="${BAG_SERIF}" font-weight="600" font-size="15" ${fit(a, 15 * .74)} fill="${shade(c,.8)}">${a.toUpperCase()}</text>
  ${b.map((line, i) => `<text x="100" y="${169 + i*10}" text-anchor="middle" font-family="${BAG_SERIF}" font-size="8" ${fit(line, 8 * .78)} fill="#1C1C19">${line.toUpperCase()}</text>`).join("")}
  <text x="100" y="197" text-anchor="middle" font-family="${BAG_SERIF}" font-size="7" fill="#56423A">${p.label_no ? "№ " + esc(p.label_no) + " · " : ""}TBILISI</text></svg>`;
}

/* ---------- shared pieces ---------- */
// the product's picture: the real photo from config.js if there is one, otherwise the drawing
const pic = p => { const src = cfg.productPhotos?.[p.id];
  return src ? `<img class="pphoto" src="${esc(src)}" alt="${esc(nm(p))}" loading="lazy">` : p.kind === "bean" ? bagSVG(p) : gearSVG(p.kind === "course" ? "course" : p.meta?.icon); };
const picNote = p => cfg.productPhotos?.[p.id] && cfg.stockPhotos?.includes(p.id) ? `<p class="small mute pic-note">${t("photo_note")}</p>` : "";
// every product has its own address (p/<id>/). One added after the pages were last made still opens as #p-<id>.
const PAGES = window.TESLI_PAGES || [], HERE = document.documentElement.dataset.product || "";
const link = p => PAGES.includes(p.id) ? `p/${p.id}/` : `#p-${encodeURIComponent(p.id)}`;
const dots = r => r ? `<div class="roast" aria-label="${t("roast_of", {r})}">${[1,2,3,4].map(i => `<i class="${i <= r ? "f" : ""}"></i>`).join("")}<em>${roastLabel(r)}</em></div>` : "";
function card(p, full){
  return `<article class="card"><a class="pic" href="${esc(link(p))}" aria-label="${esc(nm(p))}"><span class="badge">${t("fresh")}</span>${pic(p)}</a>
  <h3><a href="${esc(link(p))}">${esc(nm(p))}</a></h3>
  <div class="sub">${full ? `${esc(tx(p.region))}, ${esc(tx(p.name))}` : `${esc(notes(p).join(", "))} · ${sizeLabel(sizes(p)[0])}`}</div>
  ${full ? `<div class="row">${notes(p).map(n => `<span class="note">${esc(n)}</span>`).join("")}</div>${dots(p.roast)}` : ""}
  <div class="foot"><span class="price">${full ? fromPrice(p) : money(unit(p, sizes(p)[0]))}</span>
  <button class="btn sm" data-quick="${esc(p.id)}" aria-label="${t("add")}: ${esc(nm(p))}">${full ? t("add") : t("add_cart")}</button></div></article>`;
}

/* ---------- views ---------- */
const V = {};
V.home = () => `<section class="hills-band" style="background-image:linear-gradient(rgb(12 24 18/.7),rgb(12 24 18/.86)),url('${esc(PH.hero || "")}')"><canvas class="hills" data-hills aria-hidden="true"></canvas>
  <div class="hb-txt"><p class="scr">${t("h_script")}</p><div class="vapor" data-vapor="${esc(JSON.stringify(t("vapor").split("|")))}"></div><p class="hb-sub">${t("hb_sub")}</p><a class="btn onphoto" href="#shop">${t("hb_btn")}</a></div></section>
  <div class="wrap scrollart" data-scrollline>${lineSVG()}
  <section class="sec lt-feat">
    ${[["dripper","f1_t","f1_p","#roastery"],["course","f2_t","f2_p","#courses"],["moka","f3_t","f3_p","#gear"]].map(([i,a,b,h]) => `<a href="${h}"><span class="lt-ico">${gearSVG(i)}</span><h3 class="caps">${t(a)}</h3><p>${t(b)}</p></a>`).join("")}
  </section>
  <div class="center" style="margin:-8px 0 clamp(36px,5vw,64px)"><a class="btn ghost" href="#roastery">${t("f_more")}</a></div>
  <section class="lt-split">${photo("hero", t("hero_t"))}
    <div class="lt-card2"><span class="badge" style="margin-bottom:14px">${ic("eco")} ${t("badge_hero")}</span>${kick(t("sp1_s"), t("hero_t"))}<p>${t("hero_p")}</p>
      <div class="row" style="gap:12px"><a class="btn" href="#shop">${t("shop_coffee")}</a><a class="btn ghost" href="#subscribe">${t("start_sub")}</a></div></div></section>
  <section class="box trust">
    <div>${ic("local_fire_department")}<div><b>${t("tr1")}</b><span>${t("tr1d")}</span></div></div>
    <div>${ic("schedule")}<div><b>${t("tr2")}</b><span>${t("tr2d")}</span></div></div>
    <div>${ic("local_shipping")}<div><b>${t("tr3")}</b><span>${t("tr3d")}</span></div></div>
  </section>
  <section class="sec">
    <div class="shead"><div><span class="eyebrow">${t("fresh_eb")}</span><h2>${t("our_coffee")}</h2></div>
      <div class="row" style="gap:16px"><a class="link" href="#shop">${t("see_all")}</a><div class="arrows"><button data-scroll="-1" aria-label="${t("prev")}">${ic("arrow_back")}</button><button data-scroll="1" aria-label="${t("next_a")}">${ic("arrow_forward")}</button></div></div></div>
    <div class="carousel" id="car" tabindex="0" aria-label="${t("our_coffee")}">${P.map(p => card(p)).join("")}</div>
  </section>
  <section class="box panel">
    <div class="shead"><div><span class="eyebrow">${t("sub_eb")}</span><h2>${t("sub_t")}</h2></div><a class="btn" href="#subscribe">${t("build_sub")}</a></div>
    <div class="steps">${[["s1","s1d"],["s2","s2d"],["s3","s3d"]].map(([a,b],i) => `<div class="step"><span class="num">${i+1}</span><h3>${t(a)}</h3><p>${t(b)}</p></div>`).join("")}</div>
  </section>
  <section class="lt-split flip">${photo("cafe", t("sp2_t"))}
    <div class="lt-card2">${kick(t("sp2_s"), t("sp2_t"))}<p>${t("sp2_p")}</p>
      <ul class="lt-list">${K.slice(0,4).map(c => `<li><span>${esc(tx(c.name))}</span><b>${money(unit(c, 1))}</b></li>`).join("")}</ul>
      <a class="btn" href="#courses">${t("sp2_btn")}</a></div></section>
  ${G.length ? `<section class="sec"><div class="shead lt-shead"><div>${kick(t("gear_s"), t("gear_t"))}</div><a class="link" href="#gear">${t("gear_all")} ${ic("arrow_forward")}</a></div>
    <div class="lt-grid">${G.slice(0,4).map(gearCard).join("")}</div></section>` : ""}
  </div>
  <section class="lt-band" style="background-image:linear-gradient(rgb(12 24 18/.58),rgb(12 24 18/.7)),url('${galSrc(3)}')"><div class="wrap">${kick(t("band_s"), t("o1_t"))}<p>${t("o1_rule")}</p><a class="btn onphoto" href="#offers">${t("band_btn")}</a></div></section>
  <div class="wrap">
  <section class="sec" style="padding-top:clamp(40px,6vw,72px)"><div class="story">
    <div><span class="eyebrow">${t("story_eb")}</span><h2>Tesli Coffee Roasters<br><span class="mute">თესლი — აქ მოხალული</span></h2><p>${t("story_p")}</p>
      <a class="link" href="#roastery">${t("visit_cafe")} ${ic("arrow_forward")}</a></div>
    <div class="photos">${photo("cafe", t("visit_cafe"))}${photo("roaster", t("story_eb"))}</div>
  </div></section>
  ${gallery()}
  <section class="box panel cta" style="background:var(--mid);margin-bottom:8px">
    <div><span class="eyebrow">${t("wholesale")}</span><h2 style="font-size:28px">${t("ws_t")}</h2><p>${t("ws_p")}</p></div>
    <a class="btn" href="#wholesale">${t("ws_btn")}</a>
  </section></div>`;

V.shop = () => {
  const origins = [...new Set(P.map(p => p.name?.en).filter(Boolean))], procs = [...new Set(P.map(p => p.process).filter(Boolean))], roasts = [...new Set(P.map(p => p.roast).filter(Boolean))].sort();
  const chk = (grp, v, l) => `<label class="check"><input type="checkbox" data-fg="${grp}" value="${esc(v)}" ${S.f[grp].includes(String(v)) ? "checked" : ""}> ${esc(l)}</label>`;
  return `<div class="wrap">
  <div class="pagehead"><h1>${t("shop_t")}</h1><p>${t("shop_p")}</p></div>
  <div class="shop">
    <aside class="filters" aria-label="${t("filters")}">
      <div class="fh"><h3>${t("filters")}</h3><button class="link" id="f-reset" style="border:0;background:none;cursor:pointer;padding:0">${t("clear")}</button></div>
      <div class="fgroup"><label for="f-q" style="font-size:14px;color:var(--ink);letter-spacing:.02em">${t("search_l")}</label><input id="f-q" type="search" placeholder="${t("search")}" value="${esc(S.f.q)}"></div>
      <div class="fgroup"><b>${t("f_origin")}</b>${origins.map(o => chk("origin", o, tx(P.find(p => p.name?.en === o).name))).join("")}</div>
      <div class="fgroup"><b>${t("roast_level")}</b><div class="row">${roasts.map(r => `<button class="chip" data-fr="${r}" aria-pressed="${S.f.roast.includes(String(r))}">${roastLabel(r)}</button>`).join("")}</div></div>
      ${procs.length ? `<div class="fgroup"><b>${t("f_process")}</b>${procs.map(p => chk("proc", p, procLabel(p))).join("")}</div>` : ""}
    </aside>
    <div>
      <div class="toolbar"><span class="small" id="count"></span>
        <label class="row" style="margin:0;gap:10px;font-size:12px">${t("sort_by")} <select id="f-sort">${[["pop","sort_pop"],["lo","sort_lo"],["hi","sort_hi"]].map(([k,l]) => `<option value="${k}" ${S.f.sort === k ? "selected" : ""}>${t(l)}</option>`).join("")}</select></label></div>
      <div class="grid" id="grid"></div>
    </div>
  </div></div>`;
};
function shopList(){
  const f = S.f, q = f.q.trim().toLowerCase();
  const r = P.filter(p => (!f.roast.length || f.roast.includes(String(p.roast))) && (!f.proc.length || f.proc.includes(p.process)) && (!f.origin.length || f.origin.includes(p.name?.en))
    && (!q || [...Object.values(p.name || {}), ...Object.values(p.region || {}), p.process, procLabel(p.process), ...Object.values(p.notes || {}).flat()].join(" ").toLowerCase().includes(q)));
  const lo = p => unit(p, sizes(p)[0]);
  r.sort({pop:(a,b) => a.sort - b.sort, lo:(a,b) => lo(a) - lo(b), hi:(a,b) => lo(b) - lo(a)}[f.sort]);
  $("count").textContent = t("showing", {n:r.length});
  $("grid").innerHTML = r.length ? r.map(p => card(p, true)).join("") : `<div class="box empty" style="grid-column:1/-1"><p>${t("no_match")}</p><button class="btn ghost" id="f-reset2">${t("clear")}</button></div>`;
}

let pd = {};
V.product = (id, keep) => {
  const p = byId(id); if (!p) return V.shop();
  if (p.kind !== "bean") return V.item(p);
  const s = sizes(p);
  if (!keep || pd.id !== id) pd = {id, size:s[0], grind:"whole", freq:null, qty:1};
  const br = C().brew[p.roast <= 1 ? "v60" : p.roast === 2 ? "press" : "espresso"];
  const r0 = RG[0];
  return `<div class="wrap">
  <div class="crumbs"><a href="#shop">${t("nav_shop")}</a> / ${esc(tx(p.name))} / ${esc(tx(p.region))}</div>
  <div class="pd">
    <div class="gal"><div class="main"><span class="badge">${t("fresh")}</span>${pic(p)}</div>${picNote(p)}</div>
    <div>
      <span class="badge">${ic("local_fire_department")} ${t("pd_badge")}</span>
      <div class="ptitle"><h1>${esc(nm(p))}</h1><span class="price" id="pd-base"></span></div>
      ${tx(p.description) ? `<p class="mute">${esc(tx(p.description))}</p>` : ""}
      <div class="facts">${[["f_country", tx(p.name)], ["f_region", tx(p.region)], ["f_process", procLabel(p.process)], ["f_roast", roastLabel(p.roast)], ["f_bag", s.map(sizeLabel).join(" / ")], ["f_lot", p.label_no ? "№" + p.label_no : ""]].filter(x => x[1]).map(([a,v]) => `<div><span>${t(a)}</span><b>${esc(v)}</b></div>`).join("")}</div>
      <div class="rbar"><div><span>${t("roast_level")}</span> <span style="float:right;text-transform:none;letter-spacing:0;font-weight:400">${roastLabel(p.roast)} (${p.roast}/4)</span><div class="segs">${[1,2,3,4].map(i => `<i class="${i <= p.roast ? "f" : ""}"></i>`).join("")}</div></div>
        <div><span>${t("notes_l")}</span><div class="row" style="margin-top:8px">${notes(p).map(n => `<span class="note">${esc(n)}</span>`).join("")}</div></div></div>
      <div class="opt"><span>${t("size")}</span><div class="tiles">${s.map(z => `<label class="tile"><input type="radio" name="size" value="${z}" ${z === pd.size ? "checked" : ""}><span><b style="font-weight:400">${sizeLabel(z)}</b><span>${money(unit(p, z))}</span></span></label>`).join("")}</div></div>
      <div class="opt"><span>${t("grind")}</span><div class="tiles g3">${GR.map(g => `<label class="tile"><input type="radio" name="grind" value="${g}" ${g === pd.grind ? "checked" : ""}><span>${grindLabel(g)}</span></label>`).join("")}</div></div>
      <div class="opt"><span>${t("freq")}</span>
        <label class="radio"><input type="radio" name="ptype" value="once" ${pd.freq ? "" : "checked"}> ${t("once")} — <b id="pr-once" style="font-weight:500"></b></label>
        <label class="radio"><input type="radio" name="ptype" value="sub" ${pd.freq ? "checked" : ""}> ${t("subsave")} — <b id="pr-sub" style="font-weight:500"></b><span class="save" style="margin-left:auto">${t("save_pct")}</span></label>
        <div class="tiles" id="freq" hidden>${[2,4].map(w => `<label class="tile"><input type="radio" name="freq" value="${w}" ${w === (pd.freq || 4) ? "checked" : ""}><span>${t("every_w", {w})}</span></label>`).join("")}</div>
      </div>
      <div class="row" style="gap:12px;flex-wrap:nowrap;margin-bottom:16px">
        <div class="stepper"><button data-q="-1" aria-label="${t("fewer")}">−</button><span id="pd-qty">1</span><button data-q="1" aria-label="${t("more")}">+</button></div>
        <button class="btn" id="pd-add" style="flex:1">${t("add_cart")} · <span id="pd-price"></span></button>
      </div>
      <div class="infobox">${ic("local_shipping")}<div><b style="color:var(--ink);font-weight:500">${t("deliv_est")}</b> ${r0 ? t("deliv_txt", {city:esc(tx(r0.name)), fee:money(r0.fee)}) : ""}</div></div>
    </div>
  </div>
  <section class="box panel" style="margin-top:clamp(40px,6vw,64px)"><div class="recipe">
    <div><span class="eyebrow">${t("brew_eb")}</span><h2 style="font-size:28px">${t("recipe_t", {name:br.name})}</h2></div>
    <div class="specs"><div><span>${t("dose")}</span><b>${br.dose}</b></div><div><span>${t("water")}</span><b>${br.water}</b></div><div><span>${t("grind")}</span><b>${br.grind}</b></div><div><span>${t("total_time")}</span><b>${br.time}</b></div></div>
  </div><div class="phases">${br.steps.map(([a,b],i) => `<div class="phase"><b>0${i+1} · ${a}</b>${b}</div>`).join("")}</div></section>
  <section class="sec" style="padding-top:clamp(40px,6vw,64px)"><div class="story">
    <div><span class="eyebrow">${t("origin_eb")}</span><h2>${t("story_t")}</h2><p>${t("origin_p", {region:esc(tx(p.region)), country:esc(tx(p.name)), proc:p.process ? t("proc_part", {p:procLabel(p.process).toLowerCase()}) : ""})}</p></div>
    <div class="photos">${photo("roaster", t("story_eb"))}${photo("cafe", t("visit_cafe"))}</div>
  </div></section>
  ${P.length > 1 ? `<section class="sec" style="border-top:1px solid var(--line)"><div class="shead"><h2>${t("also_like")}</h2><a class="link" href="#shop">${t("see_all")}</a></div><div class="grid">${P.filter(x => x.id !== id).slice(0,4).map(x => card(x)).join("")}</div></section>` : ""}
  </div>`;
};
// an accessory or a course on its own page
V.item = p => {
  const course = p.kind === "course", hash = course ? "courses" : "gear";
  const more = (course ? K : G).filter(x => x.id !== p.id).slice(0, 4);
  return `<div class="wrap">
  <div class="crumbs"><a href="#${hash}">${t(course ? "nav_courses" : "nav_gear")}</a> / ${esc(tx(p.name))}</div>
  ${course ? `<h1 class="item-h">${esc(tx(p.name))}</h1><div class="lt-courses item-one">${courseCard(p)}</div>`
  : `<div class="pd"><div class="gal"><div class="main ${cfg.productPhotos?.[p.id] ? "" : "gear"}">${pic(p)}</div>${picNote(p)}</div><div><div class="ptitle"><h1>${esc(tx(p.name))}</h1></div>${gearCard(p)}
    <p class="lt-note" style="justify-content:flex-start;text-align:left">${ic("local_shipping")} <span>${t("gear_free")} <a class="link" href="#shipping">${t("bar_link")}</a></span></p></div></div>`}
  ${more.length ? `<section class="sec"><div class="shead"><h2>${t("also_like")}</h2><a class="link" href="#${hash}">${t(course ? "nav_courses" : "gear_all")}</a></div>
    ${course ? `<ul class="lt-list">${more.map(c => `<li><a href="${esc(link(c))}">${esc(tx(c.name))}</a><b>${money(unit(c, 1))}</b></li>`).join("")}</ul>` : `<div class="lt-grid">${more.map(gearCard).join("")}</div>`}</section>` : ""}</div>`;
};
function pdPrice(){
  const p = byId(pd.id);
  $("pd-base").textContent = money(unit(p, pd.size));
  $("pr-once").textContent = money(unit(p, pd.size));
  $("pr-sub").textContent = money(unit(p, pd.size, 4));
  $("pd-price").textContent = money(unit(p, pd.size, pd.freq) * pd.qty);
  $("pd-qty").textContent = pd.qty;
  $("freq").hidden = !pd.freq;
}

/* subscription builder: 500 g = two 250 g bags */
function subLine(){ const s = S.sub; return s.amt === 1000 ? {size:1000, qty:1} : {size:250, qty:s.amt/250}; }
function subPrice(){ const p = byId(S.sub.coffee); if (!p) return {full:0, now:0}; const {size, qty} = subLine(); const sz = p.prices[String(size)] != null ? size : sizes(p)[0]; return {full:unit(p, sz)*qty, now:unit(p, sz, S.sub.freq)*qty}; }
const nextBtn = () => `${t("next")} · ${money(subPrice().now)} ${ic("arrow_forward")}`;
V.subscribe = () => {
  const s = S.sub; s.coffee ??= P[0]?.id;
  const price = subPrice(), c = byId(s.coffee);
  const names = [t("st_coffee"), t("grind"), t("st_amt"), t("st_review")];
  const steps = [
   `<h2 style="font-size:28px">${t("s1")}</h2><div class="pick">${P.map(p => `<label><input type="radio" name="sc" value="${esc(p.id)}" ${s.coffee === p.id ? "checked" : ""}><span class="th">${pic(p)}</span><span><b>${esc(nm(p))}</b><br><span class="mute">${esc(notes(p).join(", "))}</span></span></label>`).join("")}</div>`,
   `<h2 style="font-size:28px">${t("grind")}</h2><div class="tiles g3">${GR.map(g => `<label class="tile"><input type="radio" name="sg" value="${g}" ${s.grind === g ? "checked" : ""}><span>${grindLabel(g)}</span></label>`).join("")}</div>`,
   `<h2 style="font-size:28px">${t("s2")}</h2><div class="opt"><span>${t("amt_per")}</span><div class="tiles">${[250,500,1000].filter(a => a < 1000 || c?.prices["1000"] != null).map(a => `<label class="tile"><input type="radio" name="sa" value="${a}" ${s.amt === a ? "checked" : ""}><span>${sizeLabel(a)}</span></label>`).join("")}</div></div>
    <div class="opt"><span>${t("how_often")}</span><div class="tiles">${[2,4].map(w => `<label class="tile"><input type="radio" name="sf" value="${w}" ${s.freq === w ? "checked" : ""}><span>${t("every_w", {w})}</span></label>`).join("")}</div></div>`,
   `<h2 style="font-size:28px">${t("your_sub")}</h2><div class="rev">
     <div><span>${t("st_coffee")}</span><b>${esc(c ? nm(c) : "")}</b></div><div><span>${t("grind")}</span><b>${esc(grindLabel(s.grind))}</b></div>
     <div><span>${t("r_amount")}</span><b>${t("amt_every", {a:sizeLabel(s.amt), w:s.freq})}</b></div>
     <div><span>${t("usual")}</span><b><s class="mute">${money(price.full)}</s></b></div><div><span>${t("per_deliv")}</span><b class="price">${money(price.now)}</b></div></div>
     <div class="infobox ok" style="margin-bottom:16px">${ic("savings")}<div>${t("you_save", {x:money(price.full - price.now)})}</div></div>
     <button class="btn block" id="sub-add">${t("add_sub")}</button>`];
  return `<div class="wrap" style="max-width:920px">
   <div class="pagehead" style="margin-bottom:0"><span class="eyebrow">${t("sub_eb")}</span><h1>${t("build_sub")}</h1><p>${t("s2d")}</p></div>
   <div class="prog" aria-label="${t("step_of", {s:s.step + 1})}">${names.map((n,i) => `<div class="${i <= s.step ? "f" : ""}"><i></i>${n}</div>`).join("")}</div>
   <div class="box panel">${steps[s.step]}
   <div class="row" style="justify-content:space-between;margin-top:28px">
     <button class="btn ghost" id="sub-back" ${s.step === 0 ? "disabled" : ""}>${ic("arrow_back")} ${t("back")}</button>
     ${s.step < 3 ? `<button class="btn" id="sub-next">${nextBtn()}</button>` : ""}
   </div></div></div>`;
};

/* ---------- accessories ---------- */
function gearCard(p){
  const s = sizes(p), one = s.length === 1;
  return `<article class="lt-card"><a class="lt-ico" href="${esc(link(p))}" tabindex="-1" aria-hidden="true">${pic(p)}</a><h3 class="caps"><a href="${esc(link(p))}">${esc(tx(p.name))}</a></h3>${one && varLabel(p, s[0]) ? `<span class="note">${varLabel(p, s[0])}</span>` : ""}<p>${esc(tx(p.description))}</p>
  ${one ? "" : `<div class="tiles">${s.map((z,i) => `<label class="tile"><input type="radio" name="gv-${esc(p.id)}" value="${z}" ${i ? "" : "checked"}><span>${varLabel(p, z)}<span>${money(unit(p, z))}</span></span></label>`).join("")}</div>`}
  <div class="foot"><span class="price">${one ? money(unit(p, s[0])) : fromPrice(p)}</span><button class="btn sm" data-gadd="${esc(p.id)}" aria-label="${t("add_cart")}: ${esc(tx(p.name))}">${t("add_cart")}</button></div></article>`;
}
V.gear = () => {
  const cats = ["all", ...new Set(G.map(p => p.category).filter(Boolean))];
  if (!cats.includes(S.gcat)) S.gcat = "all";
  const list = G.filter(p => S.gcat === "all" || p.category === S.gcat);
  return `${hero(galSrc(4), t("gear_s"), t("gear_h"), t("gear_p"))}
  <div class="wrap sec"><div class="lt-chips" role="group" aria-label="${t("filters")}">${cats.map(c => `<button class="chip" data-gcat="${c}" aria-pressed="${S.gcat === c}">${t("cat_" + c)}</button>`).join("")}</div>
  <div class="lt-grid">${list.map(gearCard).join("")}</div>
  <p class="lt-note">${ic("local_shipping")} <span>${t("gear_free")} <a class="link" href="#shipping">${t("bar_link")}</a></span></p></div>`;
};

/* ---------- barista courses ---------- */
function courseCard(p){
  const m = p.meta || {}, ss = openSess(p), id = esc(p.id);
  return `<article class="lt-course"><span class="lt-ico">${gearSVG("course")}</span>
  <div><span class="badge">${t("lvl_" + (m.level || "beginner"))}</span><h3 class="caps"><a href="${esc(link(p))}">${esc(tx(p.name))}</a></h3><p>${esc(tx(p.description))}</p>
   <ul class="lt-facts"><li>${ic("schedule")} ${t("c_hours", {h:num(m.hours)})} · ${m.days > 1 ? t("c_days", {d:m.days}) : t("c_days1")}</li><li>${ic("group")} ${t("c_seats", {n:m.seats || 6})}</li></ul></div>
  <div class="lt-book"><span class="price">${money(unit(p, 1))}</span><small class="mute">${t("c_per")}</small>
   ${ss.length ? `<label for="cs-${id}">${t("c_date")}</label><select id="cs-${id}">${ss.map(s => `<option value="${esc(s)}">${fmtSess(s)}</option>`).join("")}</select>
   <label for="cp-${id}">${t("c_people")}</label><select id="cp-${id}">${Array.from({length:Math.min(m.seats || 6, 6)}, (_, i) => `<option>${i + 1}</option>`).join("")}</select>
   <button class="btn block" data-cadd="${id}">${t("c_book")}</button>` : `<p class="mute">${t("c_none")}</p>`}</div></article>`;
}
V.courses = () => `${hero(esc(PH.cafe || ""), t("crs_s"), t("crs_h"), t("crs_p"))}
  <div class="wrap sec"><div class="lt-courses">${K.map(courseCard).join("")}</div>
  <section class="lt-split flip" style="margin-top:clamp(48px,7vw,96px)">${photo("roaster", t("c_inc_t"))}
   <div class="lt-card2">${kick(t("c_inc_s"), t("c_inc_t"))}<ul class="lt-ticks">${["c_inc1","c_inc2","c_inc3","c_inc4"].map(k => `<li>${ic("check")} ${t(k)}</li>`).join("")}</ul>
    <h3 class="caps" style="margin-top:24px">${t("c_how_t")}</h3><p>${t("c_how_p")}</p><p class="small mute">${ic("redeem")} ${t("c_gift")}</p></div></section></div>`;

/* ---------- shipping ---------- */
V.shipping = () => `${hero(esc(PH.roaster || ""), t("shp_s"), t("shp_h"), t("shp_p"))}
  <div class="wrap sec" style="max-width:1100px">
  <section class="lt-feat">${[["local_fire_department","shp1","shp1d"],["inventory_2","shp2","shp2d"],["local_shipping","shp3","shp3d"]].map(([i,a,b], n) => `<div><span class="lt-ico ms">${i}</span><h3 class="caps">0${n+1} · ${t(a)}</h3><p>${t(b)}</p></div>`).join("")}</section>
  <section class="sec"><div class="center">${kick(t("shp_rates_s"), t("shp_rates"))}</div>
   <div class="lt-tblw"><table class="lt-tbl"><thead><tr><th>${t("shp_region")}</th><th>${t("shp_fee")}</th><th>${t("shp_time")}</th></tr></thead>
   <tbody>${RG.map(r => `<tr><td>${esc(tx(r.name))}</td><td>${money(r.fee)}</td><td>${days(r.days_min, r.days_max)}</td></tr>`).join("")}</tbody></table></div>
   <div class="infobox ok" style="margin-top:20px">${ic("savings")}<div>${t("shp_free")}</div></div></section>
  <section class="lt-cols">${[["storefront","shp_pick_t","shp_pick_p"],["assignment_return","shp_ret_t","shp_ret_p"],["school","shp_crs_t","shp_crs_p"]].map(([i,a,b]) => `<div class="box"><span class="ms lt-mi">${i}</span><h3 class="caps">${t(a)}</h3><p>${t(b)}</p></div>`).join("")}</section>
  <p class="lt-note">${ic("help")} <span>${t("shp_q")} <a class="link" href="#faq">${t("shp_faq")}</a></span></p></div>`;

/* ---------- opening offers ---------- */
V.offers = () => {
  const addr = tx(SET.address) || "Tbilisi";
  return `${hero(galSrc(3), t("off_s"), t("off_h"), t("off_p"))}
  <div class="wrap sec"><div class="lt-offers">${["menu_book","local_cafe","loyalty","schedule"].map((i, n) => `<article class="lt-offer"><span class="num">0${n+1}</span><span class="ms lt-mi">${i}</span><h3 class="caps">${t(`o${n+1}_t`)}</h3>
   <dl><dt>${t("o_for")}</dt><dd>${t(`o${n+1}_for`)}</dd><dt>${t("o_rule")}</dt><dd>${t(`o${n+1}_rule`)}</dd></dl></article>`).join("")}</div>
  <p class="lt-note">${ic("info")} <span>${t("off_note")}</span></p>
  <section class="sec"><div class="center">${kick(t("news_s"), t("news_h"))}</div>
   <div class="lt-posts">${[2,1,0].map((g, n) => `<article class="lt-post"><div class="ph"><img src="${galSrc(g)}" alt="" loading="lazy" referrerpolicy="no-referrer"></div><div><span class="eyebrow">${t(`post${n+1}_l`)}</span><p>${esc(t(`post${n+1}`, {addr}))}</p></div></article>`).join("")}</div>
   ${SET.instagram ? `<div class="center" style="margin-top:28px"><a class="btn ghost" href="${esc(SET.instagram)}" rel="noopener" target="_blank">${t("follow")}</a></div>` : ""}</section></div>`;
};

/* ---------- cart ---------- */
function lineInfo(l){
  const p = byId(l.id); if (!p || p.prices[String(l.size)] == null) return null;
  if (p.kind === "course" && !openSess(p).includes(l.session)) return null;
  const meta = p.kind === "course" ? `${t("k_course")} · ${fmtSess(l.session)}`
    : p.kind === "gear" ? varLabel(p, l.size)
    : `${sizeLabel(l.size)} · ${grindLabel(l.grind)}${l.freq ? " · " + t("meta_sub", {w:l.freq}) : ""}`;
  return {p, each:unit(p, l.size, l.freq), meta};
}
// shipping is charged on coffee and accessories only; a cart of courses alone has nothing to ship
function totals(){
  let sub = 0, phys = 0;
  for (const l of S.cart) { const i = lineInfo(l); if (!i) continue; sub += i.each * l.qty; if (i.p.kind !== "course") phys += i.each * l.qty; }
  const co = S.cart.length > 0 && S.cart.every(l => byId(l.id)?.kind === "course");
  const pick = co || S.form.ship === "pickup", r = RG.find(x => x.id === S.form.region) || RG[0];
  const ship = !S.cart.length || pick || phys >= FREE || !r ? 0 : Number(r.fee);
  return {sub, phys, ship, total:sub + ship, r, pick, co};
}
const maxQty = l => byId(l.id)?.kind === "course" ? (byId(l.id).meta?.seats || 6) : 20;
function addLine(l){
  const k = x => [x.id, x.size, x.grind, x.freq || 0, x.session || ""].join("|");
  const ex = S.cart.find(x => k(x) === k(l));
  if (ex) ex.qty = Math.min(maxQty(l), ex.qty + l.qty); else S.cart.push(l);
  save(); drawCart(); toast(t("added"));
  for (const c of [$("cart-count")]) { c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
}
function drawCart(){
  S.cart = S.cart.filter(l => !ALL.length || lineInfo(l));
  const n = S.cart.reduce((a,l) => a + l.qty, 0);
  $("cart-count").textContent = n;
  const cafe = SiteNav.cafeCartCount();
  document.querySelector("[data-cart-total]").textContent = n + cafe || "";
  $("cafe-cart-link").hidden = !cafe; $("cafe-cart-link").textContent = t("cart_in_cafe", {n:cafe});
  $("cart-title").textContent = `${t("your_cart")}${n ? ` (${n})` : ""}`;
  const T = totals(), left = FREE - T.phys, pct = Math.min(100, Math.round(T.phys/FREE*100));
  $("cart-ship").innerHTML = S.cart.length && !T.co ? `<div class="t"><span>${left > 0 ? t("add_free", {x:`<b>${money(left)}</b>`}) : `<b>${t("got_free")}</b>`}</span><span class="small">${pct}%</span></div><div class="bar"><i style="width:${pct}%"></i></div>` : "";
  $("cart-ship").hidden = !S.cart.length || T.co;
  $("cart-lines").innerHTML = S.cart.length ? S.cart.map((l,i) => { const {p,each,meta} = lineInfo(l); return `<div class="line"><div class="th">${thumb(p)}</div><div>
    <div class="lt"><b>${esc(nm(p))}</b><span class="price" style="font-size:16px">${money(each*l.qty)}</span></div><div class="meta">${esc(meta)}</div>
    <div class="lr"><div class="stepper sm"><button data-cq="${i}" data-d="-1" aria-label="${t("fewer")}">−</button><span>${l.qty}</span><button data-cq="${i}" data-d="1" aria-label="${t("more")}">+</button></div><button class="rm" data-rm="${i}">${t("remove")}</button></div></div></div>`; }).join("")
    + `<div class="giftnote"><label class="check" style="font-size:14px"><input type="checkbox" id="gift-on" ${S.form.giftOn ? "checked" : ""}> ${t("gift_on")}</label><textarea id="f-gift" placeholder="${t("gift_ph")}" maxlength="180" ${S.form.giftOn ? "" : "hidden"}>${esc(S.form.gift || "")}</textarea></div>`
    : `<div class="empty"><p class="mute">${t("empty_cart")}</p><a class="btn" href="#shop" data-close>${t("shop_coffee")}</a></div>`;
  $("cart-foot").innerHTML = S.cart.length ? `<div class="tot"><span>${t("subtotal")}</span><b>${money(T.sub)}</b></div><p>${t("ship_calc")}</p><a class="btn block" href="#checkout" data-close>${t("proceed")}</a>` : "";
  $("cart-foot").hidden = !S.cart.length;
  if (location.hash === "#checkout") drawSummary();
}
function openCart(o){ S.open = o; $("drawer").classList.toggle("open", o); $("scrim").classList.toggle("open", o); $("drawer").setAttribute("aria-hidden", !o); if (o) $("cart-close").focus(); }
let tt; function toast(m){ const e = $("toast"); e.textContent = m; e.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("show"), 1800); }

/* ---------- checkout ---------- */
V.checkout = () => {
  if (!S.cart.length) return `<div class="wrap"><div class="pagehead"><h1>${t("checkout")}</h1></div><div class="box empty"><p class="mute">${t("empty_cart")}</p><a class="btn" href="#shop">${t("shop_coffee")}</a></div></div>`;
  const f = S.form; f.ship ??= "courier"; f.pay ??= "cash"; if (!RG.some(r => r.id === f.region)) f.region = RG[0]?.id;
  const v = k => esc(f[k] ?? "");
  return `<div class="wrap">
  <div class="pagehead" style="border:0;margin-bottom:0;display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap"><div><h1>${t("checkout")}</h1><p>${t("co_p")}</p></div><a class="link" href="#shop">${ic("arrow_back")} ${t("back_shop")}</a></div>
  <form class="co" id="co" novalidate><div>
   <section class="box cos"><h2><i>1</i>${t("contact")}</h2><div class="f2">
     <div class="w"><label for="f-name">${t("full_name")}</label><input id="f-name" autocomplete="name" maxlength="80" value="${v("name")}" required></div>
     <div><label for="f-phone">${t("phone")}</label><input id="f-phone" type="tel" autocomplete="tel" placeholder="+995 5__ __ __ __" maxlength="20" value="${v("phone")}" required><div class="hint">${t("phone_h")}</div></div>
     <div><label for="f-email">${t("email")}</label><input id="f-email" type="email" autocomplete="email" maxlength="120" value="${v("email")}" required><div class="hint">${t("email_h")}</div></div></div></section>
   <section class="box cos"><h2><i>2</i>${t("delivery")}</h2>
     <div class="tiles2" id="ship-tiles">
       <label class="tile2"><input type="radio" name="ship" value="courier" ${f.ship === "courier" ? "checked" : ""}><span>${ic("local_shipping")}<span>${t("courier")}<small>${t("door")} · <span id="ship-c-r"></span></small></span></span></label>
       <label class="tile2"><input type="radio" name="ship" value="pickup" ${f.ship === "pickup" ? "checked" : ""}><span>${ic("storefront")}<span>${t("pickup")}<small>${t("pickup_ready")}</small></span></span></label></div>
     <div class="f2" id="addr" ${f.ship === "pickup" ? "hidden" : ""}>
      <div class="w"><label for="f-region">${t("region_city")}</label><select id="f-region">${RG.map(r => `<option value="${esc(r.id)}" ${f.region === r.id ? "selected" : ""}>${esc(tx(r.name))} — ${money(r.fee)}, ${days(r.days_min, r.days_max)}</option>`).join("")}</select></div>
      <div><label for="f-addr">${t("street")}</label><input id="f-addr" autocomplete="street-address" maxlength="200" value="${v("addr")}"></div>
      <div><label for="f-apt">${t("apt")}</label><input id="f-apt" maxlength="50" value="${v("apt")}"></div>
      <div class="w"><label for="f-note">${t("cnote")}</label><input id="f-note" maxlength="300" value="${v("note")}" placeholder="${t("cnote_ph")}"></div></div>
     <div class="infobox" id="eta" style="margin-top:16px"></div></section>
   <section class="box cos"><h2><i>3</i>${t("payment")}</h2>
     <label class="radio"><input type="radio" name="pay" value="cash" ${f.pay === "cash" ? "checked" : ""}><span><span id="pay-cash-l">${t("cash")}</span><small id="pay-cash-s">${t("cash_s")}</small></span>${ic("payments")}</label>
     <label class="radio"><input type="radio" name="pay" value="bank" ${f.pay === "bank" ? "checked" : ""}><span>${t("bank")}<small>${t("bank_s")}</small></span>${ic("account_balance")}</label>
     <label class="radio"><input type="radio" name="pay" value="card" disabled><span>${t("card")}<small>${t("soon")}</small></span>${ic("credit_card")}</label></section>
   <section class="box cos"><h2><i>4</i>${t("review")}</h2><div class="rev" id="rev"></div>
     <div class="infobox ok">${ic("verified")}<div><b style="font-weight:500">${t("roasted48")}</b><br>${t("roasted48_s")}</div></div></section>
  </div>
  <aside class="box cos"><h2 style="margin-bottom:8px">${t("summary")}</h2><div id="co-lines"></div><div class="sum" id="co-sum" style="margin-top:16px"></div>
   <div class="err" id="co-err" role="alert"></div>
   <button class="btn block" type="submit" id="co-submit" style="margin-top:18px">${t("place")} ${ic("arrow_forward")}</button>
   <p class="small mute" style="margin-top:12px;text-align:center">${t("consent")}</p></aside>
  </form></div>`;
};
function drawSummary(){
  if (!$("co-sum")) return; const T = totals(), f = S.form;
  $("co-lines").innerHTML = S.cart.map(l => { const {p,each,meta} = lineInfo(l); return `<div class="line" style="grid-template-columns:56px 1fr;padding:14px 0"><div class="th">${thumb(p)}</div><div><div class="lt"><b style="font-size:18px">${esc(nm(p))}</b><span>${money(each*l.qty)}</span></div><div class="meta" style="margin:0">${esc(meta)} · ${t("qty")} ${l.qty}</div></div></div>`; }).join("")
    + (f.giftOn && f.gift ? `<p class="badge" style="margin-top:12px">${ic("redeem")} ${t("gift_note")}: “${esc(f.gift)}”</p>` : "");
  $("co-sum").innerHTML = `<div><span>${t("subtotal")}</span><span>${money(T.sub)}</span></div><div><span>${t("shipping")}</span><span>${T.ship ? money(T.ship) : t("free")}</span></div><div class="tot"><span>${t("total")}</span><span>${money(T.total)}</span></div>`;
  $("ship-c-r").textContent = T.phys >= FREE ? t("free") : T.r ? t("from_fee", {fee:money(T.r.fee)}) : "";
  $("ship-tiles").hidden = T.co;
  const d0 = workDays(today(), 2);
  $("eta").innerHTML = ic(T.co ? "school" : "schedule") + `<div>${T.co ? t("co_course_only") : T.pick ? t("pick_eta", {d:fmt(d0)}) : T.r ? `${t("eta", {city:esc(tx(T.r.name))})} <b style="color:var(--ink);font-weight:500">${fmt(workDays(d0, T.r.days_min))}${T.r.days_max > T.r.days_min ? "–" + fmt(workDays(d0, T.r.days_max)) : ""}</b>` : ""}</div>`;
  $("addr").hidden = T.pick;
  $("pay-cash-l").textContent = T.pick ? t("cash_pick") : t("cash");
  $("pay-cash-s").textContent = T.pick ? t("cash_pick_s") : t("cash_s");
  const addr = [f.addr, f.apt].filter(Boolean).join(", ");
  $("rev").innerHTML = `<div><span>${t("contact")}</span><b>${esc([f.phone, f.email].filter(Boolean).join(" · ") || "—")}</b></div><div><span>${t("r_dest")}</span><b>${T.pick ? t("pick_at") : esc([addr, T.r && tx(T.r.name)].filter(Boolean).join(", ") || "—")}</b></div><div><span>${t("shipping")}</span><b>${T.pick ? t("free") : `${esc(T.r ? tx(T.r.name) : "")} (${T.ship ? money(T.ship) : t("free")})`}</b></div><div><span>${t("payment")}</span><b>${f.pay === "bank" ? t("bank") : T.pick ? t("at_cafe") : t("cash")}</b></div>`;
}
async function placeOrder(e){
  e.preventDefault(); if (S.busy) return;
  const f = S.form, pick = totals().pick, need = ["name","phone","email", ...(pick ? [] : ["addr"])];
  const bad = [];
  for (const k of need) { const el = $("f-" + k), val = (f[k] || "").trim(); const ok = val && (k !== "email" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) && (k !== "phone" || val.replace(/\D/g,"").length >= 7); el.classList.toggle("invalid", !ok); if (!ok) bad.push(el); }
  if (bad.length) { $("co-err").textContent = t("fill_fields"); bad[0].focus(); return; }
  S.busy = true; $("co-submit").disabled = true; $("co-submit").textContent = t("placing"); $("co-err").textContent = "";
  const note = [f.note, f.giftOn && f.gift ? "Gift note: " + f.gift : ""].filter(Boolean).join(" | ");
  const {data, error} = await sb.rpc("place_shop_order", {
    p_name:f.name, p_phone:f.phone, p_email:f.email, p_method:pick ? "pickup" : "delivery", p_region:f.region,
    p_address:pick ? null : [f.addr, f.apt].filter(Boolean).join(", "), p_note:note || null, p_payment:f.pay, p_lang:S.lang,
    p_items:S.cart.map(l => ({id:l.id, size:String(l.size), grind:l.grind || null, qty:l.qty, freq:l.freq || null, session:l.session || null}))});
  S.busy = false;
  if (error) {
    const code = ERRS.find(k => (error.message || "").includes(k));
    $("co-err").textContent = code ? t("e_" + code) : t("order_fail");
    $("co-submit").disabled = false; $("co-submit").innerHTML = `${t("place")} ${ic("arrow_forward")}`; return;
  }
  TesliVisits.order("shop/checkout");
  S.orders.unshift({token:data.token, no:data.order_no, date:Date.now()});
  S.cart = []; f.note = ""; f.gift = ""; f.giftOn = false; save(); drawCart();
  location.hash = "order-" + data.token;
}

/* ---------- order page & orders list ---------- */
async function fetchOrder(token){ const {data, error} = await sb.rpc("get_shop_order", {p_token:token}); return error ? null : data; }
const itemName = i => byId(i.id) ? nm(byId(i.id)) : i.name;
const itemMeta = i => i.kind === "course" ? `${t("k_course")} · ${fmtSess(i.session)}`
  : i.kind === "gear" ? (byId(i.id) ? varLabel(byId(i.id), i.size) : "")
  : `${sizeLabel(i.size)} · ${grindLabel(i.grind)}${i.freq ? " · " + t("meta_sub", {w:i.freq}) : ""}`;
const statusLabel = (s, pick) => pick && (s === "ready" || s === "done") ? t("st_" + s + "_pick") : t("st_" + s);
function timeline(o){
  const d0 = new Date(o.created_at), pick = o.method === "pickup";
  const ship = workDays(d0, 2), eta = workDays(ship, o.days_min || 1);
  const st = [["new",d0],["preparing",workDays(d0,1)],["ready",ship],["done",pick ? ship : eta]];
  if (o.status === "cancelled") return `<p class="badge warn">${t("cancelled")}</p>`;
  const cur = st.findIndex(s => s[0] === o.status);
  return `<div class="tl">${st.map(([k,d],i) => `<div class="${i < cur ? "done" : i === cur ? "now" : ""}"><span></span><b>${statusLabel(k, pick)}</b><span>${i <= cur ? "" : "~"}${fmt(d)}</span></div>`).join("")}</div>`;
}
const payLabel = o => o.payment === "bank" ? t("pay_bank") : o.method === "pickup" ? t("pay_cafe") : t("pay_cash");
V.order = async token => {
  const o = token && await fetchOrder(token);
  if (!o) return `<div class="wrap"><div class="pagehead"><h1>${t("nf_t")}</h1><p>${t("nf_p")}</p></div><a class="btn" href="#shop">${t("shop_coffee")}</a></div>`;
  const pick = o.method === "pickup", eta = workDays(workDays(new Date(o.created_at), 2), o.days_min || 1);
  return `<div class="wrap" style="max-width:1040px">
  <div class="pagehead" style="border:0;margin-bottom:8px"><span class="badge">${ic("check_circle")} ${t("order_no", {no:esc(o.order_no)})}</span><h1 style="margin-top:16px">${t("thanks")}</h1>
  <p>${pick ? t("o_pick") : t("o_eta", {city:esc(tx(o.region)), d:fmt(eta)})} ${o.payment === "bank" ? t("o_bank") : ""} ${t("o_bookmark")}</p></div>
  <div class="two">
   <section class="box cos"><h2>${t("status")}: ${esc(statusLabel(o.status, pick))}</h2>${timeline(o)}${o.tracking_no ? `<div class="infobox ok">${ic("local_shipping")}<div>${t("tracking")} <b>${esc(o.tracking_no)}</b></div></div>` : `<p class="small mute">${t("tracking_soon")}</p>`}</section>
   <section class="box cos"><h2>${t("summary")}</h2>${(o.items || []).map(i => `<div class="line" style="grid-template-columns:1fr auto;padding:12px 0"><div><b style="font-family:var(--serif);font-weight:400;font-size:18px">${i.qty} × ${esc(itemName(i))}</b><div class="meta" style="margin:0">${esc(itemMeta(i))}</div></div><span>${money(i.line_total)}</span></div>`).join("")}
   <div class="sum" style="margin-top:14px"><div><span>${t("subtotal")}</span><span>${money(o.subtotal)}</span></div><div><span>${t("shipping")}</span><span>${Number(o.ship_fee) ? money(o.ship_fee) : t("free")}</span></div><div class="tot"><span>${t("total")}</span><span>${money(o.total)}</span></div></div>
   <p class="small mute" style="margin-top:12px">${t("payment")}: ${payLabel(o)}</p></section>
  </div>
  <div class="row" style="margin-top:24px;gap:12px"><a class="btn" href="#shop">${t("keep")}</a><a class="btn ghost" href="#account">${t("orders")}</a></div></div>`;
};
/* ---------- customer account (Google sign-in via Supabase Auth) ---------- */
const G_LOGO = `<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.5 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6C12.3 13.4 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.8A14.5 14.5 0 0 1 9.5 24c0-1.7.3-3.3.9-4.8l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.7-3.9-13.6-9.4l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>`;
async function loadProfile(){
  AU.prof = null; const u = AU.s?.user; if (!u) return;
  let {data} = await sb.from("customers").select("id,email,full_name,avatar_url,phone,address,lang").eq("id", u.id).maybeSingle();
  if (!data) { // safety net if the sign-up trigger did not run
    const m = u.user_metadata || {};
    data = (await sb.from("customers").insert({id:u.id, email:u.email, provider:(u.app_metadata || {}).provider || "google",
      full_name:(m.full_name || m.name || "").slice(0,80) || null, avatar_url:m.avatar_url || m.picture || null, lang:S.lang}).select("id,email,full_name,avatar_url,phone,address,lang").maybeSingle()).data;
  }
  AU.prof = data || {id:u.id, email:u.email, full_name:(u.user_metadata || {}).full_name};
  const f = S.form, p = AU.prof; // prefill checkout, never overwrite what the customer typed
  if (!f.name && p.full_name) f.name = p.full_name; if (!f.email && p.email) f.email = p.email;
  if (!f.phone && p.phone) f.phone = p.phone; if (!f.addr && p.address) f.addr = p.address; save();
}
function authUI(){
  const a = $("account-link"), img = AU.prof?.avatar_url;
  authUI.icon ??= a.innerHTML;
  a.innerHTML = img ? `<img src="${esc(img)}" alt="" referrerpolicy="no-referrer" class="avatar">` : authUI.icon;
}
async function refreshAuth(s){
  AU.s = s; try { await loadProfile(); } catch(e) { console.warn(e); }
  authUI(); if (["account"].includes(location.hash.slice(1))) route(true);
}
async function googleIn(btn){
  btn.disabled = true; AU.err = "";
  try { sessionStorage.setItem("tesli-after-login", location.hash || "#account"); } catch(e) {}
  const {data, error} = await sb.auth.signInWithOAuth({provider:"google", options:{redirectTo:new URL("./", document.baseURI).href, queryParams:{prompt:"select_account"}, skipBrowserRedirect:true}});
  if (error || !data?.url) { btn.disabled = false; $("acc-err").textContent = t("acc_err"); console.warn("Google sign-in:", error); return; }
  location.href = data.url;
}
function accBox(){
  const p = AU.prof;
  if (!AU.s || !p) return `<section class="box cos acc"><h2>${t("acc_t")}</h2><p class="mute">${t("acc_why")}</p>
    <button class="btn gbtn" id="g-in" type="button">${G_LOGO}<span>${t("acc_google")}</span></button>
    <p class="small mute" style="margin-top:12px">${t("acc_note")}</p><p class="small err" id="acc-err" role="alert">${esc(AU.err)}</p></section>`;
  return `<section class="box cos acc"><div class="acc-me">${p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="" referrerpolicy="no-referrer">` : ic("account_circle")}
    <div><h2 style="margin:0">${esc(p.full_name || p.email || "")}</h2><p class="small mute" style="margin:2px 0 0">${t("acc_hi", {e:esc(p.email || "")})}</p></div></div>
    <form id="acc-form" novalidate><div class="f2">
     <div class="w"><label for="a-name">${t("acc_name")}</label><input id="a-name" maxlength="80" autocomplete="name" value="${esc(p.full_name || "")}"></div>
     <div class="w"><label for="a-phone">${t("acc_phone")}</label><input id="a-phone" maxlength="20" type="tel" autocomplete="tel" value="${esc(p.phone || "")}"></div>
     <div class="w"><label for="a-addr">${t("acc_addr")}</label><input id="a-addr" maxlength="300" autocomplete="street-address" value="${esc(p.address || "")}"></div></div>
     <div class="row" style="gap:12px;margin-top:16px;align-items:center"><button class="btn">${t("acc_save")}</button><button class="btn ghost" id="g-out" type="button">${t("acc_out")}</button><span class="small mute" id="acc-msg" role="status"></span></div>
    </form></section>`;
}
async function saveProfile(e){
  e.preventDefault(); const b = e.target.querySelector("button"); b.disabled = true;
  const row = {full_name:$("a-name").value.trim().slice(0,80) || null, phone:$("a-phone").value.trim().slice(0,20) || null, address:$("a-addr").value.trim().slice(0,300) || null, lang:S.lang};
  const {error} = await sb.from("customers").update(row).eq("id", AU.s.user.id);
  b.disabled = false; $("acc-msg").textContent = error ? t("order_fail") : t("acc_saved");
  if (!error) { Object.assign(AU.prof, row); const f = S.form; if (row.full_name) f.name = row.full_name; if (row.phone) f.phone = row.phone; if (row.address) f.addr = row.address; save(); }
}
async function initAuth(){
  const h = location.hash, back = h.includes("access_token=") || h.includes("error_description=");
  if (h.includes("error_description=")) AU.err = t("acc_err");
  const {data} = await sb.auth.getSession(); // also reads the session Google sent back in the address
  if (back) { let to = "#account"; try { to = sessionStorage.getItem("tesli-after-login") || to; sessionStorage.removeItem("tesli-after-login"); } catch(e) {}
    history.replaceState(null, "", location.pathname + location.search + to); }
  await refreshAuth(data.session);
  sb.auth.onAuthStateChange((ev, s) => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "USER_UPDATED") setTimeout(() => refreshAuth(s), 0); });
}

V.account = async () => {
  let mine = [];
  if (AU.s) { const {data} = await sb.from("orders").select("public_token").eq("customer_id", AU.s.user.id).eq("channel","shop").order("created_at",{ascending:false}).limit(30); mine = (data || []).map(o => o.public_token); }
  const toks = [...new Set([...mine, ...S.orders.map(x => x.token)])].slice(0,20);
  const list = await Promise.all(toks.map(async token => ({token, o:await fetchOrder(token)})));
  const ok = list.filter(x => x.o).sort((a,b) => new Date(b.o.created_at) - new Date(a.o.created_at));
  const subs = ok.flatMap(x => (x.o.items || []).filter(i => i.freq).map(i => ({...i, no:x.o.order_no})));
  return `<div class="wrap">
  <div class="pagehead"><h1>${t("orders")}</h1><p>${t("acc_p")}</p></div>
  ${accBox()}
  <div class="two">
  <section class="box cos"><h2>${t("orders")}</h2><div class="olist">${ok.length ? ok.map(x => `<div><span><a href="#order-${esc(x.token)}" style="font-family:var(--serif);font-size:18px">${esc(x.o.order_no)}</a> · <span class="mute small">${fmt(x.o.created_at)}</span><br><span class="badge" style="margin-top:6px">${esc(statusLabel(x.o.status, x.o.method === "pickup"))}</span></span><span class="row" style="gap:12px"><span class="price" style="font-size:18px">${money(x.o.total)}</span><button class="btn ghost sm" data-reorder="${esc(x.token)}">${t("reorder")}</button></span></div>`).join("") : `<p class="mute">${t("no_orders")}</p><a class="btn" href="#shop">${t("shop_coffee")}</a>`}</div></section>
  <section class="box cos"><h2>${t("nav_sub")}</h2>${subs.length ? `<div class="olist">${subs.map(s => `<div><span><b style="font-family:var(--serif);font-weight:400;font-size:18px">${esc(itemName(s))}</b><br><span class="small mute">${sizeLabel(s.size)} · ${esc(grindLabel(s.grind))} · ${t("meta_sub", {w:s.freq})} · ${t("from_order", {no:esc(s.no)})}</span></span></div>`).join("")}</div><p class="small mute" style="margin-top:12px">${t("sub_change")}</p>` : `<p class="mute">${t("no_subs")}</p><a class="btn ghost" href="#subscribe">${t("start_sub")}</a>`}</section>
  </div></div>`;
};

/* ---------- roastery, brew guides, FAQ, wholesale ---------- */
V.roastery = () => {
  const c = C(), fees = RG.map(r => `${tx(r.name)} ${money(r.fee)}`).join(", ");
  return `<div class="wrap">
  <section class="sec" style="padding-bottom:24px"><div class="hero">
    <div class="txt"><span class="badge" style="margin-bottom:22px">${ic("eco")} ${t("story_eb")}</span><h1>${t("story_t")}</h1><p>${t("story_p")}</p><p style="margin-top:-12px">${t("story_p2")}</p></div>
    ${photo("roaster", t("story_eb"))}</div></section>
  <section class="sec"><span class="eyebrow">${t("process_eb")}</span><h2>${t("process_t")}</h2>
   <div class="steps" style="margin-top:24px">${c.steps.map(([a,b],i) => `<div class="step"><span class="num">${i+1}</span><h3>${a}</h3><p>${b}</p></div>`).join("")}</div></section>
  <section class="sec" id="brew"><span class="eyebrow">${t("at_home")}</span><h2>${t("brew_guides")}</h2><div class="guides" style="margin-top:24px">
   ${c.guides.map(([n,g,r,s]) => `<div class="guide"><h3>${n}</h3><div class="row"><span class="note">${t("grind_word", {g})}</span><span class="note">${r}</span></div><ol>${s.map(x => `<li>${x}</li>`).join("")}</ol></div>`).join("")}
  </div></section>
  <section class="sec" id="faq" style="max-width:860px"><span class="eyebrow">${t("ship_returns")}</span><h2>${t("faq_t")}</h2>
   ${c.faq.map(([q,a]) => `<details><summary>${q}</summary><p>${esc(a.replace("{fees}", fees).replace("{free}", FREE).replace("{disc}", Math.round(DISC*100)))}</p></details>`).join("")}
  </section>
  <section class="box panel" id="wholesale"><div class="two">
   <div><span class="eyebrow">${t("wholesale")}</span><h2>${t("ws_t")}</h2><p class="mute" style="font-size:18px">${t("ws_long")}</p></div>
   <form id="ws" novalidate><div class="f2">
    <div><label for="w-name">${t("biz")}</label><input id="w-name" required></div><div><label for="w-contact">${t("contact_p")}</label><input id="w-contact"></div>
    <div class="w"><label for="w-kg">${t("per_month")}</label><select id="w-kg">${["kg1","kg2","kg3","kg4"].map(k => `<option>${t(k)}</option>`).join("")}</select></div>
    <div class="w"><label for="w-msg">${t("message")}</label><textarea id="w-msg"></textarea></div></div>
    <button class="btn block" style="margin-top:16px">${ic("chat")} ${t("send_wa")}</button><p class="small mute" id="ws-msg" role="status" style="margin-top:10px">${t("wa_hint")}</p></form>
  </div></section></div>`;
};

/* ---------- router ---------- */
let seq = 0;
async function route(keep){
  let h = location.hash.slice(1);
  if (h === "cart") { history.replaceState(null, "", location.pathname + location.search); h = ""; openCart(true); }
  if (h.startsWith("p-") && PAGES.includes(h.slice(2)) && h.slice(2) !== HERE) { location.replace(`p/${h.slice(2)}/${location.search}`); return; } // old links
  h = h || (HERE ? "p-" + HERE : "home");
  const my = ++seq;
  let tab = h, anchor = null, html;
  if (h.startsWith("p-")) { html = V.product(h.slice(2), keep); const kd = byId(h.slice(2))?.kind; tab = kd === "course" ? "courses" : kd === "gear" ? "gear" : "shop"; }
  else if (h.startsWith("order-")) { $("view").innerHTML = `<div class="loading">${t("loading_order")}</div>`; html = await V.order(h.slice(6)); tab = "account"; }
  else if (h === "account") { $("view").innerHTML = `<div class="loading">${t("loading_orders")}</div>`; html = await V.account(); }
  else if (["brew","faq","wholesale"].includes(h)) { html = V.roastery(); anchor = h; tab = h === "brew" ? "brew" : "roastery"; }
  else if (V[h]) html = V[h]();
  else { html = V.home(); tab = "home"; }
  if (my !== seq) return;
  $("view").innerHTML = html;
  window.TesliFX?.mount($("view"));
  document.querySelectorAll("[data-tab]").forEach(a => a.classList.toggle("on", a.dataset.tab === (tab === "courses" ? "courses" : "shop")));
  document.querySelectorAll("[data-sub]").forEach(a => a.classList.toggle("on", a.dataset.sub === tab));
  const cur = h.startsWith("p-") && byId(h.slice(2)), head = cur ? nm(cur) : tab === "home" ? "" : $("view").querySelector("h1")?.textContent.trim();
  document.title = (head ? head + " — " : "") + (head ? "Tesli Coffee Roasters" : t("title_home"));
  TesliVisits.view("shop/" + (cur ? "p/" + cur.id : h.startsWith("order-") ? "order" : V[h] || anchor ? h : "home")); // never the order's private address
  if (h === "shop") shopList();
  if (h.startsWith("p-") && byId(h.slice(2))?.kind === "bean") pdPrice();
  if (h === "checkout") drawSummary();
  if (anchor && !keep) $(anchor)?.scrollIntoView(); else if (!keep) scrollTo(0, 0);
}
const darkQ = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (document.documentElement.getAttribute("data-theme") || (darkQ.matches ? "dark" : "light")) === "dark";
function syncTheme(){ document.documentElement.classList.toggle("is-dark", isDark()); }
darkQ.addEventListener("change", syncTheme); syncTheme();
function applyLang(){
  document.documentElement.lang = S.lang;
  document.querySelectorAll("[data-k]").forEach(e => e.textContent = t(e.dataset.k));
  document.querySelectorAll("[data-ka]").forEach(e => e.setAttribute("aria-label", t(e.dataset.ka)));
  $("lang-select").value = S.lang;
  $("ft-address").textContent = tx(SET.address) || "Tbilisi, Georgia";
  $("ft-hours1").textContent = tx(SET.hours_weekdays); $("ft-hours2").textContent = tx(SET.hours_weekend);
}

/* ---------- events ---------- */
document.addEventListener("error", e => { if (e.target.tagName === "IMG") e.target.closest(".ph")?.remove(); }, true);
document.addEventListener("click", e => {
  if (e.target.closest("#theme-toggle")) {
    const next = isDark() ? "light" : "dark"; document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("tesli-theme", next); } catch(e) {} syncTheme(); return;
  }
  const q = e.target.closest("[data-quick]");
  if (q) { const p = byId(q.dataset.quick); addLine({id:p.id, size:sizes(p)[0], grind:"whole", freq:null, qty:1}); return; }
  const gc = e.target.closest("[data-gcat]"); if (gc) { S.gcat = gc.dataset.gcat; route(true); return; }
  const ga = e.target.closest("[data-gadd]");
  if (ga) { const p = byId(ga.dataset.gadd), v = document.querySelector(`input[name="gv-${CSS.escape(p.id)}"]:checked`); addLine({id:p.id, size:v ? +v.value : sizes(p)[0], grind:null, freq:null, qty:1}); return; }
  const ca = e.target.closest("[data-cadd]");
  if (ca) { const id = ca.dataset.cadd, s = $("cs-" + id)?.value; if (!s) return; addLine({id, size:1, grind:null, freq:null, session:s, qty:+$("cp-" + id).value}); return; }
  const sc = e.target.closest("[data-scroll]"); if (sc) { $("car").scrollBy({left:sc.dataset.scroll*300, behavior:"smooth"}); return; }
  const fr = e.target.closest("[data-fr]"); if (fr) { const v = fr.dataset.fr, a = S.f.roast; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); fr.setAttribute("aria-pressed", a.includes(v)); shopList(); return; }
  if (e.target.closest("#f-reset,#f-reset2")) { S.f = {roast:[], proc:[], origin:[], q:"", sort:"pop"}; route(true); return; }
  const dq = e.target.closest("[data-q]"); if (dq) { pd.qty = Math.max(1, Math.min(20, pd.qty + Number(dq.dataset.q))); pdPrice(); return; }
  if (e.target.closest("#pd-add")) { addLine({id:pd.id, size:pd.size, grind:pd.grind, freq:pd.freq, qty:pd.qty}); return; }
  const cq = e.target.closest("[data-cq]"); if (cq) { const i = +cq.dataset.cq, l = S.cart[i]; l.qty = Math.min(maxQty(l), l.qty + Number(cq.dataset.d)); if (l.qty < 1) S.cart.splice(i, 1); save(); drawCart(); return; }
  const rm = e.target.closest("[data-rm]"); if (rm) { S.cart.splice(+rm.dataset.rm, 1); save(); drawCart(); return; }
  const gi = e.target.closest("#g-in"); if (gi) { googleIn(gi); return; }
  if (e.target.closest("#g-out")) { sb.auth.signOut().then(() => { AU.s = null; AU.prof = null; authUI(); route(true); }); return; }
  if (e.target.closest("#cart-btn,#tab-cart")) { openCart(true); return; }
  if (e.target.closest("#cart-close,#scrim,[data-close]")) { openCart(false); return; }
  if (e.target.closest("#sub-next")) { S.sub.step++; route(true); return; }
  if (e.target.closest("#sub-back")) { S.sub.step--; route(true); return; }
  if (e.target.id === "sub-add") { const s = S.sub, {size, qty} = subLine(); addLine({id:s.coffee, size, grind:s.grind, freq:s.freq, qty}); S.sub.step = 0; openCart(true); route(true); return; }
  const ro = e.target.closest("[data-reorder]");
  if (ro) { fetchOrder(ro.dataset.reorder).then(o => { for (const i of o?.items || []) if (byId(i.id) && i.kind !== "course") addLine({id:i.id, size:i.size, grind:i.grind || null, freq:i.freq || null, qty:i.qty}); openCart(true); }); }
});
document.addEventListener("change", e => {
  const el = e.target, n = el.name;
  if (el.id === "lang-select") { S.lang = el.value; save(); applyLang(); route(true); drawCart(); return; }
  if (el.dataset.fg) { const a = S.f[el.dataset.fg]; el.checked ? a.push(el.value) : a.splice(a.indexOf(el.value), 1); shopList(); }
  else if (n === "size") { pd.size = +el.value; pdPrice(); }
  else if (n === "grind") pd.grind = el.value;
  else if (n === "ptype") { pd.freq = el.value === "sub" ? +(document.querySelector("input[name=freq]:checked")?.value || 4) : null; pdPrice(); }
  else if (n === "freq") { pd.freq = +el.value; pdPrice(); }
  else if (n === "sc") { S.sub.coffee = el.value; if (S.sub.amt === 1000 && byId(el.value)?.prices["1000"] == null) S.sub.amt = 500; $("sub-next").innerHTML = nextBtn(); }
  else if (n === "sg") S.sub.grind = el.value;
  else if (n === "sa" || n === "sf") { S.sub[n === "sa" ? "amt" : "freq"] = +el.value; $("sub-next").innerHTML = nextBtn(); }
  else if (n === "ship" || n === "pay") { S.form[n] = el.value; drawSummary(); }
  else if (el.id === "gift-on") { S.form.giftOn = el.checked; $("f-gift").hidden = !el.checked; if (el.checked) $("f-gift").focus(); }
  else if (el.id === "f-region") { S.form.region = el.value; save(); drawSummary(); }
  else if (el.id === "f-sort") { S.f.sort = el.value; shopList(); }
});
document.addEventListener("input", e => {
  const id = e.target.id;
  if (id === "f-q") { S.f.q = e.target.value; shopList(); }
  else if (id.startsWith("f-") && !["f-sort","f-region"].includes(id)) { S.form[id.slice(2)] = e.target.value; e.target.classList.remove("invalid"); save(); if ($("rev")) drawSummary(); }
});
document.addEventListener("submit", e => {
  if (e.target.id === "co") placeOrder(e);
  if (e.target.id === "acc-form") saveProfile(e);
  if (e.target.id === "ws") {
    e.preventDefault(); const name = $("w-name").value.trim(); $("w-name").classList.toggle("invalid", !name);
    if (!name) { $("ws-msg").textContent = t("biz_need"); return; }
    const msg = `${t("wa_head")}\n${t("wa_biz")}: ${name}\n${t("wa_contact")}: ${$("w-contact").value}\n${t("wa_kg")}: ${$("w-kg").value}\n${$("w-msg").value}`;
    window.open(`https://wa.me/${String(SET.whatsapp || "").replace(/\D/g,"")}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && S.open) openCart(false);
  if (document.activeElement?.id === "car" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) $("car").scrollBy({left:(e.key === "ArrowRight" ? 1 : -1)*300, behavior:"smooth"});
});
addEventListener("hashchange", () => { openCart(false); route(); });

/* ---------- start ---------- */
function pickLang(saved){
  const q = new URLSearchParams(location.search).get("lang"); if (LANGS.includes(q)) return q;
  if (LANGS.includes(saved)) return saved;
  for (const l of navigator.languages || [navigator.language || "en"]) { const c = String(l).slice(0,2).toLowerCase(); if (LANGS.includes(c)) return c; }
  return "en";
}
async function start(){
  let ls = {}; try { ls = JSON.parse(localStorage.getItem("tesli-shop") || "{}"); } catch(e) {}
  S.cart = ls.cart || []; S.orders = ls.orders || []; let site = null; try { site = localStorage.getItem("tesli-lang"); } catch(e) {}
  S.lang = pickLang(site || ls.lang); S.form = ls.form || {};
  $("ft-year").textContent = new Date().getFullYear();
  applyLang();
  if (!HERE) $("view").innerHTML = `<div class="loading">${t("loading")}</div>`; // a product page already shows its text
  const [p, r, s] = await Promise.all([
    sb.from("products").select("id,kind,category,prices,roast,process,tone,label_no,name,description,region,notes,meta,sort").in("kind",["bean","gear","course"]).eq("active",true).order("sort"),
    sb.from("shipping_regions").select("id,name,fee,days_min,days_max,sort").eq("active",true).order("sort"),
    sb.from("settings").select("key,value")]);
  if (p.error || r.error) {
    if (HERE) return;
    $("view").innerHTML = `<div class="wrap"><div class="pagehead"><h1>${t("break_t")}</h1><p>${t("break_p")}</p></div></div>`;
    console.error(p.error || r.error); return;
  }
  ALL = p.data; P = ALL.filter(x => x.kind === "bean"); G = ALL.filter(x => x.kind === "gear"); K = ALL.filter(x => x.kind === "course"); RG = r.data; SET = Object.fromEntries((s.data || []).map(x => [x.key, x.value]));
  FREE = Number(SET.shop_free_shipping ?? 80); DISC = Number(SET.shop_sub_discount ?? .15);
  if (SET.whatsapp) $("ft-wa").href = "https://wa.me/" + String(SET.whatsapp).replace(/\D/g, ""); else $("ft-wa").remove();
  if (SET.instagram) $("ft-ig").href = SET.instagram; else $("ft-ig").remove();
  await initAuth().catch(e => console.warn("auth:", e));
  applyLang(); drawCart(); route(true);
}
start();
}
