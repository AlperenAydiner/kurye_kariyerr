# Mahalle verisi

Üretilmiş oyun verisi `public/ankara.js` dosyasında. Oyunun çalışması için ek sunucu, Python veya veri indirme gerekmiyor. Veri lisansları ve kapsamı `public/kaynaklar.html` sayfasında.

## Yeniden üretme

Python 3.12 ve Shapely 2.x kullanıldı. İlk parametre, OpenStreetMap'in 32.819,39.913,32.842,39.936 kutusuna ait XML dosyası. İkinci parametre oyun alanının ilk OSM sürümü. Yol ağı, sınırlar ve başlangıç restoranları bu sürümden geliyor. Bina izleri değişirse betik, uyumsuz eski kimliklerle ilerlememek için durur.

Üçüncü parametre girdi klasörü. Aşağıdaki dosyaları içerir.

- `teo_maks_yapi.json` ve `teo_maks_numarataj.json` Şeffaf Ankara açık harita katmanlarının WGS84 GeoJSON çıktılarıdır. Kutu 32.8206,39.9146,32.8402,39.9341. Yapı alanları `ad` ve `zeminustuk`, kapı alanları `tip` ve `kapino`. Binalar MultiPolygon, kapılar Point biçimindedir.
- `ovplaces.json` Overture Maps Places 2026-11-18.0 verisinin aynı OSM kutusunda süzülmüş satırlarını içerir. Her satır bir JSON dizisidir. Alan sırası `id, bbox.xmin, bbox.ymin, names.primary, confidence, basic_category, operating_status, addresses[0].freeform, sources[].dataset`. Son alan bir dizidir. Foursquare kayıtları dışarıda tutulur.

```sh
git show 157b2ca:public/ankara.js > /tmp/base-ankara.js
python tools/neighborhood.py /tmp/ankara.osm /tmp/base-ankara.js /tmp/inputs
node tools/check.mjs
```

Koordinatlar doğuya ve güneye doğru artan metrelerdir. `houses` içinde ilk `municipal` adet kayıt belediyenin bina izleridir. `numbers` dizisi x, y, dış kapı numarası, bina indeksi, cephe kenarı ve numarataj tipi taşır. Negatif indeksler eşleştirilemeyen noktaları belirtir. `fronts` içinde son değer OSM için 1, Overture için 0'dır. Yerleşim, adres ve kat bilgileri gerçek dünya verilerine dayanır. Doku ve vitrin seçimi görsel bir yaklaşımdır.

## Yükseklik ve çevre

`public/relief.js` için GDAL komut satırı araçları, NumPy ve Shapely 2.x gerekir. Yukarıdaki OSM kutusunu ve Copernicus DEM GLO-30 N39 E032 karosunu kullanın.

```sh
curl -fL https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N39_00_E032_00_DEM/Copernicus_DSM_COG_10_N39_00_E032_00_DEM.tif -o /tmp/glo30.tif
python tools/relief.py /tmp/glo30.tif /tmp/ankara.osm
node tools/check.mjs
```

`grid` desimetre cinsinden yumuşatılmış yüzey yüksekliğini taşır. Oyun bu değerleri 40 metrelik hücrelerde iki doğrultuda doğrusal olarak ara değerleyip 880 metreyi çıkarır. Yol kaplaması, araçlar, rota çizgisi ve kamera aynı yüzeyi kullanır. `perimeter` sınır dışındaki OSM yapılarını, `infill` yalnızca oyun için eklenen apartmanları içerir. Üretim sırasında sabit bir rastgelelik tohumu kullanılır. Böylece aynı konumda kaydedilen bir kariyer tekrar açıldığında engeller yer değiştirmez.

`node tools/check.mjs` başlangıç noktalarını, ağaç ve tezgâh engellerini, hava durumuna göre sipariş sürelerini, bina girişlerini ve bir tam teslimat adresi döngüsünü denetler.

## Ufuk ve grafik ayarları

Ufukta üç sıra temsili apartman bulunur. Uzak cepheler için tek bir pencere dokusu oluşturulur. Eski dağ profili artık yüklenmiyor. Yolların yerel eğimi ayrı olarak `relief.js` verisinden alınır.

`?cadde=7` bağlantısı altı duraklı turu açar. Durakların konumu, Aşkabat Caddesi orta çizgisi ve yanal uzaklığa göre `public/boulevard.js` içinde hesaplanır. Turun kariyer kaydına etkisi yoktur. Varsayılan rastgele hava seçiminde ilk dört durak bulutlu, son iki durak güneşlidir. Sabit bir hava seçimi bütün duraklara uygulanır.

Test ayarları → Sürüş ve Mola → Sürüş kontrolleri ekranları aynı ayarları kullanır. Tek çubuk, oklarla pedallar ve çubukla pedallar arasında geçiş yapılabilir. Kamera kaydırma yönü, hızı ve sürüşte otomatik ortalama ayrı ayrı ayarlanır.

Grafik düzeyi ana menüde Test ayarları → Şehir bölümündedir. Dört düzeyin çözünürlük, gölge haritası ve çizim mesafesi sınırları `public/lighting.js` içinde tanımlanır. Yüksek ve Ultra düzeyleri asfalt normal haritasını ve motor malzemelerinde çevre yansımasını kullanır. Cephe yansımaları temsili bir çevre dokusundan örneklenir. Oyunun çalışması için harici doku servisi gerekmez.

## Kaldırımlar, apartman araları ve trafik

`python tools/blocks.py` için Shapely 2.1 veya üstü gerekir. Araç yollarının birleşik alanı, kaldırım yüzeyinden çıkarılır. Kavşaklarda yolların çevrelediği dairesel alanlar göbek olarak kullanılır. `public/blocks.js` ortak köşe koordinatlarını santimetre cinsinden, bahçe çitlerini metre cinsinden tutar. Teslimat kapılarıyla yol arasındaki bağlantılar, kayıtlı yaya yolları ve araç yolları çit üretiminden çıkarılır. Çitler ve kaldırımlar yaklaşık oyun geometrisidir.

`node tools/traffic.mjs` ile şerit, engel, şerit değiştirme, yaya önceliği, ışık ve DUR kurallarını kontrol edin. `node tools/check.mjs` statik engellerle birlikte tüm teslimat rotalarını tarar. Yol ya da bina verisi değiştiğinde önce `blocks.py` çalıştırılmalıdır.

Trafik ışıklarının konumları ve yaya geçitleri harita verisinden gelir. Işık süreleri, yol öncelikleri ve hız sınırları oyun için tanımlanmıştır. Otomatik sürüşte şerit ve ışık kontrolü açıktır. Manuel sürüşte Test ayarları → Sürüş → Şerit takibi, gaz verirken yönü dengeler. Yön komutu bu yardımı geçersiz kılar.

## Kaza senaryosu

`node tools/incidents.mjs` yaya temasını, farklı yaralanmaları, birden fazla duruşmanın sırasını, beraati ve kayıt sonrası tahliyeyi sınar. Manuel sürüşte yaklaşık 4 km/sa üzerindeki yaya temasları olay başlatır. Otomatik sürüş yayaya yol verir. Hüküm ve yaralanma olasılıkları oyun kurgusudur.

`?senaryo=kaza` bağlantısı kariyere yazmadan ağır bir vakayı canlandırır. Denemede hastane aşamasından mahkemeye geçilebilir. Kariyerde bir oyun günü 12 dakikalık aktif oyun süresidir. Beş dakikalık ceza ise cihaz saatine göre işler. Kayıt, teslimatla birlikte dosyaları ve tahliye zamanını saklar.

## Oyun saati ve günlük kazanç

Oyun günü 06.00’da başlar ve 12 dakikalık aktif oyun süresi boyunca ilerler. Mola, menüler, olay sahneleri ve arka planda geçen süre sayılmaz. Eski kayıtlardaki gün ve duruşma tarihleri yeni süreye dönüştürülür. Altı dakikalık sürümdeki günlük paket ve kazanç sayaçları korunur. Günlük kazanç kaydı olmayan daha eski sürümlerde bu sayaçlar sıfırdan başlar. Cüzdan ve toplam teslimat sayısı korunur.

Tüm şirketlerde paket ücreti bahşişle 900 ₺ eder. Üçüncü pakette 300 ₺ günlük prim ödenir. Ekipmansız üç paket 3.000 ₺, dört paket 3.900 ₺ kazandırır. Ekipman ve ek paketler daha fazla kazanç sağlayabilir. Bir teslimat için tamamlandığı gün esas alınır.

`?gece=1` bağlantısı kariyere dokunmadan 22.00'de serbest sürüş başlatır. Test ayarlarında Şehir sekmesinden serbest sürüş ve tur için başlangıç saati seçilebilir. Kısa far otomatik yanar. Sürüş kontrollerinden uzun far seçilebilir.

`node tools/shift.mjs` saat geçişlerini, eski kayıtları, paket primini, kasayı ve yakın siparişlerin rota uzunluğunu denetler.
