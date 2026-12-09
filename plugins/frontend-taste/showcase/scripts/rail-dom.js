export function createRailChrome(root) {
  root.dataset.studio = "dark";
  const topBar = document.createElement("div");
  topBar.className = "rail-studio-bar";
  topBar.innerHTML = `<span class="rail-studio-meta">New season · Ten pieces on the rail</span><button type="button" class="rail-tone-btn" aria-pressed="true">Dark studio</button>`;
  const toneBtn = topBar.querySelector(".rail-tone-btn");
  toneBtn.addEventListener("click", () => {
    const next = root.dataset.studio === "dark" ? "light" : "dark";
    root.dataset.studio = next;
    toneBtn.textContent = next === "dark" ? "Dark studio" : "Light studio";
    toneBtn.setAttribute("aria-pressed", String(next === "dark"));
  });

  const stage = document.createElement("div");
  stage.className = "rail-stage";
  stage.setAttribute("role", "group");
  stage.setAttribute("aria-label", "Interactive studio clothing rail");

  const rodWrap = document.createElement("div");
  rodWrap.className = "rail-rod-wrap";
  rodWrap.setAttribute("aria-hidden", "true");
  rodWrap.innerHTML = `<div class="rail-rod-shadow"></div><div class="rail-rod-bar"></div><span class="rail-bracket rail-bracket-l"><i></i><i></i></span><span class="rail-bracket rail-bracket-r"><i></i><i></i></span>`;
  stage.append(rodWrap);

  const caption = document.createElement("div");
  caption.className = "rail-caption";
  caption.setAttribute("aria-live", "polite");
  const capTitle = document.createElement("p");
  capTitle.className = "rail-caption-title";
  capTitle.textContent = "Brush along the rail, slide a hanger, lift a piece to inspect in 360°.";
  const capDesc = document.createElement("p");
  capDesc.className = "rail-caption-desc";
  const ctaBtn = document.createElement("button");
  ctaBtn.type = "button";
  ctaBtn.className = "rail-cta";
  ctaBtn.textContent = "Shop the edit";
  caption.append(capTitle, capDesc, ctaBtn);

  root.append(topBar, stage, caption);
  return { stage, rodWrap, capTitle, capDesc, ctaBtn };
}

export function createGarmentNode(item, idx, stage) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "rail-item";
  btn.tabIndex = idx === 0 ? 0 : -1;
  btn.setAttribute("aria-label", `${item.name}, ${item.tag}`);
  btn.innerHTML = `
    <span class="rail-swing">
      <span class="rail-wall-shadow" aria-hidden="true"></span>
      <span class="rail-side"><img src="${item.sideImg}" alt="" class="rail-img" width="645" height="1000" decoding="async" draggable="false" /></span>
      <span class="rail-turn"><img src="${item.img}" alt="${item.name}" class="rail-img" width="645" height="1000" decoding="async" draggable="false" /></span>
      <span class="rail-tag-pivot" aria-hidden="true">
        <span class="rail-tag-thread"></span>
        <span class="rail-tag-card"><span class="rail-tag-hole"></span>${item.tag}</span>
      </span>
    </span>
  `;
  stage.append(btn);
  return {
    btn,
    side: btn.querySelector(".rail-side"),
    turn: btn.querySelector(".rail-turn"),
    tag: btn.querySelector(".rail-tag-pivot"),
    sideImg: btn.querySelector(".rail-side img"),
    frontImg: btn.querySelector(".rail-turn img"),
  };
}

export function createDomCache(count) {
  return Array.from({ length: count }, () => ({
    x: NaN, z: "", swing: NaN, turn: NaN, opT: NaN, opS: NaN, sideY: NaN, drape: NaN, tag: NaN, turning: "",
  }));
}

export function applyGarmentDom(n, p, sim, i, itemW, active, restTurn, clamp) {
  const tr = sim.turn[i];
  const g = clamp(1 - tr / restTurn, 0, 1);
  const xVal = sim.x[i] - itemW / 2;
  const sw = sim.swing[i];
  const zVal = active === i ? "30" : String(10 + i);
  const opT = clamp((g - 0.42) / 0.16, 0, 1);
  const opS = clamp((0.58 - g) / 0.16, 0, 1);
  const sideY = Math.min(1, g * 2) * -82;
  const drape = clamp(-sim.vswing[i] * 0.016, -5, 5);
  const tagDeg = -12 + sim.tag[i];
  const turning = g > 0.002 ? "true" : "false";

  if (turning !== p.turning) { n.btn.dataset.turning = turning; p.turning = turning; }
  if (!(Math.abs(xVal - p.x) < 0.05 && Math.abs(sw - p.swing) < 0.05)) {
    n.btn.style.transform = `translate3d(${xVal.toFixed(2)}px,0,0) rotate(${sw.toFixed(2)}deg)`;
    p.x = xVal;
    p.swing = sw;
  }
  if (zVal !== p.z) { n.btn.style.zIndex = zVal; p.z = zVal; }
  if (!(Math.abs(opT - p.opT) < 0.01)) { n.turn.style.opacity = opT.toFixed(3); p.opT = opT; }
  if (!(Math.abs(opS - p.opS) < 0.01)) { n.side.style.opacity = opS.toFixed(3); p.opS = opS; }
  if (opT > 0.001) {
    if (!(Math.abs(tr - p.turn) < 0.08 && Math.abs(drape - p.drape) < 0.08)) {
      n.turn.style.transform = `perspective(1100px) rotateY(${tr.toFixed(2)}deg) skewX(${drape.toFixed(2)}deg)`;
      p.turn = tr;
      p.drape = drape;
    }
  } else if (p.turn !== 999) {
    n.turn.style.transform = "";
    p.turn = 999;
    p.drape = 0;
  }
  if (opS > 0.001 && g > 0.002) {
    if (!(Math.abs(sideY - p.sideY) < 0.08)) {
      n.side.style.transform = `perspective(1100px) rotateY(${sideY.toFixed(2)}deg)`;
      p.sideY = sideY;
    }
  } else if (p.sideY !== 0) {
    n.side.style.transform = "";
    p.sideY = 0;
  }
  if (!(Math.abs(tagDeg - p.tag) < 0.05)) {
    n.tag.style.transform = `rotate(${tagDeg.toFixed(2)}deg)`;
    p.tag = tagDeg;
  }
}
