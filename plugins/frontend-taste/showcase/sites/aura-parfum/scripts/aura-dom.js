const $ = (id) => document.getElementById(id);

export function applyChrome(lang, dict, worlds, active, vol, catFilter, matchState, bag, giftWrap) {
  document.documentElement.lang = lang;
  document.documentElement.dir = dict.dir;
  document.title = dict.pageTitle;
  $("aura-brand-txt").textContent = dict.brand;
  $("nav-house").textContent = dict.navHouse;
  $("nav-notes").textContent = dict.navNotes;
  $("nav-col").textContent = dict.navCollection;
  $("nav-con").textContent = dict.navConcierge;
  $("aura-back-txt").textContent = dict.backKova;
  $("aura-lang-btn").textContent = lang === "ar" ? "EN" : "عربي";
  $("aura-discover-btn").textContent = dict.discover;
  $("aura-add-btn").textContent = dict.addBag;
  $("aura-scroll-hint").textContent = dict.scrollHint;
  $("aura-bottle-hit").setAttribute("aria-label", dict.spritzLbl);
  $("aura-prev").setAttribute("aria-label", dict.prevLbl);
  $("aura-next").setAttribute("aria-label", dict.nextLbl);
  $("aura-pyr-kicker").textContent = dict.pyrKicker;
  $("aura-pyr-title").textContent = dict.pyrTitle;
  $("aura-col-kicker").textContent = dict.colKicker;
  $("aura-col-title").textContent = dict.colTitle;
  $("aura-con-kicker").textContent = dict.conKicker;
  $("aura-con-title").textContent = dict.conTitle;
  $("aura-mood-lbl").textContent = dict.moodLbl;
  $("aura-int-lbl").textContent = dict.intLbl;
  $("aura-rec-kicker").textContent = dict.recKicker;
  $("aura-match-go").textContent = dict.enterWorld;
  $("aura-foot-copy").textContent = dict.footCopy;
  $("aura-foot-back").textContent = dict.footBack;

  document.querySelectorAll(".aura-size-btn").forEach((b) => {
    const ml = Number(b.dataset.ml);
    b.textContent = dict.volLabels[ml];
    b.setAttribute("aria-pressed", String(ml === vol));
  });

  $("aura-cat-bar").innerHTML = dict.cats.map((c) =>
    `<button type="button" class="aura-cat-btn" data-cat="${c.id}" aria-pressed="${c.id === catFilter}">${c.label}</button>`
  ).join("");

  $("aura-dots").innerHTML = worlds.map((w, i) =>
    `<button type="button" class="aura-dot" role="tab" aria-selected="${i === active}" data-idx="${i}" title="${w.num} · ${w[lang].name}" aria-label="${w[lang].name}"></button>`
  ).join("");

  renderGallery($("aura-gallery-grid"), worlds, lang, catFilter, dict);
  renderConcierge($("aura-moods"), $("aura-intensities"), dict, matchState);
  renderBagDrawer($("aura-bag-btn"), $("aura-bag-drawer"), bag, giftWrap, dict);
}

export function renderWorldText(world, idx, total, lang, vol, dict) {
  const c = world[lang];
  $("aura-kicker").innerHTML = `<bdi dir="ltr">${world.num} / 0${total}</bdi> · ${c.family}`;
  $("aura-title").textContent = c.name;
  $("aura-poetic").textContent = c.poetic;
  $("aura-desc").textContent = c.desc;
  $("aura-note-tags").textContent = c.tags.join("  ·  ");
  $("aura-hud-conc").textContent = c.conc;
  $("aura-price").textContent = `$${world.prices[vol]}`;
  $("aura-active-lbl").textContent = `${world.num} · ${c.name}`;
  $("aura-toast").textContent = "";

  $("aura-hud-notes").innerHTML = c.pyramid.map((n) => `
    <div class="aura-hud-note">
      <div class="aura-hud-note-top"><span>${n.tier}</span><strong>${n.short}</strong></div>
      <div class="aura-bar"><i style="transform:scaleX(0)" data-pct="${(n.pct / 100).toFixed(2)}"></i></div>
    </div>
  `).join("");

  requestAnimationFrame(() => {
    $("aura-hud-notes").querySelectorAll(".aura-bar i").forEach((bar) => {
      bar.style.transform = `scaleX(${bar.dataset.pct})`;
    });
  });

  $("aura-telemetry").innerHTML = `
    <div class="aura-tel-item"><span>${dict.sillage}</span><b>${world.sillage}%</b></div>
    <div class="aura-tel-item"><span>${dict.longevity}</span><b>${world.longevity}%</b></div>
  `;

  $("aura-pyramid-grid").innerHTML = c.pyramid.map((n) => `
    <article class="aura-note-card">
      <div class="aura-note-top"><span>${n.tier}</span><span>${n.time}</span></div>
      <h3>${n.title}</h3>
      <p>${n.detail}</p>
      <div class="aura-bar"><i style="transform:scaleX(${(n.pct / 100).toFixed(2)})"></i></div>
    </article>
  `).join("");

  document.querySelectorAll(".aura-dot").forEach((d, k) => d.setAttribute("aria-selected", String(k === idx)));
}

export function renderGallery(box, worlds, lang, cat, dict) {
  const list = cat === "all" ? worlds : worlds.filter((w) => w.cat === cat);
  box.innerHTML = list.map((w) => {
    const idx = worlds.indexOf(w);
    const c = w[lang];
    return `
      <button type="button" class="aura-gal-card" data-world-idx="${idx}">
        <img src="${w.card}" alt="${c.name}" width="720" height="960" loading="lazy" decoding="async" />
        <div class="aura-gal-meta">
          <span class="aura-gal-fam">${w.num} · ${c.family}</span>
          <strong>${c.name}</strong>
          <p>${c.poetic}</p>
          <span class="aura-gal-price">${dict.cardPrice(`$${w.prices[100]}`)}</span>
        </div>
      </button>
    `;
  }).join("");
}

export function renderConcierge(moodsBox, intBox, dict, state) {
  moodsBox.innerHTML = dict.moods.map((m) =>
    `<button type="button" class="aura-pill" role="radio" aria-checked="${m.id === state.mood}" data-val="${m.id}">${m.label}</button>`
  ).join("");
  intBox.innerHTML = dict.intensities.map((x) =>
    `<button type="button" class="aura-pill" role="radio" aria-checked="${x.id === state.intensity}" data-val="${x.id}">${x.label}</button>`
  ).join("");
}

export function renderBagDrawer(bagBtn, drawer, bag, giftWrap, dict) {
  bagBtn.textContent = dict.bagBtn(bag.length);
  const sub = bag.reduce((s, it) => s + it.price, 0) + (giftWrap && bag.length ? 15 : 0);
  drawer.querySelector("#aura-bag-title").textContent = dict.bagTitle;
  drawer.querySelector("#aura-gift-lbl").textContent = dict.bagGift;
  drawer.querySelector("#aura-bag-sub-lbl").textContent = dict.bagSub;
  drawer.querySelector("#aura-bag-total").textContent = `$${sub}`;
  drawer.querySelector("#aura-bag-order").textContent = dict.bagOrder;
  const list = drawer.querySelector("#aura-bag-list");
  const xSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
  list.innerHTML = bag.length
    ? bag.map((it, i) => `
        <div class="aura-bag-row">
          <img src="${it.card}" alt="${it.name}" width="44" height="58" />
          <div class="aura-bag-info"><strong>${it.name}</strong><span>${it.vol} · $${it.price}</span></div>
          <button type="button" class="aura-bag-rm" data-rm="${i}" aria-label="Remove">${xSvg}</button>
        </div>
      `).join("")
    : `<p class="aura-bag-empty">${dict.bagEmpty}</p>`;
}

export function playMistWhisper() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const len = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      const env = Math.sin((i / len) * Math.PI) * Math.pow(1 - i / len, 1.45);
      ch[i] = (Math.random() * 2 - 1) * env * 0.14;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = "highpass";
    flt.frequency.value = 2800;
    src.connect(flt);
    flt.connect(ctx.destination);
    src.start();
    src.onended = () => ctx.close();
  } catch {
  }
}
