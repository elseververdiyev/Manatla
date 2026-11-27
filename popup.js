// Manatla — popup məntiqi
(async () => {
  const $ = (id) => document.getElementById(id);
  let settings = await manatlaLoadSettings();
  let host = null;
  let saveTimer = 0;
  let country = 'tr'; // redaktorda açıq olan ölkə

  function save(flash) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await chrome.storage.local.set({ settings });
      if (flash) {
        $('t-saved').classList.add('show');
        setTimeout(() => $('t-saved').classList.remove('show'), 1200);
      }
    }, 250);
  }

  const company = () => settings.companies[settings.activeCompany];

  function countryOptions(select, firstLabel, selected) {
    select.innerHTML = '';
    select.add(new Option(firstLabel, ''));
    for (const [code, name] of Object.entries(MANATLA_COUNTRIES)) select.add(new Option(name, code));
    select.value = selected || '';
  }

  // ---------- Ümumi ----------
  $('enabled').checked = settings.enabled;
  $('enabled').addEventListener('change', (e) => {
    settings.enabled = e.target.checked;
    save();
  });

  $('showCargo').checked = settings.showCargo;
  $('showCargo').addEventListener('change', (e) => {
    settings.showCargo = e.target.checked;
    save();
  });

  $('bankFee').value = settings.bankFee;
  $('bankFee').addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    settings.bankFee = v >= 0 ? v : 0;
    save();
  });

  // ---------- Sayt ----------
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'status' });
    host = res.host;
    $('site-host').textContent = host;
    $('site-count').textContent = res.active ? `Bu səhifədə ${res.count} qiymət çevrildi` : 'Bu saytda söndürülüb';
  } catch (e) {
    $('site-host').textContent = 'Bu səhifədə işləmir';
    $('site-card').classList.add('disabled');
  }

  if (host) {
    $('site-enabled').checked = !settings.disabledSites.includes(host);
    const builtin = manatlaSiteKey(host, MANATLA_SITE_ORIGINS);
    const auto = builtin
      ? `Avtomatik (${MANATLA_COUNTRIES[MANATLA_SITE_ORIGINS[builtin]]})`
      : 'Avtomatik (valyutaya görə)';
    countryOptions($('site-origin'), auto, settings.siteOrigins[host]);
    // Redaktoru bu saytın ölkəsində aç
    if (settings.siteOrigins[host]) country = settings.siteOrigins[host];
    else if (builtin) country = MANATLA_SITE_ORIGINS[builtin];
  }

  $('site-enabled').addEventListener('change', (e) => {
    const set = new Set(settings.disabledSites);
    e.target.checked ? set.delete(host) : set.add(host);
    settings.disabledSites = [...set];
    save();
  });
  $('site-origin').addEventListener('change', (e) => {
    if (e.target.value) {
      settings.siteOrigins[host] = e.target.value;
      country = e.target.value;
      renderEditor();
    } else delete settings.siteOrigins[host];
    save();
  });

  // ---------- Karqo şirkəti ----------
  function renderCompanies() {
    const sel = $('company');
    sel.innerHTML = '';
    for (const [id, c] of Object.entries(settings.companies)) sel.add(new Option(c.name || 'Adsız şirkət', id));
    sel.value = settings.activeCompany;
  }

  $('company').addEventListener('change', (e) => {
    settings.activeCompany = e.target.value;
    save();
    renderEditor();
  });

  $('c-add').addEventListener('click', () => {
    const id = 'c' + Date.now().toString(36);
    settings.companies[id] = { name: 'Yeni şirkət', tariffs: {} };
    settings.activeCompany = id;
    save(true);
    renderCompanies();
    renderEditor();
    $('editor').open = true;
    $('c-name').focus();
    $('c-name').select();
  });

  $('c-name').addEventListener('input', (e) => {
    company().name = e.target.value.trim() || 'Adsız şirkət';
    const opt = $('company').selectedOptions[0];
    if (opt) opt.textContent = company().name;
    save(true);
  });

  // İki kliklə silmə (popup-da təsdiq pəncərəsi əvəzinə)
  let delArmed = 0;
  $('c-delete').addEventListener('click', () => {
    const ids = Object.keys(settings.companies);
    if (ids.length < 2) return;
    if (!delArmed) {
      $('c-delete').textContent = 'Əminsiniz? Yenə basın';
      delArmed = setTimeout(() => {
        delArmed = 0;
        $('c-delete').textContent = 'Şirkəti sil';
      }, 3000);
      return;
    }
    clearTimeout(delArmed);
    delArmed = 0;
    $('c-delete').textContent = 'Şirkəti sil';
    delete settings.companies[settings.activeCompany];
    settings.activeCompany = Object.keys(settings.companies)[0];
    save(true);
    renderCompanies();
    renderEditor();
  });

  $('c-reset').addEventListener('click', () => {
    const def = MANATLA_DEFAULTS.companies[settings.activeCompany];
    if (!def) return;
    settings.companies[settings.activeCompany] = manatlaClone(def);
    save(true);
    renderCompanies();
    renderEditor();
  });

  // ---------- Tarif redaktoru ----------
  function tariff(create) {
    const c = company();
    c.tariffs = c.tariffs || {};
    if (!c.tariffs[country] && create) c.tariffs[country] = { currency: 'AZN', rows: [], perKg: 0 };
    return c.tariffs[country] || null;
  }

  // Boş qalan tarifi saxlamırıq
  function prune() {
    const c = company();
    const t = c.tariffs && c.tariffs[country];
    if (t && !(t.rows && t.rows.length) && !(t.perKg > 0)) delete c.tariffs[country];
  }

  function renderTabs() {
    const box = $('country-tabs');
    box.innerHTML = '';
    for (const [code, name] of Object.entries(MANATLA_COUNTRIES)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab' + (code === country ? ' on' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', code === country);
      b.textContent = name;
      if (manatlaTariffFilled(company().tariffs && company().tariffs[code])) {
        const dot = document.createElement('i');
        dot.title = 'Tarif var';
        b.appendChild(dot);
      }
      b.addEventListener('click', () => {
        prune();
        country = code;
        renderEditor();
      });
      box.appendChild(b);
    }
  }

  function renderEditor() {
    const c = company();
    $('c-name').value = c.name;
    $('c-reset').hidden = !MANATLA_DEFAULTS.companies[settings.activeCompany];
    $('c-delete').disabled = Object.keys(settings.companies).length < 2;
    renderTabs();

    const t = tariff(false);
    $('t-currency').value = (t && t.currency) || 'AZN';
    $('t-perkg').value = t && t.perKg ? t.perKg : '';
    $('t-hint').textContent = manatlaTariffFilled(t)
      ? `${MANATLA_COUNTRIES[country]} tarifi`
      : `${MANATLA_COUNTRIES[country]} üçün tarif yoxdur`;

    const body = $('t-rows');
    body.innerHTML = '';
    ((t && t.rows) || []).forEach((r, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td><input type="number" min="0" step="0.01" value="${r[0]}" aria-label="Çəki həddi"></td>` +
        `<td><input type="number" min="0" step="0.01" value="${r[1]}" aria-label="Qiymət"></td>` +
        `<td><button class="icon" title="Sətri sil">✕</button></td>`;
      const [kgIn, prIn] = tr.querySelectorAll('input');
      kgIn.addEventListener('input', () => {
        t.rows[i][0] = parseFloat(kgIn.value) || 0;
        save(true);
      });
      prIn.addEventListener('input', () => {
        t.rows[i][1] = parseFloat(prIn.value) || 0;
        save(true);
      });
      // çəkiyə görə sırala
      kgIn.addEventListener('change', () => {
        t.rows.sort((a, b) => (a[0] || 99) - (b[0] || 99));
        renderEditor();
      });
      tr.querySelector('button').addEventListener('click', () => {
        t.rows.splice(i, 1);
        prune();
        save(true);
        renderEditor();
      });
      body.appendChild(tr);
    });
  }

  $('t-currency').addEventListener('change', (e) => {
    tariff(true).currency = e.target.value;
    save(true);
  });
  $('t-perkg').addEventListener('input', (e) => {
    tariff(true).perKg = parseFloat(e.target.value) || 0;
    save(true);
  });
  $('t-perkg').addEventListener('change', () => {
    prune();
    save(true);
    renderTabs();
  });
  $('t-add').addEventListener('click', () => {
    const t = tariff(true);
    t.rows = t.rows || [];
    const last = t.rows[t.rows.length - 1];
    t.rows.push(last ? [+(last[0] + 0.5).toFixed(2), last[1]] : [0.5, 0]);
    save(true);
    renderEditor();
    const inputs = $('t-rows').querySelectorAll('tr:last-child input');
    if (inputs.length) inputs[last ? 1 : 0].focus();
  });

  // ---------- Valyuta → ölkə ----------
  function renderCurMap() {
    const box = $('cur-map');
    box.innerHTML = '';
    for (const code of Object.keys(settings.currencyOrigins)) {
      const b = document.createElement('b');
      b.textContent = code;
      const sel = document.createElement('select');
      countryOptions(sel, '— karqosuz —', settings.currencyOrigins[code]);
      sel.addEventListener('change', () => {
        settings.currencyOrigins[code] = sel.value;
        save();
      });
      box.append(b, sel);
    }
  }

  // ---------- Məzənnə ----------
  async function loadRates(force) {
    $('rates-src').textContent = 'Yüklənir…';
    const res = await chrome.runtime.sendMessage({ type: 'getRates', force });
    if (!res || !res.ok) {
      $('rates-src').textContent = 'Məzənnə alınmadı: ' + (res ? res.error : 'xəta');
      return;
    }
    const d = res.data;
    $('rates').innerHTML = '';
    for (const code of ['USD', 'EUR', 'TRY', 'CNY', 'GBP', 'RUB']) {
      const v = d.rates[code];
      if (!v) continue;
      const el = document.createElement('div');
      el.className = 'rate';
      el.innerHTML = `<small>${code}</small><b>${v < 0.1 ? v.toFixed(4) : v.toFixed(3)}</b>`;
      $('rates').appendChild(el);
    }
    $('rates-src').textContent = `${d.source} · ${d.date}${d.stale ? ' (köhnə, yeniləmək alınmadı)' : ''}`;
  }
  $('refresh').addEventListener('click', () => loadRates(true));

  renderCompanies();
  renderEditor();
  renderCurMap();
  loadRates(false);
})();
