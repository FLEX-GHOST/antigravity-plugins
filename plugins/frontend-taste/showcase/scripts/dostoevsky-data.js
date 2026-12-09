export const SPREADS = [
  {
    rightPart: "الطبعة الأدبية الكاملة · ١٨٦٦",
    rightTitle: "الجريمة والعقاب",
    rightAuthor: "فيودور ميخائيلوفيتش دوستويفسكي",
    rightBody: "في مطلع شهر تموز شديد القيظ، قُبيل المساء، غادر شابٌ غرفته الصغيرة التي كان يستأجرها في زقاق ضيّق بسان بطرسبرغ، وخرج إلى الشارع متمهّلاً كمن يتردد في أمرٍ جلل.",
    rightPage: "ص ١٢",
    leftTitle: "الجزء الأول · الفصل الأول",
    leftQuote: "«إنّ الإنسان يعتاد كلّ شيء، أيّها الوغد!» — هكذا همس راسكولنيكوف وهو يعدّ الخطوات السبعمائة والثلاثين من باب منزله.",
    leftBody: "كانت الغرفة أشبه بخزانة أو تابوت تحت السقف، تتكدس فيها الكتب الصفراء وتتشابك أفكار العزلة والفقر والكبرياء.",
    leftPage: "ص ١٣",
  },
  {
    rightPart: "الجزء الثاني · هواجس سان بطرسبرغ",
    rightTitle: "الشوارع الخانقة والارتباك",
    rightAuthor: "راسكولنيكوف",
    rightBody: "اختلط ضجيج العربات ورائحة الطلاء والغبار بحمّى داخلية لم تهدأ. كلّ نظرة عابرة على الجسر كانت تبدو له وكأنها تقرأ ما أخفاه في أعماق صدره.",
    rightPage: "ص ٨٤",
    leftTitle: "ثقل السرّ",
    leftQuote: "«الألم والمعاناة لا بدّ منهما دائماً للذكاء الواسع والقلب العميق؛ فالعظماء لا بدّ أن يشعروا بحزنٍ عظيم على هذه الأرض.»",
    leftBody: "لم يكن العقاب بانتظار المحكمة، بل بدأ في اللحظة الأولى التي انعزل فيها عن وجوه الناس وعن نفسه.",
    leftPage: "ص ٨٥",
  },
  {
    rightPart: "الجزء الرابع · لقاء سونيا",
    rightTitle: "المصباح الخافت والاعتراف",
    rightAuthor: "سونيا مارميلادوفا",
    rightBody: "في تلك الغرفة الفقيرة ذات الزوايا غير المنتظمة، جلس أمام سونيا يبحث عن صوتٍ صادق لا يدينه ببرود، بل يشاركه ثقل الإنسانية كلها.",
    rightPage: "ص ٣١٦",
    leftTitle: "كسر الصمت",
    leftQuote: "«اذهب الآن، في هذه اللحظة، وقف عند مفترق الطرق، وقبّل الأرض التي دنّستها، ثم قل للعالم كله بصوتٍ عالٍ: لقد قتلت!»",
    leftBody: "لأول مرة منذ أسابيع طويلة، شعر أن الجدار الجليدي حول قلبه يتصدّع أمام رحمةٍ لا تطلب ثمناً.",
    leftPage: "ص ٣١٧",
  },
  {
    rightPart: "الخاتمة · ضفاف النهر السيبيري",
    rightTitle: "بداية حكايةٍ جديدة",
    rightAuthor: "فيودور دوستويفسكي",
    rightBody: "امتدّت السهوب السيبيرية الفسيحة تحت سماء صافية، وهناك بعيداً عن أزقة المدينة الضيقة، بدأت روح راسكولنيكوف تستيقظ من كابوسها الطويل.",
    rightPage: "ص ٥٤٢",
    leftTitle: "البعث الإنساني",
    leftQuote: "«هنا تبدأ قصة جديدة: قصة تجدّد إنسان بالتدريج، قصة بعثه وانتقاله من عالم إلى عالم آخر مجهول تماماً.»",
    leftBody: "أُغلق فصل العقاب الجاف ليفتح أمامه أفق الحياة والعمل والحب الذي أعاد إليه معناه الإنساني.",
    leftPage: "ص ٥٤٣",
  },
];

export function createPageAudio() {
  let ctx = null;
  function playRustle(vel = 1) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      if (ctx.state === "suspended") ctx.resume();
      const dur = 0.24;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      let smooth = 0.5;
      for (let i = 0; i < len; i++) {
        if (i % 120 === 0) smooth = 0.35 + Math.random() * 0.65;
        const env = Math.sin((i / len) * Math.PI) * Math.pow(1 - i / len, 0.45);
        ch[i] = (Math.random() * 2 - 1) * env * smooth * 0.42;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.Q.value = 1.25;
      const t = ctx.currentTime + 0.005;
      filt.frequency.setValueAtTime(1650 + Math.min(500, vel * 220), t);
      filt.frequency.exponentialRampToValueAtTime(540, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.004, t + dur);
      src.connect(filt).connect(g).connect(ctx.destination);
      src.start(t);
    } catch {}
  }
  return { playRustle };
}

export function rightFaceHtml(s) {
  return `
    <div class="fp-sheet fp-sheet-right">
      <div>
        <span class="flip-ornament">${s.rightPart}</span>
        <h4 class="flip-book-title">${s.rightTitle}</h4>
        <div class="flip-author">${s.rightAuthor}</div>
        <p class="flip-prose" style="margin-top:.65rem;">${s.rightBody}</p>
      </div>
      <div class="flip-folio"><span>الجريمة والعقاب</span><span>${s.rightPage}</span></div>
    </div>
  `;
}

export function leftFaceHtml(s) {
  return `
    <div class="fp-sheet fp-sheet-left">
      <div>
        <span class="flip-ornament">${s.leftTitle}</span>
        <blockquote class="flip-quote" style="margin:.55rem 0;">${s.leftQuote}</blockquote>
        <p class="flip-prose">${s.leftBody}</p>
      </div>
      <div class="flip-folio"><span>دوستويفسكي</span><span>${s.leftPage}</span></div>
    </div>
  `;
}
