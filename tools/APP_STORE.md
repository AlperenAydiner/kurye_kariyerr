# Kurye Kariyeri’ni iPhone’da deneme ve App Store’a gönderme

Oyun HTML, JavaScript ve Three.js ile çalışıyor. Tüm oyun dosyaları `public` klasöründe. [Capacitor](https://capacitorjs.com/docs/ios) bu dosyaları iOS projesinin içine kopyalar. iPhone, oyunu uygulama içindeki WebKit motoruyla çalıştırır. Unity’ye geçmek veya Windows için `.exe` üretmek gerekmez.

## 1. İlk deneme için gerekenler

- **iPhone’da** iki faktörlü doğrulaması açık bir Apple Hesabı kullan. Safari’de oyunu açıp Paylaş → Ana Ekrana Ekle ile web sürümüne kısayol ekleyebilirsin.
- **Mac’te** App Store’dan güncel, kararlı Xcode’u kur. Xcode’u bir kez açıp ilk kurulumu tamamla ve iOS desteğini yükle. [Node.js](https://nodejs.org/) 24 LTS’yi kur. Mac’in yoksa bir Mac ödünç alabilir ya da kiralık bir Mac kullanabilirsin. İlk fiziksel cihaz denemesi için iPhone’u bağlayabileceğin bir Mac daha kolaydır.
- Kendi iPhone’unda Xcode üzerinden sınırlı süreli bir deneme için ücretsiz Apple Hesabı yeterlidir. İlk aşamada ücretli üyelik almadan oyunun performansını kontrol edebilirsin.

## 2. Mac’te iOS projesini oluştur

Aşağıdaki komutlar yeni bir çalışma kopyası oluşturur. Daha önce bu klasörü oluşturduysan ilk iki satır yerine Terminal’de o klasöre gir. İlk kez kurarken her satırı sırayla çalıştır.

```sh
git clone https://github.com/AlperenAydiner/kurye_kariyerr.git
cd kurye_kariyerr
npm init -y
npm install --save-exact @capacitor/core@9.2.0 @capacitor/ios@9.2.0 @capacitor/cli@9.2.0
npx cap init "Kurye Kariyeri" "com.alperenaydiner.kuryekariyeri" --web-dir public
npx cap add ios
npx cap sync ios
npx cap open ios
```

`com.alperenaydiner.kuryekariyeri` önerilen bir **Bundle ID**, yani Apple’daki benzersiz uygulama kimliğidir. Henüz rezerve edilmedi. Başka bir kimlik kullanacaksan ilk kurulumda değiştir. Xcode ve App Store Connect’te aynı kimliği kullan. İlk sürümü yükledikten sonra bu kimliği değiştiremezsin.

`npx cap open ios` Xcode’u açar. Bu kurulumda proje yolu `ios/App/App.xcodeproj`. İlk açılışta Swift paketlerinin yüklenmesini bekle. `server.url` alanına GitHub Pages bağlantısı girme. Oyun dosyalarının paketin içinde kalması çevrimdışı oynamayı sağlar.

## 3. iPhone’da çalıştır

1. Xcode → Settings → Accounts bölümüne Apple Hesabını ekle.
2. Solda **App** projesini, ardından **Targets → App → Signing & Capabilities** bölümünü seç. **Automatically manage signing** açık olsun. **Team** alanında ilk deneme için kendi kişisel ekibini seç.
3. iPhone’u Mac’e bağlayıp bilgisayara güven. İstenirse iPhone’da Ayarlar → Gizlilik ve Güvenlik → Geliştirici Modu’nu aç ve ekrandaki talimatları izle.
4. Xcode’un üst kısmındaki cihaz listesinden iPhone’u seç. **▶ Run** düğmesine bas.
5. Uçak modunda açılışı, gece farlarını, dokunmatik kontrolleri, bir tam teslimatı, arka plana gidip dönmeyi ve kayıtların uygulama yeniden açılınca korunmasını dene. Isınmayı ve bellek kullanımını kontrol et. iPad desteği açıksa iPad’de de test et.

Safari’deki kayıtlar ile iOS uygulamasının depolama alanı ayrıdır. Mevcut oyuncuların kariyerlerini taşıması isteniyorsa ayrıca bir kayıt aktarımı tasarlanmalı.

## 4. Mağaza sürümünü hazırla

- Test menüsünü, otomatik demo bağlantılarını ve deneme amaçlı tüm motorların açık olduğu ayarları yayın paketinden çıkar. Dokunmatik sürüş ve erişilebilirlik ayarlarını koru.
- Gerçek şirket isimleri, logo ve diğer marka kullanımlarının izinlerini kontrol et. Gerekirse kurmaca markalar seç. Harita ve görsel kaynaklarının lisanslarını incele. Kaynaklar ekranını uygulama içinden erişilebilir tut.
- Yaya kazalarındaki uzuv kaybı incelemede sorun yaratabilir. Mağaza sürümü için bu görseli kaldırmak, düşme ve yardım sahnelerini korumak daha güvenli bir tercihtir. Yaş derecelendirmesindeki şiddet sorularını gerçek içeriğe göre cevapla.
- Özgün uygulama simgesini Xcode’daki **Assets → AppIcon** alanına ekle. Gerçek oynanış ekran görüntüleri, Türkçe açıklama, destek adresi ve gizlilik politikası hazırla. Gizlilik politikasına uygulamanın içinden de bağlantı ver. Oyunun ve kullandığın SDK’ların veri kullanımını doğrula.
- [Apple inceleme kurallarını](https://developer.apple.com/app-store/review/guidelines/) özellikle 1.1.2, 2.2, 4.2, 5.1 ve 5.2 başlıklarıyla kontrol et. Capacitor kullanmak tek başına onay garantisi vermez.

## 5. TestFlight ve yayın

1. [Apple Developer Program](https://developer.apple.com/programs/enroll/) üyeliğini başlat. Yıllık ücret 99 ABD doları veya bölgesel karşılığıdır. Kesin tutar kayıt sırasında görünür. Bireysel üyelikte satıcı olarak yasal adın görünür. Apple Developer uygulamasıyla desteklenen bölgelerde iPhone’dan da kayıt yapılabilir.
2. Xcode’da **Team** alanından ücretli geliştirici ekibini seç. Bundle ID’nin bu ekibe kayıtlı olduğunu doğrula. [App Store Connect](https://appstoreconnect.apple.com/) → Apps → **+** → New App bölümünden iOS’u, uygulama adını, ana dili ve aynı Bundle ID’yi seç. SKU için hesabında benzersiz bir kod kullan. Örneğin `KURYE-IOS-001`.
3. [Apple’ın güncel yükleme koşullarını](https://developer.apple.com/app-store/submitting/) kontrol et. Xcode’da sürümü ve derleme numarasını belirle. Örneğin sürüm `1.0`, derleme `1`. Hedef olarak genel iOS cihazını seç. **Product → Archive** ile arşiv oluştur. Organizer’da **Distribute App → App Store Connect** üzerinden yükle. Xcode imzalamayı ve yüklemeyi yönetir.
4. İşleme bitince App Store Connect → **TestFlight** bölümünde derlemeyi seç. Önce kendi cihazında dene. Dış test kullanıcıları için Apple’ın beta incelemesi gerekebilir.
5. Uygulama sayfasında açıklamayı, ekran görüntülerini, yaş ve gizlilik beyanlarını, fiyatı, ülkeleri, destek ve gizlilik bağlantılarını tamamla. İnceleme ekibine oyuna nasıl başlanacağını yaz.
6. Test ettiğin derlemeyi sürüme bağla. Yayın zamanlamasını seç. **Add for Review → Submit to App Review** adımlarını tamamla. Yükleme ile yayın ayrı adımlardır. Elle yayın seçtiysen Apple onayından sonra sürümü ayrıca yayımla.

## Sonraki güncellemeler

Mac’teki çalışma kopyasında önce değişikliklerini kaydet. Güncel oyun dosyalarını aldıktan sonra `npx cap sync ios` ve `npx cap open ios` çalıştır. Yeni bir yükleme için derleme numarasını artır. GitHub Pages’e yaptığın web güncellemeleri kurulu iPhone uygulamasına otomatik geçmez. İlk kurulumdan sonra `npx cap init` ve `npx cap add ios` komutları tekrar gerekmez.
