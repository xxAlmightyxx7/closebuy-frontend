// Store hours. "store" hours come from the store's own site; "listing" hours
// come from a directory and are often wrong, so the wording stays cautious.
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

// The stores are all near Chicago, whatever clock the visitor's device uses.
function chicagoNow(at = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, mins: Number(p.hour) * 60 + Number(p.minute) };
}
function addDays(date, n) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const dayOf = (date) => new Date(date + "T12:00:00Z").getUTCDay();
const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

function isHoliday(date) {
  if (/-(12-24|12-25|12-31|01-01|07-04)$/.test(date)) return true;
  const day = Number(date.slice(8));
  return date.slice(5, 7) === "11" && dayOf(date) === 4 && day >= 22 && day <= 28; // Thanksgiving
}
function hoursOn(store, date) {
  const special = store.hours.special || {};
  return date in special ? special[date] : store.hours[DAY_KEYS[dayOf(date)]] || null;
}
// A holiday we have no specific hours for.
const unsure = (store, date) => isHoliday(date) && !(date in (store.hours.special || {}));

function clock(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}`;
}
function dayName(date, style = "long") {
  return new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", { weekday: style, timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"));
}

function openStatus(store, at) {
  if (!store.hours) return null;
  const { date, mins } = chicagoNow(at);
  if (unsure(store, date)) return { text: t("Holiday hours may differ"), kind: "maybe" };
  const sure = store.hours_from === "store";
  const today = hoursOn(store, date);
  if (today && mins >= minutes(today[0]) && mins < minutes(today[1])) {
    return { text: t(sure ? "Open until {h}" : "Likely open until {h}", { h: clock(today[1]) }), kind: sure ? "open" : "maybe" };
  }
  for (let n = 0; n <= 7; n++) {
    const next = addDays(date, n);
    const range = hoursOn(store, next);
    if (!range || (n === 0 && mins >= minutes(range[0]))) continue;
    if (unsure(store, next)) break;
    const h = clock(range[0]);
    const when = n === 0 ? t("today at {h}", { h }) : n === 1 ? t("tomorrow at {h}", { h }) : t("{d} at {h}", { d: dayName(next), h });
    return { text: t(sure ? "Closed, opens {h}" : "Likely closed, opens {h}", { h: when }), kind: "closed" };
  }
  return { text: t("Closed now"), kind: "closed" };
}
function statusHtml(store) {
  const s = openStatus(store);
  return s ? `<span class="open-${s.kind}">${escapeHtml(s.text)}</span>` : "";
}

// The next seven days, so holiday changes show on the right date.
function hoursTableHtml(store) {
  if (!store.hours) return `<p class="hours-note">${t("Hours not listed yet.")}</p>`;
  const { date } = chicagoNow();
  const rows = [...Array(7)].map((_, n) => {
    const d = addDays(date, n);
    const range = hoursOn(store, d);
    const text = unsure(store, d) ? t("Holiday hours may differ") : range ? `${clock(range[0])} – ${clock(range[1])}` : t("Closed");
    return `<tr${n ? "" : ' class="today"'}><th scope="row">${escapeHtml(dayName(d))}</th><td>${escapeHtml(text)}</td></tr>`;
  }).join("");
  const checked = store.hours_checked
    ? new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(store.hours_checked + "T12:00:00Z")) : "";
  return `<table class="hours-table">${rows}</table>
    <p class="hours-note">${t(store.hours_from === "store" ? "From the store's website, checked {d}." : "From an online directory, checked {d}. It may be out of date.", { d: checked })}</p>`;
}
