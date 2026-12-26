# VLP-06 mimarisi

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
geliştirme bağımlılığıdır. @xmldom/xmldom 0.9.12 (MIT) yalnızca Node deneyleri ve testleri içindir. Kilit dosyası ve kurulu paket denetlenir.
YIN varyantı yerel TypeScript kodudur. Harici sinyal işleme paketi kullanılmaz.
STRAdi ve Matchmaker ayrı ortamlarda kalır. Model ağırlıkları pakete girmez.

Öğrenci sesi kaydedilmez ve dışarı gönderilmez. İleride çevrimdışı açılış
ilk yüklemeden sonra uçak modunda uygulama kapatılıp açılarak sınanır.
VoiceOver için başlatma, durdurma, metinle sonuç ve ayarlanabilir duyurular
sınanır. Konuşmanın yanlış nota ilerlemesine yol açıp açmadığı kontrol edilir.
Bu kontroller ve ürün entegrasyonu VLP-05 kapsamı dışındadır.

## Yerel ses akışı

Kullanıcı eylemi → startMic → mono MediaStream → 48 kHz AudioContext →
çıkışsız AudioWorklet → Yin → MessagePort üzerinden startMic için Hz veya null.
İşlemci değişken boyutlu blokları 960 örneklik tek bir çalışma tamponuna
yazar. Giriş kopunca eksik pencere atılır. Ham örnekler porttan geçmez.
İzin reddi, giriş kaybı, işlemci hatası ve açıkça durdurma ayrı sınanır.
Aynı anda tek oturum açmak ve sayfadan çıkarken durdurmak çağıranın görevidir.

## VLP-04 entonasyon yolu

startIntonation, işlemciyi observations seçeneğiyle açar. Port üzerinden
yalnızca Hz, RMS düzeyi ve YIN periyodiklik puanı geçer. Akış kesilince
null gönderilir. Ana iş parçacığındaki Intonation nesnesi son 25 geçerli
perdeyi, geçiş adaylarını ve düzey geçmişini oturum süresince işler.
Ham ses kaydedilmez. Hedef oturum başında seçilir. Önceki startMic
çağrılarının sonuç biçimi korunur. [Ölçüm ve sınırlar](vlp-04.md)

## VLP-05 konum takibi

Tarayıcıdaki DOMParser ile okunan tek parti, tekrarları açılmış bir olay
dizisine dönüşür. LiveFollower, 20 ms gözlemlerden Intonation ile nota
başlangıcı çıkarır. Follower, notaları ve susları aynı olay numaralarıyla
izler. Sonuçtaki position son kabul edilen konumdur. Durum belirsizse
tüketici bu konumu doğru eşleşme olarak saymamalıdır. Python karşılaştırma
aracı yalnızca bench dizininde çalışır. [Deney raporu](vlp-05.md)

## VLP-06 bağımsız ekran

index.html ve screen.css derlenen dist/screen.js modülünü kullanır.
startPractice aynı LiveFollower güncellemesinden konumu ve perdeyi alır.
Ek bir mikrofon akışı açılmaz. practice.ts hedef, ölçüm ve duyuru metinlerini
üretir. staff.ts yalnızca görünür nota grubunu SVG olarak çizer. Ekran
okuyucusu için metin karşılığı vardır. Girişler metin olarak işlenir.
Dosya ve referans seçimi oturum boyunca kilitlenir. Arka plana geçme,
geciken izin ve sonlandırma sırasında MediaStream kapatılır.
[Deney ve doğrulama sınırları](vlp-06.md)
