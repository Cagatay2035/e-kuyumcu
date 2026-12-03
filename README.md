# E-Kuyumcu

Altın ürünlerinin gerçek piyasa fiyatlarını karşılaştıran, fiyat anomalilerini tespit eden ve çok kriterli karar destek yöntemleriyle alternatifleri değerlendiren web tabanlı bir platformdur.

## Proje ekibi

- Çağatay Akkaya — Bilgisayar Mühendisliği
- Rabia Güneyli — Bilgisayar Mühendisliği
- Ahmet Tarık Uzlu — Endüstri Mühendisliği
- Bera Gökçe — Endüstri Mühendisliği

## Özellikler

- Gerçek piyasa verilerinin otomatik toplanması
- Güncel altın referans fiyatı
- Ürün arama, filtreleme ve karşılaştırma
- Gram, çeyrek, yarım, tam altın ve yatırımlık bilezik
- Ağırlık ve saflığa göre teorik altın değeri
- Saf altının gramı başına maliyet karşılaştırması
- IQR, Robust Z-score ve Isolation Forest
- Çoğunluk oylaması ile anomali tespiti
- Küçük örneklemlerde referans fiyat sapma analizi
- AHP ile kriter ağırlıklandırma
- TOPSIS ile alternatif sıralama
- Fiyat geçmişi
- Alıcı, satıcı ve yönetici hesapları
- Satıcı profil ve teklif yönetimi
- Yönetici doğrulama ve teklif denetimi
- Satıcı iletişim bilgileri ve kaynak ürün bağlantıları

Platform üzerinden ödeme veya satış işlemi gerçekleştirilmez.

## Teknolojiler

| Katman | Teknoloji |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Python 3.11, FastAPI |
| Veritabanı | PostgreSQL 16 |
| Makine öğrenmesi | scikit-learn, Isolation Forest |
| Veri toplama | Requests, BeautifulSoup |
| Dağıtım | Docker, Docker Compose |

## Mimari

Sistem dört Docker servisinden oluşmaktadır:

- frontend: Kullanıcı arayüzü
- api: REST API, kimlik doğrulama ve karar destek
- db: PostgreSQL veritabanı
- scraper: Referans fiyatı ve ürün verisi toplama

## Kurulum

Gereksinimler:

- Docker ve Docker Compose
- Git
- İsteğe bağlı demo betiği için Python 3.11 veya üzeri

```powershell
git clone https://github.com/Cagatay2035/e-kuyumcu.git
cd e-kuyumcu
Copy-Item .env.example .env
```

.env dosyasında veritabanı parolasını, AUTH_SECRET değerini ve yönetici hesabı bilgilerini yapılandırın. Mevcut bir kurulum varsa .env dosyasını koruyun.

```powershell
docker compose up -d --build
docker compose ps
```

| Servis | Adres |
|---|---|
| Web uygulaması | http://localhost:5173 |
| API dokümantasyonu | http://localhost:8000/docs |
| API sağlık kontrolü | http://localhost:8000/api/health |
| PostgreSQL | localhost:5433 |

## Gerçek veri toplama

.env dosyasında aşağıdaki değişkenler yapılandırılır:

```env
GOLDAPI_KEY=
SCRAPER_ALLOWED_SOURCES=
REFERENCE_INTERVAL_SECONDS=300
SCRAPER_INTERVAL_SECONDS=1800
```

GoldAPI anahtarı kullanıcı tarafından temin edilmelidir.

Geliştirme sırasında kullanılan kaynaklar:

- Ajda Altın: ajda_altin
- Sanal Kuyumculuk: sanal_kuyumculuk
- Tuğrul Kuyumculuk: tugrul_kuyumcu

Kaynakların kullanım koşulları ve gerekli izinleri kontrol edilmeden otomatik veri toplama etkinleştirilmemelidir.

Referans fiyatı 5 dakikada, ürün fiyatları 30 dakikada bir güncellenmek üzere yapılandırılmıştır. Ürün bağlantılarının keşfi günlük olarak gerçekleştirilir.

```powershell
docker compose logs -f scraper
```

Başarısız veri toplama işlemleri mevcut fiyatların gözlem zamanını yenilemez. Geçmiş ham fiyat dosyaları başlangıçta otomatik olarak piyasaya aktarılmaz.

Yeni kurulumda gerçek ürünlerin görüntülenebilmesi için veri toplama işleminin başarılı olması gerekir.

## Anomali tespiti

Eşdeğer ürün gruplarında IQR, Robust Z-score ve Isolation Forest kullanılır. Yeterli gözlem bulunan gruplarda üç yöntemin en az ikisinin işaretlediği fiyatlar anomali olarak değerlendirilir.

Sekizden az gözlem bulunan gruplarda, güncel referans fiyatı mevcutsa teorik altın değerinden sapma değerlendirilir.

Referans sapma eşikleri:

- Alt sınır: -%20
- Üst sınır: +%30

Bu eşikler prototip için belirlenmiş sezgisel değerlerdir.

## Karar destek sistemi

AHP ile dört kriterin ağırlıkları belirlenir:

1. Saf gram maliyeti
2. Fiyat güncelliği
3. Satıcı doğrulama durumu
4. Satış sonrası hizmet bilgisi

TOPSIS ile uygun teklifler sıralanır.

Aynı kategorideki farklı ağırlık ve saflığa sahip ürünler saf gram maliyeti üzerinden karşılaştırılabilir.

Anomali olarak işaretlenen veya 24 saatten eski teklifler sıralamaya dahil edilmez. Sonuçlar kesin satın alma tavsiyesi veya satıcı güvenilirliği garantisi değildir.

## Kullanıcı rolleri

- Alıcı: Ürün inceleme, karşılaştırma ve karar destek
- Satıcı: Profil düzenleme ve teklif yönetimi
- Yönetici: Satıcı doğrulama, teklif denetimi ve referans fiyat yönetimi

Varsayılan yerel yönetici hesabı:

- E-posta: admin@example.test
- Parola: DemoAdmin123!

Bu bilgiler yalnızca yerel geliştirme içindir. Genel erişime açılmadan önce değiştirilmelidir.

## İsteğe bağlı demo hesapları

Demo betiği yalnızca gerçek kullanım ortamından ayrı bir yerel test kurulumunda çalıştırılmalıdır.

Mevcut çalışan veritabanında çalıştırılması gerekli değildir.

```powershell
python scripts/setup_demo.py --api http://localhost:8000 --confirm-demo
```

| Rol | E-posta | Parola |
|---|---|---|
| Alıcı | buyer@example.test | DemoTest123! |
| Satıcı | seller@example.test | DemoTest123! |

Betiğin oluşturduğu örnek teklif başlangıçta pasiftir. Katalogda uygun ürün bulunmazsa teklif oluşturulmaz.

Demo satıcısının teklifleri sonradan aktifleştirilirse piyasa sonuçlarına dahil olabilir. Bu nedenle demo işlemleri ayrı bir test veritabanında yapılmalıdır.

Demo betiğinin sözdizimi ve komut satırı seçenekleri doğrulanmıştır; uçtan uca çalıştırma testi yapılmamıştır.

## Testler

```powershell
docker compose cp ./backend/tests api:/app/tests
docker compose exec -T api python -m unittest discover -s tests -v
```

Son doğrulamada:

- 32/32 otomatik birim ve regresyon testi başarılıdır.
- 29/29 ayrı API ve panel kontrolü başarılıdır.
- Dört Docker servisi çalışmaktadır.
- Beş ürün kategorisinde toplam 14 aktif gerçek teklif gözlemlenmiştir.

## Deneysel değerlendirme

Kontrollü anomali tespiti deneyleri ve TOPSIS duyarlılık analizi gerçekleştirilmiştir.

```powershell
docker compose exec api python -m app.algorithms.experiment
docker compose exec api python -m app.algorithms.validation
```

Deney sonuçları ve grafikler:

- docs/experiments/baseline
- docs/experiments/validation
- docs/experiments/figures

## Sınırlılıklar

- Gerçek piyasa verilerindeki eşdeğer ürün grupları sınırlı büyüklüktedir.
- Anomali performansı kontrollü sentetik veri kümelerinde ölçülmüştür.
- Gerçek etiketli piyasa verileriyle performans doğrulaması yapılmamıştır.
- Referans fiyat sapma eşikleri ampirik olarak kalibre edilmemiştir.
- Kaynak sitelerin yapısı ve erişim politikaları değişebilir.
- Tamamen boş veritabanıyla uçtan uca final kurulum testi yapılmamıştır.
- Sistem akademik prototiptir; üretim ortamı güvenlik denetimi yapılmamıştır.

Ayrıntılı doğrulama durumu: docs/FINAL_STATUS.md
