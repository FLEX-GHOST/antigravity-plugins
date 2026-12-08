import { PANEL_HTML, WALLET_CARDS, brandOf, groupDigits, luhnOk } from "./checkout-data.js";
import { CARD_THEMES, createSnapshotCard } from "./checkout-card-shell.js";
import { releaseSnapshotGl } from "./checkout-shaders.js";
import { createLiveCardEngine } from "./checkout-card-gl.js";
import { createLiquidPanel } from "./checkout-panel-gl.js";

export function mountCheckout(root) {
  if (!root) return;
  const formTab = document.getElementById("co-mode-form");
  const walletTab = document.getElementById("co-mode-wallet");
  const cardW = 340;
  const cardH = Math.round(cardW / 1.586);
  const peekY = Math.round(cardH * 0.21);

  let mode = "form";
  let phase = "edit";
  let focusKey = "number";
  let fillPct = 0;
  let order = WALLET_CARDS.map((c) => c.id);
  let timer = 0;

  const layout = document.createElement("div");
  layout.className = "co-layout";
  layout.dataset.mode = mode;

  const cardWrap = document.createElement("div");
  cardWrap.className = "co-stage";
  const mainShell = createSnapshotCard({ id: "main", width: cardW, theme: "sky", number: "4532 8810 9204 4249", holder: "ALEX RIVERA", expiry: "09/29", brand: "VISA", cvc: "842" });
  cardWrap.append(mainShell.el);

  const liveCard = createLiveCardEngine(cardW);
  liveCard.bindInteractive(mainShell.el);

  const stackWrap = document.createElement("div");
  stackWrap.className = "co-stack";
  stackWrap.hidden = true;
  stackWrap.setAttribute("role", "radiogroup");
  stackWrap.setAttribute("aria-label", "Choose a card");
  stackWrap.style.height = `${cardH + peekY * 2 + 4}px`;

  const walletSlots = WALLET_CARDS.map((c) => {
    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "co-slot";
    slot.setAttribute("role", "radio");
    slot.setAttribute("aria-label", `${c.label}, ${c.brand} ending in ${c.last4}`);
    const shell = createSnapshotCard({ id: `w-${c.id}`, width: cardW, theme: c.theme, number: `•••• •••• •••• ${c.last4}`, holder: c.holder, expiry: c.expiry, brand: c.brand, cvc: c.cvc });
    liveCard.bindInteractive(shell.el);
    slot.append(shell.el);
    slot.addEventListener("click", () => {
      if (phase === "processing" || phase === "success" || c.id === order[0]) return;
      order = [c.id, ...order.filter((id) => id !== c.id)];
      syncStack(true);
    });
    stackWrap.append(slot);
    return { slot, shell, card: c };
  });

  const panel = document.createElement("div");
  panel.className = "co-panel";
  panel.innerHTML = PANEL_HTML;
  layout.append(cardWrap, stackWrap, panel);
  root.append(layout);

  const form = panel.querySelector(".co-form");
  const walletBody = panel.querySelector(".co-wallet-body");
  const miniEl = panel.querySelector(".co-mini");
  const cardTxtEl = panel.querySelector(".co-row-cardtxt");
  const payBtns = [panel.querySelector("#co-submit-form"), panel.querySelector("#co-submit-wallet")];
  const foot = panel.querySelector(".co-foot");
  const numIn = panel.querySelector("#co-num");
  const nameIn = panel.querySelector("#co-name");
  const expIn = panel.querySelector("#co-exp");
  const cvcIn = panel.querySelector("#co-cvc");
  const tagEl = panel.querySelector(".co-tag");
  const boxes = Object.fromEntries(Array.from(panel.querySelectorAll("[data-box]")).map((el) => [el.dataset.box, el]));

  const rects = { boxes: {}, pay: { left: 22, top: 340, width: 336, height: 52 } };
  let panelRect = null;

  function activePayBtn() { return mode === "wallet" ? payBtns[1] : payBtns[0]; }

  function measureRects() {
    const pr = panel.getBoundingClientRect();
    if (!pr.width) return;
    Object.entries(boxes).forEach(([k, el]) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0) rects.boxes[k] = { x: 14 + r.left - pr.left + r.width / 2, y: 14 + r.top - pr.top + r.height / 2, w: r.width / 2 + (k === "wallet-card" ? 0 : 2), h: r.height / 2 + (k === "wallet-card" ? 0 : 2), r: k === "wallet-card" ? 16 : 14 };
    });
    const br = activePayBtn().getBoundingClientRect();
    if (br.width > 0) rects.pay = { left: br.left - pr.left, top: br.top - pr.top, width: br.width, height: br.height };
  }

  measureRects();

  const liquid = createLiquidPanel(panel, panel.querySelector(".co-lens-canvas"), () => {
    const pb = rects.pay;
    if (phase === "processing" || phase === "success") {
      const halfH = pb.height / 2;
      if (phase === "success") { const rad = halfH * 0.92; return { x: 14 + pb.left + pb.width / 2, y: 14 + pb.top + halfH, w: rad, h: rad, r: rad }; }
      const wHalf = Math.max(halfH, (pb.width / 2) * fillPct);
      return { x: 14 + pb.left + wHalf, y: 14 + pb.top + halfH, w: wHalf, h: halfH, r: halfH };
    }
    return mode === "wallet" ? rects.boxes["wallet-card"] : (rects.boxes[focusKey] || rects.boxes.number);
  });

  new ResizeObserver(() => requestAnimationFrame(measureRects)).observe(panel);

  function syncFooter() {
    if (phase === "success") {
      foot.dataset.ok = "true";
      foot.innerHTML = `<span class="co-ok-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5.5 12.5 4.2 4.2L18.5 7.8"/></svg></span><span>Paid €42.00 to KOVA Atelier (demo confirmation)</span>`;
    } else {
      foot.dataset.ok = "false";
      foot.textContent = mode === "wallet" ? "Tap a card to switch, then pay" : "Focus CVC to flip the 3D card · Click Pay to trigger WebGL fluid fill";
    }
  }

  function syncPayUi(html) {
    payBtns.forEach((btn) => { btn.dataset.phase = phase; btn.querySelector(".co-pay-txt").innerHTML = html; });
  }

  function syncStack(splashOnPromote = false) {
    const frontSlot = walletSlots.find((s) => s.card.id === order[0]) || walletSlots[0];
    walletSlots.forEach(({ slot, card }) => {
      const idx = order.indexOf(card.id);
      const front = idx === 0;
      const yPos = front ? peekY * (walletSlots.length - 1) : (walletSlots.length - 1 - idx) * peekY;
      slot.setAttribute("aria-checked", String(front));
      slot.tabIndex = front ? 0 : -1;
      slot.style.zIndex = String(front ? walletSlots.length : walletSlots.length - idx);
      slot.style.transform = `translateY(${yPos}px) scale(${front ? 1 : 0.95})`;
    });
    miniEl.style.background = CARD_THEMES[frontSlot.card.theme].back;
    cardTxtEl.textContent = `${frontSlot.card.label} ·· ${frontSlot.card.last4}`;
    if (mode === "wallet") {
      liveCard.attach(frontSlot.shell, { theme: frontSlot.card.theme, flipped: false, level: phase === "processing" ? 0.9 : 0.42, bubbles: phase === "processing", success: phase === "success" });
      if (splashOnPromote) liveCard.splash(0.95);
    }
  }

  function setMode(next) {
    mode = next;
    layout.dataset.mode = mode;
    formTab?.setAttribute("aria-checked", String(mode === "form"));
    walletTab?.setAttribute("aria-checked", String(mode === "wallet"));
    cardWrap.hidden = mode === "wallet";
    stackWrap.hidden = mode === "form";
    form.hidden = mode === "wallet";
    walletBody.hidden = mode === "form";
    if (mode === "form") {
      const info = brandOf(numIn.value.replace(/\D/g, ""));
      liveCard.attach(mainShell, { theme: info.theme, flipped: focusKey === "cvc", level: phase === "processing" ? 0.9 : 0.42, bubbles: phase === "processing", success: phase === "success" });
    } else syncStack(false);
    syncFooter();
    requestAnimationFrame(() => { measureRects(); liquid.resize(); liquid.flow(95); });
  }

  formTab?.addEventListener("click", () => setMode("form"));
  walletTab?.addEventListener("click", () => setMode("wallet"));

  function resetPayState() {
    clearTimeout(timer);
    phase = "edit";
    syncPayUi("Pay €42.00");
    liveCard.update({ level: 0.42, bubbles: false, success: false });
    liquid.setBlue(0);
    syncFooter();
    liquid.flow(90);
  }

  const bindField = (el, key, onInput) => {
    el.addEventListener("focus", () => { if (phase === "success") resetPayState(); focusKey = key; liveCard.update({ flipped: key === "cvc" }); liquid.flow(90); });
    el.addEventListener("blur", () => { if (key === "cvc") liveCard.update({ flipped: false }); });
    el.addEventListener("input", () => { panel.querySelector(`#co-err-${key}`).textContent = ""; boxes[key].dataset.invalid = "false"; onInput(); });
  };

  bindField(numIn, "number", () => {
    const raw = numIn.value.replace(/\D/g, "");
    const info = brandOf(raw);
    const digits = raw.slice(0, info.groups.reduce((a, b) => a + b, 0));
    numIn.value = groupDigits(digits, info);
    cvcIn.maxLength = info.cvc;
    tagEl.textContent = info.name;
    tagEl.dataset.on = String(Boolean(info.name));
    liveCard.update({ number: digits ? groupDigits(digits, info, "•") : "•••• •••• •••• ••••", brand: info.name || "VISA", theme: info.theme });
  });
  bindField(nameIn, "name", () => liveCard.update({ holder: (nameIn.value || "YOUR NAME").toUpperCase() }));
  bindField(expIn, "exp", () => liveCard.update({ expiry: expIn.value || "MM/YY" }));
  bindField(cvcIn, "cvc", () => liveCard.update({ cvc: cvcIn.value || "•••" }));

  function startPay() {
    if (phase === "processing") return;
    if (phase === "success") { resetPayState(); return; }
    if (mode === "form") {
      if (!luhnOk(numIn.value.replace(/\D/g, ""))) { focusKey = "number"; boxes.number.dataset.invalid = "true"; panel.querySelector("#co-err-number").textContent = "Check the card number"; numIn.focus(); liquid.flow(90); liquid.shake(); return; }
      if (nameIn.value.trim().length < 2) { focusKey = "name"; boxes.name.dataset.invalid = "true"; panel.querySelector("#co-err-name").textContent = "Add name on card"; nameIn.focus(); liquid.flow(90); liquid.shake(); return; }
    }
    clearTimeout(timer);
    measureRects();
    phase = "processing";
    fillPct = 0.25;
    syncPayUi(`Processing<span class="co-dots" aria-hidden="true"><i></i><i></i><i></i></span>`);
    liveCard.update({ flipped: false, level: 0.9, bubbles: true, success: false });
    liquid.setBlue(1);
    liquid.flow(140);
    const start = performance.now();
    const animFill = (now) => { fillPct = Math.min(1, (now - start) / 950); if (fillPct < 1 && phase === "processing") requestAnimationFrame(animFill); };
    requestAnimationFrame(animFill);
    timer = window.setTimeout(() => {
      phase = "success";
      syncPayUi(`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="co-check" d="m5.5 12.5 4.2 4.2L18.5 7.8"/></svg>`);
      syncFooter();
      liveCard.update({ level: 0.48, bubbles: false, success: true });
      liveCard.splash(1.4);
      liquid.ripple(rects.pay.left + rects.pay.width / 2, rects.pay.top + rects.pay.height / 2, 1.6);
      timer = window.setTimeout(resetPayState, 6500);
    }, 1050);
  }

  form.addEventListener("submit", (e) => { e.preventDefault(); startPay(); });
  payBtns[1].addEventListener("click", startPay);
  panel.addEventListener("pointerenter", () => { panelRect = panel.getBoundingClientRect(); });
  panel.addEventListener("pointermove", (e) => { const r = panelRect || panel.getBoundingClientRect(); liquid.pointer(e.clientX - r.left, e.clientY - r.top, true); });
  panel.addEventListener("pointerleave", () => { panelRect = null; liquid.pointer(0, 0, false); });
  window.addEventListener("kova-theme-change", (ev) => liquid.setDark(Boolean(ev.detail?.isDark)));

  liveCard.attach(mainShell, { theme: "sky", number: "4532 8810 9204 4249", holder: "ALEX RIVERA", expiry: "09/29", brand: "VISA", cvc: "842" });
  syncStack(false);
  releaseSnapshotGl();
}
