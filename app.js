// CloseBuy frontend — talks directly to the live backend at CLOSEBUY_API_BASE
// (see config.js). No build step, no framework: plain fetch + DOM.

const CATEGORY_ICONS = {
  "Grocery": "🛒",
  "Pharmacy": "💊",
  "Convenience": "🏪",
  "Beauty": "💄",
  "Beauty Supply": "💇",
  "Mini Mart": "🏬",
  "Car Wash": "🚗",
  "Fishing/Specialty": "🎣",
  "Specialty/Liquor": "🍷",
  "Pet": "🐾",
  "Gift Shop": "🎁",
  "Candle Shop": "🕯️",
  "Boutique/Fashion": "👗",
  "Thrift/Resale": "♻️",
  "Framing/Art": "🖼️",
};

const DEPT_EMOJI = {
  "Produce": "🥬", "Meat & Seafood": "🍗", "Dairy & Eggs": "🥛", "Pantry": "🥫",
  "Frozen": "🧊", "Beverages": "🥤", "Medicine": "💊", "Personal Care": "🧴",
  "Vitamins": "💊", "Baby Care": "🍼", "Snacks": "🍪", "Drinks": "🥤",
  "Groceries": "🛒", "Tobacco & Vape": "🚬", "Everyday Essentials": "🔌",
  "Hair Care": "💇", "Skin Care": "🧴", "Nails": "💅", "Tools": "🛠️",
  "Hair Extensions": "💁", "Hair Products": "🧴", "Cosmetics": "💄",
  "Wash Packages": "🚿", "Interior": "🧹", "Add-ons": "✨", "Tackle": "🎣",
  "Bait": "🪱", "Gear": "🎒", "Beer": "🍺", "Wine": "🍷", "Spirits": "🥃",
  "Mixers & Ice": "🧊", "Food": "🐶", "Supplies": "🧸", "Health & Grooming": "🩺",
  "Cards & Stationery": "✉️", "Home & Decor": "🏠", "Seasonal & Gifts": "🎉",
  "Local & Handmade": "🧵", "Candles": "🕯️", "Home Fragrance": "🌸",
  "Bath & Body": "🧴", "Apparel": "👕", "Accessories": "👜", "Footwear": "👟",
  "Secondhand Clothing": "👕", "Housewares": "🍽️", "Furniture": "🛋️",
  "Jewelry & Accessories": "💍", "Custom Framing": "🖼️", "Art & Prints": "🎨",
  "Framing Supplies": "🧰", "Bakery": "🍞", "Household": "🧼",
};
// Groceries differ by what they specialize in. The keys match the "cuisines"
// columns on stores, products and catalog_items.
const CUISINES = {
  latin: "Mexican & Latin", indian: "Indian", european: "Polish & European", mideast: "Middle Eastern & Halal",
  japanese: "Japanese", korean: "Korean", chinese: "Chinese",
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
  items: [], // brand-name products, grouped by product type (see PRODUCT PAGES)
  origin: recall("closebuy_town", ""), // town to measure from, or "" to use the visitor's location
  radius: Number(recall("closebuy_radius", 5)), // miles shown on product pages: 3, 5 or 10
  activeCategory: "all",
  cuisine: "", // only used on the Grocery page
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
const storeTags = (s) => (s.cuisines?.length ? s.cuisines.map((c) => t(CUISINES[c])) : [String(s.language || "").split("/").map((w) => t(w)).join("/")]).filter(Boolean);

// Photos live in the products table (image_url, image_credit, image_source),
// so new products and photos show up without touching this file. Items with
// no photo keep their emoji. Packaging shots are shown whole, not cropped.
function photoFor(name, category) {
  const key = String(name).toLowerCase();
  const matches = state.products.filter((p) => p.image_url && p.name.toLowerCase() === key);
  return matches.find((p) => p.category === category) || matches[0] || null;
}
function imgWrapHtml(name, emoji, category) {
  const p = photoFor(name, category);
  const url = p && /^https:\/\//.test(p.image_url) ? p.image_url : "";
  const fit = /open(food|beauty|products|petfood)facts\.org/.test(url) ? "object-fit:contain;background:#fff;" : "";
  return `
    <div class="img-wrap">
      <span class="item-emoji">${emoji}</span>
      ${url ? `<img src="${escapeHtml(url)}" alt="" loading="lazy" style="${fit}" onerror="this.style.display='none'" />` : ""}
    </div>
  `;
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

function currentCategoryStores() {
  return state.activeCategory === "all"
    ? state.stores
    : state.stores.filter((s) => s.category === state.activeCategory && (!state.cuisine || s.cuisines?.includes(state.cuisine)));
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
  renderStoreGrid(currentCategoryStores());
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

// Skeleton placeholders so the first paint never looks broken/blank while
// the free-tier backend wakes up (cold start can take 20-40s).
function skeletonRailHtml() {
  return `
    <div class="rail-block">
      <div class="skeleton-text" style="width:110px;height:15px;margin:28px 0 12px;"></div>
      <div class="product-row">
        ${Array(6).fill(`
          <div class="product-card skeleton-card">
            <div class="skeleton-box" style="width:26px;height:26px;margin-bottom:10px;"></div>
            <div class="skeleton-text" style="width:85%;"></div>
            <div class="skeleton-text" style="width:50%;margin-top:6px;height:8px;"></div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}
function skeletonStoreGridHtml() {
  return Array(6).fill(`
    <div class="store-card skeleton-card">
      <div class="store-main" style="width:100%;">
        <div class="skeleton-text" style="width:65%;height:13px;"></div>
        <div class="skeleton-text" style="width:40%;margin-top:9px;height:10px;"></div>
      </div>
    </div>
  `).join("");
}

async function loadAll(attempt) {
  attempt = attempt || 1;
  if (attempt === 1) {
    el("productRails").innerHTML = skeletonRailHtml().repeat(3);
    el("storeGrid").innerHTML = skeletonStoreGridHtml();
    el("storeCount").textContent = t("Loading stores…");
  }
  try {
    const [stores, products, items] = await Promise.all([
      api("/stores"),
      api("/products"),
      api("/items").catch((e) => { if (e.locked) throw e; return []; }),
    ]);
    state.items = Array.isArray(items) ? items : [];
    if (document.body.classList.contains("locked")) {
      document.body.classList.remove("locked");
      requestUserLocation();
    }
    el("gate").hidden = true;
    state.stores = Array.isArray(stores) ? stores : [];
    state.products = Array.isArray(products) ? products : [];
    renderPhotoCredits();
    renderCategoryRail();
    renderProductRails();
    renderStoreGrid(currentCategoryStores());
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

// ---------- RENDER: CATEGORY RAIL ----------

function renderCategoryRail() {
  const have = new Set(state.stores.map((s) => s.category).filter(Boolean));
  const known = Object.keys(CATEGORY_ICONS).filter((c) => have.has(c));
  const cats = ["all", ...known, ...[...have].filter((c) => !CATEGORY_ICONS[c])];
  el("catRail").innerHTML = cats.map((c) => `
    <button class="cat-chip ${c === state.activeCategory ? "active" : ""}" data-cat="${escapeHtml(c)}">
      ${c === "all" ? `🔎 ${t("All")}` : `${CATEGORY_ICONS[c] || "🏷️"} ${escapeHtml(t(c))}`}
    </button>
  `).join("");
  el("catRail").querySelectorAll(".cat-chip").forEach((btn) => btn.addEventListener("click", () => selectCategory(btn.dataset.cat)));
}
function selectCategory(cat) {
  const across = el("catRail").scrollLeft;
  state.activeCategory = cat;
  state.cuisine = "";
  showAllStores = false;
  renderCategoryRail();
  el("catRail").scrollLeft = across;
  renderProductRails();
  renderStoreGrid(currentCategoryStores());
  showBrowseView();
  window.scrollTo({ top: 0 });
}

// ---------- RENDER: PRODUCT RAILS ----------

// Selecting a category clears every other category's rail — only the
// products for that one category show, so the page reads as a filtered
// view rather than the full catalog with one section highlighted.
function renderProductRails() {
  const byCategory = {};
  for (const p of state.products) {
    if (state.cuisine && !p.cuisines?.includes(state.cuisine)) continue;
    if (state.activeCategory !== "all" && p.category !== state.activeCategory) continue;
    // Bar Soap is sold by several kinds of store but has one home shelf
    // (is_main in the products table), so the front page shows it once.
    if (state.activeCategory === "all" && p.is_main === false) continue;
    (byCategory[p.category] ||= []).push(p);
  }
  // The home page shows a taste of each category, photos first. Picking a
  // category shows everything in it.
  const filtered = state.activeCategory !== "all";
  document.querySelector(".hero").hidden = filtered;
  const pick = (list) => {
    const sorted = [...list].sort((a, b) => Boolean(b.image_url) - Boolean(a.image_url)
      || (state.cuisine ? a.cuisines.length - b.cuisines.length : 0));
    return filtered ? sorted : sorted.slice(0, 18);
  };
  const order = Object.keys(CATEGORY_ICONS).filter((c) => byCategory[c]);
  el("productRails").innerHTML = (state.activeCategory === "Grocery" ? cuisineChipsHtml() : "") + order.map((cat) => `
    <div class="rail-block">
      <div class="rail-title">${CATEGORY_ICONS[cat] || "🏷️"} ${escapeHtml(t(state.cuisine ? CUISINES[state.cuisine] : cat))}
        ${filtered ? "" : `<button class="see-all" data-cat="${escapeHtml(cat)}" aria-label="${t("See all")}: ${escapeHtml(t(cat))}">${t("See all")}</button>`}</div>
      <div class="product-row"${filtered ? ' style="flex-wrap:wrap"' : ""}>
        ${pick(byCategory[cat]).map(productCardHtml).join("")}
      </div>
    </div>
  `).join("");

  wireProductCards(el("productRails"));
  el("productRails").querySelectorAll("[data-cuisine]").forEach((b) => b.addEventListener("click", () => {
    state.cuisine = b.dataset.cuisine;
    renderProductRails();
    renderStoreGrid(currentCategoryStores());
  }));
  el("productRails").querySelectorAll(".see-all").forEach((b) => b.addEventListener("click", () => selectCategory(b.dataset.cat)));
  syncListButtons();
}

function cuisineChipsHtml() {
  const have = Object.keys(CUISINES).filter((c) => state.stores.some((s) => s.cuisines?.includes(c)));
  return `<div class="dept-rail cuisine-rail">${["", ...have].map((c) => `
    <button class="dept-chip ${c === state.cuisine ? "active" : ""}" data-cuisine="${c}">${escapeHtml(t(c ? CUISINES[c] : "All groceries"))}</button>`).join("")}</div>`;
}

function productCardHtml(p) {
  return `
    <div class="product-card" data-name="${escapeHtml(p.name)}" data-category="${escapeHtml(p.category)}">
      ${imgWrapHtml(p.name, CATEGORY_ICONS[p.category] || "🏷️", p.category)}
      <div class="product-name">${escapeHtml(typeName(p.name))}</div>
      <button class="item-ask-btn" type="button" tabindex="-1">+</button>
    </div>
  `;
}

// Shared wiring for any container of .product-card nodes: click the card to
// search for it, click the "+" to add it to the list instead (without also
// triggering the search navigation).
function wireProductCards(container) {
  container.querySelectorAll(".product-card").forEach((card) => {
    card.addEventListener("click", () => openType(card.dataset.name));
    card.querySelector(".item-ask-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleList(card.dataset.name, card.dataset.category, card.dataset.name);
    });
  });
}

// ---------- RENDER: STORE GRID ----------

let showAllStores = false;
function renderStoreGrid(stores) {
  const sorted = sortByDistance(stores);
  const cat = state.activeCategory;
  el("storesHeading").textContent = cat === "all" ? t("All stores") : t("{c} stores", { c: t(state.cuisine ? CUISINES[state.cuisine] : cat) });
  el("storeCount").textContent = `${stores.length === 1 ? t("1 independent store") : t("{n} independent stores", { n: stores.length })}, ${measureFrom().you ? t("closest to you first") : t("closest to {t} first", { t: measureFrom().label })}`;
  el("heroStores").textContent = t("See all {n} stores", { n: state.stores.length });
  if (!sorted.length) {
    el("storeGrid").innerHTML = `<p class="empty-state">${t("No stores in this category yet.")}</p>`;
    el("storeMore").hidden = true;
    return;
  }
  el("storeGrid").innerHTML = (showAllStores ? sorted : sorted.slice(0, 12)).map(storeCardHtml).join("");
  el("storeMore").hidden = showAllStores || sorted.length <= 12;
  el("storeMore").textContent = t("Show all {n} stores", { n: sorted.length });
  el("storeGrid").querySelectorAll(".store-card").forEach((card) => {
    card.addEventListener("click", () => openStoreDetail(card.dataset.id));
  });
}

function storeCardHtml(s) {
  const dist = distanceLabel(s);
  return `
    <button class="store-card" data-id="${escapeHtml(s.id)}">
      <div class="store-main">
        <div class="store-name">${escapeHtml(s.name)}</div>
        <div class="store-meta">${escapeHtml(t(s.category))} · ${escapeHtml(s.city)}${dist ? ` · ${dist}` : ""}</div>
        <div class="tag-row">
          ${storeTags(s).map((x) => `<span class="tag">${escapeHtml(x)}</span>`).join("")}
          ${statusHtml(s)}
        </div>
      </div>
      <div class="store-side">
        <svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
      </div>
    </button>
  `;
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
function goBack() { pages.length ? history.back() : showBrowseView(); }
window.addEventListener("popstate", () => {
  pages.pop();
  const page = pages[pages.length - 1];
  page ? page.render() : showBrowseView();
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
    ask: query,
    query,
  }), { replace });
}

function openType(type, replace) {
  openPage(() => renderProductPage({ title: typeName(type), items: itemsOf(type), types: itemsOf(type).length ? [] : [type], storeTypes: [type], ask: typeName(type) }), { replace });
}
function openItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  openPage(() => renderProductPage({
    title: item.name, hero: item, gridTitle: t("More {t}", { t: typeName(item.type).toLowerCase() }), only: item.cuisines,
    items: itemsOf(item.type).filter((i) => i.id !== id), types: [], storeTypes: [item.type], ask: item.name,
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
        ${i.size ? `<span class="brand-size">${escapeHtml(i.size)}</span>` : ""}
        <span class="brand-desc">${escapeHtml(itemText(i))}</span>
      </button>
      <button class="brand-add" data-add="${escapeHtml(i.id)}">Add to my list</button>
    </article>`;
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
    <div class="hero-photo">${soloPhoto ? safeImg(soloPhoto.image_url, typeName(solo), true) : `<span class="hero-emoji">${CATEGORY_ICONS[state.products.find((p) => p.name === solo)?.category] || "🏷️"}</span>`}</div>
    <div>
      <h2>${escapeHtml(typeName(solo))}</h2>
      <button class="btn-primary" data-add-type="${escapeHtml(solo)}">${t("Add to my list")}</button>
      ${soloPhoto ? `<p class="photo-credit">${t("Photo:")} <a href="${/^https:\/\//.test(soloPhoto.image_source || "") ? escapeHtml(soloPhoto.image_source) : "#"}" target="_blank" rel="noopener">${escapeHtml(soloPhoto.image_credit || "")}</a></p>` : ""}
    </div>` : "";
  el("gridTitle").textContent = hero && count ? gridTitle : "";
  el("brandGrid").innerHTML = items.map(brandCardHtml).join("");
  const cards = solo ? [] : types.map((name) => state.products.find((p) => p.name === name)).filter(Boolean);
  el("typeRow").innerHTML = cards.map(productCardHtml).join("");
  el("searchEmpty").textContent = !hero && !solo && !count && !cards.length ? t("Nothing matches that yet. Try a simpler word, like lotion or coffee.") : "";

  el("searchView").querySelectorAll("[data-item]").forEach((b) => b.addEventListener("click", () => openItem(b.dataset.item)));
  el("searchView").querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
    const i = state.items.find((x) => x.id === b.dataset.add);
    if (i) toggleList(i.name, i.type, i.type);
  }));
  el("itemHero").querySelector("[data-add-type]")?.addEventListener("click", () => toggleList(solo, solo, solo));
  wireProductCards(el("typeRow"));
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

let nearbyArgs = null;
function renderNearby(types, ask, only, showAll) {
  nearbyArgs = [types, ask, only];
  const from = measureFrom();
  const all = state.stores
    .filter((s) => fits(only, s) && types.some((type) => sellsType(s, type)) && s.lat != null && s.lng != null)
    .map((s) => ({ s, mi: milesBetween(from.lat, from.lng, s.lat, s.lng) }))
    .sort((a, b) => a.mi - b.mi);
  // If the chosen distance finds nothing, step out to the next one and say so.
  const within = (r) => all.filter((x) => x.mi <= r);
  const miles = RADIUS_CHOICES.find((r) => r >= state.radius && within(r).length) || MAX_MILES;
  const near = within(miles);
  const more = within(MAX_MILES).length - near.length;
  const shown = showAll ? near : near.slice(0, 8);
  el("nearby").hidden = !types.length;
  el("jumpStores").hidden = !near.length;
  if (near.length) el("jumpStores").textContent = t("Closest store: {s}, {m}", { s: near[0].s.name, m: distanceLabel(near[0].s) });

  el("nearbyTitle").textContent = t("Within {n} miles", { n: miles });
  el("radiusPick").innerHTML = RADIUS_CHOICES.map((r) => `<button data-r="${r}" aria-pressed="${r === miles}">${r} mi</button>`).join("");
  el("radiusPick").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    state.radius = Number(b.dataset.r);
    remember("closebuy_radius", state.radius);
    renderNearby(types, ask, only);
  }));
  syncTownSelects();
  el("originNote").textContent = from.fallback === "far" ? t("You're more than 10 miles from every store, so this is measured from Rolling Meadows.")
    : from.fallback === "none" ? t("Your location is off, so this is measured from Rolling Meadows.") : "";
  el("nearbyCount").textContent = near.length
    ? (near.length === 1 ? t("1 store likely to carry this.") : t("{n} stores likely to carry this, closest first.", { n: near.length })) + (miles > state.radius ? " " + t("None were within {n} miles.", { n: state.radius }) : "")
    : t("No stores that usually carry this within 10 miles.");

  el("routeList").innerHTML = !near.length ? "" : `
    <li class="route-start"><span class="route-dot"></span>${from.you ? t("You are here") : escapeHtml(from.label)}</li>` +
    shown.map(({ s }, n) => `
    <li><button class="route-stop" data-id="${escapeHtml(s.id)}" data-n="${n}">
      <span class="route-num">${n + 1}</span>
      <span class="route-info"><b>${escapeHtml(s.name)}</b>
        <span>${escapeHtml(s.city)} · ${escapeHtml(s.cuisines?.length ? storeTags(s).join(", ") : t(s.category))}</span>
        ${s.category === "Beauty" ? `<span>${t("Salon: may only sell a few products")}</span>` : ""}${statusHtml(s)}</span>
      <span class="route-miles">${distanceLabel(s)}${near.length < 2 ? "" : n === 0 ? `<small>${t("closest")}</small>` : n === near.length - 1 ? `<small>${t("farthest")}</small>` : ""}</span>
    </button></li>`).join("");
  el("routeMore").hidden = shown.length === near.length;
  el("routeMore").textContent = t("Show all {n} stores", { n: near.length });
  el("nearbyBeyond").textContent = more ? t("{n} more within 10 miles.", { n: more }) : "";
  el("routeList").querySelectorAll(".route-stop").forEach((b) => {
    b.addEventListener("click", () => openStoreDetail(b.dataset.id, ask));
    b.addEventListener("mouseenter", () => highlightPin(b.dataset.n, true));
    b.addEventListener("mouseleave", () => highlightPin(b.dataset.n, false));
  });
  drawMap(from, shown, ask, miles);
}
for (const id of ["originSelect", "townSelect"]) el(id).addEventListener("change", (e) => setOrigin(e.target.value));
el("routeMore").addEventListener("click", () => renderNearby(...nearbyArgs, true));

// The map is Leaflet with OpenStreetMap tiles, loaded only when needed. If it
// can't load, the list still works.
let leaflet = null;
let map = null;
let mapLayer = null;
let pins = [];
function loadLeaflet() {
  return leaflet ||= new Promise((ok, fail) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
    const js = document.createElement("script");
    js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    js.onload = ok;
    js.onerror = () => { leaflet = null; fail(new Error("map failed to load")); };
    document.head.append(css, js);
  });
}
async function drawMap(from, list, ask, miles) {
  try { await loadLeaflet(); } catch { el("nearbyMap").hidden = true; return; }
  if (el("searchView").hidden) return;
  el("nearbyMap").hidden = false;
  if (!map) {
    map = L.map("nearbyMap", { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    mapLayer = L.layerGroup().addTo(map);
  }
  mapLayer.clearLayers();
  // Position the map before adding anything: Leaflet draws nothing until it has a view.
  map.invalidateSize();
  map.fitBounds(L.latLng(from.lat, from.lng).toBounds(miles * 2 * 1609.34));
  L.circle([from.lat, from.lng], {
    radius: miles * 1609.34, color: "#4a1d4f", weight: 2, dashArray: "2 8", lineCap: "round", fillColor: "#ffaa4c", fillOpacity: 0.08, interactive: false,
  }).addTo(mapLayer);
  L.marker([from.lat, from.lng], { icon: L.divIcon({ className: "pin-start", iconSize: [18, 18] }), title: from.you ? "You" : from.label, zIndexOffset: 500 }).addTo(mapLayer);
  pins = list.map(({ s }, n) => L.marker([s.lat, s.lng], {
    icon: L.divIcon({ className: "pin-store", html: String(n + 1), iconSize: [26, 26] }), title: `${n + 1}. ${s.name}`, zIndexOffset: 400 - n,
  }).on("click", () => openStoreDetail(s.id, ask)).addTo(mapLayer));
}
function highlightPin(n, on) {
  const pin = pins[n];
  if (!pin?.getElement()) return;
  pin.getElement().classList.toggle("hot", on);
  pin.setZIndexOffset(on ? 1000 : 400 - n);
}

el("backFromSearch").addEventListener("click", goBack);
el("jumpStores").addEventListener("click", () => el("nearby").scrollIntoView({ behavior: "smooth" }));

// ---------- STORE DETAIL ----------

function openStoreDetail(storeId, prefillProduct) {
  openPage(() => renderStoreDetail(storeId, prefillProduct));
}
function renderStoreDetail(storeId, prefillProduct) {
  const store = state.stores.find((s) => String(s.id) === String(storeId));
  if (!store) return;
  state.currentStore = store;

  el("detailIcon").textContent = CATEGORY_ICONS[store.category] || "🏷️";
  el("detailName").textContent = store.name;
  renderStoreMeta(store);
  el("detailAddress").textContent = store.address || store.city;
  el("detailDirections").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(`${store.name}, ${store.address || store.city + ", IL"}`);
  el("detailProductInput").value = prefillProduct || "";
  el("requestStatus").textContent = "";
  el("sendRequestBtn").disabled = false;
  el("sendRequestBtn").textContent = t("Ask this store");
  el("detailHours").innerHTML = hoursTableHtml(store);

  renderStoreCatalog(store);

  showView("detailView");
  window.scrollTo({ top: 0, behavior: "auto" });
}

function renderStoreMeta(store) {
  const from = measureFrom();
  const dist = distanceLabel(store);
  const place = from.you ? t("you") : from.label === store.city ? t("the town center") : from.label;
  el("detailMeta").textContent = dist ? `${store.city} · ${t("{d} from {p}", { d: dist, p: place })}` : store.city;
  el("detailTags").innerHTML = [t(store.category), ...storeTags(store)].map((x) => `<span class="tag">${escapeHtml(x)}</span>`).join("") + statusHtml(store);
}

// Shelves come from the products table, limited to what this kind of store
// usually carries. A grocery's own specialties get the first shelf.
function departmentsFor(store) {
  const list = state.products
    .filter((p) => p.category === store.category && p.department && fits(p.cuisines, store))
    .sort((a, b) => Boolean(b.image_url) - Boolean(a.image_url) || (a.cuisines?.length || 9) - (b.cuisines?.length || 9));
  const special = list.filter((p) => p.cuisines?.length && p.cuisines.length <= 2);
  const shelves = new Map();
  if (special.length) shelves.set(t("{c} favorites", { c: storeTags(store).join(", ") }), special);
  const order = Object.keys(DEPT_EMOJI);
  for (const p of list.filter((p) => !special.includes(p)).sort((a, b) => order.indexOf(a.department) - order.indexOf(b.department))) {
    shelves.set(p.department, [...(shelves.get(p.department) || []), p]);
  }
  return [...shelves].map(([name, items]) => ({ name, emoji: items === special ? "⭐" : DEPT_EMOJI[name], items: items.map((p) => p.name) }));
}

// Renders the illustrative department rail + item rows for a store's
// category and specialties. This is generic browsing content, not the
// store's actual stock.
function renderStoreCatalog(store) {
  const depts = departmentsFor(store);
  const fallbackEmoji = CATEGORY_ICONS[store.category] || "🏷️";

  el("deptRail").innerHTML = depts.map((d, i) => `
    <button class="dept-chip ${i === 0 ? "active" : ""}" data-target="dept-${i}">
      ${d.emoji || fallbackEmoji} ${escapeHtml(t(d.name))}
    </button>
  `).join("");

  el("deptRails").innerHTML = depts.map((d, i) => `
    <div class="dept-block" id="dept-${i}">
      <div class="dept-title">${d.emoji || fallbackEmoji} ${escapeHtml(t(d.name))}</div>
      <div class="item-row">
        ${d.items.map((name) => itemCardHtml(name, d.emoji || fallbackEmoji, store.category)).join("")}
      </div>
    </div>
  `).join("");

  el("deptRail").querySelectorAll(".dept-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      el("deptRail").querySelectorAll(".dept-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      el(chip.dataset.target).scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  el("deptRails").querySelectorAll(".item-card").forEach((card) => {
    card.addEventListener("click", () => openType(card.dataset.name));
    card.querySelector(".item-ask-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleList(card.dataset.name, card.dataset.category, card.dataset.name);
    });
  });
  syncListButtons();
}

function itemCardHtml(name, emoji, category) {
  return `
    <div class="item-card" data-name="${escapeHtml(name)}" data-category="${escapeHtml(category)}">
      ${imgWrapHtml(name, emoji, category)}
      <div class="item-name">${escapeHtml(typeName(name))}</div>
      <button class="item-ask-btn" type="button" tabindex="-1">+</button>
    </div>
  `;
}

el("backFromDetail").addEventListener("click", goBack);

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
        storeId: store.id,
        storeName: store.name,
        storePhone: store.phone || null,
        customerSession: sessionId(),
      }),
    });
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
  el("cartToggle").animate([{ transform: "scale(1)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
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
    b.textContent = t(on ? "✓ On my list" : "Add to my list");
  });
  document.querySelectorAll(".item-ask-btn").forEach((b) => {
    const name = b.parentElement.dataset.name;
    const on = onList(name);
    b.setAttribute("aria-pressed", on);
    b.setAttribute("aria-label", t(on ? "Remove {x} from my list" : "Add {x} to my list", { x: typeName(name) }));
    b.textContent = on ? "✓" : "+";
  });
}

function renderCartWidget() {
  remember("closebuy_list", state.cart);
  syncListButtons();
  el("cartWidget").hidden = state.cart.length === 0;
  el("cartBadge").textContent = state.cart.length;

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

el("cartToggle").addEventListener("click", () => {
  el("cartPanel").hidden = !el("cartPanel").hidden;
});
el("cartClose").addEventListener("click", () => { el("cartPanel").hidden = true; });

// Can this kind of store carry this list item?
const storeSells = (store, item) => sellsType(store, item.type) && fits(state.items.find((i) => i.name === item.name)?.cuisines, store);

// Stores within 10 miles that may carry something on the list: most items
// first, then closest. A guess from the type of store, never confirmed stock.
function matchStoresForList() {
  return state.stores
    .map((store) => ({ store, items: state.cart.filter((i) => storeSells(store, i)), miles: milesTo(store) }))
    .filter((x) => x.items.length && x.miles <= MAX_MILES)
    .sort((a, b) => b.items.length - a.items.length || a.miles - b.miles);
}

// Fewest stops that may cover the whole list: take the store with the most
// items still needed (closest wins a tie), then repeat for what's left.
function planStops(matches) {
  let left = [...state.cart];
  const stops = [];
  while (left.length) {
    const best = matches
      .map((m) => ({ ...m, items: m.items.filter((i) => left.includes(i)) }))
      .sort((a, b) => b.items.length - a.items.length || a.miles - b.miles)[0];
    if (!best?.items.length) break;
    stops.push(best);
    left = left.filter((i) => !best.items.includes(i));
  }
  return { stops, left };
}

const names = (items) => items.map((i) => escapeHtml(typeName(i.name))).join(", ");
function renderListResults() {
  const matches = matchStoresForList();
  const from = measureFrom();
  el("listFrom").textContent = t(state.cart.length === 1 ? "1 item, measured from {p}" : "{n} items, measured from {p}", { n: state.cart.length, p: from.you ? t("your location") : from.label });
  if (!matches.length) {
    el("listPlan").innerHTML = "";
    el("listResults").innerHTML = `<p class="empty-state">${t(state.cart.length ? "No stores within 10 miles usually carry these." : "Your list is empty.")}</p>`;
    return;
  }
  const { stops, left } = planStops(matches);
  el("listPlan").innerHTML = `
    <div class="plan">
      <h2>${t((stops.length === 1 ? "One stop" : "{n} stops") + " could cover " + (left.length ? "most of it" : "it"), { n: stops.length })}</h2>
      <ol class="route">
        ${stops.map(({ store, items, miles }, n) => `
        <li><button class="route-stop" data-id="${escapeHtml(store.id)}">
          <span class="route-num">${n + 1}</span>
          <span class="route-info"><b>${escapeHtml(store.name)}</b><span>${names(items)}</span>${statusHtml(store)}</span>
          <span class="route-miles">${miles.toFixed(1)} mi</span>
        </button></li>`).join("")}
      </ol>
      <p class="origin-note">${left.length ? t("No store found within 10 miles for: {x}.", { x: names(left) }) + " " : ""}${t("Matched by type of store. Ask before you go.")}</p>
    </div>
    <h2 class="grid-title">${t("All matching stores")}</h2>`;
  el("listResults").innerHTML = matches.slice(0, 15).map(({ store, items }) => {
    const missing = state.cart.filter((i) => !items.includes(i));
    return `
      <div class="list-match-card ${missing.length ? "" : "full-match"}">
        <div class="store-main">
          <div class="store-name">${escapeHtml(store.name)}</div>
          <div class="store-meta">${escapeHtml(t(store.category))} · ${escapeHtml(store.city)} · ${distanceLabel(store)}</div>
          <p class="list-has"><b>${t("{a} of {b}:", { a: items.length, b: state.cart.length })}</b> ${names(items)}</p>
          ${statusHtml(store)}
        </div>
        <button class="btn-primary list-ask-btn" data-id="${escapeHtml(store.id)}">${t("Ask this store")}</button>
      </div>
    `;
  }).join("");
  el("listPlan").querySelectorAll(".route-stop").forEach((b, n) => {
    b.addEventListener("click", () => openStoreDetail(b.dataset.id, stops[n].items.map((i) => typeName(i.name)).join(", ")));
  });

  el("listResults").querySelectorAll(".list-ask-btn").forEach((btn) => {
    btn.addEventListener("click", () => askStoreAboutList(btn.dataset.id));
  });
}

el("findStoresBtn").addEventListener("click", () => {
  el("cartPanel").hidden = true;
  openPage(() => { renderListResults(); showView("listView"); window.scrollTo({ top: 0 }); });
});
el("backFromList").addEventListener("click", goBack);

// Sends ONE combined request to a store for every list item that falls in
// that store's category — never items outside it (asking a grocery store
// about dog food isn't useful). Reuses the same /request endpoint as the
// single-item "Ask this store" flow, just with a joined product list.
async function askStoreAboutList(storeId) {
  const store = state.stores.find((s) => String(s.id) === String(storeId));
  if (!store) return;
  const items = state.cart.filter((i) => storeSells(store, i)).map((i) => i.name);
  if (!items.length) return;
  const combined = items.join(", ");

  const btn = document.querySelector(`.list-ask-btn[data-id="${CSS.escape(String(storeId))}"]`);
  if (btn) { btn.disabled = true; btn.textContent = t("Sending…"); }

  try {
    const requestId = "req-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const result = await api("/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId,
        productName: combined,
        storeId: store.id,
        storeName: store.name,
        storePhone: store.phone || null,
        customerSession: sessionId(),
      }),
    });
    if (btn) btn.textContent = t(result.texted ? "Sent ✓" : "Saved (not texted)");
  } catch (err) {
    if (btn) { btn.disabled = false; btn.textContent = t("Ask this store"); }
    toast(t("Couldn't send that: {e}", { e: err.message }));
  }
}

// ---------- VIEW SWITCHING ----------

function showView(id) {
  ["browseView", "searchView", "detailView", "listView"].forEach((v) => {
    el(v).hidden = v !== id;
  });
}
function showBrowseView() {
  pages.length = 0;
  typingSearch = false;
  showView("browseView");
  el("searchInput").value = "";
}

el("logoBtn").addEventListener("click", () => selectCategory("all"));

el("heroStores").addEventListener("click", () => el("storesHeading").scrollIntoView({ behavior: "smooth" }));
el("storeMore").addEventListener("click", () => { showAllStores = true; renderStoreGrid(currentCategoryStores()); });
el("gateShow").addEventListener("change", (e) => { el("gateInput").type = e.target.checked ? "text" : "password"; });
if (window.innerWidth < 700) el("searchInput").dataset.en = "Search products";

function applyLang() {
  translatePage();
  el("langBtn").textContent = lang === "es" ? "English" : "Español";
  syncTownSelects();
  renderCartWidget();
  if (!state.stores.length) return;
  renderPhotoCredits();
  renderCategoryRail();
  renderProductRails();
  renderStoreGrid(currentCategoryStores());
  pages[pages.length - 1]?.render();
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
