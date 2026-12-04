(() => {
  'use strict';

  /* ============================ config ============================ */
  const CFG = {
    anchor: Date.UTC(2024, 9, 1),   // 1 октября 2024
    anchorValue: 2e36,              // 2 ундециллиона ₽ по сообщениям СМИ
    doublingDays: 7,
    usdRate: 92,
    gdpRu: 2.0e14,
    gdpWorldRub: 1.01e16,
    alphabetCapRub: 2.2e14,
    iphone: 99990,
    coffee: 250,
    issTicket: 5.1e9,
    flatMsk: 2.0e7,
    alphabetRevenueRub: 3.3e13,
  };

  // Короткая публичная ссылка (TinyURL → GitHub Pages, работает и в РФ).
  const SHARE_URL = 'https://tinyurl.com/dolg-rossii';

  const MS_DAY = 864e5;
  const PERIOD = CFG.doublingDays * MS_DAY;
  const LOAD_TIME = Date.now();
  const SLIDER_END = LOAD_TIME + 366 * MS_DAY;
  const LN2_PER_MS = Math.LN2 / PERIOD;

  const debtAt = (ms) => CFG.anchorValue * Math.exp(LN2_PER_MS * (ms - CFG.anchor));

  /* ---------- arbitrary precision debt: all 70+ digits ---------- */
  const BIG_SCALE = 10n ** 100n;
  const BIG_PERIOD = BigInt(PERIOD);
  const BIG_ANCHOR = BigInt(CFG.anchor);

  const BIG_LN2 = (() => {
    let sum = 0n;
    let pow3 = 3n;
    for (let k = 0n; ; k++) {
      const term = BIG_SCALE / (pow3 * (2n * k + 1n));
      if (term === 0n) break;
      sum += term;
      pow3 *= 9n;
    }
    return 2n * sum;
  })();

  function bigExpScaled(x) {
    let sum = BIG_SCALE;
    let term = BIG_SCALE;
    for (let k = 1n; ; k++) {
      term = (term * x) / (BIG_SCALE * k);
      if (term === 0n) break;
      sum += term;
    }
    return sum;
  }

  function bigDebt(ms) {
    const elapsed = BigInt(ms) - BIG_ANCHOR;
    const base = 2n * 10n ** 36n;
    if (elapsed <= 0n) return base;
    const n = elapsed / BIG_PERIOD;
    const r = elapsed % BIG_PERIOD;
    const x = (BIG_LN2 * r) / BIG_PERIOD;
    const e = bigExpScaled(x);
    return (base * (1n << n) * e) / BIG_SCALE;
  }

  /* ============================ helpers ============================ */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '+': '⁺' };
  const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');

  function fmtDate(ms, withTime = false) {
    const d = new Date(ms);
    let s = `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    if (withTime) {
      s += `, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    }
    return s;
  }

  function fmtShort(ms, shortYear = false) {
    const d = new Date(ms);
    const y = shortYear ? String(d.getFullYear()).slice(2) : d.getFullYear();
    return `${MONTHS_SHORT[d.getMonth()]} ${y}`;
  }

  function sci(v, digits = 6) {
    if (!isFinite(v) || v <= 0) return { m: '0', e: 0 };
    let e = Math.floor(Math.log10(v));
    let m = v / Math.pow(10, e);
    if (m >= 10) { m /= 10; e += 1; }
    if (m < 1) { m *= 10; e -= 1; }
    let s = m.toFixed(digits);
    if (parseFloat(s) >= 10) {
      e += 1;
      s = (m / 10).toFixed(digits);
    }
    return { m: s.replace('.', ','), e };
  }

  const sciText = (v, digits = 6) => {
    const { m, e } = sci(v, digits);
    return `${m}×10${sup(e)}`;
  };

  function plural(n, forms) {
    const abs = Math.abs(n) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (last === 1) return forms[0];
    if (last >= 2 && last <= 4) return forms[1];
    return forms[2];
  }

  const el = {
    headerDebt: $('#headerDebt'),
    segDisplay: $('#segDisplay'),
    segExp: $('#segExp'),
    segWrap: $('#segWrap'),
    fullDebt: $('#fullDebt'),
    fullLabelText: $('#fullLabelText'),
    digitCount: $('#digitCount'),
    digitWord: $('#digitWord'),
    debtScale: $('#debtScale'),
    wallSci: $('#wallSci'),
    wallYears: $('#wallYears'),
    modeShort: $('#modeShort'),
    modeFull: $('#modeFull'),
    usd: $('#debtUsd'),
    date: $('#debtDate'),
    statSec: $('#statSec'),
    statDay: $('#statDay'),
    statCountdown: $('#statCountdown'),
    statDoublings: $('#statDoublings'),
    sessionPlus: $('#sessionPlus'),
    sessionPct: $('#sessionPct'),
    tmDate: $('#tmDate'),
    tmMantissa: $('#tmMantissa'),
    tmExp: $('#tmExp'),
    tmBadge: $('#tmBadge'),
    tmMin: $('#tmMin'),
    tmMax: $('#tmMax'),
    range: $('#tmRange'),
    paySec: $('#paySec'),
    paySecNote: $('#paySecNote'),
    payAlphabet: $('#payAlphabet'),
    payWorld: $('#payWorld'),
    tickerA: $('#tickerA'),
    tickerB: $('#tickerB'),
    toast: $('#toast'),
    counterCard: $('#counterCard'),
    tickRing: $('#tickRing'),
    boardBtn: $('#boardBtn'),
    boardExit: $('#boardExit'),
    scrollProgress: $('#scrollProgress'),
  };

  /* ============================ rolling digit display ============================ */
  const SIG_DIGITS = 12;
  const REEL_EM = 1.16; // высота одной цифры в ленте, совпадает с CSS
  const segCells = [];
  const fullGroups = [];

  function buildSegDisplay() {
    el.segDisplay.innerHTML = '';
    segCells.length = 0;
    for (let g = 0; g < SIG_DIGITS / 3; g++) {
      const group = document.createElement('span');
      group.className = 'seg-group';
      for (let i = 0; i < 3; i++) {
        const cell = document.createElement('span');
        cell.className = 'digit';
        const strip = document.createElement('span');
        strip.className = 'digit__strip';
        for (let d = 0; d <= 9; d++) {
          const num = document.createElement('b');
          num.textContent = d;
          strip.appendChild(num);
        }
        cell.appendChild(strip);
        group.appendChild(cell);
        segCells.push({ cell, strip, d: -1 });
      }
      el.segDisplay.appendChild(group);
    }
  }

  /* Полная запись — тоже колёса: каждая цифра едет по своей ленте.
     Индекс ячейки = позиция разряда справа (0 — единицы), поэтому
     при росте числа разряды не «съезжают». */
  const FULL_REEL_EM = 1.16;
  const fullCells = [];
  let fullCapacity = 0;

  function makeFullCell() {
    const cell = document.createElement('span');
    cell.className = 'fd';
    const strip = document.createElement('span');
    strip.className = 'fd__strip';
    // 0…9 и ещё один 0: переход 9→0 крутится вперёд, как у одометра.
    for (let d = 0; d <= 10; d++) {
      const num = document.createElement('b');
      num.textContent = d % 10;
      strip.appendChild(num);
    }
    cell.appendChild(strip);
    return { cell, strip, d: -1, pos: 0 };
  }

  function buildFullDebt(minDigits = 0) {
    const groupsNeeded = Math.max(12, Math.ceil(minDigits / 3) + 4);
    el.fullDebt.innerHTML = '';
    fullGroups.length = 0;
    fullCells.length = 0;
    fullCapacity = groupsNeeded * 3;

    for (let g = groupsNeeded - 1; g >= 0; g--) {
      const group = document.createElement('span');
      group.className = 'full-group';
      group.hidden = true;
      for (let i = 2; i >= 0; i--) {
        const slot = makeFullCell();
        group.appendChild(slot.cell);
        fullCells[g * 3 + i] = slot;
      }
      el.fullDebt.appendChild(group);
      fullGroups[g] = group;
    }
  }

  function paintDigits(digits) {
    for (let i = 0; i < segCells.length; i++) {
      const digit = Number(digits[i] ?? 0);
      const slot = segCells[i];
      if (slot.d === digit) continue;
      slot.d = digit;
      slot.cell.dataset.d = digit;
      slot.strip.style.transform = `translateY(${(-digit * REEL_EM).toFixed(3)}em)`;
    }
  }

  /* Короткое табло: 12 старших цифр. Считаем по float — этого хватает
     с запасом (double точен до ~15–16 значащих цифр), зато каждый тик
     стоит копейки и одинаково быстро работает на телефоне. */
  function renderShortDebt(value) {
    const exp10 = Math.floor(Math.log10(value));
    const exp = exp10 - (SIG_DIGITS - 1);
    const sig = value.toExponential(SIG_DIGITS - 1).split('e')[0].replace('.', '');

    paintDigits(sig);
    el.segExp.textContent = exp;
    el.segWrap.setAttribute('aria-label', `Сумма штрафа: ${sig}, умножить на десять в степени ${exp}, рублей`);
  }

  /* Полная запись: точный BigInt, 71 знак. Значение пересчитываем раз
     в секунду (иначе младшие разряды мельтешат), но каждая изменившаяся
     цифра плавно доворачивается на своём колесе. */
  function renderFullDebt(text) {
    const len = text.length;
    if (len > fullCapacity) buildFullDebt(len);
    el.digitCount.textContent = len;
    el.digitWord.textContent = plural(len, ['цифра', 'цифры', 'цифр']);

    // Лента, застрявшая на дубле нуля после 9→0, тихо возвращается в начало.
    for (const slot of fullCells) {
      if (slot.pos !== 10) continue;
      slot.strip.classList.add('fd__strip--snap');
      slot.strip.style.transform = 'translateY(0em)';
      void slot.strip.offsetHeight;
      slot.strip.classList.remove('fd__strip--snap');
      slot.pos = 0;
    }

    for (let power = 0; power < fullCells.length; power++) {
      const slot = fullCells[power];
      const digit = power < len ? text.charCodeAt(len - 1 - power) - 48 : -1;
      slot.cell.hidden = digit < 0;
      if (digit < 0 || slot.d === digit) continue;

      const prev = slot.d;
      slot.d = digit;
      // Число только растёт, поэтому колесо всегда крутится вперёд.
      const pos = prev === 9 && digit === 0 ? 10 : digit;
      slot.pos = pos;
      slot.strip.style.transform = `translateY(${(-pos * FULL_REEL_EM).toFixed(3)}em)`;
    }

    for (let g = 0; g < fullGroups.length; g++) {
      const group = fullGroups[g];
      const visible = g * 3 < len;
      group.hidden = !visible;
      group.classList.toggle('is-live', visible && g < 2);
      group.classList.toggle('is-last', visible && g === 0);
    }
  }

  /* Раз в секунду по карточке пробегает тонкое кольцо — видно, что тик случился. */
  function pulseTick() {
    if (reduceMotion || !el.tickRing) return;
    el.tickRing.classList.remove('is-on');
    void el.tickRing.offsetWidth;
    el.tickRing.classList.add('is-on');
  }

  /* ============================ display modes ============================ */
  const MODE_KEY = 'debt-display-mode';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = 'full';
  let counterFrame = null;
  let nextCounterAt = 0;
  let lastFullAt = 0;
  let fullText = '';

  function loadMode() {
    try {
      return localStorage.getItem(MODE_KEY) === 'short' ? 'short' : 'full';
    } catch (e) {
      return 'full';
    }
  }

  function applyMode(next, persist = true) {
    mode = next === 'short' ? 'short' : 'full';
    document.body.dataset.mode = mode;
    el.modeShort.setAttribute('aria-pressed', String(mode === 'short'));
    el.modeFull.setAttribute('aria-pressed', String(mode === 'full'));
    el.fullLabelText.textContent = mode === 'full' ? 'все цифры долга' : 'полная запись';
    el.debtScale.hidden = mode !== 'full';
    if (persist) {
      try { localStorage.setItem(MODE_KEY, mode); } catch (e) { /* приватный режим */ }
    }
  }

  function counterDelay() {
    // Бегущее табло живёт всегда — и в «Упрощённо», и в «Все цифры».
    // Полная 71-значная запись внутри updateCounter сама тормозится до 1 раза в секунду.
    return 100;
  }

  /* rAF вместо setInterval: на телефоне таймеры плывут и душатся,
     а кадры идут ровно. Полную запись обновляем не чаще раза в секунду. */
  function counterLoop(ts) {
    counterFrame = requestAnimationFrame(counterLoop);
    if (document.hidden) {
      nextCounterAt = ts;
      return;
    }
    if (ts < nextCounterAt) return;
    nextCounterAt = ts + counterDelay();
    updateCounter(ts);
  }

  function scheduleCounter() {
    if (counterFrame !== null) cancelAnimationFrame(counterFrame);
    nextCounterAt = 0;
    counterFrame = requestAnimationFrame(counterLoop);
  }

  function setMode(next) {
    applyMode(next);
    lastFullAt = 0;
    fullText = '';
    updateCounter(performance.now());
    scheduleCounter();
  }

  /* ============================ live counter ============================ */
  function updateCounter(stamp = performance.now()) {
    const now = Date.now();
    const debt = debtAt(now);

    renderShortDebt(debt);

    if (!fullText || stamp - lastFullAt >= 1000) {
      fullText = bigDebt(now).toString();
      lastFullAt = stamp;
      renderFullDebt(fullText);
      pulseTick();
    }

    el.headerDebt.textContent = `${sciText(debt, 3)} ₽`;
    el.usd.textContent = sciText(debt / CFG.usdRate, 4);
    el.date.textContent = fmtDate(now, true);

    if (mode === 'full') {
      el.wallSci.textContent = sciText(debt, 4);
      el.wallYears.textContent = sciText(debt / 1e9 / (365.2425 * 86400), 2);
    }

    const perSec = debt * Math.LN2 / (CFG.doublingDays * 86400);
    const perDay = debt * (Math.pow(2, 1 / CFG.doublingDays) - 1);
    el.statSec.textContent = `${sciText(perSec, 3)} ₽/с`;
    el.statDay.textContent = `${sciText(perDay, 3)} ₽`;

    const elapsed = now - CFG.anchor;
    const next = CFG.anchor + (Math.floor(elapsed / PERIOD) + 1) * PERIOD;
    const left = Math.max(0, next - now);
    const d = Math.floor(left / MS_DAY);
    const h = Math.floor((left % MS_DAY) / 36e5);
    const mi = Math.floor((left % 36e5) / 6e4);
    const s = Math.floor((left % 6e4) / 1e3);
    el.statCountdown.textContent = `${d} д ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    el.statDoublings.textContent = (elapsed / PERIOD).toFixed(1).replace('.', ',');

    const session = debt - debtAt(LOAD_TIME);
    el.sessionPlus.textContent = sciText(session, 5);
    const pct = (session / debt) * 100;
    el.sessionPct.textContent = pct.toFixed(6).replace('.', ',');
  }

  /* ============================ ticker ============================ */
  function updateTicker() {
    const debt = debtAt(Date.now());
    const perSec = debt * Math.LN2 / (CFG.doublingDays * 86400);
    const parts = [
      'LIVE',
      `долг: ${sciText(debt, 3)} ₽`,
      `рост: ${sciText(perSec, 2)} ₽/сек`,
      'Google не заплатил',
      `это ${sciText(debt / CFG.gdpWorldRub, 2)} ВВП мира`,
      'штраф удваивается каждую неделю',
      'названия чисел закончились ещё в 2024-м',
      `в долларах: ${sciText(debt / CFG.usdRate, 2)}`,
      'счётчик не является официальным',
    ];
    const html = parts.map((p) => `<span>${p}</span><i>·</i>`).join('');
    el.tickerA.innerHTML = html;
    el.tickerB.innerHTML = html;
  }

  /* ============================ comparisons ============================ */
  const COMPARE = [
    { icon: '🌍', name: 'ВВП мира', price: CFG.gdpWorldRub, label: '≈ 1,0×10¹⁶ ₽', note: 'Всё, что страны производят за год.' },
    { icon: '🏭', name: 'ВВП России', price: CFG.gdpRu, label: '≈ 2,0×10¹⁴ ₽', note: 'Годовой выпуск российской экономики.' },
    { icon: '📈', name: 'Капитализация Alphabet', price: CFG.alphabetCapRub, label: '≈ 2,2×10¹⁴ ₽', note: 'Вся Google целиком, по биржевой оценке.' },
    { icon: '🚀', name: 'Билет на МКС', price: CFG.issTicket, label: '≈ 5×10⁹ ₽', note: 'Полёт к станции, очень примерно.' },
    { icon: '🏠', name: 'Квартира в Москве', price: CFG.flatMsk, label: '≈ 2×10⁷ ₽', note: 'Средняя, без ремонта мечты.' },
    { icon: '📱', name: 'iPhone', price: CFG.iphone, label: '99 990 ₽', note: 'Новый, в плёнке.' },
  ];

  function renderCompare() {
    const debt = debtAt(Date.now());
    const grid = $('#compareGrid');
    grid.innerHTML = COMPARE.map((c, i) => {
      const ratio = debt / c.price;
      const { m, e } = sci(ratio, 2);
      const width = clamp((Math.log10(ratio) / 72) * 100, 6, 100);
      return `
        <article class="cc reveal" style="--i:${i % 3}">
          <div class="cc__top">
            <span class="cc__icon" aria-hidden="true">${c.icon}</span>
            <span class="cc__price">${c.label}</span>
          </div>
          <h3 class="cc__name">${c.name}</h3>
          <div class="cc__ratio">${m}×10<sup>${e}</sup></div>
          <p class="cc__note">во столько раз долг больше. ${c.note}</p>
          <div class="cc__bar"><span data-w="${width.toFixed(1)}"></span></div>
        </article>`;
    }).join('');
  }

  function updatePay() {
    const debt = debtAt(Date.now());
    const yearsSec = debt / (365.25 * 86400);
    const yearsAlphabet = debt / CFG.alphabetRevenueRub;
    const yearsWorld = debt / CFG.gdpWorldRub;
    const universe = 1.38e10;

    el.paySec.textContent = `${sciText(yearsSec, 2)} лет`;
    el.paySecNote.textContent = `Это в ${sciText(yearsSec / universe, 2)} раз дольше возраста Вселенной (13,8 млрд лет).`;
    el.payAlphabet.textContent = `${sciText(yearsAlphabet, 2)} лет`;
    el.payWorld.textContent = `${sciText(yearsWorld, 2)} лет`;
  }

  /* ============================ chart + time machine ============================ */
  const canvas = $('#debtChart');
  const chartWrap = $('#chartWrap');
  const chartTip = $('#chartTip');
  const ctx = canvas.getContext('2d');

  const chartState = { w: 0, h: 0, pad: { l: 62, r: 18, t: 24, b: 30 }, hover: null };
  let selTime = Date.now();
  let toastTimer = null;

  const getRange = () => ({
    logMin: Math.log10(CFG.anchorValue),
    logMax: Math.log10(debtAt(SLIDER_END)) + 0.3,
  });

  function drawChart() {
    const { w, h, pad } = chartState;
    if (!w || !h) return;

    const { logMin, logMax } = getRange();
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const bottom = pad.t + plotH;
    const t0 = CFG.anchor;
    const t1 = SLIDER_END;
    const now = Math.min(Date.now(), t1);

    const X = (t) => pad.l + ((t - t0) / (t1 - t0)) * plotW;
    const Y = (v) => pad.t + (1 - (Math.log10(v) - logMin) / (logMax - logMin)) * plotH;

    ctx.clearRect(0, 0, w, h);

    /* horizontal grid */
    const span = logMax - logMin;
    const steps = [3, 6, 9, 12, 18, 24];
    const step = steps.find((s) => span / s <= 7) || 30;
    ctx.font = '11px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const first = Math.ceil(logMin / step) * step;
    for (let e = first; e <= logMax; e += step) {
      const yy = Y(Math.pow(10, e));
      ctx.strokeStyle = 'rgba(255,255,255,.065)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pad.l, yy);
      ctx.lineTo(w - pad.r, yy);
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = '11px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = 'rgba(139,147,163,.9)';
      ctx.fillText('10', pad.l - 16, yy);
      ctx.textAlign = 'left';
      ctx.font = '8px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
      ctx.fillStyle = 'rgba(198,255,74,.8)';
      ctx.fillText(String(e), pad.l - 15, yy - 5);
    }

    /* vertical grid */
    ctx.font = '11px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const ticks = w < 640 ? 3 : 5;
    for (let i = 0; i <= ticks; i++) {
      const t = t0 + (t1 - t0) * (i / ticks);
      const xx = X(t);
      ctx.strokeStyle = 'rgba(255,255,255,.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xx, pad.t);
      ctx.lineTo(xx, bottom);
      ctx.stroke();
      ctx.fillStyle = 'rgba(139,147,163,.85)';
      ctx.textAlign = i === 0 ? 'left' : i === ticks ? 'right' : 'center';
      ctx.fillText(fmtShort(t, w < 640), xx, bottom + 11);
    }

    const path = (from, to) => {
      const px = Math.max(2, Math.ceil(X(to) - X(from)));
      ctx.beginPath();
      for (let i = 0; i <= px; i++) {
        const t = from + ((to - from) * i) / px;
        const xx = X(t);
        const yy = Y(debtAt(t));
        if (i === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
    };

    /* area under past */
    const area = ctx.createLinearGradient(pad.l, 0, w - pad.r, 0);
    area.addColorStop(0, 'rgba(198,255,74,.10)');
    area.addColorStop(1, 'rgba(198,255,74,.26)');
    path(t0, now);
    ctx.lineTo(X(now), bottom);
    ctx.lineTo(X(t0), bottom);
    ctx.closePath();
    ctx.fillStyle = area;
    ctx.fill();

    /* past line */
    path(t0, now);
    ctx.strokeStyle = '#c6ff4a';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(198,255,74,.5)';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;

    /* future */
    if (now < t1) {
      path(now, t1);
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = '#ff7a45';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    /* now marker */
    const xn = X(now);
    ctx.setLineDash([2, 5]);
    ctx.strokeStyle = 'rgba(255,255,255,.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xn, pad.t);
    ctx.lineTo(xn, bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    const yn = Y(debtAt(now));
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(xn, yn, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,.6)';
    ctx.font = '10px "JetBrains Mono", "Cascadia Code", Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('сейчас', Math.min(xn + 8, w - pad.r - 38), pad.t + 6);

    /* selected marker */
    const xs = X(selTime);
    const ys = Y(debtAt(selTime));
    ctx.fillStyle = 'rgba(255,122,69,.18)';
    ctx.beginPath();
    ctx.arc(xs, ys, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7a45';
    ctx.beginPath();
    ctx.arc(xs, ys, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    /* hover crosshair */
    if (chartState.hover != null) {
      const xh = X(chartState.hover);
      const yh = Y(debtAt(chartState.hover));
      ctx.strokeStyle = 'rgba(255,255,255,.2)';
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xh, pad.t);
      ctx.lineTo(xh, bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(xh, yh, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function resizeChart() {
    const r = chartWrap.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    chartState.w = Math.max(280, r.width);
    chartState.h = Math.max(220, r.height);
    chartState.pad.l = chartState.w < 560 ? 48 : 62;
    canvas.width = Math.round(chartState.w * dpr);
    canvas.height = Math.round(chartState.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawChart();
  }

  function setSel(ms, syncSlider) {
    selTime = clamp(ms, CFG.anchor, SLIDER_END);
    const debt = debtAt(selTime);
    const { m, e } = sci(debt, 3);

    el.tmMantissa.textContent = m;
    el.tmExp.textContent = e;
    el.tmDate.textContent = fmtDate(selTime);

    const now = Date.now();
    let kind = 'now';
    let text = 'сейчас';
    if (selTime < now - MS_DAY) { kind = 'past'; text = 'прошлое'; }
    else if (selTime > now + MS_DAY) { kind = 'future'; text = 'прогноз'; }
    el.tmBadge.textContent = text;
    el.tmBadge.className = `badge badge--${kind}`;

    const pct = ((selTime - CFG.anchor) / (SLIDER_END - CFG.anchor)) * 100;
    el.range.style.setProperty('--fill', pct.toFixed(2) + '%');
    if (syncSlider) {
      el.range.value = Math.round((selTime - CFG.anchor) / MS_DAY);
    }
    drawChart();
  }

  function timeFromEvent(e) {
    const r = canvas.getBoundingClientRect();
    const a = chartState.pad.l;
    const b = r.width - chartState.pad.r;
    const ratio = clamp((e.clientX - r.left - a) / (b - a), 0, 1);
    return CFG.anchor + ratio * (SLIDER_END - CFG.anchor);
  }

  function showTip(clientX, clientY, t) {
    const { m, e } = sci(debtAt(t), 4);
    chartTip.innerHTML = `${fmtDate(t, true)}<b>${m}×10${sup(e)} ₽</b>`;
    chartTip.hidden = false;

    const wr = chartWrap.getBoundingClientRect();
    const tw = chartTip.offsetWidth;
    const left = clamp(clientX - wr.left, tw / 2 + 6, wr.width - tw / 2 - 6);
    const top = clamp(clientY - wr.top, 64, wr.height - 16);
    chartTip.style.left = left + 'px';
    chartTip.style.top = top + 'px';
  }

  function initChart() {
    el.tmMin.textContent = fmtShort(CFG.anchor);
    el.tmMax.textContent = fmtShort(SLIDER_END);
    el.range.max = Math.floor((SLIDER_END - CFG.anchor) / MS_DAY);
    el.range.value = Math.round((Date.now() - CFG.anchor) / MS_DAY);

    setSel(Date.now(), true);
    resizeChart();

    if ('ResizeObserver' in window) {
      new ResizeObserver(() => resizeChart()).observe(chartWrap);
    } else {
      window.addEventListener('resize', resizeChart);
    }

    el.range.addEventListener('input', () => {
      $$('.chip').forEach((b) => b.classList.remove('is-active'));
      setSel(CFG.anchor + Number(el.range.value) * MS_DAY, false);
    });

    $$('.chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('.chip').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        const mode = btn.dataset.tm;
        if (mode === 'now') setSel(Date.now(), true);
        else if (mode === '6m') setSel(Date.now() + 183 * MS_DAY, true);
        else if (mode === '1y') setSel(Date.now() + 365 * MS_DAY, true);
        else setSel(SLIDER_END, true);
      });
    });

    chartWrap.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      chartState.hover = timeFromEvent(e);
      drawChart();
      showTip(e.clientX, e.clientY, chartState.hover);
    });

    chartWrap.addEventListener('pointerleave', () => {
      chartState.hover = null;
      chartTip.hidden = true;
      drawChart();
    });

    chartWrap.addEventListener('click', (e) => {
      const t = timeFromEvent(e);
      const snapped = CFG.anchor + Math.round((t - CFG.anchor) / MS_DAY) * MS_DAY;
      $$('.chip').forEach((b) => b.classList.remove('is-active'));
      setSel(snapped, true);
    });
  }

  /* ============================ ui extras ============================ */
  function toast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2400);
  }

  async function share() {
    const url = SHARE_URL;
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    try {
      if (coarse && navigator.share) {
        await navigator.share({
          title: 'Долг Google перед Россией — live',
          text: 'Смотри, сколько уже набежало',
          url,
        });
        return;
      }
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = url;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      toast('Ссылка скопирована');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      toast('Не вышло скопировать — скопируйте адрес вручную');
    }
  }

  function spawnRub(e) {
    const rect = el.counterCard.getBoundingClientRect();
    const x = e.clientX - rect.left;
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('span');
      s.className = 'rub';
      s.textContent = '₽';
      s.style.left = `${clamp(x + (Math.random() * 120 - 60), 10, rect.width - 20)}px`;
      s.style.fontSize = `${14 + Math.random() * 16}px`;
      s.style.setProperty('--dx', `${Math.random() * 160 - 80}px`);
      s.style.setProperty('--rot', `${Math.random() * 540 - 270}deg`);
      s.style.animationDelay = `${i * 0.025}s`;
      el.counterCard.appendChild(s);
      setTimeout(() => s.remove(), 1800);
    }
  }

  function spawnPuddle(x, y) {
    if (reduceMotion) return;
    if (document.querySelectorAll('.puddle').length > 14) return;
    const size = 150 + Math.random() * 90;
    const node = document.createElement('span');
    node.className = 'puddle';
    node.style.left = `${x - size / 2}px`;
    node.style.top = `${y - size / 2}px`;
    node.style.width = `${size}px`;
    node.style.height = `${size}px`;
    node.addEventListener('animationend', () => node.remove(), { once: true });
    document.body.appendChild(node);
  }

  /* ---------- режим «Табло» ---------- */
  let boardOn = false;

  function setBoard(on) {
    boardOn = !!on;
    document.body.classList.toggle('is-board', boardOn);
    el.boardBtn.setAttribute('aria-pressed', String(boardOn));
    el.boardBtn.title = boardOn ? 'Выйти из табло' : 'Табло на весь экран';
    try {
      if (boardOn) el.boardExit.focus({ preventScroll: true });
      else el.boardBtn.focus({ preventScroll: true });
    } catch (e) { /* фокус не критичен */ }
  }

  async function toggleBoard() {
    const next = !boardOn;
    setBoard(next);
    try {
      if (next) {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (e) {
      /* Fullscreen API может быть запрещён (например, iOS) — остаётся оверлей. */
    }
  }

  /* ---------- прогресс прокрутки ---------- */
  let progressQueued = false;

  function updateScrollProgress() {
    progressQueued = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    el.scrollProgress.style.transform = `scaleX(${p.toFixed(4)})`;
  }

  function initExtras() {
    $('#year').textContent = new Date().getFullYear();
    $('#shareBtn').addEventListener('click', share);
    $('#rubSign').addEventListener('click', spawnRub);
    el.boardBtn.addEventListener('click', toggleBoard);
    el.boardExit.addEventListener('click', () => setBoard(false));

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && boardOn) setBoard(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && boardOn) setBoard(false);
    });

    window.addEventListener('scroll', () => {
      if (progressQueued) return;
      progressQueued = true;
      requestAnimationFrame(updateScrollProgress);
    }, { passive: true });
    window.addEventListener('resize', updateScrollProgress);
    updateScrollProgress();

    // «жидкое стекло» в точке клика; клавиатурные клики (detail === 0) пропускаем
    window.addEventListener('click', (e) => {
      if (e.detail === 0) return;
      spawnPuddle(e.clientX, e.clientY);
    });

    el.counterCard.addEventListener('pointermove', (e) => {
      const r = el.counterCard.getBoundingClientRect();
      el.counterCard.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      el.counterCard.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    });

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        if (entry.target.classList.contains('cc')) {
          const bar = entry.target.querySelector('.cc__bar span');
          if (bar) requestAnimationFrame(() => { bar.style.width = bar.dataset.w + '%'; });
        }
        io.unobserve(entry.target);
      }
    }, { threshold: 0.12 });

    $$('.reveal').forEach((node) => io.observe(node));
  }

  /* ============================ boot ============================ */
  function init() {
    renderCompare();
    buildSegDisplay();
    buildFullDebt();
    applyMode(loadMode(), false);
    updateTicker();
    updatePay();
    updateCounter();
    initChart();
    initExtras();

    el.modeShort.addEventListener('click', () => setMode('short'));
    el.modeFull.addEventListener('click', () => setMode('full'));
    scheduleCounter();

    setInterval(updateTicker, 20000);
    setInterval(updatePay, 60000);
    setInterval(() => { if (!document.hidden) drawChart(); }, 60000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) updateCounter();
    });
  }

  init();
})();
