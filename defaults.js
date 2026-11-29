// Manatla — ümumi default ayarlar və köməkçi funksiyalar.
// Bu fayl həm content script, həm popup, həm də service worker tərəfindən yüklənir.

// Malın göndərildiyi ölkələr (karqo tarifləri ölkəyə görə ayrılır)
var MANATLA_COUNTRIES = {
  tr: 'Türkiyə',
  us: 'ABŞ',
  cn: 'Çin',
  es: 'İspaniya',
  gb: 'Britaniya'
};

var MANATLA_DEFAULTS = {
  enabled: true,
  showCargo: true,
  bankFee: 0, // % — kartla xarici valyutada ödənişdə bankın əlavə faizi
  disabledSites: [],
  siteOrigins: {}, // { "hepsiburada.com": "tr" } — sayt hansı ölkədən göndərir
  currencyOrigins: { TRY: 'tr', USD: 'us', EUR: 'es', CNY: 'cn', GBP: 'gb', RUB: '' },
  activeCompany: 'sample_tr',
  tariffsVersion: 3,
  companies: {} // aşağıda doldurulur
};

// Hazır şirkətlər. tariffs[ölkə] = { currency, rows: [[çəki_həddi_kq, qiymət], ...], perKg }
// rows: "bu çəkiyə qədər" bu qiymət; perKg: son sətirdən ağır bağlamalar üçün 1 kq-nın qiyməti.
// Bunlar nümunə tariflərdir — istifadəçi öz karqo şirkətinin aktual tarifini popup-dan yazır.
// tariffsVersion artırılanda bu şirkətlər istifadəçinin ayarlarında yenilənir.
(function () {
  const t = (rows, perKg) => ({ currency: 'AZN', rows, perKg });
  const sampleAbroad = {
    cn: t([[0.1, 7.46], [0.25, 10.27], [0.5, 14.94], [0.7, 16.81], [1, 18.68]], 18.68),
    es: t([[0.1, 3.64], [0.25, 7.72], [0.5, 11.82], [0.75, 13.86], [1, 15.9]], 15.9),
    us: t([[0.1, 7.05], [0.25, 10.79], [0.5, 14.53], [0.75, 16.4], [1, 18.27]], 18.27)
  };
  MANATLA_DEFAULTS.companies = {
    sample_tr: {
      name: 'Nümunə (Türkiyə)',
      tariffs: Object.assign(
        { tr: t([[0.1, 1.19], [0.25, 2.89], [0.5, 4.21], [0.75, 5.05], [1, 5.98]], 5.98) },
        JSON.parse(JSON.stringify(sampleAbroad))
      )
    },
    sample_ist: {
      name: 'Nümunə (İstanbul)',
      tariffs: Object.assign(
        { tr: t([[0.1, 2.04], [0.25, 3.74], [0.5, 5.61], [0.75, 7.01], [1, 7.46]], 7.46) },
        JSON.parse(JSON.stringify(sampleAbroad))
      )
    }
  };
})();

// Valyutası mənşəyini düzgün göstərməyən saytlar (məs. AliExpress USD göstərir, amma Çindən gəlir)
var MANATLA_SITE_ORIGINS = {
  'aliexpress.com': 'cn',
  'aliexpress.ru': 'cn',
  'temu.com': 'cn',
  'shein.com': 'cn',
  'taobao.com': 'cn',
  '1688.com': 'cn',
  'alibaba.com': 'cn'
};

function manatlaClone(o) {
  return JSON.parse(JSON.stringify(o));
}

function manatlaMerge(stored) {
  const out = manatlaClone(MANATLA_DEFAULTS);
  if (!stored) return out;
  for (const k of ['enabled', 'showCargo', 'bankFee', 'activeCompany']) {
    if (stored[k] !== undefined) out[k] = stored[k];
  }
  out.currencyOrigins = Object.assign({}, MANATLA_DEFAULTS.currencyOrigins, stored.currencyOrigins || {});
  out.siteOrigins = Object.assign({}, stored.siteOrigins || {});
  out.disabledSites = (stored.disabledSites || []).slice();

  if (stored.companies && Object.keys(stored.companies).length) {
    out.companies = manatlaClone(stored.companies);
  } else if (stored.tariffs) {
    // köhnə format (0.1.0): { tr, tr_ist, us, cn, es } → şirkətlər
    const filled = (t) => t && ((t.rows && t.rows.length) || t.perKg > 0);
    const pick = (t) => ({ currency: t.currency || 'AZN', rows: t.rows || [], perKg: t.perKg || 0 });
    const main = out.companies.sample_tr;
    for (const c of ['tr', 'us', 'cn', 'es']) if (filled(stored.tariffs[c])) main.tariffs[c] = pick(stored.tariffs[c]);
    if (filled(stored.tariffs.tr_ist)) {
      out.companies.istanbul = { name: stored.tariffs.tr_ist.name || 'İstanbul', tariffs: { tr: pick(stored.tariffs.tr_ist) } };
    }
  }

  // Hazır şirkətlərin tarifləri yenilənibsə — onları yenisi ilə əvəz et (öz şirkətlərinə toxunmuruq)
  if ((stored.tariffsVersion || 0) < MANATLA_DEFAULTS.tariffsVersion) {
    for (const [id, c] of Object.entries(MANATLA_DEFAULTS.companies)) out.companies[id] = manatlaClone(c);
  }
  out.tariffsVersion = MANATLA_DEFAULTS.tariffsVersion;

  // köhnə tarif açarlarını ölkə koduna çevir
  const fix = (v) => (v === 'tr_ist' ? 'tr' : MANATLA_COUNTRIES[v] ? v : '');
  for (const k of Object.keys(out.siteOrigins)) {
    out.siteOrigins[k] = fix(out.siteOrigins[k]);
    if (!out.siteOrigins[k]) delete out.siteOrigins[k];
  }
  for (const k of Object.keys(out.currencyOrigins)) out.currencyOrigins[k] = fix(out.currencyOrigins[k]);

  if (!out.companies[out.activeCompany]) out.activeCompany = Object.keys(out.companies)[0];
  return out;
}

// Ayarlar chrome.storage.local-da saxlanılır (sync-in 8 KB limiti şirkətlərə çatmır).
async function manatlaLoadSettings() {
  const { settings } = await chrome.storage.local.get('settings');
  if (settings) return manatlaMerge(settings);
  try {
    const old = (await chrome.storage.sync.get('settings')).settings;
    if (old) {
      const merged = manatlaMerge(old);
      await chrome.storage.local.set({ settings: merged });
      return merged;
    }
  } catch (e) {
    // sync əlçatan deyil
  }
  return manatlaMerge(null);
}

function manatlaSiteKey(host, map) {
  // "www.tr.aliexpress.com" → "aliexpress.com" kimi uyğun açarı tapır
  const parts = host.split('.');
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts.slice(i).join('.');
    if (map[k]) return k;
  }
  return null;
}

// Məhsulun göndərildiyi ölkə
function manatlaOriginFor(settings, host, cur) {
  const own = manatlaSiteKey(host, settings.siteOrigins);
  if (own) return settings.siteOrigins[own];
  const builtin = manatlaSiteKey(host, MANATLA_SITE_ORIGINS);
  if (builtin) return MANATLA_SITE_ORIGINS[builtin];
  return settings.currencyOrigins[cur] || '';
}

function manatlaTariffFilled(t) {
  return !!t && ((t.rows && t.rows.some((r) => r[0] > 0)) || t.perKg > 0);
}

// Seçilmiş şirkətin həmin ölkə üçün tarifi; yoxdursa null
function manatlaTariff(settings, country) {
  const co = settings.companies[settings.activeCompany];
  const t = co && country && co.tariffs ? co.tariffs[country] : null;
  return manatlaTariffFilled(t) ? t : null;
}

// Tarif valyutasında karqo qiyməti; tarif boşdursa null
function manatlaCargo(tariff, kg) {
  if (!tariff) return null;
  const rows = (tariff.rows || [])
    .filter((r) => r[0] > 0 && r[1] >= 0)
    .sort((a, b) => a[0] - b[0]);
  for (const [upTo, price] of rows) if (kg <= upTo + 1e-9) return price;
  if (tariff.perKg > 0) return Math.round(kg * tariff.perKg * 100) / 100;
  return null;
}
