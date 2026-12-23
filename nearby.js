// Which stores have it, which might, how to ask them, and the route for a list.
// Loaded before app.js, so everything here runs only once the page is ready.

const MAYBE_SHOWN = 3; // unconfirmed stores to show before "show more"

// ---------- CONFIRMED STOCK ----------
// state.stock is newest first and already limited to the last 14 days.
function stockOf(store, { name, type }) {
  const wantedType = type || name;
  return state.stock.find((r) => r.store_id === store.id && r.type === wantedType && (!r.item || r.item === name || name === wantedType)) || null;
}
function stockLabel(row) {
  const d = new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", { month: "short", day: "numeric", timeZone: "America/Chicago" }).format(new Date(row.checked_at));
  return t(row.source === "shopper" ? "A shopper found it {d}" : "Confirmed {d}", { d });
}
// A store's own answer beats our guess from its category, both ways.
function mayHave(store, item) {
  const row = stockOf(store, item);
  if (row) return row.in_stock;
  return sellsType(store, item.type || item.name) && fits(state.items.find((i) => i.name === item.name)?.cuisines, store);
}

// ---------- ASKING STORES ----------
// jobs: [{ store, items }]. While we test, the backend only saves these.
async function askStores(jobs, button, status) {
  button.disabled = true;
  button.textContent = t("Sending…");
  let texted = 0;
  try {
    for (const { store, items } of jobs) {
      const result = await api("/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: "req-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
          productName: items.map((i) => i.name).join(", "),
          types: items.map((i) => i.type).filter(Boolean),
          storeId: store.id, customerSession: sessionId(),
        }),
      });
      if (result.texted) texted++;
      for (const i of items) track("ask", { type: i.type, item: i.name, storeId: store.id });
    }
    button.hidden = true;
    status.textContent = texted ? t("Asked {n} of {m} stores. We'll show their answers here.", { n: texted, m: jobs.length }) : t("Saved as a test. No store was contacted.");
  } catch (err) {
    button.disabled = false;
    button.textContent = t("Try again");
    status.textContent = t("Couldn't send that: {e}", { e: err.message });
  }
}

// ---------- STORES FOR ONE PRODUCT ----------

let nearbyArgs = null;
function renderNearby(types, ask, only, showAll) {
  nearbyArgs = [types, ask, only];
  const from = measureFrom();
  const wanted = ask[0];
  const rowFor = (s) => (wanted.type ? stockOf(s, wanted) : null);
  const all = state.stores
    .filter((s) => s.lat != null && s.lng != null)
    .map((s) => ({ s, mi: milesTo(s), row: rowFor(s) }))
    .filter(({ s, row }) => (row ? row.in_stock : fits(only, s) && types.some((type) => sellsType(s, type))))
    .sort((a, b) => a.mi - b.mi);
  // If the chosen distance finds nothing, step out to the next one and say so.
  const within = (r) => all.filter((x) => x.mi <= r);
  const miles = RADIUS_CHOICES.find((r) => r >= state.radius && within(r).length) || MAX_MILES;
  const near = within(miles);
  const more = within(MAX_MILES).length - near.length;
  const yes = near.filter((x) => x.row);
  // Salons sell a few products at most, so they come after real shops.
  const salon = (x) => Number(x.s.category === "Beauty");
  const maybe = near.filter((x) => !x.row).sort((a, b) => salon(a) - salon(b) || a.mi - b.mi);
  const maybeShown = showAll ? maybe : maybe.slice(0, MAYBE_SHOWN);
  const shown = [...yes, ...maybeShown];

  el("nearby").hidden = !types.length;
  el("jumpStores").hidden = !shown.length;
  if (shown.length) el("jumpStores").textContent = t(yes.length ? "Confirmed at {s}, {m}" : "Closest store: {s}, {m}", { s: shown[0].s.name, m: distanceLabel(shown[0].s) });
  el("nearbyTitle").textContent = t(yes.length ? "They have it" : "They might have it");
  el("nearbyCount").textContent = !near.length ? t("No stores that usually carry this within 10 miles.")
    : (yes.length ? "" : t("No store has confirmed this yet. These are the closest that usually carry it."))
      + (miles > state.radius ? " " + t("None were within {n} miles.", { n: state.radius }) : "");
  el("radiusPick").innerHTML = RADIUS_CHOICES.map((r) => `<button data-r="${r}" aria-pressed="${r === miles}">${r} mi</button>`).join("");
  el("radiusPick").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    state.radius = Number(b.dataset.r);
    remember("closebuy_radius", state.radius);
    renderNearby(types, ask, only);
  }));
  syncTownSelects();
  el("originNote").textContent = from.fallback === "far" ? t("You're more than 10 miles from every store, so this is measured from Rolling Meadows.")
    : from.fallback === "none" ? t("Your location is off, so this is measured from Rolling Meadows.") : "";

  const stop = ({ s, row }, n) => `
    <li><button class="route-stop" data-id="${escapeHtml(s.id)}" data-n="${n}">
      <span class="route-num${row ? " sure" : ""}">${n + 1}</span>
      <span class="route-info"><b>${escapeHtml(s.name)}</b>
        ${row ? `<span class="open-open">✓ ${escapeHtml(stockLabel(row))}${row.price ? ` · $${Number(row.price).toFixed(2)}` : ""}</span>` : ""}
        <span>${escapeHtml(s.city)} · ${escapeHtml(s.cuisines?.length ? storeTags(s).join(", ") : t(s.category))}</span>
        ${!row && s.category === "Beauty" ? `<span>${t("Salon: may only sell a few products")}</span>` : ""}${statusHtml(s)}</span>
      <span class="route-miles">${distanceLabel(s)}</span>
    </button></li>`;
  el("routeList").innerHTML = !shown.length ? "" : `
    <li class="route-start"><span class="route-dot"></span>${from.you ? t("You are here") : escapeHtml(from.label)}</li>`
    + yes.map(stop).join("")
    + (yes.length && maybeShown.length ? `<li class="route-head">${t("Not confirmed, but might have it")}</li>` : "")
    + maybeShown.map((x, n) => stop(x, yes.length + n)).join("");

  el("askStatus").textContent = "";
  const ask3 = el("askNearest");
  ask3.hidden = !maybeShown.length || showAll;
  ask3.disabled = false;
  ask3.textContent = maybeShown.length === 1 ? t("Ask this store") : t("Ask these {n} stores", { n: maybeShown.length });
  ask3.onclick = () => askStores(maybeShown.map(({ s }) => ({ store: s, items: ask })), ask3, el("askStatus"));
  el("routeMore").hidden = maybeShown.length === maybe.length;
  el("routeMore").textContent = t("Show {n} more", { n: maybe.length - maybeShown.length });
  el("nearbyBeyond").textContent = more ? t("{n} more within 10 miles.", { n: more }) : "";
  el("routeList").querySelectorAll(".route-stop").forEach((b) => {
    b.addEventListener("click", () => openStoreDetail(b.dataset.id, ask));
    b.addEventListener("mouseenter", () => highlightPin(b.dataset.n, true));
    b.addEventListener("mouseleave", () => highlightPin(b.dataset.n, false));
  });
  drawMap("nearbyMap", from, shown.map((x) => ({ store: x.s, sure: Boolean(x.row), wanted: ask })), { miles });
}

// ---------- MAPS ----------
// Leaflet with OpenStreetMap tiles, loaded only when needed. If it can't load,
// the lists still work.
let leaflet = null;
const maps = {};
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
// miles draws the search circle; path draws the line between stops.
async function drawMap(id, from, stops, { miles, path } = {}) {
  const box = el(id);
  try { await loadLeaflet(); } catch { box.hidden = true; return; }
  if (box.closest("section").hidden) return;
  box.hidden = false;
  if (!maps[id]) {
    const map = L.map(id, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    maps[id] = { map, layer: L.layerGroup().addTo(map) };
  }
  const { map, layer } = maps[id];
  layer.clearLayers();
  // Position the map before adding anything: Leaflet draws nothing until it has a view.
  map.invalidateSize();
  const points = [[from.lat, from.lng], ...stops.map(({ store }) => [store.lat, store.lng])];
  if (miles) map.fitBounds(L.latLng(from.lat, from.lng).toBounds(miles * 2 * 1609.34));
  else map.fitBounds(points, { padding: [34, 34], maxZoom: 14 });
  if (miles) {
    L.circle([from.lat, from.lng], {
      radius: miles * 1609.34, color: "#4a1d4f", weight: 2, dashArray: "2 8", lineCap: "round", fillColor: "#ffaa4c", fillOpacity: 0.08, interactive: false,
    }).addTo(layer);
  }
  if (path) L.polyline(points, { color: "#4a1d4f", weight: 4, dashArray: "1 9", lineCap: "round", interactive: false }).addTo(layer);
  L.marker([from.lat, from.lng], { icon: L.divIcon({ className: "pin-start", iconSize: [18, 18] }), title: from.you ? t("You are here") : from.label, zIndexOffset: 500 }).addTo(layer);
  const drawn = stops.map(({ store, sure, wanted }, n) => L.marker([store.lat, store.lng], {
    icon: L.divIcon({ className: "pin-store" + (sure ? " sure" : ""), html: String(n + 1), iconSize: [26, 26] }), title: `${n + 1}. ${store.name}`, zIndexOffset: 400 - n,
  }).on("click", () => openStoreDetail(store.id, wanted)).addTo(layer));
  if (id === "nearbyMap") pins = drawn;
}
function highlightPin(n, on) {
  const pin = pins[n];
  if (!pin?.getElement()) return;
  pin.getElement().classList.toggle("hot", on);
  pin.setZIndexOffset(on ? 1000 : 400 - n);
}

// ---------- THE ROUTE FOR MY LIST ----------

function matchStoresForList() {
  return state.stores
    .map((store) => ({ store, items: state.cart.filter((i) => mayHave(store, i)), miles: milesTo(store) }))
    .filter((x) => x.items.length && x.miles <= MAX_MILES)
    .map((x) => ({ ...x, sure: x.items.filter((i) => stockOf(x.store, i)).length }))
    .sort((a, b) => b.items.length - a.items.length || b.sure - a.sure || a.miles - b.miles);
}

// Fewest stops that may cover the list: take the store with the most items
// still needed (confirmed items, then distance, break ties), then repeat.
function planStops(matches = matchStoresForList()) {
  let left = [...state.cart];
  const stops = [];
  while (left.length) {
    const best = matches
      .map((m) => { const items = m.items.filter((i) => left.includes(i)); return { ...m, items, sure: items.filter((i) => stockOf(m.store, i)).length }; })
      .sort((a, b) => b.items.length - a.items.length || b.sure - a.sure || a.miles - b.miles)[0];
    if (!best?.items.length) break;
    stops.push(best);
    left = left.filter((i) => !best.items.includes(i));
  }
  return { stops: inOrder(stops), left };
}

// Orders stops for the shortest trip starting from the shopper. Lists rarely
// need more than a few stops, so trying every order is fine up to six.
function inOrder(stops) {
  const from = measureFrom();
  const gap = (a, b) => milesBetween(a.lat, a.lng, b.lat, b.lng);
  const total = (list) => list.reduce((sum, s, n) => sum + gap(n ? list[n - 1].store : from, s.store), 0);
  let best = [...stops].sort((a, b) => a.miles - b.miles);
  if (stops.length <= 6) {
    const tryAll = (done, rest) => {
      if (!rest.length) { if (total(done) < total(best) - 0.001) best = done; return; }
      rest.forEach((s, n) => tryAll([...done, s], [...rest.slice(0, n), ...rest.slice(n + 1)]));
    };
    tryAll([], best);
  }
  return best.map((s, n) => ({ ...s, leg: gap(n ? best[n - 1].store : from, s.store) }));
}

// One line for the list panel, updated as items are added.
function planSummary() {
  if (!state.cart.length || !state.stores.length) return "";
  const { stops, left } = planStops();
  if (!stops.length) return t("No stores within 10 miles usually carry these.");
  const first = stops.map((s) => s.store.name).slice(0, 3).join(", ");
  return stopsTitle(stops, left) + ": " + first + (stops.length > 3 ? "…" : "");
}
const stopsTitle = (stops, left) => t((stops.length === 1 ? "One stop" : "{n} stops") + " could cover " + (left.length ? "most of it" : "it"), { n: stops.length });

const names = (items) => items.map((i) => escapeHtml(typeName(i.name))).join(", ");
const itemsHtml = (store, items) => items.map((i) => `${escapeHtml(typeName(i.name))}${stockOf(store, i) ? ' <b class="open-open">✓</b>' : ""}`).join(", ");
let otherShown = false;
function renderListResults() {
  const matches = matchStoresForList();
  const from = measureFrom();
  el("listFrom").textContent = t(state.cart.length === 1 ? "1 item, measured from {p}" : "{n} items, measured from {p}", { n: state.cart.length, p: from.you ? t("your location") : from.label });
  el("listMap").hidden = !matches.length;
  if (!matches.length) {
    el("listPlan").innerHTML = "";
    el("listResults").innerHTML = `<p class="empty-state">${t(state.cart.length ? "No stores within 10 miles usually carry these." : "Your list is empty.")}</p>`;
    return;
  }
  const { stops, left } = planStops(matches);
  const place = (p) => encodeURIComponent(p.address ? `${p.name}, ${p.address}` : `${p.lat},${p.lng}`);
  const last = stops[stops.length - 1].store;
  const maps = "https://www.google.com/maps/dir/?api=1" + (from.you ? "" : `&origin=${from.lat},${from.lng}`)
    + `&destination=${place(last)}` + (stops.length > 1 ? `&waypoints=${stops.slice(0, -1).map((s) => place(s.store)).join("%7C")}` : "");
  el("listPlan").innerHTML = `
    <div class="plan">
      <h2>${stopsTitle(stops, left)}</h2>
      <ol class="route">
        <li class="route-start"><span class="route-dot"></span>${from.you ? t("You are here") : escapeHtml(from.label)}</li>
        ${stops.map(({ store, items, leg }, n) => `
        <li><button class="route-stop" data-id="${escapeHtml(store.id)}">
          <span class="route-num${items.every((i) => stockOf(store, i)) ? " sure" : ""}">${n + 1}</span>
          <span class="route-info"><b>${escapeHtml(store.name)}</b><span>${itemsHtml(store, items)}</span><span>${escapeHtml(store.city)}</span>${statusHtml(store)}</span>
          <span class="route-miles">${n ? "+" : ""}${leg.toFixed(1)} mi</span>
        </button></li>`).join("")}
      </ol>
      <p class="origin-note">${left.length ? t("No store found within 10 miles for: {x}.", { x: names(left) }) + " " : ""}${t("In order from where you start, about {m} miles in a straight line. A ✓ means a store confirmed it.", { m: stops.reduce((sum, s) => sum + s.leg, 0).toFixed(1) })}</p>
      <div class="plan-actions">
        <button class="btn-primary" id="askAll">${stops.length === 1 ? t("Ask this store") : t("Ask all {n} stores", { n: stops.length })}</button>
        <a class="route-more" id="openRoute" href="${escapeHtml(maps)}" target="_blank" rel="noopener">${t("Open in Google Maps")}</a>
      </div>
      <p class="request-status" id="askAllStatus" role="status"></p>
    </div>`;
  const others = matches.filter((m) => !stops.some((s) => s.store === m.store));
  const list = others.slice(0, otherShown ? 15 : MAYBE_SHOWN);
  el("listResults").innerHTML = !others.length ? "" : `<h2 class="grid-title">${t("Other options")}</h2>` + list.map(({ store, items }) => `
      <button class="list-match-card" data-id="${escapeHtml(store.id)}">
        <span class="store-main">
          <span class="store-name">${escapeHtml(store.name)}</span>
          <span class="store-meta">${escapeHtml(t(store.category))} · ${escapeHtml(store.city)} · ${distanceLabel(store)}</span>
          <span class="list-has"><b>${t("{a} of {b}:", { a: items.length, b: state.cart.length })}</b> ${itemsHtml(store, items)}</span>
        </span>
      </button>`).join("") + (list.length < Math.min(others.length, 15) ? `<button class="route-more" id="otherMore">${t("Show {n} more", { n: Math.min(others.length, 15) - list.length })}</button>` : "");

  el("askAll").addEventListener("click", () => askStores(stops, el("askAll"), el("askAllStatus")));
  el("openRoute").addEventListener("click", () => rememberVisit(stops[0].store, stops[0].items));
  el("listPlan").querySelectorAll(".route-stop").forEach((b, n) => b.addEventListener("click", () => openStoreDetail(b.dataset.id, stops[n].items)));
  el("listResults").querySelectorAll(".list-match-card").forEach((b, n) => b.addEventListener("click", () => openStoreDetail(b.dataset.id, list[n].items)));
  document.getElementById("otherMore")?.addEventListener("click", () => { otherShown = true; renderListResults(); });
  drawMap("listMap", from, stops.map((s) => ({ store: s.store, wanted: s.items, sure: s.items.every((i) => stockOf(s.store, i)) })), { path: true });
}

// ---------- HOT AND IN SEASON ----------

function renderHot(hidden) {
  const box = el("hotRails");
  const known = (type) => state.products.some((p) => p.name === type);
  const card = (type, reason) => {
    const p = state.products.find((x) => x.name === type && x.is_main !== false) || state.products.find((x) => x.name === type);
    return productCardHtml(p).replace("</div>\n      <button", `</div>${reason ? `<div class="product-why">${escapeHtml(reason)}</div>` : ""}\n      <button`);
  };
  const rail = (title, cards, note) => !cards.length ? "" : `
    <div class="rail-block"><div class="rail-title">${title}</div><div class="product-row">${cards.join("")}</div>${note ? `<p class="shelf-note">${note}</p>` : ""}</div>`;
  const picks = (kind) => state.hot.picks.filter((p) => p.kind === kind && known(p.type)).map((p) => card(p.type, (lang === "es" && p.reason_es) || p.reason));
  box.hidden = hidden;
  box.innerHTML = rail("🔥 " + t("Popular around you"), state.hot.popular.filter(known).map((type) => card(type)))
    + rail("❄️ " + t("In season"), picks("season"))
    + rail("📈 " + t("Growing across the US"), picks("trend"), t("National Instacart sales, Jan–Sep 2026 compared with 2025. Not local data yet."));
  wireProductCards(box);
}

// ---------- ANONYMOUS COUNTING ----------
// A random ID made in this browser. It is separate from the ID on requests and
// chats. The backend drops it for searches and health items.
const counting = () => !navigator.globalPrivacyControl && recall("closebuy_count", true);
function track(kind, { type, item, storeId, query } = {}) {
  if (!counting()) return;
  let device = recall("closebuy_device", null);
  if (!device) {
    device = "d-" + [...crypto.getRandomValues(new Uint8Array(12))].map((b) => (b % 36).toString(36)).join("");
    remember("closebuy_device", device);
  }
  api("/event", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, type, item, storeId, query, device, town: state.origin || null, lang }),
  }).catch(() => {}); // counting must never get in the way
}
function syncCountToggle() {
  el("countToggle").textContent = navigator.globalPrivacyControl ? t("Off in your browser") : t(counting() ? "Turn off" : "Turn on");
  el("countToggle").disabled = Boolean(navigator.globalPrivacyControl);
}

// ---------- DID YOU FIND IT? ----------
// Asking is more useful than tracking: it tells us whether the store had it.
const VISIT_WAIT = 20 * 60 * 1000;
function rememberVisit(store, wanted) {
  track("directions", { type: wanted[0]?.type, item: wanted[0]?.name, storeId: store.id });
  remember("closebuy_visit", { id: store.id, wanted, at: Date.now() });
}
function askAboutVisit() {
  const visit = recall("closebuy_visit", null);
  const store = visit && state.stores.find((s) => s.id === visit.id);
  const age = visit ? Date.now() - visit.at : 0;
  if (!store || age > 7 * 24 * 60 * 60 * 1000) { if (visit) remember("closebuy_visit", null); return; }
  if (age < VISIT_WAIT) return;
  el("visitText").textContent = visit.wanted.length === 1 ? t("Did you find {x} at {s}?", { x: typeName(visit.wanted[0].name), s: store.name }) : t("Did you find what you needed at {s}?", { s: store.name });
  el("visitCard").hidden = false;
  el("visitCard").querySelectorAll("[data-visit]").forEach((b) => {
    b.onclick = () => {
      const kind = b.dataset.visit;
      const one = visit.wanted.length === 1 ? visit.wanted[0] : {};
      track(kind, { type: one.type, item: one.name, storeId: store.id });
      remember("closebuy_visit", null);
      el("visitCard").hidden = true;
      if (kind !== "notgone") toast(t("Thanks! That helps the next shopper."));
    };
  });
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && state.stores.length) askAboutVisit(); });
document.addEventListener("DOMContentLoaded", () => {
  el("countToggle").addEventListener("click", () => {
    const on = !counting();
    remember("closebuy_count", on);
    if (!on) remember("closebuy_device", null); // a new ID if turned back on
    syncCountToggle();
  });
});
