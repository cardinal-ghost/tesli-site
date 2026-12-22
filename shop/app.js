// Tesli online shop — coffee beans shipped across Georgia.
// Design: Stitch "Tesli" design system. Data: Supabase (products, shipping_regions, settings).
// Orders go through the place_shop_order() database function, which recomputes every price.
{
const L = {
en: {nav_shop:"Shop",nav_sub:"Subscriptions",nav_roastery:"Our roastery",cart:"Cart",your_cart:"Your cart",t_home:"Home",t_sub:"Subscribe",
foot_tag:"Coffee & seeds. Roasted in Tbilisi, shipped across Georgia.",all_coffee:"All coffee",learn:"Learn",brew_guides:"Brew guides",wholesale:"Wholesale",visit:"Visit & pickup",ship_returns:"Shipping & returns",
badge_hero:"Small-batch Tbilisi roastery",hero_t:"Roasted in Tbilisi. Delivered across Georgia.",hero_p:"Every coffee bean is a seed. Small-batch specialty coffee roasted in our Tbilisi café and shipped within 48 hours.",
shop_coffee:"Shop coffee",start_sub:"Start a subscription",tr1:"Roasted to order",tr1d:"Small batches, roasted after you order",tr2:"Shipped within 48 h",tr2d:"Next-day in Tbilisi, 1–3 days nationwide",tr3:"Free shipping over {free} ₾",tr3d:"Across Georgia, or free café pickup",
fresh_eb:"Fresh off the drum",our_coffee:"Our coffees",see_all:"View all coffees",add:"Add",add_cart:"Add to cart",fresh:"Roasted to order",from:"From",
sub_eb:"Never run out of beans",sub_t:"Fresh coffee on your schedule",build_sub:"Build your subscription",
s1:"Pick your coffee & grind",s1d:"Whole bean or ground for espresso, moka pot, filter, French press or Turkish.",s2:"Choose your rhythm",s2d:"Delivered every 2 or 4 weeks, {disc}% off every bag. Pause or skip anytime.",s3:"Roasted & shipped fresh",s3d:"Roasted in Tbilisi and delivered to your door across Georgia.",
story_eb:"Our roastery",story_t:"Every bean is a seed",story_p:"Tesli means “seed” in Georgian. Each coffee bean is the seed of a cherry, grown by farmers far away and roasted here in Tbilisi, in small batches, in full view of our café.",visit_cafe:"Visit our Tbilisi café",
shop_t:"Shop",shop_p:"Small-batch specialty coffee roasted in Tbilisi and shipped within 48 hours.",filters:"Filters",clear:"Clear all",showing:"Showing {n} coffees",sort_by:"Sort by",search:"Coffee or tasting note",sort_pop:"Popular",sort_lo:"Price: low to high",sort_hi:"Price: high to low",
size:"Bag size",grind:"Grind",freq:"Purchase frequency",once:"One-time purchase",subsave:"Subscribe & save {disc}%",every:"Every",weeks:"weeks",
checkout:"Checkout",place:"Place order",subtotal:"Subtotal",shipping:"Shipping",total:"Total",free:"Free",empty_cart:"Your cart is empty.",keep:"Keep shopping",proceed:"Proceed to checkout",
contact:"Contact",delivery:"Delivery",payment:"Payment",review:"Review",summary:"Order summary",courier:"Delivery across Georgia",pickup:"Free pickup at Tesli café",
thanks:"Thank you — your order is in",orders:"Orders",reorder:"Reorder"},
ka: {nav_shop:"მაღაზია",nav_sub:"გამოწერა",nav_roastery:"ჩვენი სახალავი",cart:"კალათა",your_cart:"თქვენი კალათა",t_home:"მთავარი",t_sub:"გამოწერა",
foot_tag:"ყავა და თესლი. შემწვარი თბილისში, მიტანით მთელ საქართველოში.",all_coffee:"ყველა ყავა",learn:"გაიგე მეტი",brew_guides:"მომზადების გზამკვლევი",wholesale:"საბითუმო",visit:"ვიზიტი და გატანა",ship_returns:"მიწოდება და დაბრუნება",
badge_hero:"მცირე პარტიების სახალავი თბილისში",hero_t:"შემწვარი თბილისში. მიტანით მთელ საქართველოში.",hero_p:"ყავის ყოველი მარცვალი თესლია. სპეშელთი ყავა, შემწვარი ჩვენს თბილისის კაფეში და გაგზავნილი 48 საათში.",
shop_coffee:"ყავის ყიდვა",start_sub:"გამოწერის დაწყება",tr1:"ვხალავთ შეკვეთით",tr1d:"მცირე პარტიები, თქვენი შეკვეთის შემდეგ",tr2:"გაგზავნა 48 საათში",tr2d:"თბილისში მეორე დღეს, რეგიონებში 1–3 დღე",tr3:"უფასო მიტანა {free} ₾-დან",tr3d:"მთელ საქართველოში ან უფასო გატანა კაფედან",
fresh_eb:"ახლად შემწვარი",our_coffee:"ჩვენი ყავა",see_all:"ყველა ყავა",add:"დამატება",add_cart:"კალათაში დამატება",fresh:"ვხალავთ შეკვეთით",from:"დან",
sub_eb:"ყავა არასდროს გაგითავდებათ",sub_t:"ახალი ყავა თქვენი გრაფიკით",build_sub:"გამოწერის შექმნა",
s1:"აირჩიეთ ყავა და დაფქვა",s1d:"მარცვალი ან დაფქული ესპრესოსთვის, მოკასთვის, ფილტრისთვის, ფრენჩ-პრესისთვის ან თურქულისთვის.",s2:"აირჩიეთ რიტმი",s2d:"ყოველ 2 ან 4 კვირაში, {disc}% ფასდაკლებით. შეჩერება ნებისმიერ დროს.",s3:"შემწვარი და გაგზავნილი",s3d:"შემწვარი თბილისში, მიტანით თქვენს კარამდე.",
story_eb:"ჩვენი სახალავი",story_t:"ყველა მარცვალი თესლია",story_p:"თესლი — ყავის ყოველი მარცვალი ნაყოფის თესლია, მოყვანილი შორეულ ფერმებში და შემწვარი აქ, თბილისში, მცირე პარტიებით, ჩვენი კაფის თვალწინ.",visit_cafe:"ეწვიეთ ჩვენს კაფეს",
shop_t:"მაღაზია",shop_p:"მცირე პარტიებით შემწვარი სპეშელთი ყავა, გაგზავნილი 48 საათში.",filters:"ფილტრები",clear:"გასუფთავება",showing:"ნაჩვენებია {n} ყავა",sort_by:"დალაგება",search:"ყავა ან გემო",sort_pop:"პოპულარული",sort_lo:"ფასი: ზრდადობით",sort_hi:"ფასი: კლებადობით",
size:"ზომა",grind:"დაფქვა",freq:"შეძენის სიხშირე",once:"ერთჯერადი შეძენა",subsave:"გამოწერა და {disc}% დაზოგვა",every:"ყოველ",weeks:"კვირაში",
checkout:"გაფორმება",place:"შეკვეთის გაფორმება",subtotal:"ჯამი",shipping:"მიტანა",total:"სულ",free:"უფასო",empty_cart:"კალათა ცარიელია.",keep:"ყიდვის გაგრძელება",proceed:"გაფორმებაზე გადასვლა",
contact:"კონტაქტი",delivery:"მიტანა",payment:"გადახდა",review:"გადახედვა",summary:"შეკვეთის შეჯამება",courier:"მიტანა მთელ საქართველოში",pickup:"უფასო გატანა Tesli-ს კაფედან",
thanks:"გმადლობთ — შეკვეთა მიღებულია",orders:"შეკვეთები",reorder:"ხელახლა შეკვეთა"}};

const GR = [["whole","Whole bean"],["espresso","Espresso"],["moka","Moka pot"],["filter","Filter (V60)"],["press","French press"],["turkish","Turkish"]];
const ROAST = ["","Light","Medium","Medium-dark","Dark"];
const BREW = {
  v60:{name:"V60 pour-over",dose:"15 g",water:"250 ml · 93 °C",grind:"Medium-fine",time:"2:45",steps:[["Bloom (0:00–0:45)","Rinse the paper filter, add the coffee and pour 40 ml of water to wet all grounds. Wait 45 seconds."],["Main pour (0:45–1:45)","Pour slowly in circles to 180 ml, keeping the water level steady."],["Final pour (1:45–2:45)","Top up to 250 ml, give a gentle swirl and let it draw down by 2:45."]]},
  press:{name:"French press",dose:"30 g",water:"500 ml · 94 °C",grind:"Coarse",time:"4:00",steps:[["Steep (0:00–1:00)","Add coffee and all the water. Stir once after a minute."],["Wait (1:00–4:00)","Leave it alone. At 4 minutes skim the crust off the top."],["Press & pour","Press gently and pour all of it, so it doesn't over-extract."]]},
  espresso:{name:"Espresso",dose:"18 g",water:"36 g out",grind:"Fine",time:"0:28",steps:[["Dose & tamp","Grind fresh, dose 18 g, level and tamp evenly."],["Extract","Pull 36 g of espresso in 27–30 seconds."],["Taste & adjust","Sour? Grind finer. Bitter? Grind coarser."]]}};
const STATUS = {new:"Order received",preparing:"Roasting and packing",ready:"Shipped",done:"Delivered",cancelled:"Cancelled"};
const ERR = {invalid_name:"Please enter your name.",invalid_phone:"Please enter a valid phone number.",invalid_email:"Please enter a valid email.",address_required:"Please enter your delivery address.",
  invalid_region:"Please choose a region.",unknown_product:"A coffee in your cart is no longer available. Please remove it and try again.",invalid_size:"A size in your cart is no longer available.",
  too_many_orders:"Too many orders from this phone in the last few minutes. Please wait and try again.",invalid_payment:"Please choose a payment method."};

const cfg = window.TESLI_CONFIG, PH = cfg.photos || {};
const sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {auth:{persistSession:false}});

let P = [], RG = [], SET = {}, FREE = 80, DISC = .15;
const S = {cart:[], orders:[], lang:"en", form:{}, sub:{step:0,coffee:null,grind:"whole",amt:250,freq:4}, f:{roast:[],proc:[],origin:[],q:"",sort:"pop"}, open:false, busy:false};
const $ = i => document.getElementById(i);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const t = (k, v={}) => (L[S.lang][k] ?? L.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? {free:FREE,disc:Math.round(DISC*100)}[x] ?? "");
const tx = o => (o && (o[S.lang] ?? o.en)) ?? "";
const ic = (n, cls="") => `<span class="ms ${cls}" aria-hidden="true">${n}</span>`;
const money = n => (Math.round(n*100)/100).toFixed(2).replace(/\.00$/, "") + " ₾";
const byId = id => P.find(p => p.id === id);
const nm = p => `${tx(p.name)} ${tx(p.region)}`.trim();
const notes = p => (p.notes && (p.notes[S.lang] ?? p.notes.en)) || [];
const sizes = p => Object.keys(p.prices || {}).map(Number).sort((a,b) => a-b);
const sizeLabel = s => s >= 1000 ? (s/1000) + " kg" : s + " g";
const grindLabel = g => (GR.find(x => x[0] === g) || [g,g])[1];
const unit = (p, size, freq) => { const b = Number(p.prices[String(size)]); return freq ? Math.round(b*(1-DISC)*100)/100 : b; };
const fromPrice = p => S.lang === "ka" ? `${money(unit(p, sizes(p)[0]))} ${t("from")}` : `${t("from")} ${money(unit(p, sizes(p)[0]))}`;
const today = () => { const d = new Date(); d.setHours(12,0,0,0); return d; };
const workDays = (d, n) => { let x = new Date(d); while (n > 0) { x.setDate(x.getDate()+1); if (x.getDay() !== 0) n--; } return x; };
const fmt = d => new Date(d).toLocaleDateString(S.lang === "ka" ? "ka-GE" : "en-GB", {day:"numeric", month:"short"});
const photo = (k, alt) => PH[k] ? `<div class="ph"><img src="${esc(PH[k])}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer"></div>` : "";

function save(){ try { localStorage.setItem("tesli-shop", JSON.stringify({cart:S.cart, orders:S.orders, lang:S.lang, form:{name:S.form.name,phone:S.form.phone,email:S.form.email,region:S.form.region,addr:S.form.addr,apt:S.form.apt}})); } catch(e) {} }

/* ---------- coffee bag illustration (kraft pouch with the product's own label) ---------- */
function shade(hex, a){ const n = parseInt((hex||"#7A4A2E").slice(1), 16); const f = v => Math.max(0, Math.min(255, Math.round(v*a))).toString(16).padStart(2,"0"); return "#" + f(n>>16) + f(n>>8&255) + f(n&255); }
function bagSVG(p){
  const c = p.tone || "#9D3E0A", a = esc(p.name?.en || ""), b = esc(p.region?.en || "");
  return `<svg viewBox="0 0 200 250" role="img" aria-label="${a} coffee bag">
  <ellipse cx="100" cy="240" rx="80" ry="8" fill="#2A1E17" opacity=".18"/>
  <path d="M36 34h128l10 200q-74 10-148 0z" fill="#C9A77F"/>
  <path d="M134 34h30l10 200q-16 2-32 3z" fill="#A9875F" opacity=".75"/>
  <path d="M40 40 30 230" stroke="#E2C9A6" stroke-width="2" opacity=".7"/>
  <rect x="34" y="16" width="132" height="24" rx="2" fill="#B8956C"/>
  <path d="M34 30h132" stroke="#8F6E49" stroke-width="1" stroke-dasharray="3 3"/>
  <rect x="54" y="78" width="92" height="128" rx="3" fill="#FCF9F4"/>
  <rect x="54" y="78" width="92" height="10" fill="${c}"/>
  <text x="100" y="114" text-anchor="middle" font-family="Newsreader,Georgia,serif" font-weight="600" font-size="22" fill="#1C1C19">Tesli</text>
  <text x="100" y="127" text-anchor="middle" font-family="DM Sans,sans-serif" font-size="7" letter-spacing="1.5" fill="#56423A">COFFEE &amp; SEEDS${p.label_no ? " · №" + esc(p.label_no) : ""}</text>
  <line x1="70" y1="136" x2="130" y2="136" stroke="#DDC0B6"/>
  <text x="100" y="155" text-anchor="middle" font-family="Newsreader,Georgia,serif" font-size="15" fill="${shade(c,.8)}">${a.toUpperCase()}</text>
  <text x="100" y="170" text-anchor="middle" font-family="DM Sans,sans-serif" font-size="${b.length > 18 ? 6.5 : 8}" letter-spacing="1" fill="#1C1C19">${b.toUpperCase()}</text>
  <text x="100" y="194" text-anchor="middle" font-family="DM Sans,sans-serif" font-size="6.5" letter-spacing="1" fill="#56423A">ROASTED IN TBILISI</text></svg>`;
}

/* ---------- shared pieces ---------- */
const dots = r => r ? `<div class="roast" aria-label="Roast level ${r} of 4">${[1,2,3,4].map(i => `<i class="${i <= r ? "f" : ""}"></i>`).join("")}<em>${ROAST[r]}</em></div>` : "";
function card(p, full){
  return `<article class="card"><a class="pic" href="#p-${esc(p.id)}" aria-label="${esc(nm(p))}"><span class="badge">${t("fresh")}</span>${bagSVG(p)}</a>
  <h3><a href="#p-${esc(p.id)}">${esc(tx(p.name))} ${esc(tx(p.region))}</a></h3>
  <div class="sub">${full ? `${esc(tx(p.region))}, ${esc(tx(p.name))}` : `${esc(notes(p).join(", "))} · ${sizeLabel(sizes(p)[0])}`}</div>
  ${full ? `<div class="row">${notes(p).map(n => `<span class="note">${esc(n)}</span>`).join("")}</div>${dots(p.roast)}` : ""}
  <div class="foot"><span class="price">${full ? fromPrice(p) : money(unit(p, sizes(p)[0]))}</span>
  <button class="btn sm" data-quick="${esc(p.id)}" aria-label="${t("add")} ${esc(nm(p))}">${full ? t("add") : t("add_cart")}</button></div></article>`;
}

/* ---------- views ---------- */
const V = {};
V.home = () => `<div class="wrap">
  <section class="sec" style="padding-bottom:24px"><div class="hero">
    <div class="txt"><span class="badge" style="margin-bottom:22px">${ic("eco")} ${t("badge_hero")}</span>
      <h1>${t("hero_t")}</h1><p>${t("hero_p")}</p>
      <div class="row" style="gap:14px"><a class="btn" href="#shop">${t("shop_coffee")}</a><a class="btn ghost" href="#subscribe">${t("start_sub")}</a></div></div>
    ${photo("hero","Freshly roasted beans pouring from the roaster drum into the cooling tray")}
  </div></section>
  <section class="box trust">
    <div>${ic("local_fire_department")}<div><b>${t("tr1")}</b><span>${t("tr1d")}</span></div></div>
    <div>${ic("schedule")}<div><b>${t("tr2")}</b><span>${t("tr2d")}</span></div></div>
    <div>${ic("local_shipping")}<div><b>${t("tr3")}</b><span>${t("tr3d")}</span></div></div>
  </section>
  <section class="sec">
    <div class="shead"><div><span class="eyebrow">${t("fresh_eb")}</span><h2>${t("our_coffee")}</h2></div>
      <div class="row" style="gap:16px"><a class="link" href="#shop">${t("see_all")}</a><div class="arrows"><button data-scroll="-1" aria-label="Previous">${ic("arrow_back")}</button><button data-scroll="1" aria-label="Next">${ic("arrow_forward")}</button></div></div></div>
    <div class="carousel" id="car" tabindex="0" aria-label="${t("our_coffee")}">${P.map(p => card(p)).join("")}</div>
  </section>
  <section class="box panel">
    <div class="shead"><div><span class="eyebrow">${t("sub_eb")}</span><h2>${t("sub_t")}</h2></div><a class="btn" href="#subscribe">${t("build_sub")}</a></div>
    <div class="steps">${[["s1","s1d"],["s2","s2d"],["s3","s3d"]].map(([a,b],i) => `<div class="step"><span class="num">${i+1}</span><h3>${t(a)}</h3><p>${t(b)}</p></div>`).join("")}</div>
  </section>
  <section class="sec" style="padding-top:clamp(40px,6vw,72px)"><div class="story">
    <div><span class="eyebrow">${t("story_eb")}</span><h2>Tesli — Coffee &amp; seeds<br><span class="mute">თესლი — აქ შემწვარი</span></h2><p>${t("story_p")}</p>
      <a class="link" href="#roastery">${t("visit_cafe")} ${ic("arrow_forward")}</a></div>
    <div class="photos">${photo("cafe","Inside the Tesli café in Tbilisi")}${photo("roaster","Roaster checking freshly roasted beans")}</div>
  </div></section>
  <section class="box panel cta" style="background:var(--mid);margin-bottom:8px">
    <div><span class="eyebrow">${t("story_eb")}</span><h2 style="font-size:28px">Coffee for offices, cafés and hotels</h2><p>Regular deliveries of fresh 1 kg bags and help dialling in your grinder.</p></div>
    <a class="btn" href="#wholesale">Ask about wholesale</a>
  </section></div>`;

V.shop = () => {
  const origins = [...new Set(P.map(p => tx(p.name)))], procs = [...new Set(P.map(p => p.process).filter(Boolean))], roasts = [...new Set(P.map(p => p.roast).filter(Boolean))].sort();
  const chk = (grp, v, l) => `<label class="check"><input type="checkbox" data-fg="${grp}" value="${esc(v)}" ${S.f[grp].includes(String(v)) ? "checked" : ""}> ${esc(l)}</label>`;
  return `<div class="wrap">
  <div class="pagehead"><h1>${t("shop_t")}</h1><p>${t("shop_p")}</p></div>
  <div class="shop">
    <aside class="filters" aria-label="${t("filters")}">
      <div class="fh"><h3>${t("filters")}</h3><button class="link" id="f-reset" style="border:0;background:none;cursor:pointer;padding:0">${t("clear")}</button></div>
      <div class="fgroup"><label for="f-q" style="font-size:14px;color:var(--ink);letter-spacing:.02em">Search</label><input id="f-q" type="search" placeholder="${t("search")}" value="${esc(S.f.q)}"></div>
      <div class="fgroup"><b>Origin country</b>${origins.map(o => chk("origin", o, o)).join("")}</div>
      <div class="fgroup"><b>Roast level</b><div class="row">${roasts.map(r => `<button class="chip" data-fr="${r}" aria-pressed="${S.f.roast.includes(String(r))}">${ROAST[r]}</button>`).join("")}</div></div>
      ${procs.length ? `<div class="fgroup"><b>Process</b>${procs.map(p => chk("proc", p, p[0].toUpperCase() + p.slice(1))).join("")}</div>` : ""}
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
  const r = P.filter(p => (!f.roast.length || f.roast.includes(String(p.roast))) && (!f.proc.length || f.proc.includes(p.process)) && (!f.origin.length || f.origin.includes(tx(p.name)))
    && (!q || [p.name?.en, p.name?.ka, p.region?.en, p.region?.ka, p.process, ...(p.notes?.en || []), ...(p.notes?.ka || [])].join(" ").toLowerCase().includes(q)));
  const lo = p => unit(p, sizes(p)[0]);
  r.sort({pop:(a,b) => a.sort - b.sort, lo:(a,b) => lo(a) - lo(b), hi:(a,b) => lo(b) - lo(a)}[f.sort]);
  $("count").textContent = t("showing", {n:r.length});
  $("grid").innerHTML = r.length ? r.map(p => card(p, true)).join("") : `<div class="box empty" style="grid-column:1/-1"><p>No coffee matches these filters.</p><button class="btn ghost" id="f-reset2">${t("clear")}</button></div>`;
}

let pd = {};
V.product = id => {
  const p = byId(id); if (!p) return V.shop();
  const s = sizes(p); pd = {id, size:s[0], grind:"whole", freq:null, qty:1};
  const br = BREW[p.roast <= 1 ? "v60" : p.roast === 2 ? "press" : "espresso"];
  return `<div class="wrap">
  <div class="crumbs"><a href="#shop">${t("nav_shop")}</a> / ${esc(tx(p.name))} / ${esc(tx(p.region))}</div>
  <div class="pd">
    <div class="gal"><div class="main"><span class="badge">${t("fresh")}</span>${bagSVG(p)}</div></div>
    <div>
      <span class="badge">${ic("local_fire_department")} Roasted to order · Shipped within 48 h</span>
      <div class="ptitle"><h1>${esc(tx(p.name))} ${esc(tx(p.region))}</h1><span class="price" id="pd-base"></span></div>
      ${tx(p.description) ? `<p class="mute">${esc(tx(p.description))}</p>` : ""}
      <div class="facts">${[["Origin", tx(p.name)], ["Region", tx(p.region)], ["Process", p.process && p.process[0].toUpperCase() + p.process.slice(1)], ["Roast", ROAST[p.roast]], ["Bag", s.map(sizeLabel).join(" / ")], ["Lot", p.label_no ? "№" + p.label_no : ""]].filter(x => x[1]).map(([a,v]) => `<div><span>${a}</span><b>${esc(v)}</b></div>`).join("")}</div>
      <div class="rbar"><div><span>Roast level</span> <span style="float:right;text-transform:none;letter-spacing:0;font-weight:400">${ROAST[p.roast] || ""} (${p.roast}/4)</span><div class="segs">${[1,2,3,4].map(i => `<i class="${i <= p.roast ? "f" : ""}"></i>`).join("")}</div></div>
        <div><span>Tasting notes</span><div class="row" style="margin-top:8px">${notes(p).map(n => `<span class="note">${esc(n)}</span>`).join("")}</div></div></div>
      <div class="opt"><span>${t("size")}</span><div class="tiles">${s.map((z,i) => `<label class="tile"><input type="radio" name="size" value="${z}" ${i === 0 ? "checked" : ""}><span><b style="font-weight:400">${sizeLabel(z)}</b><span>${money(unit(p, z))}</span></span></label>`).join("")}</div></div>
      <div class="opt"><span>${t("grind")}</span><div class="tiles g3">${GR.map(([g,l]) => `<label class="tile"><input type="radio" name="grind" value="${g}" ${g === "whole" ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></div>
      <div class="opt"><span>${t("freq")}</span>
        <label class="radio"><input type="radio" name="ptype" value="once" checked> ${t("once")} — <b id="pr-once" style="font-weight:500"></b></label>
        <label class="radio"><input type="radio" name="ptype" value="sub"> ${t("subsave")} — <b id="pr-sub" style="font-weight:500"></b><span class="save" style="margin-left:auto">Save ${Math.round(DISC*100)}%</span></label>
        <div class="tiles" id="freq" hidden>${[2,4].map(w => `<label class="tile"><input type="radio" name="freq" value="${w}" ${w === 4 ? "checked" : ""}><span>${t("every")} ${w} ${t("weeks")}</span></label>`).join("")}</div>
      </div>
      <div class="row" style="gap:12px;flex-wrap:nowrap;margin-bottom:16px">
        <div class="stepper"><button data-q="-1" aria-label="Fewer">−</button><span id="pd-qty">1</span><button data-q="1" aria-label="More">+</button></div>
        <button class="btn" id="pd-add" style="flex:1">${t("add_cart")} · <span id="pd-price"></span></button>
      </div>
      <div class="infobox">${ic("local_shipping")}<div><b style="color:var(--ink);font-weight:500">Delivery estimate:</b> ${RG[0] ? `${esc(tx(RG[0].name))} next working day (${money(RG[0].fee)}).` : ""} Other cities 1–4 working days. Free over ${FREE} ₾ · free pickup at the Tesli café.</div></div>
    </div>
  </div>
  <section class="box panel" style="margin-top:clamp(40px,6vw,64px)"><div class="recipe">
    <div><span class="eyebrow">Brew guide</span><h2 style="font-size:28px">Roaster's brew recipe — ${br.name}</h2></div>
    <div class="specs"><div><span>Dose</span><b>${br.dose}</b></div><div><span>Water</span><b>${br.water}</b></div><div><span>Grind</span><b>${br.grind}</b></div><div><span>Total time</span><b>${br.time}</b></div></div>
  </div><div class="phases">${br.steps.map(([a,b],i) => `<div class="phase"><b>0${i+1} · ${a}</b>${b}</div>`).join("")}</div></section>
  <section class="sec" style="padding-top:clamp(40px,6vw,64px)"><div class="story">
    <div><span class="eyebrow">Origin story</span><h2>Every bean is a seed</h2><p>This coffee comes from ${esc(tx(p.region))}, ${esc(tx(p.name))}${p.process ? `, ${esc(p.process)} process` : ""}. We buy it green, roast it in small batches in our Tbilisi café and ship it within 48 hours, so it reaches you at its best.</p></div>
    <div class="photos">${photo("roaster","Roaster checking freshly roasted beans")}${photo("cafe","Inside the Tesli café")}</div>
  </div></section>
  ${P.length > 1 ? `<section class="sec" style="border-top:1px solid var(--line)"><div class="shead"><h2>You may also like</h2><a class="link" href="#shop">${t("see_all")}</a></div><div class="grid">${P.filter(x => x.id !== id).slice(0,4).map(x => card(x)).join("")}</div></section>` : ""}
  </div>`;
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
V.subscribe = () => {
  const s = S.sub; s.coffee ??= P[0]?.id;
  const price = subPrice(), c = byId(s.coffee);
  const names = ["Coffee", "Grind", "Amount & rhythm", "Review"];
  const steps = [
   `<h2 style="font-size:28px">${t("s1")}</h2><div class="pick">${P.map(p => `<label><input type="radio" name="sc" value="${esc(p.id)}" ${s.coffee === p.id ? "checked" : ""}><span class="th">${bagSVG(p)}</span><span><b>${esc(tx(p.name))} ${esc(tx(p.region))}</b><br><span class="mute">${esc(notes(p).join(", "))}</span></span></label>`).join("")}</div>`,
   `<h2 style="font-size:28px">${t("grind")}</h2><div class="tiles g3">${GR.map(([g,l]) => `<label class="tile"><input type="radio" name="sg" value="${g}" ${s.grind === g ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>`,
   `<h2 style="font-size:28px">${t("s2")}</h2><div class="opt"><span>Amount per delivery</span><div class="tiles">${[250,500,1000].filter(a => a < 1000 || c?.prices["1000"] != null).map(a => `<label class="tile"><input type="radio" name="sa" value="${a}" ${s.amt === a ? "checked" : ""}><span>${sizeLabel(a)}</span></label>`).join("")}</div></div>
    <div class="opt"><span>How often</span><div class="tiles">${[2,4].map(w => `<label class="tile"><input type="radio" name="sf" value="${w}" ${s.freq === w ? "checked" : ""}><span>${t("every")} ${w} ${t("weeks")}</span></label>`).join("")}</div></div>`,
   `<h2 style="font-size:28px">Your subscription</h2><div class="rev">
     <div><span>Coffee</span><b>${esc(c ? nm(c) : "")}</b></div><div><span>Grind</span><b>${esc(grindLabel(s.grind))}</b></div>
     <div><span>Amount</span><b>${sizeLabel(s.amt)}, ${t("every").toLowerCase()} ${s.freq} ${t("weeks")}</b></div>
     <div><span>Usual price</span><b><s class="mute">${money(price.full)}</s></b></div><div><span>Per delivery</span><b class="price">${money(price.now)}</b></div></div>
     <div class="infobox ok" style="margin-bottom:16px">${ic("savings")}<div>You save ${money(price.full - price.now)} every delivery. We message you before each shipment; pause, skip or stop anytime.</div></div>
     <button class="btn block" id="sub-add">Add subscription to cart</button>`];
  return `<div class="wrap" style="max-width:920px">
   <div class="pagehead" style="margin-bottom:0"><span class="eyebrow">${t("sub_eb")}</span><h1>${t("build_sub")}</h1><p>${t("s2d")}</p></div>
   <div class="prog" aria-label="Step ${s.step + 1} of 4">${names.map((n,i) => `<div class="${i <= s.step ? "f" : ""}"><i></i>${n}</div>`).join("")}</div>
   <div class="box panel">${steps[s.step]}
   <div class="row" style="justify-content:space-between;margin-top:28px">
     <button class="btn ghost" id="sub-back" ${s.step === 0 ? "disabled" : ""}>${ic("arrow_back")} Back</button>
     ${s.step < 3 ? `<button class="btn" id="sub-next">Next · ${money(price.now)} ${ic("arrow_forward")}</button>` : ""}
   </div></div></div>`;
};

/* ---------- cart ---------- */
function lineInfo(l){
  const p = byId(l.id); if (!p || p.prices[String(l.size)] == null) return null;
  return {p, each:unit(p, l.size, l.freq), meta:`${sizeLabel(l.size)} · ${grindLabel(l.grind)}${l.freq ? ` · every ${l.freq} weeks (−${Math.round(DISC*100)}%)` : ""}`};
}
function totals(){
  const sub = S.cart.reduce((a,l) => a + (lineInfo(l)?.each || 0) * l.qty, 0);
  const pick = S.form.ship === "pickup", r = RG.find(x => x.id === S.form.region) || RG[0];
  const ship = !S.cart.length || pick || sub >= FREE || !r ? 0 : Number(r.fee);
  return {sub, ship, total:sub + ship, r, pick};
}
function addLine(l){
  const k = x => [x.id, x.size, x.grind, x.freq || 0].join("|");
  const ex = S.cart.find(x => k(x) === k(l));
  if (ex) ex.qty = Math.min(20, ex.qty + l.qty); else S.cart.push(l);
  save(); drawCart(); toast("Added to cart");
  for (const c of [$("cart-count"), $("cart-count2")]) { c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
}
function drawCart(){
  S.cart = S.cart.filter(l => !P.length || lineInfo(l));
  const n = S.cart.reduce((a,l) => a + l.qty, 0);
  $("cart-count").textContent = $("cart-count2").textContent = n || "";
  $("cart-title").textContent = `${t("your_cart")}${n ? ` (${n})` : ""}`;
  const T = totals(), left = FREE - T.sub, pct = Math.min(100, Math.round(T.sub/FREE*100));
  $("cart-ship").innerHTML = S.cart.length ? `<div class="t"><span>${left > 0 ? `Add <b>${money(left)}</b> for free shipping` : `<b>You've got free shipping</b>`}</span><span class="small">${pct}%</span></div><div class="bar"><i style="width:${pct}%"></i></div>` : "";
  $("cart-ship").hidden = !S.cart.length;
  $("cart-lines").innerHTML = S.cart.length ? S.cart.map((l,i) => { const {p,each,meta} = lineInfo(l); return `<div class="line"><div class="th">${bagSVG(p)}</div><div>
    <div class="lt"><b>${esc(nm(p))}</b><span class="price" style="font-size:16px">${money(each*l.qty)}</span></div><div class="meta">${esc(meta)}</div>
    <div class="lr"><div class="stepper sm"><button data-cq="${i}" data-d="-1" aria-label="Fewer">−</button><span>${l.qty}</span><button data-cq="${i}" data-d="1" aria-label="More">+</button></div><button class="rm" data-rm="${i}">Remove</button></div></div></div>`; }).join("")
    + `<div class="giftnote"><label class="check" style="font-size:14px"><input type="checkbox" id="gift-on" ${S.form.giftOn ? "checked" : ""}> Add a gift note</label><textarea id="f-gift" placeholder="Write a personal message for your recipient…" maxlength="180" ${S.form.giftOn ? "" : "hidden"}>${esc(S.form.gift || "")}</textarea></div>`
    : `<div class="empty"><p class="mute">${t("empty_cart")}</p><a class="btn" href="#shop" data-close>${t("shop_coffee")}</a></div>`;
  $("cart-foot").innerHTML = S.cart.length ? `<div class="tot"><span>${t("subtotal")}</span><b>${money(T.sub)}</b></div><p>Shipping calculated at checkout. Next-day delivery in Tbilisi.</p><a class="btn block" href="#checkout" data-close>${t("proceed")}</a>` : "";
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
  <div class="pagehead" style="border:0;margin-bottom:0;display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap"><div><h1>${t("checkout")}</h1><p>Freshly roasted in Tbilisi and dispatched within 48 hours.</p></div><a class="link" href="#shop">${ic("arrow_back")} Back to shop</a></div>
  <form class="co" id="co" novalidate><div>
   <section class="box cos"><h2><i>1</i>${t("contact")}</h2><div class="f2">
     <div class="w"><label for="f-name">Full name</label><input id="f-name" autocomplete="name" maxlength="80" value="${v("name")}" required></div>
     <div><label for="f-phone">Phone number</label><input id="f-phone" type="tel" autocomplete="tel" placeholder="+995 5__ __ __ __" maxlength="20" value="${v("phone")}" required><div class="hint">For courier arrival &amp; SMS updates</div></div>
     <div><label for="f-email">Email address</label><input id="f-email" type="email" autocomplete="email" maxlength="120" value="${v("email")}" required><div class="hint">Order receipt &amp; updates</div></div></div></section>
   <section class="box cos"><h2><i>2</i>${t("delivery")}</h2>
     <div class="tiles2">
       <label class="tile2"><input type="radio" name="ship" value="courier" ${f.ship === "courier" ? "checked" : ""}><span>${ic("local_shipping")}<span>${t("courier")}<small>Door-to-door courier · <span id="ship-c-r"></span></small></span></span></label>
       <label class="tile2"><input type="radio" name="ship" value="pickup" ${f.ship === "pickup" ? "checked" : ""}><span>${ic("storefront")}<span>${t("pickup")}<small id="pickup-addr">Ready within 1–2 working days</small></span></span></label></div>
     <div class="f2" id="addr" ${f.ship === "pickup" ? "hidden" : ""}>
      <div class="w"><label for="f-region">Region / city</label><select id="f-region">${RG.map(r => `<option value="${esc(r.id)}" ${f.region === r.id ? "selected" : ""}>${esc(tx(r.name))} — ${money(r.fee)}, ${r.days_min === r.days_max ? r.days_min : r.days_min + "–" + r.days_max} working day${r.days_max > 1 ? "s" : ""}</option>`).join("")}</select></div>
      <div><label for="f-addr">Street address</label><input id="f-addr" autocomplete="street-address" maxlength="200" value="${v("addr")}"></div>
      <div><label for="f-apt">Apartment / floor</label><input id="f-apt" maxlength="50" value="${v("apt")}"></div>
      <div class="w"><label for="f-note">Courier notes (optional)</label><input id="f-note" maxlength="300" value="${v("note")}" placeholder="e.g. Ring intercom 14, or leave with reception"></div></div>
     <div class="infobox" id="eta" style="margin-top:16px"></div></section>
   <section class="box cos"><h2><i>3</i>${t("payment")}</h2>
     <label class="radio"><input type="radio" name="pay" value="cash" ${f.pay === "cash" ? "checked" : ""}><span><span id="pay-cash-l">Cash on delivery</span><small id="pay-cash-s">Pay the courier in GEL (₾) on arrival</small></span>${ic("payments")}</label>
     <label class="radio"><input type="radio" name="pay" value="bank" ${f.pay === "bank" ? "checked" : ""}><span>Bank transfer<small>We email IBAN details (TBC / BOG); we roast once payment arrives</small></span>${ic("account_balance")}</label>
     <label class="radio"><input type="radio" name="pay" value="card" disabled><span>Card (Visa / Mastercard)<small>Coming soon</small></span>${ic("credit_card")}</label></section>
   <section class="box cos"><h2><i>4</i>${t("review")}</h2><div class="rev" id="rev"></div>
     <div class="infobox ok">${ic("verified")}<div><b style="font-weight:500">Roasted within 48 hours of dispatch</b><br>Every bag is roasted in small batches at our Tbilisi café and stamped with its roast date.</div></div></section>
  </div>
  <aside class="box cos"><h2 style="margin-bottom:8px">${t("summary")}</h2><div id="co-lines"></div><div class="sum" id="co-sum" style="margin-top:16px"></div>
   <div class="err" id="co-err" role="alert"></div>
   <button class="btn block" type="submit" id="co-submit" style="margin-top:18px">${t("place")} ${ic("arrow_forward")}</button>
   <p class="small mute" style="margin-top:12px;text-align:center">By placing your order you agree to be contacted about it by phone, SMS or email.</p></aside>
  </form></div>`;
};
function drawSummary(){
  if (!$("co-sum")) return; const T = totals(), f = S.form;
  $("co-lines").innerHTML = S.cart.map(l => { const {p,each,meta} = lineInfo(l); return `<div class="line" style="grid-template-columns:56px 1fr;padding:14px 0"><div class="th">${bagSVG(p)}</div><div><div class="lt"><b style="font-size:18px">${esc(nm(p))}</b><span>${money(each*l.qty)}</span></div><div class="meta" style="margin:0">${esc(meta)} · Qty ${l.qty}</div></div></div>`; }).join("")
    + (f.giftOn && f.gift ? `<p class="badge" style="margin-top:12px">${ic("redeem")} Gift note: “${esc(f.gift)}”</p>` : "");
  $("co-sum").innerHTML = `<div><span>${t("subtotal")}</span><span>${money(T.sub)}</span></div><div><span>${t("shipping")}</span><span>${T.ship ? money(T.ship) : t("free")}</span></div><div class="tot"><span>${t("total")}</span><span>${money(T.total)}</span></div>`;
  $("ship-c-r").textContent = T.sub >= FREE ? t("free") : T.r ? `from ${money(T.r.fee)}` : "";
  const d0 = workDays(today(), 2);
  $("eta").innerHTML = ic("schedule") + `<div>${T.pick ? `Ready for pickup at the café from about ${fmt(d0)}. We'll message you when it's ready.` : T.r ? `Estimated delivery to ${esc(tx(T.r.name))}: <b style="color:var(--ink);font-weight:500">${fmt(workDays(d0, T.r.days_min))}${T.r.days_max > T.r.days_min ? "–" + fmt(workDays(d0, T.r.days_max)) : ""}</b>` : ""}</div>`;
  $("addr").hidden = T.pick;
  $("pay-cash-l").textContent = T.pick ? "Pay at the café" : "Cash on delivery";
  $("pay-cash-s").textContent = T.pick ? "Pay in GEL (₾) when you collect" : "Pay the courier in GEL (₾) on arrival";
  const addr = [f.addr, f.apt].filter(Boolean).join(", ");
  $("rev").innerHTML = `<div><span>Contact</span><b>${esc([f.phone, f.email].filter(Boolean).join(" · ") || "—")}</b></div><div><span>Destination</span><b>${T.pick ? "Pickup at Tesli café" : esc([addr, T.r && tx(T.r.name)].filter(Boolean).join(", ") || "—")}</b></div><div><span>Shipping</span><b>${T.pick ? t("free") : `${esc(T.r ? tx(T.r.name) : "")} (${T.ship ? money(T.ship) : t("free")})`}</b></div><div><span>Payment</span><b>${f.pay === "bank" ? "Bank transfer" : T.pick ? "At the café" : "Cash on delivery"}</b></div>`;
}
async function placeOrder(e){
  e.preventDefault(); if (S.busy) return;
  const f = S.form, need = ["name","phone","email", ...(f.ship === "pickup" ? [] : ["addr"])];
  const bad = [];
  for (const k of need) { const el = $("f-" + k), val = (f[k] || "").trim(); const ok = val && (k !== "email" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) && (k !== "phone" || val.replace(/\D/g,"").length >= 7); el.classList.toggle("invalid", !ok); if (!ok) bad.push(el); }
  if (bad.length) { $("co-err").textContent = "Please fill in the highlighted fields."; bad[0].focus(); return; }
  S.busy = true; $("co-submit").disabled = true; $("co-submit").textContent = "Placing order…"; $("co-err").textContent = "";
  const note = [f.note, f.giftOn && f.gift ? "Gift note: " + f.gift : ""].filter(Boolean).join(" | ");
  const {data, error} = await sb.rpc("place_shop_order", {
    p_name:f.name, p_phone:f.phone, p_email:f.email, p_method:f.ship === "pickup" ? "pickup" : "delivery", p_region:f.region,
    p_address:f.ship === "pickup" ? null : [f.addr, f.apt].filter(Boolean).join(", "), p_note:note || null, p_payment:f.pay, p_lang:S.lang,
    p_items:S.cart.map(l => ({id:l.id, size:String(l.size), grind:l.grind, qty:l.qty, freq:l.freq || null}))});
  S.busy = false;
  if (error) {
    const code = Object.keys(ERR).find(k => (error.message || "").includes(k));
    $("co-err").textContent = code ? ERR[code] : "Sorry, we couldn't place the order. Please check your connection and try again.";
    $("co-submit").disabled = false; $("co-submit").innerHTML = `${t("place")} ${ic("arrow_forward")}`; return;
  }
  S.orders.unshift({token:data.token, no:data.order_no, date:Date.now()});
  S.cart = []; f.note = ""; f.gift = ""; f.giftOn = false; save(); drawCart();
  location.hash = "order-" + data.token;
}

/* ---------- order page & orders list ---------- */
async function fetchOrder(token){ const {data, error} = await sb.rpc("get_shop_order", {p_token:token}); return error ? null : data; }
function timeline(o){
  const d0 = new Date(o.created_at), pick = o.method === "pickup";
  const ship = workDays(d0, 2), eta = workDays(ship, o.days_min || 1);
  const st = [["new","Order received",d0],["preparing","Roasting and packing",workDays(d0,1)],["ready",pick ? "Ready for pickup" : "Shipped",ship],["done",pick ? "Picked up" : "Delivered",pick ? ship : eta]];
  if (o.status === "cancelled") return `<p class="badge warn">This order was cancelled.</p>`;
  const cur = st.findIndex(s => s[0] === o.status);
  return `<div class="tl">${st.map(([k,a,d],i) => `<div class="${i < cur ? "done" : i === cur ? "now" : ""}"><span></span><b>${a}</b><span>${i <= cur ? "" : "~"}${fmt(d)}</span></div>`).join("")}</div>`;
}
V.order = async token => {
  const o = token && await fetchOrder(token);
  if (!o) return `<div class="wrap"><div class="pagehead"><h1>Order not found</h1><p>Check the link in your confirmation, or contact us.</p></div><a class="btn" href="#shop">${t("shop_coffee")}</a></div>`;
  const pick = o.method === "pickup", eta = workDays(workDays(new Date(o.created_at), 2), o.days_min || 1);
  return `<div class="wrap" style="max-width:1040px">
  <div class="pagehead" style="border:0;margin-bottom:8px"><span class="badge">${ic("check_circle")} Order ${esc(o.order_no)}</span><h1 style="margin-top:16px">${t("thanks")}</h1>
  <p>${pick ? "We'll message you when it's ready to pick up at the Tesli café." : `Expected delivery to ${esc(tx(o.region))}: <b style="color:var(--ink);font-weight:500">about ${fmt(eta)}</b>.`} ${o.payment === "bank" ? "Payment details are on their way to your email; we start roasting once payment arrives." : ""} Bookmark this page to follow your order.</p></div>
  <div class="two">
   <section class="box cos"><h2>Status: ${esc(STATUS[o.status] || o.status)}</h2>${timeline(o)}${o.tracking_no ? `<div class="infobox ok">${ic("local_shipping")}<div>Tracking number: <b>${esc(o.tracking_no)}</b></div></div>` : `<p class="small mute">A tracking number appears here once the parcel ships.</p>`}</section>
   <section class="box cos"><h2>${t("summary")}</h2>${(o.items || []).map(i => `<div class="line" style="grid-template-columns:1fr auto;padding:12px 0"><div><b style="font-family:var(--serif);font-weight:400;font-size:18px">${i.qty} × ${esc(i.name)}</b><div class="meta" style="margin:0">${sizeLabel(i.size)} · ${esc(grindLabel(i.grind))}${i.freq ? ` · every ${i.freq} weeks` : ""}</div></div><span>${money(i.line_total)}</span></div>`).join("")}
   <div class="sum" style="margin-top:14px"><div><span>${t("subtotal")}</span><span>${money(o.subtotal)}</span></div><div><span>${t("shipping")}</span><span>${Number(o.ship_fee) ? money(o.ship_fee) : t("free")}</span></div><div class="tot"><span>${t("total")}</span><span>${money(o.total)}</span></div></div>
   <p class="small mute" style="margin-top:12px">Payment: ${o.payment === "bank" ? "bank transfer" : pick ? "at the café" : "cash on delivery"}</p></section>
  </div>
  <div class="row" style="margin-top:24px;gap:12px"><a class="btn" href="#shop">${t("keep")}</a><a class="btn ghost" href="#account">${t("orders")}</a></div></div>`;
};
V.account = async () => {
  const list = await Promise.all(S.orders.slice(0,20).map(async x => ({...x, o:await fetchOrder(x.token)})));
  const ok = list.filter(x => x.o);
  const subs = ok.flatMap(x => (x.o.items || []).filter(i => i.freq).map(i => ({...i, no:x.o.order_no})));
  return `<div class="wrap">
  <div class="pagehead"><h1>${t("orders")}</h1><p>Orders placed from this browser. Customer accounts are coming soon — until then keep your confirmation link.</p></div>
  <div class="two">
  <section class="box cos"><h2>${t("orders")}</h2><div class="olist">${ok.length ? ok.map(x => `<div><span><a href="#order-${esc(x.token)}" style="font-family:var(--serif);font-size:18px">${esc(x.o.order_no)}</a> · <span class="mute small">${fmt(x.o.created_at)}</span><br><span class="badge" style="margin-top:6px">${esc(STATUS[x.o.status] || x.o.status)}</span></span><span class="row" style="gap:12px"><span class="price" style="font-size:18px">${money(x.o.total)}</span><button class="btn ghost sm" data-reorder="${esc(x.token)}">${t("reorder")}</button></span></div>`).join("") : `<p class="mute">No orders yet.</p><a class="btn" href="#shop">${t("shop_coffee")}</a>`}</div></section>
  <section class="box cos"><h2>${t("nav_sub")}</h2>${subs.length ? `<div class="olist">${subs.map(s => `<div><span><b style="font-family:var(--serif);font-weight:400;font-size:18px">${esc(s.name)}</b><br><span class="small mute">${sizeLabel(s.size)} · ${esc(grindLabel(s.grind))} · every ${s.freq} weeks · from ${esc(s.no)}</span></span></div>`).join("")}</div><p class="small mute" style="margin-top:12px">To skip, pause or change a subscription, message us on WhatsApp.</p>` : `<p class="mute">No subscriptions yet.</p><a class="btn ghost" href="#subscribe">${t("start_sub")}</a>`}</section>
  </div></div>`;
};

/* ---------- roastery, brew guides, FAQ, wholesale ---------- */
V.roastery = () => `<div class="wrap">
  <section class="sec" style="padding-bottom:24px"><div class="hero">
    <div class="txt"><span class="badge" style="margin-bottom:22px">${ic("eco")} ${t("story_eb")}</span><h1>${t("story_t")}</h1><p>${t("story_p")}</p><p style="margin-top:-12px">Our roaster sits in the middle of the café. On roast days you can watch green beans turn brown, hear first crack and smell it from the street.</p></div>
    ${photo("roaster","Roaster checking freshly roasted beans")}</div></section>
  <section class="sec"><span class="eyebrow">Process</span><h2>From green bean to your cup</h2>
   <div class="steps" style="margin-top:24px">${["Source|We buy green coffee by origin and harvest season.","Roast|Small batches, profiled for each coffee.","Rest|1–2 days so flavours settle and gas escapes.","Pack|Valve bags with the roast date on every label.","Ship|Out within 48 hours, anywhere in Georgia."].map((s,i) => { const [a,b] = s.split("|"); return `<div class="step"><span class="num">${i+1}</span><h3>${a}</h3><p>${b}</p></div>`; }).join("")}</div></section>
  <section class="sec" id="brew"><span class="eyebrow">At home</span><h2>${t("brew_guides")}</h2><div class="guides" style="margin-top:24px">
   ${[["Espresso","Fine","18 g → 36 g in 27–30 s",["Grind fresh and dose 18 g.","Level and tamp evenly.","Pull 36 g in 27–30 seconds.","Too sour? Grind finer. Too bitter? Coarser."]],
     ["Moka pot","Fine-medium","18 g, water to the valve",["Fill the base with hot water to the valve.","Fill the basket, don't tamp.","Medium heat, lid open.","Take off the heat when it starts to gurgle."]],
     ["V60 pour-over","Medium-fine","15 g : 250 ml, 93 °C",["Rinse the paper filter.","Bloom with 40 ml for 45 s.","Pour slowly in circles to 250 ml.","Total time about 2:45–3:00."]],
     ["French press","Coarse","30 g : 500 ml, 4 min",["Add coffee and all the water.","Stir after 1 minute.","Wait 4 minutes, skim the crust.","Press gently and pour all of it."]],
     ["Turkish coffee","Extra fine","7 g : 70 ml per cup",["Mix coffee and cold water in the cezve.","Heat slowly without boiling.","Lift off when the foam rises.","Pour, let the grounds settle."]]].map(([n,g,r,s]) => `<div class="guide"><h3>${n}</h3><div class="row"><span class="note">${g} grind</span><span class="note">${r}</span></div><ol>${s.map(x => `<li>${x}</li>`).join("")}</ol></div>`).join("")}
  </div></section>
  <section class="sec" id="faq" style="max-width:860px"><span class="eyebrow">${t("ship_returns")}</span><h2>Questions</h2>
   ${[["How fresh is the coffee?","We roast in small batches several times a week and ship within 48 hours of roasting. Every bag shows its roast date. Coffee tastes best from about 4 days to 6 weeks after roasting."],
     ["Where do you deliver and how much does it cost?",`Anywhere in Georgia: ${RG.map(r => `${tx(r.name)} ${money(r.fee)}`).join(", ")}. Orders over ${FREE} ₾ ship free. Pickup at the café is always free.`],
     ["How can I pay?","Cash on delivery, cash at the café for pickup, or bank transfer. Card payments online are coming soon."],
     ["Whole beans or ground?","Whole beans stay fresh longer: grind just before brewing if you can. No grinder? Pick your brew method and we grind it for you on roast day."],
     ["How do subscriptions work?",`Choose a coffee, grind, amount and rhythm. You save ${Math.round(DISC*100)}% on every delivery and pay each one on arrival. Message us anytime to skip, pause, change or stop.`],
     ["Can I return an order?","Coffee is food, so we can't take back opened bags. If something arrives damaged or wrong, write to us within 7 days and we'll replace it."]].map(([q,a]) => `<details><summary>${q}</summary><p>${esc(a)}</p></details>`).join("")}
  </section>
  <section class="box panel" id="wholesale"><div class="two">
   <div><span class="eyebrow">${t("wholesale")}</span><h2>Coffee for offices, cafés and hotels</h2><p class="mute" style="font-size:18px">Regular deliveries of freshly roasted beans in 1 kg bags, a house blend or your own selection, and help setting up your grinder and brew recipe.</p></div>
   <form id="ws" novalidate><div class="f2">
    <div><label for="w-name">Business name</label><input id="w-name" required></div><div><label for="w-contact">Contact person</label><input id="w-contact"></div>
    <div class="w"><label for="w-kg">Coffee per month</label><select id="w-kg"><option>Under 5 kg</option><option>5–20 kg</option><option>20–50 kg</option><option>Over 50 kg</option></select></div>
    <div class="w"><label for="w-msg">Message</label><textarea id="w-msg"></textarea></div></div>
    <button class="btn block" style="margin-top:16px">${ic("chat")} Send on WhatsApp</button><p class="small mute" id="ws-msg" role="status" style="margin-top:10px">Opens WhatsApp with your request filled in.</p></form>
  </div></section></div>`;

/* ---------- router ---------- */
let seq = 0;
async function route(keep){
  const h = location.hash.slice(1) || "home", my = ++seq;
  let tab = h, anchor = null, html;
  if (h.startsWith("p-")) { html = V.product(h.slice(2)); tab = "shop"; }
  else if (h.startsWith("order-")) { $("view").innerHTML = `<div class="loading">Loading your order…</div>`; html = await V.order(h.slice(6)); tab = "account"; }
  else if (h === "account") { $("view").innerHTML = `<div class="loading">Loading your orders…</div>`; html = await V.account(); }
  else if (["brew","faq","wholesale"].includes(h)) { html = V.roastery(); anchor = h; tab = h === "brew" ? "brew" : "roastery"; }
  else if (V[h]) html = V[h]();
  else { html = V.home(); tab = "home"; }
  if (my !== seq) return;
  $("view").innerHTML = html;
  document.querySelectorAll("header nav a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + (h.startsWith("p-") ? "shop" : tab)));
  document.querySelectorAll(".tabbar [data-tab]").forEach(a => a.classList.toggle("on", a.dataset.tab === tab));
  if (h === "shop") shopList();
  if (h.startsWith("p-") && byId(h.slice(2))) pdPrice();
  if (h === "checkout") drawSummary();
  if (anchor) $(anchor)?.scrollIntoView(); else if (!keep) scrollTo(0, 0);
}
function applyLang(){
  document.documentElement.lang = S.lang;
  document.querySelectorAll("[data-k]").forEach(e => e.textContent = t(e.dataset.k));
  $("l-en").setAttribute("aria-pressed", S.lang === "en"); $("l-ka").setAttribute("aria-pressed", S.lang === "ka");
  $("ft-address").textContent = tx(SET.address) || "Tbilisi, Georgia";
  $("ft-hours1").textContent = tx(SET.hours_weekdays); $("ft-hours2").textContent = tx(SET.hours_weekend);
}

/* ---------- events ---------- */
document.addEventListener("error", e => { if (e.target.tagName === "IMG") e.target.closest(".ph")?.remove(); }, true);
document.addEventListener("click", e => {
  const q = e.target.closest("[data-quick]");
  if (q) { const p = byId(q.dataset.quick); addLine({id:p.id, size:sizes(p)[0], grind:"whole", freq:null, qty:1}); return; }
  const sc = e.target.closest("[data-scroll]"); if (sc) { $("car").scrollBy({left:sc.dataset.scroll*300, behavior:"smooth"}); return; }
  const fr = e.target.closest("[data-fr]"); if (fr) { const v = fr.dataset.fr, a = S.f.roast; a.includes(v) ? a.splice(a.indexOf(v), 1) : a.push(v); fr.setAttribute("aria-pressed", a.includes(v)); shopList(); return; }
  if (e.target.closest("#f-reset,#f-reset2")) { S.f = {roast:[], proc:[], origin:[], q:"", sort:"pop"}; route(true); return; }
  const dq = e.target.closest("[data-q]"); if (dq) { pd.qty = Math.max(1, Math.min(20, pd.qty + Number(dq.dataset.q))); pdPrice(); return; }
  if (e.target.closest("#pd-add")) { addLine({id:pd.id, size:pd.size, grind:pd.grind, freq:pd.freq, qty:pd.qty}); return; }
  const cq = e.target.closest("[data-cq]"); if (cq) { const i = +cq.dataset.cq, l = S.cart[i]; l.qty = Math.min(20, l.qty + Number(cq.dataset.d)); if (l.qty < 1) S.cart.splice(i, 1); save(); drawCart(); return; }
  const rm = e.target.closest("[data-rm]"); if (rm) { S.cart.splice(+rm.dataset.rm, 1); save(); drawCart(); return; }
  if (e.target.closest("#cart-btn,#tab-cart")) { openCart(true); return; }
  if (e.target.closest("#cart-close,#scrim,[data-close]")) { openCart(false); return; }
  if (e.target.closest("#sub-next")) { S.sub.step++; route(true); return; }
  if (e.target.closest("#sub-back")) { S.sub.step--; route(true); return; }
  if (e.target.id === "sub-add") { const s = S.sub, {size, qty} = subLine(); addLine({id:s.coffee, size, grind:s.grind, freq:s.freq, qty}); S.sub.step = 0; openCart(true); route(true); return; }
  const ro = e.target.closest("[data-reorder]");
  if (ro) { fetchOrder(ro.dataset.reorder).then(o => { for (const i of o?.items || []) if (byId(i.id)) addLine({id:i.id, size:i.size, grind:i.grind, freq:i.freq || null, qty:i.qty}); openCart(true); }); return; }
  if (e.target.id === "l-en" || e.target.id === "l-ka") { S.lang = e.target.id.slice(2); save(); applyLang(); route(true); drawCart(); }
});
document.addEventListener("change", e => {
  const el = e.target, n = el.name;
  if (el.dataset.fg) { const a = S.f[el.dataset.fg]; el.checked ? a.push(el.value) : a.splice(a.indexOf(el.value), 1); shopList(); }
  else if (n === "size") { pd.size = +el.value; pdPrice(); }
  else if (n === "grind") pd.grind = el.value;
  else if (n === "ptype") { pd.freq = el.value === "sub" ? +(document.querySelector("input[name=freq]:checked")?.value || 4) : null; pdPrice(); }
  else if (n === "freq") { pd.freq = +el.value; pdPrice(); }
  else if (n === "sc") { S.sub.coffee = el.value; if (S.sub.amt === 1000 && byId(el.value)?.prices["1000"] == null) S.sub.amt = 500; $("sub-next").innerHTML = `Next · ${money(subPrice().now)} ${ic("arrow_forward")}`; }
  else if (n === "sg") S.sub.grind = el.value;
  else if (n === "sa" || n === "sf") { S.sub[n === "sa" ? "amt" : "freq"] = +el.value; $("sub-next").innerHTML = `Next · ${money(subPrice().now)} ${ic("arrow_forward")}`; }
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
  if (e.target.id === "ws") {
    e.preventDefault(); const name = $("w-name").value.trim(); $("w-name").classList.toggle("invalid", !name);
    if (!name) { $("ws-msg").textContent = "Please add your business name."; return; }
    const msg = `Wholesale request\nBusiness: ${name}\nContact: ${$("w-contact").value}\nCoffee per month: ${$("w-kg").value}\n${$("w-msg").value}`;
    window.open(`https://wa.me/${String(SET.whatsapp || "").replace(/\D/g,"")}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && S.open) openCart(false);
  if (document.activeElement?.id === "car" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) $("car").scrollBy({left:(e.key === "ArrowRight" ? 1 : -1)*300, behavior:"smooth"});
});
addEventListener("hashchange", () => { openCart(false); route(); });

/* ---------- start ---------- */
async function start(){
  let ls = {}; try { ls = JSON.parse(localStorage.getItem("tesli-shop") || "{}"); } catch(e) {}
  S.cart = ls.cart || []; S.orders = ls.orders || []; S.lang = ls.lang || "en"; S.form = ls.form || {};
  $("ft-year").textContent = new Date().getFullYear();
  const [p, r, s] = await Promise.all([
    sb.from("products").select("id,kind,prices,roast,process,tone,label_no,name,description,region,notes,sort").eq("kind","bean").eq("active",true).order("sort"),
    sb.from("shipping_regions").select("id,name,fee,days_min,days_max,sort").eq("active",true).order("sort"),
    sb.from("settings").select("key,value")]);
  if (p.error || r.error) {
    $("view").innerHTML = `<div class="wrap"><div class="pagehead"><h1>The shop is taking a short break</h1><p>We couldn't load our coffee list. Please refresh in a minute.</p></div></div>`;
    console.error(p.error || r.error); return;
  }
  P = p.data; RG = r.data; SET = Object.fromEntries((s.data || []).map(x => [x.key, x.value]));
  FREE = Number(SET.shop_free_shipping ?? 80); DISC = Number(SET.shop_sub_discount ?? .15);
  if (SET.whatsapp) $("ft-wa").href = "https://wa.me/" + String(SET.whatsapp).replace(/\D/g, ""); else $("ft-wa").remove();
  if (SET.instagram) $("ft-ig").href = SET.instagram; else $("ft-ig").remove();
  applyLang(); drawCart(); route(true);
}
start();
}
