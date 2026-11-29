# Chrome Web Store — müraciət üçün hazır mətnlər

Bu fayl Web Store Developer Dashboard-da doldurulacaq sahələr üçündür.

## Əsas məlumat

- **Ad:** Manatla — qiymət + karqo, manatla (manifest-dən gəlir)
- **Kateqoriya:** Shopping (Alış-veriş)
- **Dil:** Azerbaijani
- **Qısa təsvir:** manifest-dəki `description` sahəsi işlədilir (maks. 132 simvol)

## Ətraflı təsvir

Xarici saytlardan alış-veriş edirsən? Manatla hər qiymətin yanında yekun məbləği manatla göstərir: məzənnə və karqo artıq hesablanıb.

• Qiymətin yanında "≈ 21.43 ₼" nişanı: kataloqda, axtarışda, məhsul səhifəsində
• Azərbaycan Mərkəzi Bankının gündəlik rəsmi məzənnəsi (TRY, USD, EUR, GBP, CNY, RUB)
• Çəki məhsulun adından avtomatik təxmin edilir, karqo tarifə görə əlavə olunur
• Öz karqo şirkətini və tariflərini ölkələr üzrə (Türkiyə, ABŞ, Çin, İspaniya, Britaniya) əlavə et
• Kart komissiyası (bank faizi) nəzərə alınır
• Hər sayt üçün ayrıca söndür/yandır
• Heç bir şəxsi məlumat toplanmır

Nəticə təxminidir: gömrük rüsumu daxil deyil, çəkini istənilən vaxt əl ilə dəyişə bilərsən.

Mənbə kodu: https://github.com/elseververdiyev/Manatla

## Şəkillər

- Ekran şəkilləri (1280×800): `screenshot-1.png`, `screenshot-2.png`, `screenshot-3.png`
- Kiçik promo şəkli (440×280): `promo-small-440x280.png`
- İkon (128×128): `../icons/icon128.png`

## Privacy practices tab

**Single purpose (tək məqsəd):**
Xarici onlayn mağazalarda göstərilən qiymətləri Azərbaycan manatına çevirmək və karqo xərcini əlavə edərək təxmini yekun məbləği göstərmək.

**storage icazəsinin əsaslandırılması:**
İstifadəçinin ayarlarını (karqo şirkətləri, tariflər, bank faizi, söndürülmüş saytlar) və son yüklənmiş valyuta məzənnələrini yerli olaraq saxlamaq üçün.

**Host icazəsinin əsaslandırılması (cbar.az, open.er-api.com):**
Valyuta məzənnələrini almaq üçün: cbar.az Azərbaycan Mərkəzi Bankının rəsmi gündəlik məzənnəsidir, open.er-api.com isə ehtiyat mənbədir.

**Content script (bütün saytlar) əsaslandırması:**
İstifadəçi istənilən onlayn mağazada (Trendyol, Hepsiburada, AliExpress, Amazon və s.) alış-veriş edə bilər, mağazaların siyahısını əvvəlcədən bilmək mümkün deyil. Content script səhifədəki qiymətləri yerli olaraq tapır və yanına manatla məbləği göstərən nişan əlavə edir. Səhifə məzmunu heç yerə göndərilmir. İstifadəçi istənilən saytda genişlənməni popup-dan söndürə bilər.

**Remote code:** Xeyr, uzaqdan kod istifadə olunmur.

**Data usage:** Heç bir istifadəçi məlumatı toplanmır (bütün xanalar boş qalır). Hər üç təsdiq qutusunu işarələ.

**Privacy policy URL:**
https://github.com/elseververdiyev/Manatla/blob/main/PRIVACY.md
