# Sprey Okulu

Her açılışta yeni duvarlar üreten, adım adım graffiti öğreten çizim stüdyosu. iPad (10. nesil) ve Apple Pencil düşünülerek yapıldı; fare ve parmakla da çalışır.

- **Beş seviye:** Tag, Throw-up, Sokak, Semi-wild, Wildstyle; ayrıca karakterler ve dev duvarlar
- **Adım adım ders:** yerleşim, iskelet, gövde, fon, 3D, dolgu, geçiş, desen, kontur, parlama, dış hat
- **Serbest mod:** 10 sprey ucu, bütün renkler, krom / altın / neon / gökkuşağı kutular, 5 katman, maske, şablon, kova
- **Özel kelime:** en çok 8 harf, Türkçe harflerle

Derleme adımı yok. Yerelde denemek için: `python3 -m http.server` ve `http://localhost:8000`.

| Dosya | İş |
|---|---|
| `js/street.js` | Sokak alfabesi (boynuzlu kütle harfler, oklar) |
| `js/letters.js` | Harf iskeletleri ve tag yazısı |
| `js/chars.js` | Karakterler |
| `js/piece.js` | Kelimeden duvara: 3D, fon, ışık, ders adımları |
| `js/engine.js` | Sprey motoru, kalem girişi, geri alma |
| `js/studio.js`, `js/home.js` | Arayüz |

`js/clipper.js`: Angus Johnson, Clipper 6.4.2, Boost Software License 1.0.
