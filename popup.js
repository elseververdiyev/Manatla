// Manatla — popup məntiqi
(async () => {
  const $ = (id) => document.getElementById(id);
  let settings = manatlaMerge((await chrome.storage.sync.get('settings')).settings);
  let host = null;
  let saveTimer = 0;

  function save(flash) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await chrome.storage.sync.set({ settings });
      if (flash) {
        $('t-saved').classList.add('show');
        setTimeout(() => $('t-saved').classList.remove('show'), 1200);
      }
    }, 250);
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

  $('defaultWeight').value = settings.defaultWeight;
  $('defaultWeight').addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    if (v > 0) {
      settings.defaultWeight = v;
      save();
    }
  });

  $('bankFee').value = settings.bankFee;
  $('bankFee').addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    settings.bankFee = v >= 0 ? v : 0;
    save();
  });

  // ---------- Tarif seçimləri ----------
  function tariffOptions(select, withAuto, selected) {
    select.innerHTML = '';
    if (withAuto) select.add(new Option(withAuto, ''));
    for (const [id, t] of Object.entries(settings.tariffs)) {
      const empty = !(t.rows && t.rows.length) && !(t.perKg > 0);
      select.add(new Option(t.name + (empty ? ' (boş)' : ''), id));
    }
    select.value = selected || '';
  }

  // ---------- Sayt ----------
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'status' });
    host = res.host;
    $('site-host').textContent = host;
    $('site-count').textContent = res.active
      ? `Bu səhifədə ${res.count} qiymət çevrildi`
      : 'Bu saytda söndürülüb';
  } catch (e) {
    $('site-host').textContent = 'Bu səhifədə işləmir';
    $('site-card').classList.add('disabled');
  }

  function renderSite() {
    if (!host) return;
    $('site-enabled').checked = !settings.disabledSites.includes(host);
    tariffOptions($('site-origin'), 'Avtomatik (valyutaya görə)', settings.siteOrigins[host]);
  }
  renderSite();

  $('site-enabled').addEventListener('change', (e) => {
    const set = new Set(settings.disabledSites);
    e.target.checked ? set.delete(host) : set.add(host);
    settings.disabledSites = [...set];
    save();
  });
  $('site-origin').addEventListener('change', (e) => {
    if (e.target.value) settings.siteOrigins[host] = e.target.value;
    else delete settings.siteOrigins[host];
    save();
  });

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
  loadRates(false);

  // ---------- Valyuta → tarif ----------
  function renderCurMap() {
    const box = $('cur-map');
    box.innerHTML = '';
    for (const code of Object.keys(settings.currencyOrigins)) {
      const b = document.createElement('b');
      b.textContent = code;
      const sel = document.createElement('select');
      tariffOptions(sel, '— karqosuz —', settings.currencyOrigins[code]);
      sel.addEventListener('change', () => {
        settings.currencyOrigins[code] = sel.value;
        save(true);
      });
      box.append(b, sel);
    }
  }

  // ---------- Tarif redaktoru ----------
  let currentId = 'tr';

  function renderEditor() {
    const t = settings.tariffs[currentId];
    $('t-name').value = t.name;
    $('t-currency').value = t.currency || 'AZN';
    $('t-perkg').value = t.perKg || '';
    const body = $('t-rows');
    body.innerHTML = '';
    (t.rows || []).forEach((r, i) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        `<td><input type="number" min="0" step="0.01" value="${r[0]}"></td>` +
        `<td><input type="number" min="0" step="0.01" value="${r[1]}"></td>` +
        `<td><button class="icon" title="Sil">✕</button></td>`;
      const [kgIn, prIn] = tr.querySelectorAll('input');
      kgIn.addEventListener('input', () => {
        t.rows[i][0] = parseFloat(kgIn.value) || 0;
        save(true);
      });
      prIn.addEventListener('input', () => {
        t.rows[i][1] = parseFloat(prIn.value) || 0;
        save(true);
      });
      tr.querySelector('button').addEventListener('click', () => {
        t.rows.splice(i, 1);
        save(true);
        renderEditor();
      });
      body.appendChild(tr);
    });
  }

  function renderTariffs() {
    tariffOptions($('tariff-select'), null, currentId);
    renderCurMap();
    renderSite();
    renderEditor();
  }

  $('tariff-select').addEventListener('change', (e) => {
    currentId = e.target.value;
    renderEditor();
  });
  $('t-name').addEventListener('input', (e) => {
    settings.tariffs[currentId].name = e.target.value || currentId;
    save(true);
  });
  $('t-name').addEventListener('change', renderTariffs);
  $('t-currency').addEventListener('change', (e) => {
    settings.tariffs[currentId].currency = e.target.value;
    save(true);
  });
  $('t-perkg').addEventListener('input', (e) => {
    settings.tariffs[currentId].perKg = parseFloat(e.target.value) || 0;
    save(true);
  });
  $('t-add').addEventListener('click', () => {
    const t = settings.tariffs[currentId];
    t.rows = t.rows || [];
    const last = t.rows[t.rows.length - 1];
    t.rows.push([last ? +(last[0] + 0.5).toFixed(2) : 0.5, last ? last[1] : 0]);
    save(true);
    renderEditor();
  });
  $('t-reset').addEventListener('click', () => {
    const def = MANATLA_DEFAULTS.tariffs[currentId];
    if (!def) return;
    settings.tariffs[currentId] = manatlaClone(def);
    save(true);
    renderTariffs();
  });

  renderTariffs();
})();
