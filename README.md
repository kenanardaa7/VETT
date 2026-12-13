# SuVita V2 — Klinik takip merkezi

Güncel interaktif demo: https://suvita-klinik.kenanardatanju.chatgpt.site

## Yerel kullanım

Node.js 24+ ile bu dizinde `node --test tests/*.mjs` komutunu çalıştırın. Statik önizleme için `dist/index.html` dosyasını güncel bir tarayıcıyla açın veya `dist/` dizinini bir statik HTTP sunucusuyla sunun.

## Kapsam

Randevu talepleri, çakışma kontrolü, iptal, saat değişikliği, bekleme listesi, geri arama, yatan hasta ve muayene sonrası takip, aile okudu onayı, görev devri, takip süreleri, yeni randevu, katkı raporu ve CSV özeti.

Tüm veriler örnektir. Sayfa yenilenince sıfırlanır. Gerçek WhatsApp, AI, NFC, kimlik doğrulama, kullanıcı izolasyonu ve kalıcı bulut veritabanı henüz yoktur. Gerçek hasta/kişisel veri girmeyin. Özel yayımlanan demo adresi değişmeden kalır.

## Yapı

- `dist/` — tarayıcı arayüzü, CSS, JS, statik görseller ve hesaplayıcı.
- `tests/` — 20 iş kuralı ve arayüz içerik testi.


