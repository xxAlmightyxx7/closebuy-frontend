// Browsing: storefronts, category stickers, product cards and the shops map.
// Loaded before app.js, so everything here runs only once the page is ready.

// ---------- ICONS ----------
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  basket: '<path d="M3 10h18l-1.6 9.2a1 1 0 0 1-1 .8H5.6a1 1 0 0 1-1-.8zM8 10l3-6M16 10l-3-6M9 14v3M15 14v3"/>',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7zM8.5 8.5l7 7"/>',
  store: '<path d="M4 11v9h16v-9M3 7l2-4h14l2 4v1a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  lipstick: '<path d="M9 11V6l6-3v8M7 11h10v4H7zM8 15v6h8v-6"/>',
  wine: '<path d="M8 21h8M12 14v7M7 3h10v5a5 5 0 0 1-10 0zM7 8h10"/>',
  paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.05Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10z"/>',
  gift: '<path d="M4 12v9h16v-9M3 8h18v4H3zM12 8v13M12 8s-1.5-5-4-5a2.5 2.5 0 0 0 0 5zM12 8s1.5-5 4-5a2.5 2.5 0 0 1 0 5z"/>',
  candle: '<path d="M8 12h8v9H8zM12 12V9M12 9c-1.5 0-2-1-2-2 0-1.2 2-4 2-4s2 2.8 2 4c0 1-.5 2-2 2z"/>',
  shirt: '<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  frame: '<path d="M3 3h18v18H3zM7.5 7.5h9v9h-9z"/>',
  fish: '<path d="M4 12c3-5 7-6 10-6 3 0 6 3 8 6-2 3-5 6-8 6-3 0-7-1-10-6zM2 7c0 2 .8 4 2 5-1.2 1-2 3-2 5M17 11h.01"/>',
  car: '<circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M5 17H3v-5l2-5h11l4 5h1v5h-2M9 17h6M3 12h17"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.700A8.4 8.4 0 1 1 21 11.5z"/>',
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  pin: '<path d="M12 21s7-6.6 7-11.5a7 7 0 0 0-14 0C5 14.4 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.store}</svg>`;

// ---------- KINDS OF STORE ----------
// label: shown to shoppers. color: its sticker. usual: what its shop window
// says until the store confirms what's in it. Kinds without one get no window.
const KINDS = {
  "Grocery": { icon: "basket", color: "#17693f", usual: "Usually at small groceries" },
  "Pharmacy": { icon: "pill", color: "#a3345f", usual: "Usually at pharmacies" },
  "Convenience": { icon: "store", color: "#e8842a", usual: "Usually at convenience stores" },
  "Beauty Supply": { icon: "lipstick", color: "#7b3b8c", usual: "Usually at beauty supply shops" },
  "Pet": { icon: "paw", color: "#b3520e", label: "Pets", usual: "Usually at pet shops" },
  "Gift Shop": { icon: "gift", color: "#c23b4e", label: "Gifts", usual: "Usually at gift shops" },
  "Specialty/Liquor": { icon: "wine", color: "#6d1f3f", label: "Beer & wine", usual: "Usually at beer and wine shops" },
  "Thrift/Resale": { icon: "shirt", color: "#2d6a78", label: "Thrift", usual: "Usually at thrift shops" },
  "Beauty": { icon: "scissors", color: "#a3345f", label: "Salons" },
  "Candle Shop": { icon: "candle", color: "#e8842a", label: "Candles", usual: "Usually at candle shops" },
  "Framing/Art": { icon: "frame", color: "#4a1d4f", label: "Frames & art", usual: "Usually at frame shops" },
  "Fishing/Specialty": { icon: "fish", color: "#2d6a78", label: "Fishing", usual: "Usually at fishing shops" },
  "Car Wash": { icon: "car", color: "#17693f", label: "Car care" },
  "Mini Mart": { icon: "store", color: "#e8842a" },
  "Boutique/Fashion": { icon: "shirt", color: "#7b3b8c", label: "Clothing", usual: "Usually at clothing shops" },
};
const kindName = (cat) => t(KINDS[cat]?.label || cat);
function kindsHere() {
  const have = [...new Set(state.stores.map((s) => s.category).filter(Boolean))];
  return [...Object.keys(KINDS).filter((c) => have.includes(c)), ...have.filter((c) => !KINDS[c])];
}

// ---------- THE ROUTE ----------
// Our mark for distance: from you, along the dots, to the shop. The farther
// the shop, the longer the dots.
function trailHtml(store, sure) {
  const mi = store ? milesTo(store) : Infinity;
  if (mi === Infinity) return "";
  return `<span class="trail${sure ? " sure" : ""}"><i style="width:${Math.round(8 + Math.min(mi, 10) * 3.2)}px"></i>${icon("pin", 15)}<b>${distanceLabel(store)}</b></span>`;
}

// ---------- STOREFRONTS ----------
// Every store gets its own awning. The color comes from its id, so it never
// changes. Real logos can replace the sign once stores give permission.
const AWNINGS = ["#4a1d4f", "#e8842a", "#17693f", "#b3520e", "#a3345f", "#2d6a78"];
const awningColor = (store) => AWNINGS[[...String(store.id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % AWNINGS.length];
const awningHtml = (store) => `<span class="awning" style="--a:${awningColor(store)}" aria-hidden="true"></span>`;

// Real shops first. Salons sell a few products at most.
const ESSENTIAL = ["Grocery", "Pharmacy", "Convenience", "Beauty Supply", "Pet"];
// The home page leads with stores people need every week, closest first.
const essentialsFirst = (stores) => sortByDistance(stores).sort((a, b) => ESSENTIAL.includes(b.category) - ESSENTIAL.includes(a.category));
const shopsFirst = (stores) => sortByDistance(stores).sort((a, b) => (a.category === "Beauty") - (b.category === "Beauty"));
const confirmedCount = (store) => [...new Set(state.stock.filter((r) => r.store_id === store.id).map((r) => r.type))].filter((type) => stockOf(store, { name: type, type })?.in_stock).length;
function shopInfoHtml(s) {
  const sure = confirmedCount(s);
  const what = s.cuisines?.length ? storeTags(s).join(", ") : kindName(s.category);
  return `<span class="shop-what">${escapeHtml(what)}<i class="dot"></i> ${escapeHtml(s.city)}</span>
    ${sure ? `<span class="open-open">✓ ${t(sure === 1 ? "1 item confirmed" : "{n} items confirmed", { n: sure })}</span>` : ""}
    ${statusHtml(s)}`;
}
// The small version, used in lists of stores. n: its number on the map.
function storeCardHtml(s, n) {
  return `
    <button class="store-card" data-id="${escapeHtml(s.id)}">
      ${awningHtml(s)}
      <span class="shop-sign">${n ? `<span class="shop-n">${n}</span>` : ""}${escapeHtml(s.name)}</span>
      ${shopInfoHtml(s)}
      ${trailHtml(s)}
    </button>`;
}
function wireStoreCards(box) {
  box.querySelectorAll(".store-card").forEach((b) => b.addEventListener("click", () => openStoreDetail(b.dataset.id)));
}
// The big version on the home page, with a few things in the window.
function storefrontHtml(store) {
  // The window sits under a real store's name, so it says what we know.
  const shown = shelfTypes(store, 4);
  const sure = shown.every((p) => stockOf(store, p)?.in_stock);
  const says = sure ? t("Confirmed in stock")
    : store.category === "Pet" && store.cuisines?.includes("birds") ? t("Usually at bird shops")
    : store.cuisines?.length && store.category === "Grocery" ? t("Usually at {c} groceries", { c: t(CUISINES[store.cuisines[0]]) }) : t(KINDS[store.category].usual);
  return `
    <article class="front">
      ${awningHtml(store)}
      <button class="front-head" data-store="${escapeHtml(store.id)}">
        <span class="shop-sign">${escapeHtml(store.name)}</span>
        ${shopInfoHtml(store)}
        ${trailHtml(store)}
      </button>
      <p class="front-says">${escapeHtml(says)}</p>
      <div class="window">${shown.map((p) => productCardHtml(p, { store })).join("")}</div>
      <button class="front-in" data-store="${escapeHtml(store.id)}" aria-label="${escapeHtml(t("Step inside") + ": " + store.name)}">${t("Step inside")}${icon("right", 17)}</button>
    </article>`;
}

// ---------- PRODUCT CARDS ----------

// Where a product might be: the closest likely store and how many are in reach.
let whereCache = new Map();
function whereIs(type) {
  if (!whereCache.has(type)) {
    const stores = shopsFirst(state.stores.filter((s) => milesTo(s) <= MAX_MILES && mayHave(s, { name: type, type })));
    const sure = sortByDistance(stores.filter((s) => stockOf(s, { name: type, type })));
    whereCache.set(type, { closest: sure[0] || stores[0], count: stores.length, sure: sure.length });
  }
  return whereCache.get(type);
}
// store: set when the card sits in one store. reason: why it's in season.
function productCardHtml(p, { store, reason } = {}) {
  const answer = store && stockOf(store, { name: p.name, type: p.name });
  const row = answer?.in_stock ? answer : null;
  const w = store ? null : whereIs(p.name);
  const line = row ? `<span class="card-sub sure">✓ ${escapeHtml(stockLabel(row))}${row.price ? ` · $${Number(row.price).toFixed(2)}` : ""}</span>`
    : w?.sure ? `<span class="card-sub sure">✓ ${t(w.sure === 1 ? "Confirmed at 1 store" : "Confirmed at {n} stores", { n: w.sure })}</span>`
    : w?.count ? `<span class="card-sub">${t(w.count === 1 ? "1 store may have it" : "{n} stores may have it", { n: w.count })}</span>` : "";
  return `
    <div class="product-card" data-name="${escapeHtml(p.name)}" data-category="${escapeHtml(p.category)}">
      <button class="card-open" type="button">
        ${imgWrapHtml(p.name, p.category)}
        <span class="product-name">${escapeHtml(typeName(p.name))}</span>
        ${reason ? `<span class="product-why">${escapeHtml(reason)}</span>` : ""}
        ${line}
      </button>
      <div class="card-foot${w ? "" : " solo"}">${w ? trailHtml(w.closest, w.sure) : ""}<button class="item-ask-btn add-dot" type="button"></button></div>
    </div>`;
}
function wireProductCards(box) {
  box.querySelectorAll(".product-card").forEach((card) => {
    card.querySelector(".card-open").addEventListener("click", () => openType(card.dataset.name));
    card.querySelector(".item-ask-btn").addEventListener("click", () => toggleList(card.dataset.name, card.dataset.category, card.dataset.name));
  });
}

// ---------- GROUPS OF PRODUCTS ----------
// A heading and a grid. When there are more than fit, a button opens the rest.
function groupHtml({ title, sub = "", cards, total = cards.length, all = "", id = "", kind = "" }) {
  if (!cards.length) return "";
  return `
    <section class="group ${kind}"${id ? ` id="${id}"` : ""}>
      <h2 class="rail-title">${title}</h2>
      ${sub ? `<p class="group-sub">${sub}</p>` : ""}
      <div class="card-grid">${cards.join("")}</div>
      ${all && total > cards.length ? `<button class="group-all" ${all}>${t("See all {n}", { n: total })}${icon("right", 17)}</button>` : ""}
    </section>`;
}
function wireGroups(box) {
  box.querySelectorAll("[data-store]").forEach((b) => b.addEventListener("click", () => openStoreDetail(b.dataset.store)));
  box.querySelectorAll("[data-dept]").forEach((b) => b.addEventListener("click", () => openDept(b.dataset.cat, b.dataset.dept)));
  wireProductCards(box);
}

// What to put on one store's shelf: confirmed things, then its specialties,
// then one from each department in turn.
function shelfTypes(store, max = 14) {
  const depts = departmentsFor(store);
  const lead = depts.filter((d) => d.lead).flatMap((d) => d.items);
  const rest = depts.filter((d) => !d.lead).map((d) => d.items);
  const out = [...lead];
  for (let n = 0; out.length < max && rest.some((l) => l[n]); n++) rest.forEach((l) => l[n] && out.push(l[n]));
  return [...new Set(out)].slice(0, max).map((name) => state.products.find((p) => p.name === name && p.category === store.category));
}
// The closest store of each kind and specialty, so the home page has variety.
function homeStores() {
  const seen = new Set();
  return essentialsFirst(state.stores).filter((s) => {
    const key = s.category + (["Grocery", "Pet"].includes(s.category) ? s.cuisines?.[0] || "" : "");
    if (!KINDS[s.category]?.usual || milesTo(s) > MAX_MILES || seen.has(key) || shelfTypes(s, 5).length < 4) return false;
    return seen.add(key);
  }).slice(0, 8);
}

function renderHot(hidden) {
  const box = el("hotRails");
  const trend = el("trendRail");
  if (hidden) { box.innerHTML = trend.innerHTML = ""; return; }
  const find = (type) => state.products.find((x) => x.name === type && x.is_main !== false) || state.products.find((x) => x.name === type);
  // Growth figures stay off the cards: a number there reads like a price.
  const max = window.innerWidth < 760 ? 4 : 6;
  const picks = (kind) => state.hot.picks.filter((p) => p.kind === kind && find(p.type)).slice(0, max).map((p) => productCardHtml(find(p.type), { reason: kind === "season" && ((lang === "es" && p.reason_es) || p.reason) }));
  box.innerHTML = groupHtml({ title: t("Popular around you"), cards: state.hot.popular.filter(find).slice(0, max).map((type) => productCardHtml(find(type))) })
    + groupHtml({ title: t("In season"), sub: t("What people cook and buy this time of year"), cards: picks("season"), kind: "season" });
  trend.innerHTML = groupHtml({ title: t("Growing across the US"), sub: t("National Instacart sales, Jan–Sep 2026 compared with 2025. Not local data yet."), cards: picks("trend") });
  wireGroups(box);
  wireGroups(trend);
}

// Other products from the same department, under a product page.
function renderRelated(type) {
  const p = state.products.find((x) => x.name === type && x.is_main !== false) || state.products.find((x) => x.name === type);
  const near = !p ? [] : state.products.filter((x) => x.category === p.category && x.department === p.department && x.name !== type);
  // Things with the same specialty first, so paneer leads to ghee.
  const alike = (x) => Number(Boolean(p.cuisines?.length && x.cuisines?.some((c) => p.cuisines.includes(c))));
  near.sort((a, b) => alike(b) - alike(a) || Boolean(b.image_url) - Boolean(a.image_url));
  el("relatedRail").innerHTML = !p ? "" : groupHtml({
    title: t("More in {d}", { d: escapeHtml(t(p.department)) }), all: `data-cat="${escapeHtml(p.category)}" data-dept="${escapeHtml(p.department)}"`,
    cards: near.slice(0, 6).map((x) => productCardHtml(x)), total: near.length + 1,
  });
  wireGroups(el("relatedRail"));
}

// ---------- GETTING AROUND ----------
// The same places sit in the header on a computer and in the bar at the
// bottom of a phone, within reach of a thumb.
function renderNav() {
  const { cat, all } = state.browse;
  const here = !el("listView").hidden ? "list" : el("browseView").hidden ? "" : all ? "stores" : cat === "all" ? "home" : "";
  document.querySelectorAll("[data-go]").forEach((b) => {
    if (b.dataset.go === here) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  document.querySelectorAll(".list-count").forEach((n) => { n.textContent = state.cart.length; n.hidden = !state.cart.length; });
}
function goTo(place) {
  if (place !== "list") el("cartPanel").hidden = true;
  if (place !== "ask") el("chatPanel").hidden = true;
  if (place === "home") return selectCategory("all");
  if (place === "stores") return openPage(() => { renderBrowse({ all: true }); window.scrollTo({ top: 0 }); });
  if (place === "list") { el("toast").classList.remove("on"); el("cartPanel").hidden = !el("cartPanel").hidden; return; }
  if (place === "ask") el("chatToggle").click();
}

// ---------- THE BROWSE PAGE ----------
// state.browse says which page this is: home (cat "all"), one kind of store,
// one department of it (dept), or every shop with the map (all).

function selectCategory(cat) {
  if (cat === "all") { showHome(); window.scrollTo({ top: 0 }); return; }
  openPage(() => { renderBrowse({ cat }); window.scrollTo({ top: 0 }); });
}
function openDept(cat, dept) {
  openPage(() => { renderBrowse({ cat, dept }); window.scrollTo({ top: 0 }); });
}
function stickerHtml(cat, n) {
  return `<button class="sticker-btn" data-cat="${escapeHtml(cat)}"><span class="sticker-face" style="--c:${KINDS[cat]?.color || "#4a1d4f"};--r:${[-4, 3, -2, 4, -3][n % 5]}deg">${icon(KINDS[cat]?.icon, 27)}</span><span>${escapeHtml(kindName(cat))}</span></button>`;
}
let allFronts = false; // set once a phone visitor asks for every storefront
function renderBrowse(want = {}) {
  const b = state.browse = { cat: "all", dept: "", cuisine: "", all: false, ...want };
  whereCache = new Map();
  showView("browseView");
  const home = b.cat === "all" && !b.all;
  const stores = b.cat === "all" ? state.stores : state.stores.filter((s) => s.category === b.cat && fits(b.cuisine ? [b.cuisine] : null, s));
  const types = state.products.filter((p) => p.category === b.cat && p.department && (!b.cuisine || p.cuisines?.includes(b.cuisine)));
  const depts = [...new Set(types.map((p) => p.department))].sort((x, y) => DEPT_ORDER.indexOf(x) - DEPT_ORDER.indexOf(y));

  el("hero").hidden = !home;
  el("browseBack").hidden = home;
  el("browseTitle").hidden = home;
  el("browseTitle").textContent = b.all ? t(measureFrom().you ? "Shops around you" : "Shops around {t}", { t: measureFrom().label }) : b.dept ? t(b.dept) : home ? "" : kindName(b.cat);

  // A phone shows the first seven kinds, then "More".
  el("stickers").innerHTML = home ? kindsHere().map(stickerHtml).join("")
    + `<button class="sticker-btn sticker-more"><span class="sticker-face" style="--c:#fff1e0;--r:3deg">${icon("dots", 27)}</span><span>${t("More")}</span></button>` : "";
  el("stickers").querySelector(".sticker-more")?.addEventListener("click", () => el("stickers").classList.add("open"));
  el("stickers").querySelectorAll("[data-cat]").forEach((x) => x.addEventListener("click", () => selectCategory(x.dataset.cat)));

  // Inside a kind of store: one row to jump between its departments, and for
  // groceries another to pick a specialty.
  const chip = (attrs, label, on) => `<button class="dept-chip${on ? " active" : ""}" ${attrs}>${escapeHtml(label)}</button>`;
  el("deptChips").innerHTML = home || b.all || depts.length < 2 ? "" : chip('data-pick=""', t("Everything"), !b.dept) + depts.map((d) => chip(`data-pick="${escapeHtml(d)}"`, t(d), d === b.dept)).join("");
  el("deptChips").querySelectorAll("[data-pick]").forEach((x) => x.addEventListener("click", () => openPage(() => { renderBrowse({ cat: b.cat, dept: x.dataset.pick }); window.scrollTo({ top: 0 }); }, { replace: Boolean(b.dept) })));
  const on = el("deptChips").querySelector(".active");
  if (on) el("deptChips").scrollLeft = on.offsetLeft - 60;
  const special = b.cat === "Grocery" && !b.dept ? Object.keys(CUISINES).filter((c) => state.stores.some((s) => s.category === "Grocery" && s.cuisines?.includes(c))) : [];
  el("cuisineChips").innerHTML = special.length ? ["", ...special].map((c) => chip(`data-cuisine="${c}"`, t(c ? CUISINES[c] : "All groceries"), c === b.cuisine)).join("") : "";
  el("cuisineChips").querySelectorAll("[data-cuisine]").forEach((x) => x.addEventListener("click", () => openPage(() => renderBrowse({ cat: b.cat, cuisine: x.dataset.cuisine }), { replace: true })));

  renderStoreGrid(home || b.dept ? [] : stores, b);
  renderHot(!home);

  const rails = el("productRails");
  // A phone starts with four storefronts, so the page isn't endless.
  const fronts = home ? homeStores() : [];
  const few = !allFronts && window.innerWidth < 760 && fronts.length > 5 ? 4 : fronts.length;
  if (home) rails.innerHTML = `
    <div class="street-head"><h2 class="rail-title">${t(measureFrom().you ? "Down the street from you" : "Down the street in {t}", { t: measureFrom().label })}</h2>
      <p class="group-sub">${t("Windows show what each kind of shop usually carries. Stock isn't confirmed unless it says so.")}</p></div>
    <div class="street">${fronts.slice(0, few).map(storefrontHtml).join("")}</div>
    ${few < fronts.length ? `<button class="route-more" id="moreFronts">${t("Show {n} more", { n: fronts.length - few })}</button>` : ""}
    <button class="btn-map" id="toMap">${icon("map")}${t("See all {n} shops on the map", { n: state.stores.length })}</button>`;
  else if (b.all) rails.innerHTML = "";
  else if (b.dept) {
    const list = types.filter((p) => p.department === b.dept).sort((x, y) => Boolean(y.image_url) - Boolean(x.image_url));
    const names = new Set(list.map((p) => p.name));
    const items = state.items.filter((i) => names.has(i.type));
    rails.innerHTML = `<div class="card-grid">${list.map((p) => productCardHtml(p)).join("")}</div>`
      + (items.length ? `<h2 class="grid-title brands-title">${t("Brands to look for")}</h2><div class="brand-grid">${items.map(brandCardHtml).join("")}</div>` : "");
    wireBrandCards(rails);
  } else {
    rails.innerHTML = depts.map((d) => {
      const list = types.filter((p) => p.department === d).sort((x, y) => Boolean(y.image_url) - Boolean(x.image_url) || (b.cuisine ? x.cuisines.length - y.cuisines.length : 0));
      return groupHtml({ title: escapeHtml(t(d)), all: b.cuisine ? "" : `data-cat="${escapeHtml(b.cat)}" data-dept="${escapeHtml(d)}"`, cards: (b.cuisine ? list : list.slice(0, 6)).map((p) => productCardHtml(p)), total: list.length });
    }).join("");
  }
  // Every category page ends with somewhere else to go.
  if (!home && !b.all) rails.insertAdjacentHTML("beforeend", `<div class="keep-going"><p>${t("Keep walking")}</p><span>${t("{n} small shops and counting.", { n: state.stores.length })}</span>
    <button class="btn-map" id="toMap">${icon("map")}${t("See them all on the map")}</button></div>`);
  wireGroups(rails);
  document.getElementById("moreFronts")?.addEventListener("click", () => {
    allFronts = true;
    renderBrowse(b);
    // The button is gone, so move on to the first new storefront.
    rails.querySelectorAll(".front-head")[few]?.focus({ preventScroll: true });
  });
  document.getElementById("toMap")?.addEventListener("click", () => goTo("stores"));
  syncListButtons();
  renderNav();
}

// Stores in one kind (a few, closest first) or all of them with a map.
let showAllStores = "";
function renderStoreGrid(stores, b) {
  const key = b.cat + b.cuisine;
  const limit = b.all || showAllStores === key ? Infinity : window.innerWidth < 760 ? 4 : 8;
  const sorted = b.all ? sortByDistance(stores) : shopsFirst(stores);
  const from = measureFrom();
  el("storesHead").hidden = !stores.length;
  el("storesHeading").hidden = b.all;
  el("storesHeading").textContent = t("Shops");
  el("storeCount").textContent = `${stores.length === 1 ? t("1 independent store") : t("{n} independent stores", { n: stores.length })}, ${from.you ? t("closest to you first") : t("closest to {t} first", { t: from.label })}`;
  el("storeGrid").innerHTML = sorted.slice(0, limit).map((s, n) => storeCardHtml(s, b.all && n + 1)).join("");
  el("storeMore").hidden = sorted.length <= limit;
  el("storeMore").textContent = t("Show all {n} stores", { n: sorted.length });
  el("storeMore").onclick = () => { showAllStores = key; renderStoreGrid(stores, b); };
  wireStoreCards(el("storeGrid"));
  el("storesMap").hidden = !b.all;
  if (b.all) drawMap("storesMap", from, sorted.filter((s) => s.lat != null).map((s) => ({ store: s, sure: confirmedCount(s) > 0, wanted: [] })));
}

// Placeholders while the backend wakes up, which can take up to a minute.
function skeletonHtml() {
  return `<div class="street">${'<div class="front skeleton-card"><div class="skeleton-text head"></div><div class="skeleton-text short"></div><div class="skeleton-box"></div></div>'.repeat(4)}</div>`;
}
