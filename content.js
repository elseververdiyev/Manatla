// Manatla — səhifədəki qiymətləri tapır və yanına "≈ X ₼ (karqo daxil)" nişanı əlavə edir.

(() => {
  'use strict';
  if (window.__manatlaLoaded) return;
  window.__manatlaLoaded = true;

  const W = MANATLA_WEIGHTS;
  const HOST = location.hostname.replace(/^www\./, '');

  // ---------- Qiymət tanıma ----------
  const CUR_SRC = '(₺|TL|TRY|US\\$|\\$|USD|€|EUR|£|GBP|¥|CNY|RMB|元|₽|руб\\.?|RUB)';
  const NUM_SRC = '(\\d{1,3}(?:[.,\\s]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
  const PRICE_RE = new RegExp('^(?:' + CUR_SRC + '\\s?' + NUM_SRC + '|' + NUM_SRC + '\\s?' + CUR_SRC + ')$');
  const CUR_TEST = new RegExp(CUR_SRC);
  const CUR_MAP = {
    '₺': 'TRY', TL: 'TRY', TRY: 'TRY',
    'US$': 'USD', $: 'USD', USD: 'USD',
    '€': 'EUR', EUR: 'EUR',
    '£': 'GBP', GBP: 'GBP',
    '¥': 'CNY', CNY: 'CNY', RMB: 'CNY', '元': 'CNY',
    '₽': 'RUB', 'руб': 'RUB', 'руб.': 'RUB', RUB: 'RUB'
  };
  const SKIP_SEL =
    'script,style,noscript,textarea,input,select,option,code,pre,del,s,strike,' +
    '[contenteditable]:not([contenteditable="false"]),.manatla-badge,#manatla-tip';
  // Qiymətdən əvvəl/sonra gələndə onu "əsas qiymət" saymırıq (taksit, kupon, endirim həddi...)
  const BEFORE_BAD = /(?:[x×]\s*$|\bek\s*$|taksit|kupon|coupon|kargo\s*(?:ücreti|bedeli)?\s*:?\s*$|cashback)/i;
  const AFTER_BAD = /^\s*(?:kupon|coupon|indirim|off\b|üzeri|ve üzeri|üstü|taksit|\/\s*ay|x\s*\d|cashback|tasarruf|kazanç|save|per month|\/\s*mo)/i;

  const norm = (s) =>
    s
      .replace(/[   ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\s*([.,])\s*/g, '$1');

  function parseNum(s) {
    s = s.replace(/\s/g, '');
    const lastDot = s.lastIndexOf('.');
    const lastComma = s.lastIndexOf(',');
    let dec = -1;
    if (lastDot >= 0 && lastComma >= 0) dec = Math.max(lastDot, lastComma);
    else {
      const i = Math.max(lastDot, lastComma);
      if (i >= 0 && s.length - i - 1 <= 2 && s.split(s[i]).length === 2) dec = i;
    }
    const intPart = (dec >= 0 ? s.slice(0, dec) : s).replace(/[.,]/g, '');
    const frac = dec >= 0 ? s.slice(dec + 1) : '';
    return parseFloat(intPart + (frac ? '.' + frac : ''));
  }

  function parsePrice(text) {
    const m = text.match(PRICE_RE);
    if (!m) return null;
    const cur = CUR_MAP[m[1] || m[4]];
    const amount = parseNum(m[2] || m[3]);
    if (!cur || !(amount > 0)) return null;
    return { cur, amount };
  }

  // Elementin mətni, bizim nişanların mətni çıxılmaqla
  function textOf(el) {
    if (!el.querySelector('.manatla-badge')) return el.textContent || '';
    let out = '';
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) if (!n.parentElement.closest('.manatla-badge')) out += n.nodeValue;
    return out;
  }

  function isStruck(from, to) {
    let n = from;
    for (let i = 0; n && i < 8; i++, n = n.parentElement) {
      if (getComputedStyle(n).textDecorationLine.includes('line-through')) return true;
      if (n === to) {
        // qiymət konteynerindən 1 səviyyə yuxarı da yoxla
        const p = n.parentElement;
        return !!p && getComputedStyle(p).textDecorationLine.includes('line-through');
      }
    }
    return false;
  }

  function isVisible(el) {
    const r = el.getBoundingClientRect();
    return r.width >= 2 && r.height >= 2 && r.right > -500;
  }

  function badContext(el, text) {
    const p = el.parentElement;
    if (!p) return false;
    const pt = norm(textOf(p));
    const i = pt.indexOf(text);
    if (i < 0) return false;
    const before = pt.slice(Math.max(0, i - 30), i);
    const after = pt.slice(i + text.length, i + text.length + 30);
    return BEFORE_BAD.test(before) || AFTER_BAD.test(after);
  }

  // ---------- Vəziyyət ----------
  let settings = manatlaMerge(null);
  let ratesInfo = null;
  const tracked = new Map(); // element → entry
  let productPageCache = { url: '', value: false };

  const active = () => settings.enabled && !settings.disabledSites.includes(HOST);

  function rateFor(cur) {
    if (!ratesInfo || !ratesInfo.rates) return null;
    return ratesInfo.rates[cur] || null;
  }

  function isProductPage() {
    if (productPageCache.url === location.href) return productPageCache.value;
    let v = /product/i.test(document.querySelector('meta[property="og:type"]')?.content || '');
    if (!v) {
      for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
        if (/"@type"\s*:\s*"Product"/.test(s.textContent || '')) {
          v = true;
          break;
        }
      }
    }
    productPageCache = { url: location.href, value: v };
    return v;
  }

  function pageTitle() {
    const h1 = document.querySelector('h1');
    const og = document.querySelector('meta[property="og:title"]')?.content || '';
    return (h1 ? h1.textContent : '') + ' ' + og;
  }

  // Qiymətin aid olduğu məhsul kartının mətni
  function cardText(el) {
    let n = el;
    let text = textOf(el.parentElement || el);
    for (let i = 0; i < 12; i++) {
      const p = n.parentElement;
      if (!p || p === document.body || p === document.documentElement) break;
      const t = textOf(p);
      const cnt = p.querySelectorAll('[data-manatla]').length;
      if (t.length > 2000 || cnt > 2 || (cnt === 2 && t.length > 500)) break;
      n = p;
      text = t;
    }
    return text;
  }

  function estimateWeight(el) {
    let w = W.estimate(cardText(el));
    if (!w.matched && isProductPage()) {
      const w2 = W.estimate(pageTitle());
      if (w2.matched) w = w2;
    }
    return w;
  }

  // ---------- Hesablama ----------
  function calc(e) {
    const rate = rateFor(e.cur);
    if (!rate) return null;
    const fee = 1 + (Number(settings.bankFee) || 0) / 100;
    const item = e.amount * rate * fee;
    const kg = e.override != null ? e.override : e.weight.kg;
    const country = manatlaOriginFor(settings, HOST, e.cur);
    const tariff = manatlaTariff(settings, country);
    const company = settings.companies[settings.activeCompany];
    let cargo = null;
    if (settings.showCargo && tariff && kg != null) {
      const v = manatlaCargo(tariff, kg);
      if (v != null) {
        if (tariff.currency === 'AZN') cargo = v;
        else if (rateFor(tariff.currency)) cargo = v * rateFor(tariff.currency);
      }
    }
    const where = (company ? company.name : '') + (country ? ' · ' + (MANATLA_COUNTRIES[country] || country) : '');
    return { rate, item, kg, cargo, tariff, where, total: item + (cargo || 0) };
  }

  const fmt = (n) => n.toFixed(2);
  const fmtRate = (n) => (n < 0.1 ? n.toFixed(4) : n.toFixed(3));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ---------- Nişan (badge) ----------
  function makeBadge(entry) {
    const b = document.createElement('span');
    b.className = 'manatla-badge';
    b.setAttribute('role', 'note');
    const stop = (ev) => ev.stopPropagation();
    b.addEventListener('pointerdown', stop, true);
    b.addEventListener('mousedown', stop, true);
    b.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      pinned = entry;
      showTip(entry);
    });
    b.addEventListener('mouseenter', () => showTip(entry));
    b.addEventListener('mouseleave', scheduleHide);
    return b;
  }

  const TRUCK =
    '<svg viewBox="0 0 17 12" width="14" height="10" aria-hidden="true">' +
    '<path d="M1 1.5h9v7.5H1zM10 4h3.2L16 6.8V9h-6z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>' +
    '<circle cx="4" cy="10" r="1.5" fill="currentColor"/><circle cx="12.6" cy="10" r="1.5" fill="currentColor"/></svg>';

  function render(e) {
    const c = calc(e);
    e.badge.classList.toggle('manatla-nocalc', !c);
    if (!c) return;
    // çəki naməlumdur, amma tarif var — karqo daxil deyil, "?" ilə göstəririk
    const noWeight = c.kg == null && settings.showCargo && c.tariff;
    const html =
      '<b>≈ ' + fmt(c.total) + ' ₼</b>' +
      (c.cargo != null ? '<i>' + TRUCK + '</i>' : noWeight ? '<i class="manatla-q">' + TRUCK + '?</i>' : '');
    if (e.html !== html) {
      e.html = html;
      e.badge.innerHTML = html;
      e.badge.setAttribute(
        'aria-label',
        '≈ ' + fmt(c.total) + ' manat, ' +
          (c.cargo != null ? 'karqo daxil' : noWeight ? 'karqosuz — çəki naməlumdur' : 'karqosuz')
      );
      e.size = null;
      if (e.mode === 'float') {
        e.placeKey = '';
        schedulePosition();
      }
    }
    if (tipEntry === e && !tip.hidden) fillTipValues(e);
  }

  // ---------- Tooltip ----------
  const tip = document.createElement('div');
  tip.id = 'manatla-tip';
  tip.hidden = true;
  let tipEntry = null;
  let pinned = null;
  let hideTimer = 0;

  tip.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  tip.addEventListener('mouseleave', scheduleHide);
  ['keydown', 'keyup', 'keypress'].forEach((t) => tip.addEventListener(t, (ev) => ev.stopPropagation()));
  document.addEventListener(
    'click',
    (ev) => {
      if (pinned && !tip.contains(ev.target) && !ev.target.closest?.('.manatla-badge')) {
        pinned = null;
        hideTip();
      }
    },
    true
  );

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!pinned) hideTip();
    }, 180);
  }

  function hideTip() {
    tip.hidden = true;
    tipEntry = null;
  }

  function showTip(e) {
    clearTimeout(hideTimer);
    if (pinned && pinned !== e) return;
    if (!tip.isConnected) document.documentElement.appendChild(tip);
    if (tipEntry !== e) {
      tipEntry = e;
      tip.innerHTML =
        '<div class="mt-head">Manatla <span>təxmini hesab</span></div>' +
        '<div class="mt-row"><span>Qiymət</span><b data-k="orig"></b></div>' +
        '<div class="mt-row"><span>Manatla</span><b data-k="item"></b></div>' +
        '<div class="mt-row mt-weight"><span>Çəki <em data-k="label"></em></span>' +
        '<label><input type="number" min="0.01" step="0.05" placeholder="?" data-k="kg"> kq</label></div>' +
        '<div class="mt-row"><span>Karqo <em data-k="tariff"></em></span><b data-k="cargo"></b></div>' +
        '<div class="mt-row mt-total"><span>Cəmi</span><b data-k="total"></b></div>' +
        '<div class="mt-foot" data-k="foot"></div>';
      const input = tip.querySelector('[data-k="kg"]');
      input.addEventListener('focus', () => (pinned = e));
      input.addEventListener('input', () => {
        const v = parseFloat(String(input.value).replace(',', '.'));
        e.override = v > 0 ? v : null;
        render(e);
      });
      fillTipValues(e, true);
    }
    tip.hidden = false;
    positionTip(e.badge);
  }

  function fillTipValues(e, withInput) {
    const c = calc(e);
    if (!c) return;
    const q = (k) => tip.querySelector('[data-k="' + k + '"]');
    q('orig').textContent = e.raw;
    q('item').textContent = fmt(c.item) + ' ₼';
    q('label').textContent = e.override != null ? '(siz)' : '(' + e.weight.label + ')';
    if (withInput) q('kg').value = c.kg != null ? c.kg : '';
    q('tariff').textContent = c.where ? '(' + c.where + ')' : '';
    q('cargo').textContent = !settings.showCargo
      ? 'söndürülüb'
      : !c.tariff
        ? 'tarif yoxdur'
        : c.cargo != null
          ? fmt(c.cargo) + ' ₼'
          : c.kg == null
            ? 'çəkini yazın'
            : 'tarif yoxdur';
    q('total').textContent = '≈ ' + fmt(c.total) + ' ₼';
    const fee = Number(settings.bankFee) || 0;
    q('foot').innerHTML =
      '1 ' + esc(e.cur) + ' = ' + fmtRate(c.rate) + ' ₼ · ' + esc(ratesInfo.source) + ', ' + esc(ratesInfo.date) +
      (ratesInfo.stale ? ' (köhnə)' : '') +
      (fee ? '<br>Bank faizi: +' + esc(fee) + '%' : '') +
      (c.kg == null
        ? '<br>Çəkini adından tapa bilmədik — yazsanız karqo əlavə olunar.'
        : '<br>Çəki təxminidir — dəqiqləşdirmək üçün dəyişin.');
  }

  function positionTip(anchor) {
    const r = anchor.getBoundingClientRect();
    const tw = tip.offsetWidth || 280;
    const th = tip.offsetHeight || 200;
    let left = Math.min(Math.max(8, r.left), window.innerWidth - tw - 8);
    let top = r.bottom + 6;
    if (top + th > window.innerHeight - 8) top = Math.max(8, r.top - th - 6);
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  // ---------- Yerləşdirmə ----------
  // Nişan əvvəlcə qiymətin yanına (axına) qoyulur. Əgər bu, sabit ölçülü və "overflow" gizlədən
  // bir qutunu daşdırırsa (məs. Hepsiburada), nişan səhifə üzərindəki ayrıca qata köçürülür və
  // qiymətin yanındakı boş yerə mütləq mövqe ilə qoyulur — saytın düzülüşü dəyişmir.
  const layer = document.createElement('div');
  layer.id = 'manatla-layer';
  const floats = new Set();
  const OURS_SEL = '#manatla-layer,#manatla-tip,.manatla-badge';

  function clipAncestors(el) {
    const out = [];
    let n = el.parentElement;
    for (let i = 0; n && i < 12 && n !== document.body && n !== document.documentElement; i++, n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        out.push(n);
        if (out.length === 3) break;
      }
    }
    return out;
  }

  function placeNew(list) {
    // 1) oxu: daşma yoxlaması üçün ilkin ölçülər
    const before = list.map((e) => {
      e.clips = clipAncestors(e.el);
      return e.clips.map((c) => [c.scrollWidth, c.scrollHeight]);
    });
    // 2) yaz: hamısını axına qoy
    for (const e of list) {
      e.mode = 'inline';
      e.el.insertAdjacentElement('afterend', e.badge);
    }
    // 3) oxu: hansıları qutunu daşdırdı?
    const bad = list.filter((e, i) => overflowsClip(e, before[i]));
    // 4) yaz
    for (const e of bad) makeFloat(e);
  }

  function overflowsClip(e, before) {
    const b = e.badge.getBoundingClientRect();
    const p = e.el.getBoundingClientRect();
    return e.clips.some((c, j) => {
      const [w0, h0] = before[j];
      if (c.scrollHeight > h0 + 1 && c.scrollHeight > c.clientHeight + 1) return true;
      if (c.scrollWidth > w0 + 1 && c.scrollWidth > c.clientWidth + 1) return true;
      const r = c.getBoundingClientRect();
      // qiymət qutunun içindədir, nişan isə kənara çıxıb
      if (b.bottom > r.bottom + 1 && p.bottom <= r.bottom + 1) return true;
      if (b.right > r.right + 1 && p.right <= r.right + 1) return true;
      return false;
    });
  }

  function makeFloat(e) {
    e.mode = 'float';
    e.placeKey = '';
    e.badge.classList.add('manatla-float', 'manatla-off');
    if (!layer.isConnected) document.documentElement.appendChild(layer);
    layer.appendChild(e.badge);
    floats.add(e);
    schedulePosition();
  }

  function attach(e) {
    if (e.mode === 'float') {
      if (!layer.isConnected) document.documentElement.appendChild(layer);
      if (!e.badge.isConnected) layer.appendChild(e.badge);
    } else if (!e.badge.isConnected) {
      e.el.insertAdjacentElement('afterend', e.badge);
    }
  }

  function detach(el, e) {
    e.badge.remove();
    floats.delete(e);
    tracked.delete(el);
    if (tipEntry === e) {
      pinned = null;
      hideTip();
    }
  }

  // Nöqtədə (bizim elementlər nəzərə alınmadan) ən üstdəki element
  function topAt(x, y) {
    if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) return undefined;
    for (const n of document.elementsFromPoint(x, y)) if (!n.closest(OURS_SEL)) return n;
    return null;
  }

  // Sahədə neçə nöqtə məşğuldur? 0 — boşdur (orada yalnız qiymətin öz valideynləri görünür)
  function blocked(el, x, y, w, h) {
    let n = 0;
    for (const y0 of [y + 2, y + h - 2]) {
      for (const x0 of [x + 2, x + w / 2, x + w - 2]) {
        const t = topAt(x0, y0);
        if (t === undefined) n += 3; // ekrandan kənar
        else if (t && t !== el && !t.contains(el)) n++;
      }
    }
    return n;
  }

  let posRaf = 0;
  function schedulePosition() {
    if (!posRaf && floats.size) posRaf = requestAnimationFrame(positionFloats);
  }

  function positionFloats() {
    posRaf = 0;
    if (!floats.size) return;
    if (!layer.isConnected) document.documentElement.appendChild(layer);
    const L = layer.getBoundingClientRect();
    const vh = window.innerHeight;
    const placed = []; // bu keçiddə yerləşdirilmiş nişanlar (ekran koordinatları)
    for (const e of floats) {
      const r = e.el.getBoundingClientRect();
      let show = r.width >= 2 && r.height >= 2 && r.bottom > -40 && r.top < vh + 40;
      // qiymət sürüşən konteynerin (karusel) görünən hissəsindən kənardadırsa — gizlət
      if (show) {
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        for (const c of e.clips || []) {
          if (!c.isConnected) continue;
          const cr = c.getBoundingClientRect();
          if (cx < cr.left || cx > cr.right || cy < cr.top || cy > cr.bottom) {
            show = false;
            break;
          }
        }
        // üstünü başqa element örtübsə (yapışqan başlıq, modal) — gizlət
        if (show) {
          const t = topAt(cx, cy);
          if (t && t !== e.el && !e.el.contains(t) && !t.contains(e.el)) show = false;
        }
      }
      e.badge.classList.toggle('manatla-off', !show);
      if (!show) continue;

      if (!e.size) e.size = [e.badge.offsetWidth, e.badge.offsetHeight];
      const [bw, bh] = e.size;
      // Səhifə sürüşdükdə qiymətin sənəddəki yeri dəyişmir — yeri yenidən seçmirik
      const key = [r.left - L.left, r.top - L.top, r.width, r.height].map(Math.round).join(',');
      if (key !== e.placeKey) {
        const midY = r.top + (r.height - bh) / 2;
        const cands = [
          [r.right + 5, midY], // sağda
          [r.left, r.bottom + 2], // aşağıda
          [r.left, r.top - bh - 2], // yuxarıda
          [r.right - bw, r.bottom + 2], // aşağıda, sağa düzlənmiş
          [r.right - bw, r.top - bh - 2], // yuxarıda, sağa düzlənmiş
          [r.left - bw - 5, midY] // solda
        ];
        // boş yer varsa ilk boşu, yoxdursa ən az şey örtəni seç
        let pick = cands[0];
        let best = Infinity;
        for (const c of cands) {
          // digər üzən nişanların üstünə düşməsin
          const hitsOurs = placed.some(
            ([x, y, w, h]) => c[0] < x + w + 2 && c[0] + bw + 2 > x && c[1] < y + h + 1 && c[1] + bh + 1 > y
          );
          const n = blocked(e.el, c[0], c[1], bw, bh) + (hitsOurs ? 6 : 0);
          if (n < best) {
            best = n;
            pick = c;
          }
          if (n === 0) break;
        }
        e.offset = [pick[0] - r.left, pick[1] - r.top];
        e.placeKey = key;
      }
      e.badge.style.left = Math.round(r.left - L.left + e.offset[0]) + 'px';
      e.badge.style.top = Math.round(r.top - L.top + e.offset[1]) + 'px';
      placed.push([r.left + e.offset[0], r.top + e.offset[1], bw, bh]);
    }
  }

  // ---------- Skan ----------
  function findPriceElement(textNode) {
    let el = textNode.parentElement;
    let found = null;
    for (let i = 0; i < 4 && el && el !== document.body; i++, el = el.parentElement) {
      const t = norm(textOf(el));
      if (t.length > 40) break;
      if (PRICE_RE.test(t)) {
        found = el;
        break;
      }
    }
    if (!found) return null;
    // eyni mətnli ən xarici elementi götür (nişan qiymət "qutusunun" çölünə düşsün)
    const own = norm(textOf(found));
    while (
      found.parentElement &&
      found.parentElement !== document.body &&
      norm(textOf(found.parentElement)) === own
    ) {
      found = found.parentElement;
    }
    return found;
  }

  function scan() {
    if (!active() || !document.body) return;

    // köhnə qeydləri yoxla
    for (const [el, e] of tracked) {
      if (!el.isConnected) {
        detach(el, e);
        continue;
      }
      const t = norm(textOf(el));
      if (t !== e.text) {
        const p = parsePrice(t);
        if (!p) {
          el.removeAttribute('data-manatla');
          detach(el, e);
          continue;
        }
        Object.assign(e, p, { text: t, raw: t });
        render(e);
      }
      attach(e);
    }

    const fresh = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (CUR_TEST.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT)
    });
    let n;
    while ((n = walker.nextNode())) {
      const parent = n.parentElement;
      if (!parent || parent.closest(SKIP_SEL)) continue;
      const el = findPriceElement(n);
      if (!el || el.closest('[data-manatla]') || el.querySelector('[data-manatla]')) continue;
      const text = norm(textOf(el));
      const p = parsePrice(text);
      if (!p) continue;
      if (!isVisible(el) || isStruck(parent, el) || badContext(el, text)) continue;
      el.setAttribute('data-manatla', '');
      fresh.push({ el, text, raw: text, ...p });
    }

    // Çəkini bütün yeni qiymətlər işarələndikdən sonra hesablayırıq (kart sərhədi üçün)
    for (const f of fresh) {
      const e = Object.assign(f, { weight: estimateWeight(f.el), override: null });
      e.badge = makeBadge(e);
      tracked.set(f.el, e);
      render(e);
    }
    if (fresh.length) placeNew(fresh);
    schedulePosition();
  }

  function clearAll() {
    for (const [el, e] of tracked) {
      e.badge.remove();
      el.removeAttribute('data-manatla');
    }
    tracked.clear();
    floats.clear();
    pinned = null;
    hideTip();
  }

  function rerenderAll() {
    for (const e of tracked.values()) render(e);
  }

  let scanTimer = 0;
  function scheduleScan(delay) {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      const run = () => scan();
      if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 800 });
      else run();
    }, delay == null ? 450 : delay);
  }

  const isOurs = (node) =>
    node.nodeType === 1
      ? node.id === 'manatla-tip' || node.id === 'manatla-layer' || node.classList?.contains('manatla-badge')
      : false;

  const observer = new MutationObserver((muts) => {
    for (const m of muts) {
      const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (t && t.closest && t.closest('.manatla-badge,#manatla-tip')) continue;
      if (m.type === 'childList') {
        const nodes = [...m.addedNodes, ...m.removedNodes];
        if (nodes.length && nodes.every(isOurs)) continue;
      }
      scheduleScan();
      return;
    }
  });

  // ---------- Başlanğıc ----------
  function loadRates(force) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ type: 'getRates', force: !!force }, (res) => {
          if (chrome.runtime.lastError || !res || !res.ok) return resolve(null);
          resolve(res.data);
        });
      } catch (e) {
        resolve(null);
      }
    });
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings) {
      const wasActive = active();
      settings = manatlaMerge(changes.settings.newValue);
      if (!active()) clearAll();
      else if (!wasActive) scheduleScan(0);
      else {
        for (const e of tracked.values()) e.weight = estimateWeight(e.el);
        rerenderAll();
      }
    }
    if (area === 'local' && changes.rates && changes.rates.newValue) {
      ratesInfo = changes.rates.newValue;
      rerenderAll();
    }
  });

  chrome.runtime.onMessage.addListener((msg, _s, sendResponse) => {
    if (msg && msg.type === 'status') {
      sendResponse({ host: HOST, count: tracked.size, active: active() });
    }
    return false;
  });

  (async () => {
    settings = await manatlaLoadSettings();
    ratesInfo = await loadRates(false);
    if (!ratesInfo) return; // məzənnə yoxdursa heç nə göstərmirik
    scan();
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener('scroll', () => scheduleScan(700), { passive: true });
    document.addEventListener('click', () => scheduleScan(700), true);
    // daxili sürüşmələr (karusellər) də daxil — "capture" ilə tuturuq
    document.addEventListener(
      'scroll',
      () => {
        schedulePosition();
        if (!tip.hidden && tipEntry) positionTip(tipEntry.badge);
      },
      { passive: true, capture: true }
    );
    window.addEventListener('resize', () => {
      schedulePosition();
      if (!tip.hidden && tipEntry) positionTip(tipEntry.badge);
    });
    // şəkil yüklənməsi kimi mutasiyasız düzülüş dəyişiklikləri üçün
    setInterval(() => document.visibilityState === 'visible' && schedulePosition(), 1200);
  })();
})();
