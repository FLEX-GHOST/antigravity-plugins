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
      <span class="rail-turn">
        <span class="rail-drape">
          <img src="${item.img}" alt="${item.name}" class="rail-img" width="645" height="1000" decoding="async" draggable="false" />
        </span>
      </span>
      <span class="rail-tag-pivot" aria-hidden="true">
        <span class="rail-tag-thread"></span>
        <span class="rail-tag-card"><span class="rail-tag-hole"></span>${item.tag}</span>
      </span>
    </span>
  `;
  stage.append(btn);
  return {
    btn,
    swing: btn.querySelector(".rail-swing"),
    wallShadow: btn.querySelector(".rail-wall-shadow"),
    side: btn.querySelector(".rail-side"),
    turn: btn.querySelector(".rail-turn"),
    drape: btn.querySelector(".rail-drape"),
    tag: btn.querySelector(".rail-tag-pivot"),
    sideImg: btn.querySelector(".rail-side img"),
    frontImg: btn.querySelector(".rail-turn img"),
  };
}
