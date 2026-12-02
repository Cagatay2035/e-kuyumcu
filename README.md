# E-Kuyumcu — geliştirme sürümü

Mevcut React prototipi korunmuştur. Bu ara geliştirme paketinde PostgreSQL şeması, FastAPI okuma ve hesaplama uçları, AHP/TOPSIS/IQR/Robust Z-score algoritmaları bulunmaktadır. Frontend henüz API'ye bağlı değildir; mevcut fiyatlar demo verisidir. Kimlik doğrulama, satıcı/yönetici işlemleri, gerçek veri aktarımı ve karar uygunluk filtresi henüz tamamlanmamıştır.

## Windows PowerShell
Mevcut .env dosyanızı koruyun. Yeni kurulumda `Copy-Item .env.example .env` ile başlayıp parolayı düzenleyin.

```powershell
docker compose up -d --build
Get-Content -Raw database/schema/001_initial.sql | docker compose exec -T db psql -U ekuyumcu_user -d ekuyumcu -v ON_ERROR_STOP=1
```

İkinci komut mevcut PostgreSQL volume için de şemayı uygular; veri silmez. Kullanıcı/veritabanı adları farklıysa uyarlayın. API: http://localhost:8000/docs . Frontend: `cd frontend; npm.cmd ci; npm.cmd run dev`.

## Algoritma testleri
```powershell
cd backend
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
```

Ara rapor §6.4 uyarınca backend teorik değerinde ayar/24 kullanılır. Mevcut frontend demo saflık oranları henüz buna uyarlanmamıştır. AHP/TOPSIS hesaplama endpointi genel amaçlıdır; henüz ilan uygunluğu doğrulayan bir sıralama endpointi değildir. 8 gözlemden az gruplar değerlendirilemez. Docker ve PostgreSQL entegrasyonu bu çalışma ortamında test edilmemiştir.

## Entegre geliştirme sürümü

PowerShell: `.env.example` dosyasını `.env` olarak kopyalayın (mevcut dosyanızı koruyun). `docker compose up -d --build` ile API ve PostgreSQL başlatın. `cd frontend; npm.cmd ci; npm.cmd run dev` ile arayüzü açın. API: http://localhost:8000/docs. Yönetici demo hesabı: admin@example.test / DemoAdmin123! (yalnızca yerel kullanım; dağıtımdan önce AUTH_SECRET ve ADMIN_PASSWORD değiştirilmeli). Satıcı hesabı kayıt ekranından açılır. Yönetici satıcıyı doğrular; satıcı profil değişikliği onayı sıfırlar. Demo teklifler 24 saat sonra sıralamaya uygun değildir. Gerçek kaynak entegrasyonu henüz yoktur. Fiyat kriteri ve prim aynı anda kullanılmaz. Ağırlıklar örnek başlangıç değerleridir. Oturum belirteci HMAC imzalıdır, JWT değildir. Canlı entegrasyon testi gereklidir.

## Gerçek veri final adayı

Önce `docs/FINAL_STATUS.md` dosyasını okuyun. `.env.example` dosyasını `.env` olarak kopyalayın (mevcut veritabanınız varsa eski yerel .env dosyanızı koruyun). Parolaları ve AUTH_SECRET değerini değiştirin. Eski Vite sunucusunu durdurun. `docker compose up -d --build` ardından http://localhost:5173 ve http://localhost:8000/docs adreslerini açın. Worker logları: `docker compose logs scraper`. İzin doğrulanmadan otomatik ağ erişimini etkinleştirmeyin. Gerçek referans için yönetici tokenıyla Swagger POST /api/admin/reference kullanın. `docker compose exec api python -m app.algorithms.experiment` kontrollü deneyi çalıştırır. Eski veritabanı volume'unu silmeyin.

### Otomatik veri toplama (ikinci güncelleme)
`.env` dosyasında `GOLDAPI_KEY` (GoldAPI sağlayıcısından alınan anahtar) ve izinleri kontrol edilmiş `SCRAPER_ALLOWED_SOURCES` değerlerini ayarlayın. Referans aralığı `REFERENCE_INTERVAL_SECONDS=300`, teklif aralığı `SCRAPER_INTERVAL_SECONDS=1800`. Worker günlük keşif yapar. Başarısız gözlemler fiyat zamanını yenilemez. Kaynaklar engel veya belirsiz veri döndürürse kayıt alınmaz. `docker compose logs -f scraper` ile sonuçları izleyin. Canlı erişim bu ortamda test edilemedi; `docs/FINAL_STATUS.md` sınırlamaları açıklar.
