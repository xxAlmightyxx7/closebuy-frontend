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

// ---------- STORE DETAIL CATALOG (illustrative browsing only) ----------
// These are generic departments/items typical of each store category —
// NOT this specific store's real inventory. CloseBuy has no per-store
// stock data by design (Phase 1 is manual availability requests, not an
// inventory feed), so nothing here is presented as confirmed in-stock —
// see the disclaimer rendered above the catalog and the lack of prices.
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
  "Framing Supplies": "🧰", "Bakery": "🍞",
};
const DEPARTMENTS = {
  "Grocery": [
    { name: "Produce", items: ["Bananas", "Roma Tomatoes", "Onions", "Avocados", "Leafy Greens", "Jalapeños"] },
    { name: "Meat & Seafood", items: ["Chicken Thighs", "Ground Beef", "Tilapia", "Shrimp", "Chorizo"] },
    { name: "Dairy & Eggs", items: ["Whole Milk", "Eggs", "Queso Fresco", "Butter", "Crema"] },
    { name: "Pantry", items: ["Rice", "Beans", "Cooking Oil", "Masa Harina", "Spices"] },
    { name: "Frozen", items: ["Frozen Vegetables", "Ice Cream", "Frozen Tamales", "Frozen Pupusas"] },
    { name: "Beverages", items: ["Soda", "Juice", "Bottled Water", "Coffee", "Horchata"] },
  ],
  "Pharmacy": [
    { name: "Medicine", items: ["Cough Syrup", "Pain Relievers", "Allergy Meds", "Cold Medicine", "Antacids"] },
    { name: "Personal Care", items: ["Toothpaste", "Deodorant", "Shampoo", "Bar Soap", "Razors"] },
    { name: "Vitamins", items: ["Multivitamins", "Vitamin C", "Fish Oil", "Probiotics"] },
    { name: "Baby Care", items: ["Diapers", "Baby Wipes", "Baby Formula", "Baby Lotion"] },
  ],
  "Convenience": [
    { name: "Snacks", items: ["Chips", "Candy", "Nuts", "Cookies"] },
    { name: "Drinks", items: ["Soda", "Energy Drinks", "Bottled Water", "Sports Drinks"] },
    { name: "Tobacco & Vape", items: ["Cigarettes", "Vape Pens", "Lighters", "Rolling Papers"] },
    { name: "Everyday Essentials", items: ["Phone Chargers", "Batteries", "Lottery Tickets", "Ice"] },
  ],
  "Mini Mart": [
    { name: "Snacks", items: ["Chips", "Candy", "Nuts", "Cookies"] },
    { name: "Groceries", items: ["Rice", "Cooking Oil", "Canned Goods", "Bread"] },
    { name: "Drinks", items: ["Soda", "Bottled Water", "Juice", "Beer"] },
    { name: "Everyday Essentials", items: ["Phone Chargers", "Batteries", "Lottery Tickets"] },
  ],
  "Beauty": [
    { name: "Hair Care", items: ["Shampoo", "Conditioner", "Hair Oil", "Edge Control"] },
    { name: "Skin Care", items: ["Face Cream", "Facial Serum", "Face Masks", "Sunscreen"] },
    { name: "Nails", items: ["Nail Polish", "Acrylic Kits", "Nail Files"] },
    { name: "Tools", items: ["Blow Dryers", "Flat Irons", "Hair Brushes"] },
  ],
  "Beauty Supply": [
    { name: "Hair Extensions", items: ["Wigs", "Weaves", "Braiding Hair", "Bundles"] },
    { name: "Hair Products", items: ["Relaxers", "Edge Control", "Hair Oils", "Styling Gel"] },
    { name: "Tools", items: ["Clippers", "Combs", "Blow Dryers"] },
    { name: "Cosmetics", items: ["Foundation", "Lip Gloss", "Eyelashes"] },
  ],
  "Car Wash": [
    { name: "Wash Packages", items: ["Exterior Wash", "Full Detail", "Wax & Shine", "Undercarriage Wash"] },
    { name: "Interior", items: ["Vacuum", "Interior Detail", "Leather Conditioning"] },
    { name: "Add-ons", items: ["Air Freshener", "Tire Shine", "Headlight Restoration"] },
  ],
  "Fishing/Specialty": [
    { name: "Tackle", items: ["Fishing Rods", "Reels", "Lures", "Hooks", "Fishing Line"] },
    { name: "Bait", items: ["Live Bait", "Bait Cooler"] },
    { name: "Gear", items: ["Tackle Boxes", "Nets", "Waders", "Coolers"] },
  ],
  "Specialty/Liquor": [
    { name: "Beer", items: ["Domestic Beer", "Craft Beer", "Imported Beer"] },
    { name: "Wine", items: ["Red Wine", "White Wine", "Champagne"] },
    { name: "Spirits", items: ["Whiskey", "Vodka", "Tequila", "Rum"] },
    { name: "Mixers & Ice", items: ["Soda Mixers", "Ice", "Garnishes"] },
  ],
  "Pet": [
    { name: "Food", items: ["Dog Food", "Cat Food", "Treats", "Pet Chews"] },
    { name: "Supplies", items: ["Leashes", "Collars", "Toys", "Litter"] },
    { name: "Health & Grooming", items: ["Flea & Tick", "Pet Vitamins", "Shampoo", "Brushes"] },
  ],
  "Gift Shop": [
    { name: "Cards & Stationery", items: ["Greeting Cards", "Wrapping Paper", "Gift Bags", "Notebooks"] },
    { name: "Home & Decor", items: ["Candles", "Picture Frames", "Throw Pillows", "Wall Art"] },
    { name: "Seasonal & Gifts", items: ["Holiday Ornaments", "Gift Baskets", "Seasonal Decor"] },
    { name: "Local & Handmade", items: ["Handmade Jewelry", "Local Artist Goods", "Specialty Soaps"] },
  ],
  "Candle Shop": [
    { name: "Candles", items: ["Soy Candles", "Scented Jar Candles", "Wax Melts", "Votives"] },
    { name: "Home Fragrance", items: ["Reed Diffusers", "Room Sprays", "Essential Oils"] },
    { name: "Bath & Body", items: ["Bath Bombs", "Body Lotion", "Hand Soap"] },
  ],
  "Boutique/Fashion": [
    { name: "Apparel", items: ["Dresses", "Tops", "Denim", "Outerwear"] },
    { name: "Accessories", items: ["Handbags", "Jewelry", "Scarves", "Belts"] },
    { name: "Footwear", items: ["Sandals", "Boots", "Sneakers"] },
  ],
  "Thrift/Resale": [
    { name: "Secondhand Clothing", items: ["Clothing", "Shoes", "Accessories"] },
    { name: "Housewares", items: ["Kitchenware", "Small Appliances", "Decor"] },
    { name: "Furniture", items: ["Chairs", "Tables", "Lamps"] },
    { name: "Jewelry & Accessories", items: ["Costume Jewelry", "Handbags", "Belts"] },
  ],
  "Framing/Art": [
    { name: "Custom Framing", items: ["Picture Frames", "Shadow Boxes", "Mat Boards"] },
    { name: "Art & Prints", items: ["Local Art Prints", "Canvas Art", "Posters"] },
    { name: "Framing Supplies", items: ["Frame Hardware", "Glass & Acrylic", "Mounting Supplies"] },
  ],
};
const DEFAULT_DEPARTMENTS = [
  { name: "Everyday Essentials", items: ["Snacks", "Drinks", "Household Basics", "Personal Care"] },
];

const state = {
  stores: [],
  products: [],
  items: [], // brand-name products, grouped by product type (see PRODUCT PAGES)
  origin: "", // town to measure from, or "" to use the visitor's location
  activeCategory: "all",
  currentStore: null,
  userLoc: null, // { lat, lng } once/if the browser grants geolocation
  cart: [], // { name, category } — "My List", not a checkout cart (see README)
};

const el = (id) => document.getElementById(id);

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
  const fit = /openfoodfacts\.org/.test(url) ? "object-fit:contain;background:#fff;" : "";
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
    <summary style="cursor:pointer;text-align:center;">Photo credits</summary>
    <p>Photos show the type of product, not a store's actual stock. Some are cropped. Brand names belong to their owners, who are not affiliated with CloseBuy.</p>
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

function distanceLabel(store) {
  if (!state.userLoc || store.lat == null || store.lng == null) return null;
  const mi = milesBetween(state.userLoc.lat, state.userLoc.lng, store.lat, store.lng);
  return mi < 0.1 ? "< 0.1 mi" : `${mi.toFixed(1)} mi`;
}

function sortByDistance(stores) {
  if (!state.userLoc) return stores;
  return [...stores].sort((a, b) => {
    const da = a.lat != null ? milesBetween(state.userLoc.lat, state.userLoc.lng, a.lat, a.lng) : Infinity;
    const db = b.lat != null ? milesBetween(state.userLoc.lat, state.userLoc.lng, b.lat, b.lng) : Infinity;
    return da - db;
  });
}

function currentCategoryStores() {
  return state.activeCategory === "all"
    ? state.stores
    : state.stores.filter((s) => s.category === state.activeCategory);
}

function requestUserLocation(manual, stay) {
  if (!("geolocation" in navigator)) {
    if (manual) el("locPillText").textContent = "Location not supported";
    return;
  }
  if (manual) el("locPillText").textContent = "Locating…";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.userLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      el("locPillText").textContent = "Near your location";
      renderStoreGrid(currentCategoryStores());
      if (nearbyArgs && !el("searchView").hidden) renderNearby(...nearbyArgs);
      if (manual && !stay) {
        showBrowseView();
        el("storeGrid").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    () => {
      // Denied or unavailable — corridor-level framing stays, no fake numbers.
      if (manual) el("locPillText").textContent = "Enable location in your browser";
    },
    { timeout: 8000, maximumAge: manual ? 0 : 300000 }
  );
}

// The site is private while we test. The backend refuses every request
// without the access code, so this screen isn't the only thing guarding it.
function accessCode() {
  try { return localStorage.getItem("closebuy_code") || ""; } catch { return state.code || ""; }
}
function showGate(message) {
  document.body.classList.add("locked");
  el("gate").hidden = false;
  el("gateMessage").textContent = message || "";
  el("gateInput").focus();
}
el("gateForm").addEventListener("submit", (e) => {
  e.preventDefault();
  state.code = el("gateInput").value.trim();
  if (!state.code) return;
  try { localStorage.setItem("closebuy_code", state.code); } catch {}
  el("gateMessage").textContent = "Checking… this can take up to a minute.";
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
    el("storeCount").textContent = "Loading stores…";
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
  const cats = ["all", ...new Set(state.stores.map((s) => s.category).filter(Boolean))];
  el("catRail").innerHTML = cats.map((c) => `
    <button class="cat-chip ${c === state.activeCategory ? "active" : ""}" data-cat="${escapeHtml(c)}">
      ${c === "all" ? "🔎 All" : `${CATEGORY_ICONS[c] || "🏷️"} ${escapeHtml(c)}`}
    </button>
  `).join("");

  el("catRail").querySelectorAll(".cat-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeCategory = btn.dataset.cat;
      renderCategoryRail();
      renderProductRails();
      renderStoreGrid(currentCategoryStores());
      el("storesHeading").textContent = state.activeCategory === "all" ? "All stores" : `${state.activeCategory} stores`;
      showBrowseView();
      el("mainView").scrollIntoView({ behavior: "smooth" });
    });
  });
}

// ---------- RENDER: PRODUCT RAILS ----------

// Selecting a category clears every other category's rail — only the
// products for that one category show, so the page reads as a filtered
// view rather than the full catalog with one section highlighted.
function renderProductRails() {
  const byCategory = {};
  for (const p of state.products) {
    if (state.activeCategory !== "all" && p.category !== state.activeCategory) continue;
    (byCategory[p.category] ||= []).push(p);
  }
  // The home page shows a taste of each category, photos first. Picking a
  // category shows everything in it.
  const filtered = state.activeCategory !== "all";
  const pick = (list) => {
    const sorted = [...list].sort((a, b) => Boolean(b.image_url) - Boolean(a.image_url));
    return filtered ? sorted : sorted.slice(0, 18);
  };
  const order = Object.keys(CATEGORY_ICONS).filter((c) => byCategory[c]);
  el("productRails").innerHTML = order.map((cat) => `
    <div class="rail-block">
      <div class="rail-title">${CATEGORY_ICONS[cat] || "🏷️"} ${escapeHtml(cat)}</div>
      <div class="product-row"${filtered ? ' style="flex-wrap:wrap"' : ""}>
        ${pick(byCategory[cat]).map(productCardHtml).join("")}
      </div>
    </div>
  `).join("");

  wireProductCards(el("productRails"));
}

function productCardHtml(p) {
  return `
    <div class="product-card" data-name="${escapeHtml(p.name)}" data-category="${escapeHtml(p.category)}">
      ${imgWrapHtml(p.name, CATEGORY_ICONS[p.category] || "🏷️", p.category)}
      <div class="product-name">${escapeHtml(p.name)}</div>
      <div class="product-cat">${escapeHtml(p.category)}</div>
      <button class="item-ask-btn" type="button" tabindex="-1" aria-label="Add ${escapeHtml(p.name)} to my list">+</button>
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
      addToCart(card.dataset.name, card.dataset.category, card.dataset.name);
    });
  });
}

// ---------- RENDER: STORE GRID ----------

function renderStoreGrid(stores) {
  const sorted = sortByDistance(stores);
  el("storeCount").textContent = `${stores.length} independent store${stores.length === 1 ? "" : "s"}${state.userLoc ? ", nearest first" : " on the corridor"}`;
  if (!sorted.length) {
    el("storeGrid").innerHTML = `<p class="empty-state">No stores in this category yet.</p>`;
    return;
  }
  el("storeGrid").innerHTML = sorted.map(storeCardHtml).join("");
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
        <div class="store-meta">${escapeHtml(s.category)} · ${escapeHtml(s.city)}</div>
        <div class="tag-row">
          <span class="tag">${escapeHtml(s.language || "—")}</span>
          ${dist ? `<span class="tag">${dist}</span>` : ""}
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
const pages = [];
function openPage(render, { replace = false } = {}) {
  if (replace && pages.length) pages[pages.length - 1] = render;
  else { pages.push(render); history.pushState({}, ""); }
  render();
}
function goBack() { pages.length ? history.back() : showBrowseView(); }
window.addEventListener("popstate", () => {
  pages.pop();
  pages.length ? pages[pages.length - 1]() : showBrowseView();
});

// ---------- PRODUCT PAGES ----------
// "Body Lotion" is a product type (products table). Its page lists the brands
// people usually look for (catalog_items table), then the nearest stores of
// the kinds that sell it. Nothing here is confirmed stock.

const RADIUS_MILES = 10;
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
const categoriesOf = (types) => new Set(state.products.filter((p) => types.includes(p.name)).map((p) => p.category));

function runSearch(query, replace) {
  const words = plain(query).split(" ").filter((w) => w && !["and", "the", "for", "of"].includes(w)).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
  if (!words.length) return;
  const exact = typeNames().find((t) => plain(t).replace(/s$/, "") === plain(query).replace(/s$/, ""));
  if (exact) return openType(exact, replace);
  const hit = (text) => { const t = " " + plain(text); return words.every((w) => t.includes(" " + w)); };
  const items = state.items.filter((i) => hit(`${i.brand} ${i.name} ${i.type}`));
  const types = typeNames().filter((t) => hit(t));
  openPage(() => renderProductPage({
    title: `Results for "${query}"`,
    items,
    types: types.filter((t) => !items.some((i) => i.type === t)),
    storeTypes: [...new Set([...types, ...items.map((i) => i.type)])],
    ask: query,
    query,
  }), { replace });
}

function openType(type, replace) {
  openPage(() => renderProductPage({ title: type, items: itemsOf(type), types: itemsOf(type).length ? [] : [type], storeTypes: [type], ask: type }), { replace });
}
function openItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  openPage(() => renderProductPage({
    title: item.name, hero: item, gridTitle: `More ${item.type.toLowerCase()}`,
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
        <span class="brand-desc">${escapeHtml(i.description || "")}</span>
      </button>
      <button class="brand-add" data-add="${escapeHtml(i.id)}">Add to my list</button>
    </article>`;
}

function renderProductPage({ title, hero, items, types, storeTypes, gridTitle, ask, query }) {
  showView("searchView");
  if (!query) { el("searchInput").value = ""; typingSearch = false; }
  el("pageTitle").textContent = title;
  el("pageHead").hidden = Boolean(hero);
  el("nearby").scrollTop = 0;
  const count = items.length;
  el("pageCount").textContent = hero ? "" : count ? `${count} product${count === 1 ? "" : "s"}` : "";

  el("itemHero").innerHTML = hero ? `
    <div class="hero-photo">${safeImg(hero.image_url, hero.name, true)}</div>
    <div>
      <p class="brand-label">${escapeHtml(hero.brand || "")}</p>
      <h2>${escapeHtml(hero.name)}</h2>
      ${hero.size ? `<p class="brand-size">${escapeHtml(hero.size)}</p>` : ""}
      <p>${escapeHtml(hero.description || "")}</p>
      <button class="btn-primary" data-add="${escapeHtml(hero.id)}">Add to my list</button>
      <p class="photo-credit">Photo: <a href="${/^https:\/\//.test(hero.image_source || "") ? escapeHtml(hero.image_source) : "#"}" target="_blank" rel="noopener">${escapeHtml(hero.image_credit || "")}</a>. Packaging may differ.</p>
    </div>` : "";
  el("gridTitle").textContent = hero && count ? gridTitle : "";
  el("brandGrid").innerHTML = items.map(brandCardHtml).join("");
  const cards = types.map((t) => state.products.find((p) => p.name === t)).filter(Boolean);
  el("typeRow").innerHTML = cards.map(productCardHtml).join("");
  el("searchEmpty").textContent = !hero && !count && !cards.length ? "Nothing matches that yet. Try a simpler word, like lotion or coffee." : "";

  el("searchView").querySelectorAll("[data-item]").forEach((b) => b.addEventListener("click", () => openItem(b.dataset.item)));
  el("searchView").querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
    const i = state.items.find((x) => x.id === b.dataset.add);
    if (i) addToCart(i.name, i.type, i.type);
  }));
  // A type with no brands yet has nothing further to open, so only search
  // results link through.
  if (query) wireProductCards(el("typeRow"));
  else el("typeRow").querySelectorAll(".item-ask-btn").forEach((b) => b.addEventListener("click", () => {
    const d = b.closest(".product-card").dataset; addToCart(d.name, d.category, d.name);
  }));
  renderNearby(storeTypes, ask);
  if (!query) window.scrollTo({ top: 0 });
}

// ---------- STORES WITHIN 10 MILES ----------

function measureFrom() {
  if (state.origin) return { lat: TOWNS[state.origin][0], lng: TOWNS[state.origin][1], label: state.origin };
  if (state.userLoc) {
    const near = state.stores.some((s) => s.lat != null && milesBetween(state.userLoc.lat, state.userLoc.lng, s.lat, s.lng) <= RADIUS_MILES);
    if (near) return { ...state.userLoc, label: "you", you: true };
  }
  const [lat, lng] = TOWNS["Rolling Meadows"];
  return { lat, lng, label: "Rolling Meadows", fallback: state.userLoc ? "far" : "none" };
}

let nearbyArgs = null;
function renderNearby(types, ask, showAll) {
  nearbyArgs = [types, ask];
  const from = measureFrom();
  const cats = categoriesOf(types);
  const all = state.stores
    .filter((s) => cats.has(s.category) && s.lat != null && s.lng != null)
    .map((s) => ({ s, mi: milesBetween(from.lat, from.lng, s.lat, s.lng) }))
    .sort((a, b) => a.mi - b.mi);
  const near = all.filter((x) => x.mi <= RADIUS_MILES);
  const beyond = all.length - near.length;
  const shown = showAll ? near : near.slice(0, 8);
  el("nearby").hidden = !types.length;
  el("jumpStores").hidden = !near.length;
  if (near.length) el("jumpStores").textContent = `Closest store: ${near[0].s.name}, ${near[0].mi.toFixed(1)} mi`;

  const select = el("originSelect");
  select.innerHTML = `<option value="">My location</option>` + Object.keys(TOWNS).map((t) => `<option>${t}</option>`).join("");
  select.value = state.origin || (from.you ? "" : from.label);
  el("originNote").textContent = from.fallback === "far" ? "You're more than 10 miles from every store, so this is measured from Rolling Meadows."
    : from.fallback === "none" ? "Your location is off, so this is measured from Rolling Meadows." : "";
  el("nearbyCount").textContent = near.length
    ? `${near.length} store${near.length === 1 ? "" : "s"} likely to carry this, closest first`
    : "No stores that usually carry this within 10 miles.";

  const label = (mi) => (mi < 0.1 ? "under 0.1 mi" : `${mi.toFixed(1)} mi`);
  el("routeList").innerHTML = !near.length ? "" : `
    <li class="route-start"><span class="route-dot"></span>${from.you ? "You are here" : escapeHtml(from.label)}</li>` +
    shown.map(({ s, mi }, n) => `
    <li><button class="route-stop" data-id="${escapeHtml(s.id)}" data-n="${n}">
      <span class="route-num">${n + 1}</span>
      <span class="route-info"><b>${escapeHtml(s.name)}</b>
        <span>${escapeHtml(s.city)} · ${escapeHtml(s.category)}</span>
        ${s.category === "Beauty" ? "<span>Salon: may only sell a few products</span>" : ""}</span>
      <span class="route-miles">${label(mi)}${n === 0 ? "<small>closest</small>" : n === near.length - 1 ? "<small>farthest</small>" : ""}</span>
    </button></li>`).join("");
  el("routeMore").hidden = shown.length === near.length;
  el("routeMore").textContent = `Show all ${near.length} stores`;
  el("nearbyBeyond").textContent = beyond ? `${beyond} more ${beyond === 1 ? "is" : "are"} farther than 10 miles.` : "";
  el("routeList").querySelectorAll(".route-stop").forEach((b) => {
    b.addEventListener("click", () => openStoreDetail(b.dataset.id, ask));
    b.addEventListener("mouseenter", () => highlightPin(b.dataset.n, true));
    b.addEventListener("mouseleave", () => highlightPin(b.dataset.n, false));
  });
  drawMap(from, shown, ask);
}
el("originSelect").addEventListener("change", (e) => {
  state.origin = e.target.value;
  if (!state.origin && !state.userLoc) requestUserLocation(true, true);
  if (nearbyArgs) renderNearby(...nearbyArgs);
});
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
async function drawMap(from, list, ask) {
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
  map.fitBounds(L.latLng(from.lat, from.lng).toBounds(RADIUS_MILES * 2 * 1609.34));
  L.circle([from.lat, from.lng], {
    radius: RADIUS_MILES * 1609.34, color: "#4a1d4f", weight: 2, dashArray: "2 8", lineCap: "round", fillColor: "#ffaa4c", fillOpacity: 0.08, interactive: false,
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

  const dist = distanceLabel(store);
  el("detailIcon").textContent = CATEGORY_ICONS[store.category] || "🏷️";
  el("detailName").textContent = store.name;
  el("detailMeta").textContent = `${store.city}${dist ? " · " + dist : ""}`;
  el("detailTags").innerHTML = `
    <span class="tag">${escapeHtml(store.category || "—")}</span>
    <span class="tag">${escapeHtml(store.language || "—")}</span>
    ${dist ? `<span class="tag">${dist}</span>` : ""}
  `;
  el("detailAddress").textContent = store.address || "Address on file soon";
  el("detailCategory").textContent = store.category || "—";
  el("detailLanguage").textContent = store.language || "—";
  el("detailProductInput").value = prefillProduct || "";
  el("requestStatus").textContent = "";
  el("sendRequestBtn").disabled = false;
  el("sendRequestBtn").textContent = "Ask this store";

  renderStoreCatalog(store);

  showView("detailView");
  window.scrollTo({ top: 0, behavior: "auto" });
}

// Shelves come from the products table (its "department" column). Any shelf
// that exists only in the DEPARTMENTS list above is kept as well.
function departmentsFor(category) {
  const builtIn = DEPARTMENTS[category] || [];
  const shelves = new Map(builtIn.map((d) => [d.name, null]));
  for (const p of state.products) {
    if (p.category !== category || !p.department) continue;
    shelves.set(p.department, [...(shelves.get(p.department) || []), p]);
  }
  const depts = [...shelves].map(([name, list]) => ({
    name,
    items: list
      ? list.sort((a, b) => Boolean(b.image_url) - Boolean(a.image_url)).map((p) => p.name)
      : builtIn.find((d) => d.name === name).items,
  }));
  return depts.length ? depts : DEFAULT_DEPARTMENTS;
}

// Renders the illustrative department rail + item rows for a store's
// category. See the DEPARTMENTS comment above — this is generic browsing
// content, not the store's actual stock.
function renderStoreCatalog(store) {
  const depts = departmentsFor(store.category);
  const fallbackEmoji = CATEGORY_ICONS[store.category] || "🏷️";

  el("deptRail").innerHTML = depts.map((d, i) => `
    <button class="dept-chip ${i === 0 ? "active" : ""}" data-target="dept-${i}">
      ${DEPT_EMOJI[d.name] || fallbackEmoji} ${escapeHtml(d.name)}
    </button>
  `).join("");

  el("deptRails").innerHTML = depts.map((d, i) => `
    <div class="dept-block" id="dept-${i}">
      <div class="dept-title">${DEPT_EMOJI[d.name] || fallbackEmoji} ${escapeHtml(d.name)}</div>
      <div class="item-row">
        ${d.items.map((name) => itemCardHtml(name, DEPT_EMOJI[d.name] || fallbackEmoji, store.category)).join("")}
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
      addToCart(card.dataset.name, card.dataset.category, card.dataset.name);
    });
  });
}

function itemCardHtml(name, emoji, category) {
  return `
    <div class="item-card" data-name="${escapeHtml(name)}" data-category="${escapeHtml(category)}">
      ${imgWrapHtml(name, emoji, category)}
      <div class="item-name">${escapeHtml(name)}</div>
      <button class="item-ask-btn" type="button" tabindex="-1" aria-label="Add ${escapeHtml(name)} to my list">+</button>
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
    el("requestStatus").textContent = "Tell us what you're looking for first.";
    return;
  }
  el("sendRequestBtn").disabled = true;
  el("sendRequestBtn").textContent = "Sending…";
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
      ? `Sent! We texted ${store.name} to check.`
      : "Saved as a test. No store was contacted.";
    el("sendRequestBtn").textContent = result.texted ? "Request sent" : "Request saved";
  } catch (err) {
    el("requestStatus").textContent = `Couldn't send that: ${err.message}`;
    el("sendRequestBtn").disabled = false;
    el("sendRequestBtn").textContent = "Ask this store";
  }
});

// ---------- MY LIST (CART) ----------
// A running list of items the shopper is looking for, so they can check
// several things against nearby stores at once. This is NOT a shopping
// cart — there's no checkout, no payment, no confirmed stock. "Matching"
// below is a category-level guess (does this store's category carry this
// kind of item), the same honesty level as the rest of the illustrative
// catalog. See the disclaimer rendered in #listView.

function addToCart(name, category, type) {
  if (state.cart.some((i) => i.name === name)) {
    flashCartToggle("Already on your list");
    return;
  }
  state.cart.push({ name, category, type: type || name });
  renderCartWidget();
  flashCartToggle(`Added ${name}`);
}

function removeFromCart(name) {
  state.cart = state.cart.filter((i) => i.name !== name);
  renderCartWidget();
}

function flashCartToggle(msg) {
  const toggle = el("cartToggle");
  toggle.setAttribute("title", msg);
  toggle.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }],
    { duration: 260, easing: "ease-out" }
  );
}

function renderCartWidget() {
  el("cartWidget").hidden = state.cart.length === 0;
  el("cartBadge").textContent = state.cart.length;

  el("cartItems").innerHTML = state.cart.length
    ? state.cart.map((i) => `
        <div class="cart-item-row" data-name="${escapeHtml(i.name)}">
          <div>
            <div class="cart-item-name">${escapeHtml(i.name)}</div>
            <div class="cart-item-cat">${escapeHtml(i.category)}</div>
          </div>
          <button class="cart-item-remove" type="button" aria-label="Remove ${escapeHtml(i.name)} from my list">&times;</button>
        </div>
      `).join("")
    : `<p class="cart-empty">Your list is empty — tap the + on any item to add it.</p>`;

  el("cartItems").querySelectorAll(".cart-item-row").forEach((row) => {
    row.querySelector(".cart-item-remove").addEventListener("click", () => removeFromCart(row.dataset.name));
  });
}

el("cartToggle").addEventListener("click", () => {
  el("cartPanel").hidden = !el("cartPanel").hidden;
});
el("cartClose").addEventListener("click", () => { el("cartPanel").hidden = true; });

// Ranks stores by how many items on the list fall into a category that
// store carries. A store's category is singular, so its best possible
// score is "every list item in that one category" — never a true
// all-items match unless the whole list happens to share one category.
// That's shown plainly (e.g. "2 of 3 items") rather than implied as a
// confirmed full match.
// Can this kind of store carry this list item?
const storeSells = (store, item) => categoriesOf([item.type]).has(store.category) || item.category === store.category;

function matchStoresForList() {
  const totalItems = state.cart.length;
  const scored = state.stores
    .map((store) => ({
      store,
      matched: state.cart.filter((i) => storeSells(store, i)).length,
      miles: state.userLoc && store.lat != null
        ? milesBetween(state.userLoc.lat, state.userLoc.lng, store.lat, store.lng)
        : Infinity,
    }))
    .filter((x) => x.matched > 0)
    .sort((a, b) => b.matched - a.matched || a.miles - b.miles);

  return { scored, totalItems };
}

function renderListResults() {
  const { scored, totalItems } = matchStoresForList();
  if (!scored.length) {
    el("listResults").innerHTML = `<p class="empty-state">No active stores match any category on your list yet.</p>`;
    return;
  }
  el("listResults").innerHTML = scored.slice(0, 15).map(({ store, matched }) => {
    const dist = distanceLabel(store);
    const full = matched === totalItems;
    return `
      <div class="list-match-card ${full ? "full-match" : ""}">
        <div class="store-main">
          <div class="store-name">${escapeHtml(store.name)}</div>
          <div class="store-meta">${escapeHtml(store.category)} · ${escapeHtml(store.city)}${dist ? " · " + dist : ""}</div>
          <div class="tag-row">
            <span class="tag ${full ? "match-tag" : ""}">${matched} of ${totalItems} items on your list</span>
          </div>
        </div>
        <button class="btn-primary list-ask-btn" data-id="${escapeHtml(store.id)}">Ask this store</button>
      </div>
    `;
  }).join("");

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
  if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }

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
    if (btn) btn.textContent = result.texted ? "Sent ✓" : "Saved (not texted)";
  } catch (err) {
    if (btn) { btn.disabled = false; btn.textContent = "Ask this store"; }
    alert(`Couldn't send that: ${err.message}`);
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

el("logoBtn").addEventListener("click", () => {
  showBrowseView();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Clicking the location pill (re-)asks for real location and jumps straight
// to every CloseBuy store sorted nearest-first, across all categories.
el("locPillBtn").addEventListener("click", () => {
  state.activeCategory = "all";
  renderCategoryRail();
  renderProductRails();
  el("storesHeading").textContent = "All stores";
  requestUserLocation(true);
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
    addChatMessage("assistant", "Hi! Tell me what you're looking for and I'll point you to a nearby store.");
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

renderCartWidget();

if (accessCode()) el("gateMessage").textContent = "Opening… this can take up to a minute.";
loadAll();
