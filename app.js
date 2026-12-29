// CloseBuy frontend — talks directly to the live backend at CLOSEBUY_API_BASE
// (see config.js). No build step, no framework: plain fetch + DOM.

// The order departments appear in, everywhere.
const DEPT_ORDER = [
  "Produce", "Meat & Seafood", "Dairy & Eggs", "Bakery", "Pantry", "Frozen", "Snacks", "Beverages", "Household",
  "Personal Care", "Medicine", "Vitamins", "Baby Care", "Drinks", "Groceries", "Everyday Essentials", "Tobacco & Vape",
  "Hair Products", "Hair Extensions", "Cosmetics", "Hair Care", "Skin Care", "Nails", "Tools",
  "Food", "Supplies", "Health & Grooming", "Seasonal & Gifts", "Home & Decor", "Cards & Stationery", "Local & Handmade",
  "Candles", "Home Fragrance", "Bath & Body", "Beer", "Wine", "Spirits", "Mixers & Ice",
  "Secondhand Clothing", "Housewares", "Furniture", "Jewelry & Accessories", "Apparel", "Accessories", "Footwear",
  "Custom Framing", "Art & Prints", "Framing Supplies", "Tackle", "Bait", "Gear", "Wash Packages", "Interior", "Add-ons",
];
// Groceries and pet shops differ by what they specialize in. The keys match the "cuisines"
// columns on stores, products and catalog_items.
const CUISINES = {
  latin: "Mexican & Latin", indian: "Indian", european: "Polish & European", mideast: "Middle Eastern & Halal",
  japanese: "Japanese", korean: "Korean", chinese: "Chinese",
  pets: "Dogs & cats", birds: "Birds",
};

// Small choices (town, distance, My List) are remembered in this browser only.
function recall(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function remember(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

const state = {
  stores: [],
  products: [],
  stock: [], // recent confirmations of what stores have, newest first
  hot: { picks: [], popular: [] },
  items: [], // brand-name products, grouped by product type (see PRODUCT PAGES)
  origin: recall("closebuy_town", ""), // town to measure from, or "" to use the visitor's location
  radius: Number(recall("closebuy_radius", 5)), // miles shown on product pages: 3, 5 or 10
  browse: { cat: "all", dept: "", cuisine: "", all: false }, // see browse.js
  currentStore: null,
  userLoc: null, // { lat, lng } once/if the browser grants geolocation
  cart: recall("closebuy_list", []), // { name, category, type } — "My List", not a checkout cart (see README)
};

const el = (id) => document.getElementById(id);

// A product's name in the visitor's language. English names stay the keys.
function typeName(name) {
  return (lang === "es" && state.products.find((p) => p.name === name)?.name_es) || name;
}
const itemText = (i) => (lang === "es" && i.description_es) || i.description || "";
// No cuisines means most stores of that kind carry it.
const fits = (cuisines, store) => !cuisines?.length || cuisines.some((c) => store.cuisines?.includes(c));
const sellsType = (store, type) => state.products.some((p) => p.name === type && p.category === store.category && fits(p.cuisines, store));
const storeTags = (s) => (s.cuisines?.length ? s.cuisines.map((c) => t(CUISINES[c])) : s.language === "English" ? [] : [String(s.language || "").split("/").map((w) => t(w)).join("/")]).filter(Boolean);

// Photos live in the products table (image_url, image_credit, image_source),
// so new products and photos show up without touching this file. Items with
// no photo show their category icon. Packaging shots are shown whole, not cropped.
function photoFor(name, category) {
  const key = String(name).toLowerCase();
  const matches = state.products.filter((p) => p.image_url && p.name.toLowerCase() === key);
  return matches.find((p) => p.category === category) || matches[0] || null;
}
function imgWrapHtml(name, category) {
  const p = photoFor(name, category);
  const url = p && /^https:\/\//.test(p.image_url) ? p.image_url : "";
  const pack = /open(food|beauty|products|petfood)facts\.org/.test(url);
  return `
    <span class="img-wrap${pack ? " pack" : ""}">
      ${icon(KINDS[category]?.icon, 30)}
      ${url ? `<img src="${escapeHtml(url)}" alt="" loading="lazy" onerror="this.remove()" />` : ""}
    </span>`;
}

// Most of these photos are free to use on condition that we credit the
// photographer, so the footer lists every one.
function renderPhotoCredits() {
  const seen = new Set();
  const rows = state.products.filter((p) => p.image_url && p.image_credit && !seen.has(p.image_url) && seen.add(p.image_url));
  document.getElementById("photoCredits")?.remove();
  if (!rows.length) return;
  const box = document.createElement("details");
  box.id = "photoCredits";
  box.style.cssText = "margin-top:10px;text-align:left;";
  box.innerHTML = `
    <summary style="cursor:pointer;text-align:center;">${t("Photo credits")}</summary>
    <p>${t("Photos show the type of product, not a store's actual stock. Some are cropped. Brand names belong to their owners, who are not affiliated with CloseBuy.")}</p>
    <ul style="columns:260px;padding-left:18px;">
      ${rows.map((p) => `<li>${/^https:\/\//.test(p.image_source || "") ? `<a href="${escapeHtml(p.image_source)}" target="_blank" rel="noopener">${escapeHtml(p.name)}</a>` : escapeHtml(p.name)}: ${escapeHtml(p.image_credit)}</li>`).join("")}
    </ul>`;
  document.querySelector(".footer").appendChild(box);
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

// Real distance, not a guess: haversine great-circle distance in miles.
function milesBetween(lat1, lon1, lat2, lon2) {
  const R = 3958.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function milesTo(store) {
  if (store.lat == null || store.lng == null) return Infinity;
  const from = measureFrom();
  return milesBetween(from.lat, from.lng, store.lat, store.lng);
}
function distanceLabel(store) {
  const mi = milesTo(store);
  return mi === Infinity ? null : mi < 0.1 ? t("under 0.1 mi") : `${mi.toFixed(1)} mi`;
}
const sortByDistance = (stores) => [...stores].sort((a, b) => milesTo(a) - milesTo(b));

let toastTimer = null;
function toast(msg) {
  el("toast").textContent = msg;
  el("toast").classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el("toast").classList.remove("on"), 2600);
}

function requestUserLocation(manual) {
  if (!("geolocation" in navigator)) {
    if (manual) toast(t("This browser can't share your location. Pick a town instead."));
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      refreshDistances();
      if (manual && !measureFrom().you) toast(t("You're more than 10 miles from every store, so this is measured from Rolling Meadows."));
    },
    () => {
      if (manual) toast(t("Your location is off. Turn it on in your browser, or pick a town."));
      refreshDistances();
    },
    { timeout: 8000, maximumAge: manual ? 0 : 300000 }
  );
}

// One place to measure from, used by every distance on the site.
function setOrigin(town) {
  state.origin = town;
  remember("closebuy_town", town);
  if (!town && !state.userLoc) requestUserLocation(true);
  refreshDistances();
}
function syncTownSelects() {
  const from = measureFrom();
  for (const id of ["townSelect", "originSelect"]) {
    el(id).innerHTML = `<option value="">${t("My location")}</option>` + Object.keys(TOWNS).map((town) => `<option>${town}</option>`).join("");
    el(id).value = state.origin || (from.you ? "" : from.label);
  }
}
function refreshDistances() {
  syncTownSelects();
  if (!state.stores.length) return;
  whereCache = new Map();
  if (!el("browseView").hidden) renderBrowse(state.browse);
  if (nearbyArgs && !el("searchView").hidden) renderNearby(...nearbyArgs);
  if (!el("listView").hidden) renderListResults();
  if (!el("detailView").hidden && state.currentStore) renderStoreMeta(state.currentStore);
}

// The site is private while we test. The backend refuses every request
// without the access code, so this screen isn't the only thing guarding it.
function accessCode() {
  try { return localStorage.getItem("closebuy_code") || ""; } catch { return state.code || ""; }
}
function showGate(message) {
  document.body.classList.add("locked");
  el("gate").hidden = false;
  el("gateMessage").textContent = message ? t(message) : "";
  el("gateInput").focus();
}
el("gateForm").addEventListener("submit", (e) => {
  e.preventDefault();
  state.code = el("gateInput").value.trim();
  if (!state.code) return;
  try { localStorage.setItem("closebuy_code", state.code); } catch {}
  el("gateMessage").textContent = t("Checking… this can take up to a minute.");
  loadAll();
});

async function api(path, options = {}) {
  const res = await fetch(CLOSEBUY_API_BASE + path, {
    ...options,
    headers: { ...(options.headers || {}), "X-Access-Code": accessCode() },
  });
  if (res.status === 401 || res.status === 429) {
    const { error } = await res.json().catch(() => ({}));
    const err = new Error(error || "Access code needed");
    err.locked = res.status === 401;
    if (err.locked) showGate(accessCode() ? "That code didn't work. Try again." : "");
    else if (!el("gate").hidden) el("gateMessage").textContent = err.message;
    throw err;
  }
  if (!res.ok) {
    let detail = "";
    try { detail = (await res.json()).error || ""; } catch {}
    throw new Error(`${path} failed (${res.status}) ${detail}`);
  }
  return res.json();
}

// ---------- DATA LOADING ----------

async function loadAll(attempt) {
  attempt = attempt || 1;
  if (attempt === 1) {
    el("productRails").innerHTML = skeletonHtml();
    el("storeCount").textContent = t("Loading stores…");
  }
  try {
    const optional = (path, empty) => api(path).catch((e) => { if (e.locked) throw e; return empty; });
    const [stores, products, items, stock, hot] = await Promise.all([
      api("/stores"),
      api("/products"),
      optional("/items", []),
      optional("/stock", []),
      optional("/hot", { picks: [], popular: [] }),
    ]);
    state.items = Array.isArray(items) ? items : [];
    if (document.body.classList.contains("locked")) {
      document.body.classList.remove("locked");
      requestUserLocation();
    }
    el("gate").hidden = true;
    state.stores = Array.isArray(stores) ? stores : [];
    // Skip products that no listed store sells.
    state.products = (Array.isArray(products) ? products : [])
      .filter((p) => state.stores.some((s) => s.category === p.category && fits(p.cuisines, s)));
    state.stock = Array.isArray(stock) ? stock : [];
    state.hot = hot;
    renderPhotoCredits();
    renderBrowse();
    renderCartWidget();
    askAboutVisit();
  } catch (err) {
    if (err.locked) return;
    console.error(err);
    // The backend is on a free tier that sleeps — a failed first attempt
    // usually just means it's waking up, so retry quietly before showing
    // an error the person has to act on themselves.
    if (attempt <= 3) {
      el("storeCount").textContent = "Waking up the store list… this can take up to a minute on the first visit.";
      setTimeout(() => loadAll(attempt + 1), 6000);
      return;
    }
    el("gateMessage").textContent = `Couldn't open the site: ${err.message}. Try again in a minute.`;
    el("productRails").innerHTML = `<p class="empty-state">Couldn't reach the CloseBuy backend right now. ${escapeHtml(err.message)} — <button class="back-link" style="display:inline;padding:0;margin:0;" onclick="loadAll()">Try again</button></p>`;
    el("storeGrid").innerHTML = "";
    el("storeCount").textContent = "";
  }
}

// ---------- MOVING BETWEEN PAGES ----------
// Keeps the browser's own Back button working inside the site.
const pages = []; // { render, y } — y is how far down the shopper had scrolled
let homeY = 0;
history.scrollRestoration = "manual";
function openPage(render, { replace = false } = {}) {
  if (replace && pages.length) pages[pages.length - 1].render = render;
  else {
    if (pages.length) pages[pages.length - 1].y = window.scrollY;
    else homeY = window.scrollY;
    pages.push({ render, y: 0 });
    history.pushState({}, "");
  }
  render();
}
function goBack() { pages.length ? history.back() : showHome(); }
window.addEventListener("popstate", () => {
  pages.pop();
  const page = pages[pages.length - 1];
  page ? page.render() : showHome();
  window.scrollTo(0, page ? page.y : homeY);
});

// ---------- PRODUCT PAGES ----------
// "Body Lotion" is a product type (products table). Its page lists the brands
// people usually look for (catalog_items table), then the nearest stores of
// the kinds that sell it. Nothing here is confirmed stock.

const RADIUS_CHOICES = [3, 5, 10];
const MAX_MILES = 10;
const TOWNS = {
  "Rolling Meadows": [42.0842, -88.0131], "Arlington Heights": [42.0884, -87.9806],
  "Mount Prospect": [42.0664, -87.9373], "Palatine": [42.1103, -88.0342],
  "Schaumburg": [42.0334, -88.0834], "Wheeling": [42.1392, -87.9290],
  "Des Plaines": [42.0334, -87.8834], "Elk Grove Village": [42.0039, -87.9703],
};

let searchDebounce;
let typingSearch = false;
let searchTrack;
el("searchInput").addEventListener("input", (e) => {
  clearTimeout(searchDebounce);
  const q = e.target.value.trim();
  if (q.length < 2) return;
  searchDebounce = setTimeout(() => { runSearch(q, typingSearch); typingSearch = true; }, 350);
});
el("searchInput").addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  clearTimeout(searchDebounce);
  const q = e.target.value.trim();
  if (q) runSearch(q, typingSearch);
});

const plain = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const typeNames = () => [...new Set(state.products.map((p) => p.name))];
const itemsOf = (type) => state.items.filter((i) => i.type === type);
// "Indian" or "polaca" should find specialty products too.
const cuisineWords = (cuisines) => (cuisines?.length <= 2 ? cuisines.map((c) => `${CUISINES[c]} ${ES[CUISINES[c]]}`).join(" ") : "");
const typeWords = (type) => state.products.filter((p) => p.name === type).map((p) => `${p.name_es || ""} ${cuisineWords(p.cuisines)}`).join(" ");

function runSearch(query, replace) {
  const words = plain(query).split(" ").filter((w) => w && !["and", "the", "for", "of"].includes(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
  if (!words.length) return;
  const same = (name) => plain(name).replace(/s$/, "") === plain(query).replace(/s$/, "");
  // Wait for typing to stop, so "lot", "loti", "lotion" count once.
  clearTimeout(searchTrack);
  searchTrack = setTimeout(() => track("search", { query }), 2500);
  const exact = state.products.find((p) => same(p.name) || same(p.name_es))?.name;
  if (exact) return openType(exact, replace);
  const hit = (text) => { const t = " " + plain(text); return words.every((w) => t.includes(" " + w)); };
  const items = state.items.filter((i) => hit(`${i.brand} ${i.name} ${i.type} ${typeWords(i.type)} ${cuisineWords(i.cuisines)}`));
  const types = typeNames().filter((name) => hit(`${name} ${typeWords(name)}`));
  // Searching a specialty ("Indian"), or brands only some groceries carry,
  // keeps to those stores.
  const cuisine = Object.keys(CUISINES).find((c) => words.every((w) => (" " + plain(`${CUISINES[c]} ${ES[CUISINES[c]]}`)).includes(" " + w)));
  const only = cuisine ? [cuisine] : items.length && !types.length && items.every((i) => i.cuisines?.length) ? [...new Set(items.flatMap((i) => i.cuisines))] : null;
  openPage(() => renderProductPage({
    title: t('Results for "{q}"', { q: query }),
    items, only,
    types: types.filter((name) => !items.some((i) => i.type === name)),
    storeTypes: [...new Set([...types, ...items.map((i) => i.type)])],
    ask: [{ name: query, type: null }],
    query,
  }), { replace });
}

function openType(type, replace) {
  track("view", { type });
  openPage(() => renderProductPage({ title: typeName(type), items: itemsOf(type), types: itemsOf(type).length ? [] : [type], storeTypes: [type], ask: [{ name: type, type }] }), { replace });
}
function openItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  track("view", { type: item.type, item: item.name });
  openPage(() => renderProductPage({
    title: item.name, hero: item, gridTitle: t("More {t}", { t: typeName(item.type).toLowerCase() }), only: item.cuisines,
    items: itemsOf(item.type).filter((i) => i.id !== id), types: [], storeTypes: [item.type], ask: [{ name: item.name, type: item.type }],
  }));
}

function safeImg(url, alt = "", eager = false) {
  return /^https:\/\//.test(url || "")
    ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" ${eager ? "" : 'loading="lazy"'} onerror="this.style.display='none'" />` : "";
}
function brandCardHtml(i) {
  return `
    <article class="brand-card">
      <button class="brand-open" data-item="${escapeHtml(i.id)}">
        <span class="brand-photo">${safeImg(i.image_url)}</span>
        <span class="brand-label">${escapeHtml(i.brand || "")}</span>
        <span class="brand-name">${escapeHtml(i.name)}</span>
        <span class="brand-desc">${escapeHtml(itemText(i))}</span>
      </button>
      <div class="card-foot"><span class="brand-size">${escapeHtml(i.size || "")}</span><button class="brand-add add-dot" data-add="${escapeHtml(i.id)}"></button></div>
    </article>`;
}
function wireBrandCards(box) {
  box.querySelectorAll("[data-item]").forEach((b) => b.addEventListener("click", () => openItem(b.dataset.item)));
  box.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
    const i = state.items.find((x) => x.id === b.dataset.add);
    if (i) toggleList(i.name, i.type, i.type);
  }));
}

function renderProductPage({ title, hero, items, types, storeTypes, gridTitle, ask, query, only }) {
  showView("searchView");
  if (!query) { el("searchInput").value = ""; typingSearch = false; }
  el("pageTitle").textContent = title;
  // A product with no brands yet still gets a full page: photo and add button.
  const solo = !hero && !query && !items.length && types.length === 1 ? types[0] : null;
  const soloPhoto = solo && photoFor(solo);
  el("pageHead").hidden = Boolean(hero || solo);
  el("nearby").scrollTop = 0;
  const count = items.length;
  el("pageCount").textContent = hero ? "" : count ? (count === 1 ? t("1 product") : t("{n} products", { n: count })) : "";
  el("medNote").hidden = !storeTypes.some((type) => state.products.some((p) => p.name === type && p.department === "Medicine")) || (query && storeTypes.length > 6);

  el("itemHero").innerHTML = hero ? `
    <div class="hero-photo">${safeImg(hero.image_url, hero.name, true)}</div>
    <div>
      <p class="brand-label">${escapeHtml(hero.brand || "")}</p>
      <h2>${escapeHtml(hero.name)}</h2>
      ${hero.size ? `<p class="brand-size">${escapeHtml(hero.size)}</p>` : ""}
      <p>${escapeHtml(itemText(hero))}</p>
      <button class="btn-primary" data-add="${escapeHtml(hero.id)}">Add to my list</button>
      <p class="photo-credit">${t("Photo:")} <a href="${/^https:\/\//.test(hero.image_source || "") ? escapeHtml(hero.image_source) : "#"}" target="_blank" rel="noopener">${escapeHtml(hero.image_credit || "")}</a>. ${t("Packaging may differ.")}</p>
    </div>` : solo ? `
    <div class="hero-photo">${soloPhoto ? safeImg(soloPhoto.image_url, typeName(solo), true) : `${icon(KINDS[state.products.find((p) => p.name === solo)?.category]?.icon, 72)}`}</div>
    <div>
      <h2>${escapeHtml(typeName(solo))}</h2>
      <button class="btn-primary" data-add-type="${escapeHtml(solo)}">${t("Add to my list")}</button>
      ${soloPhoto ? `<p class="photo-credit">${t("Photo:")} <a href="${/^https:\/\//.test(soloPhoto.image_source || "") ? escapeHtml(soloPhoto.image_source) : "#"}" target="_blank" rel="noopener">${escapeHtml(soloPhoto.image_credit || "")}</a></p>` : ""}
    </div>` : "";
  el("gridTitle").textContent = hero && count ? gridTitle : "";
  el("brandGrid").innerHTML = items.map(brandCardHtml).join("");
  const cards = solo ? [] : types.map((name) => state.products.find((p) => p.name === name)).filter(Boolean);
  el("typeRow").innerHTML = cards.map((p) => productCardHtml(p)).join("");
  el("searchEmpty").textContent = !hero && !solo && !count && !cards.length ? t("Nothing matches that yet. Try a simpler word, like lotion or coffee.") : "";

  wireBrandCards(el("searchView"));
  el("itemHero").querySelector("[data-add-type]")?.addEventListener("click", () => toggleList(solo, solo, solo));
  wireProductCards(el("typeRow"));
  renderRelated(query ? null : storeTypes[0]);
  syncListButtons();
  renderNearby(storeTypes, ask, only);
  if (!query) window.scrollTo({ top: 0 });
}

// ---------- STORES NEARBY ----------

function measureFrom() {
  if (state.origin) return { lat: TOWNS[state.origin][0], lng: TOWNS[state.origin][1], label: state.origin };
  if (state.userLoc) {
    const near = state.stores.some((s) => s.lat != null && milesBetween(state.userLoc.lat, state.userLoc.lng, s.lat, s.lng) <= MAX_MILES);
    if (near) return { ...state.userLoc, label: "you", you: true };
  }
  const [lat, lng] = TOWNS["Rolling Meadows"];
  return { lat, lng, label: "Rolling Meadows", fallback: state.userLoc ? "far" : "none" };
}

el("backFromSearch").addEventListener("click", goBack);
el("jumpStores").addEventListener("click", () => el("nearby").scrollIntoView({ behavior: "smooth" }));

// ---------- STORE DETAIL ----------

// wanted: what the shopper is after, as [{ name, type }].
function openStoreDetail(storeId, wanted = []) {
  openPage(() => renderStoreDetail(storeId, wanted));
}
function renderStoreDetail(storeId, wanted) {
  const store = state.stores.find((s) => String(s.id) === String(storeId));
  if (!store) return;
  state.currentStore = store;
  state.wanted = wanted;

  el("detailAwning").innerHTML = awningHtml(store);
  el("detailName").textContent = store.name;
  renderStoreMeta(store);
  el("detailAddress").textContent = store.address || store.city;
  el("detailDirections").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(`${store.name}, ${store.address || store.city + ", IL"}`);
  el("detailProductInput").value = wanted.map((w) => typeName(w.name)).join(", ");
  el("requestStatus").textContent = "";
  el("sendRequestBtn").disabled = false;
  el("sendRequestBtn").textContent = t("Ask this store");
  el("detailHours").innerHTML = hoursTableHtml(store);

  renderStoreCatalog(store);

  showView("detailView");
  wireGroups(el("deptRails"));
  window.scrollTo({ top: 0, behavior: "auto" });
}

function renderStoreMeta(store) {
  const from = measureFrom();
  const dist = distanceLabel(store);
  const place = from.you ? t("you") : from.label === store.city ? t("the town center") : from.label;
  el("detailMeta").textContent = dist ? `${store.city} · ${t("{d} from {p}", { d: dist, p: place })}` : store.city;
  el("detailTags").innerHTML = [...new Set([kindName(store.category), ...storeTags(store)])].map((x) => `<span class="tag">${escapeHtml(x)}</span>`).join("") + statusHtml(store);
}

// Shelves come from the products table, limited to what this kind of store
// usually carries. A grocery's own specialties get the first shelf.
function departmentsFor(store) {
  const list = state.products
    .filter((p) => p.category === store.category && p.department && fits(p.cuisines, store) && stockOf(store, p)?.in_stock !== false) // not what the store said it lacks
    .sort((a, b) => Boolean(b.image_url) - Boolean(a.image_url) || (a.cuisines?.length || 9) - (b.cuisines?.length || 9));
  const special = list.filter((p) => p.cuisines?.length && p.cuisines.length <= 2);
  const shelves = new Map();
  const confirmed = list.filter((p) => stockOf(store, p)?.in_stock);
  if (confirmed.length) shelves.set(t("Confirmed in stock"), confirmed);
  if (special.length) shelves.set(t("{c} favorites", { c: storeTags(store).join(", ") }), special);
  const leads = shelves.size;
  const rest = list.filter((p) => !special.includes(p)).sort((a, b) => DEPT_ORDER.indexOf(a.department) - DEPT_ORDER.indexOf(b.department));
  for (const p of rest) shelves.set(p.department, [...(shelves.get(p.department) || []), p]);
  return [...shelves].map(([name, items], n) => ({ name, lead: n < leads, items: items.map((p) => p.name) }));
}

// Renders the illustrative department rail + item rows for a store's
// category and specialties. This is generic browsing content, not the
// store's actual stock.
function renderStoreCatalog(store) {
  const depts = departmentsFor(store);
  el("deptRail").innerHTML = depts.map((d, i) => `
    <button class="dept-chip ${i === 0 ? "active" : ""}" data-target="dept-${i}">${escapeHtml(t(d.name))}</button>`).join("");
  el("deptRails").innerHTML = depts.map((d, i) => groupHtml({
    title: escapeHtml(t(d.name)), id: `dept-${i}`,
    cards: d.items.map((name) => productCardHtml(state.products.find((p) => p.name === name && p.category === store.category), { store })),
  })).join("");

  el("deptRail").querySelectorAll(".dept-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      el("deptRail").querySelectorAll(".dept-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      el(chip.dataset.target).scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  syncListButtons();
}

el("backFromDetail").addEventListener("click", goBack);
el("detailDirections").addEventListener("click", () => rememberVisit(state.currentStore, state.wanted));

function sessionId() {
  let id = localStorage.getItem("closebuy_session");
  if (!id) {
    id = "web-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("closebuy_session", id);
  }
  return id;
}

el("sendRequestBtn").addEventListener("click", async () => {
  const store = state.currentStore;
  const product = el("detailProductInput").value.trim();
  if (!store || !product) {
    el("requestStatus").textContent = t("Tell us what you're looking for first.");
    return;
  }
  el("sendRequestBtn").disabled = true;
  el("sendRequestBtn").textContent = t("Sending…");
  el("requestStatus").textContent = "";

  try {
    const requestId = "req-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const result = await api("/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId,
        productName: product,
        // Only name the product types if the shopper didn't retype the question.
        types: product === state.wanted.map((w) => typeName(w.name)).join(", ") ? state.wanted.map((w) => w.type).filter(Boolean) : [],
        storeId: store.id,
        storeName: store.name,
        storePhone: store.phone || null,
        customerSession: sessionId(),
      }),
    });
    for (const w of state.wanted.length ? state.wanted : [{}]) track("ask", { type: w.type, item: w.name, storeId: store.id });
    // Only claim a text went out if the backend says one did.
    el("requestStatus").textContent = result.texted
      ? t("Sent! We texted {s} to check.", { s: store.name })
      : t("Saved as a test. No store was contacted.");
    el("sendRequestBtn").textContent = t(result.texted ? "Request sent" : "Request saved");
  } catch (err) {
    el("requestStatus").textContent = t("Couldn't send that: {e}", { e: err.message });
    el("sendRequestBtn").disabled = false;
    el("sendRequestBtn").textContent = t("Ask this store");
  }
});

// ---------- MY LIST (CART) ----------
// A running list of items the shopper is looking for, so they can check
// several things against nearby stores at once. This is NOT a shopping
// cart — there's no checkout, no payment, no confirmed stock. "Matching"
// below is a category-level guess (does this store's category carry this
// kind of item), the same honesty level as the rest of the illustrative
// catalog. See the disclaimer rendered in #listView.

const onList = (name) => state.cart.some((i) => i.name === name);
function toggleList(name, category, type) {
  if (onList(name)) return removeFromCart(name);
  state.cart.push({ name, category, type: type || name });
  renderCartWidget();
  toast(t("Added {x} to your list", { x: typeName(name) }));
  track("add", { type: type || name, item: name });
  for (const n of document.querySelectorAll(".list-count")) n.animate([{ transform: "scale(1)" }, { transform: "scale(1.5)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
}

function removeFromCart(name) {
  state.cart = state.cart.filter((i) => i.name !== name);
  renderCartWidget();
  if (!el("listView").hidden) renderListResults();
}

// Every add button shows whether its item is already on the list.
function syncListButtons() {
  document.querySelectorAll("[data-add], [data-add-type]").forEach((b) => {
    const on = onList(b.dataset.addType || state.items.find((i) => i.id === b.dataset.add)?.name);
    b.setAttribute("aria-pressed", on);
    const dot = b.classList.contains("add-dot");
    b.textContent = dot ? (on ? "✓" : "+") : t(on ? "✓ On my list" : "Add to my list");
    if (dot) b.setAttribute("aria-label", t(on ? "Remove {x} from my list" : "Add {x} to my list", { x: state.items.find((i) => i.id === b.dataset.add)?.name }));
  });
  document.querySelectorAll(".item-ask-btn").forEach((b) => {
    const name = b.closest(".product-card").dataset.name;
    const on = onList(name);
    b.setAttribute("aria-pressed", on);
    b.setAttribute("aria-label", t(on ? "Remove {x} from my list" : "Add {x} to my list", { x: typeName(name) }));
    b.textContent = on ? "✓" : "+";
  });
}

function renderCartWidget() {
  remember("closebuy_list", state.cart);
  syncListButtons();
  el("cartPlan").textContent = planSummary();
  el("findStoresBtn").disabled = !state.cart.length;
  if (state.stores.length) renderNav();

  el("cartItems").innerHTML = state.cart.length
    ? state.cart.map((i) => `
        <div class="cart-item-row" data-name="${escapeHtml(i.name)}">
          <div>
            <div class="cart-item-name">${escapeHtml(typeName(i.name))}</div>
            ${i.type !== i.name ? `<div class="cart-item-cat">${escapeHtml(typeName(i.type))}</div>` : ""}
          </div>
          <button class="cart-item-remove" type="button" aria-label="${escapeHtml(t("Remove {x} from my list", { x: typeName(i.name) }))}">&times;</button>
        </div>
      `).join("")
    : `<p class="cart-empty">${t("Your list is empty.")}</p>`;

  el("cartItems").querySelectorAll(".cart-item-row").forEach((row) => {
    row.querySelector(".cart-item-remove").addEventListener("click", () => removeFromCart(row.dataset.name));
  });
}

el("cartClose").addEventListener("click", () => { el("cartPanel").hidden = true; });

function openList() {
  el("cartPanel").hidden = true;
  openPage(() => { showView("listView"); renderListResults(); window.scrollTo({ top: 0 }); });
}
el("findStoresBtn").addEventListener("click", openList);
el("backFromList").addEventListener("click", goBack);

for (const id of ["originSelect", "townSelect"]) el(id).addEventListener("change", (e) => setOrigin(e.target.value));
el("routeMore").addEventListener("click", () => renderNearby(...nearbyArgs, true));

// ---------- VIEW SWITCHING ----------

function showView(id) {
  ["browseView", "searchView", "detailView", "listView"].forEach((v) => {
    el(v).hidden = v !== id;
  });
  if (state.stores.length) renderNav();
}
function showHome() {
  pages.length = 0;
  typingSearch = false;
  el("searchInput").value = "";
  renderBrowse();
}

el("logoBtn").addEventListener("click", () => selectCategory("all"));
el("browseBack").addEventListener("click", goBack);
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => goTo(b.dataset.go)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") el("cartPanel").hidden = el("chatPanel").hidden = true; });
el("gateShow").addEventListener("change", (e) => { el("gateInput").type = e.target.checked ? "text" : "password"; });
if (window.innerWidth < 700) el("searchInput").dataset.en = "What are you looking for?";

function applyLang() {
  translatePage();
  syncCountToggle();
  el("langBtn").textContent = lang === "es" ? "English" : "Español";
  el("langBtn").dataset.short = lang === "es" ? "EN" : "ES";
  syncTownSelects();
  renderCartWidget();
  if (!state.stores.length) return;
  renderPhotoCredits();
  if (pages.length) pages[pages.length - 1].render();
  else renderBrowse();
}
el("langBtn").addEventListener("click", () => {
  lang = lang === "es" ? "en" : "es";
  try { localStorage.setItem("closebuy_lang", lang); } catch {}
  const y = window.scrollY;
  applyLang();
  window.scrollTo(0, y);
});

// ---------- CHAT WIDGET ----------

const chatToggle = el("chatToggle");
const chatPanel = el("chatPanel");
const chatMessages = el("chatMessages");
const chatForm = el("chatForm");
const chatInput = el("chatInput");
let chatOpened = false;

chatToggle.addEventListener("click", () => {
  chatPanel.hidden = !chatPanel.hidden;
  if (!chatPanel.hidden && !chatOpened) {
    chatOpened = true;
    addChatMessage("assistant", t("Hi! Tell me what you're looking for and I'll point you to a nearby store."));
  }
});
el("chatClose").addEventListener("click", () => { chatPanel.hidden = true; });

function addChatMessage(role, text) {
  const div = document.createElement("div");
  div.className = `chat-msg ${role}`;
  div.textContent = text;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = chatInput.value.trim();
  if (!msg) return;
  chatInput.value = "";
  addChatMessage("user", msg);
  const thinking = document.createElement("div");
  thinking.className = "chat-msg system";
  thinking.textContent = "…";
  chatMessages.appendChild(thinking);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  try {
    const { reply } = await api("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: sessionId(), message: msg }),
    });
    thinking.remove();
    addChatMessage("assistant", reply);
  } catch (err) {
    thinking.remove();
    addChatMessage("system", `Couldn't reach the assistant (${err.message}). The backend may be waking up — try again shortly.`);
  }
});

// ---------- INIT ----------

applyLang();

if (accessCode()) el("gateMessage").textContent = t("Opening… this can take up to a minute.");
loadAll();
