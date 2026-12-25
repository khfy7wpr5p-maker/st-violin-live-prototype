# VLP-04 · Entonasyon ve yay geçişleri

## Kullanım

README'deki derlemeden sonra bir kullanıcı eyleminde çağırın.
İlk parametre MIDI nota numarası, son parametre La4 frekansıdır (varsayılan 440 Hz).
Örnekte La4 hedefi 442 Hz olarak ayarlanır.

```js
import { startIntonation } from './dist/mic.js'

const session = await startIntonation(69, reading => {
  if (!reading) return console.log('Değerlendirme bekliyor')
  console.log(reading.hz, reading.cents, reading.vibrato, reading.event)
}, 442)
if (session.status === 'running') {
  window.addEventListener('pagehide', () => session.stop(), { once: true })
}
```

Durdurmak için çalışan oturumda session.stop() çağrılır. Hedef değişirse
oturumu yeniden açın. Bu sürüm nota takibi veya öğrenci puanlaması yapmaz.

## Değerlendirme

- Eşit aralıklı düzende hedef Hz = La4 × 2^((MIDI − 69)/12).
  Fark = 1200 × log₂(ölçülen Hz / hedef Hz). Eksi değer pes, artı değer tizdir.
  Hedef oturum boyunca sabittir. YIN ölçüm aralığı 150–1200 Hz'dir.
- 20 ms pencerelerde YIN vadisinin normalize değerini 1'den çıkararak
  periyodiklik puanı elde edilir. 0,92 altındaki sonuçlarda geri bildirim
  durur. Bu puan doğru nota olasılığı değildir. Kesinti veya güvensiz
  sesli pencere geçmişi sıfırlar. Kısa sessizlikte yalnızca yeniden
  başlama ayrımı için önceki sesin bilgisi tutulur.
- İlk üç tutarlı pencere onset üretir. Son 10 perdenin alt ve üst
  uçlarının orta noktasından en az 70 cent uzaklaşan üç tutarlı pencere
  kesintisiz girişte legato adayıdır. Ardışık adaylar en fazla 45 cent
  ayrılabilir. 60 ms karar süresi cihaz gecikmesini içermez.
- Vibrato için 20–25 pencere içinde ±12 cent bandının iki tarafı arasında
  3–9 geçiş aranır. Vibratoda cents alanı son pencerelerin alt ve üst
  uçlarının ortasını verir. hz alanı anlık kalır.
- Aynı perdede RMS düzeyinin önceki düzeyin %67'si altına inip 1–4
  pencere içinde en az %84'üne çıkması rebow adayıdır. Yeniden tetikleme
  için en az altı pencere gerekir. Bunlar ses ipuçlarıdır. Yay yönünü
  kanıtlamaz. Vurgu veya kısa duraklama aynı etkiyi oluşturabilir.

## Tekrarlanabilir sentetik deney

Node.js 24.24.0, Linux x64, YIN, 48 kHz mono, 960 örnek. Derlemeden sonra
`node bench/intonation.mjs` çalıştırılır. Sentetik sinüsün fazı korunur.
Kararlı seslerde her koşulun ilk iki karar penceresi ölçüme katılmaz.

| Koşul | Sonuç |
|---|---|
| Sol3, Re4, La4, Mi5 × 440/442 Hz × −25/0/+25 cent × 50 pencere | 1.200 ölçüm, 0 kayıp |
| Mutlak cent hatası | Medyan 0,033, en yüksek 0,163 |
| 4–7 Hz vibrato, ±30 ve ±50 cent, 8 × 2 saniye | 0 yanlış geçiş, 647/800 pencerede vibrato işareti, başlangıç dahil |
| Kesintisiz 100 cent basamak, 400 ms aralık | 20/20 geçiş, 60 ms karar süresi |
| 20 ms genlik düşüşü, %100 / %80 / %40 | Her koşulda 20/20 toparlanma algılandı |
| 20 ms genlik düşüşü, %20 | 20/20 kaçtı |

Daha zayıf ipuçlarına duyarlılık için eşiği daha fazla düşürmek yavaş
dinamiklerde yanlış tetikleme riskini artırır. Ayrı birim testlerinde
64 vibrato faz/hız kombinasyonu, yavaş dinamikler, tremolo, sessizlik ve
düşük güven sınanır. Sentetik düşüşler gerçek yay etiketlerinin yerini tutmaz.

Chrome Headless Shell 159.0.8154.112 üzerinde 48 kHz osilatör MediaStream
olarak bağlandı. Modül yüklemesinden sonra ağ kapatıldı. 440 Hz giriş ve
442 Hz hedefle 51 bildirimde 46 ölçüm beklenen −7,85 cent değerine
0,5 cent içinde yakındı. İzin reddi simüle edildi. Durdurma sonrası iz
kapandı. Fiziksel mikrofon, gerçek keman, mobil Safari, uçtan uca gecikme
ve çevrimdışı yeniden açılış ölçülmedi.
