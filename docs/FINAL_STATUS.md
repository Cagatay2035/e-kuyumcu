# Final adayının durumu

- 12 algoritma birim testi başarılı; Python derleme kontrolü başarılı.
- Isolation Forest, IQR ve robust Z-score market endpointine entegre. En az 8 kayıt; OR birleşimi. Deney sentetiktir, gerçek performans kanıtı değildir.
- Ham 31 fiyat gözlemi korunmuştur. Otomatik içe aktarma yalnızca açık saflık ve satıcı bilgisi bulunan kayıtları alır. Trendyol mağaza-fiyat eşleşmesi doğrulanmadığından dışarıda tutulur. Diğer kategoriler henüz tamamlanmadı.
- Worker varsayılan olarak ağ isteği yapmaz. İzin doğrulanırsa SCRAPER_ALLOWED_SOURCES=n11 ile mevcut n11 kayıtları 30 dakikada bir güncellenir. Ahlatcı yenileme adaptörü ve yeni ürün keşfi zamanlaması tamamlanmadı.
- Gerçek referans fiyatı doğrulanmış otomatik kaynak bulunmadı. Yönetici Swagger üzerinden POST /api/admin/reference ile kaynak URL ve gerçek gözlem zamanı girer. Referans yoksa teorik değer hesaplanmaz ve sıralama kapalıdır.
- İçe aktarılan mağazalar doğrulanmamıştır; yönetici doğrulaması ve satış sonrası bilgi gerekir. Az veri nedeniyle gerçek TOPSIS sıralaması henüz mümkün olmayabilir.
- Docker çalıştırma ve frontend build doğrulanmadı: Docker mevcut değil, npm çevrimdışı önbelleğinde Vite yok. Tam entegrasyon, beş kategori, gerçek referans otomasyonu, kaynak izinleri, tam IEEE SDD ve deneysel eşleştirme doğrulaması açık işlerdir.
- Mevcut AHP oran matrisi ve tasarım korunmuştur; tam ikili karşılaştırma arayüzü eklenmedi.

## İkinci güncelleme
- Arşivdeki 31 gözlem yeniden işlendi: 9 teklif kabul edildi (4 gram, 2 çeyrek, 2 yarım, 1 tam). Düz bilezik için gerçek gözlem yok. Aynı satıcının birden çok ürünü bağımsız satıcı değildir.
- Beş kategori için ürün özellik ayrıştırıcısı, günlük bağlantı keşfi, JSON-LD yenileme ve Trendyol için açık satıcı/merchantId eşleşmesi kontrolü eklendi. Trendyol arşivinde bu kanıt yoktur. Tuğrul Altın metadata-only ve Ahlatcı embedded JSON canlı adaptörleri tamamlanmadı.
- GoldAPI XAU/TRY adaptörü eklendi: troy ons fiyatı 31.1034768 ile bölünür; kaynak zamanı korunur. GOLDAPI_KEY ve sağlayıcı erişimi gerekir. Canlı istek doğrulanamadı (ortam DNS erişimi yok).
- Kaynak izinleri doğrulanmadan SCRAPER_ALLOWED_SOURCES boş bırakılır. Otomatik toplama için izinli kaynakları virgülle ayırarak .env dosyasına yazın. Örnek: n11,tugrul_kuyumcu,sanal_kuyumculuk,trendyol. Bu örnek izin verildiği anlamına gelmez.
- Canlı stok değişiklikleri, kaynakların gerçek sayfa yapısı, Docker ve frontend entegrasyonu henüz doğrulanmadı. Bu paket teslim onayı değildir.
