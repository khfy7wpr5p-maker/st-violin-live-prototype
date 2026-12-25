# VLP-05 · MusicXML konum takibi

## Kullanım

Derlenmiş modülleri localhost veya HTTPS üzerinden sunun. MusicXML metnini
yerel dosyadan okuyun. Başlatmayı kullanıcı eylemine bağlayın.

```js
import { parseScore } from './dist/musicxml.js'
import { startFollowing } from './dist/mic.js'

const score = parseScore(xmlText)
const session = await startFollowing(score, ({status, position, bpm}) => {
  console.log(status, position?.measure, position?.beat, position?.index, bpm)
}, 440)
if (session.status === 'running') {
  window.addEventListener('pagehide', () => session.stop(), { once: true })
}
```

Durdurma eyleminde session.stop() çağrılır. İzin reddi denied, eksik API
unsupported, diğer başlatma sorunları unavailable döndürür. Tarayıcıda
harici XML paketi veya Python gerekmez. Görsel imleç VLP-06 kapsamındadır.

## Kabul edilen girdi ve konum

Sıkıştırılmamış, tek partili, tek sesli score-partwise XML metni kullanılır.
Süreler divisions üzerinden dörtlük birimine çevrilir. Varsayılan payda
4'tür. Örneğin 9/8'de beat birden başlayan sekizlik konumudur. Aksak vuruş
gruplaması yapılmaz. bpm dörtlük/dakikadır. measure yazılı ölçü numarasıdır.
index tekrarlar açıldıktan sonraki sıfır tabanlı olaydır. Uzatma bağı tek
başlangıçtır ve bağlı nota ilk ölçüsünde kalır. Basit ileri ve geri tekrar,
tam yarım ses değiştiricileri ve suslar desteklenir.

Akor, çoklu parti, backup/forward, çarpma, transpozisyon ve alternatif sonlar
reddedilir. Karmaşık tekrarlar, D.C./D.S., mikrotonlar, MXL, tempoya göre
ölçü içinde sürekli imleç ve çok sesli eşlik kapsam dışıdır. Tam MusicXML
şema doğrulaması yapılmaz. Girdi 5 milyon karakterle sınırlıdır.

## Karar yöntemi

- YIN ve entonasyon katmanından gelen güvenilir başlangıçlar La4 referansına
  göre en yakın MIDI perdesine yuvarlanır. Çeyrek ses sınırında yanlış nota
  seçimi mümkündür. Aynı perdenin yeniden çalınması ayrı olaydır. VLP-04'te
  kaçan zayıf yay değişimleri burada da kayba neden olabilir.
- Beklenen perde takip konumunu ilerletir. Başlangıç temposu 120 BPM'dir.
  Dörtlük başına 200–2000 ms aralığındaki süreler yarı ağırlıkla güncellenir.
  Sessizlik zamanı gelmiş susa ilerler. Yeni nota için ses gerekir.
- İlk uyuşmazlıkta uncertain, devamında lost döner. Son kabul edilen konum
  korunur. Farklı perdelerden oluşan tekil bir devam dizisi geri veya ileri
  sıçramayı doğrular. Eserde bulunmayan yanlış perdeden sonra sıradaki
  iki zaman aralığı da beklentiye ±%30 uyarsa yanlış nota atlanabilir.
  recovered ile bildirilen recoveryMs ilk fark edilen uyuşmazlıktan itibaren
  geçen süredir. Aynı ses dizisi tekrarlandığında hata geç fark edilebilir.
- Akış kesintisi sus sayılmaz. Zaman, 20 ms'lik gözlemler üzerinden ilerler.
  Fiziksel saatle eşitleme veya kaçırılan ses bloklarını telafi etme yoktur.

## Matchmaker karşılaştırması

Temiz Node kurulumundan ve derlemeden sonra ayrı Python ortamı kullanın.
Deney Linux x64, Node 24.24.0, Python 3.12.16, pymatchmaker 0.5.2,
NumPy 2.5.5, SciPy 1.18.1 ve Partitura 1.9.1 ile çalıştırıldı.
Kurulum büyük dolaylı bağımlılıklar getirebilir. Karşılaştırma sırasında
isteğe bağlı FluidSynth devre dışıdır, ses bankası indirilmez.

```sh
python3.12 -m venv ../mm
../mm/bin/pip install pymatchmaker==0.5.2 numpy==2.5.5 scipy==1.18.1 partitura==1.9.1
node bench/follow.mjs | ../mm/bin/python bench/compare.py
node bench/follow.mjs --validation | ../mm/bin/python bench/compare.py
```

Her notanın kimliği, tekrarlar açıldıktan sonraki olay indeksiyle sınanır.
İki ayrı sentetik partide aynı senaryolar kullanıldı. İkinci ölçü iki kez
çalınır. Her senaryoda iki yönteme de aynı perde sırası sağlandı.
[Matchmaker OLTWArztEvent](https://github.com/pymatchmaker/matchmaker/blob/v0.5.2/matchmaker/dp/oltw_arzt.py)
varsayılan parametrelerle 128 boyutlu tek etkin MIDI perdesi vektörünü alır.
Bu varyant her adımda zaman damgası kullanmaz. Yerel yöntem zaman bilgisini
de kullanır. Suslar ayrı test edilir. Hatalı, belirsiz veya kayıp konumlar
paydadan çıkarılmaz. Atlanan ve hiç çalınmayan notanın başlangıcı yoktur.

| Senaryo | Yerel 1 | OLTW 1 | Yerel 2 | OLTW 2 |
|---|---:|---:|---:|---:|
| Sabit tempo ve tekrar | 19/19 | 18/19 | 19/19 | 16/19 |
| Tempo değişimi | 19/19 | 18/19 | 19/19 | 16/19 |
| Yanlış perde | 18/19 | 18/19 | 18/19 | 16/19 |
| Nota atlama | 17/18 | 17/18 | 17/18 | 16/18 |
| Geri dönüş | 22/25 | 17/25 | 23/25 | 16/25 |
| Toplam | 95/100 | 88/100 | 96/100 | 80/100 |

İlk örnek geliştirme sırasında kullanıldı. İkinci örnek kural değişmeden
denendi. Yerel takipte ilk yanlış konumdan ilk doğru konuma dönüş, yanlış
perde ve atlamada 500 ms, geriye dönüşte sırasıyla 1500 ve 1000 ms sürdü.
OLTW ilk örnekte geriye dönüşten sonra 3500 ms içinde doğru konuma geldi.
İkinci örnekte bazı son tekrarlar bitişe dek düzelmedi. Tempo değişiminde
120 → 150 → 92,31 BPM hedeflerine karşı yerel son tahminler 120, 149,71
ve 93,43 oldu. Sonuçlar bu iki örneğe ve seçilen özelliklere özgüdür.

## Akış kontrolü ve ölçülmeyenler

48 kHz sentetik YIN testinde iki ayrı La başlangıcı, sus ve Si izlendi.
Chrome Headless Shell 159.0.8154.112 içinde gerçek DOMParser ve AudioWorklet
ile 440 → 493,88 Hz osilatör akışı 7. ölçünün 1. ve 2. vuruşlarına ilerledi.
Modüller yüklendikten sonra ağ kesildi. Durdurma sonrası iz kapandı.
İzin reddi simüle edildi. Gerçek keman, iPhone, fiziksel mikrofon, uçtan uca
gecikme ve çevrimdışı yeniden açılış ölçülmedi. Bu sonuçlar genel öğrenci
performansını veya mikrofon doğruluğunu göstermez.
