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

`python tools/horizon.py /tmp/glo30.tif` komutu, aynı yükseklik karosundan `public/ridges.js` dosyasını üretir. Bahçelievler merkezinden üç uzaklık aralığında 512 yöne bakılarak en yüksek görüş açıları hesaplanır. Karonun kuzeyinde görüş ışınları veri sınırında kesilir. Ufuk katmanlarının uzaklığı ve dikey ölçeği görsel amaçlıdır.

Grafik düzeyi ana menüde Test ayarları → Şehir bölümündedir. Dört düzeyin çözünürlük, gölge haritası ve çizim mesafesi sınırları `public/lighting.js` içinde tanımlanır. Yüksek ve Ultra düzeyleri asfalt normal haritasını ve motor malzemelerinde çevre yansımasını kullanır. Cephe yansımaları temsili bir çevre dokusundan örneklenir. Oyunun çalışması için harici doku servisi gerekmez.
