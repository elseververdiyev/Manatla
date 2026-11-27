// Manatla — məhsulun adından təxmini çəki (kq).
// Açar sözlər "fold" formasındadır: kiçik hərf, diakritiksiz (ç→c, ş→s, ı→i, ə→e ...).
// Sıra vacibdir: daha konkret kateqoriyalar (telefon qabı, corab) yuxarıda olmalıdır.

var MANATLA_WEIGHTS = (function () {
  // [kq, etiket, paket sayına vurulsun?, açar sözlər]
  const CATEGORIES = [
    [0.08, 'Telefon qabı', false, ['kilif', 'telefon kabi', 'phone case', 'чехол']],
    [0.05, 'Ekran qoruyucu', false, ['ekran koruyucu', 'screen protector', 'temperli cam', 'защитное стекло']],
    [0.15, 'Kabel / adapter', false, ['sarj', 'charger', 'kablo', 'cable', 'adaptor', 'adapter', 'powerbank', 'power bank']],
    [0.3, 'Qulaqlıq', false, ['kulaklik', 'headphone', 'earbud', 'airpods', 'qulaqliq', 'наушник']],
    [0.3, 'Saat', false, ['kol saati', 'akilli saat', 'smartwatch', 'smart watch', 'watch', 'часы']],
    [2.5, 'Noutbuk', false, ['laptop', 'notebook', 'dizustu', 'macbook', 'ноутбук']],
    [0.8, 'Planşet', false, ['tablet', 'ipad']],
    [0.5, 'Telefon', false, ['telefon', 'smartphone', 'iphone', 'galaxy', 'redmi', 'xiaomi', 'смартфон']],
    [0.45, 'Ətir', false, ['parfum', 'perfume', 'edp', 'edt', 'eau de', 'etir', 'духи']],
    [0.25, 'Kosmetika', false, ['krem', 'cream', 'serum', 'sampuan', 'shampoo', 'ruj', 'lipstick', 'maskara', 'mascara', 'fondoten', 'foundation', 'makyaj', 'losyon', 'kozmetik']],
    [0.05, 'Zinət əşyası', false, ['kolye', 'kupe', 'yuzuk', 'bileklik', 'necklace', 'earring', 'bracelet', 'taki ', 'sirga', 'uzuk']],
    [0.15, 'Eynək', false, ['gozluk', 'sunglass', 'eynek', 'очки']],
    [0.06, 'Corab', true, ['corap', 'corab', 'sock', 'носки', 'носок']],
    [0.08, 'Alt paltarı', true, ['boxer', 'kulot', 'sutyen', 'bralet', 'ic camasir', 'underwear', 'трус']],
    [0.2, 'Çimərlik geyimi', false, ['mayo', 'bikini', 'swimsuit', 'deniz sortu', 'купальник']],
    [0.2, 'Futbolka / mayka', true, ['tisort', 't-shirt', 'tshirt', 't shirt', 'atlet', 'fanila', 'polo yaka', 'futbolka', 'mayka', 'футболк', 'майк']],
    [0.55, 'Sviter / hudi', false, ['sweatshirt', 'hoodie', 'kapusonlu', 'kapsonlu', 'svitsot', 'толстовк', 'худи']],
    [0.5, 'Sviter / triko', false, ['kazak', 'triko', 'sweater', 'hirka', 'cardigan', 'kardigan', 'pulover', 'pullover', 'jumper', 'sviter', 'свитер', 'кофт']],
    [0.3, 'Köynək', false, ['gomlek', 'shirt', 'koynek', 'bluz', 'blouse', 'рубашк', 'блуз']],
    [1.0, 'Dəst / kostyum', false, ['esofman takimi', 'esofman takim', 'takim elbise', 'tracksuit', 'kostyum', 'костюм']],
    [1.4, 'Gödəkçə / palto', false, ['mont', 'kaban', 'parka', 'palto', 'coat', 'puffer', 'sisme', 'kurk', 'godekce', 'kurtka', 'куртк', 'пальто', 'пуховик']],
    [0.4, 'Jilet', false, ['yelek', 'vest', 'jilet', 'жилет']],
    [0.8, 'Pencək', false, ['ceket', 'blazer', 'jacket', 'pencek', 'пиджак']],
    [0.45, 'Don', false, ['elbise', 'dress', 'don ', 'платье']],
    [0.6, 'Şalvar / cins', false, ['pantolon', 'jean', 'kot ', 'denim', 'esofman', 'tayt', 'legging', 'trousers', 'pants', 'chino', 'salvar', 'джинс', 'брюк', 'штаны']],
    [0.3, 'Şort', false, ['sort', 'short', 'bermuda', 'шорт']],
    [0.3, 'Ətək', false, ['etek', 'skirt', 'yubka', 'юбк']],
    [0.5, 'Pijama', false, ['pijama', 'pajama', 'pyjama', 'gecelik', 'sabahlik', 'пижам']],
    [0.5, 'Başmaq / sandal', false, ['terlik', 'sandalet', 'sandal', 'slipper', 'flip flop', 'тапк', 'шлепан']],
    [1.6, 'Çəkmə / bot', false, ['bot ', 'cizme', 'boots', 'bootie', 'ботинк', 'сапог']],
    [1.2, 'Ayaqqabı', false, ['ayakkabi', 'sneaker', 'shoe', 'loafer', 'babet', 'topuklu', 'krampon', 'ayaqqabi', 'krossovka', 'кроссовк', 'туфл', 'обув']],
    [3.5, 'Çamadan', false, ['valiz', 'bavul', 'suitcase', 'чемодан']],
    [0.2, 'Pul kisəsi', false, ['cuzdan', 'wallet', 'kartlik', 'pul kisesi', 'кошел']],
    [0.7, 'Çanta', false, ['canta', 'bag', 'backpack', 'sumka', 'сумк', 'рюкзак']],
    [0.25, 'Kəmər', false, ['kemer', 'belt', 'ремень']],
    [0.15, 'Papaq / kepka', false, ['sapka', 'bere', 'cap ', 'hat ', 'kepka', 'papaq', 'шапк', 'кепк']],
    [0.2, 'Şərf / əlcək', false, ['atki', 'sal ', 'scarf', 'eldiven', 'glove', 'boyunluk', 'sarf', 'shawl', 'шарф', 'перчат']],
    [0.45, 'Kitab', false, ['kitap', 'book', 'kitab', 'книг']],
    [0.6, 'Oyuncaq', false, ['oyuncak', 'toy', 'lego', 'oyuncaq', 'игруш']]
  ];

  const WORD_START = '(?:^|[^a-z0-9а-яё])';
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const COMPILED = CATEGORIES.map(([kg, label, pack, words]) => ({
    kg,
    label,
    pack,
    re: new RegExp(WORD_START + '(?:' + words.map(esc).join('|') + ')')
  }));

  function fold(s) {
    return (s || '')
      .replace(/[İI]/g, (c) => (c === 'İ' ? 'i' : 'I'))
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/ı/g, 'i')
      .replace(/ə/g, 'e')
      .replace(/\s+/g, ' ');
  }

  // Başlıqda açıq yazılmış çəki/həcm: "500 gr", "1,5 kg", "100 ml", "1 lt"
  function explicitWeight(t) {
    const m = t.match(/(\d+(?:[.,]\d+)?)\s*(kg|kq|кг|gram|gr|qr|g|ml|мл|lt|l|л)(?![a-zа-я0-9])/);
    if (!m) return null;
    const v = parseFloat(m[1].replace(',', '.'));
    const u = m[2];
    if (!(v > 0)) return null;
    let kg;
    if (u === 'kg' || u === 'kq' || u === 'кг') kg = v * 1.1 + 0.05;
    else if (u === 'ml' || u === 'мл') kg = v < 20 ? null : (v / 1000) * 1.6 + 0.1; // şüşə + qutu
    else if (u === 'lt' || u === 'l' || u === 'л') kg = v * 1.15 + 0.1;
    else kg = v < 20 ? null : (v / 1000) * 1.1 + 0.05; // qram ("5G" telefonu çəki saymasın)
    if (!kg || kg > 30) return null;
    return kg;
  }

  // "6'lı", "3'lü", "7li", "3 pack", "5 adet", "x3"
  function packCount(t) {
    const m =
      t.match(/(\d{1,2})\s*['’`´]?\s*(?:li|lu)(?![a-zа-я])/) ||
      t.match(/(\d{1,2})\s*(?:pack|paket|adet|eded|pcs|pieces|parca|шт)(?![a-zа-я])/) ||
      t.match(/(?:^|[^a-z0-9])x\s?(\d{1,2})(?![0-9])/);
    if (!m) return 1;
    const n = parseInt(m[1], 10);
    return n >= 2 && n <= 24 ? n : 1;
  }

  // Çəki tapılmasa kg: null qaytarır (istifadəçi özü yazır)
  function estimate(text) {
    const t = fold(text) + ' ';
    const exp = explicitWeight(t);
    for (const c of COMPILED) {
      if (c.re.test(t)) {
        const pack = c.pack ? packCount(t) : 1;
        // paketdə hər əlavə ədəd tək ədəddən yüngül çıxır (ayrıca qablaşdırma yoxdur)
        let kg = pack > 1 ? c.kg * (1 + (pack - 1) * 0.7) : c.kg;
        if (exp && exp > kg) kg = exp;
        return { kg: round(kg), label: c.label + (pack > 1 ? ' × ' + pack : ''), matched: true };
      }
    }
    if (exp) return { kg: round(exp), label: 'başlıqdakı çəki', matched: true };
    return { kg: null, label: 'naməlum', matched: false };
  }

  function round(kg) {
    return Math.max(0.05, Math.round(kg * 100) / 100);
  }

  return { estimate, fold };
})();
