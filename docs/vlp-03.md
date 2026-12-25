# VLP-03 · Mikrofon ve açık tel deneyi

## Yeniden çalıştırma

README'deki temiz kurulum ve derlemeden sonra `node bench/open-strings.mjs`
komutunu çalıştırın. `npm test` ayrıca 44,1 / 48 / 96 kHz girişlerde açık
telleri, sessizliği, sabit ofseti ve deterministik gürültüyü sınar.

Uygulama içinden kullanım için derlenmiş modülleri aynı dizinde HTTPS veya
localhost üzerinden sunun. Aşağıdaki kodu kullanıcı eylemiyle çağırın.

```js
import { startMic } from './dist/mic.js'

const session = await startMic(hz => console.log(hz))
if (session.status === 'running') {
  window.addEventListener('pagehide', () => session.stop(), { once: true })
} else {
  console.log(session.status)
}
```

Durdurma eyleminde de session.stop() çağrılır. İzin reddinde denied,
API eksikse unsupported, diğer başlatma hatalarında unavailable döner.
Sayfa kendiliğinden izin istemez. Örnekler kaydedilmez veya ağa gönderilmez.

## Yöntem ve lisans

[YIN makalesi](https://doi.org/10.1121/1.1458024) temelinde bağımsız TypeScript
varyantı yazıldı. [Pitchfinder 2.3.4 paket bildirimi](https://github.com/peterkhayes/pitchfinder/blob/master/package.json)
“GNU v3” diyor. Bu paketten kod alınmadı ve paket kurulmadı. Proje için yeni
bir dağıtım lisansı tanımlanmadı. Bu değerlendirme üçüncü taraf kodu kullanma
veya model dağıtma izni vermez.

20 ms ayrık pencere, enerji eşiği 0,00001, kümülatif ortalamaya göre
normalize farkta 0,12 altındaki ilk vadi ve parabolik iyileştirme kullanılır.
150–1200 Hz dışı sonuçlar boş döner. 48 kHz'de her dördüncü referans
örneği karşılaştırılır, gecikme adımı tek örnektir. Bu işlem yükünü azaltır
ancak gerçek yay gürültüsü ve güçlü üst harmonikler ek sınama gerektirir.

## Ölçüm kaydı

Linux x64 çalışma ortamı, Node 24.24.0, 48 kHz, 960 örnek, 100 ısınma
penceresi. Her tel için 200 sinüs ve 200 gürültülü harmonik pencere.
Temel genlik 0,3, ikinci harmonik 0,4, gürültü ±0,02, tohum 42.
Tablodaki süreler iki koşulun daha yüksek p50 ve p95 değerleridir.
Süreler yalnızca analyzeFrame çağrısını kapsar.

| Tel | Referans Hz | En büyük mutlak hata Hz | p50 ms | p95 ms |
|---|---:|---:|---:|---:|
| Sol | 195,998 | 0,1711 | 0,0555 | 0,1971 |
| Re | 293,665 | 0,1867 | 0,0368 | 0,0720 |
| La | 440,000 | 0,2822 | 0,0282 | 0,2494 |
| Mi | 659,255 | 0,3558 | 0,0190 | 0,1321 |

1.600 pencerede kayıp 0, oktav hatası 0 (±1 oktav çevresinde 50 cent).
Sıfır girişte sonuç null. Bunlar kararlı sentetik seslerdir. Nota başlangıcı
başarısı, gerçek keman doğruluğu veya uçtan uca gecikme ölçülmedi.

Chrome Headless Shell 159.0.8154.112, Linux, tek 440 Hz denemesi.
Sanal mikrofon API'si NotSupportedError döndürdüğü için getUserMedia yerine
48 kHz Web Audio osilatöründen MediaStream verildi. AudioWorklet gerçek
tarayıcıda çalıştı. Modüller yüklendikten sonra ağ kapatıldı. İlk 3 pencere
boş, sonraki 47 pencere 440 ±1 Hz. Durdurma sonrası iz ended durumunda,
250 ms boyunca ek bildirim yok. İzin reddi NotAllowedError ile simüle edildi.
İlk yükleme olmadan açılış, fiziksel giriş, iPhone/iPad, uzun süreli kullanım
ve harici senkron ölçüm bekliyor. 20 ms pencere toplam gecikmeyi göstermez.

## Ayrı karşılaştırma planı

STRAdi için web projesinin dışında ayrı Python sanal ortamı ve sürüm kilidi
kullanılacak. Önce sürüm, ağırlık lisansı ve bağımlılıklar doğrulanacak.
Aynı sentetik giriş ve etiketlerle kayıp, oktav hatası, gecikme ve bellek
ölçülecek. Matchmaker ayrı ortamda kalacak. Bu aşamada model indirilmedi.
