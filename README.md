<p align="center">
  <img src="docs/images/hero.png" alt="Manatla — xarici saytlarda qiymətin yanında manatla yekun məbləğ" width="100%">
</p>

<p align="center">
  <a href="https://github.com/elseververdiyev/Manatla/releases/latest"><img alt="Yüklə" src="https://img.shields.io/badge/Y%C3%BCkl%C9%99-ZIP-13955a?style=for-the-badge"></a>
  <img alt="Chrome, Edge, Brave" src="https://img.shields.io/badge/Chrome%20%C2%B7%20Edge%20%C2%B7%20Brave-Manifest%20V3-0b6a3d?style=for-the-badge">
  <a href="LICENSE"><img alt="CC BY-NC-ND 4.0 lisenziya" src="https://img.shields.io/badge/Lisenziya-CC%20BY--NC--ND%204.0-6b7670?style=for-the-badge"></a>
</p>

# Manatla

**Trendyol, Hepsiburada, AliExpress, Amazon kimi xarici saytlardan alış-veriş edirsən? Manatla hər qiymətin yanında yekun məbləği manatla göstərir: məzənnə və karqo artıq hesablanıb.**

Bir daha kalkulyator açmağa, məzənnəni axtarmağa, karqo cədvəlində çəki pilləsini tapmağa ehtiyac yoxdur. Səhifəni açırsan və pulun nə qədər gedəcəyini dərhal görürsən.

## Niyə lazımdır?

| Manatla olmadan | Manatla ilə |
|---|---|
| Qiyməti kopyala, məzənnəni axtar, kalkulyatorda hesabla | Qiymətin yanında `≈ 21.43 ₼` hazır yazılıb |
| Karqo saytında tarif cədvəlini aç, çəkini təxmin et | Çəki məhsulun adından tapılır, karqo avtomatik əlavə olunur |
| "Ucuzdur" deyib alırsan, karqo ilə baha çıxır | Səbətə atmadan əsl xərci görürsən |
| Kartın xarici valyuta komissiyasını unudursan | Bank faizini bir dəfə yazırsan, hər yerdə nəzərə alınır |

## Bütün səhifə boyu işləyir

Kataloqda, axtarış nəticələrində, məhsul səhifəsində: harada qiymət varsa, yanında manatla yekun məbləğ çıxır. Üstündən xətt çəkilmiş köhnə qiymətlərə, taksit və kupon məbləğlərinə toxunmur.

<p align="center"><img src="docs/images/listing.png" alt="Məhsul siyahısında hər qiymətin yanında manatla nişan" width="100%"></p>

## Necə hesablayır?

<p align="center"><img src="docs/images/how.png" alt="Hesablama: qiymət → məzənnə → çəki → karqo → yekun" width="100%"></p>

1. **Qiyməti tapır.** Səhifədəki qiymətləri və valyutasını tanıyır: TRY, USD, EUR, GBP, CNY, RUB.
2. **Manata çevirir.** Azərbaycan Mərkəzi Bankının (AMB) bugünkü rəsmi məzənnəsi ilə. AMB əlçatan olmasa, ehtiyat mənbə işə düşür.
3. **Çəkini təxmin edir.** Məhsulun adından tanıyır: tişört, sviter, ayaqqabı, ətir, telefon, çanta və s. "6'lı corab", "100 ml", "1,5 kg" kimi ifadələri də nəzərə alır.
4. **Karqonu əlavə edir.** Seçdiyin karqo şirkətinin həmin ölkə üçün tarifinə görə.

Nişanın üzərinə gələndə hesabın hər sətri görünür. Çəki səhvdirsə, oradaca düzəldə bilərsən.

## Hər şey sənin əlində

<p align="center"><img src="docs/images/popup.png" alt="Manatla ayarlar pəncərəsi" width="100%"></p>

- **Karqo şirkətləri.** Hazır tariflər var. Öz şirkətini əlavə edib çəki pillələrini Türkiyə, ABŞ, Çin, İspaniya və Britaniya üçün ayrıca yaza bilərsən.
- **Sayt üzrə idarə.** Hansısa saytda lazım deyilsə, bir kliklə söndür. Saytın hansı ölkədən göndərdiyini də seçə bilərsən.
- **Bank faizi.** Kartın xarici valyutada ödəniş komissiyasını əlavə et.
- **Məzənnə.** Hər gün avtomatik yenilənir. İstəsən "Yenilə" düyməsi ilə dərhal yeniləyə bilərsən.

## Quraşdırma

> Chrome Web Store versiyası hazırlanır. Hələlik 1 dəqiqəyə əl ilə quraşdırmaq olar.

1. [**Releases**](https://github.com/elseververdiyev/Manatla/releases/latest) səhifəsindən `Manatla-vX.Y.Z.zip` faylını yüklə və bir qovluğa çıxar.
2. Chrome-da `chrome://extensions` ünvanını aç (Edge: `edge://extensions`).
3. Sağ yuxarıdakı **Developer mode** (Tərtibatçı rejimi) açarını yandır.
4. **Load unpacked** düyməsini bas və çıxardığın qovluğu seç (içində `manifest.json` olan qovluğu).
5. Alət panelindəki 🧩 ikonuna bas və Manatla-nı sancaqla.

Hazırdır. İstənilən xarici mağazanı aç, qiymətlərin yanında yaşıl nişanlar görünəcək.

<details>
<summary>Yeniləmək necə olur?</summary>

Yeni versiyanın ZIP-ini yüklə və köhnə qovluğun üzərinə yaz. Sonra `chrome://extensions` səhifəsində Manatla kartındakı ⟳ düyməsini bas. Ayarların və karqo tariflərin yerində qalır.
</details>

## Məxfilik

- **Heç bir şəxsi məlumat toplanmır və heç yerə göndərilmir.** Analitika, izləmə və reklam yoxdur.
- Ayarlar yalnız sənin brauzerində (`chrome.storage.local`) saxlanılır.
- Kənar sorğular yalnız məzənnə üçündür: [cbar.az](https://www.cbar.az) və ehtiyat olaraq [open.er-api.com](https://open.er-api.com).
- Bütün saytlarda işləməsinin səbəbi qiymətləri tapmaqdır. Səhifə məzmunu heç yerə ötürülmür.

Ətraflı: [PRIVACY.md](PRIVACY.md)

## Qeyd

Nəticə **təxminidir**: çəki məhsulun adından hesablanır, gömrük rüsumu daxil deyil. Hazır tariflər nümunə kimi verilib. Öz karqo şirkətinin aktual tarifini yoxlayıb popup-dan yenilə.

## Təklif və xətalar

Yeni kateqoriya, karqo şirkəti, sayt dəstəyi və ya xəta tapdın? [Issue aç](https://github.com/elseververdiyev/Manatla/issues), birlikdə baxaq.

## Müəllif

**Elsevar Verdiyev**

[![GitHub](https://img.shields.io/badge/GitHub-elseververdiyev-181717?style=flat-square&logo=github)](https://github.com/elseververdiyev)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-elseververdiyev-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/elseververdiyev/)

## Lisenziya

[CC BY-NC-ND 4.0](LICENSE) © Elsevar Verdiyev

- ✅ Pulsuz istifadə et və dəyişmədən paylaş. Paylaşanda müəllifi göstər.
- ❌ Kodu dəyişib öz versiyanı yaymaq, öz adınla təqdim etmək və satmaq olmaz.
