# SuVita: veteriner kliniği dijital hizmet paketi

Veteriner kliniklerine hizmet paketi olarak sunulacak sistemin tıklanabilir demosu. İlk müşteri adayı **SuVita Veteriner Kliniği** (Kumbaba Cd. No:14/1, Şile; kurucular Cihan Yıldırım ve Özlem Yıldırım).

İki uygulama birbirine bağlı:

| Dosya | Ne | Kimin için |
|---|---|---|
| `dist/sahip.html` | **Hayvan sahibi uygulaması ve tüm modüller.** NFC künye, dijital sağlık karnesi, kayıp modu, kapıdaki QR, klinik paneli, tanıtım araçları. 81 özellik, 18 ekran; GPT'nin takip ve yapay zekâ özellikleri de içinde. Her özelliğin "ne işe yarar, hangi yükü kaldırır" açıklaması var. | Satış görüşmesi, hayvan sahibi deneyimi |
| `dist/index.html` | **Akıllı takip merkezi (tam sürüm).** Takip, gecikme, devir, aile okudu onayı, geri arama, yeni randevu, katkı raporu ve CSV. | Klinik ekibinin günlük işi |

Güncel interaktif demo (takip merkezi): https://suvita-klinik.kenanardatanju.chatgpt.site

## Dokümanlar

- [Özellik listesi](docs/OZELLIKLER.md): 81 özellik, uygulamanın kendi verisinden üretildi.
- [Rakip ve pazar analizi](docs/RAKIP-ANALIZI.md): doğrulanan ve doğrulanamayan rakip bilgileri, mevzuat bulguları, kaynaklar.
- [Yol haritası](docs/YOL-HARITASI.md): sürümler, GPT'nin 50 maddesinin durumu, ilk ay için öneri.

## Yerel kullanım

`dist/sahip.html` ya da `dist/index.html` dosyasını tarayıcıda açın veya `dist/` dizinini bir statik sunucuyla sunun.

Testler (Node.js 22+):

```
node --test tests/*.mjs
```

- `tests/akislari-sina.mjs`: takip merkezinin 20 iş kuralı testi.
- `tests/sahip-uygulamasi.mjs`: sahip uygulamasının 9 testi. Özellik sayısını, her özelliğin bir ekrana bağlı olduğunu, kararlaştırılan özelliklerin kaybolmadığını ve iki uygulamanın birbirine bağlı olduğunu kontrol eder.

## Sınırlar

Tüm veriler örnektir ve sayfa yenilenince sıfırlanır. Gerçek WhatsApp, yapay zekâ, NFC kodlaması, kimlik doğrulama, ödeme ve kalıcı veritabanı henüz yoktur. Gerçek hasta ya da kişisel veri girmeyin.

Bu sistem Bakanlığın PETVET, e-reçete ve İlaç Takip Sistemi'nin yerine geçmez, yanında çalışır. Reklam ve duyuru içerikleri veteriner hekimler odası kurallarına göre kontrol edilmelidir.
