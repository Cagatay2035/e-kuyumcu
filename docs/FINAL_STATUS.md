# E-Kuyumcu — Final Sistem Durumu

Doğrulama tarihi: 3 Aralık 2026

## Tamamlanan bileşenler

- React ve FastAPI entegrasyonu
- PostgreSQL veri modeli
- Kimlik doğrulama ve rol tabanlı yetkilendirme
- Alıcı, satıcı ve yönetici arayüzleri
- Gerçek piyasa verisi toplama
- Otomatik referans fiyatı ve teklif güncelleme
- Fiyat geçmişi
- Teorik altın değeri ve saflık hesaplamaları
- IQR, Robust Z-score ve Isolation Forest
- Çoğunluk oylaması
- Küçük örneklemler için referans sapma analizi
- AHP ve TOPSIS
- Saf gram maliyeti üzerinden karşılaştırma
- Docker Compose dağıtımı

## Gerçek piyasa verileri

Son doğrulamada 14 aktif gerçek teklif bulunmaktadır.

| Kategori | Teklif sayısı |
|---|---:|
| Gram altın | 2 |
| Çeyrek altın | 3 |
| Yarım altın | 3 |
| Tam altın | 3 |
| Yatırımlık bilezik | 3 |
| Toplam | 14 |

| Kaynak | Teklif sayısı |
|---|---:|
| Ajda Altın | 7 |
| Sanal Kuyumculuk | 3 |
| Tuğrul Kuyumculuk | 4 |

Bu sayılar doğrulama anına aittir ve canlı veri toplama sonucunda değişebilir.

Üç eski teklif pasifleştirilmiştir. Fiyat geçmişi korunmuştur.

## Otomatik güncellemeler

- Referans fiyatı: 300 saniye
- Ürün fiyatları: 1800 saniye
- Ürün bağlantısı keşfi: 86400 saniye

Ardışık canlı veri toplama döngüleri gözlemlenmiştir.

Başlangıçta eski ham fiyatların otomatik yüklenmesi kaldırılmıştır. Bu son değişiklikten sonra servis başlangıcı ve regresyon testleri başarılıdır.

## Test sonuçları

| Test grubu | Sonuç |
|---|---|
| Otomatik birim ve regresyon testleri | 32/32 |
| Ayrı API ve panel kontrolleri | 29/29 |
| Toplam başarılı kontrol | 61 |
| PostgreSQL | Healthy |
| FastAPI | Healthy |
| Frontend | Running |
| Scraper | Running |

Son otomatik test süresi: 1.643 saniye.

## Deneysel anomali değerlendirmesi

İki kontrollü deney senaryosu kullanılmıştır.

Her senaryoda dört veri kümesi büyüklüğü, üç anomali oranı ve beş tekrar bulunmaktadır.

Toplam 120 sentetik veri kümesi üzerinde 600 yöntem ölçümü gerçekleştirilmiştir.

| Yöntem | Temel senaryo F1 | Zorlaştırılmış senaryo F1 |
|---|---:|---:|
| IQR | 0.9884 | 0.9659 |
| Robust Z-score | 0.9998 | 0.9390 |
| Isolation Forest | 0.7931 | 0.7032 |
| Birleşim (OR) | 0.7931 | 0.7032 |
| Çoğunluk oylaması | 0.9884 | 0.9659 |

Çoğunluk oylaması her iki senaryoda da %85 F1 hedefini aşmıştır.

Bununla birlikte Isolation Forest eklenmesinin IQR yöntemine göre ek performans kazancı sağladığı bu deneylerde gösterilememiştir.

Deneylerde kullanılan özellikler ile canlı sistemdeki özellikler tamamen aynı değildir. Canlı sistem ayrıca teorik altın değerine göre fiyat sapmasını kullanmaktadır.

Sonuçlar gerçek piyasa verileri için doğrulanmış performans olarak yorumlanmamalıdır.

## Karar destek doğrulaması

- AHP tutarlılık kontrolü
- Tutarsız matrislerin reddedilmesi
- TOPSIS sıralaması
- Eşit alternatiflerin değerlendirilmesi
- Farklı kriter ağırlıklarının sıralamaya etkisi
- Güncel olmayan ve anomali olarak işaretlenen tekliflerin dışlanması
- Aynı kategoride farklı ağırlıkların normalize edilmiş karşılaştırması

Anomali tespitinde eşdeğer ürün grupları korunmaktadır. Karar destek aşamasında aynı kategorideki farklı ürün özellikleri saf gram maliyetiyle normalize edilmektedir.

## Demo ve teslim

Mevcut çalışan uygulama ve veritabanı korunmuştur.

scripts/setup_demo.py bağımsız ve isteğe bağlı bir demo hazırlama betiğidir. Normal uygulama başlangıcında çalıştırılmaz.

Demo betiği sözdizimi kontrolünden geçmiştir. Ayrı bir kurulumda uçtan uca doğrulaması henüz yapılmamıştır.

## Sınırlılıklar

- Gerçek etiketli anomali veri kümesi bulunmamaktadır.
- Gerçek eşdeğer ürün grupları çoğunlukla küçüktür.
- Referans fiyat sapma eşikleri sezgiseldir.
- Ürün eşleştirme doğruluğu için %95 hedefi ayrı bir etiketli veri kümesinde ölçülmemiştir.
- Bazı satıcıların doğrulama ve satış sonrası hizmet bilgileri eksiktir.
- Bazı iletişim bilgileri mevcut yerel veritabanında bulunmaktadır ve yeni kurulumda otomatik olarak oluşturulmaları garanti edilmez.
- Tamamen boş veritabanıyla uçtan uca final kurulum testi yapılmamıştır.
- Veri kaynaklarının kullanım izinleri ayrıca değerlendirilmelidir.
- Üretim ortamı güvenlik ve ölçeklenebilirlik doğrulaması kapsam dışındadır.
