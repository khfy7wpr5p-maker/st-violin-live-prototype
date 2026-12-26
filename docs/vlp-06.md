# VLP-06 · Keman çalışma ekranı

README'deki yerel kurulumdan sonra Açık teller örneğini kullanın veya
MusicXML aç ile tek sesli dosya seçin. La referansını 440 ya da 442 Hz
olarak belirleyin. Mikrofonu başlat ile izin verin. Durdur çalışmayı başa
alır. Arka plana geçince veya sayfadan ayrılınca mikrofon kapatılır.

## Gösterim

- Portede hedef, işaretçi ve nota adı birlikte gösterilir. İmleç görünür
  gruptan çıktığında veya geri geldiğinde grup yenilenir. Eşit aralıklı
  nota işaretleri yalnızca yüksekliği gösterir. Orijinal ritim, bağ, anahtar
  donanımı ve sayfa düzeni çizilmez. Sesler diyezli adlara dönüştürülür.
- Dosya en çok 5 MB olabilir. VLP-05'in tek parti sınırlamaları geçerlidir.
  Ekran MIDI 51–86 aralığını kabul eder. Bozuk dosya önceki çalışmayı silmez.
- Yanlış notada sıradaki hedef ile duyulan perde karşılaştırılır. Konum
  kaybolursa veya güven düşerse cent geri bildirimi durur. Merkez ±5 centtir.
  Gösterge ±50 centle sınırlıdır. Sayısal değer tam farkı gösterir.
- Sistem ekran okuyucusu için ölçü veya nota değişimlerinde nazik canlı
  bildirimler seçilebilir. Aralık en az 1,5 saniyedir. Hızlı geçişlerde
  her nota okunmaz. Görsel veriler 20 ms ses pencereleriyle yenilenir.
  Ekranın kendi ses sentezi veya ağ üzerinden ses işleme özelliği yoktur.

## Deney kaydı

Node 24 üzerinde sahte mikrofon, XML, ekran durumu, görünür nota grubu,
gecikmiş izin, bağlantı kaybı ve bildirim sınırı testleri npm test içindedir.
Linux Chrome Headless Shell 159.0.8154.112 ile 320, 390, 768 ve 1200 CSS piksel
genişliklerinde yatay taşma gözlenmedi. Dosya, referans, duyuru ve mikrofon
kontrollerine Tab ile erişildi. Enter ile başlatma ve izin reddi sınandı.
axe-core 4.14.1 başlangıç ve canlı örnek ekranlarda ihlal raporlamadı.

Web Audio osilatöründen sağlanan 48 kHz MediaStream ile 443 Hz sinyal La4
hedefinde +12 cent gösterdi. Ağ kesildikten sonra 493,88 Hz ile Si4'e ve
7. ölçünün ikinci vuruşuna geçildi. Durdurma sonrası ses izi ended oldu.
Bu deney ilk yüklemeden sonra ağsız çalışma ile sınırlıdır.

Üç sentetik Türkçe konuşma örneği (eSpeak NG, tr, tr+f3, tr+m3) 48 kHz'e
çevrilip ayrı ayrı doğrudan YIN ve Açık teller takibine verildi. tr+f3
örneğinde ilk konum yanlış kabul edildi. Diğer ikisinde eşleşme olmadı.
Bu yüzden otomatik müzik duyuruları kapalı başlar. Duyuru açılırsa
kulaklık uyarısı gösterilir. Tarayıcının veya sistemin kendi sesleri yine
mikrofona girebilir. Hoparlörle kullanımda yanlış ilerleme riski sürer.

Gerçek keman ve fiziksel mikrofonla iPhone ve iPad Safari üzerinde
VoiceOver odak sırası, duyuruların anlaşılması, hoparlör ve kulaklık farkı,
arka plana geçiş, uzun çalışma ve uçak modunda yeniden açılış doğrulanmalıdır.
