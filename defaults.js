// Manatla — ümumi default ayarlar və köməkçi funksiyalar.
// Bu fayl həm content script, həm popup, həm də service worker tərəfindən yüklənir.

var MANATLA_DEFAULTS = {
  enabled: true,
  showCargo: true,
  defaultWeight: 0.5, // kq — məhsulun çəkisini təxmin edə bilməyəndə
  bankFee: 0, // % — kartla xarici valyutada ödənişdə bankın əlavə faizi
  disabledSites: [],
  siteOrigins: {}, // { "hepsiburada.com": "tr" } — sayt üçün məcburi tarif
  currencyOrigins: { TRY: 'tr', USD: 'us', EUR: 'es', CNY: 'cn', GBP: '', RUB: '' },
  tariffs: {
    // rows: [çəki_həddi_kq, qiymət] — "bu çəkiyə qədər" bu qiymət
    // perKg: son sətirdən ağır bağlamalar üçün 1 kq-nın qiyməti
    tr: {
      name: 'Türkiyə · Iğdır (Expargo)',
      currency: 'AZN',
      rows: [[0.1, 1.19], [0.25, 2.89], [0.5, 4.21], [0.75, 5.05], [1, 5.98]],
      perKg: 5.98
    },
    tr_ist: { name: 'Türkiyə · İstanbul', currency: 'AZN', rows: [], perKg: 0 },
    us: { name: 'Amerika', currency: 'AZN', rows: [], perKg: 0 },
    cn: { name: 'Çin', currency: 'AZN', rows: [], perKg: 0 },
    es: { name: 'İspaniya', currency: 'AZN', rows: [], perKg: 0 }
  }
};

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
  Object.assign(out, stored);
  out.tariffs = Object.assign(manatlaClone(MANATLA_DEFAULTS.tariffs), stored.tariffs || {});
  out.currencyOrigins = Object.assign({}, MANATLA_DEFAULTS.currencyOrigins, stored.currencyOrigins || {});
  out.siteOrigins = Object.assign({}, stored.siteOrigins || {});
  out.disabledSites = (stored.disabledSites || []).slice();
  return out;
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

function manatlaOriginFor(settings, host, cur) {
  const own = manatlaSiteKey(host, settings.siteOrigins);
  if (own) return settings.siteOrigins[own];
  const builtin = manatlaSiteKey(host, MANATLA_SITE_ORIGINS);
  if (builtin) return MANATLA_SITE_ORIGINS[builtin];
  return settings.currencyOrigins[cur] || '';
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
