# st-violin-live-prototype

VLP-06 bağımsız keman çalışma ekranını içerir. [Ekran ve erişilebilirlik](docs/vlp-06.md)
[Kurulum, desteklenen notalar ve karşılaştırma](docs/vlp-05.md)
[Entonasyon sonuçları](docs/vlp-04.md) · [Mikrofon ve YIN](docs/vlp-03.md) · [Mimari](docs/architecture.md)

## Yerel doğrulama

Node.js 24 ve npm 11 ile proje kökünde çalıştırın.

```sh
npm ci --ignore-scripts --no-audit
npm run check:deps
npm test
```

`npm test` önce TypeScript derlemesini çalıştırır, ardından Node testlerini
derlenen modüle uygular. Yalnızca derleme için `npm run build` kullanın.
Çıktı `dist/` altındadır. İlk kurulumdan sonra testler ağ gerektirmez.
`npm run coverage` testlerle birlikte bağımlılık denetimini çalıştırır ve
TypeScript kaynaklarına eşlenmiş `lcov.info` dosyasını üretir. Sonar iş akışı
taramadan önce raporda temel kaynak dosyalarının bulunduğunu doğrular.

## Denetimler

CI temiz kurulum, bağımlılık kontrolü, derleme ve testleri çalıştırır.
SonarCloud için GitHub Actions değişkenlerine `SONAR_ORGANIZATION` ve
`SONAR_PROJECT_KEY`, gizli değerlere `SONAR_TOKEN` eklenmelidir.
Eksik ayar taramayı durdurur. Dış çatallardan gelen PR'larda tarama atlanır.
Kalite kontrolü için ayrı Sonar işinin sonucu gerekir.

[Mimari ve ölçüm sınırları](docs/architecture.md)

## Çalışma ekranını yerelde açma

Derlemeden sonra depo kökünde `python3 -m http.server 8080 --bind 127.0.0.1`
çalıştırın ve aynı cihazda [yerel ekranı](http://127.0.0.1:8080/) açın.
Bu sunucu ağdaki diğer cihazlara açık değildir. Telefonda mikrofon için
güvenli bir HTTPS adresi gerekir. Projede otomatik dağıtım yoktur.
