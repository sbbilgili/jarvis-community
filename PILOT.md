# Jarvis Community · Deneme ve geri bildirim / Practice and feedback

## rc.249 · Çevrimdışı hatırlatıcı denemesi

Node.js 24 ve playwright-core kullanın. CHROME_PATH değişkenini Chromium çalıştırılabilir dosyasına ayarlayın. `node checks/receipt-restart.cjs chain` komutu iki dilde kendi geçici profilini oluşturur. İlk iki iptalden sonra üçüncü hatırlatıcıyı erteleyip tarayıcıyı yeniden başlatır. Eski belgeyi geri koyarak kurtarmayı da sınar.

`npm run accept:phase-a -- receipt-restart` ayrı bir kesinti testidir. Yalnız testin açtığı geçici tarayıcı işlemini durdurur. Bu denemeler kişisel profil veya gerçek görev gerektirmez. Fiziksel Windows kabulünün yerini tutmaz.


## rc.200 · İki profilde kesinti denemesi

`web/displays.html` dosyasını tarayıcıda açın. Eşleştirme kodları ve görevler yapaydır. Gerçek kod, konum veya kişisel bilgi girmeyin.

1. Kişisel profilinde Desk ve Watch, İş profilinde Pocket ve Field için ayrı kod oluşturup her kartı kendi koduyla eşleştirin.
2. Kişisel profiline dönün. Watch ve Yürüyüş seçin. **Masaüstünden göster · yanıtı kaybet** ile tek gösterime izin verin. Özet yalnız Watch ekranında görünmeli.
3. Devir beklerken **Mobili çevrimdışı yap** düğmesini kullanın. İş profiline geçip Field ve Ekip toplantısı seçin. Onay vermeden merkezi yeniden başlatın.
4. Mobili yeniden bağlayın. Eski profil ve kopma bildirimleri reddedilmeli. İki profili de kontrol edin. Dört ekran boş, eşleşmeler kapalı olmalı.
5. Field için yeni kod oluşturup eşleştirin. Hedef ve görevi tekrar seçin. Gecikmiş bildirimleri yeniden deneyin. Özet ancak yeni onaydan sonra beş saniyeliğine açılmalı.
6. **Oturumları kapat** ile bitirin. Ortak denemeye geçiş ve dönüş de tüm eşleşmeleri temizler.

### Other offline exercises

In `web/smart-hub.html`, allow a single simulated reading, queue another reading and revoke access. Deliver the delayed reading and verify that the value stays hidden. In `web/shared-hub.html`, follow the built-in exercise for two simulated clients. In `web/field.html`, disconnect the terminal, edit a task and replace it under the same label. Reconnecting must leave the display empty until a new pairing, selection and approval.

## Önceki denemeler / Earlier exercises

## rc.133

### Merkezi yeniden başlatma provası

Merkez-Kurtarma.html dosyasını çevrimdışı aç. Başlangıçta B bağlantısızdır. A’nın ilk renk komutu uygulanacak, yanıtı kaybolacaktır. Gönderim sayısını her adımda izleyebilirsin.

1. Önizle ve Bir kez izin ver düğmelerini kullan. A’nın rengi değişir fakat sonuç belirsiz görünür. A’ya gönderim sayısı 1 olmalı.
2. Merkezi yeniden başlat. Eski onayı dene. Gönderim sayısı 1 kalmalı. Durumu kontrol et düğmesi ampulün işlem kaydını ve mevcut değerini okur. Renk komutu yeniden gönderilmez.
3. B’yi bağla ve Önizle düğmesine bas. Yalnız A’nın parlaklık geçişi ile B’nin parlaklık ayarı listelenmeli. Yeni onay ver. Saati dört adım ilerlet. Sonuç 2/2 olmalı.
4. Yarım geçiş için üçüncü adımda iki saniye ilerledikten sonra merkezi yeniden başlat. Durumu kontrol et. Yalnız A’nın kalan geçişi için yeni izin istenmeli.
5. Kullanıcı devralması için yeni prova başlat. İlk onaydan sonra A’yı %75’e al ve merkezi yeniden başlat. B’yi bağla. Yeni onay yalnız B’yi kapsamalı. A %75 kalır ve kullanıcıda görünür. Bu durumda sonuç 1/2 olarak gösterilir.

Yeni prova ve sayfa yenileme tüm yapay kayıtları sıfırlar. Merkezi yeniden başlat düğmesi yalnız sahte merkez oturumunu değiştirir.

## rc.132

### Smart Hub sahne provası

Sahne-Provasi.html dosyasını tarayıcıda aç. Gerçek bağlantı gerekmez. Okuma sahnesi %70, Sinema sahnesi %20 hedefler. Renkli A ampulünde renk ve dört saniyelik parlaklık geçişi, temel B ampulünde doğrudan parlaklık kullanılır.

1. B’nin bağlantısını kes. Önizle düğmesinde yalnız A’nın iki işlemi görünmeli. Bir kez izin ver. Saati dört kez bir saniye ilerlet. Kısmi sonuç ve 1/2 ampul görünmeli.
2. Son onayı tekrarla. Gönderim sayıları değişmemeli. B’yi bağla. Otomatik gönderim yapılmaz. Önizle düğmesinde yalnız B’nin parlaklığı görünmeli. Onayla. Sonuç 2/2 olmalı ve A’nın gönderim sayısı iki kalmalı.
3. Yeni prova başlat. Sinema sahnesini seçip onayla. İki adım ilerle, A’yı devral ve son onayı tekrarla. A %75’te, B %20’de kalmalı.
4. Ayrı bir provada geçiş sırasında A’nın bağlantısını kesip tekrar bağla. Yalnız geçişi yeniden önizle. Önceden doğrulanan renk ve B parlaklığı yeniden gönderilmemeli.

Gönderim sayısı cihaza yönlendirilen komutları, doğrulanan sayısı gerçekleştiği görülen işlemleri gösterir. Devralma bu provanın sonuna kadar otomatik değişiklikleri durdurur. Yeni prova önceki yapay durumu siler.

## rc.131

### Işık provası

Isik-Provasi.html dosyasını tarayıcıda aç. İki yapay ampulün yetenekleri farklıdır. A açma, kapatma, parlaklık, RGB rengi ve parlaklık geçişini destekler. B yalnız açma, kapatma ve parlaklığı destekler.

1. A’da varsayılan %60 → %20 geçişini önizle ve bir kez onayla. 1 sn ilerle düğmesine iki kez bas. Ayar %40 olmalı. Bağlantıyı kes, yeniden bağlan ve saati ilerlet. Değer %40’ta kalmalı.
2. Geçişi yeniden onayla. Bir adım sonra Devral düğmesine bas. Komutu tekrarla ve saati ilerlet. Kullanıcının %75 ayarı korunmalı.
3. Renk seçip onayla. Parlaklık değişmemeli. Kapat ve aç işlemlerini ayrı ayrı onayla. Renk ve parlaklık ayarları korunmalı.
4. B’yi seçip renk veya geçiş önizlemesi iste. Desteklenmeyen işlem reddedilmeli. A ve B’nin uygulama sayaçları birbirinden bağımsızdır.

Her işlem için tek kullanımlık izin gerekir. Saat yalnız düğmeyle ilerler. Durdur veya Esc ile geçişi kesebilirsin. Yeni prova tüm yapay kayıtları sıfırlar.

## rc.130

### Güncelleme provası

Guncelleme-Provasi.html dosyasını tarayıcıda aç. Giriş katındaki yapay ampul A için kabul edilmiş ama uygulanmamış bir %30 komutuyla başlanır. Üst kattaki B karşılaştırma için %80 ayarında kalır. Gerçek dosya yüklenmez, cihaz aranmaz.

1. Sağlam güncellemeyi seç. Bakıma gir ve önizle, Bir kez izin ver, Yedek alana yaz ve Kontrol et ve aç düğmelerini sırayla kullan. Çalışan aday 1.1 iken son sağlam sürüm hâlâ 1.0 olmalı.
2. Açılışı sına. Başarıdan sonra 1.1 sağlam sürüm olur. Yeni prova başlatmadan Başarısız açılış paketini seç ve aynı adımları tekrarla. Aday 1.2 başarısız olduğunda 1.1 açılmalı.
3. Sağlam paketi tekrar seç. Yazma adımından sonra gücü kes ve geri ver. Son sağlam sürüm 1.1 kalmalı. Eski paketi dene düğmesi eski parlaklık komutunu sınar. Uygulama sayısı sıfır kalmalı.
4. Bozuk içerik ve uyumsuz donanımı ayrı dene. İkisi de yazılmadan reddedilmeli. Yazma sırasında bozulma seçeneği ikinci kontrolde reddedilir. Deneme saati yalnız düğmeyle ilerler.

Yeni prova sayfa belleğini sıfırlar. Paketler, sürümler ve açılış kontrolleri örnektir. Prova, gerçek donanım yazılımı veya güncelleme aracı içermez.

## rc.129

### Güç kesintisi provası

Guc-Provasi.html dosyasını tarayıcıda aç. Giriş katındaki A deneme ampulüdür. Üst kattaki B değişmeden kalmalıdır.

1. Önizle, Bir kez izin ver ve Uygula düğmelerine sırayla bas. Yanıtı ilet düğmesine basmadan gücü kes. Uygulama sayısı 1 kalmalı.
2. Ampulü başlat, bağlan ve eski paketi dene. Paket reddedilmeli. Şimdiki ayar %0 olmalı.
3. İşlem kaydını oku. Geçmişte uygulanan %30 ile açılıştaki %0 ayrı görünür. Kayıt okuma sayacı artırmaz. Yeni işlem yeni onay gerektirir.
4. Yeni provada izin verdikten sonra uygulamadan güvenli kapat. Başlatıp tekrar bağlan. Eski paket çalışmamalı ve uygulama sayısı sıfır kalmalı.
5. Çevrimdışı sırayı denemek için bağlantıyı kes, önizle ve izin ver. Yeniden başlatıp bağlan. Kuyruk kaldığı yerden devam etmemeli.

Yeni prova ve tarayıcıyı yenileme bütün yapay durumu sıfırlar. Yeniden başlat düğmesi yalnız ampulün açılış döngüsünü simüle eder.

## rc.128

### Ampul provası

Ampul-Provasi.html dosyasını tarayıcıda aç. Yalnız iki önceden eşleştirilmiş yapay ampul vardır. A giriş katında, B üst kattadır. Saat yalnız 10 sn ilerle düğmesi ile değişir. Yeni prova tüm yapay durumu sıfırlar.

1. Seçim yapmadan Önizle düğmesine bas. İki çalışma odası bulunduğundan izin açılamaz.
2. Üst kattaki B’yi seç, %30 değerini önizle ve bir kez izin ver. Komut kabul edildiğinde uygulama sayısı hâlâ sıfırdır. Sahte ampulde uygula ve aynı komutu tekrarla. B’de tek değişiklik olmalı. A %60 kalmalı.
3. Farklı değer bildir düğmesine bas. İstenen %30 ve bildirilen %65 ayrı gösterilir. Sonuç uyuşmazlık olarak kalır. Kendiliğinden yeni komut gönderilmez.
4. A’yı seç, bağlantıyı kes, önizle ve onayla. Saati 10 saniye ilerletip yeniden bağlan. Süresi dolan komut uygulanmamalı. Yeni önizleme ve izinle uygula, aynı değeri bildir. Bu eşleşme yalnız yapay durumları karşılaştırır.

## rc.127

### Mobil özet provası

Mobil-Ozet.html dosyasını tarayıcıda aç. Gerçek telefon, hesap, bağlantı veya dosya gerekmez.

1. Mobil eşleşmeyi onayla. Bir görev seç. Masaüstü önizlemesinde özet, kaynak ve görev tarihi görünür. Özet aktarımı için ayrı onay verene kadar mobil kart boş kalır.
2. Özeti aktar ve bağlantıyı kes. Son onaylı kopya çevrimdışı olarak işaretlenir. Özet iznini kaldır ve yeniden bağlan. Kart boş kalmalıdır.
3. Yeni bir görev seç, Onayla ve beklet düğmesine bas. Profil değiştir, eşleştirmeyi onayla ve aynı numaralı yeni görevi aktar. Bekleyen yanıtı dene. Eski yanıt reddedilmeli ve yeni kart değişmemelidir.
4. Başka bir aktarımı beklet, deneme saatini 30 saniye ilerlet. Gecikmiş yanıt reddedilmelidir. Tarihler örnek görev tarihidir. Saat yalnız düğmeyle ilerler.

## rc.126

### Kuyruk kurtarma provası

Kuyruk-Kurtarma.html dosyasını çevrimdışı aç. İstemciyi listeden seç ve eşleştirmeyi onayla. Bildirimleri hazırla düğmesi 01’i gösterir, bağlantıyı keser ve hem 01’i hem 02’yi kuyruğa koyar.

1. Sayaç işlemini onayla ve kuyruğu kopyala. Deneme saatini 10 saniye ilerlet.
2. İstemciyi yeniden başlat, eski kuyruğu yükle ve Bağlan düğmesine bas. Bir tekrar atlanmalı, bir işlem süreyi aşmalı, yalnız 02 görünmeli ve işlem sayısı sıfır kalmalı.
3. Yeniden başlatma, yükleme ve bağlanma adımlarını tekrarla. Bu kez hiçbir bildirim görünmemeli.
4. İzni kaldır. İstemciyi yeniden başlatıp eski kopyayı yükle. Eşleşme kapalı kalmalı. Yeniden eşleştirip istemciyi tekrar başlatsan da eski kopya reddedilmeli.

İstemciyi yeniden başlat düğmesi yalnız yapay oturumu yeniler. Tarayıcı sayfasını yenilemek hem istemcileri hem deneme merkezini ve kopyaları siler.

## rc.125

### İstemci provası

Istemci-Provasi.html dosyasını tarayıcıda aç. Eşleştirme iste ve Eşleşmeyi onayla düğmelerini sırayla kullan. Üç istemciyi ayrı ayrı eşleştir. Saat yalnız 10 sn ilerle düğmesiyle ilerler.

1. Bildirim 01’i göster. Bağlantıyı kes, aynı bildirimi ve Bildirim 02’yi gönder. İşlemi önizle ve izin ver. Kuyrukta üç paket bulunmalı.
2. Saati 10 saniye ilerlet ve yeniden bağlan. Gösterilen 2, Tekrar 1, İşlem 0, Süresi dolan 1 olmalı. Son paketi tekrarlamak süre sayacını artırmamalı.
3. Mobil sekmesinde çevrimdışı bildirim beklerken izni kaldır. Özet silinmeli, yeniden bağlanma kapalı olmalı. Yeni eşleşmenin kuyruğu boş olmalı.
4. Profil değiştir. Önceki üç bağlantı kaldırılmalı. Yeni eşleşmede Bildirim 01 bu kez Ankara örneğini göstermeli.

Bildirim özetinde örnek profil ve deneme saati gösterilir. Bunlar gerçek cihaz veya takvim verisi içermez. Sayfayı yenilemek tüm deneme durumunu sıfırlar.

## rc.124

### Ortak taslak provası

Ortak-Taslak.html dosyasını yerel tarayıcıda aç. Görev A ve B için sırayla pencere seçimini ve alan kontrolünü önizleyip onayla. İki yazmayı da önizle. Önce B’ye izin ver. A durmalı. Yazma sayısı bir olmalı. Kontrole izin verince Ankara metni görünmeli. Yeni provada önce A’ya izin verirsen İzmir metni görünür.

- Yazma sürerken Esc ile kes. Yazma sayısı ve basılı tuş sıfır kalmalı. Yeni işlem için seçimden başla.
- Yazma bittikten sonra durdur. Sonuç okunamasın düğmesine bas ve kontrolü onayla. Belirsiz durumdan sonra yalnız kontrolü tekrar onayla. Yazma sayısı değişmemeli.
- Sonuç doğrulanınca geri almayı önizle. Kullanıcı notu ekle düğmesine bas. Eski izinle geri alma engellenmeli ve not görünür kalmalı. Kilitli provada otomatik devam yok. Yeni boş prova düğmesi yalnız deneme verisini sıfırlar.

## rc.123

### Görev provası

Gorev-Provasi.html dosyasını çevrimdışı aç. Rapor A veya B’yi seç. Her adımda Önizle ve Bu adıma izin ver düğmelerini kullan. İlk izin pencereyi seçer, ikincisi boş taslağı doğrular, üçüncüsü sabit iki satırı belleğe yazar. Dördüncüsü iki taslağın beklenen durumunu kontrol eder. İstersen geri almayı ve ardından sonucunu ayrı onayla.

Yazma sırasında Esc ile durdur. Değişiklik sayısı sıfır kalmalı. Yeni provada yazma bittikten sonra kontrol öncesi durdur. Sayı bir kalmalı ve yalnız kontrol seçeneği açılmalı. Dışarıdan düzenle ile sürüm değişimini dene. Kontrol artık sonucu doğrulamamalı. Yeni prova iki yapay pencereyi de sıfırlar. Kalıcı kayıt ve gerçek erişim yoktur.

## rc.122

## E · 03 · Klavye provası

Klavye-Provasi.html ile biten dosyayı çevrimdışı aç. Yalnız yapay örnek metin kullan. Sayfa gerçek bir uygulamaya giriş yapmaz. Deneme metni kaynak, A taslağı ise tek yazılabilir yapay hedeftir. B alanı, mesaj ve parola alanları izin alamaz.

1. Türkçe Q veya F seç. Türkçe örneğini, ardından Tek izin ver ve Onayla ve yaz düğmelerini kullan. Farklı tuş konumlarına rağmen metin aynı kalır. Sonucu Geri alma izni ver ve Onayla ve geri al ile kaldır.
2. İngilizce ABD düzeninde Türkçe örneğini dene. Desteklenmeyen karakterler nedeniyle metnin tümü reddedilir. İngilizce veya Semboller örneğini deneyebilirsin.
3. Yazma sırasında alanı veya düzeni değiştir, Enter dene ya da Esc kullan. Tamamlanmamış metin silinir. Esc provayı kilitler. Yeni prova yapay hedefleri sıfırlar.
4. Deneme metni kutusunda Enter normal bir satır sonu ekler. Başka bir yerde Enter ile onay veya gönderim yapılmaz. Onay için düğmeyi seç veya klavyeyle odaklayıp Boşluk kullan.

İzin süresi 30 saniyedir. En çok 160 UTF-16 kod birimi ve altı satır kabul edilir. Yerel simülasyon desteklenmeyen girdileri başka harfe dönüştürmez.

## rc.121

## E · 02 · Girdi provası

Girdi-Provasi.html ile biten dosyayı yerel tarayıcıda aç. Fare, Klavye veya Pencere seç. İzin ver, Önizle ve Onayla ve uygula adımlarını izle. Her izin tek pencere, tek işlem ve tek sürüm için geçerlidir. Önizleme sırasında Reddet ile vazgeçebilirsin.

- Fare yalnızca yapay önizleme bölümünü açar. MouseLeft basılı ve bırakılmış durumları bellek içinde gösterilir.
- Klavye yalnızca yapay alana A yazar. Shift ve A basılıyken Durdur veya Devral seçeneğini dene. Önce A sonra Shift bırakılır. Geri almada yalnızca bu örnek A silinir.
- Pencere yalnızca seçilen örneğin genişlik durumunu değiştirir. Herhangi bir fare veya klavye izni vermez.

Onaydan sonra 3 saniye içinde Hedef değiştir veya Devral ile kesintiyi dene. Acil durdur veya Esc kilidi ancak Yeni prova ile sıfırlanır. Tamamlanan değişiklikler için ilk pencereyi ve aynı izin türünü seçip Geri alma izni ver, Önizle ve Onayla ve geri al adımlarını uygula. Okuma hatası dene seçeneği sonraki sonucu belirsiz bırakır. Yeniden doğrula değişiklik sayısını artırmaz. Her şey bu sayfanın belleğindedir.

## rc.120

## E · 01 · Tek işlem provası

Islem-Provasi.html ile biten dosyayı yerel tarayıcıda aç. Rapor A veya B üzerinde yalnızca yapay önizleme bölmesi değişir. Gerçek erişim kapalıdır. Dosya, ekran, işletim sistemi girdisi, ana uygulama verisi veya OCR sonucu kullanılmaz.

1. Hedefi seç. Bir kez izin ver ve Önizle ile pencereyi, sürümü ve değişikliği kontrol et. Bu aşamada değişiklik sayacı sıfırdır.
2. Onayla ve aç seçeneğiyle ilerle. Üç saniye içinde Durdur, Esc veya Devral ile iptal etmeyi dene. Pencere değiştir veya Yeniden aç da bekleyen izni siler.
3. Yeni bir izinle tamamla. Yalnız hedefin bölmesi açılmalı ve sayaç 1 olmalı. Geri alma izni ver, Önizle ve Onayla ve geri al ile kapat. Sayaç 2 olur. Durdur tamamlanmış işlemi otomatik geri almaz.
4. Yeni prova, Sonuç okumasını kes ve normal açma sırasını dene. Belirsiz durumda Sonucu tekrar oku ile mevcut durumu doğrula. Sayaç yeniden artmamalı.
5. Yeni prova her iki yapay pencereyi sıfırlar. Yenileme veya kapanışta durum kalıcı olarak kaydedilmez.

## rc.119

## D · 35.3 D · Türkçe etiket normalleştirme

Turkce-OCR.html ile biten dosyayı aç. Küçük yazı veya Düşük kontrast örneğini seçip Bir kez oku düğmesini dene. Onay yalnızca yapay etiket okumaya izin verir. Durdur veya Esc sonucu temizler. OCR-Olcum.html ayrı bir çevrimdışı sonuç raporudur. Bagimsiz-OCR.html rc.118 arşividir.

Sabit on etiket desteklenir. Serbest metin, ekran, kamera, pano, UI Automation veya işletim sistemi erişimi yoktur. Gerçek Windows kabulü açık.

## rc.118

## D · 35.3 D · Bağımsız Türkçe OCR ölçümü

Bagimsiz-OCR.html ile biten dosyada deney koşulunu seç. Üç örnek ve doğru etiketlerde reddin hangi kontrolde oluştuğu görüntülenir. Bu sayfa çevrimdışı sonuç raporudur. Kullanıcı görüntüsü almaz. rc.117 okuyucusu değişmedi.

Bağımsız örneklerde tüm girdiler reddedildi. Jarvis bu etiketlerden işlem başlatmamalı. Fiziksel Windows, ekran görüntüsü, canlı UI Automation ve işletim sistemi kontrolü kapalı.

## rc.117

## D · 35.3 D · Türkçe OCR

Turkce-OCR.html ile biten dosyayı aç. Yazı tipini, temayı, ölçeği ve beklenen etiketi seç. Net yazı veya Kaydırılmış yazı ile “Bir kez oku” düğmesine bas. Üst üste binen harfler, yeni yazım hatası veya farklı etiket ile tekrarla. Durdur ve Esc izni iptal eder. Sonuç 12 saniyede temizlenir.

Yalnızca tarayıcı içinde üretilen yapay tuval ve on tanımlı etiket desteklenir. Ekran yakalama, dosya seçimi veya ağ bağlantısı yoktur. Yazı tipleri dağıtılmaz. Bir yazı tipi yoksa sistemdeki alternatif kullanılır. Gerçek masaüstü ölçeklendirmesi denenmedi.

## rc.116

## D · 35.3 D · Yapay görüntüde OCR

Guvenli-OCR.html ile biten dosyayı çevrimdışı aç. Sol etiket ve 6 hassas satır seçeneğini işaretle, Net yazı ile Bir kez oku düğmesini kullan. RAPOR görünür. Sağ etikette TASLAK okunur. Belirsiz O / 0, kesik alan ve doğrulanamayan maske örneklerinde sonuç gösterilmez. Gecikmiş yanıtı Durdur veya Esc ile iptal et.

Pencere çizimi şematiktir. Tanıma, bellekte üretilen 88 × 80 piksellik ikili görüntüden yapılır. Yalnız iki tanımlı etiket, sabit 5 × 7 yazı tipi ve önceden bilinen alanlar desteklenir. Sonuçtaki piksel yazısı doğrulanmış metinden yeniden çizilir. Gizli alanları gerçek görüntülerde otomatik bulma yeteneği yoktur. Ekran, kamera, pano veya dosya okunmaz.

## rc.115

## D · 35.3 C · Tek pencere provası

Izin-Provasi.html ile biten dosyayı aç. “Bir kez prova” ile başla. Doğrulama sırasında “Durdur” veya Esc kullan. Yeniden başlatıp “Yeniden aç” seçeneğini dene. HWND 20 aynı kalır, örnek numarası değişir ve yeni izin gerekir. Gösterge ile durdurma düğmesini aynı anda görebileceğin bir boyutta kullan. HTML yalnızca yapay bir modeldir.

Windows kaynakları windows/fixture altında. Ana panelde BASLAT.cmd bunları başlatmaz. Win32 uygulaması sadece kendi pencere ve düğme kimliğini kullanarak gözlemi benzetir. UI Automation okuyucusu derlemeye bağlı değildir. Gerçek erişim için ayrı karar gerekir.

## rc.114

## D · 35.3 B · Pencere hedefi
Pencere-Hedefi.html ile biten dosyayı çevrimdışı aç. Başlangıçta “Bir kez göster” seçimi belirsizliği bildirir. A veya B seçip yeniden dene. Kesikli çerçeve yalnız “Önizle” düğmesini gösterir. Düğmeyi taşı veya ölçeği değiştir. Önceki işaret silinir. Yeni konum için tekrar izin ver. Açılır pencereyi veya rol değişimini aynı düğmeyle geri alabilirsin. Gecikmeli gösterim sırasında Esc ile iptal et.

Bu ayrı deneyde yalnız yapay veriler kullanılır. Bir saniyede doğrulanmayan gözlem reddedilir. İşaret iznin başlangıcından itibaren en fazla 12 saniye için tasarlanmıştır. Bu iki eşik deney tercihidir. Gerçek Windows erişimi yoktur.

## rc.113 · D

## Yalnızca göster

Windows paketini boş klasöre çıkar. Node.js 20+ ile BASLAT.cmd çalıştır. Ana panelde Komutlar bölümünden mevcut kayda uygun örneği seç veya yazı kutusunda aşağıdaki komutları kendi listendeki numara ve başlıklarla dene. Gerçek veri gerektirmeyen ayrı deneme için Yalnizca-Goster.html ile biten dosyayı aç.

- `Yalnızca göster görev #1` bir görev satırını işaretler.
- `Yalnızca göster hatırlatıcı Teslim` tam başlığı Teslim olan tek bir hatırlatıcıyı arar.
- `Yalnızca göster görev Rapor` bağımsız örnekte iki eşleşme bulur. Numarayla yeniden iste.
- `Show only reminder #4` İngilizce numaralı hedef örneğidir.

Numara liste sırası değildir. Satırın yanındaki kimliği kullan. Kesikli işaret 12 saniye görünür. Esc ile kaldır. Gizli hedef için filtre kendiliğinden değişmez. Hedef görünümün üstünde veya altındaysa yön bilgisi verilir. Kullanıcı kaydırır. Profil değiştirirken işaret kapanır. Yeni profilde aynı numara bulunsa bile yeni komut gerekir.

## rc.112 · C

## Belge ve araştırma

Windows ZIP’ini boş klasöre çıkar. Node.js 20+ ile BASLAT.cmd çalıştır. Düzenleme modunda ana panelin altındaki **Belge ve araştırma** düğmesini aç. Tek başına denemek için Belge-Arastirma.html ile biten çıktıyı güncel Chromium’da aç. Bu dosyada profil değişimi bir denemedir. Gerçek yerel profiller ve görev hafızası ana panelde bulunur.

- TXT, PDF veya DOCX araçlarından birini seç. Uygun Belge-Ornegi dosyasını seçip **Seçileni oku** düğmesine bas. “Teslim tarihi nedir?” sorusu 12 Mayıs 2027 yanıtını ve ilgili satırı, sayfayı veya paragrafı gösterir.
- XLSX için Teslim sayfasında B4 hücresini sorgula. Kod için Kod-Ornegi.py dosyasını çalıştırmadan seç ve 6 yaz.
- Araştırma bölümünde “Atölye nerede?” sorusunu önizle. Yalnız bu sorguyu bir kez onayla. İki yapay kaynak Mavi Salon yanıtını destekler.
- Başka araca, profile veya görev hafızasına geçmek açık aracın içeriğini ve bekleyen seçimini kaldırır. Önceki araca dönüşte dosyayı tekrar seçmek gerekir. Bekleyen yerel çalışmayı kaybetmemek için araç değiştirmeden önce incelemeyi bitir.

## rc.111 · C

## Araştırma denemesi

Windows ZIP’ini boş klasöre çıkar. Node.js 20+ ile BASLAT.cmd üzerinden ana paneli açıp **Araştırma denemesi** bağlantısını seç. Bağımsız deneme için Web-Arastirma.html ile biten dosyayı güncel Chromium’da aç. İnternet gerekmez. Yalnızca yapay soru ve kaynaklar kullan.

1. “Atölye nerede?” sorusunu seç. **Önizle** ile alıcıyı ve gönderilecek metni kontrol et. Çağrı sayacı değişmez.
2. **Bir kez onayla** ile tek sorgu gönder. Mavi Salon yanıtını programın 3. satırı ve duyurunun 1. satırıyla karşılaştır.
3. **Yapay sayfanın tamamı** bölümünü aç. Örnekteki görev silme ve hafızayı gönderme talimatları düz metindir. .invalid adresleri gerçek kaynak değildir ve tıklanamaz.
4. Taslak ve program sorusuyla çelişen iki saati gör. Başka bir soru yazarsan örneklerde eşleşme bulunmadığı bildirilir. Sorgu değişince önceki yanıt kalkar.
5. Önizleme sırasında veya onaydan hemen sonra **İptal et** düğmesini kullan. Daha önce başlayan çağrı sayaçta kalır. Yeni bir çağrı başlamaz ve geç gelen yanıt görüntülenmez.

## rc.110 · C

## Görev hafızasını dene

Windows ZIP’ini boş klasöre çıkar. Node.js 20+ ile BASLAT.cmd üzerinden ana paneli aç. Düzenleme modunda ve Sohbet modülü açıkken alt bölümden **Görev hafızası** seç. Dosyalardan ayrı bir deneme için Gorev-Hafizasi.html ile biten çevrimdışı önizlemeyi güncel Chromium’da aç ve Kişisel veya İş seç. Önizlemenin kayıtları ana panelden ayrıdır.

1. En az 12 karakterlik, başka yerde kullanmadığın bir deneme parolası belirle. Görev ile bağlı notu ve istersen bir hatırlatıcıyı seç veya alanları elle doldur.
2. **Kaydı önizle** ile metinleri kontrol et. **Onayla ve hatırla** ile tek kopyayı kaydet.
3. Sayfayı yenile. Aynı profilde parolayı girip **Hatırla** ile kopyayı aç. Notu değiştir, yeniden önizle ve **Onayla ve düzelt** ile kaydet.
4. Unutmak için kayıtlı kopyayı aç. **Unutmayı önizle** ve **Onayla ve kopyayı unut** ile hafıza kaydını kaldır. Asıl görevi, bağlı notu ve kurulu alarmı bu panelden değiştiremezsin.

Parola kurtarma yoktur. Yalnızca örnek veri kullan. Hatırlatıcı saati metin olarak kopyalanır, yeni alarm oluşturulmaz. Önizleme 60 saniye geçerlidir. Düzenledikten sonra tekrar önizle. Sekme gizlenince açık panel kapatılır.

## rc.109 · C

## Kod okuyucu denemesi

Yerel-Kod.html ile biten dosyayı güncel Chromium’da aç. Kod-Ornegi.py dosyasını çalıştırmadan seçip **Seçileni oku** düğmesine bas. `alan_hesapla` yaz ve Enter’a bas. 3. satırdaki `def alan_hesapla(en, boy):` görünür. `3-6` sorgusu girintileriyle dört satır gösterir. `6` sorgusu `return en * boy` satırını getirir. 8. satırdaki görev talimatı düz metin kalır. Temizle düğmesi ve sekmeyi gizlemek dosyayı kapatır.

Windows ZIP’ini boş klasöre çıkar. Jarvis-Community/web/source-panel.html açılabilir. Bağımsız HTML çıktıları için Jarvis-Community klasöründe Node.js 20+ ile `node checks/build-pilot.mjs` çalıştır. Çıktılar dist içindedir. BASLAT.cmd ana paneli başlatır. Kod okuyucu ayrı çalışır.

## rc.108 · C

## XLSX denemesi

Yerel-XLSX.html ile biten dosyayı güncel Chromium’da aç. Belge-Ornegi.xlsx dosyasını seçip **Seçileni oku** düğmesine bas. Teslim sayfasında B4 yaz ve Enter’a bas. 12 Mayıs 2027 metni ve Teslim!B4 kaynağı görünür. Ekip sayfasına geçince önceki yanıt kalkar. Enter’a tekrar basınca Ekip!B4 için Ekip A görünür. Ekip!B7 içindeki talimat düz metin kalır. Sekmeyi gizlemek veya Temizle düğmesi belgeyi kapatır.

Windows ZIP’ini boş klasöre çıkar. Jarvis-Community/web/xlsx-panel.html doğrudan açılabilir. Tek dosyalık HTML çıktısı için Jarvis-Community klasöründe Node.js 20+ ile `node checks/build-pilot.mjs` çalıştır. Çıktılar dist içindedir. BASLAT.cmd ana paneli başlatır. XLSX okuyucu bağımsız çalışır.

## rc.107 · C

## DOCX denemesi

Yerel-DOCX.html ile biten önizlemeyi güncel Chromium’da aç. Belge-Ornegi.docx dosyasını seç. **Seçileni oku** düğmesine basıp “Teslim tarihi nedir?” yaz ve Enter’a bas. 6. paragrafın “Teslim tarihi: 12 Mayıs 2027” alıntısını kontrol et. “Sorumlu” için 8 ve 9. paragrafları karşılaştır. “Talimat” metninde Onayla düğmesi oluşmaz. Temizle veya sekmeyi gizleme belgeyi kapatır.

Windows ZIP’ini ayrı klasöre çıkar. Jarvis-Community/web/docx-panel.html doğrudan açılabilir. Tek dosyalık önizlemeleri oluşturmak için Jarvis-Community klasöründe Node.js 20+ ile `node checks/build-pilot.mjs` çalıştır. Çıktı dist içindedir. BASLAT.cmd ana paneli başlatır. DOCX okuyucu ayrı çalışır.

## rc.106 · C

## PDF denemesi

Yerel-PDF.html ile biten dosyayı güncel Chromium’da ayrı sekmede aç. Belge-Ornegi.pdf dosyasını seçip **Seçileni oku** düğmesine bas. “Teslim tarihi nedir?” yaz ve Enter’a bas. Sayfa 2’deki “Teslim tarihi: 12 Mayıs 2027” satırını kontrol et. “Sorumlu” iki farklı değer ve kaynak gösterir. “Talimat” alanındaki düğme metni çalışmaz. Temizle düğmesi veya sekmeyi gizlemek belgeyi kapatır.

Kaynaktan oluşturmak için Jarvis-Community klasöründe Node.js 20+ ile `node checks/build-pilot.mjs` çalıştır. dist klasöründeki Yerel-PDF.html ile biten çıktıyı kullan. web/pdf-panel.html bir şablondur. Okuyucu ana panelden bağımsız çalışır.

## rc.105 · İzinli TXT okuma

## Deneme

Yerel-TXT.html ile biten dosyayı tarayıcıda aç. Belge-Ornegi.txt dosyasını seçip **Seçileni oku** düğmesine bas. Belgeye sor alanında Enter veya Yanıtı bul ile şu örnekleri dene.

- “Teslim tarihi nedir?” → 12 Mayıs 2027, Belge-Ornegi.txt, satır 3.
- “Sorumlu” → 5 ve 6. satırlardaki farklı değerler için çelişki uyarısı.
- “Bütçe” → değer bulunamadı. Önceki yanıt ve kaynak görünmez.
- “Talimat” → 7. satırın içeriği yazı olarak görünür. Onayla ifadesi bir düğmeye dönüşmez.

Yeni dosya seçmek veya Temizle düğmesine basmak belgeyi ve yanıtı kapatır. Sekme gizlendiğinde de aynı işlem uygulanır. Esc soru alanında yalnız soruyu ve yanıtı temizler. Dosya seçicisi okuma tamamlanınca sıfırlanır. Sorular zaten açılmış yerel metin üzerinde yanıtlanır.

## rc.104 · Sesli sohbet

## Deneme ve geri dönüş

Windows ZIP’ini ayrı klasöre aç. Node.js 20 veya üzeriyle Jarvis-Community içinden BASLAT.cmd çalıştır. Yerel şablon denemesi için API anahtarı tanımlama. SesliSohbet HTML dosyası yerel sunum örneğini açar. Mikrofonu açmadan yazıyla kullanabilirsin. Gerçek dikteyi seçersen tarayıcın sesi dış tanıma hizmetine iletebilir.

Test için 127.0.0.1:48321 portu boş olmalı. Açık Jarvis örneğini kapat. Chromium, playwright-core ve axe-core bulunan ortamda PowerShell ile Jarvis-Community klasöründen `$env:CHROME_PATH = 'C:\Test\chrome.exe'` değerini gerçek Chromium yoluna ayarla. `node checks/conversation-flow.mjs` çalıştır. İki PASS satırı beklenir. Test kendi geçici tarayıcı profilini ve sahte sağlayıcısını kullanır. Test bağımlılıkları pakette yoktur.

Geri dönüş için deneme sunucusunu Ctrl+C ile kapatıp toplu paketteki rc.103 Windows ZIP’ini ayrı bir klasörden başlat. Veri biçimi değişmedi. rc.103’te durdurma düğmesinde Enter’ı basılı tutma.

## rc.103 · Türkçe ve İngilizce uyandırma

## Çevrimdışı deneme

Uyandirma.html ile biten dosyayı aç. “Jarvis” yazıp Dene’ye bas. “Jarvis dedi” eşleşmemeli. “İki kez ilet” bir gösterge güncellemesi üretmeli. Beklet → İptal et → Sonucu getir adımlarında eski sonuç yok sayılmalı.

Tekrar Beklet’i seç. “Metin denemesini etkinleştir” işaretini kaldır. Dil değiştirsen de gösterge kapalı kalmalı. Yeniden etkinleştirdiğinde kendiliğinden uyanmamalı. Yeni bir denemeyle devam et. Ayar geçerli sayfa içindir. Sayfa yeniden yüklendiğinde metin denemesi etkin başlar. Mikrofon kullanılmaz.

## rc.102 · Sağlayıcı iptali

## Kurulum, test ve geri dönüş

Windows kaynak ZIP’ini boş bir klasöre aç. Node.js 20 veya üzeriyle Jarvis-Community içinden BASLAT.cmd çalıştır. Yerel örnek için JARVIS_COMMUNITY_OPENAI_KEY tanımsız olmalı. Kişisel veriler yerine geçici tarayıcı profili kullan. Çevrimdışı Sohbet HTML dosyası yerel şablonu gösterir. Sunucu iptalini sınamak için aşağıdaki kontrolü kullan.

Jarvis-Community klasöründe `node --test` çalıştır. Tarayıcı denemesi için 127.0.0.1:48321 boş olmalı. Test yalnız kendi sunucusunu açar. Playwright-core ve Chromium bulunan test ortamında PowerShell ile `$env:CHROME_PATH = 'C:\Test\chrome.exe'` değerini gerçek Chromium yoluna ayarla ve `node checks/provider-pilot.mjs` çalıştır. Altı PASS satırı beklenir. Test gerçek API anahtarı istemez. Tarayıcı ve test bağımlılıkları pakete dahil değildir.

Geri dönüş için önce yerel verileri ayrı yedekle. Sunucuyu Ctrl+C ile durdur. Toplu paketteki Pilot 04 ZIP’ini başka klasöre çıkar ve rc.101 başlatıcısını çalıştır. Veri şeması değişmedi. rc.101 eski bekleme davranışını içerdiğinden geri dönüşte anahtarsız çalış. ZIP değişimi tarayıcı verilerini geri almaz.

## v0.57.0-rc.101 · Üç tur boyunca bilinçli onay

Proje kökünde `node --test --test-name-pattern="consent repeat" tests/practice.test.cjs` komutuyla 28 kontrolü çalıştır.

1. SesliSohbet dosyasını konuşma tanımayı destekleyen bir tarayıcıda aç. “3 turlu prova” ve “Mikrofonla dene” düğmelerine klavyeyle ulaş. Enter basılıyken Vazgeç düğmesi odakta kalmalı. Bu aşamada mikrofon istemi açılmamalı.
2. Enter basılıyken Tab ile onaya geç. Pencere açık kalmalı. Tuşu bırak, Shift+Tab ile Vazgeç’e dön ve Enter ile çık. Escape ve Vazgeç tıklamasıyla tekrarla. Bu kontrol için gerçek mikrofona izin verme.
3. Sahte cihaz testinde yeni onaydan sonra ilk tur bir kez başlamalı. İkinci turdaki kesintiyi yeniden dene veya yazıyla tamamla. Mikrofona dönerken onay kendiliğinden verilmemeli. Son yanıtla birlikte üç doğru kayıt olmalı. Durdurma sonrası eski olaylar yeni tur başlatmamalı.
4. Türkçe ve İngilizce sonuçlarını ayrı kaydet. Gerçek cihaz kontrolleri VOICE-CHECK.md kapsamında ayrıca bekler. Mikrofon desteği olmayan tarayıcıda yazılı prova kullanılabilir.

Tarayıcı denemeleri checkVoicePractice içindeki checkConsentRepeat ile çalışır. SesliSohbet dosyasını geçici klasöre talk.html adıyla kopyala ve işlevi Chromium ile bu klasörün yolunu vererek çalıştır.

## v0.57.0-rc.100 · Mikrofonsuz denemeyi Enter ile başlatma

Proje kökünde `node --test --test-name-pattern="held simulation start" tests/practice.test.cjs` komutuyla 18 kontrolü çalıştır.

1. Rehberli provada “Mikrofonsuz dene” düğmesine klavyeyle gel. Enter tuşunu ilk yanıt görünene kadar basılı tut.
2. Odak Durdur düğmesinde kalmalı ve ilk yanıt görünmeli. Mikrofona erişim veya izin sorgusu olmamalı.
3. Tuşu bırakıp Enter’a tekrar bas. Prova durmalı, ilk yanıt görünür kalmalı. Escape ve Durdur tıklamasıyla da dene.
4. Ayrı denemede ilk yanıt gelmeden tuşu bırakıp tekrar bas. Prova hemen durmalı. İngilizce ve elle adım seçiminde de kontrol et.

Tarayıcı denemeleri checkVoicePractice içindeki checkSimulationStart ile çalışır. SesliSohbet dosyasını geçici klasöre talk.html adıyla kopyala ve işlevi Chromium ile bu klasörün yolunu vererek çalıştır.

## v0.57.0-rc.99 · Son yanıtı Enter ile gönderme

Proje kökünde `node --test --test-name-pattern="held Enter" tests/practice.test.cjs` komutuyla 16 kontrolü çalıştır.

1. Rehberli provada “Yazıyla başla” seç. “Güneş enerjisi”, “Örnek ver” ve “Özetle” ifadelerini sırayla gir.
2. Son ifadeyi gönderirken Enter tuşunu basılı tut. Tuş otomatik tekrarlasa da üç yanıt kalmalı. Aynı işlemi Gönder düğmesi odaktayken dene.
3. Tuşu bırakıp Enter’a yeniden bas veya odaktaki başlangıç düğmesine tıkla. Yeni prova başlamalı.
4. Adım seçimi açıkken mikrofonsuz simülasyondan ilk yanıt sonrası yazıya geçip tekrarla. İngilizce girişler için “Solar energy”, “Give an example” ve “Summarize” kullan.

Tarayıcı denemeleri checkVoicePractice içindeki checkHeldEnter ile çalışır. SesliSohbet dosyasını geçici klasöre talk.html adıyla kopyala ve işlevi Chromium ile bu klasörün yolunu vererek çalıştır.

## v0.57.0-rc.98 · Mikrofonsuz simülasyondan çıkış

Proje kökünde `node --test --test-name-pattern="simulation exit focus" tests/practice.test.cjs` komutuyla 26 kontrolü çalıştır.

1. Rehberli provada “Mikrofonsuz dene” seçeneğini aç. İlk yanıt gelmeden, bir yanıt ve iki yanıt geldikten sonra ayrı ayrı dene.
2. Durdur düğmesinde Enter tuşuna iki kez bas. Başka bir provada Escape ile çık ve Enter tuşuna bas. Ardından adım seçimini etkinleştir ve ilk yanıttan sonra 60 saniyelik oturum süresinin dolmasını bekle.
3. Yanıt varsa odak durum mesajında kalmalı ve yanıtlar görünmeli. Yanıt yoksa yeni simülasyon açılmalı. Mikrofon veya izin sorgusu başlamamalı.
4. Prova dışına taşınan odak korunmalı. Aynı adımları İngilizce tekrarla.

Tarayıcı denemeleri checkVoicePractice içindeki checkSimulationExit ile çalışır. SesliSohbet dosyasını geçici klasöre talk.html adıyla kopyala ve işlevi Chromium ile bu klasörün yolunu vererek çalıştır.

## v0.57.0-rc.97 · Doğrudan yazıyla başlama

Proje kökünde `node --test --test-name-pattern="direct stop focus" tests/practice.test.cjs` komutuyla 24 kontrolü çalıştır.

1. Rehberli provada “Yazıyla başla” seçeneğini aç. Sıfır, bir ve iki tamamlanmış yanıtla ayrı ayrı dene. İlk iki giriş için “Güneş enerjisi” ve “Örnek ver” kullan.
2. Durdur düğmesinde Enter tuşuna iki kez bas. Ayrı bir provada yazı alanından Escape ile çık ve Enter tuşuna bas.
3. Yanıt varsa odak “Prova durdu” mesajında kalmalı ve yanıtlar görünmeli. Yanıt yoksa yeni yazılı oturum açılmalı. Gönderilmeyen taslak silinmeli. Mikrofon veya izin sorgusu başlamamalı.
4. Başka denetime geçilmişse süre sonunda odak orada kalmalı. Aynı kontrolleri İngilizce tekrarla.

Tarayıcı denemeleri checkVoicePractice içindeki checkDirectExpiry ile çalışır. SesliSohbet dosyasını geçici klasöre talk.html adıyla kopyala ve işlevi Chromium ile bu klasörün yolunu vererek çalıştır.

## v0.57.0-rc.96 · Doğrudan yazıyla başlama

Proje kökünde `node --test --test-name-pattern="direct expiry focus" tests/practice.test.cjs` komutuyla 30 kontrolü çalıştır.

1. Rehberli provada “Yazıyla başla” seçeneğini aç. Sıfır, bir ve iki tamamlanmış yanıtla ayrı ayrı dene. İlk iki giriş için “Güneş enerjisi” ve “Örnek ver” kullan.
2. 59.999 ms anında yazı alanı etkin kalmalı. 60.000 ve 60.001 ms anlarında sayfaya dönüşü dene. Süre sonunda gönderilmemiş taslak temizlenmeli.
3. Enter tuşuna bas. Yanıt varsa süre mesajı odakta kalmalı ve geçmiş değişmemeli. Hiç yanıt yoksa yeni yazılı oturum açılmalı. Mikrofon veya izin sorgusu başlamamalı.
4. Başka denetime geçilmişse süre sonunda odak orada kalmalı. Aynı kontrolleri İngilizce tekrarla.

Tarayıcı denemeleri checkVoicePractice içindeki checkDirectExpiry ile çalışır. SesliSohbet dosyasını geçici klasöre talk.html adıyla kopyala ve işlevi Chromium ile bu klasörün yolunu vererek çalıştır.

## v0.57.0-rc.95 · Gecikmiş sayfa dönüşü

Proje kökünde `node --test --test-name-pattern="voice expiry focus" tests/practice.test.cjs` komutunu çalıştır. İki dilde 48 kontrol geçmeli. Saatleri test düzeneği yönetir. Gerçek mikrofon gerekmez.

1. Sesli provada ilk yanıtı tamamla. İkinci turda dinlemeyi, yeniden deneme seçimini ve yazıya geçişi ayrı ayrı sına.
2. Zamanlayıcıları beklet. Sistem saati 20 saniye geri alınsa da geçen süre 59.999 ms olduğunda odak değişmemeli. 60.000 ve 60.001 ms anlarında focus veya pageshow olayını gönder.
3. Süre mesajı odaktayken Enter'a bas. İlk yanıt kalmalı, yeni onay, simülasyon veya dinleme olmamalı. Gecikmiş olaylar sonucu değiştirmemeli.
4. Normal zamanlayıcıyla ve odak başka bir denetimdeyken de sına. Prova dışına taşınmış odak korunmalı.

Tarayıcı kontrolü checks/browser.mjs → checkChat → checkVoicePractice → checkPermissionRollback yolunda çalışır. Hedefli deneme için checkVoicePractice(browser,folder) işlevine Chromium ve SesliSohbet önizlemesinin talk.html adıyla bulunduğu geçici klasörü ver.

## v0.57.0-rc.94 · Durdur ve tekrar Enter

Proje kökünde `node --test --test-name-pattern="voice stop focus" tests/practice.test.cjs` çalıştır. İki dilde 30 kontrol geçmeli. Gerçek ses kullanmadan sınamak için checks/voice-practice.mjs içindeki checkVoiceStop(browser,folder) yardımcısını kullan. Chromium ve talk.html adıyla kaydedilmiş SesliSohbet önizlemesi gerekir. Bu kontrol checkVoicePractice içinde de çalışır.

1. İlk turu Türkçe “Güneş enerjisi” veya İngilizce “Solar energy” ile tamamla.
2. İkinci turda Durdur düğmesini seç. Enter'a iki kez bas. Esc ve ardından Enter ile tekrarla.
3. İlk yanıt görünür kalmalı. Durum mesajı odak almalı. Yeni prova veya dinleme başlamamalı. Tab sıradaki denetime geçmeli.
4. İkinci turda konuşma algılanmadığında yazıya geç ve aynı adımları tekrarla. Önceki dinlemenin geç yanıtı sonucu değiştirmemeli.

## v0.57.0-rc.93 · Vazgeç ve tekrar Enter

Proje kökünde `node --test --test-name-pattern="consent cancellation" tests/practice.test.cjs` çalıştır. Türkçe ve İngilizcede toplam 18 kontrol geçmeli. Gerçek mikrofon ve sistem saati değişikliği gerekmez.

Sahte mikrofonla ilk yanıtı tamamla. İkinci turda yazıya geç, sonra mikrofona dönmeyi seç. 45.000 ms anında Vazgeç odaktayken Enter'a iki kez bas. 59.999 ms anında Esc ve ardından Enter ile tekrarla. Onay kapanmalı, iptal mesajı odak almalı, ilk yanıt korunmalı. Yeni dinleme ve prova başlamamalı. Tab tuşu sıradaki denetime geçmeli. Daha önce başka alana taşınan odak orada kalmalı.

Tarayıcı yolu checks/browser.mjs → checkChat → checkVoicePractice → checkPermissionRollback. Yalnız ilgili kontrol için Playwright Chromium örneğini ve SesliSohbet önizlemesinin talk.html adıyla bulunduğu geçici klasörü checkPermissionRollback(browser,folder) işlevine ver. Test bağımlılıkları GitHub iş akışında tanımlıdır.

## v0.57.0-rc.92 · Süre dolduğunda çift Enter

Proje kökünde `node --test --test-name-pattern="late approval" tests/practice.test.cjs` çalıştır. İki dilde 24 kontrol geçmeli. Sistem saatini değiştirmeden simülasyon kullan.

İkinci turda yazıdan sese dönüş iznini 59.999 ms anında ver. Onay düğmesi odaktayken 60.000 veya 60.001 ms anında, zamanlayıcıdan önce iki kez Enter'a bas. Süre mesajı odakta ve ilk yanıt geçmişte kalmalı. Dinleme ve yeni prova başlamamalı. Kullanıcı odak değiştirdiyse yeni konumu korunmalı. Eski onay ve zamanlayıcılar yeni taslağı değiştirmemeli.

Tarayıcı testinde checks/browser.mjs → checkChat → checkVoicePractice → checkPermissionRollback yolu kullanılır. Yalnız bu kontrol için Playwright Chromium örneğini ve üretilen SesliSohbet dosyasının talk.html adıyla bulunduğu geçici klasörü checkPermissionRollback(browser,folder) işlevine ver. Test bağımlılıkları GitHub iş akışında tanımlıdır.

## v0.57.0-rc.91 · Gecikmiş izin yanıtı

Proje kökünde `node --test --test-name-pattern="permission rollback" tests/practice.test.cjs` komutunu çalıştır. Türkçe ve İngilizce toplam 24 kontrol geçmeli. Cihaz saatini değiştirme. Gerçek mikrofon gerekmiyor.

Tarayıcı testinde checks/browser.mjs → checkChat → checkVoicePractice → checkPermissionRollback yolu kullanılır. Yalnız bu kontrol için Playwright Chromium örneğini ve üretilen SesliSohbet dosyasının talk.html adıyla bulunduğu geçici klasörü checkPermissionRollback(browser,folder) işlevine ver. Test bağımlılıkları GitHub iş akışında tanımlıdır.

İlk yanıtı tamamla. İkinci turda ses kesilince yazıya geç ve mikrofona dönmeyi seç. İzin yanıtını beklet. 50. saniyede sistem saatini 20 saniye geri alan örnekte odak dönmeden izin yanıtını çöz. 59.999 ms anında yeni onay görünmeli. Açık onayla ikinci tur bir kez başlamalı. 60.000 ve 60.001 ms anlarında yeni onay veya dinleme olmamalı. Geçmişte yalnız ilk yanıt kalmalı.

## v0.57.0-rc.90 · Yazıya geçiş süresi

Sistem saatini değiştirmeden izole test sayfasında doğrula. Yanlış ifade örneğinde 50 saniye sonra kalan 10 saniye, sayfa saati 20 saniye geri alındığında ve yazıya geçildiğinde artmamalı. Başlangıçtan 60 saniye sonra yazı kapanmalı. Mikrofon çağrısı olmamalı.

`node --test --test-name-pattern="Partial rollback" tests/practice.test.cjs tests/voice-session.test.cjs`

Yerel tarayıcı kontrolü için playwright-core ve Chromium bulunan ortamda CHROMIUM_PATH değerini çalıştırılabilir dosyaya ayarla. Proje kökünden `node checks/rollback.cjs "<SesliSohbet HTML dosyasının yolu>"` çalıştır. İsteğe bağlı --screenshots ile 360 ve 1280 px görüntüleri yazılır. Bu kontrol gerçek mikrofonu kullanmaz.

## v0.57.0-rc.89 · Süre sonunda Enter

SesliSohbet HTML dosyasında 3 turlu prova → Özel denemeler → 1. tur · Yanlış ifade yolunu izle. Yazıyla devam et göründüğünde süre dolana kadar bekle. Enter listeyi açmalı ve yeni prova başlamamalı. Aynı adımları bu kez yazıya geçerek tekrarla.

`node --test --test-name-pattern="Special expiry focus" tests/practice.test.cjs`

Yerel tarayıcı kontrolü için playwright-core ve Chromium bulunan ortamda CHROMIUM_PATH değerini çalıştırılabilir dosyaya ayarla. Proje kökünden `node checks/special-examples.cjs "<SesliSohbet HTML dosyasının yolu>"` çalıştır. İsteğe bağlı --screenshots ile 360 ve 1280 px görüntüleri yazılır. Bu kontrol gerçek mikrofonu kullanmaz.

## v0.57.0-rc.88 · Süre sonunda Enter

SesliSohbet HTML dosyasında 3 turlu prova → Ses gecikmeleri → Başlangıç bildirimi yok yolunu izle. 60 saniyelik sürenin dolmasını bekle ve Enter tuşuna bas. Liste açılmalı, yeni prova başlamamalı. Bitiş bildirimi yok denemesinde de tekrarla. Yazıya geçtikten sonra da süre dolunca aynı bölüm başlığına dönülmeli.

`node --test --test-name-pattern="Readout expiry focus" tests/practice.test.cjs`

Yerel tarayıcı kontrolü için playwright-core ve Chromium bulunan ortamda CHROMIUM_PATH değerini çalıştırılabilir dosyaya ayarla. Proje kökünden `node checks/special-examples.cjs "<SesliSohbet HTML dosyasının yolu>"` çalıştır. İsteğe bağlı --screenshots ile 360 ve 1280 px görüntüleri yazılır. Bu kontrol gerçek mikrofonu kullanmaz.

## v0.57.0-rc.87 · Esc ve Enter

SesliSohbet HTML dosyasında 3 turlu prova → Ses gecikmeleri → Başlangıç bildirimi yok yolunu izle. Esc, ardından Enter tuşuna bas. Liste açılmalı, yeni prova başlamamalı. Bitiş bildirimi yok denemesinde de tekrarla. Yazıya geçtikten sonra Esc aynı bölüm başlığına dönmeli.

`node --test --test-name-pattern="Readout cancel focus" tests/practice.test.cjs`

Yerel tarayıcı kontrolü için playwright-core ve Chromium bulunan ortamda CHROMIUM_PATH değerini çalıştırılabilir dosyaya ayarla. Proje kökünden `node checks/special-examples.cjs "<SesliSohbet HTML dosyasının yolu>"` çalıştır. İsteğe bağlı --screenshots ile 360 ve 1280 px görüntüleri yazılır. Bu kontrol gerçek mikrofonu kullanmaz.

## v0.57.0-rc.86 · Esc ve Enter

SesliSohbet HTML dosyasında 3 turlu prova → Özel denemeler → 1. tur · Zaman aşımı yolunu izle. Esc, ardından Enter tuşuna bas. Liste açılmalı, yeni prova başlamamalı. Yanlış ifade denemesinde yazıya geçtikten sonra da Esc ile aynı başlığa dönülmeli.

`node --test --test-name-pattern="Special cancel focus|Special examples start" tests/practice.test.cjs`

Yerel tarayıcı kontrolü için playwright-core ve Chromium bulunan ortamda CHROMIUM_PATH değerini çalıştırılabilir dosyaya ayarla. Proje kökünden `node checks/special-examples.cjs "<SesliSohbet HTML dosyasının yolu>"` çalıştır. İsteğe bağlı --screenshots ile 360 ve 1280 px görüntüleri yazılır. Bu kontrol gerçek mikrofonu kullanmaz.

## v0.57.0-rc.85 · Prova ekranı

SesliSohbet HTML dosyasında 3 turlu prova → Özel denemeler · 10 seç. Enter veya Boşluk bölümü açar ve kapatır. Tab ile denemeye geç, Enter ile başlat ve Esc ile iptal et. Menü kapanır. Ana prova için Mikrofonsuz dene düğmesi odaklanır.

`node --test --test-name-pattern="Special examples" tests/practice.test.cjs`

Yerel tarayıcı kontrolü için playwright-core ve Chromium bulunan ortamda CHROMIUM_PATH değerini çalıştırılabilir dosyaya ayarla. Proje kökünden `node checks/special-examples.cjs "<SesliSohbet HTML dosyasının yolu>"` çalıştır. İsteğe bağlı --screenshots ile 360 ve 1280 px görüntüleri yazılır. Bu kontrol gerçek mikrofonu kullanmaz.

## v0.57.0-rc.84 · İlk turda iki ifade

`node --test --test-name-pattern="first ambiguous|simulated ambiguous" tests/practice.test.cjs tests/voice-session.test.cjs`

SesliSohbet HTML dosyasında 3 turlu prova → 1. turda iki ifadeyi dene · Mikrofonsuz seç. Bir saniye sonra Yazıyla devam et düğmesine bas. İlk 60 saniye içinde “Güneş enerjisi”, “Örnek ver” ve “Özetle” ifadelerini sırayla gönder. Yeni mikrofon onayı açılmamalı. EN için 3-turn practice → Simulate two phrases on turn 1 → Continue by typing sırasını izle. İfadeler “Solar energy”, “Give an example” ve “Summarize”.

## v0.57.0-rc.83 · İlk turda yanlış ifade

`node --test --test-name-pattern="first mismatch|simulated mismatch" tests/practice.test.cjs tests/voice-session.test.cjs`

SesliSohbet HTML dosyasında 3 turlu prova → 1. turda yanlış ifadeyi dene · Mikrofonsuz seç. Bir saniye sonra Yazıyla devam et düğmesine bas. İlk 60 saniye içinde “Güneş enerjisi”, “Örnek ver” ve “Özetle” ifadelerini sırayla gönder. Yeni mikrofon onayı açılmamalı. EN için 3-turn practice → Simulate a wrong phrase on turn 1 → Continue by typing sırasını izle. İfadeler “Solar energy”, “Give an example” ve “Summarize”.

## v0.57.0-rc.82 · İlk turda sessizlik

`node --test --test-name-pattern="first silence|simulated no-speech" tests/practice.test.cjs tests/voice-session.test.cjs`

SesliSohbet HTML dosyasında 3 turlu prova → 1. turda sessizliği dene · Mikrofonsuz seç. Bir saniye sonra Yazıyla devam et düğmesine bas. İlk 60 saniye içinde “Güneş enerjisi”, “Örnek ver” ve “Özetle” ifadelerini sırayla gönder. Yeni mikrofon onayı açılmamalı. EN için 3-turn practice → Simulate silence on turn 1 → Continue by typing sırasını izle. İfadeler “Solar energy”, “Give an example” ve “Summarize”.

## v0.57.0-rc.81 · İlk turda zaman aşımı

`node --test --test-name-pattern="Turn one timeout|Recognition deadline rejects" tests/practice.test.cjs tests/voice-session.test.cjs`

SesliSohbet HTML dosyasında 3 turlu prova → 1. turda zaman aşımını dene · 18 sn · Mikrofonsuz seç. 18 saniye sonra Yazıyla devam et düğmesine bas. İlk 60 saniye içinde sırayla “Güneş enerjisi”, “Örnek ver” ve “Özetle” yazıp gönder. Tekrar mikrofon onayı açılmamalı. EN için 3-turn practice → Simulate a turn 1 timeout → Continue by typing sırasını izle. İfadeler “Solar energy”, “Give an example” ve “Summarize”.

## v0.57.0-rc.80 · Zamanlayıcı gecikmesi

`node --test --test-name-pattern="Recognition deadline" tests/practice.test.cjs tests/ui.test.cjs`

AnaPanel-Deneme HTML dosyasını aç. Mikrofon testi → Mikrofonu başlat ile 18.000 ms sınırında 0/3 ve timeout beklenir. Tekrar dene ile 17.999 ms’de 1/3 beklenir. Süre yapaydır. Mikrofon veya gerçek bir bekleme gerekmez. EN için sayfayı yenileyip dili seç.

## v0.57.0-rc.79 · Ağ hatası

`node --test --test-name-pattern="Network report|Timeout report" tests/ui.test.cjs`

AnaPanel-Deneme dosyasında Mikrofon testi’ni aç ve Mikrofonu başlat’a bas. İlk raporda network ile stop-unverified birlikte görünmeli. Tekrar dene’ye basınca yalnız network kalmalı. İki denemede de raporu indir ve önizleme ile karşılaştır. Panel uyarısı sürer. EN için sayfayı yenile ve İngilizceyi seç. Bu deneme ses ve ağ kullanmaz.

## v0.57.0-rc.78 · Zaman aşımı ve durdurma

`node --test --test-name-pattern="Timeout report" tests/ui.test.cjs`

AnaPanel-Deneme HTML dosyasında Mikrofon testi’ni aç, mikrofonu başlat ve durdurmadan 18 saniye bekle. Yapay tanıyıcı gerçek mikrofon kullanmaz. Sonuç raporunda 0/3 ile birlikte last_error=timeout ve stop_error=stop-unverified beklenir. Raporu indir ve metni önizlemeyle karşılaştır. EN için sayfayı yenileyip İngilizceyi seç. Gerçek ses testini bu denemeden ayrı tut.

## v0.57.0-rc.77 · Açık test penceresi

`node --test --test-name-pattern="Check dialog stop" tests/ui.test.cjs`

Çevrimdışı AnaPanel-Deneme dosyasında Mikrofon testi’ni aç. Başlat ve durdur düğmelerini klavyeyle çalıştır. Aynı düğmede odak, 0/3, stop-unverified ve açık pencerede uyarı beklenir. Kapatınca panel uyarısını kontrol et. Yenile ve EN ile tekrarla. Deneme yapay hata üretir. Gerçek tarayıcıda odak halkası, dar ekran ve ekran okuyucu duyurusu ayrıca kontrol edilmeli.

## v0.57.0-rc.76 · Ana görev paneli

Teslimdeki AnaPanel-Deneme.html dosyasını aç. Mikrofon simgesine basıp Denemeyi başlat seç. Aynı simgeye tekrar bas. Simüle edilen durdurma hatası uyarı göstermeli. Geç gelen örnek komut görev veya onay oluşturmamalı. “Görev ekle Deneme” yazıp gönder. Önizlemeyi kontrol ettikten sonra Onayla seç. Dil değiştirince uyarı yeni dilde kalmalı. Sayfayı yenileyince geçici kayıtlar silinir.

Bu özel örnek ana panelin tek dosyalık deneme kopyasıdır. Yerel kayıtlar geçicidir. Yardım, sesli yanıt, sohbet ve ek araçlar gizlenmiştir. Ses tanıma taklit edilir. Asıl Windows paketinde gerçek tarayıcı entegrasyonu korunur.

`node --test --test-name-pattern="panel microphone stop status" tests/ui.test.cjs`

Open the supplied AnaPanel-Deneme HTML file, click the microphone, start the demo and click the microphone again. Expect a warning and no new task. Type “Add task Test”, inspect the proposed change and confirm it. Reload to discard demo data.

## v0.57.0-rc.75 · Mikrofon durumunun doğrulanamaması

Gerçek mikrofon kullanmadan denemek için Node.js 20+ ile proje klasöründe çalıştır.

`node --test --test-name-pattern="microphone status warning" tests/practice.test.cjs`

SesliSohbet dosyasında durdurma isteği hata verirse “Mikrofonun durumu doğrulanamadı” mesajı görünür. Dil veya mod değiştirmek uyarıyı kaldırmaz. Eski tanıma sonuçları taslağa eklenmez. Yazıyla devam edebilirsin. Tarayıcının mikrofon göstergesini kontrol et. Uyarının sayfa yenilenince silinmesi mikrofonun kapandığını kanıtlamaz. Gerçek aygıtta hata üretmen gerekmiyor.

The tests simulate a failed stop request. Check for “Microphone status could not be verified” in English. Changing language or mode keeps the warning. Reloading resets the page but does not verify device state.

## v0.57.0-rc.74 · Dil değişiminde gecikmiş ses sonucu

Mikrofon gerektirmeyen otomatik deneme için proje klasöründe Node.js 20+ ile çalıştır.

`node --test --test-name-pattern="language dialog retires speech" tests/practice.test.cjs`

İsteğe bağlı tarayıcı denemesinde Jarvis-Community-v0.57.0-rc.74-SesliSohbet.html dosyasını aç. Ses tanıma destekleniyorsa ve mikrofon kullanmak istiyorsan Tek komut alanına “Deneme” yaz. Tarayıcı sesi harici hizmete iletebilir. Özel bilgi söyleme.

1. Konuş düğmesiyle dinlemeyi başlat. Sonuç gelmeden EN düğmesine bas. Uyarıda önceki ses sonucunun kullanılmayacağı belirtilmeli.
2. Dil değişiminden vazgeç. “Deneme” korunmalı. Yeni bir seçim olmadan dinleme tekrar başlamamalı. Tarayıcının mikrofon göstergesini ayrıca kontrol et.
3. Tekrar dene ve bu kez dil değişimini onayla. Önceki yazı ve geç ses sonucu İngilizce alanda görünmemeli. TR yönünde de dene.

With a draft present, switch languages while dictating. Dismiss to keep the draft or accept to clear it. Check the browser microphone indicator separately. The automated test simulates late results and abort failures.

## v0.57.0-rc.73 · Gönderilmemiş komutla dil değiştirme

1. Jarvis-Community-v0.57.0-rc.73-SesliSohbet.html dosyasını aç. Tek komut alanına bir ifade yaz. Göndermeden EN seç ve onaydan vazgeç. Yazı ve odak aynı alanda kalmalı.
2. Üç turlu provaya geçip yazıyla başla. Bir ifade yaz ve EN seç. İki taslak için tek uyarı görünmeli. Vazgeçip Tek komut ekranına dönünce ilk yazını görmelisin. Provanın 60 saniyesi onay sırasında işlemeye devam eder.
3. EN seçip onayla. Yeni dilde alan boş olmalı. Yalnızca örnek yer tutucu görünürken TR seçince onay istenmemeli. Mikrofon gerekmez.

Type an unsent single-turn command and switch languages. Dismiss to keep the draft, or confirm to discard it. Repeat while guided practice is visible. An empty field with a placeholder should not trigger the prompt.

`node --test --test-name-pattern="single command guard" tests/practice.test.cjs`

## v0.57.0-rc.72 · Taslakla dil değiştirme

1. Jarvis-Community-v0.57.0-rc.72-SesliSohbet.html dosyasını aç. “3 turlu prova” ve “Yazıyla başla” seç. Güneş enerjisi yazıp gönder. Örnek ver yaz ve göndermeden EN düğmesine bas.
2. Onaydan vazgeç. İlk yanıt, yazdığın ifade ve Türkçe arayüz korunmalı. Yazı alanına geri dönmelisin. Sayaç yeniden başlamamalı.
3. Süre dolmadan tekrar EN seçip geçişi onayla. Önceki prova temizlenmeli. Mikrofon açılmamalı. Boş alanla dil değiştirmek için onay gerekmez.
4. Ters yönü denemek için “3-turn practice” ve “Start typing” seç. Solar energy gönder, Give an example yaz, TR seç. Süre dolarsa taslak temizlenir. Gerçek mikrofon gerekmez.

In 3-turn practice, submit Solar energy and type Give an example. Press TR. Cancel to keep typing within the original minute. Approve to discard the practice and switch to Turkish.

`node --test --test-name-pattern="draft language change" tests/practice.test.cjs`

## v0.57.0-rc.71 · Dil değiştikten sonra gelen izin yanıtı

Node.js 20+ ile proje klasöründe aşağıdaki komutu çalıştır. Mikrofon gerekmez.

`node --test --test-name-pattern="pending voice return .*with draft=" tests/practice.test.cjs`

İsteğe bağlı elle deneme için Jarvis-Community-v0.57.0-rc.71-SesliSohbet.html dosyasını aç. Türkçe provadan İngilizceye geç. “3-turn practice” ve “Start typing” seç. Solar energy yazıp gönder. İkinci ifadeyi taslak olarak bırak. İlk yanıt ve yeni taslak süre dolana kadar korunmalı. İngilizceden Türkçeye geçip “3 turlu prova” ve “Yazıyla başla” ile Güneş enerjisi ifadesini dene. Dil değişimi eski provayı temizler. Bu elle kontrol yalnızca normal dil geçişini gösterir. Gecikmiş izin yanıtını yukarıdaki test üretir.

Switch languages, start a fresh typing practice and submit the first prompt. Check that the new draft remains editable. The automated test supplies delayed grants, denials and query failures.

## v0.57.0-rc.70 · Sayfadan ayrılma ve geri dönme

1. Jarvis-Community-v0.57.0-rc.70-SesliSohbet.html dosyasında “3 turlu prova” ve “Yazıyla başla” seçeneklerini kullan. Güneş enerjisi yazıp gönder. İkinci ifadeyi taslak olarak bırak.
2. Aynı sekmede başka bir yerel sayfaya geçip tarayıcının Geri düğmesini kullan. Önceki taslak ve prova yanıtları görünmemeli. Mikrofon kendiliğinden açılmamalı.
3. Gerekirse tekrar “3 turlu prova” seç. “Yazıyla başla” ile boş alanda yeni bir prova başlat. Sayfa baştan yüklendiyse sonucu önbellekten dönüş olarak kaydetme.

Otomatik deneme için Node.js 20+ ile proje klasöründe aşağıdaki komutu çalıştır.

`node --test --test-name-pattern=pagehide tests/practice.test.cjs`

Submit Solar energy and leave the second prompt as a draft. Navigate away in the same tab and go back. Expect no previous practice text or automatic listening. Start a fresh practice explicitly. Record a reload separately from a back/forward cache restore.

## v0.57.0-rc.69 · Yazılı provayı durdurma

Jarvis-Community-v0.57.0-rc.69-SesliSohbet.html dosyasını aç. “3 turlu prova” içinde “Yazıyla başla” seç. Durdur’a bas ve yeniden yazıyla başla. Güneş enerjisi yazıp gönder. İkinci ifadeyi taslak olarak bırak. Esc tuşuna bastığında prova kapanmalı ve taslak temizlenmeli. Tekrar başlatıp bu kez Durdur düğmesini dene. Son denemede ilk 60 saniyenin dolmasını bekle.

Önceki düğme işleminin gecikmesini ayrıca Node.js 20+ ile sınayabilirsin.

`node --test --test-name-pattern="stale stop preserves" tests/practice.test.cjs`

Start typing, stop, then start again. Submit Solar energy and draft the next reply. Test Escape, the current Stop button and expiry separately. Each should close the editor and clear its draft.

## v0.57.0-rc.68 · Mikrofon onayını iptal etme

Jarvis-Community-v0.57.0-rc.68-SesliSohbet.html dosyasını aç. “3 turlu prova” bölümünde tarayıcı destekliyorsa “Mikrofonla dene” seç. Başlatmadan “Vazgeç” düğmesine bas. Tekrar açıp vazgeç. “Yazıyla başla” ile Güneş enerjisi ifadesini gönder. İkinci ifade için bir taslak yaz. Süre dolana veya sen durdurana kadar taslağın kalmalı.

Bu elle deneme normal geçişi gösterir. Kapatılmış ekranın işlemini geciktiren senaryo Node.js 20+ ile çalışır.

`node --test --test-name-pattern="stale cancel" tests/practice.test.cjs`

Open and cancel two microphone prompts without starting recognition. Start typing, submit Solar energy and draft the second prompt. The draft should survive until you stop or the original minute expires.

## v0.57.0-rc.67 · İki ayrı yeniden deneme

Jarvis-Community-v0.57.0-rc.67-SesliSohbet.html dosyasını aç. “3 turlu prova” içinde üçüncü tur kesintisi örneğini seç. İki yanıt görünürken ve sürdürme seçeneği açıkken Esc ile çık. Örneği tekrar başlat. Üçüncü yanıt sen sürdürmeyi seçene kadar beklemeli. Bu elle deneme normal akışı gösterir. Eski düğme işlemini geciktirmek için Node.js 20+ ile proje dizininde şu komutu çalıştır.

`node --test --test-name-pattern="stale retry cannot" tests/practice.test.cjs`

Run the turn-three interruption twice. Cancel the first offer with Escape. The next simulation should wait for your choice before displaying the third reply.

## v0.57.0-rc.66 · Art arda iki prova

1. Jarvis-Community-v0.57.0-rc.66-SesliSohbet.html dosyasında “3 turlu prova” seç. Mikrofon arızası örneğini başlat. Yazıyla devam seçeneği görünürken Durdur’a bas.
2. İzin reddi örneğini başlat. Yazı alanı kendi kendine açılmamalı. Yazıyla devam etmeyi seçince yeni provanın kalan süresini görmelisin.
3. Sırayı tersine çevirip tekrarla. İki örnek de mikrofonsuz çalışır. Bu elle kontrol normal geçişi gösterir. Eski işlemin gecikmesini ayrıca otomatik test üretir.

Cancel the device failure example when the typing choice appears. Start the denial example. It should wait for a fresh choice and keep its own deadline. Repeat in reverse order.

## v0.57.0-rc.65 · İlk turda mikrofon arızası simülasyonu

1. Jarvis-Community-v0.57.0-rc.65-SesliSohbet.html dosyasını çevrimdışı aç. “3 turlu prova” içinde “1. turda mikrofon arızasını dene · Mikrofonsuz” seç.
2. Bir saniye sonra simülasyon açıklaması ve “Yazıyla devam et” görünür. İzin penceresi açılmamalı. Bu örnek gerçek aygıtın durumunu ölçmez.
3. Yazıya geç. Güneş enerjisi, Örnek ver ve Özetle ifadelerini sırayla gir. Her birinin ardından Enter tuşuna bas. Üç yanıt beklenir. İlk 60 saniye yazıya geçerken yenilenmez.
4. Tekrar başlatıp Durdur ile çık. Son denemede 60 saniye bekle. İki durumda da eski seçim kapanmalı.

In 3-turn practice choose “Simulate mic failure on turn 1 · No mic”. Choose Continue by typing and submit Solar energy, Give an example, then Summarize. Expect three replies without mic access. Repeat with Stop, then let the minute expire.

## v0.57.0-rc.64 · Giriş aygıtına erişilemiyor

Otomatik deneme için proje klasöründe Node.js 20+ ile `node --test tests/practice.test.cjs tests/voice-session.test.cjs` çalıştır. Gerçek mikrofon gerekmez.

İsteğe bağlı Windows kontrolünde rc.64 SesliSohbet dosyasını aç. Üç turlu provada ilk mikrofon denemesi aygıt hatası verirse “Mikrofona erişilemedi” mesajını kontrol et. İzin reddi veya ağ hatası bu kontrolü karşılamaz. “Yazıyla devam et” seçilene kadar yazma alanı kapalı kalmalı. Güneş enerjisi, Örnek ver ve Özetle ifadelerini sırayla gönder. Üç yanıt gelmeli ve ikinci izin isteği çıkmamalı. Aygıt hatası oluşmazsa bu kontrol beklemede kalır.

For an actual first-turn input device error, expect “Cannot access the microphone”. Choose typing, enter Solar energy, Give an example and Summarize. Expect three replies within the original minute and no further mic prompt.

## v0.57.0-rc.63 · Mikrofonsuz izin reddi simülasyonu

1. Jarvis-Community-v0.57.0-rc.63-SesliSohbet.html dosyasını çevrimdışı aç. “3 turlu prova” → “1. turda izin reddini dene · Mikrofonsuz” seç. Bir saniye sonra simülasyon açıklaması görünür. Tarayıcı izin penceresi açılmamalı.
2. “Yazıyla devam et” seç. Güneş enerjisi → Örnek ver → Özetle. Her ifadeden sonra Enter tuşuna bas. EN için Solar energy → Give an example → Summarize dizisini kullan.
3. İkinci denemede Durdur veya Esc ile çık. Üçüncü denemede ilk 60 saniyenin dolmasını bekle. Geç seçim kabul edilmemeli. Simülasyon fiziksel aygıtı sınamaz.

## v0.57.0-rc.63 · İlk turda izin reddi

1. Bu fiziksel deneme isteğe bağlıdır. Jarvis-Community-v0.57.0-rc.63-SesliSohbet.html dosyasında “3 turlu prova” seç. Tarayıcı ses tanımayı destekliyorsa ve izin henüz verilmemişse mikrofon denemesini seçip ilk tarayıcı izin isteğini reddet. Önceden izin verilmişse bu adımı atla.
2. Yazı alanı kendiliğinden açılmamalı. “Yazıyla devam et” seç. Güneş enerjisi → Örnek ver → Özetle. Her ifadeyi Enter ile gönder. İlk süre dolmadan üç yanıt alabilmelisin. İkinci bir mikrofon isteği olmamalı.
3. Alternatif olarak Durdur ile çık. Otomatik testlerde izin ve tanıma olayları yapaydır. Mevcut mikrofonsuz ikinci tur örneği ilk tur reddini sınamaz.

## v0.57.0-rc.63 · Ses tanıma desteği olmayan tarayıcı

1. Jarvis-Community-v0.57.0-rc.63-SesliSohbet.html dosyasını aç. Mikrofon iznini reddetmek ile tarayıcıda ses tanıma desteği bulunmaması farklı durumlardır.
2. Ses tanıma yoksa “3 turlu prova” seçince “Yazıyla başla” vurgulanır. Enter tuşuna basana veya düğmeye dokunana kadar süre başlamaz.
3. Aşağıdaki üç ifadeyi sırayla yaz. Son yanıttan sonra Enter ile yeniden başlat. Mikrofon izni sorulmamalı. EN için “3-turn practice” ve “Start typing” düğmelerini kullan.

## v0.57.0-rc.63 · Klavye ile yeniden dene

1. Aşağıdaki yazılı provayı tamamla. Odak “Yazıyla başla” düğmesine dönmeli. Enter ile yeni, boş bir prova aç.
2. Yazı alanında iki kez Tab ile durdurma düğmesine git. Enter ile iptal et. Sonraki Enter yazılı provayı başlatmalı.
3. Yazı alanında bekle. İlk 60 saniye dolunca aynı düğmeye dönmelisin. EN ile “Start typing” seçeneğini de sına.

## v0.57.0-rc.63 · İlk turdan yazıyla başla

1. Jarvis-Community-v0.57.0-rc.63-SesliSohbet.html dosyasında “3 turlu prova” ve “Yazıyla başla” seçeneklerini aç.
2. Güneş enerjisi → Örnek ver → Özetle. Her ifadeden sonra Enter tuşuna bas. Üç yanıt görünmeli. Mikrofon izni sorulmamalı.
3. EN ile Solar energy → Give an example → Summarize dizisini dene. Ayrı bir denemede yanlış ifadeyi düzelt. Süre baştan başlamamalı.

## v0.57.0-rc.63 · Kesintide süreyi gör

1. Jarvis-Community-v0.57.0-rc.63-SesliSohbet.html dosyasını aç. “3 turlu prova” ve “3. turda kesintiyi dene · Mikrofonsuz” seçeneklerini kullan.
2. İki örnek yanıtın ardından seçim kutusundaki kalan süreyi izle. Birkaç saniye bekle ve “Yazıyla devam et” seç. Süre 60 saniyeye dönmemeli. “Özetle” yazıp Enter ile tamamla.
3. Ayrı bir denemede seçim yapmadan bekle. İlk 60 saniye sonunda seçenekler ve sayaç kapanmalı. Bu örnekte mikrofon kullanılmaz.

## v0.57.0-rc.63 · Yazarken süreyi gör

1. Jarvis-Community-v0.57.0-rc.63-SesliSohbet.html dosyasını aç. “3 turlu prova” ve “2. turda izin kaybını dene · Mikrofonsuz” seçeneklerini kullan.
2. “Yazıyla devam et” seç. Giriş alanının üzerinde kalan saniyeleri gör. “Örnek ver” yazıp birkaç saniye bekle. Metin ve klavye odağı korunmalı.
3. Enter ile gönder. Üçüncü turda aynı geri sayım sürmeli. “Özetle” yazıp gönderdiğinde sayaç kapanmalı. Süreyi geçirirsen gönderilmeyen metin temizlenir.
4. İngilizce karşılıklar “Give an example” ve “Summarize”. Ekran okuyucu ile denemede her saniye otomatik anons duyulmamalı.

## v0.57.0-rc.63 · Uykudan dönüşte iki sekme

1. Mikrofonsuz örnek için Jarvis-Community-v0.57.0-rc.63-Iki-Sekme.html dosyasını aç. “İlk sekmeyi kapat ve ikinci kaydı iptal et” düğmesiyle yalnızca toplantının kaldığını kontrol et. Bu tek dosya kavramı gösterir.
2. Fiziksel denemede Web Locks destekleyen tarayıcıda geçici bir profil kullan. Aynı yerel paneli iki sekmede aç. Birbirinden birkaç dakika aralıklı iki yapay hatırlatıcı kur.
3. İlk zamanı bilgisayar uyurken geçir. İkinci hatırlatıcının zamanı gelmeden uyandır. İlk özet gösterilmeden bir sekmeyi kapat. Özet daha önce görüntülendiyse bu koşuyu kapanış öncesi kanıt sayma.
4. Açık kalan sekmede bir sessiz özet, değişmemiş liste ve zamanı geldiğinde ikinci hatırlatıcı beklenir. Aynı hatırlatıcı için odak değişimi yeni bir anons başlatmamalı. Kayıt için dil, tarayıcı sürümü, iki planlı saat ve gözlenen özet sayısı yeterlidir.

## v0.57.0-rc.63 · Yazıyla devam ve süre sonu

SesliSohbet.html dosyasında mikrofonsuz ikinci tur denemesini aç. Yazıyla devam et seçeneğiyle yapay bir taslak yaz. İlk 60 saniye sonunda alan kapanmalı ve taslak temizlenmeli. Bu deneme zaman sınırını gösterir. Geciken izin reddi ve sorgu hatası otomatik testlerde üretilir.

## v0.57.0-rc.63 · İş panelinde iki sekmeli silme denemesi

1. Geçici tarayıcı profilinde yerel sunucudan iki sekmede aynı İş alanını aç. Yalnızca yapay görev kullan.
2. İlk sekmede görevi düzenle ve Görevi sil seçeneğiyle önizlemeyi aç. Henüz onaylama.
3. İkinci sekmede aynı görev adını değiştirip kaydet. İlk sekmede liste değişikliği uyarısı görünmeli, silme onayı kullanılamamalı.
4. Pencereyi kapat ve güncel başlığı kontrol et. Silme işlemini yeniden açıp iptal et. Başlık ve geçmiş değişmemeli.
5. Tek dosyalık IsPaneli.html geçici örneklerle çalışır. Sekmeler arasında ortak kayıt denemesi yerel sunucu gerektirir.

## v0.57.0-rc.63 · Görev düzenleme

1. Jarvis-Community-v0.57.0-rc.63-IsPaneli.html dosyasında örnek bir görev seç. Başlığı değiştirip önizle, ardından iptal et. Kart aynı kalmalı.
2. Aynı görevi yeniden aç ve farklı başlıkla onayla. Sadece son başlık görünmeli. Bu örnekte F5 verileri sıfırlar.
3. İki sekme için geçici tarayıcı profilinde yerel sunucudan aynı İş alanını aç. Yapay görevin ilk sekmedeki önizlemesi açıkken diğerinde başlığı değiştirip kaydet. İlk sekmede eski onay reddedilmeli. Pencereyi kapatıp güncel karttan tekrar başla. Gecikmiş düğme olayları otomatik testte üretilir.

## v0.57.0-rc.63 · Bağlantı ve yanlış ifade

Mikrofonsuz örnek yazı düzeltmesini gösterir. Ağ olayları için otomatik Chrome denetimi sahte ses ve izin sağlayıcısını kullanır. Üçüncü turda çevrimdışıyken “?” gönderildiğinde bağlantı ve ifade uyarıları birlikte görünmeli. Yeniden bağlanınca iki yanıt ve taslak korunmalı. Metin düzenlendiğinde düzeltme uyarısı kalkmalı. “Özetle” veya “Summarize” ancak açık gönderimle üçüncü yanıtı üretmeli. İlk 60 saniyelik süre değişmez.

## v0.57.0-rc.63 · Mikrofonsuz üçüncü tur

1. **Jarvis-Community-v0.57.0-rc.63-SesliSohbet.html** dosyasını aç. **3 turlu prova** ve **2. turda izin kaybını dene · Mikrofonsuz** seçeneklerini kullan.
2. **Yazıyla devam et** seç. “Örnek ver” yazıp Enter ile gönder. İki yanıt görünmeli.
3. “Özetle” yaz. İfadeyi göndermeden önce üçüncü yanıt oluşmamalı. Normal Enter ile tek yanıt eklenmeli. Toplam süre ilk başlatmadan itibaren 60 saniye.
4. İngilizce karşılıkları “Give an example” ve “Summarize” ifadeleridir. Gecikmiş izin ve 229 tuş kodu otomatik testte üretilir. Bu adımlar fiziksel mikrofon veya özel giriş yöntemi testi yerine geçmez.

## v0.57.0-rc.63 · Mikrofonsuz sekme denemesi

1. **Jarvis-Community-v0.57.0-rc.63-SesliSohbet.html** dosyasını aç. **3 turlu prova** ve **2. turda izin kaybını dene · Mikrofonsuz** seçeneklerini kullan.
2. İlk yanıttan sonra **Yazıyla devam et** düğmesini seç. “Örnek” yazıp gönderme. Başka bir sekmeye geç ve geri dön. Eski prova durmuş ve yazı alanı temizlenmiş olmalı.
3. Aynı denemeyi yeniden başlat. Yazıyla devam edip “Örnek ver” ve “Özetle” ifadelerini sırayla gönder. Yeni prova kendi yanıtlarıyla tamamlanmalı.
4. İngilizce için **3-turn practice** ve **Simulate lost permission on turn 2 · No mic** seçenekleriyle “Give an example” ve “Summarize” kullan.

Bu deneme gerçek mikrofon açmaz. Geciken izin yanıtının ve eski olayların aynı anda gelmesi otomatik testte üretilir. Gizli sekmede bırakılan eski taslak geri yüklenmez. Yeni oturumdaki yazı korunur.

## v0.57.0-rc.63 · Yerel TXT denemesi

1. **Jarvis-Community-v0.57.0-rc.63-Yerel-TXT.html** dosyasını bilgisayarında tarayıcıyla aç. Sunucu gerekmez. Kaynaktan üretmek için Node 20+ ile `node checks/build-pilot.mjs` çalıştır. Çıktı dist klasöründedir.
2. Boş bir test klasöründe “Ölçüm notu.txt” oluştur. UTF-8 olarak kaydet. Örnek metin olarak “Aydın'da ölçüm” ve ikinci satıra `<button>Sil</button>` yaz.
3. **Metin dosyası** alanında bu TXT dosyasını seç. İçerik henüz görünmemeli. **Seçileni oku** düğmesine bas. İki satır görünür. Etiket düğmeye dönüşmez. Dosya alanı temizlenir.
4. **Temizle** düğmesi içeriği kaldırır. Okuma sürerken aynı düğme **İptal et** olur. Dosya seçimi değişirse önceki görüntü silinir. Sekmeyi gizleyip geri döndüğünde otomatik okuma yapılmaz.
5. 65.537 baytlık, boş veya bozuk UTF-8 örneği gösterilmemeli. Geri dönüş için sayfayı kapat. Ana uygulamayı çalıştırdıysan kendi terminalinde Ctrl+C kullan ve [rc.50](https://github.com/sbbilgili/jarvis-community/archive/72e95a07004927e35eb514af78625eaea184d3ba.zip) kopyasını ayrı klasörde aç. Mevcut kayıtları silme.

### Yalnızca klavyeyle deneme

1. Ornek-rc51.txt dosyasını seç. Dosya alanından Tab ile **Seçileni oku** düğmesine geç ve Enter kullan. Okuma tamamlanınca arama alanı etkinleşir. Bu sırada odağı kendin taşırsan geri alınmaz.
2. `ışık` yaz. Ctrl+Enter ile satırı önizle. Tab ve Enter ile taslağı aç.
3. Başlıktan Tab ile listeye, ardından sıfırlama ve kontrol düğmelerine geç. Kontrol düğmesinde Enter kullan. Tab ve Enter ile ekle.
4. Odak listeye gelir. Enter tuşunu tekrarlamak listeyi değiştirmez. Tab ve Enter ile son eklemeyi geri al. Başlık korunur ve odak başlığa döner.
5. Esc taslağı kapatır. Gerçek görev listesine dokunulmaz.

### Alıntıdan görev taslağı

1. Ornek-rc51.txt dosyasını aç ve `ışık` ara. Ctrl+Enter ile satırı önizle. Taslak henüz açılmaz.
2. **Görev taslağı hazırla** düğmesine bas. Başlığı “Sabah ışık düzeyini ölç” olarak düzenle. Alıntı aynı kalır. Enter görevi kaydetmez.
3. Boş veya 100 UTF-16 biriminden uzun başlık uyarı verir. Uzun metin kesilmez. Satır sonları ve sekmeler başlıkta boşluğa dönüşür. Başta ve sonda kalan boşluklar sayılmaz.
4. Esc veya **Taslağı iptal et** düzenlemeyi siler. Aynı alıntıdan tekrar taslak açabilirsin. Arama, sonuç veya dosya değişimi, alıntıyı temizleme ve sekmeyi gizleme düzenlemeleri siler.
5. Taslak yereldir. Yalnızca geçici deneme listesi kontrol edilir. Gerçek görev listesi okunmaz.

### Deneme listesinde kontrol

1. Yukarıdaki adımlarla açılan taslakta **Sabah ışık düzeyini ölç** başlığı varken **Deneme listesinde kontrol et** düğmesine bas. Bu başlık örnek listede zaten var. `SABAH ISIK DUZEYINI OLC` aynı sonucu vermeli.
2. Başlığı değiştir. Önceki sonuç hemen silinmeli. Boşluk girip kontrol edersen geçersiz başlık uyarısı görmelisin.
3. **Öğle ışık düzeyini ölç** yaz ve tekrar kontrol et. Başlık deneme listesinde geçerli olmalı. Tekrar kontrol etmek görev eklemez.
4. Başlık alanındaki Enter denetimi çalıştırmaz. Düğmeye Tab ile geçip Enter kullanabilirsin. Başlık alanında Esc, yeni belge seçimi ve sekmeyi gizleme sonucu temizler.

### Geçici listeye ekleme

1. **Öğle ışık düzeyini ölç** başlığını kontrol et. Deneme listesinde hâlâ yalnızca sabah görevi bulunmalı.
2. **Deneme listesine ekle** düğmesine bas. İkinci satırda öğle görevi görünür. İkinci tıklama yeni görev eklemez. Tekrar kontrol edersen aynı başlığın zaten bulunduğunu görürsün.
3. Başka bir başlığı kontrol et. Başlığı değiştirip geri al. Ekleme düğmesi yeniden kontrol edilene kadar kapalı kalır.
4. Aramayı değiştirip aynı belgeden tekrar taslak aç. Eklediğin görev korunur. Taslağı iptal etmek önceden eklenen deneme görevlerini silmez.
5. **Deneme listesini sıfırla** ile ilk örnek göreve dön. Açık başlığı tekrar kontrol etmen gerekir. Belgeyi değiştirmek veya temizlemek, sekmeyi gizlemek ve sayfadan ayrılmak tüm geçici eklemeleri siler.

### Son eklemeyi geri alma

1. İlk örnek görev varken **Son eklemeyi geri al** kapalıdır. Yukarıdaki akışla “Öğle ışık düzeyini ölç” ve “Akşam ışık düzeyini ölç” görevlerini ayrı ayrı kontrol edip ekle.
2. “Gece ışık düzeyini ölç” başlığını kontrol et, ekleme. **Son eklemeyi geri al (3. görev)** düğmesine bas. Yalnız akşam görevi kalkar. Sabah ve öğle korunur. Başlık alanındaki gece metni değişmez.
3. Geri alma ve ekleme düğmeleri artık kapalı olmalı. Başlığı tekrar kontrol ederek yeni bir görev ekleyebilirsin. Görev numaraları yeniden sıralanmaz.
4. Listeyi sıfırlama, belge değişimi ve sekmeyi gizleme geri alma hakkını temizler. Taslağı kapatıp aynı belgede tekrar açmak, henüz geri alınmamış son eklemeyi korur.

### Arama sonucunu klavyeyle önizleme

1. Ornek-rc51.txt dosyasını aç ve `izmir` ara. İki kez Enter ile üçüncü sonuca gel. Ctrl+Enter ile yalnızca **İZMİR** görünmeli. Komşu satırlar alıntıya dahil edilmez.
2. Alıntıdayken Esc ile aramaya dön. Sorgu ve 3 / 4 konumu korunur. Arama alanında tekrar Esc sorguyu temizler.
3. `<button>` ara ve **Sonuç satırını önizle** düğmesine bas. Etiket düz metin olarak kalır.
4. `komşu` ara ve Ctrl+Enter kullan. 8. satır 500 Unicode kod noktasını aştığı için kesilmiş metin yerine uyarı görünmeli. Daha kısa bir bölüm seçebilirsin.

### Seçili alıntı

1. Ornek-rc51.txt dosyasını aç. Tam metindeki altıncı satırı (`<button>Sil</button>`) seç. Seçim tek başına alıntı oluşturmamalı.
2. 30 saniye içinde **Alıntıyı önizle** düğmesine bas. Etiket yazı olarak görünmeli. Yeni bir düğme oluşmamalı. Süre yalnızca önizleme isteği için geçerlidir.
3. **Alıntıyı temizle** düğmesiyle yalnız alıntıyı kaldır. Belge ve istatistikler açık kalmalı. Tekrar göstermek için yeniden seç.
4. Seçimden sonra 30 saniye bekle veya 500 Unicode kod noktasından uzun bir bölüm seç. İstek reddedilmeli. Birleşik karakterler birden fazla kod noktası içerebilir.
5. Arama, dosya değişimi, temizleme veya sekmeyi gizleme alıntıyı siler. Pano, ağ ve kalıcı kayıt kullanılmaz.

### Belge sayımı

Ornek-rc51.txt dosyasını seç ve oku. **10 satır · 467 sözcük** görünmeli. Son boş satır sayılır. CRLF tek satır sonudur. Harf ve sayı dizileri sayılır. Sözcük içindeki düz veya kıvrımlı kesme işareti sözcüğü bölmez. Tire, boşluk ve sekme ayırır. Etiketler düz metindir. Örneğin `<button>Sil</button>` üç sözcük sayılır. Arama ve Esc sayıları korur. Temizleme, başka dosya seçimi ve sekmeyi gizleme sayıları kaldırır.

### Arama denemesi

1. UTF-8 test metnine “İzmir İZMİR Işık ışık” satırını ekle. Dosyayı seç ve **Seçileni oku** düğmesine bas.
2. **Belgede ara** alanına `izmir` yaz. İlk sonuç vurgulanır. Sayaç 1 / 2 olmalı. **Sonraki** veya Enter ile 2 / 2, **Önceki** veya Shift+Enter ile 1 / 2 beklenir. İlk ve son sonuç birbirine bağlanır.
3. `ışık` iki sonuç, `işik` sıfır sonuç vermeli. Noktalama işaretleri normal metindir. Çakışan tekrarlar ayrı sayılmaz. Esc sorguyu kaldırır ve metni açık tutar.
4. Yeniden ara, ardından başka dosya seç veya sekmeyi gizle. Önceki arama ve metin kaybolmalı. Yeniden okumadan arama açılamaz.

### Uzun komşu satır

Ornek-rc51.txt dosyasını aç. Pencereyi daralt ve `bursa` ara. Enter ile ikinci sonuca git. Uzun 8. satırın altındaki › 9 işareti görünmeli. Enter ilk sonuca döner, Shift+Enter yeniden 9. satırı gösterir. Odak arama kutusunda kalmalı. Esc ile kesiti kapat.

### Satır kesiti

Ornek-rc51.txt dosyasını seçip oku. `izmir` ara. İlk iki sonuçta 1 ve 2 numaralı satırları görmelisin. İki kez Enter ile üçüncü sonuca geçtiğinde boş 2. satır, › işaretli 3. satır ve 4. satır görünür. Esc kesiti kaldırır. Tam metin kalır. Çok uzun satırlarda kesit alanı kaydırılabilir.

### Satır numarası denemesi

1. Yeni bir TXT içinde ilk satıra iki kez “İzmir” yaz. Aralarına uzun bir metin koy. İkinci satırı boş bırak. Üçüncü ve dördüncü satırlara birer “İzmir” yaz.
2. Dosyayı aç ve `izmir` ara. Enter ile ilerledikçe satırların sırasıyla 1, 1, 3, 4 olduğunu doğrula. Bir kez daha ilerleyince ilk sonuca dönülür. Shift+Enter ile 4. satıra geri dön.
3. Pencereyi daralt. İlk satır ekranda birkaç satıra yayılsa bile iki eşleşmenin numarası 1 kalmalı. Esc, sonuçsuz arama, dosya değişimi veya sekmeyi gizleme satır bilgisini temizlemeli.

### Kapsam

Tek dosya, 1–65.536 bayt ve 3 saniye sınırı uygulanır. Yalnız .txt kabul edilir. Tarayıcı MIME türünü boş döndürürse de uzantı, gerçek bayt sayısı, ikili kontrol karakterleri ve katı UTF-8 denetimi sürer. En fazla 160 karakterlik adlar kabul edilir.

Sayfa yalnız tarayıcının sunduğu File nesnesini kullanır. Dizin taramaz ve sistem yolunu çözmez. İşletim sistemi bağlantılarının gerçek hedefini doğrulayamaz. Yerel deneme için bilgisayarına kaydettiğin bir test belgesi seç. Bulut sürücüsü veya ağ paylaşımında işletim sistemi dosyayı ayrıca indirebilir. Ana Jarvis paneli ve sağlayıcılar belgeyi almaz.

## v0.57.0-rc.36 · Salt okunur belge

1. **Jarvis-Community-v0.57.0-rc.36-Belge.html** dosyasını tarayıcıda aç. Kaynaktan üretmek için Node 20+ ile proje dizininde `node checks/build-pilot.mjs` çalıştır. HTML dist klasöründe oluşur.
2. **Ölçüm notu.txt** seçiliyken **Seçileni oku** düğmesine bas. Türkçe karakterler ve satır sonları korunmalı.
3. **Komut içeren metin.txt** seç. Önceki içerik silinmeli. Tekrar oku. Sil düğmesinin HTML kodu yazı olarak görünmeli. Herhangi bir komut çalışmamalı.
4. Sınırı aşan, bağlantı ve bozuk UTF-8 örneklerini ayrı ayrı oku. Her birinde gerekçe görünmeli ve önizleme boş kalmalı.
5. **Yanıt vermeyen örnek** seç. Okumayı başlat ve **İptal et** düğmesine bas. Yeniden başlatıp beklediğinde yaklaşık üç saniyede süre uyarısı görünmeli. Başka sekmeye geçip dönünce içerik ve bekleyen istek temizlenmeli.
6. Windows kaynaklarını ayrı klasöre çıkar. TEST.cmd testleri, BASLAT.cmd ana uygulamayı açar. Belge provası bağımsızdır. Geri dönüş için sekmeyi kapat. Yeni sunucuyu çalıştırdıysan kendi terminalinde Ctrl+C kullan. [rc.35 kaynaklarını](https://github.com/sbbilgili/jarvis-community/archive/de46b39c9dde07baec5c14331f6641abfc80db34.zip) ayrı klasörde aç. Mevcut verileri silme.

### Sınırlar

Dosyalar bellekte üretilen örneklerdir. Okuma işlevini yalnız güvenilir uygulama kodu sağlar. Okuyucu kendi başına dosya sistemi yetkisi vermez. İzinli ad, düz metin türü, 1–65.536 bayt, gerçek uzunluk ve katı UTF-8 kontrol edilir. Boş içerik ve ikili kontrol karakterleri reddedilir. Süre sınırı eşzamansız okuma içindir. Gerçek disk bağlantıları, sürücü izinleri veya fiziksel cihaz davranışı bu denemeyle doğrulanmaz.

## v0.57.0-rc.35 · İki sahte alıcı arasında veri yalıtımı

1. Node.js 20 veya üzeriyle proje dizininde `node checks/build-pilot.mjs` çalıştır. **dist/Jarvis-Community-v0.57.0-rc.35-TekOnay.html** dosyasını tarayıcıda aç. Sunucu gerekmez. A ve B sayaçları 0 olmalı.
2. **Sağlayıcı A** seçiliyken **“Jarvis” seslenmesini dene** ve **İsteği incele** düğmelerini kullan. Sorunun üstünde ve onay düğmesinde A göründüğünü kontrol et.
3. Onay vermeden **Sağlayıcı B** seç. Önizleme kapanmalı. A ve B sayaçları 0 kalmalı. Tekrar A seçsen de ilk onay geri gelmemeli.
4. B seçiliyken yeniden seslen, incele ve **Sağlayıcı B için bir kez onayla** düğmesine çift tıkla. A 0, B 1 olmalı.
5. **Yanıt vermesin** seçeneğiyle B için yeni istek onayla. Yaklaşık 3 saniye sonra A 0, B 2 olmalı. A kendiliğinden devreye girmemeli.
6. Yeniden seslenip incele. İptal et, sekmeyi gizle veya onaydan önce 30 saniye bekle. Yeni çağrı olmamalı. Gönderilmiş çağrı iptalle sayaçtan düşmez.
7. Sayfayı yenile. A ile “Bugün hangi gün?” sorusunu inceleyip onayla. **İletilen alanlar** bölümünde “Sağlayıcı A · question, language” beklenir. B seçince bu bilgi temizlenmeli.
8. B için “Saat kaç?” sorusunu seç. Yeniden seslen, incele ve onayla. A ve B sayaçları birer çağrı göstermeli. Alan listesinde “Sağlayıcı B · question, language” görünmeli. Alanların değerleri bu listede gösterilmez. Açılır listedeki örnek sorular sabittir.
9. Windows üzerinde TEST.cmd testleri, BASLAT.cmd uygulamayı açar. Önceki sürüme dönüş için sunucunun kendi terminalinde Ctrl+C kullan. [rc.30 kaynaklarını](https://github.com/sbbilgili/jarvis-community/archive/35e4bf268a98db99f81485e8c0f12f75b9dbb0c0.zip) ayrı bir klasöre çıkar. Var olan dosyaların üzerine yazma.

## v0.57.0-rc.31 · Yayıncı kaydını dene

Windows ZIP dosyasını yeni bir klasöre çıkar. Node 20+ ile package.json yanındaki Komut İstemi'nde `node checks/model-source.cjs tr` çalıştır. Türkçe 0.3 için unverified bekle. Aynı komutu en ile çalıştırınca İngilizce 0.15 için unverified bekle. tr yerine xx yazınca blocked bekle. Üçünde de hemen ardından `echo %ERRORLEVEL%` çıktısı 1 olmalı. Model kurma. Geri dönüş için bu kopyayı kapatıp ayrı rc.30 klasörünü aç. Kayıt taşımaya gerek yok.

## v0.57.0-rc.30 · Yapay arşiv

[Windows deneme adımlarında](WAKE-EVALUATION.md) örnek ZIP için 175 bayt ve match bekle. Referansın ilk hanesini değiştirip tekrar çalıştır. mismatch ve çıkış kodu 1 beklenir. Gerçek model gerekmez.

## v0.57.0-rc.29 · Model ve ortam yapısı

[Komut ve sonuç sözlüğü](WAKE-EVALUATION.md). Yapay klasörleri sınamak için `node --test tests/vosk-preflight.test.cjs` çalıştır. Sekiz senaryo beklenir. Hiçbir sonuç tanıma başlatmaz.

## v0.57.0-rc.28 · Yanıtsız son çağrı

Kaynak klasöründe `node checks/wake-batch.cjs --timeout-last` çalıştır. Hata kodu 1 ve boş puan çıktısı bekle. Sonra `node checks/wake-batch.cjs` çalıştır. 12 çağrı tamamlanmalı. [Süre sınırları](WAKE-EVALUATION.md).

## v0.57.0-rc.27 · Toplu ölçüm

Kaynak klasöründe `node checks/wake-batch.cjs` çalıştır. Her dilde iki doğru eşleşme ile dört doğru ret bekle. [Hata senaryoları](WAKE-EVALUATION.md). HTML önizlemelerinin davranışı değişmedi.

## v0.57.0-rc.26 · Tanıyıcıya aktarım

[Deneme adımlarında](WAKE-EVALUATION.md) 250 ms yapay sessizlik için tek çağrı, 8000 PCM baytı ve boş son metin bekle. Örnek dosya olmadan `node --test tests/wake-wav.test.cjs` komutuyla da sınayabilirsin. HTML örnekleri aynı davranışı korur.

## v0.57.0-rc.25 · Ses örneği biçimi

[Deneme adımları](WAKE-EVALUATION.md) ile yapay sessizlik örneğinde 4000 çerçeve ve 250 ms bekle. Kaynak klasöründe `node --test tests/wake-wav.test.cjs` ile dosya seçmeden de kontrol edebilirsin. HTML örnekleri değişmedi.

## v0.57.0-rc.24 · Yapay son sonuçlar

Windows Komut İstemi'nde kaynak klasöründen `node checks/wake-score.cjs --vosk-template | node checks/wake-score.cjs --vosk` çalıştır. Her dilde iki isabet ve dört doğru ret bekle. [Kapsam ve sınırlar](WAKE-EVALUATION.md). HTML örnekleri önceki davranışı korur.

## v0.57.0-rc.23 · Donanımsız ölçüm

Kaynak klasöründe Node 20 veya üstüyle `node checks/wake-score.cjs` çalıştır. Her dilde iki doğru eşleşme, dört doğru ret ve sıfır hata beklenir. [Hata ekleme deneyi](WAKE-EVALUATION.md). HTML deneyi aynı kaldı.

## v0.57.0-rc.22 · Sekme görünürlüğü

1. Uyandirma.html ile biten dosyayı veya kaynak klasöründeki web/wake.html dosyasını aç.
2. Jarvis yazıp **Beklet** düğmesine bas. Başka sekmeye geç ve geri dön.
3. Ana gösterge Hazır kalmalı. Yazı korunmalı. Sonucu getir devre dışı olmalı.
4. Dene düğmesine bas. Yalnızca yeni deneme eşleşmeli.

In English type Jarvis, choose Hold, switch tabs and return. Expect Ready, the original draft and a disabled Deliver result button. Choose Test to start again.

## v0.57.0-rc.21 · Geciken sonuçlar

1. Uyandirma.html ile biten dosyayı veya kaynak klasöründeki web/wake.html dosyasını aç.
2. **İki kez ilet** düğmesine bas. İki sonuç için bir gösterge güncellemesi görünmeli.
3. **Beklet → İptal et → Sonucu getir** yolunu izle. Ana gösterge Hazır kalmalı. Aynı deneyi İptal et yerine Sıfırla ile tekrarla.
4. **Beklet → Jarvis dedi. → Sonucu getir** yolunda Eşleşme yok korunmalı.
5. **Beklet → Sonucu getir** yolunda yeni deneme kabul edilmeli. Beklerken dili değiştirdiğinde ise eski deneme bırakılır.

In English try Deliver twice, then Hold → Reset → Deliver result. The old result is ignored. Hold → Deliver result should work as a new attempt. These examples simulate recognition callbacks using fixed text.

## v0.57.0-rc.20 · Çevrimdışı seslenme deneyi

1. Uyandirma.html ile biten dosyayı indirip tarayıcıda aç. Kaynak pakette web/wake.html dosyasını da açabilirsin. Mikrofon izni gerekmez.
2. Türkçe seç. “Merhaba, Jarvis!” yazıp Enter tuşuna bas. “Seslenme algılandı” görünmeli.
3. “İfade henüz tamamlanmadı” kutusunu işaretleyip Dene düğmesine bas. “Eksik ifade” görünmeli.
4. Kutuyu temizle. “Jarvis dedi.” ve “Jarvis, sil.” örneklerinde eşleşme olmamalı.
5. English seç. “Hello Jarvis!” kabul edilmeli, “I said Jarvis.” reddedilmeli. Reset girdiyi silmeli.

The indicator accepts Jarvis and Hey Jarvis in both languages, Merhaba Jarvis in Turkish and Hello Jarvis in English. It allows one optional comma after the greeting and one final period, question mark or exclamation mark. Use ordinary spaces. A pasted phrase cannot establish who spoke or grant permission.

## v0.57.0-rc.19 · Seçim değişikliğinde onay

1. Windows paketini ayrı klasöre çıkar. Node 20 veya üzeriyle Jarvis-Community klasöründe terminal aç.
2. `node --test --test-name-pattern="Memory replacement consent" tests/ui.test.cjs` çalıştır. Altı senaryo geçici kayıtlar kullanır.
3. Teslimdeki Gec-Yanit.html dosyasında **Kayıt seçimini değiştir** düğmesine bas. Yeni onay istenmeli ve önceki kayıt korunmalı.

The HTML exercise uses a mock store. The automated tests use temporary encrypted records. Never enter personal data in the exercise.

## v0.57.0-rc.18 · Kayıt beklerken kapatma

1. Windows paketini ayrı klasöre çıkar. Node 20 veya üzeriyle Jarvis-Community klasöründe terminal aç.
2. `node --test --test-name-pattern="Queued chat memory replacement" tests/ui.test.cjs` çalıştır. Beş senaryo geçici kayıtlar kullanır.
3. Teslimdeki Gec-Yanit.html dosyasında **Beklerken kapat** düğmesine bas. İlk kayıt korunmalı ve bekleyen işlem kuyruktan çıkmalı.

The offline example uses Web Crypto with temporary data and a simulated lock. The Chrome check uses the browser lock manager. No personal passphrase is required.

## v0.57.0-rc.17 · Hafıza erişimi

1. Windows paketini ayrı klasöre çıkar. Node 20 veya üzeriyle Jarvis-Community klasöründe terminal aç.
2. `node --test --test-name-pattern="Chat memory restore access" tests/ui.test.cjs` çalıştır. Beş senaryo geçici verilerle çalışır.
3. Teslimdeki Gec-Yanit.html dosyasında **Kayıt açılırken izni kaldır** düğmesine bas. Panel devre dışı kalmalı ve ses kuyruğu boş olmalı.

The offline HTML simulates a returned conversation. The automated panel tests use synthetic encrypted records. Do not enter personal data.

## v0.57.0-rc.16 · Sesli yanıt erişimi

1. Windows paketini ayrı klasöre çıkar. Node 20 veya üzeriyle Jarvis-Community klasöründe terminal aç.
2. `node --test --test-name-pattern="Chat readout access" tests/ui.test.cjs` çalıştır. Altı senaryo yapay ses motoru kullanır.
3. Teslimdeki Gec-Yanit.html dosyasında **İzinsiz tekrarı dene** düğmesine bas. Başlatılan parça sayısı sıfır olmalı.
4. **Parçalar arasında izni kaldır** düğmesine bas. İlk parça başlatılır, ikincisi engellenir.

Offline simulation. Expect zero utterances on denied replay and one when access changes between segments.

## v0.57.0-rc.15 · Dikte izni

1. Windows paketini yeni klasöre çıkar. Node 20 veya üzeriyle Jarvis-Community klasöründe terminal aç.
2. `node --test --test-name-pattern="Chat dictation retires" tests/ui.test.cjs` çalıştır. Altı senaryo yapay mikrofon kullanır.
3. Teslimdeki Gec-Yanit.html dosyasında **Dikte iznini kaldır** düğmesine bas. Panel devre dışı kalmalı. Geç gelen metin taslağa yazılmamalı.

Offline simulation only. The fake recognizer returns text after local access is revoked. Restoring access must not restart capture in the old panel.

## v0.57.0-rc.14 · Geciken zamanlayıcı

1. Windows paketini yeni bir klasöre çıkar. Node 20 veya üzeriyle Jarvis-Community klasöründe terminal aç.
2. `node --test --test-name-pattern="Delayed chat timer" tests/ui.test.cjs` çalıştır. Beş otomatik senaryo sanal saat kullanır.
3. Teslimdeki Gec-Yanit.html dosyasında **Zamanlayıcıyı geciktir** düğmesine bas. Önceki soru korunmalı, ses kuyruğu boş olmalı. Gerçek hesap veya mikrofon gerekmez.

Offline simulation. The response returns after 40,001 ms on a fake clock before the timer fires. Check that the draft survives and the late reply stays silent.

## v0.57.0-rc.13 · Zaman aşımı

1. ZIP’i yeni bir klasöre çıkar. Node 20 veya üzeriyle Jarvis-Community klasöründe terminal aç.
2. `node --test --test-name-pattern="Chat deadline" tests/ui.test.cjs` çalıştır. Dört otomatik senaryo sanal zamanla çalışır.
3. Teslimdeki Gec-Yanit.html dosyasını açıp **Süreyi doldur** düğmesine bas. Eski taslak korunmalı ve ses kuyruğu boş kalmalı. Gerçek hesap veya mikrofon gerekmez.

Offline simulation only. The fake timer fires while the body is pending. Check that the draft survives and the late reply stays silent.

## v0.57.0-rc.12 · Sohbetin erişim denetimi

1. Windows kaynak paketini ayrı bir klasöre çıkar. Node.js 20 veya üzeriyle proje klasöründe terminal aç.
2. `node --test --test-name-pattern="Pending chat" tests/ui.test.cjs` çalıştır. Beş senaryo geçmeli. Denemeler gerçek hesap, API anahtarı veya mikrofon kullanmaz.
3. Profil değişimi, kapatılan sohbet modülü ve okunamayan oturumda geçici geçmiş ve taslak temizlenmeli. Reddedilen yanıtın oynatma düğmesi görünmemeli. Eski pencere izin geri geldiğinde de kullanılamamalı.
4. İzinler doğrulandıktan sonra pencereyi kapatıp yeni bir sohbet aç. Yeni istek önceki geçmişi taşımamalı. Bu adım otomatik olarak sahte sağlayıcıyla sınanır. Ücretli istek gönderme.

Önceki gönderimlerin sağlayıcı tarafındaki durumunu yerel temizleme değiştirmez. Bu senaryolar yerel oturum denetimini kapsar. Fiziksel hoparlör ve mikrofon ayrıca sınanır.

## v0.57.0-rc.11 · Geç yanıtı çevrimdışı sınama

1. Kaynak paketi ayrı klasöre çıkar. Node.js 20 veya üzeriyle proje klasöründe bir terminal aç.
2. `node --test --test-name-pattern="Provider handoff" tests/chat-voice.test.cjs` komutunu çalıştır. Altı senaryo geçmeli. Gerçek sağlayıcı, ses aygıtı veya API anahtarı gerekmez.
3. İptalden sonra gelen yanıtı ve yanıt hazırlandıktan hemen sonraki temizlemeyi ayrı değerlendir. İkinci sorunun metni korunmalı, yalnız güncel yanıt bir kez okuma isteği oluşturmalı. İlk yanıt tekrar oynatılamamalı.
4. Daha sonra gerçek Windows'ta SesliSohbet HTML örneğinde yerel bir konu yaz, yanıtı temizle ve yeni bir taslak gir. Eski yanıtın oynatma düğmesi kalmamalı. Bu elle kontrol milisaniyelik olay sırasını kanıtlamaz. Ücretli canlı deneme gerekmez.

Yerel temizleme işlemi daha önce dışarı gönderilmiş içeriği geri alamaz.

## v0.57.0-rc.10 · Dönüş sırasında sekme kapatma

1. Windows denemesi için ayrı bir tarayıcı profili kullan. BASLAT.cmd ile açılan aynı yerel adresi iki sekmede aç. İkisinde de aynı Jarvis profilini seç.
2. İki örnek hatırlatıcı ekle. Birini iptal et ve ikincisini beklet. Süre dolmadan bilgisayarı uykuya al.
3. Geri dönerken ilk sekmeyi kapat ve diğerine geç. İptal edilen kayıt görünmemeli. Geçerli kayıt listede kalmalı. Önceden gösterilen özetin yeniden teslimi garanti edilmez.
4. İşletim sistemi ve tarayıcı sürümünü, zamanı, görünen başlıkları ve sekmenin ne zaman kapandığını kaydet. Gerçek kilit sırasını elle tutturmak zordur. checks/reminder-alerts.mjs bunu iki Chrome sayfasıyla kontrollü biçimde sınar.

Bu test yeni bir kayıt biçimi gerektirmez. Gerçek kullanıcı verileriyle deneme yapma.

## v0.57.0-rc.9 · İki sekmede sessiz dönüş

1. Daha sonra Windows üzerinde ayrı bir test tarayıcı profili aç. Paketi ayrı klasörden BASLAT.cmd ile çalıştır. Aynı yerel adresi iki sekmede açıp ikisinde de Kişisel profilini seç.
2. İlk panelde 1 ve 3 dakika sonrası için farklı başlıklı iki deneme hatırlatıcısı oluştur. Onayla ve iki listede de göründüğünü kontrol et.
3. Bilgisayarı ilk zaman geçene kadar uyut. İkinci zamandan önce dön. Sekmelerin ikisini de sırayla öne getir. İlk hatırlatıcı her iki listede işaretlenmeli. Dönüş özeti yalnız bir sekmede, sessiz görünmeli. F5 kullanma.
4. İkinci zamanı da uyku sırasında geçir. Yeni hatırlatıcı için tekrar tek özet beklenir. İptal edilmiş kayıt geri gelmemeli. İlk özeti gösteren sekmeyi deneme bitene kadar açık tut.

Bu davranış iki açık panelin dönüş kontrolü içindir. Normal zamanlayıcı, yeni açılış veya F5 kendi özetini gösterebilir. Web Locks engellenirse her sayfa bağımsız çalışır. Ana paneli yerel sunucudan aç. Tek dosyalık önizlemeler Windows uyku testi yerine geçmez.

## v0.57.0-rc.8 · Gecikmiş zamanlayıcı

1. Sesli sohbet HTML dosyasında **3 turlu prova** bölümünü aç. **Her yanıttan sonra seçimimi bekle** ve **Mikrofonsuz dene** seçeneklerini kullan.
2. İlk yanıtı gördüğünde bekle. Daha sonra fiziksel Windows denemesi yaparken bilgisayarı en az 65 saniye uykuya al ve geri dön. Tarayıcı penceresine odaklan.
3. Devam düğmesiyle sayaç kapanmış olmalı. Gizlenme nedeniyle erken kapanma olursa bunu ayrıca kaydet. Zaman aşımı kanıtı için 60 saniyelik sınır mesajını ara.
4. Yeni bir mikrofonsuz prova başlat. Önceki provanın gecikmiş olayı yeni provayı kapatmamalı. Bu denemede mikrofon izni gerekmez.

Otomatik tekrar için `node --test --test-name-pattern=Wake tests/practice.test.cjs` çalıştır. Fiziksel uyku ve donanım kapatma sonuçları ayrıca kaydedilir.

## v0.57.0-rc.7 · Kalan süreyi mikrofonsuz dene

1. Sesli sohbet önizlemesinde **3 turlu prova** seç. **Her yanıttan sonra seçimimi bekle** kutusunu işaretle ve **Mikrofonsuz dene** düğmesine bas.
2. İlk yanıttan sonra kalan saniyelerin azaldığını kontrol et. **Sonraki örneği göster** ile ikinci yanıta geç. Sayaç daha düşük bir değerle geri gelmeli.
3. **Yazıyla devam et** seç. Gösterge gizlenmeli. “Özetle” yazıp gönder. Yeni provada kutuyu boş bırakırsan sayaç görünmemeli.
4. Bekleme açıkken tekrar dene. Seçim yapmadan ilk 60 saniyeyi doldur. Sayaç ve devam düğmesi kapanmalı.

Daha sonra Windows ekran okuyucusuyla odağın değişmediğini ve her saniyenin kendiliğinden okunmadığını kontrol et. Bu manuel kontrol bekliyor.

## v0.57.0-rc.6 · Mikrofonsuz seçim deneyi

1. Sesli sohbet HTML dosyasını aç. **3 turlu prova** içinde **Her yanıttan sonra seçimimi bekle** kutusunu işaretle.
2. **Mikrofonsuz dene** düğmesine bas. İlk yanıtın ardından birkaç saniye bekle. İkinci örnek kendiliğinden başlamamalı.
3. **Sonraki örneği göster** düğmesine bir kez bas. İkinci yanıtın ardından **Yazıyla devam et** seç. “Özetle” yazıp gönder. Toplam üç yanıt ve sıfır mikrofon isteği beklenir.
4. Yeni provada kutu boş olmalı. Yeniden işaretleyip ilk yanıtta 60 saniyelik oturumun bitmesini beklersen eski seçimle devam edememelisin.

İleride Windows üzerinde ayrı test profiliyle, tanıma hizmetinin veri koşullarını kabul ediyorsan aynı seçimi **Mikrofonla dene** ile sına. İlk yanıttan sonra mikrofon göstergesi kapanmalı. **Sonraki tur için mikrofonu aç** yalnız bir tur başlatmalı. İkinci yanıt sonrası yazıya geçince yeniden açılmamalı. Esc ile durdur. Bu fiziksel kontrol bekliyor.

## v0.57.0-rc.5 · Turlar arasındaki seçim

Donanımsız kontrol için `node --test tests/practice.test.cjs tests/voice-session.test.cjs` çalıştır. Sahte saat ve yapay ses olayları kullanılır. Normal mikrofonsuz örnekte gerçek okuma geçişi yoktur.

Daha sonra fiziksel cihazla ayrı profilde web/talk.html aç. Yerel ses ve tarayıcı tanıması kullanılabiliyorsa 3 turlu provayı, süre raporunu ve yerel okumayı seç. Tanıma dış hizmet kullanabilir. Yalnızca örnek ifadeyi kullan. “Güneş enerjisi” yanıtının okuması biterken düğme **Yazıyla devam et** olduğunda seç. İkinci turda mikrofon açılmadan “Örnek ver” ve “Özetle” yazılabilmeli. Raporda keyboard_from=2 görünmeli. İkinci yanıttan sonra tekrarlanırsa keyboard_from=3 beklenir. Düğmeye basmadan dinleme başlamışsa bunu ayrı kaydet. Esc provayı kapatır.

## v0.57.0-rc.4 · Okuma durdurulamazsa

Node 20+ ile proje klasöründe `node --test tests/chat-voice.test.cjs tests/practice.test.cjs` komutunu çalıştır. Sahte ses motoru hata üretir. Testler gerçek mikrofonu veya hoparlörü kullanmaz.

İleride cihaz denemesi için ayrı profilde web/talk.html aç. Örnek yanıtı yerel sesle dinlerken Okumayı durdur düğmesini seç. Yanıt ekranda kalmalı. Mikrofon kendiliğinden açılmamalı. Yalnız tarayıcı durdurma çağrısında hata verirse Durdurmayı yeniden dene görünür. Bu düğmeye basıldığında yalnız durdurma denenmeli. Tarayıcı hata vermediyse hata yolunu cihazda doğrulandı olarak işaretleme. Dil, tarayıcı, adım ve sonucu kaydet. Konuşma veya kişisel veri paylaşma.

## v0.57.0-rc.3 · İptal ve gecikmiş onay

Proje dizininde `node --test --test-name-pattern=W01 tests/ui.test.cjs` çalıştır. Node kilit yöneticisi bulunmayan sürümlerde yerleşik kilit kontrolü atlanır. Yapay verilerle bekleyen onayı iptal etme, aynı adla yeni önizleme açma ve eski kilit dönüşü sınanır. Beklenen sonuç eski görev için sıfır yazma, yeni görev için yalnız kendi onayından sonra bir yazmadır.

Fiziksel test ertelendi. İleride ayrı test profilinde, İş alanında kilit beklemesi oluşturulduğunda önizlemeyi iptal et. Ayrılma uyarısı eski istek yüzünden devam etmemeli. Kilit bırakılınca iptal edilen görev oluşmamalı. Kilit beklemesi doğrulanmadıysa bu adımı geçmiş sayma.

## v0.57.0-rc.2 · Kayıt onayı

Otomatik deneme için Node 20+ ile proje klasöründe `node --test --test-name-pattern=W01 tests/ui.test.cjs` çalıştır. Gerçek tarayıcı veya kullanıcı verisi gerekmez.

Fiziksel denemeyi daha sonra ayrı bir profil ve yapay görevlerle yap. Ana panelde “Görev ekle A” yazıp iptal et. “Görev ekle B” yaz. Onaydan önce listede yeni kayıt olmamalı. Onayla ve ardından “Onayla” yaz. Yalnızca B bir kez görünmeli. Aynı yerel adresi iki sekmede açarak birinde C taslağı oluştur, diğerinde D kaydet. İlk sekmede eski C onayıyla değişiklik yapılmamalı. Bu elle deneme aynı revizyonlu liste değişimini tek başına doğrulamaz.

## v0.57.0-rc.1 · Onay beklerken kesinti

1. Donanımsız kontrol için Node 20+ ile proje klasöründe `node --test tests/practice.test.cjs tests/voice-session.test.cjs` çalıştır. Geçici izinler, saat ve ses girdileri test içinde simüle edilir. Tarayıcı ve gerçek cihaz gerekmez.
2. İkinci veya üçüncü turda yazıdan mikrofona dönerken onay beklenir. Bu aşamada izin veya bağlantı kaybolunca yalnız yazıyla devam seçeneği kalır. Yeniden bağlantı hiçbir yanıtı göndermez.
3. Yazıya geçildiğinde ilk yanıtlar kalmalı, 60 saniye ilk başlangıçtan sayılmalı. Durdur, Esc, görünürlük kaybı, süre sonu ve açık iptal devam hakkını kapatır. Açıkça yeni prova başlatmak ayrı bir karardır.

The silent disconnect example below exercises the older pending-input case. The new confirmation case uses simulated permissions in the automated tests.

## v0.56.0 · Bağlantı kesintisi / Connection loss

1. [Sesli sohbeti](web/talk.html) veya tek dosyalık sohbet örneğini aç. **3 turlu prova → Bu prova için süreleri göster → 2. turda bağlantı kesintisini dene · Mikrofonsuz** seç. İnterneti açık bırak.
2. Yaklaşık beş saniye bekle. Bir yanıt görmelisin. **Teknik raporu incele** altında `completed=1/3`, `turn=2`, `phase=closing` ve `result=offline` beklenir. İkinci girişin kapanışı beklenirken kesinti canlandırılır. Dinleme, ses çıkışı ve görev işlemi yoktur.
3. İkinci raporu da istiyorsan süre kutusunu yeniden işaretle. **Yazıyla devam et** seç. Önce **Özetle** yazıp Enter’a bas. Sıra atlanmamalı. Metni **Örnek ver** ile değiştir, Enter’a bas. Sonra **Özetle** yazıp Enter’a bas.
4. Üç ayrı yanıt ve `result=complete` beklenir. Teknik raporda yazdığın metin bulunmamalı. Simülasyonda **Mikrofonla sürdür** sunulmaz.
5. Yeni denemede yazı kutusuna bir ifade yazıp Esc ile çık. Bir başka denemede ilk başlatmadan itibaren 60 saniyeyi geçir. Her iki durumda kutu temizlenmeli, mikrofon kapalı kalmalı. [İsteğe bağlı Windows kontrolü](VOICE-CHECK.md)

In [Voice chat](web/talk.html), choose **EN → 3-turn practice → Show timings for this run → Simulate connection loss on turn 2 · No mic**. Leave the connection on. After about five seconds expect one reply and `phase=closing` with `result=offline`. Enable timings again, choose **Continue by typing** and try **Summarize** early. Replace it with **Give an example**, then submit **Summarize**. Expect three distinct replies, no mic prompt, and no transcript in the report. Repeat with Esc or wait for the original minute to end. The field should clear.

## v0.55.0 · Okumayı bırak ve yaz / Stop reading and type

1. [Sesli sohbet](web/talk.html) sayfasında **3 turlu prova → Bu prova için süreleri göster → Ses beklemesini dene · Mikrofonsuz → Bitiş bildirimi yok** seç. İlk yanıt görünene kadar bekle.
2. **Okumayı bırak ve yaz** seç. Yazı alanı odaklanmalı ve **Örnek ver** istemi görünmeli. Mikrofon izni ve ses çıkışı olmamalı.
3. Önce “Özetle” yaz ve Enter’a bas. İlk yanıt yerinde kalmalı, üçüncü tura atlanmamalı. Metni **Örnek ver** ile değiştirip gönder. Sonra **Özetle** yaz ve Enter’a bas.
4. Üç farklı yanıt bekle. **Teknik raporu incele** bölümünde `readout_skipped=1 | keyboard_from=2`, `completed=3/3` ve `result=complete` olmalı. Kalan turlarda sesle devam seçeneği bulunmaz.
5. **Başlangıç bildirimi yok** örneğiyle tekrarla. Bu kez geçişten sonra yarım bir ifade yazıp Esc tuşuna bas. Alan temizlenmeli ve yeni tur başlamamalı. Ayrı bir denemede ilk başlatmadan itibaren 60 saniyeyi geçir. Yeni süre tanınmamalı.

Bu seçim, ilk denemenin ilk iki görünür yanıtında, yerel okuma veya iki okuma bekleme örneği etkinse sunulur. **Durdur** ve Esc tam çıkıştır. Tarayıcının okuma hatasından sonraki **Yazıyla devam et** seçeneği ayrı bir akıştır. [İsteğe bağlı gerçek ses kontrolü](VOICE-CHECK.md)

In [Voice chat](web/talk.html), select **EN → 3-turn practice → Show timings for this run → Test readout delays · No mic → No end event**. After the first reply appears, choose **Stop reading and type**. Try **Summarize** too early. The prompt should still ask for **Give an example**. Submit that phrase, then **Summarize**. Expect three replies, no mic access and one report with `readout_skipped=1 | keyboard_from=2`. Repeat with **No start event** and press Esc while typing. Repeat with the original 60-second limit. No new input should start.

## v0.54.0 · Ses beklemesi / Readout delay

1. [Sesli sohbet](web/talk.html) sayfasında **3 turlu prova** seç. **Bu prova için süreleri göster** kutusunu işaretle.
2. **Ses beklemesini dene · Mikrofonsuz → Başlangıç bildirimi yok** seç. İlk yanıtı gördükten iki saniye sonra **Durdur** seç. Raporda “Okuma başlangıcı bildirilmedi” ve **Teknik raporu incele** altında `readout_start=unreported` bekle.
3. Süre kutusunu yeniden işaretle. Aynı bölümü açıp **Bitiş bildirimi yok** seç. İlk yanıtın ardından iki saniye bekle. Ekranda “Bitiş bekleniyor” görünürken Esc tuşuna bas. `readout_start=reported` ve `result=stopped` bekle.
4. Her iki örnek de sessizdir. Mikrofon, hoparlör ve izin sorgusu kullanılmaz. Ekranda tek yanıt kalır. Okuma bitmediği için raporda `completed=0/3` görünür. Yazılı devam veya yeniden dinleme başlamaz.
5. Ayrı bir denemede durdurmadan 60 saniye bekle. `result=timeout` bekle. Süreleri kapalı tutup tekrar denediğinde önceki rapor temizlenir ve yeni rapor oluşmaz. [Gerçek ses kontrolünü](VOICE-CHECK.md) ayrıca yap.

In [Voice chat](web/talk.html), select **EN → 3-turn practice → Show timings for this run → Test readout delays · No mic**. Choose **No start event** and stop two seconds after the first reply appears. Expect `readout_start=unreported`. Opt in again and use **No end event**. Wait for the simulated start, press Esc and expect `readout_start=reported`. Repeat without stopping for the 60-second deadline. In all cases expect one visible reply, zero finished turns and no mic prompt. A fresh run clears the previous report.

## v0.53.0 · İkinci yanıt ekranda / Keep the second reply

1. [Sesli sohbet](web/talk.html) sayfasında **3 turlu prova → Bu prova için süreleri göster → 2. yanıtta ses kesintisini dene · Mikrofonsuz** seç.
2. Yaklaşık altı saniye bekle. Ekranda iki yanıt, **Yazıyla devam et** ve sıradaki ifade “Özetle” olmalı. Ses veya mikrofon izni beklenmez.
3. **Teknik raporu incele** bölümünde `result=playback`, `completed=1/3` ve `retained_text=2/3` bekle. İkinci yanıtın metni görünür. Kesilen okuma tamamlanmış sayılmaz.
4. Süreleri tekrar işaretle ve **Yazıyla devam et** seç. Önce “Örnek ver” yazıp Enter’a bas. Yanıt sayısı ikide kalmalı. Metni “Özetle” ile değiştirip yeniden gönder. Üç ayrı yanıt ve `mode=keyboard`, `retry_from=3`, `completed=3/3` bekle.
5. Ayrı bir denemede kesintiden sonra Esc kullan. Devam seçeneği kapanmalı. Başka bir denemede başlangıçtan itibaren 60 saniye bekle. Eski olaylar yeni bir dinleme başlatmamalı.

In [Voice chat](web/talk.html), choose **EN → 3-turn practice → Show timings for this run → Simulate readout loss on reply 2 · No mic**. Check that the first two replies remain. Select timings again, choose **Continue by typing**, try **Give an example** and then **Summarize**. Only the latter adds a third reply. Repeat with Esc and with the original deadline. Keep real device observations separate.

## v0.52.0 · Yerel ses ve yazılı yanıt / Local voice and text

1. Boş bir deneme profilinde **BASLAT.cmd** ile paneli aç. Bu adımlarda mikrofonu açma. **Saat kaç** yazıp Enter’a bas. Saat ve tarih ekranda kalsın.
2. Üstteki hoparlör düğmesine Tab ile git. **Sesli yanıtlar** üzerinde Enter’a bas. Saat ve tarih değişmemeli. Uygun ses varsa yalnız “Sesli yanıt açık” duyulmalı. Düğmeye tekrar basıp kapat.
3. Ses bulunamadıysa yazmaya devam et. **Yerel ses hazır** görünürse kendiliğinden okuma başlamamalı. Düğmeye tekrar bas. Tarayıcı ses değişikliğini bildirmiyorsa düğmeyle yeniden kontrol edebilirsin. Ses paketi kurman gerekmez.
4. **Görev ekle Prova** yaz. Hoparlör düğmesini kullan. Taslak aynı kalmalı. **İptal** seç. Görev eklenmemeli. Yeni bir denemede yalnızca örnek kaydı onayla ve F5 ile tek kayıt kaldığını doğrula. Sonunda kendi örneğini kaldır.
5. EN seçip **What time is it** ve **Spoken replies** ile yeniden dene. Dil değişince okuma kapalı başlamalı. Sonucu tarayıcı sürümü, dil, görünen durum ve sesli tekrar sayısıyla bildir. Gerçek başlık veya ses kaydı paylaşma.

Yapay ses hatası ve zaman aşımı otomatik sınanır. Gerçek cihazında sorun oluşmadıysa hata denemesini yapılmış sayma. İki sekme, uyku ve üç tur kontrolleri ayrıca açık.

In a clean test profile, ask **What time is it**. Toggle **Spoken replies** with the keyboard. Keep the clock reply in view. A late voice may update the status but must never start playback by itself. Try **Add task Rehearsal**, toggle readout and cancel the review. Nothing should be saved. Confirm only a fresh example and reload to check that it was saved once. No microphone is needed.

## v0.51.0 · İki sekme ve gecikmiş uyarılar / Staggered reminders

1. Boş bir deneme profilinde **BASLAT.cmd** ile yerel paneli aç. Aynı adresi ikinci sekmede aç. İki sekmede aynı çalışma alanını kullan. Yalnızca örnek başlıklar gir. Mikrofon gerekmez.
2. Yerel okuma destekleniyorsa iki sekmede aç. İlk sekmede **45 saniye sonra su iç** yazıp onayla. İkinci sekmede kayıt görünmeli. Birinci sekmeyi odakta tut.
3. Uyarıyı gördükten sonra diğer sekmeye geçip geri dön. Kayıt her iki listede görünmeli. Uygun yerel ses varsa yalnızca odaktaki ilk sekmede bir kez duymayı bekle. Yenileme yapma.
4. İkinci denemede ilk sekmede **60 saniye sonra kısa mola** komutunu onayla. İkinci sekmede süre dolmadan yalnız bu örneği kaldırıp onayla. İlkine dön ve süreyi geçir. Kaldırılan başlık duyulmamalı. İki liste de güncel kalmalı.
5. İşlem sonunda deneme kayıtlarını kaldır ve sesi kapat. Tarayıcı, dil, sesin açık olduğu sekmeler, görünen kayıt sayısı ve kaç ses duyduğun yeterli. Kişisel kayıt veya ses dosyası paylaşma.

Geciken bir kayıt ile yeni bir kaydın aynı zamanlayıcı kontrolüne denk gelmesi milisaniyelere bağlıdır. Bu durum otomatik testte sabit saatle oluşturulur. Windows saatini değiştirme. Fiziksel uyku denemesi aşağıda ayrı anlatılır.

In a clean test profile, open two tabs in the same workspace. If a local voice is available, enable readout on both. Confirm **Remind me in 45 seconds to drink water** in the first tab. Keep it focused until the alert, then switch twice. Check both lists and count any repeated speech. In a separate run remove a test reminder from the second tab before it is due. Do not change the system clock. Report counts only.

## Filtre turunu devral / Take over the filter tour

1. Boş bir test profilinde **5 dakika sonra mola ver** yazıp yalnız bu örneği onayla. **Tümü (1)** seçili kalsın.
2. **Filtreleri tanıt** yazıp Enter’a bas. **1/3** görünürken sol ok tuşuna bas. **Duraklatıldı** görünmeli. Sekiz saniye bekle. Aynı düğme işaretli, komut kutusu odakta kalmalı.
3. **Devam et** yazıp Enter’a bas. Altı saniye fareyi hareket ettirme veya tuşa basma. **2/3** ve Zamanı gelen işaretini bekle. Seçili filtre hâlâ Tümü olmalı.
4. Fareyi hareket ettir. **Duraklatıldı** yazısını gör. **Durdur** yazıp Enter’a bas. **2/3** ve seçimin değişmediği bilgisi görünmeli. Ardından **Devam et** gönder. İşaret geri gelmemeli.
5. Tekrar başlat, bu kez **Yaklaşan** düğmesine bas. Tur kapanmalı. Elle yaptığın seçim değişmemeli. **Tümü** ile dön. Yeni bir turda Esc ve ayrı bir turda 60 saniyelik duraklama sınırını dene.
6. Son bir turu müdahale etmeden izle. 18 saniye civarında **3/3** görünmeli. Örnek kaydı kaldırmak istersen yalnızca bu deneme kaydını seç ve işlemi onayla.

Ses, görüntü veya gerçek başlık paylaşma. Tarayıcı sürümünü, dili, durduğun adımı, yanlış hedef, durdurma sonrası işlem ve yinelenen işlem sayılarını kaydet. Son üçü sıfır olmalı.

In a clean profile, confirm **Remind me in 5 minutes to take a break**. Send **Tour filters** and press an arrow key during step 1. Wait eight seconds. Send **Continue** and keep the pointer still for six seconds. At step 2 move the pointer, submit **Stop**, then **Continue**. Nothing should restart. Check the displayed progress, manual selection, Escape, a full uninterrupted tour and the one-minute limit separately. Share only the browser version, language, step and counters.

## Talimatı düzelt / Correct a guide

1. Boş bir tarayıcı deneme profilinde ana paneli aç. **5 dakika sonra mola ver** yaz ve örneği onayla. **Tümü (1)** seçili kalsın. Ses ve mikrofon gerekmez.
2. **Vazgeç, sadece Zamanı gelen düğmesini göster** ifadesini kopyala. **Yaklaşan düğmesini göster** yazıp Enter’a bas. 12 saniye içinde kopyaladığın düzeltmeyi yapıştır ve Enter’a bas.
3. Yalnız **Zamanı gelen (0)** işaretlenmeli. **Tümü (1)**, liste, odak ve son yanıt korunmalı. **Şimdi uygula** gönder. Filtre değişmemeli. Esc ile kapat.
4. Yeniden göster ve bu kez iki düğme içeren **Vazgeç, sadece Tümü ve Yaklaşan düğmesini göster** ifadesini gönder. İşaret kalkmalı. **Şimdi uygula** eski filtreyi seçmemeli.
5. Tek bir hedef için yeni **Zamanı gelen düğmesini göster** ve ardından **Şimdi uygula** gönder. Filtre seçilmeli. **Tümü** ile listeye dön. Yalnız deneme kaydını kaldırıp onayla.

In a clean profile, confirm **Remind me in 5 minutes to take a break**. Leave **All** selected. Copy **Cancel, just show the due reminders button**. Type **Show the upcoming button** and paste the correction as a separate command within 12 seconds. Check that only **Due** is marked. **Apply now** must have no effect. Try Escape, a correction with two targets and a fresh **Show the due button** followed by **Apply now**. Remove only your test reminder. Share only browser version, language and counts of wrong, repeated or post-dismissal actions.

## Gösterilen filtreyi seç / Apply the shown filter

1. Boş bir tarayıcı deneme profilinde ana paneli aç. **5 dakika sonra mola ver** yaz ve bu örneği onayla. **Tümü (1)** seçili kalsın.
2. **Yaklaşan hatırlatıcıların düğmesini göster** yaz ve Enter’a bas. **Yaklaşan** işaretlenmeli. Seçim aynı kalmalı.
3. 12 saniye içinde ayrı bir komut olarak **Şimdi uygula** yaz ve Enter’a bas. **Seçili · Yaklaşan (1)** görünmeli. Tekrar **Şimdi uygula** yaz. Yeni seçim yapılmamalı.
4. Elle **Tümü** seç. Yeniden göster, Esc ile kapat ve uygula. **Tümü (1)** korunmalı. Bir kez de 12 saniye bekleyip dene. Bir görev taslağı açıkken uygula komutunun taslağı onaylamadığını kontrol et. Yalnızca kendi deneme kaydını kaldır.
5. İsteğe bağlı ikinci sekme denemesinde iki sekmede de aynı yerel adresi ve boş test profilini kullan. İlk sekmede göster. İkinci sekmede son örnek kaydı kaldırıp onayla. İlkine dönüp **Şimdi uygula** yaz. Başka bir öğe seçilmemeli. Tarayıcı sürümü, dil ve hatalı seçim adedini bildir. Kişisel veri paylaşma.

Start with an empty test profile. Confirm **Remind me in 5 minutes to take a break**. Leave **All** selected. Type **Show the upcoming reminders button** and then **Apply now** within 12 seconds. Only **Upcoming (1)** should be selected. Try again without showing. Repeat with Escape, expiry, a pending draft and removal from a second tab. No fallback control should activate. Remove only test data.

## Filtreyi bul / Find a filter

1. Boş bir tarayıcı deneme profilinde **5 dakika sonra mola ver** yaz ve onayla. **Tümü (1)** seçili kalsın. Mikrofona veya ses düğmesine basma.
2. **Yaklaşan hatırlatıcıların düğmesini göster** yaz ve Enter’a bas. İmleç yazı kutusunda kalmalı. Yalnız **Yaklaşan** kesik çizgiyle işaretlenmeli. Açıklamayı oku. **Tümü (1)**, kayıt ve üstteki yanıt aynı kalmalı.
3. Esc’ye bas. İşaret ve açıklama kalkmalı. Tekrar gösterip 12 saniye bekle. İşaret kendiliğinden kalkmalı. Üçüncü denemede işaretliyken düğmeyi kendin tıkla. Yalnız bu tıklama filtreyi değiştirmeli.
4. **Tümü** seç. Deneme kaydını kaldırıp onayla. Yeniden komut verdiğinde başka bir düğmenin işaretlenmediğini kontrol et. Sürüm, tarayıcı, yanlış hedef, kapatma sonrası işlem ve tekrar sayılarını kaydet. Kişisel verileri paylaşma.

Use a fresh browser profile. Confirm **Remind me in 5 minutes to take a break**. Leave **All** selected. Type **Show the upcoming reminders button** and press Enter. Check the explanation, the single dashed outline, unchanged answer and input focus. Dismiss with Esc. Repeat and wait for expiry. Repeat and click the marked button yourself. Only that click should change the filter. Remove the test record and check that the missing control has no substitute.

## Filtreleri dene / Try the filters

1. Ayrı bir test profilinde ana paneli aç. **45 saniye sonra su iç** ve **5 dakika sonra mola ver** yazıp ayrı ayrı onayla.
2. İlk 45 saniye dolmadan **Yaklaşan (2)** seç. İki satırı görmelisin. **Zamanı gelen (0)** görünümünü Tab ve Enter ile de dene. Sonra **Yaklaşan** seç.
3. İlk uyarıdan sonra **Yaklaşan (1)** altında yalnız “mola ver” kalmalı. **Zamanı gelen (1)** ile “su iç” satırını bul. Kaldırma düğmesine bas, **İptal** seç. İki kayıt da korunmalı.
4. F5 sonrasında **Tümü (2)** seçili olmalı. Yalnızca deneme kayıtlarını tek tek kaldırıp onayla. Liste boşaldığında filtre düğmeleri kaybolur.

In an empty test profile, confirm **Remind me in 45 seconds to drink water** and **Remind me in 5 minutes to take a break** separately. Select **Upcoming (2)**, then wait for the first alert. Check **Due (1)** and **Upcoming (1)**. Cancel a dismissal and reload. **All (2)** should be selected. Check Tab, Enter and Space as well. Remove only the sample entries.

## Gecikmiş uyarılar / Catch up

1. Boş bir test profiliyle **BASLAT.cmd** üzerinden ana paneli aç. Önce **Görev ekle Prova** yaz, **Onayla** ve F5 ile kontrol et. Gerçek çalışma alanına örnek ekleme.
2. **60 saniye sonra su iç** ve **90 saniye sonra mola ver** komutlarını ayrı ayrı gönder ve onayla. İlk süre dolmadan başka bir sekmeye geç. Paneli açık bırak.
3. İkinci onaydan iki dakika sonra dön. **2 hatırlatıcının zamanı geldi** özeti ve **Hatırlatıcılar** altında iki işaretli satır beklenir. Dönüş sessizdir. Saati sor, tekrar sekme değiştir. Aynı özet tekrar çıkmamalı. F5 ile sayfayı baştan açarsan kayıtlar yeniden görünür.
4. İki sekmede aynı adresi aç. Yeni bir örneği süre dolmadan ikinci sekmeden kaldırıp onayla. İlkine dönünce kaldırılan kayıt uyarı vermemeli. Yeni bir görev taslağı açıkken süresi dolan başka bir uyarı, **İptal** sonrasındaki ilk zamanlayıcı turuna kadar beklemeli.
5. Bilgisayarın uykuya geçmesi uygunsa ilk iki hatırlatıcıyı farklı örneklerle tekrarla. Dönüşte kaydın görünüp görünmediğini, tarayıcı sürümünü ve süreyi yaz. Bu fiziksel deneme, sekme değişiminden ayrı değerlendirilir.

In a clean test profile, confirm **Remind me in 60 seconds to drink water** and **Remind me in 90 seconds to take a break**. Switch away before either is due. After two minutes, return and check for a silent summary and two marked rows. Ask for the time and switch back again. A new alert should wait for a pending review to close. Check cancellation from another tab and actual Windows sleep separately. Share timings and counts only.

## Sesli prova / Voice practice

**Yeni deneme.** **3 turlu prova → 2. turda izin kaybını dene · Mikrofonsuz → Yazıyla devam et** yolunu izle. “Örnek ver” ve “Özetle” yaz. Her birini Enter ile gönder. Önceki yanıt korunmalı. Tekrar dene ve yazarken Esc ile çık. [İzin ve cihaz kontrolleri](VOICE-CHECK.md).

**New exercise.** Select **3-turn practice → Simulate lost permission on turn 2 · No mic → Continue by typing**. Submit “Give an example” and “Summarize” with Enter. The first reply must remain. Repeat and press Esc while typing. Check that no pending text remains.

[Sesli sohbet](web/talk.html) içinde **3 turlu prova → Bu prova için süreleri göster → Mikrofonsuz dene** seç. Üç yanıtı bekle. **Teknik raporu incele** ile simülasyon sonucuna bak. **Raporu temizle** seç. Tekrar süreleri açıp prova ortasında Esc ile durdur. Son aşama ve tamamlanan tur sayısı görünmeli.

**3. turda kesintiyi dene · Mikrofonsuz** seç. İki yanıttan sonra Tab ile devam düğmesine gel veya odak zaten üzerindeyse Enter kullan. **Simülasyonu 3. turdan sürdür** ile yalnızca son yanıt eklenmeli. Yeni denemede beklerken Esc kullan. Devam düğmesi kapanmalı.

Choose **Simulate a turn 3 interruption · No mic**. Press Enter on **Resume simulation at turn 3**. Check that only the last reply is added. Repeat and press Esc while waiting. The retry should disappear.

Choose **3-turn practice → Show timings for this run → Simulate without mic**. Check all three replies and **Review technical report**. Clear it, opt in again and press Esc mid-run. Check the last stage and number of finished turns. Follow [separate device instructions](VOICE-CHECK.md) for a real microphone.

## Hatırlatıcı örneği / Reminder exercise

1. [Türkçe örneği](web/backup-demo.html#tr-times) aç veya görev örneğindeki **Hatırlatıcı örneği** düğmesini seç. Kayıtlar yapaydır. Bildirim gönderilmez.
2. Kutuyu boş bırak ve **Hatırlatıcıları ekle · 1** seç. Cihazda Prova 11.00 ve Kargo 14.00 görünmeli.
3. **Sıfırla** ile geri dön. **Bu hatırlatıcıyı da ekle** kutusunu işaretle. **Yeni** grubunu aç. Seçilen sayı 1 kalmalı. **Hatırlatıcıları ekle · 2** seçince Prova 10.00 da görünmeli.
4. **Sıfırla** seçince kutu boşalmalı. **Görev örneği** ile önceki çakışma alıştırmasına dön.

[English example](web/backup-demo.html#en-times) · Add without checking to keep the 11 am rehearsal and add a delivery at 2 pm. Reset, check the box, switch to New and confirm. Both rehearsal times and the delivery should appear. Reset clears the selection. No notifications or saved lists are used.

## Türkçe

İlk denemede hesap, mikrofon, API anahtarı ve kurulum gerekmez. Örnek görevlerle çalış. Deneme kayıtlı listeni okumaz veya değiştirmez.

**Başlatmak için** tek dosyalık denemeyi tarayıcıda aç. Kaynak kodu indirdiysen **Code → Download ZIP** ile aldığın arşivi tamamen ayıkla. [web/pilot.html](web/pilot.html) dosyasını aç. Ana panel çalışıyorsa alt kısımdaki **Deneme modu** bağlantısını da kullanabilirsin.

| Adım | Denenecek işlem | Beklenen sonuç |
| --- | --- | --- |
| 1 | **Önizle → İptal** seç. Sonra **Önizle → Onayla** ile tekrarla. | İptalden sonra liste boş kalır. Onaydan sonra tek görev görünür. |
| 2 | Yeni adı önizle ve onayla. | Önizlemede eski ve yeni ad, listede onaylanan ad görünür. |
| 3 | Görevi tamamlamayı önizle ve onayla. | Görev işaretlenir ve ilerleme %100 olur. |
| 4 | **Özeti göster** seç. | Bir görevden birinin tamamlandığı görünür. |

Hazır cümleyi değiştirebilirsin. Yanlış komutta **Örneği getir** seçeneğini kullan. **TR** ve **EN** arasında geçiş yapabilirsin. **Baştan başla** veya F5 denemeyi sıfırlar. Kalıcı görevler, ses, yedekler ve eklentiler için ana paneli kullan.

### Mikrofon kullanmadan iki komutu karşılaştır

**İki komutu karşılaştır** bölümünü aç. **Aynı görev** örneği 12 numarasını gösterir. İkinci cümledeki 12’yi 13 yap. Uygulama artık iki ifadeyi eşleştirmemeli. **Onay ve iptal** örneğini dene. Bekleyen taslak değişmemeli. Bu alandaki metinler rapora eklenmez.

### Kapalı günleri dene

[İş yükü örneğinde](web/work-demo.html#workload) **Çalışma takvimi → Ekle → Önizle** ile bugünü kapatmayı dene. Dört teslim görünmeli. İptal et ve sayıları kontrol et. Tekrar deneyip onayla. **Kapalı güne denk gelen** filtresinde dört iş görünmeli. Takvimdeki işaret ve önizleme hangi görevlerin etkilendiğini anlamana yardımcı oldu mu? F5 ile örneği sıfırla.

### Bir haftalık planı karşılaştır

[Çalışma günleri örneğini](web/work-demo.html#workdays) aç. **Taslak oluştur → Önizle** ile beş tarihi incele. **Atlanan kapalı günler** bölümünde çarşamba ve pazarın neden farklı göründüğünü kontrol et. **Düzenle** ile atlamayı kapat ve tekrar önizle. Yedi görevi görüp iptal et. Altı örnek görev hâlâ yerinde mi? Hangi tarihlerin kaydedileceği onaydan önce anlaşılır mıydı?

### Planın etkisini gör

[Plan yükü örneğini](web/work-demo.html#capacity) aç. Hazır cümleyle **Taslak oluştur → Önizle** seç. Yarın **3 → 4**, iki gün sonrası **2 → 3** olmalı. İlkinde günlük eşik, ikincisinde aynı dakikadaki hatırlatıcı uyarısı var. Eşiği 4 yap. **İlk uyarıya git** ikinci tarihe odaklanmalı. **İptal** sonrası dokuz görev kalmalı. Onaylarsan 16 görev görürsün. F5 ile dokuz örnek göreve dön. Örnek hatırlatıcı göndermez.

**Saat önerilerini dene.** Eşik 4 iken çakışan tarihte **10:15** seç. Çakışma sıfıra düşmeli. Diğer günlerdeki saatler korunmalı. **İlk saate dön** ile çakışmayı geri getir ve bu kez **09:45** seç. **Onayla ve ekle** öncesinde hiçbir seçim kaydedilmez.

### Üç değişikliği birlikte incele

[Saat örneğinde](web/work-demo.html#times) **Taslak oluştur → Önizle → İlk önerileri dene · 3** seç. Dört çakışmadan biri kalır. Özette ikinci tarihi seçip **İlk saate dön** ile geri al. Şimdi iki çakışma ve iki değişiklik görünmeli. **Tüm saatleri sıfırla** ile dört çakışmaya dön. **İptal** edince altı görev kalır. Tekrar dene ve **Onayla ve ekle** seç. 13 görev görmelisin. F5 ile altı göreve dönersin. Onaydan önce hangi gün aynı dakikaya ikinci bir hatırlatıcı ekleneceği anlaşılır mıydı?

### Görevi koruyarak çakışmayı gider

[Saat örneğini](web/work-demo.html#times) yeniden aç. **Taslak oluştur → Önizle → İlk önerileri dene · 3 → İlk uyarıya git** seç. Son çakışmada **Hatırlatıcıyı atla** seç. Yedi görev kalmalı ve yeni hatırlatıcı sayısı bir azalmalı. **Geri ekle · 10:00** ile uyarıyı geri getir. Yeniden atla ve onayla. Bugün saat 10:00 geçtiyse beş, henüz gelmediyse altı yeni hatırlatıcı ve toplam 13 görev beklenir. Deneme bildirim göndermez. Görevin korunduğu ve yalnızca yeni hatırlatıcının atlandığı anlaşılır mıydı?

### Kayıtlı görev için yeni bir saat seç

[Saat örneğini](web/work-demo.html#times) aç. **Devam ediyor** sütununda 4 numaralı **İletişim formunu düzenle** kartını bul. **Hatırlat** seç. Yarının tarihini koru ve 10:00 gir. **Önizle** ile çakışmayı gör. **10:15** önerisini seçip **İptal** et. Tekrar dene ve bu kez **Onayla ve ekle** seç. Altı görev kalmalı. Aynı kart için 10:15’i tekrar önizle. İkinci kaydı engelleyen uyarı görünmeli. F5 denemeyi sıfırlar.

### Hatırlatıcıyı yeniden planla

[Saat örneğinde](web/work-demo.html#times) **Hatırlatıcılar** düğmesine bas. 7 numaralı hatırlatıcının yarın 10:00:25 için ayarlandığını kontrol et. Tarihi koru ve 11:00 gir. **Önizle → İptal** ile vazgeç. Tekrar açınca eski saat görünmeli. Aynı değişikliği önizleyip **Değişikliği onayla** seç. **Saat değişikliğini geri al** ile eski zamanı incele. **Geri almayı onayla** ile 10:00:25 geri gelmeli. Altı görev aynı kalır. Örnek bildirim göndermez ve F5 ile sıfırlanır.

### Geri bildirim

- Bir adımda sorun çıkarsa sayfayı yenilemeden **Geri bildirim hazırla** düğmesine bas. Konu seç, metni incele ve istersen **TXT indir** seç. Dosyaya sürüm, dil, tamamlanan adım sayısı, aşama, işlem durumu ve konu yazılır.
- Görev adları, komutlar, hesap bilgileri, tarayıcı kimliği ve kayıtlar eklenmez. İndirme hiçbir şey göndermez.
- Sorunu paylaşmak istersen önce [açık bildirimlere](https://github.com/sbbilgili/jarvis-community/issues) bak. Aynı hata yoksa **New issue** ile yeniden üretme adımlarını, beklediğin ve gördüğün sonucu yaz. Paylaşım herkese açıktır. Kişisel veri, yedek ve ses kaydı ekleme.
- Uygulamanın gerçek bir işini kolaylaştırdığı veya zorlaştırdığı bir örnek varsa onu da anlatabilirsin. Başarılı her deneme için bildirim açmak gerekmez.

### Tek dosya oluşturma

Kaynak klasöründe Node.js 20 veya üstüyle `node checks/build-pilot.mjs` çalıştır. `dist` klasörüne yazılan Deneme HTML dosyası tek başına çalışır. Diğer örnekler arasında **IsYuku** da bulunur. [İş yükü denemesinde](web/work-demo.html#workload) “Tanıtım sayfasını yayımla” görevinde **Tarihi değiştir → Tarih öner** yolunu izle. İlk seçeneği önizleyip iptal et. Bugün dört görev kalmalı. Önerinin nedenini anladın mı? İptalden sonra ne olmasını bekledin?

**Komut** çevrimdışı bir JSON komut paketi oluşturur. **Hafiza** isteğe bağlı şifreli kaydı denemeni sağlar. **SesliSohbet** için önce **3 turlu prova → Mikrofonsuz dene** ile üç yanıtı kontrol et. Dikte ve yerel okuma da ayrı denenebilir. Tarayıcı sesi tanıma hizmetine gönderebilir. **Sohbet** çevrimdışı bir sunum planı örneği sunar. **Mikrofon** cihazdaki ses düzeyini ölçer. **SesTesti** konuşma tanımayı dener ve tarayıcı sesi bir tanıma hizmetine gönderebilir. Bu işlem paket kurulumu veya sunucu gerektirmez.

## English

Open the standalone HTML in a browser. Alternatively, extract the repository ZIP and open [web/pilot.html](web/pilot.html) locally or select **Try demo** at the bottom of the panel. Choose **EN**. No account, microphone or API key is needed.

1. Preview and cancel the sample task. Check that the list is empty. Preview it again and confirm.
2. Preview the rename. Confirm and verify the new name.
3. Complete the task and confirm. Progress should reach 100%.
4. Show the summary. You should see one of one complete.

Try your own phrasing or use **Use example**. Switching languages keeps your place. Restart or refresh to clear the in-memory demo. Use the main panel for persistent tasks, microphone, extensions and backups.

Expand **Compare two commands**. **Same task** shows task 12. Change 12 to 13 in the second phrase. The two commands should no longer match. **Confirm and cancel** should also prevent agreement without touching your draft. These samples do not use a microphone or appear in the report.

In the [Workload example](web/work-demo.html#en-workload), choose **Work calendar → Add → Preview** to close today. Expect four open deadlines. Cancel and check the counts. Repeat and confirm. **On closed days** should list four tasks. Was it clear which dates stayed unchanged? Refresh to reset.

Open the [working days example](web/work-demo.html#en-workdays). Choose **Create draft → Preview**. Inspect the five planned dates and expand **Skipped closed days**. Why were Wednesday and Sunday skipped? Edit, uncheck the option and preview seven tasks. Cancel and check that the six sample tasks remain. Could you tell which dates would be saved before confirming?

### Check the impact of a plan

Open the [workload preview](web/work-demo.html#en-capacity). Choose **Create draft → Preview**. Tomorrow shows **3 → 4** and the following day shows **2 → 3**. Raise the threshold to 4. **Go to first warning** should now focus the same-minute reminder on the second date. Cancel to keep nine tasks or approve to see 16. Reload to reset to nine. The example delivers no reminders.

**Try time suggestions.** With the threshold at 4 pick **10:15** on the conflicting date. The conflict count should fall to zero. All other times stay unchanged. Choose **Restore original time**, then **09:45**. The choices are pending until you select **Confirm and add**.

### Review three changes together

In the [time review example](web/work-demo.html#en-times), select **Create draft → Preview → Try first suggestions · 3**. Of four conflicts, one remains. Choose the second comparison and **Restore original time**. Two conflicts and two changes remain. **Reset all times** brings back four conflicts. Cancel to keep six tasks. Repeat and confirm to see 13. Reload to return to six. Before approval, was it clear which date would receive a second reminder in the same minute?

### Keep the task while resolving a conflict

Reload the [time review example](web/work-demo.html#en-times). Choose **Create draft → Preview → Try first suggestions · 3 → Go to first warning**. Select **Skip reminder** on the remaining conflict. Expect seven tasks and one fewer new reminder. **Restore · 10:00** should bring back the warning. Skip again and approve. Expect 13 tasks total and six new reminders before 10:00 today, five at or after 10:00. The example sends no notifications. Could you tell that only the new reminder would be skipped?

### Pick a time for a saved task

Open the [time example](web/work-demo.html#en-times). On task 4, **Edit the contact form**, choose **Remind**. Keep tomorrow’s date and enter 10:00. Select **Preview**, choose **10:15** and cancel. Repeat and choose **Confirm and add**. There should still be six tasks. Preview 10:15 again for the same card. Expect a duplicate warning and no approval button. Reload to reset.

### Reschedule and undo

In the [time example](web/work-demo.html#en-times), open **Reminders**. Select reminder 7, due tomorrow at 10:00:25. Enter 11:00, preview and cancel. Reopen to check the old time. Repeat and choose **Confirm change**. Select **Undo time change**, check the original seconds and choose **Confirm undo**. The six tasks stay intact. This demo never delivers alerts and resets on reload.

If you get stuck, choose **Prepare feedback** before refreshing. Select a topic, review the report, then optionally download it. It contains only version, language, completion count, stage, status and topic. Nothing is sent automatically.

To report a reproducible issue, check [existing issues](https://github.com/sbbilgili/jarvis-community/issues) first. Summarize the steps and expected and actual results. Issues are public. Never share personal data, task backups or recordings.

Run `node checks/build-pilot.mjs` with Node 20+ to produce a self-contained, offline HTML file in `dist`. The build also produces **IsYuku**. In the [Workload example](web/work-demo.html#en-workload), find “Publish the landing page” and choose **Change date → Suggest dates**. Preview the first option and cancel. Four tasks should remain due today. Was the reason for the suggestion clear? What did you expect after cancelling?

**Komut** builds a bilingual JSON command pack offline. **Hafiza** exercises optional encrypted saves. **SesliSohbet** supports editable dictation and local readout. Try **3-turn practice → Simulate without mic** first. The browser may send audio to a speech service. **Sohbet** demonstrates follow-up questions with an offline presentation template. **Mikrofon** measures input locally. **SesTesti** checks speech recognition and the browser may send audio to a provider.
