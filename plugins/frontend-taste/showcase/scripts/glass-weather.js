import { svgMarkup } from "./icon-loader.js";

const CITIES = [
  { name: "Baghdad", lat: 33.3152, lon: 44.3661, tz: "Asia/Baghdad" },
  { name: "Basra", lat: 30.5085, lon: 47.7804, tz: "Asia/Baghdad" },
  { name: "Erbil", lat: 36.1911, lon: 44.0092, tz: "Asia/Baghdad" },
  { name: "Najaf", lat: 32.0, lon: 44.336, tz: "Asia/Baghdad" },
  { name: "London", lat: 51.5072, lon: -0.1276, tz: "Europe/London" },
];

export function cityClock(tz) {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }).format(new Date());
  } catch {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
}

function wmoInfo(code, isDay = 1) {
  if (code === 0) return { label: isDay ? "Clear Sky" : "Clear Night", icon: isDay ? "sun" : "moon" };
  if (code <= 3) return { label: "Partly Cloudy", icon: isDay ? "partly" : "moon" };
  if (code <= 48) return { label: "Mist & Haze", icon: "partly" };
  if (code <= 67 || (code >= 80 && code <= 82)) return { label: "Rain Showers", icon: "rain" };
  if (code >= 95) return { label: "Thunderstorm", icon: "rain" };
  return { label: "Overcast", icon: "partly" };
}

export function bindLiveWeather(root, onCityUpdate) {
  let cityIdx = 0;
  let fahrenheit = false;
  let icons = {};
  let active = null;
  const cache = new Map();

  const wTemp = root.querySelector("#w-temp");
  const wDesc = root.querySelector("#w-desc");
  const wCityBtn = root.querySelector("#w-city-btn");
  const wGeoBtn = root.querySelector("#w-geo-btn");
  const wUnitBtn = root.querySelector("#w-unit-btn");
  const wHourly = root.querySelector("#w-hourly");
  const toDisp = (c) => (fahrenheit ? `${Math.round((c * 9) / 5 + 32)}°` : `${Math.round(c)}°`);

  function paint(w) {
    if (!w) return;
    active = w;
    const sign = w.temp >= 0 ? "+" : "";
    wTemp.textContent = `${sign}${toDisp(w.temp)}${fahrenheit ? "F" : "C"}`;
    wDesc.textContent = `${w.name} · ${w.cond} · ${toDisp(w.hi)}/${toDisp(w.lo)} · ${w.live ? "Live Open-Meteo" : "Offline"}`;
    wCityBtn.textContent = `${w.name} · ${cityClock(w.tz)}`;
    wUnitBtn.textContent = fahrenheit ? "°F" : "°C";
    wHourly.innerHTML = w.hours.map((h) => `
      <div class="gw-hour">
        <span>${h.label}</span>
        ${svgMarkup(icons[h.icon] || icons.sun, 16)}
        <strong>${toDisp(h.temp)}</strong>
      </div>
    `).join("");
    onCityUpdate?.(w);
  }

  async function fetchCity(city) {
    const key = `${city.lat.toFixed(2)},${city.lon.toFixed(2)}`;
    if (cache.has(key)) { paint(cache.get(key)); return; }
    wCityBtn.textContent = `${city.name} · ...`;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=${encodeURIComponent(city.tz)}&forecast_days=2`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("weather");
      const data = await res.json();
      const cur = data.current;
      const curInfo = wmoInfo(cur.weather_code, cur.is_day);
      const hrPrefix = String(cur.time || "").slice(0, 13);
      let sIdx = (data.hourly?.time || []).findIndex((t) => t.startsWith(hrPrefix));
      if (sIdx < 0) sIdx = 0;
      const hours = Array.from({ length: 6 }, (_, i) => {
        const idx = Math.min((data.hourly.time.length || 1) - 1, sIdx + i);
        const info = wmoInfo(data.hourly.weather_code[idx], data.hourly.is_day?.[idx] ?? 1);
        return { label: data.hourly.time[idx].slice(11, 16), temp: data.hourly.temperature_2m[idx], icon: info.icon };
      });
      const parsed = {
        name: city.name, tz: data.timezone || city.tz, temp: cur.temperature_2m, cond: curInfo.label,
        hi: data.daily.temperature_2m_max[0], lo: data.daily.temperature_2m_min[0], hours, live: true,
      };
      cache.set(key, parsed);
      paint(parsed);
    } catch {
      const h0 = new Date().getHours();
      paint({
        name: city.name, tz: city.tz, temp: 22, cond: "Network unavailable", hi: 25, lo: 14, live: false,
        hours: [0, 1, 2, 3, 4, 5].map((i) => ({ label: `${String((h0 + i) % 24).padStart(2, "0")}:00`, temp: 22 - i, icon: "partly" })),
      });
    }
  }

  wCityBtn.addEventListener("click", () => { cityIdx = (cityIdx + 1) % CITIES.length; fetchCity(CITIES[cityIdx]); });
  wUnitBtn.addEventListener("click", () => { fahrenheit = !fahrenheit; paint(active); });
  wGeoBtn.addEventListener("click", () => {
    if (!navigator.geolocation) return;
    wGeoBtn.textContent = "...";
    navigator.geolocation.getCurrentPosition(
      (pos) => { wGeoBtn.textContent = "GPS"; fetchCity({ name: "My City", lat: pos.coords.latitude, lon: pos.coords.longitude, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "auto" }); },
      () => { wGeoBtn.textContent = "GPS"; }
    );
  });

  return {
    setIcons(nextIcons) { icons = nextIcons || {}; fetchCity(CITIES[cityIdx]); },
    getTz() { return active?.tz || CITIES[cityIdx].tz; },
  };
}
