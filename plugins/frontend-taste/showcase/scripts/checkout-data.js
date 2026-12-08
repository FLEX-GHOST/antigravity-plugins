export const PANEL_HTML = `
  <span class="co-glass" aria-hidden="true"></span>
  <canvas class="co-lens-canvas" aria-hidden="true"></canvas>
  <div class="co-head">
    <div class="co-merchant"><span class="co-kicker">Pay to</span><div class="co-mname">KOVA Atelier</div></div>
    <div class="co-amount">€42.00</div>
  </div>
  <form class="co-form" novalidate>
    <div class="co-field co-wide">
      <label class="co-label" for="co-num">Card number</label>
      <div class="co-box" data-box="number"><input id="co-num" class="co-input" inputmode="numeric" value="4532 8810 9204 4249" /><span class="co-tag" data-on="true">VISA</span></div>
      <span class="co-err" id="co-err-number"></span>
    </div>
    <div class="co-field co-wide">
      <label class="co-label" for="co-name">Name on card</label>
      <div class="co-box" data-box="name"><input id="co-name" class="co-input" value="Alex Rivera" /></div>
      <span class="co-err" id="co-err-name"></span>
    </div>
    <div class="co-field">
      <label class="co-label" for="co-exp">Expiry</label>
      <div class="co-box" data-box="exp"><input id="co-exp" class="co-input" inputmode="numeric" value="09/29" maxlength="5" /></div>
      <span class="co-err" id="co-err-exp"></span>
    </div>
    <div class="co-field">
      <label class="co-label" for="co-cvc">CVC (flips card)</label>
      <div class="co-box" data-box="cvc"><input id="co-cvc" class="co-input" inputmode="numeric" value="842" maxlength="4" /></div>
      <span class="co-err" id="co-err-cvc"></span>
    </div>
    <div class="co-field co-wide"><button type="submit" id="co-submit-form" class="co-pay" data-phase="edit"><span class="co-pay-txt">Pay €42.00</span></button></div>
  </form>
  <div class="co-wallet-body" hidden>
    <div class="co-rows">
      <div class="co-row" data-box="wallet-card"><span class="co-row-k">Card</span><span class="co-row-v"><span class="co-mini"></span><span class="co-row-cardtxt"></span></span></div>
      <div class="co-row"><span class="co-row-k">Total</span><span class="co-row-v">€42.00</span></div>
    </div>
    <button type="button" id="co-submit-wallet" class="co-pay" data-phase="edit"><span class="co-pay-txt">Pay €42.00</span></button>
  </div>
  <p class="co-foot" aria-live="polite">Focus CVC to flip the 3D card · Click Pay to trigger WebGL fluid fill</p>
`;

export const WALLET_CARDS = [
  { id: "sky", label: "Kova Sky", theme: "sky", brand: "VISA", last4: "4242", holder: "ALEX RIVERA", expiry: "09/29", cvc: "842" },
  { id: "glass", label: "Kova Glass", theme: "glass", brand: "Mastercard", last4: "4444", holder: "ALEX RIVERA", expiry: "12/28", cvc: "319" },
  { id: "deep", label: "Kova Deep", theme: "deep", brand: "AMEX", last4: "0005", holder: "ALEX RIVERA", expiry: "01/30", cvc: "6041" },
];

export function brandOf(digits) {
  if (/^3[47]/.test(digits)) return { name: "AMEX", theme: "deep", groups: [4, 6, 5], cvc: 4 };
  if (/^(5[1-5]|2[2-7])/.test(digits)) return { name: "Mastercard", theme: "glass", groups: [4, 4, 4, 4], cvc: 3 };
  if (/^4/.test(digits)) return { name: "VISA", theme: "sky", groups: [4, 4, 4, 4], cvc: 3 };
  return { name: "", theme: "sky", groups: [4, 4, 4, 4], cvc: 3 };
}

export function groupDigits(digits, info, pad = "") {
  const parts = [];
  let cursor = 0;
  for (const g of info.groups) {
    let seg = digits.slice(cursor, cursor + g);
    if (pad) seg = seg.padEnd(g, pad);
    if (seg) parts.push(seg);
    cursor += g;
  }
  return parts.join(" ");
}

export function luhnOk(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let n = Number(digits[digits.length - 1 - i]);
    if (i % 2) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return digits.length > 11 && sum % 10 === 0;
}
