# VLP-03 mimarisi

Çağıran bileşen tek kanallı Float32 tamponunu, Hz cinsinden örnekleme hızını
ve oturumdaki ilk örnek indeksini sağlar. analyzeFrame üst veriyi doğrular ve
tamponu seçilen PitchEngine motoruna eşzamanlı iletir. Motor tamponu değiştirmemeli,
saklamamalı veya göndermemelidir. Bu sözleşme bir güvenlik yalıtımı sağlamaz.
Motor Hz veya perde belirlenemediğinde null döndürür. Geçersiz sonuç hata üretir.
Testlerde yalnızca sentetik tampon ve sabit yanıt veren motorlar vardır.

## Ölçüm

summarizeMs analiz sonrasında süreleri kopyalayıp sıralar. p50 ve p95 için
yüzdelik oran ile örnek sayısının çarpımı yukarı yuvarlanır. Veri yoksa sonuç
null olur. Algoritma süresi ile harici senkron kayıttan ölçülecek mikrofon–ekran
gecikmesi ayrı raporlanır. Cihaz, tarayıcı sürümü, örnekleme hızı, tampon boyutu
ve tekrar sayısı kaydedilir. Gerçek cihaz performansı henüz ölçülmedi.

## Bağımlılıklar ve sonraki aşamalar

Çalışma zamanı bağımlılığı yoktur. Derleyici TypeScript 5.9.3 (Apache-2.0)
geliştirme bağımlılığıdır. Kilit dosyası ve kurulu paket denetlenir.
YIN varyantı yerel TypeScript kodudur. Harici sinyal işleme paketi kullanılmaz.
STRAdi ve Matchmaker ayrı ortamlarda kalır. Model ağırlıkları pakete girmez.

Öğrenci sesi kaydedilmez ve dışarı gönderilmez. İleride çevrimdışı açılış
ilk yüklemeden sonra uçak modunda uygulama kapatılıp açılarak sınanır.
VoiceOver için başlatma, durdurma, metinle sonuç ve ayarlanabilir duyurular
sınanır. Konuşmanın yanlış nota ilerlemesine yol açıp açmadığı kontrol edilir.
Bu kontroller ve ürün entegrasyonu VLP-03 kapsamı dışındadır.

## Yerel ses akışı

Kullanıcı eylemi → startMic → mono MediaStream → 48 kHz AudioContext →
çıkışsız AudioWorklet → Yin → MessagePort üzerinden Hz veya null.
İşlemci değişken boyutlu blokları 960 örneklik tek bir çalışma tamponuna
yazar. Giriş kopunca eksik pencere atılır. Ham örnekler porttan geçmez.
İzin reddi, giriş kaybı, işlemci hatası ve açıkça durdurma ayrı sınanır.
Aynı anda tek oturum açmak ve sayfadan çıkarken durdurmak çağıranın görevidir.
