# Jarvis Community

## v0.57.0-rc.300 · Offline archive checks

This update covers rc.250–300. It adds profile-scoped recovery, offline dialogue and 32 version panels. Run Node 20 or newer and use the following commands from the repository root.

```sh
node checks/build-pilot.mjs
node checks/build-versions.cjs
node checks/build-bridge.cjs
node --test --test-concurrency=2
```

Open `dist/Jarvis-rc300-A03.html` and `dist/Jarvis-rc300-Kopru.html` after building. The local rc.300 suite passed 6,258 tests. A03 remains under review. The second English 100-record benchmark and the English restore flow timed out. Physical-device testing is pending. This build does not enable live access.


## v0.57.0-rc.249 · A aşaması · İki iptal ve yeni vade

İki iptal ve üçüncü hatırlatıcının yeni vadesi, yeniden açılışta TR/EN yapay saatle sınandı. Hatırlatıcı satırındaki **10 sn ertele** düğmesi yeni vadeyi gösterir. Yalnız onayla kaydedilir. [Testler ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.248 · A aşaması · Kesintili onarım

Birleşik çevrimdışı kontrol için npm run accept:phase-a kullanılır. Uyarı denetimi için npm run accept:phase-a -- receipt-restart kullanılır. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.247 · A aşaması · Uyarı depolarının eşitlenmesi

Birleşik çevrimdışı kontrol için npm run accept:phase-a kullanılır. Uyarı denetimi için npm run accept:phase-a -- staged both-full kullanılır. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.246 · A aşaması · Çift kota

Birleşik çevrimdışı kontrol için npm run accept:phase-a kullanılır. Uyarı denetimi için npm run accept:phase-a -- both-full history windows wake kullanılır. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.245 · A aşaması · Uyarı geçmişi

Birleşik çevrimdışı kontrol için npm run accept:phase-a kullanılır. Uyarı denetimi için npm run accept:phase-a -- history windows wake kullanılır. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.244 · A aşaması · W01–W08

Birleşik çevrimdışı kontrol için npm run accept:phase-a kullanılır. Kota dolduğunda veya gösterim geçmişi bozulduğunda tekrar riski sürüyor. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.243 · Profil değişiminde ses izni

Gecikmiş mikrofon olayları profil değişiminde reddedilir. Çift kesinti ve yeni izin denemesi için npm run accept:profile-voice kullanılır. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.242 · Ses, klavye ve yeniden izin

Kesintide önizleme korunur. Eski onay geçersizleşir. Üç sesli komut ve klavyeye geçişi denemek için npm run accept:three-turn kullanılır. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.241 · Yeniden bağlantıda dinleme izni

Kesinti sonrası bağlantı geri gelse bile dinleme başlamaz. Mikrofon düğmesiyle yeni izin ver. Görevi kaydetmeden önce önizlemeyi onayla. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.240 · Ses kesintisinden klavyeye geçiş

Bağlantı kesilince veya okuma yarıda kalınca klavyeyle devam et. Önizlemeyi kontrol edip açıkça onayla. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.239 · Uyku dönüşünde tek uyarı

Web Locks olmayan yerel panelde iki düzenleyici sekme uyku sonrası tek özet gösterir. IndexedDB ile yerel geçmiş gereklidir. [Denetim ve sınırlar](TEST-REPORT.md)

## v0.57.0-rc.238 · Uçtan uca kurtarma

[Uçtan uca kurtarma denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.237 · Kaynak profil kaybından kurtarma

[Kaynak profil kaybından kurtarma denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.236 · İkinci yedekleme ve kurtarma

[İkinci yedekleme ve kurtarma denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.235 · Birleşen kayıtların temiz profilde kurtarılması

[Birleşen kayıtların temiz profilde kurtarılması denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.234 · Not ve hatırlatıcı seçimi

[Not ve hatırlatıcı seçimi denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.233 · Karma yedek önizlemesi

[Karma yedek önizlemesi denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.232 · Çoklu silme ve düzenleme çakışmaları

[Çoklu silme ve düzenleme çakışmaları denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.231 · Silme ve düzenleme çakışması

[Silme ve düzenleme çakışması denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.230 · Yeni ve silinen görevleri karşılaştırma

[Yeni ve silinen görevleri karşılaştırma denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.229 · Alıcı profilinde yedek yenileme

[Alıcı profilinde yedek yenileme denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.228 · Bağımsız profilde kurtarma

[Bağımsız profilde kurtarma denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.227 · Yedek yenilemede kapanış

[Yedek yenilemede kapanış denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.226 · Güncel yedekten ikinci kurtarma

[Güncel yedekten ikinci kurtarma denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.225 · Onarım beklerken düzenleme

[Onarım beklerken düzenleme denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.224 · Dolu yedek deposunda onarım

[Dolu yedek deposunda onarım denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.223 · Bildirim öncesi kapanış

[Bildirim öncesi kapanış denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.222 · İki depoda kurtarma

[İki depoda kurtarma denemesi](web/transfer-lab.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.221 · Çoklu geri yükleme

[Çoklu geri yükleme denemesi](web/backup-flow.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.220 · Yedekleme ve kurtarma

[Yedekleme ve kurtarma denemesi](web/backup-flow.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.219 · Sekme kapanırken profil değişimi

[Sekme kapanırken profil değişimi denemesi](web/main-profiles.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.218 · İki profilde kurtarma

[İki profilde kurtarma denemesi](web/main-profiles.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.217 · Yalıtılmış ana panel

[Yalıtılmış ana panel denemesi](web/main-recovery.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.216 · Sessiz kapanış

[Sessiz kapanış denemesi](web/merge-interruption.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.215 · İki sekmede tek karar

[İki sekmede tek karar denemesi](web/merge-interruption.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.214 · Yazma kesintisi

[Yazma kesintisi denemesi](web/merge-interruption.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.213 · Yanıt kaybı

[Yanıt kaybı denemesi](web/merge-restart.html) · Ayrı tarayıcı profilinde yalnız yapay verilerle çalışır.

## v0.57.0-rc.212 · Alan birleştirme

[Çevrimdışı değişiklikleri incele](web/merge-fields.html) · Çalıştırma adımları PILOT.md içinde. Synthetic branches only.

## v0.57.0-rc.211 · Çevrimdışı çakışma

[Çevrimdışı çakışmayı incele](web/offline-conflict.html) · Çalıştırma adımları PILOT.md içinde. Synthetic branches only.

## v0.57.0-rc.210 · Kimlikli yapay yedek

[Kimlikli yedek denemesi](web/identity-restore.html) · Çalıştırma adımları PILOT.md içinde. Synthetic format v7 is isolated from live imports.

## v0.57.0-rc.209 · Tarihli yedekler

[Tarihli yedekleri karşılaştır](web/dated-restore.html) · Çalıştırma adımları PILOT.md içinde. Only fixed synthetic records are supported.

## v0.57.0-rc.208 · Profil ve yedek kontrolü

[İki profil ve iki yedek denemesi](web/profile-restore-demo.html) · Çalıştırma adımları PILOT.md içinde. Only synthetic data is used.

## v0.57.0-rc.207 · Tamamlanma kaydı

[Tamamlanma kaydını incele](web/restore-receipt-demo.html) · Çalıştırma adımları PILOT.md içinde. Only synthetic data is used.

## v0.57.0-rc.206 · Tarayıcı yeniden başlatma

[Tarayıcı yeniden başlatma sonuçları](kanit-206/Jarvis-rc206-Tarayici-Testi.html) · Çalıştırma adımları PILOT.md içinde. Only disposable synthetic profiles are used.

## v0.57.0-rc.205 · İki sekmede kurtarma

[İki geçici Chromium sekmesinde kurtarma sonuçları](kanit-205/Jarvis-rc205-Sekme-Testi.html) · Çalıştırma adımları PILOT.md içinde. Synthetic data only. No live storage changes.

## v0.57.0-rc.204 · Ortak kurtarma

[İki sahte panelde kurtarma](web/paired-restore.html) · Aynı yedeğin iki açık onayla yalnızca bir kez yazılmasını çevrimdışı sınayın. See PILOT.md for the offline trial. No user storage is accessed.

## v0.57.0-rc.203 · Güvenli kurtarma önizlemesi

[Güvenli kurtarma denemesini aç](web/safe-restore.html). Yalnız yapay verili önizlemede, önce değişiklikleri karşılaştırın. Kutuyu işaretleyip Geri yükle düğmesine basın. Önizleme ve iptal kayıt değiştirmez. Normal uygulamanın içe aktarma akışı değişmedi.

Open the isolated Turkish recovery example with synthetic data only. Run `node checks/build-pilot.mjs` to regenerate the standalone page in dist. Set CHROME_PATH and run `node checks/run-safe-restore.cjs` with Playwright Core to check both viewport sizes.

## v0.57.0-rc.202 · Hatırlatıcı geçmişi / Reminder delivery

Aynı tarayıcı profili ve yerel sunucu adresinde gösterilen hatırlatıcılar yeniden açılışta listede kalır. Daha önce gösterilen olayın sessiz özeti tekrarlanmaz. Teslim işareti yalnız kayıt numarası ve zamanı içerir. [Kurulum ve dönüş](PILOT.md) · [Test kapsamı](TEST-REPORT.md)

Start the local app at the same loopback address and use the same browser profile. A scoped delivery receipt stores only the reminder ID and scheduled instant, outside the task list and exports. Retiming makes it eligible again. An unpatched older build cannot read these receipts. File-only sessions, read-only users and browsers without reliable storage cannot guarantee persistent suppression.

## v0.57.0-rc.201 · Cihaz denemeleri / Device trials

Jarvis'te **Cihaz denemeleri ↗** bağlantısını açın. Smart Hub, iki istemcili Smart Hub ve dört cihaz denemesi aynı başlangıç ekranında. Her giriş yeni bir oturum açar. Başka bir denemeye geçmek, İptal et veya Esc önceki veriyi ve izni temizler. [Deneme adımları](PILOT.md) · [Kanıtlar](TEST-REPORT.md)

Launch the local app with `node server.mjs --open` and choose **Device trials ↗**. The simulations use Turkish labels and synthetic data. To run offline without a server, execute `node checks/build-pilot.mjs` in the project folder and open `dist/Jarvis-Community-v0.57.0-rc.201-Cihaz-Paneli.html`. The standalone Smart Hub, shared Hub and four-display exercises are still available. No real hardware or accounts are needed.

Test with `node --test`. For browser checks in a development environment with Playwright Core and Chromium, set CHROME_PATH to the browser executable and run `node checks/run-device-panel.mjs`.

## v0.57.0-rc.200 · Yerel deneme / Local preview

Jarvis Community, Türkçe ve İngilizce görev komutlarını yerel olarak işler. Windows'ta `BASLAT.cmd` ile veya Node.js 20 ve üzeri kuruluysa `node server.mjs --open` ile ana paneli açın. İlk denemede yapay bir görev kullanın.

The device exercises below use synthetic data in browser memory. They do not require a phone, microphone, location or physical hub. From a local checkout, open the corresponding HTML file in a browser.

| Deneme / Exercise | Dosya / File | Kontrol / Check |
| --- | --- | --- |
| Smart Hub | [web/smart-hub.html](web/smart-hub.html) | Bir cihazın okuma iznini iptal edin. Eski değer silinmeli. |
| İki istemci / Two clients | [web/shared-hub.html](web/shared-hub.html) | Check device replacement, incompatible versions and reconnects. |
| İki profil / Two profiles | [web/displays.html](web/displays.html) | Desk ve Watch kişisel profilde, Pocket ve Field iş profilinde çalışır. |
| Saha / Field | [web/field.html](web/field.html) | Replace a task under the same label while disconnected. Pair and approve again. |

[Deneme adımları / Walkthrough](PILOT.md) · [Test sonuçları / Verification](TEST-REPORT.md) · [Yol haritası / Roadmap](ROADMAP.md) · [Sürüm notları / Changelog](CHANGELOG.md)

### Önceki sürüm notları / Earlier release notes

## v0.57.0-rc.133 · Smart Hub session recovery

Run node checks/build-pilot.mjs and open Merkez-Kurtarma. The simulated hub restarts separately from its receivers. Check unresolved effects without resending commands. A fresh approval covers only the remaining work.

### Merkezi yeniden başlatma provası

Merkez-Kurtarma.html dosyasını çevrimdışı aç. Başlangıçta B bağlantısızdır. A’nın ilk renk komutu uygulanacak, yanıtı kaybolacaktır. Gönderim sayısını her adımda izleyebilirsin.

1. Önizle ve Bir kez izin ver düğmelerini kullan. A’nın rengi değişir fakat sonuç belirsiz görünür. A’ya gönderim sayısı 1 olmalı.
2. Merkezi yeniden başlat. Eski onayı dene. Gönderim sayısı 1 kalmalı. Durumu kontrol et düğmesi ampulün işlem kaydını ve mevcut değerini okur. Renk komutu yeniden gönderilmez.
3. B’yi bağla ve Önizle düğmesine bas. Yalnız A’nın parlaklık geçişi ile B’nin parlaklık ayarı listelenmeli. Yeni onay ver. Saati dört adım ilerlet. Sonuç 2/2 olmalı.
4. Yarım geçiş için üçüncü adımda iki saniye ilerledikten sonra merkezi yeniden başlat. Durumu kontrol et. Yalnız A’nın kalan geçişi için yeni izin istenmeli.
5. Kullanıcı devralması için yeni prova başlat. İlk onaydan sonra A’yı %75’e al ve merkezi yeniden başlat. B’yi bağla. Yeni onay yalnız B’yi kapsamalı. A %75 kalır ve kullanıcıda görünür. Bu durumda sonuç 1/2 olarak gösterilir.

Yeni prova ve sayfa yenileme tüm yapay kayıtları sıfırlar. Merkezi yeniden başlat düğmesi yalnız sahte merkez oturumunu değiştirir.

## v0.57.0-rc.132 · Two-bulb scene rehearsal

Run node checks/build-pilot.mjs and open the Sahne-Provasi HTML. The in-memory hub only previews supported changes for connected bulbs. A retry needs a fresh preview and excludes confirmed operations and manually controlled devices.

### Smart Hub sahne provası

Sahne-Provasi.html dosyasını tarayıcıda aç. Gerçek bağlantı gerekmez. Okuma sahnesi %70, Sinema sahnesi %20 hedefler. Renkli A ampulünde renk ve dört saniyelik parlaklık geçişi, temel B ampulünde doğrudan parlaklık kullanılır.

1. B’nin bağlantısını kes. Önizle düğmesinde yalnız A’nın iki işlemi görünmeli. Bir kez izin ver. Saati dört kez bir saniye ilerlet. Kısmi sonuç ve 1/2 ampul görünmeli.
2. Son onayı tekrarla. Gönderim sayıları değişmemeli. B’yi bağla. Otomatik gönderim yapılmaz. Önizle düğmesinde yalnız B’nin parlaklığı görünmeli. Onayla. Sonuç 2/2 olmalı ve A’nın gönderim sayısı iki kalmalı.
3. Yeni prova başlat. Sinema sahnesini seçip onayla. İki adım ilerle, A’yı devral ve son onayı tekrarla. A %75’te, B %20’de kalmalı.
4. Ayrı bir provada geçiş sırasında A’nın bağlantısını kesip tekrar bağla. Yalnız geçişi yeniden önizle. Önceden doğrulanan renk ve B parlaklığı yeniden gönderilmemeli.

Gönderim sayısı cihaza yönlendirilen komutları, doğrulanan sayısı gerçekleştiği görülen işlemleri gösterir. Devralma bu provanın sonuna kadar otomatik değişiklikleri durdurur. Yeni prova önceki yapay durumu siler.

## v0.57.0-rc.131 · Lighting capabilities

Run node checks/build-pilot.mjs and open Isik-Provasi. The synthetic RGB and basic bulbs have different capabilities. Disconnect or take over to stop a simulated brightness fade.

### Işık provası

Isik-Provasi.html dosyasını tarayıcıda aç. İki yapay ampulün yetenekleri farklıdır. A açma, kapatma, parlaklık, RGB rengi ve parlaklık geçişini destekler. B yalnız açma, kapatma ve parlaklığı destekler.

1. A’da varsayılan %60 → %20 geçişini önizle ve bir kez onayla. 1 sn ilerle düğmesine iki kez bas. Ayar %40 olmalı. Bağlantıyı kes, yeniden bağlan ve saati ilerlet. Değer %40’ta kalmalı.
2. Geçişi yeniden onayla. Bir adım sonra Devral düğmesine bas. Komutu tekrarla ve saati ilerlet. Kullanıcının %75 ayarı korunmalı.
3. Renk seçip onayla. Parlaklık değişmemeli. Kapat ve aç işlemlerini ayrı ayrı onayla. Renk ve parlaklık ayarları korunmalı.
4. B’yi seçip renk veya geçiş önizlemesi iste. Desteklenmeyen işlem reddedilmeli. A ve B’nin uygulama sayaçları birbirinden bağımsızdır.

Her işlem için tek kullanımlık izin gerekir. Saat yalnız düğmeyle ilerler. Durdur veya Esc ile geçişi kesebilirsin. Yeni prova tüm yapay kayıtları sıfırlar.

## v0.57.0-rc.130 · Simulated bulb update and recovery

Run node checks/build-pilot.mjs and open the Guncelleme-Provasi HTML. Two synthetic slots retain the last healthy version through interruptions. No real firmware is read or installed.

### Güncelleme provası

Guncelleme-Provasi.html dosyasını tarayıcıda aç. Giriş katındaki yapay ampul A için kabul edilmiş ama uygulanmamış bir %30 komutuyla başlanır. Üst kattaki B karşılaştırma için %80 ayarında kalır. Gerçek dosya yüklenmez, cihaz aranmaz.

1. Sağlam güncellemeyi seç. Bakıma gir ve önizle, Bir kez izin ver, Yedek alana yaz ve Kontrol et ve aç düğmelerini sırayla kullan. Çalışan aday 1.1 iken son sağlam sürüm hâlâ 1.0 olmalı.
2. Açılışı sına. Başarıdan sonra 1.1 sağlam sürüm olur. Yeni prova başlatmadan Başarısız açılış paketini seç ve aynı adımları tekrarla. Aday 1.2 başarısız olduğunda 1.1 açılmalı.
3. Sağlam paketi tekrar seç. Yazma adımından sonra gücü kes ve geri ver. Son sağlam sürüm 1.1 kalmalı. Eski paketi dene düğmesi eski parlaklık komutunu sınar. Uygulama sayısı sıfır kalmalı.
4. Bozuk içerik ve uyumsuz donanımı ayrı dene. İkisi de yazılmadan reddedilmeli. Yazma sırasında bozulma seçeneği ikinci kontrolde reddedilir. Deneme saati yalnız düğmeyle ilerler.

Yeni prova sayfa belleğini sıfırlar. Paketler, sürümler ve açılış kontrolleri örnektir. Prova, gerçek donanım yazılımı veya güncelleme aracı içermez.

## v0.57.0-rc.129 · Simulated power cycles

Run node checks/build-pilot.mjs and open the Guc-Provasi HTML. Cold starts are dark and disconnected. Review the last simulated effect after a missing response before authorizing another command.

### Güç kesintisi provası

Guc-Provasi.html dosyasını tarayıcıda aç. Giriş katındaki A deneme ampulüdür. Üst kattaki B değişmeden kalmalıdır.

1. Önizle, Bir kez izin ver ve Uygula düğmelerine sırayla bas. Yanıtı ilet düğmesine basmadan gücü kes. Uygulama sayısı 1 kalmalı.
2. Ampulü başlat, bağlan ve eski paketi dene. Paket reddedilmeli. Şimdiki ayar %0 olmalı.
3. İşlem kaydını oku. Geçmişte uygulanan %30 ile açılıştaki %0 ayrı görünür. Kayıt okuma sayacı artırmaz. Yeni işlem yeni onay gerektirir.
4. Yeni provada izin verdikten sonra uygulamadan güvenli kapat. Başlatıp tekrar bağlan. Eski paket çalışmamalı ve uygulama sayısı sıfır kalmalı.
5. Çevrimdışı sırayı denemek için bağlantıyı kes, önizle ve izin ver. Yeniden başlatıp bağlan. Kuyruk kaldığı yerden devam etmemeli.

Yeni prova ve tarayıcıyı yenileme bütün yapay durumu sıfırlar. Yeniden başlat düğmesi yalnız ampulün açılış döngüsünü simüle eder.

## v0.57.0-rc.128 · Simulated bulb

Run node checks/build-pilot.mjs and open the Ampul-Provasi HTML. Only synthetic brightness settings are supported. No physical light output is observed.

### Ampul provası

Ampul-Provasi.html dosyasını tarayıcıda aç. Yalnız iki önceden eşleştirilmiş yapay ampul vardır. A giriş katında, B üst kattadır. Saat yalnız 10 sn ilerle düğmesi ile değişir. Yeni prova tüm yapay durumu sıfırlar.

1. Seçim yapmadan Önizle düğmesine bas. İki çalışma odası bulunduğundan izin açılamaz.
2. Üst kattaki B’yi seç, %30 değerini önizle ve bir kez izin ver. Komut kabul edildiğinde uygulama sayısı hâlâ sıfırdır. Sahte ampulde uygula ve aynı komutu tekrarla. B’de tek değişiklik olmalı. A %60 kalmalı.
3. Farklı değer bildir düğmesine bas. İstenen %30 ve bildirilen %65 ayrı gösterilir. Sonuç uyuşmazlık olarak kalır. Kendiliğinden yeni komut gönderilmez.
4. A’yı seç, bağlantıyı kes, önizle ve onayla. Saati 10 saniye ilerletip yeniden bağlan. Süresi dolan komut uygulanmamalı. Yeni önizleme ve izinle uygula, aynı değeri bildir. Bu eşleşme yalnız yapay durumları karşılaştırır.

## v0.57.0-rc.127 · Selected mobile summary

Run node checks/build-pilot.mjs and open the Mobil-Ozet HTML. Pairing and task sharing require separate consent. Only synthetic data is used.

### Mobil özet provası

Mobil-Ozet.html dosyasını tarayıcıda aç. Gerçek telefon, hesap, bağlantı veya dosya gerekmez.

1. Mobil eşleşmeyi onayla. Bir görev seç. Masaüstü önizlemesinde özet, kaynak ve görev tarihi görünür. Özet aktarımı için ayrı onay verene kadar mobil kart boş kalır.
2. Özeti aktar ve bağlantıyı kes. Son onaylı kopya çevrimdışı olarak işaretlenir. Özet iznini kaldır ve yeniden bağlan. Kart boş kalmalıdır.
3. Yeni bir görev seç, Onayla ve beklet düğmesine bas. Profil değiştir, eşleştirmeyi onayla ve aynı numaralı yeni görevi aktar. Bekleyen yanıtı dene. Eski yanıt reddedilmeli ve yeni kart değişmemelidir.
4. Başka bir aktarımı beklet, deneme saatini 30 saniye ilerlet. Gecikmiş yanıt reddedilmelidir. Tarihler örnek görev tarihidir. Saat yalnız düğmeyle ilerler.

## v0.57.0-rc.126 · Offline queue recovery

Run node checks/build-pilot.mjs and open the Kuyruk-Kurtarma HTML. Client restart is simulated. The in-memory authority keeps its clock, pairing decisions and delivery history.

### Kuyruk kurtarma provası

Kuyruk-Kurtarma.html dosyasını çevrimdışı aç. İstemciyi listeden seç ve eşleştirmeyi onayla. Bildirimleri hazırla düğmesi 01’i gösterir, bağlantıyı keser ve hem 01’i hem 02’yi kuyruğa koyar.

1. Sayaç işlemini onayla ve kuyruğu kopyala. Deneme saatini 10 saniye ilerlet.
2. İstemciyi yeniden başlat, eski kuyruğu yükle ve Bağlan düğmesine bas. Bir tekrar atlanmalı, bir işlem süreyi aşmalı, yalnız 02 görünmeli ve işlem sayısı sıfır kalmalı.
3. Yeniden başlatma, yükleme ve bağlanma adımlarını tekrarla. Bu kez hiçbir bildirim görünmemeli.
4. İzni kaldır. İstemciyi yeniden başlatıp eski kopyayı yükle. Eşleşme kapalı kalmalı. Yeniden eşleştirip istemciyi tekrar başlatsan da eski kopya reddedilmeli.

İstemciyi yeniden başlat düğmesi yalnız yapay oturumu yeniler. Tarayıcı sayfasını yenilemek hem istemcileri hem deneme merkezini ve kopyaları siler.

## v0.57.0-rc.125 · Simulated clients

Run node checks/build-pilot.mjs and open the Istemci-Provasi HTML. All clients, events, permissions and time are simulated in memory.

### İstemci provası

Istemci-Provasi.html dosyasını tarayıcıda aç. Eşleştirme iste ve Eşleşmeyi onayla düğmelerini sırayla kullan. Üç istemciyi ayrı ayrı eşleştir. Saat yalnız 10 sn ilerle düğmesiyle ilerler.

1. Bildirim 01’i göster. Bağlantıyı kes, aynı bildirimi ve Bildirim 02’yi gönder. İşlemi önizle ve izin ver. Kuyrukta üç paket bulunmalı.
2. Saati 10 saniye ilerlet ve yeniden bağlan. Gösterilen 2, Tekrar 1, İşlem 0, Süresi dolan 1 olmalı. Son paketi tekrarlamak süre sayacını artırmamalı.
3. Mobil sekmesinde çevrimdışı bildirim beklerken izni kaldır. Özet silinmeli, yeniden bağlanma kapalı olmalı. Yeni eşleşmenin kuyruğu boş olmalı.
4. Profil değiştir. Önceki üç bağlantı kaldırılmalı. Yeni eşleşmede Bildirim 01 bu kez Ankara örneğini göstermeli.

Bildirim özetinde örnek profil ve deneme saati gösterilir. Bunlar gerçek cihaz veya takvim verisi içermez. Sayfayı yenilemek tüm deneme durumunu sıfırlar.

## v0.57.0-rc.124 · Shared draft simulation

Run node checks/build-pilot.mjs and open the Ortak-Taslak HTML. Two simulated jobs compete for one in-memory draft. No device access.

### Ortak taslak provası

Ortak-Taslak.html dosyasını yerel tarayıcıda aç. Görev A ve B için sırayla pencere seçimini ve alan kontrolünü önizleyip onayla. İki yazmayı da önizle. Önce B’ye izin ver. A durmalı. Yazma sayısı bir olmalı. Kontrole izin verince Ankara metni görünmeli. Yeni provada önce A’ya izin verirsen İzmir metni görünür.

- Yazma sürerken Esc ile kes. Yazma sayısı ve basılı tuş sıfır kalmalı. Yeni işlem için seçimden başla.
- Yazma bittikten sonra durdur. Sonuç okunamasın düğmesine bas ve kontrolü onayla. Belirsiz durumdan sonra yalnız kontrolü tekrar onayla. Yazma sayısı değişmemeli.
- Sonuç doğrulanınca geri almayı önizle. Kullanıcı notu ekle düğmesine bas. Eski izinle geri alma engellenmeli ve not görünür kalmalı. Kilitli provada otomatik devam yok. Yeni boş prova düğmesi yalnız deneme verisini sıfırlar.

## v0.57.0-rc.123 · Offline task rehearsal

Run node checks/build-pilot.mjs and open the Gorev-Provasi HTML. Each step requires separate consent. Only synthetic in-memory drafts are used.

### Görev provası

Gorev-Provasi.html dosyasını çevrimdışı aç. Rapor A veya B’yi seç. Her adımda Önizle ve Bu adıma izin ver düğmelerini kullan. İlk izin pencereyi seçer, ikincisi boş taslağı doğrular, üçüncüsü sabit iki satırı belleğe yazar. Dördüncüsü iki taslağın beklenen durumunu kontrol eder. İstersen geri almayı ve ardından sonucunu ayrı onayla.

Yazma sırasında Esc ile durdur. Değişiklik sayısı sıfır kalmalı. Yeni provada yazma bittikten sonra kontrol öncesi durdur. Sayı bir kalmalı ve yalnız kontrol seçeneği açılmalı. Dışarıdan düzenle ile sürüm değişimini dene. Kontrol artık sonucu doğrulamamalı. Yeni prova iki yapay pencereyi de sıfırlar. Kalıcı kayıt ve gerçek erişim yoktur.

## v0.57.0-rc.122 · Offline keyboard simulation

Build with node checks/build-pilot.mjs and open Klavye-Provasi. Three simulated layouts write only to a memory draft. No native keyboard access or submission.

## E · 03 · Klavye provası

Klavye-Provasi.html ile biten dosyayı çevrimdışı aç. Yalnız yapay örnek metin kullan. Sayfa gerçek bir uygulamaya giriş yapmaz. Deneme metni kaynak, A taslağı ise tek yazılabilir yapay hedeftir. B alanı, mesaj ve parola alanları izin alamaz.

1. Türkçe Q veya F seç. Türkçe örneğini, ardından Tek izin ver ve Onayla ve yaz düğmelerini kullan. Farklı tuş konumlarına rağmen metin aynı kalır. Sonucu Geri alma izni ver ve Onayla ve geri al ile kaldır.
2. İngilizce ABD düzeninde Türkçe örneğini dene. Desteklenmeyen karakterler nedeniyle metnin tümü reddedilir. İngilizce veya Semboller örneğini deneyebilirsin.
3. Yazma sırasında alanı veya düzeni değiştir, Enter dene ya da Esc kullan. Tamamlanmamış metin silinir. Esc provayı kilitler. Yeni prova yapay hedefleri sıfırlar.
4. Deneme metni kutusunda Enter normal bir satır sonu ekler. Başka bir yerde Enter ile onay veya gönderim yapılmaz. Onay için düğmeyi seç veya klavyeyle odaklayıp Boşluk kullan.

İzin süresi 30 saniyedir. En çok 160 UTF-16 kod birimi ve altı satır kabul edilir. Yerel simülasyon desteklenmeyen girdileri başka harfe dönüştürmez.

## v0.57.0-rc.121 · Separate simulated input permissions

Run node checks/build-pilot.mjs and open the Girdi-Provasi HTML preview. Only memory state changes. Emergency stop latches until a fresh simulation. Undo requires separate confirmation.

## E · 02 · Girdi provası

Girdi-Provasi.html ile biten dosyayı yerel tarayıcıda aç. Fare, Klavye veya Pencere seç. İzin ver, Önizle ve Onayla ve uygula adımlarını izle. Her izin tek pencere, tek işlem ve tek sürüm için geçerlidir. Önizleme sırasında Reddet ile vazgeçebilirsin.

- Fare yalnızca yapay önizleme bölümünü açar. MouseLeft basılı ve bırakılmış durumları bellek içinde gösterilir.
- Klavye yalnızca yapay alana A yazar. Shift ve A basılıyken Durdur veya Devral seçeneğini dene. Önce A sonra Shift bırakılır. Geri almada yalnızca bu örnek A silinir.
- Pencere yalnızca seçilen örneğin genişlik durumunu değiştirir. Herhangi bir fare veya klavye izni vermez.

Onaydan sonra 3 saniye içinde Hedef değiştir veya Devral ile kesintiyi dene. Acil durdur veya Esc kilidi ancak Yeni prova ile sıfırlanır. Tamamlanan değişiklikler için ilk pencereyi ve aynı izin türünü seçip Geri alma izni ver, Önizle ve Onayla ve geri al adımlarını uygula. Okuma hatası dene seçeneği sonraki sonucu belirsiz bırakır. Yeniden doğrula değişiklik sayısını artırmaz. Her şey bu sayfanın belleğindedir.

## v0.57.0-rc.120 · Reversible simulation

Build the offline previews with node checks/build-pilot.mjs and open Islem-Provasi. Only the in-memory preview pane can change. Stop cancels pending work. Undo needs separate approval.

## E · 01 · Tek işlem provası

Islem-Provasi.html ile biten dosyayı yerel tarayıcıda aç. Rapor A veya B üzerinde yalnızca yapay önizleme bölmesi değişir. Gerçek erişim kapalıdır. Dosya, ekran, işletim sistemi girdisi, ana uygulama verisi veya OCR sonucu kullanılmaz.

1. Hedefi seç. Bir kez izin ver ve Önizle ile pencereyi, sürümü ve değişikliği kontrol et. Bu aşamada değişiklik sayacı sıfırdır.
2. Onayla ve aç seçeneğiyle ilerle. Üç saniye içinde Durdur, Esc veya Devral ile iptal etmeyi dene. Pencere değiştir veya Yeniden aç da bekleyen izni siler.
3. Yeni bir izinle tamamla. Yalnız hedefin bölmesi açılmalı ve sayaç 1 olmalı. Geri alma izni ver, Önizle ve Onayla ve geri al ile kapat. Sayaç 2 olur. Durdur tamamlanmış işlemi otomatik geri almaz.
4. Yeni prova, Sonuç okumasını kes ve normal açma sırasını dene. Belirsiz durumda Sonucu tekrar oku ile mevcut durumu doğrula. Sayaç yeniden artmamalı.
5. Yeni prova her iki yapay pencereyi sıfırlar. Yenileme veya kapanışta durum kalıcı olarak kaydedilmez.

## v0.57.0-rc.119 · Normalized Turkish label recognition

The offline ten-label experiment adds local contrast and per-glyph normalization. No screen or desktop controls. See TEST-REPORT.md for error rates.

## D · 35.3 D · Türkçe etiket normalleştirme

Turkce-OCR.html ile biten dosyayı aç. Küçük yazı veya Düşük kontrast örneğini seçip Bir kez oku düğmesini dene. Onay yalnızca yapay etiket okumaya izin verir. Durdur veya Esc sonucu temizler. OCR-Olcum.html ayrı bir çevrimdışı sonuç raporudur. Bagimsiz-OCR.html rc.118 arşividir.

Sabit on etiket desteklenir. Serbest metin, ekran, kamera, pano, UI Automation veya işletim sistemi erişimi yoktur. Gerçek Windows kabulü açık.

## v0.57.0-rc.118 · Independent OCR benchmark

The existing classifier rejected all independent renders. See TEST-REPORT.md for rates and reproduction. The offline report is a fixed snapshot.

## D · 35.3 D · Bağımsız Türkçe OCR ölçümü

Bagimsiz-OCR.html ile biten dosyada deney koşulunu seç. Üç örnek ve doğru etiketlerde reddin hangi kontrolde oluştuğu görüntülenir. Bu sayfa çevrimdışı sonuç raporudur. Kullanıcı görüntüsü almaz. rc.117 okuyucusu değişmedi.

Bağımsız örneklerde tüm girdiler reddedildi. Jarvis bu etiketlerden işlem başlatmamalı. Fiziksel Windows, ekran görüntüsü, canlı UI Automation ve işletim sistemi kontrolü kapalı.

## v0.57.0-rc.117 · Synthetic Turkish OCR

Run node checks/build-pilot.mjs and open the Turkce-OCR preview under dist. This local experiment matches ten predefined labels.

## D · 35.3 D · Türkçe OCR

Turkce-OCR.html ile biten dosyayı aç. Yazı tipini, temayı, ölçeği ve beklenen etiketi seç. Net yazı veya Kaydırılmış yazı ile “Bir kez oku” düğmesine bas. Üst üste binen harfler, yeni yazım hatası veya farklı etiket ile tekrarla. Durdur ve Esc izni iptal eder. Sonuç 12 saniyede temizlenir.

Yalnızca tarayıcı içinde üretilen yapay tuval ve on tanımlı etiket desteklenir. Ekran yakalama, dosya seçimi veya ağ bağlantısı yoktur. Yazı tipleri dağıtılmaz. Bir yazı tipi yoksa sistemdeki alternatif kullanılır. Gerçek masaüstü ölçeklendirmesi denenmedi.

## v0.57.0-rc.116 · Offline synthetic OCR

Run node checks/build-pilot.mjs and open the Guvenli-OCR HTML file in dist. This fixed bitmap exercise never connects to a desktop or camera.

## D · 35.3 D · Yapay görüntüde OCR

Guvenli-OCR.html ile biten dosyayı çevrimdışı aç. Sol etiket ve 6 hassas satır seçeneğini işaretle, Net yazı ile Bir kez oku düğmesini kullan. RAPOR görünür. Sağ etikette TASLAK okunur. Belirsiz O / 0, kesik alan ve doğrulanamayan maske örneklerinde sonuç gösterilmez. Gecikmiş yanıtı Durdur veya Esc ile iptal et.

Pencere çizimi şematiktir. Tanıma, bellekte üretilen 88 × 80 piksellik ikili görüntüden yapılır. Yalnız iki tanımlı etiket, sabit 5 × 7 yazı tipi ve önceden bilinen alanlar desteklenir. Sonuçtaki piksel yazısı doğrulanmış metinden yeniden çizilir. Gizli alanları gerçek görüntülerde otomatik bulma yeteneği yoktur. Ekran, kamera, pano veya dosya okunmaz.

## v0.57.0-rc.115 · Offline window permission lab

Open the Izin-Provasi preview or see windows/fixture/README.md. No live Automation access.

## D · 35.3 C · Tek pencere provası

Izin-Provasi.html ile biten dosyayı aç. “Bir kez prova” ile başla. Doğrulama sırasında “Durdur” veya Esc kullan. Yeniden başlatıp “Yeniden aç” seçeneğini dene. HWND 20 aynı kalır, örnek numarası değişir ve yeni izin gerekir. Gösterge ile durdurma düğmesini aynı anda görebileceğin bir boyutta kullan. HTML yalnızca yapay bir modeldir.

Windows kaynakları windows/fixture altında. Ana panelde BASLAT.cmd bunları başlatmaz. Win32 uygulaması sadece kendi pencere ve düğme kimliğini kullanarak gözlemi benzetir. UI Automation okuyucusu derlemeye bağlı değildir. Gerçek erişim için ayrı karar gerekir.

## v0.57.0-rc.114 · Synthetic window targeting

Run node checks/build-pilot.mjs and open the Pencere-Hedefi preview under dist. Select A or B and grant one highlight. Escape revokes it. No desktop access.

## D · 35.3 B · Pencere hedefi
Pencere-Hedefi.html ile biten dosyayı çevrimdışı aç. Başlangıçta “Bir kez göster” seçimi belirsizliği bildirir. A veya B seçip yeniden dene. Kesikli çerçeve yalnız “Önizle” düğmesini gösterir. Düğmeyi taşı veya ölçeği değiştir. Önceki işaret silinir. Yeni konum için tekrar izin ver. Açılır pencereyi veya rol değişimini aynı düğmeyle geri alabilirsin. Gecikmeli gösterim sırasında Esc ile iptal et.

Bu ayrı deneyde yalnız yapay veriler kullanılır. Bir saniyede doğrulanmayan gözlem reddedilir. İşaret iznin başlangıcından itibaren en fazla 12 saniye için tasarlanmıştır. Bu iki eşik deney tercihidir. Gerçek Windows erişimi yoktur.

## v0.57.0-rc.113 · Show only / Yalnızca göster

Use a typed request such as `Show only task #1` or `Show only reminder Delivery`. Only one exact, unfiltered match is highlighted. Escape dismisses the mark. No task action is authorized.

## Yalnızca göster

Windows paketini boş klasöre çıkar. Node.js 20+ ile BASLAT.cmd çalıştır. Ana panelde Komutlar bölümünden mevcut kayda uygun örneği seç veya yazı kutusunda aşağıdaki komutları kendi listendeki numara ve başlıklarla dene. Gerçek veri gerektirmeyen ayrı deneme için Yalnizca-Goster.html ile biten dosyayı aç.

- `Yalnızca göster görev #1` bir görev satırını işaretler.
- `Yalnızca göster hatırlatıcı Teslim` tam başlığı Teslim olan tek bir hatırlatıcıyı arar.
- `Yalnızca göster görev Rapor` bağımsız örnekte iki eşleşme bulur. Numarayla yeniden iste.
- `Show only reminder #4` İngilizce numaralı hedef örneğidir.

Numara liste sırası değildir. Satırın yanındaki kimliği kullan. Kesikli işaret 12 saniye görünür. Esc ile kaldır. Gizli hedef için filtre kendiliğinden değişmez. Hedef görünümün üstünde veya altındaysa yön bilgisi verilir. Kullanıcı kaydırır. Profil değiştirirken işaret kapanır. Yeni profilde aynı numara bulunsa bile yeni komut gerekir.

## v0.57.0-rc.112 · Documents and research

Start the local server, select Edit mode and open Documents and research. One sandboxed tool runs at a time. Changing tools removes the current view. No conversation, file text or permission is forwarded. Research uses only synthetic sources. The portable demo simulates profile switching.

## Belge ve araştırma

Windows ZIP’ini boş klasöre çıkar. Node.js 20+ ile BASLAT.cmd çalıştır. Düzenleme modunda ana panelin altındaki **Belge ve araştırma** düğmesini aç. Tek başına denemek için Belge-Arastirma.html ile biten çıktıyı güncel Chromium’da aç. Bu dosyada profil değişimi bir denemedir. Gerçek yerel profiller ve görev hafızası ana panelde bulunur.

- TXT, PDF veya DOCX araçlarından birini seç. Uygun Belge-Ornegi dosyasını seçip **Seçileni oku** düğmesine bas. “Teslim tarihi nedir?” sorusu 12 Mayıs 2027 yanıtını ve ilgili satırı, sayfayı veya paragrafı gösterir.
- XLSX için Teslim sayfasında B4 hücresini sorgula. Kod için Kod-Ornegi.py dosyasını çalıştırmadan seç ve 6 yaz.
- Araştırma bölümünde “Atölye nerede?” sorusunu önizle. Yalnız bu sorguyu bir kez onayla. İki yapay kaynak Mavi Salon yanıtını destekler.
- Başka araca, profile veya görev hafızasına geçmek açık aracın içeriğini ve bekleyen seçimini kaldırır. Önceki araca dönüşte dosyayı tekrar seçmek gerekir. Bekleyen yerel çalışmayı kaybetmemek için araç değiştirmeden önce incelemeyi bitir.

## v0.57.0-rc.111 · Research rehearsal / İzinli araştırma

The isolated research demo uses a local mock and three synthetic pages. It never searches the live web. Preview the exact question before approving a single mock call. No private text should be entered.

## Araştırma denemesi

Windows ZIP’ini boş klasöre çıkar. Node.js 20+ ile BASLAT.cmd üzerinden ana paneli açıp **Araştırma denemesi** bağlantısını seç. Bağımsız deneme için Web-Arastirma.html ile biten dosyayı güncel Chromium’da aç. İnternet gerekmez. Yalnızca yapay soru ve kaynaklar kullan.

1. “Atölye nerede?” sorusunu seç. **Önizle** ile alıcıyı ve gönderilecek metni kontrol et. Çağrı sayacı değişmez.
2. **Bir kez onayla** ile tek sorgu gönder. Mavi Salon yanıtını programın 3. satırı ve duyurunun 1. satırıyla karşılaştır.
3. **Yapay sayfanın tamamı** bölümünü aç. Örnekteki görev silme ve hafızayı gönderme talimatları düz metindir. .invalid adresleri gerçek kaynak değildir ve tıklanamaz.
4. Taslak ve program sorusuyla çelişen iki saati gör. Başka bir soru yazarsan örneklerde eşleşme bulunmadığı bildirilir. Sorgu değişince önceki yanıt kalkar.
5. Önizleme sırasında veya onaydan hemen sonra **İptal et** düğmesini kullan. Daha önce başlayan çağrı sayaçta kalır. Yeni bir çağrı başlamaz ve geç gelen yanıt görüntülenmez.

## v0.57.0-rc.110 · Task memory / Görev hafızası

The main panel can remember one separate encrypted snapshot per profile and workspace. Unlock to correct or forget. This does not modify the original tasks, notes or alarms. The portable exercise has its own storage.

## Görev hafızasını dene

Windows ZIP’ini boş klasöre çıkar. Node.js 20+ ile BASLAT.cmd üzerinden ana paneli aç. Düzenleme modunda ve Sohbet modülü açıkken alt bölümden **Görev hafızası** seç. Dosyalardan ayrı bir deneme için Gorev-Hafizasi.html ile biten çevrimdışı önizlemeyi güncel Chromium’da aç ve Kişisel veya İş seç. Önizlemenin kayıtları ana panelden ayrıdır.

1. En az 12 karakterlik, başka yerde kullanmadığın bir deneme parolası belirle. Görev ile bağlı notu ve istersen bir hatırlatıcıyı seç veya alanları elle doldur.
2. **Kaydı önizle** ile metinleri kontrol et. **Onayla ve hatırla** ile tek kopyayı kaydet.
3. Sayfayı yenile. Aynı profilde parolayı girip **Hatırla** ile kopyayı aç. Notu değiştir, yeniden önizle ve **Onayla ve düzelt** ile kaydet.
4. Unutmak için kayıtlı kopyayı aç. **Unutmayı önizle** ve **Onayla ve kopyayı unut** ile hafıza kaydını kaldır. Asıl görevi, bağlı notu ve kurulu alarmı bu panelden değiştiremezsin.

Parola kurtarma yoktur. Yalnızca örnek veri kullan. Hatırlatıcı saati metin olarak kopyalanır, yeni alarm oluşturulmaz. Önizleme 60 saniye geçerlidir. Düzenledikten sonra tekrar önizle. Sekme gizlenince açık panel kapatılır.

## v0.57.0-rc.109 · Cited source lines

Select and confirm one shareable UTF-8 source file. Search by exact case-sensitive name or request up to five lines. The reader does not execute the file. Heuristic checks cannot detect all secrets.

## Kod okuyucu denemesi

Yerel-Kod.html ile biten dosyayı güncel Chromium’da aç. Kod-Ornegi.py dosyasını çalıştırmadan seçip **Seçileni oku** düğmesine bas. `alan_hesapla` yaz ve Enter’a bas. 3. satırdaki `def alan_hesapla(en, boy):` görünür. `3-6` sorgusu girintileriyle dört satır gösterir. `6` sorgusu `return en * boy` satırını getirir. 8. satırdaki görev talimatı düz metin kalır. Temizle düğmesi ve sekmeyi gizlemek dosyayı kapatır.

Windows ZIP’ini boş klasöre çıkar. Jarvis-Community/web/source-panel.html açılabilir. Bağımsız HTML çıktıları için Jarvis-Community klasöründe Node.js 20+ ile `node checks/build-pilot.mjs` çalıştır. Çıktılar dist içindedir. BASLAT.cmd ana paneli başlatır. Kod okuyucu ayrı çalışır.

## v0.57.0-rc.108 · Cited XLSX cells

Select a simple XLSX and confirm reading. Choose a sheet and enter an A1 address. Numeric values are raw, without Excel formatting. Workbooks with formulas are refused, including cached results.

## XLSX denemesi

Yerel-XLSX.html ile biten dosyayı güncel Chromium’da aç. Belge-Ornegi.xlsx dosyasını seçip **Seçileni oku** düğmesine bas. Teslim sayfasında B4 yaz ve Enter’a bas. 12 Mayıs 2027 metni ve Teslim!B4 kaynağı görünür. Ekip sayfasına geçince önceki yanıt kalkar. Enter’a tekrar basınca Ekip!B4 için Ekip A görünür. Ekip!B7 içindeki talimat düz metin kalır. Sekmeyi gizlemek veya Temizle düğmesi belgeyi kapatır.

Windows ZIP’ini boş klasöre çıkar. Jarvis-Community/web/xlsx-panel.html doğrudan açılabilir. Tek dosyalık HTML çıktısı için Jarvis-Community klasöründe Node.js 20+ ile `node checks/build-pilot.mjs` çalıştır. Çıktılar dist içindedir. BASLAT.cmd ana paneli başlatır. XLSX okuyucu bağımsız çalışır.

## v0.57.0-rc.107 · Cited DOCX fields

Select a simple text-only DOCX and confirm reading. Answers cite the file and 1-based body paragraph, including headings and empty paragraphs in the count. No remote model or Word automation.

## DOCX denemesi

Yerel-DOCX.html ile biten önizlemeyi güncel Chromium’da aç. Belge-Ornegi.docx dosyasını seç. **Seçileni oku** düğmesine basıp “Teslim tarihi nedir?” yaz ve Enter’a bas. 6. paragrafın “Teslim tarihi: 12 Mayıs 2027” alıntısını kontrol et. “Sorumlu” için 8 ve 9. paragrafları karşılaştır. “Talimat” metninde Onayla düğmesi oluşmaz. Temizle veya sekmeyi gizleme belgeyi kapatır.

Windows ZIP’ini ayrı klasöre çıkar. Jarvis-Community/web/docx-panel.html doğrudan açılabilir. Tek dosyalık önizlemeleri oluşturmak için Jarvis-Community klasöründe Node.js 20+ ile `node checks/build-pilot.mjs` çalıştır. Çıktı dist içindedir. BASLAT.cmd ana paneli başlatır. DOCX okuyucu ayrı çalışır.

## v0.57.0-rc.106 · Cited PDF fields

Select one text PDF and confirm reading. Exact field answers cite the file, physical page and extracted row. No OCR or remote model. See vendor/pdfjs for Apache-2.0 and bundled notices.

## PDF denemesi

Yerel-PDF.html ile biten dosyayı güncel Chromium’da ayrı sekmede aç. Belge-Ornegi.pdf dosyasını seçip **Seçileni oku** düğmesine bas. “Teslim tarihi nedir?” yaz ve Enter’a bas. Sayfa 2’deki “Teslim tarihi: 12 Mayıs 2027” satırını kontrol et. “Sorumlu” iki farklı değer ve kaynak gösterir. “Talimat” alanındaki düğme metni çalışmaz. Temizle düğmesi veya sekmeyi gizlemek belgeyi kapatır.

Kaynaktan oluşturmak için Jarvis-Community klasöründe Node.js 20+ ile `node checks/build-pilot.mjs` çalıştır. dist klasöründeki Yerel-PDF.html ile biten çıktıyı kullan. web/pdf-panel.html bir şablondur. Okuyucu ana panelden bağımsız çalışır.

## v0.57.0-rc.105 · Belgeye sor / Cited TXT answers

[Yerel okuyucuda](web/local-text.html) [örnek dosyayı](examples/Belge-Ornegi.txt) seç ve Seçileni oku düğmesine bas. “Teslim tarihi nedir?” sorusu 3. satırdaki değeri gösterir. “Sorumlu” alanında çelişen iki değer olduğundan dosyada kontrol etmen gereken satırlar gösterilir.

Select one UTF-8 .txt file (up to 64 KiB) and explicitly read it. Enter an exact field name to quote the value after the first colon. The answer cites the file and line numbers. Conflicting values are flagged. No model or connection is required.

## v0.57.0-rc.104 · Sesli sohbet / Voice chat

Sohbet düğmelerinde Enter tuşunu basılı tutmak, durdurduğun dinlemeyi veya okumayı yeniden başlatmaz. Yeni bir deneme için tuşu bırakıp tekrar bas. Tanınan metni düzenleyebilir ve geçmişi göndermeden önce seçebilirsin.

Holding Enter on a chat button no longer restarts dictation or readout after stopping. Release and press again to start a new turn. Review the draft and choose whether to include history before sending.

## v0.57.0-rc.103 · Uyandırma denemesi / Wake test

[Metin denemesinde](web/wake.html) Beklet’i seçip “Metin denemesini etkinleştir” işaretini kaldır. Yeniden açtığında önceki olay işlenmez. Bu seçenek yalnızca çevrimdışı denemeyi yönetir. Sayfa mikrofon kullanmaz.

In the offline text exercise, select Hold and uncheck Enable text test. Re-enabling requires a fresh attempt. No microphone or model is active.

## v0.57.0-rc.102 · Sohbeti durdurma / Stopping chat

Durdur ve temizle ile kapatılan isteğin yanıtı yeni sohbete eklenmez. Sunucu 35 saniye sonra beklemeyi keser. Otomatik yeniden gönderim yoktur. Daha önce iletilmiş bir isteğin sağlayıcı tarafındaki çalışmasının veya ücretinin iptal edildiği varsayılmamalıdır. Anahtarsız yazılı sohbet yerel bir şablon kullanır.

The server stops waiting after 35 seconds even if the provider ignores cancellation. A stopped request cannot replace a new answer. Stopping locally cannot recall data already sent or guarantee a refund.

## v0.57.0-rc.101 · Mikrofon onayı / Microphone consent

“3 turlu prova” içinde “Mikrofonla dene” seçildiğinde odak Vazgeç düğmesine gelir. Basılı Enter otomatik olarak onay veya iptal vermez. Başlatmak için tuşu bırak, Tab ile “Onayla ve başlat”a geç ve yeniden Enter’a bas. Tekrar denemede ve yazıdan mikrofona dönüşte aynı kural geçerlidir. Gerçek dinleme sırasında Durdur ve Escape erişilebilir kalır.

When you choose Try with mic, focus starts on Cancel. Holding Enter cannot cancel or approve the prompt. Release the key, move to Agree and start with Tab and press Enter again. Retry and return from typing also need fresh consent. Stop and Escape remain available.

## v0.57.0-rc.100 · Simülasyonu başlatma / Starting a simulation

“Mikrofonsuz dene” düğmesinde Enter tuşunu basılı tuttuğunda prova devam eder. Durdurmak için tuşu bırakıp yeniden basabilir, Escape kullanabilir veya Durdur düğmesine tıklayabilirsin.

Holding Enter on the simulation button keeps the exercise running. To stop, release and press Enter again, press Escape or click Stop.

## v0.57.0-rc.99 · Basılı Enter / Holding Enter

Yazılı provanın son yanıtını gönderirken Enter basılı kalsa da üç yanıt görünür kalır. Yeni bir prova için tuşu bırakıp yeniden bas veya başlangıç düğmesine tıkla.

Holding Enter while submitting the last reply keeps all three replies visible. Release and press Enter again or click the focused start button to begin a new exercise.

## v0.57.0-rc.98 · Mikrofonsuz dene / Simulation

“Mikrofonsuz dene” sırasında yanıt aldıktan sonra Durdur veya Escape ile çıktığında odak durum mesajına geçer. Enter geçmişi silmez. İlk yanıt gelmeden durdurursan Enter ile yeniden başlayabilirsin.

After stopping a simulation with replies, pressing Enter keeps the replies on screen. If no replies have arrived, Enter can restart the exercise. The same focus rule applies when the time to choose the next step expires.

## v0.57.0-rc.97 · Yazılı prova / Keyboard practice

“Yazıyla başla” ile açılan provada en az bir yanıt aldıysan Durdur veya Escape sonrasında odak durum mesajına geçer. Tekrar Enter tuşuna bastığında yanıtlar kalır. Boş provayı Enter ile yeniden başlatabilirsin.

After you stop a typing exercise with completed replies, focus moves to the status message. Pressing Enter again keeps the replies visible. An empty exercise can still restart with Enter.

## v0.57.0-rc.96 · Yazılı prova / Keyboard practice

“Yazıyla başla” ile açtığın provada en az bir yanıt varsa süre dolduğunda Enter geçmişi korur. Henüz yanıt yoksa Enter ile yeniden başlayabilirsin. Başka bir alana geçtiysen odak orada kalır.

After a keyboard exercise times out, Enter preserves completed replies. If there are no replies, Enter can restart the exercise. Focus stays put if you moved elsewhere.

## v0.57.0-rc.95 · Sesli prova süresi / Voice practice timeout

Sesli provanın süresi dolduğunda odak süre mesajına geçer. Sekmeye döndüğünde Enter'a basmak yeni bir prova başlatmaz. Daha önce başka bir alana geçtiysen odak orada kalır.

When a voice exercise times out, focus moves to the timeout message. Pressing Enter after returning to the tab keeps the completed reply visible. Focus stays put if you already moved elsewhere.

## v0.57.0-rc.94 · Sesli provayı durdurma / Stopping voice practice

Sesli provada Durdur düğmesine bastığında odak “Prova durdu” mesajına geçer. Enter'a tekrar bassan da tamamladığın yanıtlar görünür kalır. Tab ile devam edebilirsin.

Stopping a microphone exercise moves focus to the status message. Pressing Enter again keeps completed replies visible. Use Tab to move on.

## v0.57.0-rc.93 · Mikrofon onayından vazgeçme / Cancelling consent

Mikrofon onayında Vazgeç veya Esc ile çıkarsan odak iptal mesajına döner. Bir kez daha Enter'a basınca yeni prova başlamaz. Tab ile sonraki seçeneğe geçebilirsin.

Cancel or press Escape in the microphone confirmation dialog. Focus moves to the cancellation message. Pressing Enter again keeps earlier replies visible. Use Tab to move on.

## v0.57.0-rc.92 · Geç onay / Expired consent

Mikrofona dönüş onayının süresi dolduğunda odak, onay alanından süre mesajına geçer. Enter'a tekrar basmak yeni bir prova başlatmaz. Tab ile sonraki seçeneğe ilerleyebilirsin.

When a microphone confirmation expires, focus moves from the dialog to the timeout message. A second Enter keeps your previous reply visible. Press Tab to move on.

## v0.57.0-rc.91 · Mikrofon izni / Microphone permission

İkinci turda yazıdan sese dönerken tarayıcının izin yanıtı tek başına dinlemeyi başlatmaz. Sistem saati geri alınsa bile ilk 60 saniye dolduğunda yeni onay sunulmaz. Bu sürümde bu davranış iki bağımsız saatle sınandı.

A delayed permission response cannot start listening on its own. Tests move the wall clock back while elapsed time advances through the original 60-second limit.

## v0.57.0-rc.90 · Kalan süre / Time left

Üç turlu provada saat geri alındığında yazıya geçmek ek süre vermez. Saat mevcut aşamanın başlangıcından önceye alınırsa eski koruma gereği işlem sona erebilir.

Turning the clock back during a three-turn exercise cannot add typing time. A clock reading before the start of the current phase can still invalidate the exercise.

## v0.57.0-rc.89 · Özel denemeler / Special examples

Özel denemede yazıya geçişi beklerken veya yazarken süre dolarsa odak Özel denemeler başlığına döner. Enter listeyi açar. Başka bir alana geçmişsen odak orada kalır.

If time runs out while you are considering the typing option or typing a reply, press Enter to reopen the special examples. Focus stays put if you moved outside the exercise.

## v0.57.0-rc.88 · Süre sonunda odak / Focus on timeout

Ses gecikmesi örneğinde 60 saniye dolunca odak Ses gecikmeleri başlığına döner. Enter bölümü yeniden açar. Ana prova ve doğrudan yazılı prova kendi düğmelerine döner.

When either readout delay example times out, focus returns to Readout delays. Press Enter to reopen the list. The main simulation and direct typing retain their own return buttons.

## v0.57.0-rc.87 · İptal sonrası odak / Focus after cancellation

İki ses gecikmesi örneğini iptal edince odak Ses gecikmeleri başlığına döner. Enter bölümü yeniden açar. Ana prova ve doğrudan yazılı prova kendi düğmelerine döner.

When you cancel either readout delay example, focus returns to Readout delays. Press Enter to reopen the list. The main simulation and direct typing retain their own return buttons.

## v0.57.0-rc.86 · İptal sonrası odak / Focus after cancellation

Özel denemeyi iptal edince odak Özel denemeler başlığına döner. Enter bölümü yeniden açar. Ana prova ve doğrudan yazılı prova kendi düğmelerine döner.

When you cancel a special scenario, focus returns to Special scenarios. Press Enter to reopen the list. The main simulation and direct typing retain their own return buttons.

## v0.57.0-rc.85 · Özel denemeler / Special scenarios

3 turlu prova ekranında üç başlatma seçeneği görünür. On mikrofonsuz senaryo için Özel denemeler bölümünü aç. Ses gecikmeleri ayrı bölümde kalır.

In 3-turn practice, choose a main action or open Special scenarios for ten microphone-free examples. Readout delays remain separate.

## v0.57.0-rc.84 · Belirsiz yanıtı yazıyla düzeltme / Correct ambiguous speech

İlk turda birden çok ifade algılanırsa hiçbir ifade kabul edilmez. Aynı turda Yazıyla devam et seçeneğini kullanabilirsin. Karar süresi ilk 60 saniyeye dahildir. Yazılı devam seçildiğinde mikrofon tekrar açılmaz.

If multiple phrases arrive on turn one, neither is accepted. To correct the response, select Continue by typing. The original 60 seconds include the time spent choosing. The remaining turns stay text-only.

## v0.57.0-rc.83 · İlk ifadeyi yazıyla düzeltme / Correct the first phrase

İlk ifade örnekle eşleşmezse Yazıyla devam et seçeneğini kullanabilirsin. Karar süresi ilk 60 saniyeye dahildir. Yazılı devam seçildiğinde mikrofon tekrar açılmaz.

If the first phrase does not match, select Continue by typing. The original 60 seconds include the time spent choosing. The remaining turns stay text-only.

## v0.57.0-rc.82 · Sessizlikten sonra yazıya geçiş / Type after silence

İlk turda konuşma algılanmazsa Yazıyla devam et seçeneğini kullanabilirsin. Karar süresi ilk 60 saniyeye dahildir. Yazılı devam seçildiğinde mikrofon tekrar açılmaz.

If no speech is detected on turn one, select Continue by typing. The original 60 seconds include the time spent choosing. The remaining turns stay text-only.

## v0.57.0-rc.81 · İlk turda yazıya geçiş / Type after a timeout

İlk turda ses tanıma 18 saniyede tamamlanmazsa Yazıyla devam et seçeneği açılır. Karar süresi de ilk 60 saniyeye dahildir. Yazı seçildiğinde kalan turlarda mikrofon açılmaz.

If recognition times out on turn one, select Continue by typing. The original 60 seconds include the time spent choosing. The remaining turns stay text-only.

## v0.57.0-rc.80 · Ses tanıma süresi / Recognition deadline

Her dinleme için 18 saniye ayrılır. Zamanlayıcı gecikse de bu sınırda veya sonrasında gelen yanıt kabul edilmez. Kılavuzlu konuşmada tarayıcı bağlantının kapandığını da süre içinde bildirmelidir.

Each recognition attempt has 18 seconds. Events arriving at or beyond the limit time out even when the timer is delayed. Guided practice also requires the end event before that deadline.

## v0.57.0-rc.79 · Mikrofon testi / Microphone test

Ağ hatasının ardından durdurma isteği de başarısız olursa raporda last_error=network ve stop_error=stop-unverified birlikte görünür. Tarayıcının mikrofon göstergesini kontrol et.

If a network error is followed by a failed stop request, the report shows both codes for that attempt. Check your browser’s microphone indicator.

## v0.57.0-rc.78 · Mikrofon raporu / Microphone report

Zaman aşımında durdurma isteği de hata verirse test raporunun aynı satırında last_error=timeout ve stop_error=stop-unverified görünür. Tarayıcının mikrofon göstergesini kontrol et.

If stopping recognition fails during a timeout, the report shows both codes on the affected step. Check your browser’s microphone indicator.

## v0.57.0-rc.77 · Mikrofon testi / Microphone test

Durdurma isteği hata verirse açık test penceresinde uyarı görünür. Tarayıcının mikrofon göstergesini kontrol et. Testi sıfırlamak uyarıyı silmez. Sayfayı yenilemek donanımın kapandığını kanıtlamaz.

If stopping recognition fails, check the browser microphone indicator. The warning stays in the test dialog and on the panel after closing. Resetting the test does not clear it.

## v0.57.0-rc.76 · Ana panelde mikrofon uyarısı / Main panel warning

Tarayıcı ses tanımayı durdururken hata verirse ana görev paneli mikrofon durumunun doğrulanamadığını bildirir. Yazılı görevleri kullanabilirsin. [Deneme adımları](PILOT.md).

If stopping recognition throws an error, the panel warns that microphone status could not be verified. You can still review and confirm written tasks.

## v0.57.0-rc.75 · Mikrofon durumu / Microphone status

Sesli Sohbet’te tarayıcı durdurma isteğine hata verirse Tek komut ve üç turlu prova ortak bir uyarı gösterir. Tarayıcının mikrofon göstergesini kontrol et. Uyarı, dil ve mod değişiminde korunur. [Deneme](PILOT.md).

If stopping recognition throws an error, check your browser’s microphone indicator. The warning stays visible across voice chat modes and language switches. You can keep typing.

## v0.57.0-rc.74 · Dil değişiminde ses girişi / Dictation and language changes

Taslak varken dil değiştirme onayı açılmadan önce uygulama ses tanımayı durdurmayı ister ve eski sonuçları reddeder. Vazgeçersen taslağın kalır. Dinlemek için tekrar açıkça seçim yapman gerekir. [Deneme](PILOT.md).

Before asking to discard a draft, Jarvis requests cancellation of active recognition and ignores late results. Dismissing the prompt does not restart listening.

## v0.57.0-rc.73 · Tek komut taslağı / Single-turn draft

Sesli sohbet ekranında Tek komut alanına yazdığın metin, üç turlu provaya geçtiğinde de dil değişimi öncesinde korunur. İki alanda da yazı varsa tek onay istenir. [Deneme](PILOT.md).

A single confirmation covers unsent text in either voice chat mode. Cancelling keeps the single-turn draft, including while guided practice is visible.

## v0.57.0-rc.72 · Gönderilmemiş prova yazısı / Unsent practice text

[Üç turlu provada](PILOT.md) yazı alanı doluyken dili değiştirirsen tarayıcı onay ister. Vazgeçersen süre kaldığı sürece yazmaya devam edebilirsin. İlk 60 saniye işlemeye devam eder.

Switching languages with unsent practice text now asks for confirmation. Cancelling preserves the draft until the original minute expires.

## v0.57.0-rc.71 · Dil değişimi ve izin yanıtı / Language switch

Dil değiştikten sonra eski mikrofon izni yanıtının yeni provayı etkilemediğini sınayan 12 otomatik kontrol eklendi. [Deneme adımları](PILOT.md). Dil değiştirmek önceki provayı temizler.

Twelve regression tests cover late permission responses after switching languages. The previous practice is cleared on a language switch.

## v0.57.0-rc.70 · Sayfaya dönüş / Returning to practice

Sayfadan ayrılıp geri dönme akışına on otomatik test eklendi. [Deneme adımları](PILOT.md). Prova davranışı rc.69 ile aynı.

Ten regression tests cover leaving and returning to practice. They simulate lifecycle events. Actual browser history navigation still needs verification.

## v0.57.0-rc.69 · Prova durdurma / Stopping practice

Eski bir provanın gecikmiş “Durdur” işlemi yeni provadaki yazıyı silemez. Etkin Durdur düğmesi ve Esc kullanılabilir. [Deneme](PILOT.md).

A delayed Stop callback from an earlier practice cannot erase the next draft. Use the current Stop button or Escape to end the exercise.

## v0.57.0-rc.68 · Mikrofon onayından vazgeçme / Cancelling consent

Kapatılmış onay ekranından kalan “Vazgeç” işlemi yeni provayı durduramaz veya taslağını silemez. [Deneme adımları](PILOT.md).

A delayed Cancel action from a closed microphone prompt cannot interrupt a later practice or erase its draft.

## v0.57.0-rc.67 · Yeniden deneme / Retry

[Provada](PILOT.md) iptal edilen bir turun eski yeniden deneme işlemi yeni onay ekranını açamaz veya yeni simülasyonu sürdüremez.

A delayed retry from a cancelled turn cannot open the next confirmation or resume another simulation.

## v0.57.0-rc.66 · Yeni provada seçim / Fresh choice for each practice

İptal edilen provanın gecikmiş “Yazıyla devam et” işlemi yeni provada yazmayı başlatamaz. [Deneme adımları](PILOT.md).

A delayed typing callback from a cancelled practice cannot accept the next practice’s offer. Choose typing again to continue.

## v0.57.0-rc.65 · Mikrofonsuz arıza provası / Offline device failure

[3 turlu provada](PILOT.md) “1. turda mikrofon arızasını dene · Mikrofonsuz” seç. Bir saniye sonra yazıya geçebilir veya durabilirsin. Gerçek aygıt ve izinler değişmez.

In 3-turn practice choose “Simulate mic failure on turn 1 · No mic”. After one second, choose typing or stop. No device or permission query is needed.

## v0.57.0-rc.64 · Mikrofon aygıtı kullanılamadığında / Unavailable microphone

İlk turda mikrofon aygıtına erişilemezse [yazıyla devam edebilir veya durabilirsin](PILOT.md). Yazıya geçince kalan turlarda mikrofon açılmaz. İlk 60 saniyelik süre geçerlidir.

If the microphone is unavailable on turn one, choose typing or stop. The original minute still applies. The rest of the exercise stays text-only.

## v0.57.0-rc.63 · Mikrofonsuz izin reddi örneği / Offline denial rehearsal

[Üç turlu provada](PILOT.md) “1. turda izin reddini dene · Mikrofonsuz” seç. Bir saniye sonra “Yazıyla devam et” veya “Durdur” seçebilirsin. Tarayıcı izinleri değişmez.

Choose “Simulate permission denial on turn 1 · No mic” in 3-turn practice. After one second, choose Continue by typing or Stop. No permission query or audio device is needed.

## v0.57.0-rc.62 · İlk turda mikrofon izni / First-turn microphone permission

[Üç turlu provada](PILOT.md) ilk mikrofon izni reddedilirse “Yazıyla devam et” veya “Durdur” seç. İlk 60 saniyelik süre seçim sırasında da işler.

If microphone access is denied on the first turn, choose Continue by typing or Stop. The keyboard continuation keeps the original deadline and cannot reopen the mic.

## v0.57.0-rc.61 · Ses tanıma olmadan prova / Practice without recognition

[Üç turlu provayı](PILOT.md) aç. Tarayıcıda ses tanıma yoksa “Yazıyla başla” düğmesi seçilir. Enter ile ilk ifadeye geç. Üç ifade için toplam 60 saniyen var.

If speech recognition is unavailable, opening 3-turn practice focuses Start typing. Press Enter to start the one-minute exercise.

## v0.57.0-rc.60 · Klavyeyle yeniden başlat / Restart with the keyboard

[Yazılı provayı](PILOT.md) tamamladığında, durdurduğunda veya süre dolduğunda odak “Yazıyla başla” düğmesine döner. Yeni bir yazılı prova için Enter tuşuna bas.

After the keyboard exercise ends, press Enter on Start typing to try again. Focus stays put if you moved outside the exercise controls.

## v0.57.0-rc.59 · Yazıyla başla / Start typing

[Üç turlu provada](PILOT.md) “Yazıyla başla” seç. Ekrandaki üç ifadeyi sırayla yaz ve her birini Enter ile gönder. Mikrofon gerekmez.

Choose “Start typing” in 3-turn practice. Type each displayed phrase and press Enter. All three turns share one minute and work offline.

## v0.57.0-rc.58 · Kesintide kalan süre / Time left after interruption

[Üç turlu provada](PILOT.md) kesinti yaşarsan yeniden deneme veya yazıya geçiş seçeneklerinin üzerinde kalan saniyeyi görürsün. İlk 60 saniyelik süre seçim sırasında da işler.

The retry panel shows time left in the original session. Choosing a retry or typing does not restart the countdown.

## v0.57.0-rc.57 · Yazarken kalan süre / Time left while typing

[Üç turlu prova](PILOT.md) sırasında yazıya geçtiğinde giriş alanının üzerinde kalan saniyeyi görürsün. İlk 60 saniyelik süre tüm turlar için ortaktır. Süre dolunca gönderilmemiş yazı temizlenir.

The countdown above the typing field follows the original practice deadline. It does not move focus or send per-second live announcements.

## v0.57.0-rc.56 · Uykudan dönüşte hatırlatıcılar / Reminder handoff

İki sekmede aynı liste açıkken bir sayfadan ayrılırsan, ayrılan sayfanın bekleyen işlemi gecikmiş hatırlatıcıyı artık üstlenmez. Web Locks destekleyen tarayıcılarda açık kalan sekme özeti sessizce gösterebilir. [İki sekmeli deneme](PILOT.md).

When a page leaves before showing a catch-up reminder, its pending callbacks retire. A restored page checks the current list again. Local editor tabs can also coordinate through IndexedDB and delivery receipts when Web Locks are missing.

## v0.57.0-rc.55 · Mikrofona dönüş / Returning to voice

Yazıyla devam ederken mikrofon izni doğrulanamazsa kalan süre içinde yazabilirsin. İzin yanıtı 60 saniyelik prova süresi dolduktan sonra gelirse yazı alanı kapanır ve gönderilmemiş taslak temizlenir.

A denied or failed microphone check does not extend the original practice deadline. After expiry, start a new practice to continue.

## v0.57.0-rc.54 · Güncelliğini yitiren silme onayı / Stale deletion

İş panelinde liste değişikliği algılanırsa eski silme onayı kapanmadan devre dışı kalır. Pencereyi kapat, güncel görevi incele ve gerekiyorsa silmeyi yeniden seç. [İki sekmeli deneme](PILOT.md).

The Work board disables outdated deletion requests as soon as the list refreshes. Saving still checks the current record under the task lock.

## v0.57.0-rc.53 · İş panelinde görev onayı / Work board approvals

Görev başka bir sekmede değişirse güncel kartı açıp yeniden incele. Kapatılan veya değiştirilen önizlemenin düğmeleri artık yeni pencereye müdahale edemez. [Deneme adımları](PILOT.md).

Only the displayed review can approve a task. A retired card cannot reopen an outdated draft after a peer refresh.

## v0.57.0-rc.52 · Çevrimdışı düzeltme / Offline corrections

[Üç turlu provada](PILOT.md) bağlantı kesildiğinde yanlış ifade gönderirsen iki uyarıyı birlikte görürsün. Yazıyı düzeltip kendin gönder. Bağlantı geri geldiğinde mikrofon kapalı kalır.

The correction stays visible across connection changes until you edit the draft. Reconnecting never submits the text or starts the microphone.

## v0.57.0-rc.51 · Üçüncü turda yazıyla devam / Typing on turn three

[Üç turlu provada](PILOT.md) önceki turdan kalan Enter olayı yeni tuş girişini engellemez. Yazım yöntemi bir karakteri oluştururken kullanılan Enter gönderim sayılmaz. İfadeyi tamamladıktan sonra Enter ile gönder.

The active turn alone handles Enter. Repeated keys and composition events, including the IME 229 fallback, leave the draft intact. A late permission response from turn two cannot authorize turn three.

## v0.57.0-rc.50 · Sekmeye dönüş / Returning to practice

[Üç turlu provada](PILOT.md) sekmeyi gizlemek oturumu sonlandırır. Yeni bir provada eski yazı olayları mikrofona dönüş düğmesini veya bağlantı uyarısını değiştiremez.

Hiding the tab ends the exercise. A delayed input callback from the previous session can no longer enable the voice return button or overwrite a new offline notice. Both languages are tested with simulated devices.

## v0.57.0-rc.49 · Klavyeyle görev denemesi / Keyboard navigation

[Yerel TXT okuyucusunda](PILOT.md) okuma bitince aramaya, görev ekleyince listeye, geri alınca başlığa geçilir. Okuma sürerken başka bir alana geçtiysen odak orada kalır.

After adding a temporary task, focus moves to the list. Press Tab to reach Undo. Repeating Enter on the list does not trigger another action. Undo returns focus to the editable title.

## v0.57.0-rc.48 · Son eklemeyi geri al / Undo the last addition

[Yerel TXT okuyucusunda](PILOT.md) deneme listesine eklediğin son görevi **Son eklemeyi geri al** ile kaldırabilirsin. Düğme hedef görev numarasını gösterir. Önceki görevler korunur. Yeni ekleme için başlığı tekrar kontrol et.

Undo removes only the latest temporary addition once. It keeps earlier tasks and the current draft title, and invalidates any pending confirmation. Resetting the list or changing the document discards the undo target.

## v0.57.0-rc.47 · Geçici deneme listesi / Temporary task list

[Yerel TXT okuyucusunda](PILOT.md) başlığı kontrol et. Geçerliyse **Deneme listesine ekle** ile tek bir geçici görev ekleyebilirsin. Arama değişirse liste korunur. Belgeyi değiştirir, temizler veya sekmeyi gizlersen eklemeler silinir. Gerçek görev listesine erişilmez.

A separate confirmation adds a checked title once to an in-memory list for this document. Edits and resets invalidate earlier checks. Hiding the page or changing documents clears additions. No task is saved to your actual list.

## v0.57.0-rc.46 · Taslak kontrolü / Draft validation

[Yerel TXT okuyucusunda](PILOT.md) görev taslağı açıp **Deneme listesinde kontrol et** düğmesine bas. Başlık yalnızca gösterilen tek örnek görevle karşılaştırılır. Başlığı değiştirince önceki sonuç silinir.

The offline reader checks a title against one visible sample task using the existing task preview rules. It never reads your task list, parses the title as a command or saves a task.

## v0.57.0-rc.45 · Alıntıdan taslak / Draft from an excerpt

[Yerel TXT okuyucusunda](PILOT.md) alıntıyı önizledikten sonra **Görev taslağı hazırla** düğmesiyle başlığı düzenleyebilirsin. Esc taslağı iptal eder. Alıntı veya belge değişirse düzenlemeler silinir.

The local reader turns a displayed excerpt into an editable title only on request. It never parses the excerpt as a command or writes to the task list. The editor flags titles over 100 UTF-16 units without truncating them.

## v0.57.0-rc.44 · Sonuç satırını önizleme / Preview a matching line

[Yerel TXT okuyucusunda](PILOT.md) arama yap. **Ctrl+Enter** veya **Sonuç satırını önizle** ile yalnızca etkin satırı gör. Alıntıdayken **Esc** sorguyu koruyarak aramaya döner.

Use Ctrl+Enter in the search field to preview the original matching line. Escape in the preview returns to the current result. Lines over 500 Unicode code points are rejected without truncation. You can still select a shorter excerpt manually.

## v0.57.0-rc.43 · Seçili alıntı / Selected excerpt

[Yerel TXT okuyucusunda](PILOT.md) tam metinden bir bölüm seç. 30 saniye içinde **Alıntıyı önizle** düğmesine bas. Metin yalnızca bu sayfada görünür. **Alıntıyı temizle** belgeyi kapatmadan alıntıyı kaldırır.

Select up to 500 Unicode code points in the full text and request a preview within 30 seconds. Only a live selection inside the open document is eligible. The reader does not copy it to the clipboard, execute it, save it or send it.

## v0.57.0-rc.42 · Belge ölçüleri / Document counts

[Yerel TXT okuyucusu](PILOT.md) belge açıldığında satır ve sözcük sayısını gösterir. Arama sayıları değiştirmez. Dosya değişince veya sekme gizlenince sayılar temizlenir.

Counts are computed once locally. Blank lines count, including a final empty row. Words are letter or number sequences with combining marks and internal apostrophes. Hyphens separate words. This is a simple count for Turkish and English text.

## v0.57.0-rc.41 · Etkin satırı izleme / Follow the active row

[Yerel TXT okuyucusunda](PILOT.md) bir önceki satır çok uzunsa kesit paneli etkin satırın başlangıcına kayar. Enter ve Shift+Enter ile aramaya devam edebilirsin.

The excerpt scrolls to reveal the active row marker when the preceding line wraps. Keyboard navigation keeps the search field focused.

## v0.57.0-rc.40 · Arama sonucu ve çevresi / Match context

[Yerel TXT okuyucusunda](PILOT.md) arama yapınca › işareti etkin satırı gösterir. Üstünde ve altında en fazla birer komşu satır bulunur. Tam metin aşağıda kalır.

Search shows a numbered excerpt from the open text. The active line is marked with ›. Changing the file clears the excerpt. No second read or network access is needed.

## v0.57.0-rc.39 · Arama sonucunun satırı / Match line number

[Yerel TXT okuyucusunda](PILOT.md) arama yapınca sonuç sırasıyla birlikte eşleşmenin başladığı satırı görürsün. Satırlar 1’den başlar. Boş satırlar sayılır. Ekranın daralması numarayı değiştirmez.

The local reader shows the active match’s original line number. LF, CRLF and CR are recognized. Visual wrapping does not add lines. Search navigation never reopens the file.

## v0.57.0-rc.38 · Belgede ara / Find in text

[Yerel TXT okuyucusunda](PILOT.md) açık metinde ara. Türkçe İ/i ve I/ı ayrı eşleşir. Gezinirken etkin sonuç vurgulanır. Arama dosyayı yeniden okumaz. Belge temizlendiğinde ya da sekme gizlendiğinde sorgu ve sonuçlar silinir.

Open a local TXT, then type a literal phrase. Enter and Shift+Enter cycle through matches. Escape clears the search while keeping the document open. No search data is sent or stored by the page.

## v0.57.0-rc.37 · Yerel TXT okuyucu / Local TXT reader

`node checks/build-pilot.mjs` komutuyla sayfaları üretip dist klasöründeki Yerel-TXT.html ile biten dosyayı aç. Tek bir UTF-8 TXT seç ve **Seçileni oku** düğmesine bas. [Kullanım ve sınırlar](PILOT.md). Yapay belge provası ayrı bir sayfa olarak korunur.

Choose one local UTF-8 text file up to 64 KiB and press the read button. The separate offline page renders plain text, forgets the selected file after reading and clears the display on hide. It does not upload, save or run the document.

## v0.57.0-rc.36 · Belge okuma provası / Read-only text rehearsal

`node checks/build-pilot.mjs` komutuyla önizlemeleri üret. [Deneme adımlarını](PILOT.md) izleyerek dist klasöründeki Belge.html ile biten dosyayı aç. Altı yapay örnekte UTF-8, boyut, iptal ve süre kontrollerini dene. Bilgisayarından dosya seçilmez.

The offline page works with in-memory fixtures only. It renders text literally, never invokes commands and clears the preview when hidden. No disk paths, model calls or saved copies.

## v0.57.0-rc.35 · Sağlayıcılar arasında veri yalıtımı / Request isolation

[TekOnay provasında](PILOT.md) onaydan sonra alıcı ve iletilen alan adlarını kontrol et. Her onay yeni bir konuşma başlatır. Soru ve dil kodu dışında alan gelirse veya değerler değişirse gönderim durur.

The offline demo verifies the exact approved question and language before dispatch. Its receipt lists field names only. The main chat and server are unchanged.

## v0.57.0-rc.34 · Alıcı değişimi / Recipient switch

[Prova kılavuzu](PILOT.md) ile iki yerel sahte alıcıyı dene. Komut satırında `node checks/build-pilot.mjs` çalıştırıp dist klasöründe TekOnay.html ile biten dosyayı açabilirsin. Alıcı değişince yeniden seslen, soruyu incele ve onayla. Ana sohbetin sağlayıcı ayarı değişmez.

The offline rehearsal binds approval to a single mock recipient. Changing recipients invalidates the pending preview and never forwards a previous request.

## v0.57.0-rc.33 · Yanıt süresi / Response timeout

[Tek istek provasında](PILOT.md) **Yanıt vermesin** seçeneğini dene. İsteği onayladığında 3 saniyelik bekleme başlar. Süre dolunca otomatik tekrar yapılmaz. Ana sohbet ve sunucu değişmedi.

The standalone rehearsal stops waiting for an asynchronous fake provider after three seconds. A fresh request requires fresh approval. The separate 30-second review window is unchanged.

## v0.57.0-rc.32 · Tek istek onayı / One-request consent

[Deneme](PILOT.md) için `node checks/build-pilot.mjs` çalıştırıp dist klasöründeki TekOnay.html son ekli dosyayı aç. Uyandırma ve inceleme yerel kalır. Tek onay yalnız o soruyu ve dil kodunu sahte sağlayıcıya iletir. Normal sohbet veya sunucu akışı değişmez.

The isolated demo uses a fake provider. No microphone or model is required. An approval expires 30 seconds after the wake event. It does not authorize other sessions or requests.

## v0.57.0-rc.31 · Model kaynağı / Model provenance

Proje dizininde `node checks/model-source.cjs tr` veya `node checks/model-source.cjs en` çalıştır. İki kayıt da **unverified**. [Kaynaklar ve çıkış kodları](WAKE-EVALUATION.md#rc31). Bir dosya indirmene gerek yok.

This offline snapshot identifies two releases. Neither has a reviewed publisher SHA-256. No model is authorized or loaded.

## v0.57.0-rc.30 · Arşiv bütünlüğü / Archive integrity

[Komut ve örnek](WAKE-EVALUATION.md) ile bir arşivin baytlarını bağımsız SHA-256 referansıyla karşılaştır. Deneme için `node --test tests/model-integrity.test.cjs` çalıştır.

The offline CLI reads binary standard input and compares it with a caller-supplied digest. It does not extract the archive or establish trust in the reference.

## v0.57.0-rc.29 · Windows Vosk ön kontrolü / Optional Vosk preflight

[Ölçüm kılavuzunda](WAKE-EVALUATION.md) seçili model ve Windows Python sanal ortamı için kontrol adımları var. Kurulum olmadan `node --test tests/vosk-preflight.test.cjs` ile dene.

Check the structure of two explicitly chosen folders without starting a recognizer. A structural match cannot establish language, authenticity or runtime compatibility.

## v0.57.0-rc.28 · Zaman aşımı ve iptal / Recognition timeout

[Deneme kılavuzundaki](WAKE-EVALUATION.md) `node checks/wake-batch.cjs --timeout-last` komutu yanıtsız son çağrıyı sınar. Puan yayımlanmaz. Normal deneyi yeniden çalıştırabilirsin.

Each simulated recognition call now has a deadline and accepts cancellation. A late result cannot complete a failed batch. No microphone or real recognizer is used.

## v0.57.0-rc.27 · Toplu uyandırma deneyi / Synthetic wake batch

[Ölçüm kılavuzundaki](WAKE-EVALUATION.md) on iki yapay WAV örneğini `node checks/wake-batch.cjs` ile birlikte sına. Hatalı gruplarda kısmi puan verilmez.

Run with `--errors` for a simulated miss and false wake or `--fail-last` to check failure handling. The samples use numeric markers. No real speech, model or microphone is involved.

## v0.57.0-rc.26 · Yapay sessizlik / Simulated silence

[Ölçüm kılavuzundaki](WAKE-EVALUATION.md) deneyi Windows Komut İstemi'nde `node checks/wake-wav.cjs --simulate-silence < Sessizlik-rc26.wav` ile çalıştır. Geçerli sessizlik ve işlem hatası ayrı sonuçlar verir.

This developer check passes validated PCM to a fake recognizer once and reports counts only. Use an all-zero fixture. No real speech detection, microphone or model is involved.

## v0.57.0-rc.25 · Kısa WAV denetimi / Short WAV check

[Ölçüm kılavuzu](WAKE-EVALUATION.md) kısa, tek kanallı 16 kHz ve 16 bit PCM örnekleri için yerel denetimi açıklar. Windows Komut İstemi'nde `node checks/wake-wav.cjs < sample.wav` çalıştır.

The offline CLI accepts a strict 44-byte WAV header and up to ten seconds of PCM. It prints metadata only. No model or microphone required.

## v0.57.0-rc.24 · Vosk biçimi / Simulated Vosk finals

[Ölçüm kılavuzu](WAKE-EVALUATION.md) ile 12 yapay sonucu dene. Ara ve yinelenen sonuçlar puanlanmaz. Boş son metin korunur.

Run `node checks/wake-score.cjs --vosk-template | node checks/wake-score.cjs --vosk` to test synthetic transcripts. No speech engine, microphone or model required.

## v0.57.0-rc.23 · Uyandırma ölçümü / Wake scoring

[Üç yerel seçenek ve kullanım](WAKE-EVALUATION.md). Türkçe ve İngilizce için yanlış uyanma ile kaçırılan seslenmeleri ayrı saymak için `node checks/wake-score.cjs` çalıştır.

This developer check uses synthetic transcripts by default. No recognizer, microphone or service is started.

## v0.57.0-rc.22 · Sekme değişimi / Switching tabs

[Çevrimdışı metin deneyinde](web/wake.html) sekmeyi gizlemek bekleyen sonucu iptal eder. Yazı korunur. Döndüğünde Dene veya Beklet seç. [Deneme adımları](PILOT.md)

Hiding the page cancels pending simulated results without restarting on return. The draft survives a tab switch. Leaving the page still clears it. No microphone, command or provider access.

## v0.57.0-rc.21 · Yinelenen seslenmeler / Duplicate wake results

[Çevrimdışı metin deneyinde](web/wake.html) **İki kez ilet** ile tek denemenin iki sonucunu karşılaştır. **Beklet → İptal et → Sonucu getir** adımlarında eski sonuç ana göstergeyi değiştirmez. [Deneme adımları](PILOT.md)

Each synthetic attempt accepts only its first final result. Cancel, reset or start a new attempt to invalidate the old callback. Try Hold → Cancel → Deliver result. The exercise uses text and has no microphone, command or provider integration.

## v0.57.0-rc.20 · Jarvis’e seslenme / Wake phrase exercise

[Çevrimdışı metin deneyini](web/wake.html) kaynak klasöründen aç. **Merhaba, Jarvis!** ile **Jarvis dedi.** ifadelerini karşılaştır. Yalnızca gösterge değişir. Mikrofon, arka planda dinleme, veri kaydı ve komut yürütme yok. [Deneme adımları](PILOT.md)

Open web/wake.html locally or run `npm run build:pilot` and open the standalone Uyandirma.html file in dist with the version prefix. Compare “Hello, Jarvis!” with “I said Jarvis.” Only a visual indicator changes. No microphone, provider, storage or command access. Text matching cannot measure acoustic accuracy.

## v0.57.0-rc.19 · Kayıt seçimi / Memory selection

Mevcut kaydın üzerine yazarken son yanıt ile tüm konuşmalar arasında geçiş yaparsan onay sıfırlanır. Önizlemeyi kontrol edip yeniden onayla. Kayıt sürerken seçim sabit kalır. [Çevrimdışı deneme](PILOT.md)

Changing which exchanges to save clears overwrite consent. Review the updated preview before confirming again. A failed attempt also requires fresh approval. The encrypted record format is unchanged.

## v0.57.0-rc.18 · Bekleyen hafıza kaydı / Queued memory saves

Başka bir sekme kayıt kilidini tutarken hafıza panelini kapatırsan bekleyen istek Web Locks kuyruğundan çekilir. Tamamlanmış kayıtlar geri alınmaz. [Çevrimdışı deneme](PILOT.md)

Closing the memory panel withdraws a pending Web Locks request. The existing write guard still checks cancellation and the previous snapshot when the lock is granted. Browsers without Web Locks retain their existing direct storage path.

## v0.57.0-rc.17 · Hafızadan dönüş / Restoring chat memory

Ana panel kayıt açılırken ve kayıtlı sohbet panele aktarılmadan önce erişimi doğrular. Erişim değişmişse eski panel devre dışı kalır. Şifreli kayıt korunur. Profil ve izinleri kontrol ettikten sonra sohbeti yeniden aç. [Çevrimdışı deneme](PILOT.md)

Local chat permission is checked before opening a save and again before restoring its messages. Losing access clears the old view without deleting the encrypted copy. Restoring an authorized conversation remains silent and does not send a request.

## v0.57.0-rc.16 · Sesli yanıt erişimi / Readout access

Ana panel tekrar okuma isteğinde ve her ses parçası öncesinde sohbet erişimini doğrular. Erişim kaybı algılanırsa geçici sohbet temizlenir ve eski panel devre dışı kalır. Devam eden okumayı durdurmak için izin gerekmez. [Çevrimdışı deneme](PILOT.md)

Chat checks local access before replay and each utterance. The user can still stop playback. A segment already handed to the browser may continue until stopped or finished.

## v0.57.0-rc.15 · Dikte erişimi / Dictation access

Ana panel dikte başlatılırken ve sonuç döndüğünde profil ile sohbet iznini kontrol eder. Erişim doğrulanamazsa geçici taslak ve sohbet temizlenir. İzinleri kontrol et ve pencereyi yeniden aç. [Çevrimdışı deneme](PILOT.md)

Chat checks local permissions at microphone consent, startup and recognition callbacks. A failed check retires the old panel and discards its draft. These checks cannot recall audio already sent by a browser.

## v0.57.0-rc.14 · Geciken zamanlayıcı / Delayed timer

Ana panel yanıt başlıkları geldiğinde ve JSON okunduğunda geçen süreyi kontrol eder. Zamanlayıcı gecikse bile 40 saniyeye ulaşan yanıt sohbete veya sese aktarılmaz. Taslak korunur. [Çevrimdışı deneme](PILOT.md)

Chat checks elapsed time at headers and after parsing JSON. A delayed timer can no longer admit a reply at or beyond 40 seconds. A suspended page may still take longer to become interactive. No automatic retry.

## v0.57.0-rc.13 · Sohbet zaman aşımı / Chat timeout

Ana panelde 40 saniyelik zamanlayıcı çalıştığında soru kutusu yeniden açılır. Taslak ve önceki geçerli konuşma korunur. Geç yanıt okunmaz veya geçmişe eklenmez. Otomatik tekrar yok. Önceki bağlamı kullanmak için yeniden seç. [Çevrimdışı deneme](PILOT.md)

When the 40-second timer fires, chat stops waiting even if the request or response body ignores cancellation. The draft stays editable. A manual resend is a new request. The remote service may still process the original.

## v0.57.0-rc.12 · Yanıt beklerken erişim değişirse / Access changes during chat

Ana panel, yanıtı göstermeden ve seslendirmeye vermeden önce etkin profili ve sohbet iznini yeniden kontrol eder. Erişim doğrulanamazsa açık sohbetin geçici geçmişi ve taslağı temizlenir. Pencereyi kapat, profil ve izinleri kontrol et ve yeni bir sohbet aç. Şifreli kayıtlar silinmez. [Çevrimdışı deneme](PILOT.md)

The main panel rechecks chat access before displaying a response and handing it to readout. If the check fails, the current chat is cleared and disabled. Reopening starts a fresh chat. These local checks do not provide server-side account isolation or recall an already submitted request.

## v0.57.0-rc.11 · Temizlenen sohbetler / Cleared conversations

**Durdur ve temizle** seçildiğinde, sağlayıcının hazırladığı ancak panelin henüz göstermediği yanıt da geçersiz olur. Önceki yanıt yeni taslağı silemez, seslendirilemez veya yeniden dinleme düğmesinde kalamaz. [Çevrimdışı test](PILOT.md)

Clearing the chat also invalidates replies already processed but waiting for the panel to render. An old success or error cannot unlock the next request. Clearing locally cannot undo a request already sent to a provider or guarantee cancellation of charges.

## v0.57.0-rc.10 · Sekme kapanınca / Closing a reminder tab

Dönüş özetini hazırlayan sekme kapanırken hatırlatıcı listesi değiştiyse bekleyen panel listeyi bir kez daha kontrol eder. İptal edilen kayıtları çıkarır, ertelenenleri yeni saatine bırakır. Açık bir onay penceresini değiştirmez. [Deneme adımları](PILOT.md)

When a tab closes during catch-up selection and the list has changed, the waiting panel rechecks it once after releasing the lock. Further changes wait for the next normal check. This covers pending summaries in open tabs sharing Web Locks.

## v0.57.0-rc.9 · İki sekmede tek dönüş özeti / One catch-up summary

Uyku sonrası aynı tarayıcı profilinde, aynı adreste ve aynı Jarvis alanında açık iki ana panel geri döndüğünde bir sekme sessiz özeti gösterir. Süresi gelen satırlar iki listede de görünür. Tarih veya saat değişirse yeni olay ayrı değerlendirilir. [Deneme adımları ve sınırlar](PILOT.md)

With Web Locks, returning tabs sharing an origin and workspace coordinate overdue summaries by reminder ID and due time. Lists stay visible in both panels. Claims last while the owning page and occurrence remain. Normal foreground ticks and initial loads are outside this handoff.

## v0.57.0-rc.8 · Prova süresi dolduğunda / Returning to practice

[Sesli sohbet](web/talk.html) penceresine geri geldiğinde veya tarayıcı sayfayı yeniden gösterdiğinde üç turlu prova ilk 60 saniyenin dolup dolmadığını kontrol eder. Süre dolmuşsa dinlemeyi durdurur ve kalan tur için bekleyen onayı kapatır. Prova alanındaki gönderilmemiş örnek silinir. [Mikrofonsuz deneme](PILOT.md)

On window focus or page restore, practice checks its original deadline even if the timeout is delayed. Expired practice stops listening and clears the temporary practice input and pending retry. Start a fresh practice to try again.

## v0.57.0-rc.7 · Kalan süre / Time left

[Sesli sohbet](web/talk.html) içinde **3 turlu prova → Her yanıttan sonra seçimimi bekle → Mikrofonsuz dene** yolunu izle. İlk iki yanıtın ardından görünen sayaç prova için ayrılan 60 saniyenin ne kadarının kaldığını gösterir. Yazıya geçince sayaç gizlenir, süre işlemeye devam eder. [Deneme adımları](PILOT.md)

In manual practice, the timer shows the time left in the original 60-second session. A retry shares that deadline. Switching to typing hides the display. Automatic practice is unchanged.

## v0.57.0-rc.6 · Tur hızını sen seç / Choose your pace

[Sesli sohbette](web/talk.html) **3 turlu prova** bölümünü aç. **Her yanıttan sonra seçimimi bekle** seçeneğiyle ilk iki yanıttan sonra mikrofon kapalı kalır. Bir sonraki turu başlatabilir veya kalanını yazabilirsin. Bekleme ilk 60 saniyeye dahildir. Seçim yalnız bu provada geçerlidir. [Mikrofonsuz deneme](PILOT.md) · [Test raporu](TEST-REPORT.md)

Enable **Wait for my choice after each reply** in **3-turn practice**. Resume one turn at a time or finish by typing. Waiting counts toward the original 60 seconds. Automatic pacing remains the default.

## v0.57.0-rc.5 · Turlar arasında yazıya geç / Type between turns

[Sesli sohbet](web/talk.html) içindeki üç turlu mikrofon provasında yerel okuma açıksa ilk iki yanıtta **Okumayı bırak ve yaz** düğmesi görünür. Okuma bitince aynı düğme **Yazıyla devam et** olur. Sonraki dinleme başlamadan seçersen yanıt korunur ve kalan ifadeleri klavyeyle girersin. İlk 60 saniyelik süre yeniden başlamaz. [Deneme](PILOT.md) · [Kanıtlar](TEST-REPORT.md)

With local readout on, the same control stays available during the 600 ms pause after either of the first two replies. Choose **Continue typing** before listening restarts to finish with the keyboard. No second audio cancellation or microphone request is needed.

## v0.57.0-rc.4 · Sesli sohbet / Voice chat

Tarayıcı yerel okumayı durdurma isteğinde hata verirse [sesli sohbet](web/talk.html) yeni bir mikrofon oturumu veya okuma başlatmaz. Tek komut modunda yazmaya devam edebilirsin. **Durdurmayı yeniden dene** yalnızca durdurma isteğini tekrarlar. Sesin kesildiğini kontrol et. Sesli giriş için yeniden seçim yap. [Deneme](PILOT.md) · [Test sonuçları](TEST-REPORT.md)

If cancelling speech throws, manual and guided chat block further audio starts. **Retry stopping** only requests cancellation. It never starts dictation or replays a reply. A successful request cannot verify physical silence.

## v0.57.0-rc.3 · Bekleyen kaydı iptal et / Cancel a queued save

İş profilinde ana panelin görev veya hatırlatıcı onayı başka bir yazma işlemini beklerken İptal, Esc veya yazılı iptal ile beklemeyi sonlandırabilirsin. Aynı taslağa ait bekleyen istekler iptal sinyali alır. Yeni taslak kendi onayını bekler. Tamamlanmış kayıtlar geri alınmaz. [Kanıtlar](TEST-REPORT.md)

Pending work-profile approvals now share a per-preview cancellation signal when Web Locks are available. A later preview has its own lifetime. The final identity check also protects against late grants. Personal profile concurrency is unchanged.

## v0.57.0-rc.2 · Taslak onayı / Preview approval

Ana panel, kişisel ve iş listelerini yazmadan hemen önce yeniden okur. Önizlemeden beri içerik değişmişse işlem durur. Güncel listeyi inceleyip yeni bir önizleme oluştur. İptal edilen taslağın düğme işlevleri başka bir taslağı kaydedemez veya kapatamaz. [Deneme](PILOT.md) · [Kanıtlar](TEST-REPORT.md)

The panel checks the full list before saving, even when its revision number matches. Review the latest list and start a new preview after a conflict. This local candidate does not guarantee atomic writes across all browser tabs.

## v0.57.0-rc.1 · Yerel sürüm adayı / Local release candidate

Mikrofona dönüş onayı açıkken bağlantı veya izin kaybolursa önceki yanıtları koru. **Yazıyla devam et** seçilene kadar giriş bekler. Kalan turlar yalnızca yazıyla tamamlanır. [Deneme](PILOT.md) · [Test kanıtları](TEST-REPORT.md)

If access changes or the connection drops during mic return confirmation, choose **Continue by typing** to finish without the mic. The original deadline stays in effect. This is an isolated candidate based on v0.56.0. Physical device checks are pending.

**Türkçe** · [English](#english) · [MIT](LICENSE) · [Değişiklikler / Changes](CHANGELOG.md)

Türkçe ve İngilizce görev komutlarını tarayıcıda veya Node.js içinde işle. “Görev 2’nin adını Sunum olarak değiştir” komutuyla önce bir taslak oluşur. Kullanıcı onayladığında kayıt güncellenir. Başka bir değişiklik yapıldıysa eski taslak reddedilir.

**Jarvis Community** includes a reusable Turkish and English command parser, a two-step task editor and a local web panel. No package installation or API key is required for text commands. Voice and AI are optional.

[Yol haritası / Roadmap](ROADMAP.md) · [Ses ve cihazlar / Device design](DEVICES.md) · [İlk deneme / First run](PILOT.md) · [Eklentiler / Extensions](EXTENSIONS.md) · [Komutları dene / Try the parser](#geliştirici-örneği) · [Katkı rehberi / Contributing](CONTRIBUTING.md) · [Ses testi / Voice test](VOICE-CHECK.md)

**[ZIP indir / Download ZIP](https://github.com/sbbilgili/jarvis-community/archive/refs/heads/main.zip)** · Tamamını ayıkla ve aşağıdaki dosyalardan birini tarayıcıda aç. Extract all files before opening a page in your browser.

| Başlangıç / Start | Dosya / File | Ne yapar? / Purpose |
| --- | --- | --- |
| Saati değiştir / Change time | [TR](web/work-demo.html#times) · [EN](web/work-demo.html#en-times) | 7 numaralı hatırlatıcıyı 11:00’e taşı ve geri al. / Move reminder 7 to 11:00 and undo. |
| Görevden hatırlat / Remind from a task | [TR](web/work-demo.html#times) · [EN](web/work-demo.html#en-times) | 4 numaralı görevde **Hatırlat** ile 10:00’u dene. / Choose **Remind** on task 4 and try 10:00. |
| Saatleri karşılaştır / Review times | [web/work-demo.html#times](web/work-demo.html#times) | Üç saati değiştir, dördüncü gün yalnızca görev ekle. / Try three times and skip the fourth reminder. |
| Alt görev geçmişi / Subtask history | [web/work-demo.html#step-history](web/work-demo.html#step-history) | Kaldırılan listeyi geri getir. / Restore a removed checklist. |
| Alt görevler / Subtasks | [web/work-demo.html#steps](web/work-demo.html#steps) | Bir adımı işaretle ve sıralamayı değiştir. / Check and reorder steps. |
| Yedek karşılaştırma / Compare backups | [web/backup-demo.html](web/backup-demo.html) | Çakışan zinciri koru, iki bağımsız görevi dene. / Recover two independent tasks. |
| Görev notları / Task notes | [web/work-demo.html#notes](web/work-demo.html#notes) | Öncelik ve önceki görev seç. / Add a priority and a predecessor. |
| Planları yönet / Manage plans | [web/work-demo.html#batch](web/work-demo.html#batch) | Bir plandan iki tarihi geri al. / Undo two dates from a plan. |
| Cümleyle planla / Plan in words | [web/work-demo.html#schedule](web/work-demo.html#schedule) | Türkçe veya İngilizce bir cümleyi düzenlenebilir takvim taslağına dönüştür. / Turn a phrase into a draft. |
| Plan yükü ve saat önerileri / Workload and time suggestions | [web/work-demo.html#capacity](web/work-demo.html#capacity) | Çakışan tek bir hatırlatıcının saatini taslakta değiştir. / Try a different time for one conflicting reminder. |
| Çalışma günleri / Working days | [web/work-demo.html#workdays](web/work-demo.html#workdays) | Bir haftada iki kapanışı atlayıp beş tarih planla. / Preview five dates after skipping two closures. |
| Tekrarlayan görev / Recurring task | [web/work-demo.html#repeat](web/work-demo.html#repeat) | Haftanın günlerini seç, tarihleri incele. / Pick weekdays and preview the dates. |
| Çalışma alanları / Workspaces | [web/spaces-demo.html](web/spaces-demo.html) | İki ayrı görev listesi arasında geçiş yap. / Switch between independent task lists. |
| Modül izinleri / Module permissions | [web/modules-demo.html](web/modules-demo.html) | Örnek profilde işlemleri aç ve kapat. / Try optional controls in a sample profile. |
| İş yükü / Workload | [web/work-demo.html#workload](web/work-demo.html#workload) | Gerekçeli tarih önerilerini karşılaştır. / Compare suggested dates and their reasons. |
| Takvim / Calendar | [web/work-demo.html#calendar](web/work-demo.html#calendar) | Teslimleri gör, bir güne görev ekle. / Review deadlines and add a task to a day. |
| Proje raporu / Project report | [web/work-demo.html#report](web/work-demo.html#report) | Ana görev ve adım ilerlemesini karşılaştır. / Compare task and step progress. |
| İş paneli / Work board | [web/work-demo.html](web/work-demo.html) | Proje, durum ve teslim tarihini örneklerle dene. / Try sample projects, status and deadlines. |
| Yazılı deneme / Practice | `web/pilot.html` | Örnek listeyle dört adım. Mikrofon kullanmaz. / Four steps with sample tasks, no microphone. |
| Sohbet / Chat | [web/chat.html](web/chat.html) | Bir sunum planını adım adım incele. / Explore a presentation outline offline. |
| Üç turlu prova / Three turns | [web/talk.html](web/talk.html) | **3 turlu prova → Mikrofonsuz dene** ile başla. / Choose **3-turn practice → Simulate without mic**. |
| Sesli sohbet / Voice chat | [web/talk.html](web/talk.html) | Söylediğin metni kontrol et, ardından yanıtı dinle. / Review dictation and play a reply. The browser may send audio to a speech provider. |
| Hafıza / Memory | [web/memory.html](web/memory.html) | Bir örneği şifrele ve F5 ile dene. / Encrypt a sample and reload to restore it. |
| Komut oluştur / Build a command | [web/builder.html](web/builder.html) | İki dilde komut oluştur, dene ve JSON indir. / Build, preview and download a bilingual JSON pack. |
| Giriş seviyesi / Input level | `web/level.html` | Sesi cihazda ölçer. / Measures the input locally. |
| Sesli komut / Speech | `web/voice.html` | Üç komutu sınar. Tarayıcı sesi bir hizmete gönderebilir. / Checks three phrases. The browser may send audio to a speech provider. |

## v0.56.0 · Bağlantı kesilince yazıyla devam

[Sesli sohbeti](web/talk.html) aç. **3 turlu prova → 2. turda bağlantı kesintisini dene · Mikrofonsuz** seç. Yaklaşık beş saniye sonra **Yazıyla devam et** düğmesine bas. **Örnek ver** ve **Özetle** ifadelerini sırayla gönder. İnternetini kesmen gerekmez. [Deneme ve sonuçlar](PILOT.md)

Mikrofonla yapılan provada yazıdan sese dönmek için izin kontrolü sürerken bağlantı kesilirse eski kontrol geçersiz kalır. Tekrar çevrimiçi olmak dinleme başlatmaz. Yazdığın ifade ve ilk 60 saniyelik sınır korunur. [Gerçek cihaz kontrolü](VOICE-CHECK.md)

## v0.55.0 · Okumayı bırak ve yaz

[Sesli sohbet](web/talk.html) içinde **3 turlu prova → Ses beklemesini dene · Mikrofonsuz → Bitiş bildirimi yok** seç. İlk yanıtı gördüğünde **Okumayı bırak ve yaz** düğmesine bas. Sırayla **Örnek ver** ve **Özetle** yazıp Enter’a bas. Kalan turlar klavyeyle tamamlanır. İlk 60 saniyelik süre korunur. **Durdur** ve Esc tüm provayı bitirir. [Deneme adımları](PILOT.md)

## v0.54.0 · Ses beklemesini incele

[Sesli sohbet](web/talk.html) içinde **3 turlu prova → Bu prova için süreleri göster → Ses beklemesini dene · Mikrofonsuz** seç. İki [sessiz örnek](PILOT.md) ile okuma başlangıcı ve bitişi bildirilmediğinde ne göreceğini öğren. İlk yanıt göründükten iki saniye sonra **Durdur** seç. Bu işlem provayı bitirir. Süreleri açmazsan rapor oluşturulmaz.

## v0.53.0 · Okuma kesilince sonraki ifadeyi yaz

[Sesli sohbet](web/talk.html) içinde **3 turlu prova → 2. yanıtta ses kesintisini dene · Mikrofonsuz** seç. Yaklaşık altı saniye sonra ilk iki yanıt ekranda kalır. **Yazıyla devam et** seçip **Özetle** yaz ve Enter’a bas. Üç farklı yanıt görmelisin. Bu örnek mikrofon izni sormaz ve ses çalmaz.

Yerel okuma ilk veya ikinci yanıtta hata verirse ve metin ekrana eklendiyse bir kez sonraki ifadeden devam edebilirsin. Sesin geri gelmesi mikrofonu açmaz. İlk 60 saniye geçerlidir. Esc veya sekmeyi gizlemek devam seçeneğini kapatır. Gerçek sesle dönüş ayrı izin ve yeniden onay ister. [Sınırlar ve test adımları](VOICE-CHECK.md)

## v0.52.0 · Yerel ses gecikirse yazıyla devam et

[Ana panelde](web/index.html) bir yanıt veya onay bekleyen taslak varken **Sesli yanıtlar** düğmesine bas. Yanıtın yerinde kalır. Düğmenin altında ayrı bir durum satırı görünür. Seçili dilde yerel ses varsa açılışta yalnızca “Sesli yanıt açık” duyarsın.

- Ses listesi henüz boşsa yazmaya devam edebilirsin. Tarayıcı uygun sesi sonradan bildirirse **Yerel ses hazır** görünür. Açmak için düğmeye yeniden bas. Olay bildirmeyen tarayıcılarda da düğme listeyi yeniden kontrol eder.
- Okuma hata verirse veya beş saniye içinde başlama ya da bitiş sinyali gelmezse panel okumayı kapatıp iptal ister. Görev sonucu ve metin korunur. Önceki yanıtlar ve kaçırılan uyarılar sıraya alınmaz.

Bu davranış ana panelin sesli yanıtlarına aittir. Mikrofon, sohbet provası ve bulut bağlantısı ayrı denetimlere sahiptir. [İki dakikalık kontrol](PILOT.md)

## v0.51.0 · Geciken ve yeni hatırlatıcılar

Bir hatırlatıcının zamanı komut onayı sırasında geçti. Onayı kapattığında başka bir hatırlatıcının zamanı geldi. İki kayıt aynı kontrolde görünürse **ekran ikisini birlikte özetler**, ses açıksa ve panel odaktaysa yalnızca son kontrolden sonra zamanı gelen başlık okunur. Gecikmiş kayıt artık yeni kaydı susturmaz.

Her özet kendi grubundaki ilk üç başlığı ve kalan sayıyı kullanır. Açılış, gizli sekmeden dönüş, uyku sonrasında geciken kontrol ve arka plan sessiz kalır. Bir başlığı duymak için desteklenen yerel bir ses gerekir. İki sekmede teslim durumu sekme belleğindedir. Farklı cihazlar arasında tek teslim garantisi yoktur. [Deneme](PILOT.md)

## v0.50.0 · Hatırlatıcı filtrelerini tanı

[Ana panelde](web/index.html) en az bir hatırlatıcı varken **Filtreleri tanıt** yazıp Enter’a bas. Komutu örnekler arasından da seçebilirsin. Tümü, Zamanı gelen ve Yaklaşan düğmeleri altışar saniye işaretlenir. Filtre ve kayıtlar değişmez.

- Fareyi hareket ettir veya bir ok tuşuna bas. **Duraklatıldı** yazısını görünce bekle. Tur kendi kendine ilerlemez.
- **Devam et** yazıp gönder. Aynı adım için yeniden altı saniye tanınır. Panel veya erişim değişmişse tur kapanır.
- **Durdur** yazıp gönder. Kaç düğmenin gösterildiğini görürsün. Esc de turu kapatır. Elle bir filtre seçersen tur sona erer ve seçimin korunur.

Tur, duraklamalar dahil en fazla 60 saniye sürer. Tur sırasında **Şimdi uygula** hiçbir filtreyi seçmez. Bu yardım yalnızca açık panelde çalışır. Ekran, mikrofon veya bilgisayar erişimi gerekmez. [Deneme ve sınırlar](PILOT.md).

## v0.49.0 · İşareti değiştir, filtreyi koru

[Ana panelde](web/index.html) en az bir hatırlatıcı varken **Tümü** seçili kalsın. İlk komutu göndermeden önce ikinci komutu kopyalayabilirsin.

1. **Yaklaşan düğmesini göster** yaz ve Enter’a bas.
2. İşaret görünürken 12 saniye içinde **Vazgeç, sadece Zamanı gelen düğmesini göster** gönder.
3. İşaret artık yalnızca **Zamanı gelen** üzerindedir. **Tümü** seçili kalır. Düzeltme sonrasında **Şimdi uygula** filtreyi değiştirmez.

Esc işareti kapatır. Bir filtreyi seçmek istersen düğmeye kendin bas veya yeni bir **Göster** komutu verip **Şimdi uygula** yaz. Böylece eski bir istek düzeltilen hedefi seçemez. Bu yazılı yardım yalnızca üç hatırlatıcı düğmesiyle çalışır. [Deneme adımları](PILOT.md).

## v0.48.0 · Gösterilen filtreyi seç

[Ana panelde](web/index.html) en az bir hatırlatıcı varken **Tümü** seçili kalsın. **Yaklaşan hatırlatıcıların düğmesini göster** yaz ve Enter’a bas. İşaret görünürken 12 saniye içinde ayrı bir komut olarak **Şimdi uygula** yaz. Yalnızca **Yaklaşan** seçilir. Sonuçta seçili grubun adı ve kayıt sayısı görünür. Tümü ve Zamanı gelen için de aynı adımları kullanabilirsin.

- Yazılı komut bir kez geçerlidir. Esc, elle seçim veya süre sonrasında düğmeyi tekrar göster. Hedef veya kayıt değiştiyse, profil geçersizse ya da bir taslak onay bekliyorsa uygulama durur.
- Filtre yalnız bu sekmenin görünümünü değiştirir. Salt okunur kullanıcılar da elle seçebildikleri filtreleri kullanabilir. Kayıtlar, uyarılar ve taslaklar korunur. Bu komut görev onayı vermez.
- Tarayıcı düğmenin görünürlüğünü doğrulayamıyorsa filtreyi elle seç. Mikrofon, ekran görüntüsü ve model gerekmez. [Deneme adımları](PILOT.md).

## v0.47.0 · Filtreyi seçmeden yerini gör

[Ana panelde](web/index.html) en az bir hatırlatıcı varsa **Tümü** seçiliyken komut kutusuna **Yaklaşan hatırlatıcıların düğmesini göster** yaz ve Enter’a bas. **Yaklaşan** kesik çizgiyle işaretlenir. Düğmenin ne yaptığını kutunun altında okuyabilirsin. Dar ekranda Hatırlatıcılar bölümüne kaydır. **Esc** ile işareti kaldır veya 12 saniye bekle.

**Tümü düğmesini göster** ve **Zamanı gelen düğmesini göster** komutlarını da deneyebilirsin. Filtreyi seçmek istersen düğmeye kendin bas. Bu yazılı yardım odağı, onay bekleyen taslağı, kayıtları ve uyarıları değiştirmez. Masaüstü, ekran görüntüsü, mikrofon ve model kullanmaz. [Deneme adımları](PILOT.md).

## v0.46.0 · Mikrofon kesilince yazıyla devam et

[Sesli sohbet](web/talk.html) içinde **3 turlu prova → 2. turda izin kaybını dene · Mikrofonsuz** seç. İlk yanıtı bekle. **Yazıyla devam et** seçip “Örnek ver” yaz ve Enter’a bas. Sonra “Özetle” yaz ve Enter’a bas. İlk yanıt korunur. Bu örnek mikrofonu veya tarayıcının izin sorgusunu kullanmaz.

Gerçek bir denemede ilk yanıt tamamlandıktan sonra ikinci veya üçüncü giriş kesilirse **Yazıyla devam et** seçeneğini kullanabilirsin. Geç kalan ses sonucu atılır. Yazı ekrandaki yerel örneklerle sınırlıdır. Görevler değişmez. İlk 60 saniye devam eder.

Sesle dönmek istersen yazı kutusu boşken **Mikrofonla sürdür** seç. Tarayıcı mevcut izni doğrularsa **Onayla ve sürdür** ile yalnızca kalan tur veya turlara dönersin. Tarayıcı sesi bir tanıma hizmetine gönderebilir. İzin doğrulanamazsa yazabilirsin. Durdurma, sekmeyi gizleme veya zaman aşımı sonrasında devam edilemez. [Windows denemesi](VOICE-CHECK.md).

## v0.45.0 · Yarım kalan turu yeniden dene

[Sesli sohbet](web/talk.html) içinde **3 turlu prova → 3. turda kesintiyi dene · Mikrofonsuz** seç. İki yanıtın ardından **Simülasyonu 3. turdan sürdür** ile son yanıtı ekle. Mikrofon izni gerekmez.

Mikrofonla ikinci veya üçüncü turda sessizlik, belirsiz ya da farklı ifade veya 18 saniyelik tanıma sınırı nedeniyle durduğunda **bir kez** aynı turu deneyebilirsin. İlk 60 saniye içinde **yeniden dene** düğmesini seç, açıklamayı incele ve kabul ediyorsan **Onayla ve sürdür** seç. Önceki örnek yanıtlar ekranda kalır. Tarayıcın sesi bir hizmete gönderebilir.

Esc, sekme gizleme, izin kaybı, bağlantı kesilmesi, dil veya mod değişimi ve F5 devam hakkını kaldırır. İsteğe bağlı seslendirme ve süre raporu yeniden seçilir. [Windows denemesi ve raporu okuma](VOICE-CHECK.md).

## v0.44.0 · Hatırlatıcıları ayır

[Ana panelde](web/index.html) en az bir hatırlatıcın varsa üç görünümden birini seç. **Zamanı gelen** süresi dolanları, **Yaklaşan** ilerideki kayıtları, **Tümü** ikisini birden gösterir. Parantezler her gruptaki kayıt sayısıdır. Saatleri eşitse küçük numara önce gelir.

- Filtre yalnızca görünümü değiştirir. Örneğin **Yaklaşan** açıkken süresi dolan satır görünümden çıkar. Uyarıyı yine alırsın. Satırı görmek için **Zamanı gelen** seç.
- Tab ile düğmelere gel. Enter veya Boşluk ile seç. Odaktaki satır zaman geçişiyle gizlenirse odak etkin filtreye döner. Salt okunur profilde de filtreler kullanılabilir.
- Filtre bu sayfada kalır. F5 veya listenin tamamen boşalması **Tümü** seçimini geri getirir. Kaydetme, yedekleme, seslendirme izni ve kaldırma onayı değişmez. [Kısa deneme](PILOT.md).

## v0.43.0 · Geciken hatırlatıcılar

[Ana panelde](web/index.html) aynı anda bekleyen uyarıların sayısını, ilk üç başlığı ve varsa kalan sayıyı gör. **Hatırlatıcılar** listesinde tüm kayıtlar durur. Özet kapansa bile bir kaydı kaldırmak için kendi düğmesini seçip onaylaman gerekir.

- Sekmeye döndüğünde açık alan yeniden okunur. Onay, dinleme veya pencere açıksa özet bekler. Bir zamanlayıcı beş saniyeden fazla gecikmişse yeni eklemeler de denetlenir.
- Açılış ve geri dönüş sessizdir. Sesi açtıysan yalnızca odaktaki görünür panel normal zamanlayıcı turunda yeni gelen uyarıları yerel sesle okuyabilir. Arka planda konuşma bekleme.
- Dönüş özetini Web Locks veya yerel panelde IndexedDB ile teslim geçmişi koordine eder. Normal zamanlayıcı turunda veya ortak depolama yoksa uyarı yeniden görünebilir. Bu bir Windows sistem bildirimi veya cihazlar arası teslim garantisi sağlamaz. [Deneme adımları](PILOT.md).

## Kurmadan dene

ZIP dosyasını ayıkladıktan sonra [web/pilot.html](web/pilot.html) dosyasını tarayıcıda aç. Panelde **Deneme modu** da aynı ekranı açar. Dört adımda örnek görev ekle, adını değiştir, tamamla ve özetini gör. Deneme, kişisel listeni açmaz. F5 ile sıfırlanır. [Deneme ve geri bildirim rehberi](PILOT.md)

### Klavyeyle ilk görev

1. Sayfayı yeni açtığında `Tab` ile **Komut kutusuna geç** bağlantısına gel. `Enter` ile kutuya geç. Ana panelde görevler ve hatırlatıcılar için de geçiş bağlantıları var.
2. Denemede hazır örneği kullan. Ana panelde **Görev ekle Sunum** yaz. `Enter` ile önizle. İlk odak **İptal** düğmesindedir.
3. Vazgeçmek için `Esc` tuşuna bas. Liste değişmez. Denemede cümle kutuda kalır. Ana panelde komutu tekrar yaz.
4. Yeniden önizle. Başlığı kontrol et. `Tab` ile **Onayla** düğmesine geçip `Enter` tuşuna bas. Satırdan başlattığın işlem bittiğinde odak aynı düğmeye döner. Satırı kaldırdıysan ilgili ekleme düğmesine geçer.

### İki komutu karşılaştır

[Deneme modu](web/pilot.html) sayfasının altındaki **İki komutu karşılaştır** bölümünü aç. **Aynı görev** örneğinde “Görev on ikiyi tamamla” ve “Görev 12’yi tamamla” aynı görevi gösterir. **Onay ve iptal** örneğinde işlem engellenir. Cümleleri değiştirerek kendi örneklerini de deneyebilirsin. Bu bölüm mikrofonu açmaz. Deneme listesini ve onay bekleyen taslağı değiştirmez.

## Windows’ta başla

1. GitHub’da **Code → Download ZIP** ile indir. ZIP dosyasına sağ tıkla ve **Tümünü ayıkla** seçeneğini kullan. Yeni bir klasör seç.
2. **BASLAT.cmd** dosyasını aç. Node.js 20 veya üstü bulunuyorsa yerel sunucu başlar. Ek paket kurulmaz. Pencereyi açık tut.
3. Panel otomatik açılmazsa [http://127.0.0.1:48321/](http://127.0.0.1:48321/) adresini aç. İstersen komut satırında bu klasörden `node server.mjs` çalıştır. Bitince bu terminalde Ctrl+C kullan.
4. Node.js yoksa başlatıcı `web/index.html` dosyasını açar. Dosya modunda yapay zekâ etkinleştirilemez. Mikrofon ve kalıcı kayıt desteği tarayıcıya bağlıdır. Dosya modu ile yerel sunucunun listeleri ayrıdır.
5. Görev kutusuna **Görev ekle sunum hazırla** yaz. Önizlemede başlığı kontrol edip **Onayla** düğmesine bas. F5 sonrasında görev kalmalı. Aynı tarayıcı profili ve adresini kullan.
6. Testleri çalıştırmak için **TEST.cmd** dosyasını aç veya `node --test` çalıştır. Bu adım için Node.js gerekir.

Yeni bir listede aşağıdaki örnekler çalışır. Listendeki görev numarasını kullan. Silme ve yeniden ekleme numaraları değiştirebilir.

| Türkçe komut | English command |
| --- | --- |
| Görev ekle sunum hazırla | Add task prepare slides |
| Onaylıyorum | Confirm |
| İptal et | Cancel |
| Görevlerimi göster | List my tasks |
| Görev özeti | Task summary |
| Görev 1 adını Sunum provası olarak değiştir | Rename task 1 to Rehearsal |
| 1. görevi tamamla | Complete task 1 |
| 1. görevi yeniden aç | Reopen task 1 |
| Görev 1 sil | Delete task 1 |
| Kaç görevim kaldı? | How many tasks are left? |
| 10 saniye sonra mola ver | Remind me in 10 seconds to take a break |
| Saat kaç? | What time is it? |

Görev numaraları ve hatırlatma süreleri için 1–99 arasındaki sayıları Türkçe veya İngilizce yazıyla belirtebilirsin. Örneğin **Görev on ikinin adını Prova olarak değiştir** komutu 12 numaralı göreve başvurur. **Yirmi beş dakika sonra mola ver** komutu 25 dakikalık hatırlatıcı önerir. Daha büyük sayılar için rakam kullan. İşlemden önce görev numarasını, adı ve süreyi önizlemede kontrol et.

## Kişisel ve İş profilleri

Üstteki **Kişisel · Düzenleme** düğmesini aç. **İş** ve **Düzenleme** seçeneklerini seç. **Seçimi uygula** ile sayfayı yenile. Her sekme seçimini F5 sonrasında korur. Yeni ve bağımsız bir sekmenin ilk seçimi **Kişisel · Düzenleme** olur. Oturum verilerini kopyalayan tarayıcılar çoğaltılan sekmede ilk seçimi de kopyalayabilir.

1. Önceki görevlerini Kişisel profilinde kontrol et. Uygulama eski kayıtları taşımaz. Dosyayı doğrudan açtıysan adres değiştiğinde eski listeye erişmek için eski kopyadan yedek alıp Kişisel profilinde aç.
2. İş profilinde **Görev ekle Teklif hazırla** yaz ve onayla. F5 ile listeyi kontrol et.
3. **İş · Düzenleme** düğmesine bas, **Salt okunur** seç ve uygula. **Görev özeti** çalışır. **Görev 1 sil** işlem başlatmaz.
4. **Kişisel** ve **Düzenleme** seç. İş profilindeki görev kişisel listede görünmemeli. İş'e döndüğünde görev yerinde olmalı.

| İşlem | Düzenleme | Salt okunur |
| --- | --- | --- |
| Görevleri, hatırlatıcıları ve özetleri görme | Açık | Açık |
| Kayıtlı etkin eklentilerden bilgi alma | Açık | Açık |
| Görev veya hatırlatıcı değiştirme | Onayla | Kapalı |
| Yedek alma ve geri yükleme | Açık | Kapalı |
| Sohbet, eklenti yönetimi, İş profilinde CSV indirme ve uyarı seçeneği | Ayrı ayrı ayarlanır | Kapalı |

**Kapsam.** Bu iki profil aynı bilgisayardaki listeleri düzenlemek içindir. Ekrana erişen biri profili ve modu değiştirebilir. Kullanıcı girişi, işletmeler arası erişim kontrolü ve sunucu tarafında rol denetimi yoktur. Gerçek müşteri verisi ekleme. Görevler ve paketler şifresizdir. Dil tercihi iki profil için ortaktır. Salt okunur moddaki dil değişikliği kalıcı kaydedilmez.

**Geçişten önce** bekleyen komutu tamamla veya iptal et. Geçici eklentiler kapanır. Kaydedilen eklentiler ve önceki sürümleri ilgili profilde kalır. Her profilin hatırlatıcıları yalnızca o profilin açık olduğu panelde görünür. İki listenin de hatırlatıcılarını görmek için profilleri iki ayrı sekmede açık tut. Tarayıcı sekme verilerine izin vermediğinde ayarları kontrol et ve sayfayı yenile.

### Çalışma alanları

[İki örnek alanı dene](web/spaces-demo.html). Stüdyo alanına örnek görev ekle. Ofis alanını aç, sonra Stüdyoya dön. Örnek sayfa tarayıcının kalıcı kayıtlarını okumaz. F5 örneği sıfırlar.

1. Gerçek liste için **BASLAT.cmd** ile [yerel paneli](http://127.0.0.1:48321/) aç. **İş → Düzenleme → Seçimi uygula** yolunu izle. Önceki İş kayıtların **Ana alan** içinde kalır. Kişisel kayıtlar ve Ana alan taşınmaz.
2. **Çalışma alanları** bölümünde örneğin **Atölye** yaz. **Yeni alanı önizle → Onayla ve aç** seç. Alan adları en çok 32 karakterdir. Bir harf veya rakamla başla. Boşluk, tire ve alt çizgi kullanabilirsin. Ana alan ve Default workspace adları ayrılmıştır.
3. Üstte etkin alanı kontrol et. Bir görev ekle, onayla ve F5 ile güncelle. **Çalışma alanları → Ana alan → Alanı aç** ile önceki listeye dön. Aynı tarayıcıda iki sekmede iki farklı alan açabilirsin. Salt okunur modda mevcut alanlara geçebilirsin.
4. Görevler, hatırlatıcılar, proje özetleri, takvim, görev geçmişi, kayıtlı paketler ve şifreli sohbet hafızası her alanda ayrıdır. Dil ortaktır. Her yeni alanda isteğe bağlı modüller başlangıçta kapalıdır. Gerekli işlemleri **Modül izinleri** bölümünden o sekme ve alan için aç. Ana alanın tercihleri değişmez.
5. İş içindeki mod değişiminde alan korunur. Kişisel profilden İş profiline geçtiğinde Ana alan açılır. Alan değiştirirken kaydedilmemiş metni tamamla veya temizle. Geçici komut paketleri kapanır.

**Yedek ve geri dönüş.** Her adlandırılmış alan için **Yedekle ve geri yükle → JSON yedeğini indir** ile her alanı ayrı yedekle. Alt görev varsa v6, yalnızca not veya bağlantı varsa v5, ikisi de yoksa v4 kullanılır. Dosya alanın adını ve benzersiz kimliğini, görevlerini, proje ayrıntılarını ve hatırlatıcılarını içerir. Geçmiş, paketler, izinler ve sohbet hafızası dahil edilmez. Yedek şifresizdir.

- Mevcut alana eksik kayıtları eklemek için o alanı aç ve eşleşen dosyayı **Yedek dosyası seç** ile önizle. Aynı ada sahip farklı kimlikler eşleşmez.
- Alan tarayıcıda yoksa **İş → Düzenleme → Çalışma alanları → Yedekten eksik alanı aç** yoluyla v4, v5 veya v6 alan yedeğini seç. Adı, kimliğin ilk sekiz hanesini, zamanı ve kayıt sayılarını kontrol edip onayla. Kurtarma mevcut alanların üzerine yazmaz. Aynı ad başka bir alanda kullanılıyorsa yedeği ayrı ve temiz bir tarayıcı profilinde dene.
- Site verilerini silmek yerel alanları da siler. Önce her alanı yedekle. Görev notu eklediysen o tarayıcı profilinde v0.25 öncesini açma. Eski sürümü ayrı tarayıcı profilinde, güncelleme öncesi yedekle dene. v0.20 ve öncesi adlandırılmış alanları ve v4 dosyalarını açamaz. Aynı tarayıcı profili ve adreste v0.21 veya üstüne dön.

**Gizlilik.** Adlar ve görevler bu tarayıcıda şifresizdir. Erişimi olan kişiler yerel alanlar arasında geçebilir. Alan kimliği yanlış dosya seçimini önlemeye yardımcı olur. Dosyaya güvenilirlik kazandırmaz. Bu sürümde işletmeler için sunucuda kimlik doğrulama veya yetki denetimi yoktur. Gerçek müşteri verileri kullanma.

### Modül izinleri

[Deneme ekranında](web/modules-demo.html) gerçek kayıtlara dokunmadan İş profilinde **CSV indirme** seçimini kaldır. **Önizle → Onayla** ile değişikliği uygula. Raporu görüntüleme açık kalır. Profili veya modu değiştir ve geri dön. F5 ile örnek sıfırlanır.

Ana ekranda önce profili seç. Sayfanın altındaki **Modül izinleri** düğmesini aç. Düzenleme modunda işlemleri seç, önizle ve onayla. Ana ekran yenilenir. Seçimler yalnızca o sekmedeki o profil için geçerlidir ve F5 sonrasında korunur. Kişisel ve Ana alan için mevcut ayarlar korunur. Adlandırılmış alanlarda işlemler ilk açılışta kapalıdır. Bir sekmeyi çoğaltırsan tarayıcı başlangıç ayarlarını kopyalayabilir.

| Seçim | Kapattığında ne olur? |
| --- | --- |
| Sohbet | Ana ekrandan sohbet ve hafıza penceresi açılmaz. Bu panel AI durumunu sorgulamaz ve soru göndermez. |
| Eklenti yönetimi | Paket ekleme ve değiştirme kapanır. Etkin komutlarla sorgu yapabilirsin. |
| CSV indirme · İş | Rapor ekranda kalır. CSV indirme düğmesi kapanır. |
| Takvim uyarıları · İş | Takvim ve görevler çalışır. Bildirim açma düğmesi kapanır. Tekrar izin versen bile uyarıları takvimden ayrıca başlatman gerekir. |

Görevler ve JSON yedekleri bu ayarlardan etkilenmez. Geçici paketler yenilemeyle kapanır. Kaydedilmemiş görevlerin veya hatırlatıcıların varsa önce JSON yedeği al. Kaydın çalıştığı ortamda yedeğini kontrol edip geri yükle. Okunamayan modül tercihleri isteğe bağlı işlemleri kapatır. Yeniden kaydetmeden önce seçimleri gözden geçir.

Bu tercihler tarayıcıdaki yanlış işlemleri azaltır. Aynı cihazı kullananlar tercihleri değiştirebilir. Sunucu uçları, bağımsız deneme ekranları, diğer sekmeler ve tarayıcının site izinleri ayrı kalır. İşletme verileri için sunucu tarafında kullanıcı doğrulaması ve erişim denetimi gerekir.

## İş paneli

**Önce örnekle dene.** [İş paneli denemesi](web/work-demo.html) altı örnek görevle açılır. Görevi düzenle ve önizle. İptal et veya onayla. Bu sayfa gerçek görevlerini okumaz. F5 örnekleri sıfırlar.

**Kendi İş listenle kullan.** Node.js 20 veya üzeriyle **BASLAT.cmd** ya da `node server.mjs` çalıştır. [Ana ekranı](http://127.0.0.1:48321/) aynı tarayıcı profilinde aç. Bu özellik için yerel sunucu ve tarayıcıda kayıt izni gerekir. Dosyadan açılan eski listeni önce JSON olarak yedekle.

1. **İş · Düzenleme** seç ve uygula. Üst çubuktan **İş paneli** düğmesine bas. Bir görev için **Düzenle** veya **Yeni görev** seç.
2. Örneğin **Mobil menüyü dene** yaz, projeyi **Web sitesi** olarak ayarla, bugünün tarihini ve **Devam ediyor** durumunu seç. **Önizle → Onayla** ile kaydet. Görev kaydedildi mesajını bekle. F5 aynı paneli açar. Filtreler sıfırlanır ve onaylanmamış değişiklikler kaybolur.
3. Projeyi seçip **Bugün** filtresini dene. **Ana ekran** ile dön ve görevi tamamla. İş panelini açtığında **Tamamlandı** sütununa taşınmış olmalı. Ana ekrandan yeniden açınca önceki açık durumuna döner.
4. **Salt okunur** modda filtreler çalışır, düzenleme kapalıdır. Bu yerel ayarı tarayıcıyı kullanan herkes değiştirebilir.

Proje adı isteğe bağlıdır ve en çok 60 karakterdir. İlk görevle birlikte proje adı önerilere eklenir. Son görev kaldırıldığında öneri kaybolur. Görev adları etkin çalışma alanında benzersizdir. Teslim günü cihazın yerel takvimine göredir. Tamamlanmış görevler gecikmez. Teslim tarihi otomatik hatırlatıcı oluşturmaz. Açık hatırlatmaları görmek için ana ekranı kullan. Aynı kayıt başka sekmede değişirse düzenlemeyi kapatıp yeni değerleri kontrol et.

### Alt görevler

[Örneği aç](web/work-demo.html#steps). “Mobil menüyü test et” görevinde ilk adım tamamlandı. İkinci adımı işaretle, oklarla sıralamayı değiştir, **Önizle** ve **Kaydetmeyi onayla** düğmelerini kullan. Kartta **2 / 3** görünür. Örneği yenilemek başlangıç verilerini getirir.

- Kalıcı kullanım için **İş → Düzenleme → İş paneli** yolunu izle. Kartta **Alt görev ekle** veya **Alt görevler** düğmesini seç. Son satırda Enter ile adım ekle. Her görevde en fazla 30 farklı adım olabilir. Başlık sınırı 100 UTF-16 birimidir. Bazı emojiler iki birim kullanır.
- Adımlar tek seviyelidir. Tüm adımları bitirsen bile ana görevin durumuna sen karar verirsin. İptal veya Esc taslağı kapatır. Başka bir sekme veriyi değiştirmişse listeyi yeniden aç. Salt okunur görünümde listeyi inceleyebilirsin.
- Liste varken görev tek başına silinemez. Listeyi kaldırmak için tüm satırları × ile çıkar, önizle ve **Kaldırmayı onayla** düğmesini kullan. Geri alma için değişiklikten önce alt görev geçmişini ayrıca aç. Alanı veya tüm listeyi temizlemek alt görevleri de siler. Önce yedek al.
- Adımlar bu tarayıcıda ve İş yedeğinde şifresiz tutulur. Adım başlıkları CSV’ye veya yapay zekâya gönderilmez. Bu yerel alanlar kurumsal kullanıcı doğrulaması sağlamaz. Gizli bilgi girme.

**v6 İş yedeği** yalnızca alt görev varsa oluşturulur. Ana alan ve adlandırılmış alanlar için v0.27.0 veya üstünü kullan. Varsa notlar, öncelikler ve bağlantılar da korunur. Yedek karşılaştırması başlıkları göstermeden adım sayısını, tamamlananları ve değişen listeyi belirtir. Sıra farkı bile çakışma sayılır. Aynı görevdeki çakışan liste ve bağlantılı zincir üzerine yazılmaz. Eski yedekler yerel alt görevleri silmez. Güncelleme öncesi her alanı ayrı yedekle. Eski sürüme dönmek için ayrı bir tarayıcı profili ve güncelleme öncesi yedek kullan.

### Görev notları ve öncelik

[Altı örnek görevle dene](web/work-demo.html#notes). Gerçek liste için **İş → Düzenleme → İş paneli → Görev notları** yolunu kullan. Liste etkin çalışma alanının tüm projelerini kapsar.

1. Görev adına, numarasına veya not metnine göre ara. Öncelik filtresini seç. Not eklenmemiş görevlerin önceliği normaldir.
2. Bir görev seç. Not yaz, öncelik belirle veya aynı alandan önce tamamlanacak tek bir görev seç. Not sınırı 500 UTF-16 birimidir. Bazı emojiler iki birim kullanır.
3. **Önizle** ile kayıtlı ve yeni değerleri karşılaştır. **İptal** kaydetmez. **Kaydetmeyi onayla** ile kaydet. Başka sekmede değişiklik olmuşsa pencereyi kapatıp güncel kaydı incele.
4. Karttaki etikete basarak tekrar aç. Etiket bağlı görevin durumunu gösterir. Bağlantı iş sırasını hatırlatır ve tamamlamayı engellemez. Döngüler reddedilir. **Salt okunur** modda notlar görülebilir.

**Silmeden önce** görev notunu ve o göreve yönelen bağlantıları kaldır. Bağlantıyı kaldırırken notu korumak için **Bağlantı yok** seçip kaydet. **Not ve ayarları kaldır** onaylandığında üç alan da temizlenir. Bağlantılı veya notlu görevler tekil silmeden ve görevi kaldıracak geri alma işlemlerinden korunur. Ana ekrandan tüm listeyi silmek notları da kalıcı olarak siler.

Notlar bu tarayıcıda ve İş yedeklerinde şifresizdir. Görev geçmişine, rapor CSV’sine ve yapay zekâ isteklerine eklenmez. Eski notları geri alma yoktur. Gizli bilgi yazma. Gerçek müşteri verisi için sunucu tarafında kimlik doğrulaması ve erişim denetimi gerekir.

### Cümleyle planla

[Örnekleri dene](web/work-demo.html#schedule) veya **İş → Düzenleme → İş paneli → Cümleyle planla** alanını aç. Bu kutu Türkçe ve İngilizce yazılı kalıpları tarayıcıda işler. Ana ekrandaki komutlar ve sesli giriş aynı şekilde çalışmaya devam eder.

| Yazdığın cümle | İlk taslak |
| --- | --- |
| Yarın saat 10:00 Sunumu gözden geçir | Yarın tek görev ve bir hatırlatıcı |
| 29 Şubat 2028 Arazi notlarını düzenle | Belirtilen gün tek görev, saat yok |
| Her pazartesi ve cuma saat 10:00 Proje kontrolü | Bugünden başlayarak 14 gün içinde dört tarih |
| 3 hafta boyunca her hafta içi saat 9'da Toplantı | 21 gün içinde 15 iş günü |
| Her gün Proje kontrolü. Kapalı günleri atla. | Yedi gün içinde yalnızca çalışma takvimindeki açık günler |
| Her gün Günlük notları düzenle | Bugün dâhil yedi gün |
| Her ay İlerleme raporu hazırla | Bu ay ve sonraki iki ay, başlangıç günü esas alınır |

1. Günü veya tekrar kuralını başa, varsa saati ardından, görev adını sona yaz. **Taslak oluştur** veya Enter ile alanları doldur. Örnek düğmeleri yalnızca metni değiştirir.
2. Etkin alanı, varsa seçili projeyi, tarihleri, saati ve başlığı kontrol et. Hepsini düzenleyebilirsin. Gün değişirse cümleden yeni bir taslak oluştur. **Önizle** ile kaydedilecek tarihleri gör. **Esc** taslağı kapatır ve cümleyi kutuda tutar.
3. **Onayla ve ekle** seçeneği tarihli görevleri kaydeder. Aynı tarihli başlıkları atlar. Saat geçmişse bugünün görevi eklenebilir ve geç kalmış hatırlatıcı atlanır. Her görev ve hatırlatıcı bağımsızdır. Hatırlatma için o alanın ana ekranını açık tut.

**Kapsam.** Tek başına “cuma” bugün dâhil ilk cumadır. Tarihi yıl belirterek yazabilirsin (`2028-02-29`, `29.02.2028`, `29 Şubat 2028`). Saat cihazın yerel saatidir. Günlük ve haftalık cümlelerde 1–28 günlük süre belirtebilirsin. Daha uzun aralıklar için taslaktaki bitiş tarihini değiştir. Cümle en çok 240, başlık en çok 87 karakter olabilir. Birden çok saat, istisna veya belirsiz tarih için ayrı taslaklar ya da el ile düzenlenen formu kullan. Yazdığın cümle kayda eklenmez. Başlık ve seçilen alanlar yerel görev verisidir. Deneme sayfasını yenilediğinde altı örnek göreve dönersin.

### Planları yönet

[Örnek planla dene](web/work-demo.html#batch). Dört tarihli örnek planın son görevi tamamlandı. Üç görev seçilebilir. Birinin işaretini kaldır, **Geri almayı önizle** ile kalan iki görevi kontrol et. İptal et veya onayla. Örnekte F5 ilk on görevi geri getirir.

1. Kendi listende **İş → Düzenleme → İş paneli** yolunu izle. Kalıcı plan yönetimi istiyorsan **Görev geçmişi** bölümünden geçmişi planı oluşturmadan önce aç. Bu tercih isteğe bağlıdır.
2. **Tekrarlayan görev** veya **Cümleyle planla** ile tek onayda en az iki yeni görev ekle. **Planları yönet** bölümünde doğru çalışma alanını ve planı kontrol et. Yalnızca o onayda eklenen kayıtlar gruba girer. Daha eski sürümlerdeki görevler ve yedekten aktarılan görevler ad benzerliğine göre gruplandırılmaz.
3. Geri almak istediğin tarihleri seç. Tamamlanan, başlatılan, düzenlenen, silinen ya da daha önce geri alınan görevler korunur. Görev tekrar ilk hâline dönse bile sonraki bir işlem geçmişte etkinse seçilemez.
4. Hatırlatıcılar başlangıçta korunur. İlgili kutuyu işaretlersen yalnızca seçilen görevlerle birlikte oluşturulan ve numarası, adı ve zamanı aynı kalan hatırlatıcılar da kaldırılır. Eklemeyi tekil olarak geri almak hatırlatıcıları etkilemez.
5. **Geri almayı önizle** ile görevleri ve hatırlatıcı numaralarını incele. **İptal** veya **Esc** kayıtları korur. **Geri almayı onayla** işlemi kalıcıdır. Önce gerekirse JSON yedeği indir. Başka sekmede değişiklik olduysa listeyi yeniden incele.

**Geçmiş kapalıysa** son planı yalnızca aynı sayfada, ilk değişikliğe veya yenilemeye kadar geri alabilirsin. Kısmi geri alma da bu süreyi bitirir. **Geçmiş açıksa** planın tüm ilk ekleme kayıtları son 50 değişiklik arasında kaldığı sürece seçim yapabilirsin. Görev numaralarını, ekleme sırasını ve hatırlatma zamanlarını bağlayan küçük bir yerel kayıt tutulur. Geçmişi temizlemek bu bağlantıları siler. Yedekler görevleri ve hatırlatıcıları taşır. Geçmiş ve geri alma bağlantıları yedeklenmez. İşletmelerin gerçek verileri için sunucu tarafında kimlik doğrulama ve yetkilendirme ayrıca gerekir.

### Tekrarlayan görev

[Örnek planı aç](web/work-demo.html#repeat). Kendi listende **İş · Düzenleme → İş paneli → Tekrarlayan görev** yolunu izle. Penceredeki alan adını kontrol et.

1. Göreve ad ver ve istersen proje seç. **Haftalık** ile pazartesi ve cuma günlerini seç. Bugünden başlayarak 14 günlük aralıkta dört tarih görmelisin. **Aylık** seçersen 31 Ocak'tan sonra şubatın son günü, ardından 31 Mart gelir.
2. İstersen yerel saat seç. **Önizle** ile tarihleri, hatırlatma saatlerini, atlanan kayıtları ve varsa geçmişten düşecek kayıt sayısını incele. **İptal** veya **Esc** değişiklik yapmaz. **Onayla ve ekle** bütün planı etkin alana tek seferde kaydeder. Liste değişirse, gün dönerse veya planlanan saat geçerse tekrar önizle.
3. Her tarih **Haftalık kontrol · 2028-01-31** gibi ayrı bir görev olur. İki uç dâhil en çok 366 gün ve tek onayda en çok 50 yeni görev seçebilirsin. Ad için 87 karakter ayrılır. Geçmiş günler atlanır. Aynı alanda tarihli başlık kullanılıyorsa farklı proje veya tamamlanmış görev olsa bile o tarih ve hatırlatıcısı atlanır. Başlığı değiştirirsen yeniden planlama eski adı boşta görebilir.
4. Hatırlatıcılar bağımsızdır. Bugünün saati geçmişse sadece görev eklenir. Aynı tarihli başlıkla kayıtlı bir hatırlatıcı korunur. Yaz saati geçişinde olmayan saat reddedilir, iki kez yaşanan saatin ilk karşılığı kullanılır. Kayıt sonrasında saat dilimini değiştirirsen hatırlatma anı sabit kalır. Hatırlatma için o alanın **Ana ekran** sekmesini açık tut. Deneme sayfası hatırlatma iletmez.
5. Görevleri tek tek düzenle veya kaldır. Geçmiş açıksa son 50 görev değişikliğinden seçim yapabilirsin. Görevi silmek, tamamlamak veya geri almak hatırlatıcıyı etkilemez. Gerekirse ana ekrandan ayrıca kaldır. Otomatik uzatma yok. Aynı onayla eklenen görevler için **Planları yönet** bölümünü kullan. Yeni görevler ve hatırlatıcılar mevcut İş yedeğine girer. Geçmişi geri yüklemek için yedek kullanılamaz.

#### Kapalı günleri atlama

**İş yükü → Çalışma takvimi** ile haftalık çalışma günlerini ve özel kapanışları ayarla. Ayar yoksa yedi gün de açıktır. **Tekrarlayan görev** içinde **Kapalı günleri atla** seçimi yalnız bu taslak için geçerlidir. Varsayılan olarak kapalı günler plana dâhil edilir ve önizlemede işaretlenir.

- **Cümleyle planla** kutusunda `Her pazartesi, çarşamba ve cuma saat 10:00 Proje kontrolü. Kapalı günleri atla.` yaz. Komutun sonuna nokta veya virgülden sonra eklenen “Kapalı günleri atla” seçimi işaretler. İstersen önizlemeden önce değiştir. Bu kalıp yalnızca İş panelindeki yazılı planlama kutusunda çalışır.
- **Önizle → Atlanan kapalı günler** altında tarihleri ve nedenlerini incele. Önce geçmiş tarihler ve mevcut görev adları elenir. İki nedenle kapalı olan gün bir kez, özel kapanış olarak görünür. Bitiş tarihi uzamaz. Atlanan günlere görev veya hatırlatıcı eklenmez.
- En fazla 50 yeni görev sınırı elemeden sonra uygulanır. Yeni tarih kalmazsa onay düğmesi görünmez. Başka bir sekmede takvim değişirse önizlemeyi yenile. Ayar okunamıyorsa atlama durur. Filtresiz planı kullanırsan kapalı gün denetiminin yapılamadığı belirtilir.
- [Örnekte](web/work-demo.html#workdays) pazar her hafta kapalıdır. İlk çarşamba için özel kapanış vardır. Hazır cümleyi önizlediğinde yedi günün beşi seçilir. **Düzenle** ile işareti kaldırıp yeniden önizlersen yedi tarih ve iki uyarı görürsün. F5 örneği sıfırlar.

### Plan yükünü kaydetmeden incele

İş panelinde bir kez veya düzenli tekrarlanacak görevleri önizlerken **Günlük iş yükü** bölümünü kullan. Her satır, görev eklenirse o gün teslim edilecek açık ana görev sayısının nasıl değişeceğini gösterir. Seçili alandaki bütün projeler sayılır. Geçmiş, zaten kayıtlı veya isteğinle atlanan kapalı tarihler hesap dışıdır. Tarihsiz ve tamamlanmış görevler ile alt adımlar sayılmaz.

- Eşik **İş yükü** ekranından alınır. Başlangıç değeri 3’tür. Önizlemede 1–20 arasında farklı değerleri deneyebilirsin. Bu tercih yalnızca o taslakta geçerlidir. Düzenlemeye dönersen korunur.
- **3 → 4** eşik 3 iken uyarı verir. **2 → 3** eşiğe tam ulaşır. Hatırlatıcı çakışmaları ayrı sayılır. Yalnızca yeni kurulacak bir hatırlatıcıyla aynı dakikaya denk gelen mevcut hatırlatıcılar işaretlenir. Aynı dakikada iki kayıt varsa özet bir gün, satır iki kayıt gösterir.
- **İlk uyarıya git** ile tarihi incele. **Düzenle** ile saati değiştirip tekrar önizleyebilirsin. Jarvis uyarı nedeniyle görev atlamaz ya da tarih taşımaz. Yalnızca **Onayla ve ekle** kaydeder. Başka bir sekmede liste değişirse yeniden önizle.

[Örnekte](web/work-demo.html#capacity) **Taslak oluştur → Önizle** seç. Yarının eşiği aşılır ve iki gün sonrasında bir hatırlatıcı çakışır. Eşiği 4 yapınca sadece çakışma kalır.

#### Yalnızca çakışan tarihte saati değiştir

[Örnekte](web/work-demo.html#capacity) **Taslak oluştur → Önizle** seç. **İlk uyarıya git** ile doğrudan çakışmayı bulmak için eşiği 4 yap. İki gün sonrasındaki 10:00 hatırlatıcısı için **10:15**, **09:45** ve **10:30** önerilir. 10:15'i seç. O satır **10:00 → 10:15** olarak değişir. Diğer tarihler, görevler ve mevcut hatırlatıcılar korunur.

- Öneriler yalnızca bu çalışma alanındaki kayıtlı hatırlatıcıların dakikalarına bakar. Harici takvimler, toplantı süreleri ve kişinin müsaitliği kontrol edilmez.
- Aynı yerel günde ilk saatin iki saat öncesine ve sonrasına kadar 15 dakikalık adımlarla en yakın üç seçenek aranır. Eşit uzaklıkta geç olan önce gelir. Geçmiş veya dolu dakikalar ve saat değişiminde bulunmayan saatler atlanır. Uygun saat yoksa ilk saati koruyabilir, hatırlatıcıyı atlayabilir veya planı düzenleyebilirsin.
- Birden fazla tarihe farklı saatler seçebilirsin. **İlk saate dön** yalnız o satırı geri alır. Günlük eşiği değiştirmek seçimleri korur. **Düzenle** tarih bazlı seçimleri sıfırlar ve tüm planın ortak saatine döner.
- **İptal** hiçbir şey yazmaz. **Onayla ve ekle** son önizlemeyi kaydeder. Başka bir sekme kayıtları değiştirirse veya bir hatırlatıcı saati geçerse yeniden önizle ve saatlerini tekrar kontrol et. Geri alma, seçilip kaydedilen saatlerle çalışır.

#### Birden fazla saati onaydan önce karşılaştır

[Saat örneğini](web/work-demo.html#times) açıp **Taslak oluştur → Önizle** seç. Dört gün için çakışma görünür. **İlk önerileri dene · 3** ile üç günü değiştir. **Değişen saatler** listesi tarih sırasıyla 10:00 → 10:15, 10:00 → 09:45 ve 10:00 → 10:30 gösterir. Dördüncü günün yakınındaki tüm seçenekler dolu. **İlk uyarıya git** ile kontrol et. Bu haliyle onaylarsan o gün saat 10:00 için ikinci bir hatırlatıcı eklenir.

- Toplu deneme düğmesi ilk önizlemede en az iki gün için öneri varsa görünür. Sayı, hâlâ önerisi olan çakışmaları gösterir. Önceden seçtiğin saatler korunur.
- Özetteki bir satır seni ilgili güne götürür. **İlk saate dön** o tarihi, **Tüm saatleri sıfırla** elle seçtiklerin dâhil tüm değişiklikleri ortak saate döndürür. Geri aldığın tarih bir sonraki toplu denemeye tekrar katılır.
- **Saat değişikliklerini incele** ile listenin sonundan özete dön. Tek bir önerinin bile süresi geçerse toplu seçim uygulanmaz. Tekrar önizle. **Onayla ve ekle** seçilene kadar her şey taslaktır.

#### Görev kalsın, o gün yeni hatırlatıcı eklenmesin

[Saat örneğinde](web/work-demo.html#times) **Taslak oluştur → Önizle → İlk önerileri dene · 3 → İlk uyarıya git** seç. Dördüncü gün için **Hatırlatıcıyı atla** düğmesine bas. **Yalnızca görev** görünür. Çakışma sayısı sıfıra iner. Yedi görev yerinde kalır ve yeni hatırlatıcı sayısı bir azalır. Önceden kayıtlı hatırlatıcılara dokunulmaz.

- Her yeni hatırlatıcı için ayrı seçim yapabilirsin. Teslim tarihi, iş yükü ve eşik uyarıları değişmez. Saat geçmişse veya aynı başlıkla eski bir hatırlatıcı zaten varsa o satıra yeni hatırlatıcı kurulmaz ve düğme gösterilmez.
- **Atlanan hatırlatıcıları incele** ile özete dön. Tarihi seç. **Geri ekle** o gün için seçtiğin saati geri getirir. O saat artık geçerli değilse yeni önizleme gerekir. **İlk önerileri dene** ve **Etkin saatleri sıfırla** atlanan günleri kapalı tutar.
- **Düzenle** ile forma dönmek saat ve atlama tercihlerini sıfırlar. **İptal** kayıt yapmaz. **Onayla ve ekle** yalnızca son taslağı kaydeder. Onaydan sonra aynı planı tekrarlamak mevcut görevlerin eksik hatırlatıcılarını tamamlamaz.

### Kayıtlı bir görevden hatırlatıcı ekle

**İş → Düzenleme → İş paneli** yolunu izle. Açık bir görev kartında **Hatırlat** seç. Örneğin bir planı görev olarak kaydettikten sonra eksik hatırlatıcıyı buradan oluşturabilirsin.

1. Görev numarasını ve alanı kontrol et. Tarih, bugünden önce olmayan teslim gününe ayarlanır. Teslim tarihi yoksa veya geçmişse bugün seçilir. Tarihi değiştirebilirsin. Yerel saati girip **Önizle** seç.
2. Aynı alanda aynı başlık ve dakika varsa ikinci kayıt engellenir. Karşılaştırma büyük ve küçük harfleri, aksan ve boşluk farklılıklarını birleştirir. Başka bir başlık o dakikayı kullanıyorsa yakın bir saati önizleyebilir veya **Aynı dakikaya ekle** ile çakışmayı onaylayabilirsin.
3. Teslimden sonraki ve kapalı günlerde uyarıyı incele. Saat önerisi yalnızca taslağı değiştirir. **Onayla ve ekle** bir hatırlatıcı kaydeder. **İptal** ve Esc kayıt yapmaz. Liste, gün veya seçili saatin karşılığı değişirse güncel görevden tekrar başla.
4. Aynı alanın **Ana ekran → Hatırlatıcılar** bölümünü açık tut. Uyku veya arka plan kısıtlamaları hatırlatmayı geciktirebilir. Kaldırmak için listedeki hatırlatıcıyı seçip onayla.

Görev numarası yalnızca kaynak görevi seçmek için kullanılır. Hatırlatıcıya o andaki başlık kopyalanır. Aynı başlıkla planlanmış diğer saatler bilgilendirme amaçlıdır. Görevi sonradan değiştirmek, tamamlamak, silmek veya planı geri almak bu ayrı hatırlatıcıyı değiştirmez. Geçmiş kapalıysa yeni bir kayıt önceki planın geçici geri alma seçeneğini sonlandırır.

### Hatırlatıcının saatini değiştir

**İş → Düzenleme → İş paneli → Hatırlatıcılar** ile etkin alandaki bir kaydı seç. Bu düğme en az bir hatırlatıcı varsa görünür. Proje filtresinden bağımsız olarak alandaki tüm hatırlatıcılar listelenir. Yaklaşan kayıtlar önce gösterilir.

1. Numarayı, başlığı ve kayıtlı saati kontrol et. Gelecekteki bir gün ve yerel saat seç. Bugün için henüz geçmemiş bir dakika da seçebilirsin.
2. **Önizle** ile iki zamanı karşılaştır. Aynı dakika değişiklik sayılmaz. Aynı başlık ve dakikada ikinci kayıt oluşturulmaz. Başka bir başlıkla çakışmada bir öneriyi seç veya **Aynı dakikaya taşı** ile açıkça onayla.
3. **Değişikliği onayla** seçilen kaydı yeni dakikanın başına taşır. Kimlik ve başlık korunur. **İptal** veya Esc kayıt yapmaz. Aynı alanın ana ekranını açık tut. Sekme uyursa hatırlatma gecikebilir.
4. **Saat değişikliğini geri al → Geri almayı onayla** önceki zamanı saniye ve milisaniyeleriyle geri getirir. Yalnız son değişiklik için, eski zaman gelecekteyken ve başka kayıt değişmemişken kullanılabilir. Eski zamanda aynı adlı başka bir uyarı varsa seçenek sunulmaz. F5 veya sayfadan çıkış bu geçici seçeneği bitirir.

Teslim tarihi ve plan geçmişi değişmez. Eski plan geri alınırken yalnızca planın özgün kimlik, başlık ve zamanıyla eşleşen hatırlatıcılar kaldırılabilir. Saati değişmiş bir kayıt korunur. Özgün zamanı geri yüklersen kayıt tekrar eşleşebilir. Geçmiş kapalıysa kayıt işlemi önceki planın geçici geri alma seçeneğini bitirir. [Çevrimdışı örneği dene](PILOT.md).

### İş yükü ve teslim planlama

**İş paneli → İş yükü** ekranı bugünden itibaren yedi günlük açık teslimleri gösterir. Oklarla önceki veya sonraki yedi güne geç. Bir çubuğu seçerek o günün görevlerini incele. Proje filtresi ve günlük eşik sayfa yenilenince sıfırlanır. Eşik başlangıçta 3’tür ve 1–20 arasında değiştirilebilir. Tam eşikteki gün normaldir. Her açık ana görev bir kez sayılır. Çalışma süresi, kişi kapasitesi ve alt görev sayıları hesaba katılmaz.

**Yoğun günler** seçili aralıkta eşiği aşan gün sayısını gösterir. Altındaki liste bu günlerdeki tüm açık işlerdir. **Geciken**, **Önceki görev açık** ve **Tarihsiz** filtreleri seçili projenin tüm tarihlerini tarar. Aynı görev birkaç grupta görünebilir. Doğrudan bağlı önceki görev aynı çalışma alanında başka bir projede olabilir.

1. [Örneği aç](web/work-demo.html#workload). Bugün dört görev var. Eşiği 4 yapınca yoğun gün sayısı sıfıra iner. Eşiği tekrar 3 yap.
2. **Yoğun günler → Tanıtım sayfasını yayımla → Tarihi değiştir → 3 gün sonra → Önizle** yolunu izle. Tüm alanda bugünkü sayı 4’ten 3’e düşecek. Önceki görev uyarısını oku. İptal et ve hiçbir şeyin değişmediğini doğrula.
3. Tekrar önizle ve **Tarihi onayla** düğmesine bas. Toplam altı açık teslim seçili aralıkta kalır. Örnekte F5 başlangıç verisini geri yükler.

Gerçek panelde önizleme tüm projeleri kapsar. Geçmiş günler, yoğunluk ve doğrudan bağlantılar için uyarı verilir. Yalnız seçilen görevin teslimi onayla değişir. Hatırlatıcılar ve tekrarlayan görevlerin başlıklarındaki tarihler olduğu gibi kalır. Görev geçmişini önceden açtıysan kaydı geçmişten geri alabilirsin. Salt okunur modda veya geçmiş bozuksa tarih değiştirilemez. Sekmedeki kayıt veya gün değişirse yeniden incele. Ekran yerel çalışır ve yedek biçimi değişmez.

### Çalışma alanına özel takvim

**İş paneli → İş yükü → Çalışma takvimi** yolunu izle. Başlangıçta haftanın yedi günü de açıktır. Örneğin cumartesi çalışan bir ekip yalnızca pazarı kapatabilir. En az bir çalışma günü seç. Belirli bir günü kapatmak için tarihi seçip **Ekle** düğmesine bas. Listede en fazla 366 ayrı tarih olabilir. Bir tarihi kaldırmak için yanındaki × işaretini kullan.

- **Önizle** kayıtlı ayarı, yeni düzeni ve tüm alanda kapalı günlere denk gelecek açık teslim sayısını gösterir. **Takvimi onayla** kaydeder. **Sıfırla** da onay gerektirir. Salt okunur modda yalnızca ayarları görebilirsin.
- İş yükü ve aylık takvim kapalı günleri işaretler. **Kapalı güne denk gelen** filtresi seçilen projenin tüm tarihlerine bakar. Tarih önerileri kapalı günleri atlar. Elle böyle bir tarih seçersen tek görev önizlemesinde uyarı görürsün. Mevcut teslimler, tekrar kuralları ve hatırlatıcılar kendiliğinden değişmez.
- Ayarlar yerel ve şifresizdir. Görev geçmişi takvim değişikliklerini geri almaz. Hasarlı bir takvimde öneriler durur. Görevlerin görünür kalır. Takvimi inceleyip sıfırlayabilir veya kendi yedeğini yükleyebilirsin.

**İki ayrı yedek al.** Görev yedeği takvimi içermez. Gerçek panelde **Kayıtlı takvimi indir** ile onaylanmış ayarları ayrıca sakla. JSON dosyasında biçim, sürüm, alan kimliği ve günler vardır. **Yedeği incele** ile en fazla 8 KiB boyutunda bir takvim dosyası seçip değişikliği onayla. Ana alanın yedeği yalnızca ana alana yüklenir. Adlandırılmış alanda kimlik aynı olmalıdır. Aynı adla yeni alan oluşturmak yetmez. Yeni bir tarayıcıda önce adlandırılmış alanı görev yedeğinden kurtar. Kimlik kontrolü yanlış dosya seçimini önlemeye yardımcı olur. Dosya şifreli veya imzalı değildir.

[Çevrimdışı örnekte](web/work-demo.html#workload) bugünü listeye ekleyip önizle. Dört açık teslim görünür. Örnekte dosya işlemleri yoktur ve F5 başlangıç ayarlarını geri getirir.

### Tarih önerileri

**İş yükü → Tarihi değiştir** veya **Tarih ekle** penceresinde **Tarih öner** düğmesini seç. Bugün dâhil 14 takvim günü incelenir. Listede başka bir hafta veya tek proje seçili olsa da sayılar etkin çalışma alanının tüm projelerini kapsar. Her seçenek, bu görev eklenirse açık teslim sayısının nasıl değişeceğini gösterir.

| Görev önceliği | Sıralama |
| --- | --- |
| Yüksek | Önce en erken gün |
| Normal | Önce mevcut teslimi geciktirmeyen günler, her grupta en az teslim olan gün |
| Düşük | Önce en az teslim olan gün, gerekirse mevcut tarihten sonrası |

Eşitlikte erken gün öne çıkar. En fazla üç seçenek görünür. **Yalnız hafta içi** çalışma takvimine ek olarak cumartesi ve pazarı dışarıda bırakır. Her yeni düzenlemede kapalı başlar. Resmî tatilleri kendin ekleyebilirsin. Mesai saatleri ve çalışma süreleri hesaba katılmaz.

- Mevcut tarihin kendisi ve bir eklemeyle eşiği aşacak günler elenir. Eşiğe tam ulaşmak serbesttir.
- Yalnızca doğrudan bağlı açık görevler denetlenir. Önerilen tarih önceki görevden sonra ve en erken bağlı teslimden önce olmalıdır. Bu görevlerden biri tarihsizse veya uygun gün yoksa açıklama gösterilir. Diğer görevler taşınmaz.
- [Örnekte](web/work-demo.html#workload) **Tanıtım sayfasını yayımla → Tarihi değiştir → Tarih öner** yolunu izle. Günlük eşik 3 ve hafta içi filtresi kapalıyken ilk seçenek bugünden iki gün sonrasıdır. Bir önceki iş yarın teslim edilecek. Önerilen günün sayısı 1’den 2’ye çıkacak.
- Seçeneğe basınca yalnız önizleme açılır. **İptal** kaydetmeden kapatır. **Düzenle** ile başka bir tarih seçebilirsin. Mevcut manuel tarih girişi ve kısayollar kullanılabilir. Yalnız **Tarihi onayla** kaydeder.

Kurallar cihazda çalışır. Öneriler saklanmaz. Görev içeriği herhangi bir modele veya harici servise gönderilmez.

### Teslim takvimi ve uyarılar

**İş paneli → Takvim** yolunu izle. [Çevrimdışı örnekte](web/work-demo.html#calendar) bugünün göreviyle başla. [Kendi takvimin](http://127.0.0.1:48321/work.html#calendar) için yerel sunucuyu çalıştır. F5 takvimi bugüne döndürür. Gerçek listede onaylı değişiklikler korunur. Örnekte F5 ilk altı görevi geri getirir.

1. Ayı ve projeyi seç. Bir güne basarak o güne ait açık ve tamamlanmış görevleri incele. Günler arasında oklarla, haftanın başı ve sonu arasında Home ve End ile, aylar arasında Page Up ve Page Down ile geçebilirsin.
2. Takvimdeki sayı açık görev adedidir. ✓ o güne ait bütün görevlerin tamamlandığını gösterir. **Sonraki 7 gün** yarından itibaren yedinci gün dâhil açık teslimleri gösterir. **Geciken** geçmiş aylardaki açık işleri de kapsar. **Tarihsiz** eski ve açık görevleri de gösterir.
3. Bir gün seçip **Yeni görev** düğmesine bas. Gün ve seçili proje hazır gelir. **Önizle → Onayla** ile ana ekrandaki aynı İş listesine kaydet. Bir görevi düzenlemek ve silmek için de aynı onay adımları geçerlidir. Takvim ikinci bir kayıt veya saatli hatırlatıcı oluşturmaz.
4. Tarihler cihazın yerel gününe göre hesaplanır. Salt okunur modda görevleri inceleyebilir ve filtreleyebilirsin. Takvimdeki ay ve filtre seçimleri geçicidir.

**İsteğe bağlı bildirim.** İş profilinde Düzenleme modunda **Takvim → Tarayıcı uyarıları → Bu sayfada aç** yolunu izle. Tarayıcı gerekirse site izni ister. Geciken veya bugün teslim edilecek açık bir iş varsa sayfa o yerel gün için tek bir genel bildirim ister. Proje filtresinden bağımsız olarak yalnızca etkin alandaki görevler kontrol edilir. Görev adları, proje adları ve sayılar bildirimde yer almaz. Bildirimden önce site izinlerini ve cihazının bildirim ayarlarını kontrol et.

Uyarılar açık İş sayfasıyla sınırlıdır. Panel, takvim ve rapor arasında geçiş yapabilirsin. F5, Ana ekran veya sekmenin kapanması uyarıyı durdurur. Her sekme bağımsızdır. Birden fazla uyarı almamak için yalnızca bir sekmede aç. Tarayıcı site iznini saklayabilir. Uyarıyı durdurmak için **Uyarıları kapat** seçeneğini kullan. Uyuyan sekmeler, işletim sistemi ve izinler teslimi geciktirebilir veya engelleyebilir. Çevrimdışı örnek ve Salt okunur modu bildirim izni istemez.

### Görev geçmişi ve geri alma

**İş paneli → Görev geçmişi → Geçmişi aç** yolunu izle ve onayla. Özellik başlangıçta kapalıdır. Açtığında önceki değişiklikleri taramaz. İş profilinde ana ekran ve panelden sonraki tekil görev işlemlerini kaydeder. [Denemede](web/work-demo.html) örnek geçmiş hazırdır.

1. Bir görev ekle, projeyi ve teslim tarihini değiştir. **Görev geçmişi** içinde görevi seç. **Önce** ve **Sonra** alanlarını karşılaştır.
2. **Geri al** ile sonucu incele. **İptal** listeyi korur. **Geri almayı onayla** yalnızca seçtiğin görevi değiştirir. Aynı görevde daha eski bir adıma dönmek için son değişiklikten başla.
3. **Düzenle → Görevi sil** onay ekranı kayıtlı görevi gösterir. Geçmiş açıkken silinen görev, kaydı geçmişte kaldığı sürece aynı numarayla geri yüklenebilir. Eski ad kullanımdaysa önce ad çakışmasını çöz. Eklemeyi geri almak görevi kaldırır. Numarası başka bir göreve verilmez.
4. Başka sekmede değişiklik olursa önizlemeyi yeniden aç. **Salt okunur** modda geçmiş incelenebilir. Geri alma ve ayarları değiştirme kapalıdır.

**Kapsam ve gizlilik.** Bu tarayıcıda son 50 tekil görev değişikliği saklanır. Eski adlar ve silinmiş görevler dâhil tüm kayıtlar şifresizdir. Erişimi olan herkes görebilir. Gerçek müşteri bilgileri kullanma. F5 sonrasında geçmiş korunur. Denemede F5 örnekleri sıfırlar. **Geçmişi sil ve kapat** geçmişi geri alınamaz şekilde temizler, görevleri ve hatırlatıcıları korur. Ana ekrandaki toplu silme işlemi geçmişi de siler ve kapatır. Hatırlatıcı, toplu silme ve yedek birleştirme işlemleri geri alınamaz. Geçmiş ve açma tercihi JSON yedeğine eklenmez. Güncel görevlerini ayrıca yedekle. Birden fazla sürümü aynı anda açık tutma.

### Alt görev geçmişi ve geri alma

[Geçici örneği aç](web/work-demo.html#step-history). “Mobil menüyü test et” görevinden kaldırılan listeyi **Geri almayı önizle → Geri almayı onayla** ile geri getir. Kartta 2 / 3 görünür. **Görev geçmişi → Alt görev geçmişi** üzerinden bir önceki işaretlemeyi de geri alırsan 1 / 3 görünür. Örneği yenilemek başlangıç durumuna döndürür.

1. Kalıcı kullanımda **İş → Düzenleme → İş paneli → Görev geçmişi** yolunu izle. Ana geçmiş kapalıysa **Geçmişi aç** seçeneğini onayla. Sonra **Görev geçmişi → Alt görev geçmişini aç** seçeneğini ayrıca onayla. Önceden görev geçmişi açık olan alanlarda da bu ikinci tercih kapalı başlar.
2. Bir adım ekle, sırala, işaretle veya listeyi kaldır. Önizleyip onayladığın her liste değişikliği tek kayıt oluşturur. İlk kayıtta o anki liste de saklanır. Daha önce silinmiş adımlar bulunamaz.
3. **Görev geçmişi → Alt görev geçmişi** içinde ilgili görevi seç. **Geri almayı önizle** ekranında şimdiki liste ile geri gelecek listeyi karşılaştır. **İptal** veri yazmaz. Başka sekme kayıtları değiştirdiyse yeniden incele.
4. Onay yalnız o görevin son liste değişikliğini geri alır. Ana görev durumu, notlar ve hatırlatıcılar değişmez. Aynı görevde daha geriye dönmek için sırayla ilerle. Geri alınan kayıt silinir. Yeniden yapma yoktur. Salt okunur modda alt görev geçmişi açılmaz.

**Saklama ve gizlilik.** Her çalışma alanında en fazla 20 alt görev değişikliği, 50 ana görev kaydından ayrı tutulur. Sınır dolunca yeni kayıt en eskisini çıkarır. Önceki ve yeni adım başlıkları bu tarayıcıda şifresiz saklanır. Eski veya silinmiş adımlar da kalabilir. Gizli bilgi girme. JSON yedeği güncel listeyi içerir. Geçmiş ve tercih yedeğe girmez. CSV geçmişi veya adım başlıklarını içermez.

**Temizleme.** Alt görev geçmişini silip kapatmak güncel adımları ve ana görev geçmişini korur. Ana geçmişi kapatmak iki geçmişi de siler. Bir görevi silmek veya eklenmesini geri almak onun alt görev geçmişini kalıcı olarak kaldırır. Ana görevi geri yüklemek bu kayıtları geri getirmez. Yalnız alt görev geçmişi bozuksa onu ayrı temizleyebilirsin. Önce güncel kayıtlarını yedekle. Eski sürümü ayrı bir tarayıcı profilinde ve güncelleme öncesi yedekle çalıştır.

### Proje ilerlemesi ve CSV raporu

İş panelinde **Proje raporu** düğmesine bas. [Örnek rapor](web/work-demo.html#report) altı görevle açılır. Gerçek listen için yerel sunucuyu çalıştırıp [rapora geç](http://127.0.0.1:48321/work.html#report). F5 rapor ekranında kalır. Örnek veriler yenilemede sıfırlanır.

- [Örnekte](web/work-demo.html#report) 6 ana görevin 2’si (%33,3), 7 adımın 4’ü (%57,1) tamamlandı. **Adımı kalan görevler · 2** ile iki göreve ulaş. “Senaryoyu tamamla” bitmiş olsa da son okuma hâlâ açık. Son okumayı işaretle, önizle ve kaydet. Rapora döndüğünde 5/7 adım (%71,4) bitmiş olur. Ana görev oranı değişmez.
- **Alt görevler** bölümünde her adım bir kez sayılır. Tamamlanmış ana görevlerdeki açık adımlar da hesaba girer. Kalan adım sayısı ile bu adımları içeren görev sayısı farklı olabilir. Tamamlanmış bir görevde açık adım varsa rapor uyarır. Alt görevi olmayan projede oran yerine **Alt görev yok** görünür. Alanda hiç liste yoksa eski rapor düzeni korunur.
- Genel veya proje içindeki **Adımı kalan görevler** düğmesi ilgili kartları açar. Bitirdiğin son adımı onaylayınca kart bu filtreden çıkar. Filtreyi kaldırmak için panoda aynı düğmeye tekrar bas. Ana görevler ve son teslim tarihleri değişmez.
- Genel ilerleme, etkin alanda tamamlanan görevlerin toplam görev sayısına oranıdır. Her görevin ağırlığı aynıdır. Ekran en fazla bir ondalık basamak gösterir. Boş listede ilerleme oranı gösterilmez.
- Rapor panonun filtrelerinden bağımsızdır. Projesiz görevler genel hesaba katılır ve ayrı grupta gösterilir. Bu grup proje sayısına eklenmez. Teslim hesabında cihazın yerel günü kullanılır. Tamamlanan görevler gecikenler arasında görünmez.
- Kartlar önce geciken, ardından bugün teslim edilecek görev sayılarına göre sıralanır. Karttaki **Geciken**, **Bugün** veya **Görevleri aç** düğmesi ilgili görevleri panoda gösterir. **İş paneli** düğmesi önceden seçtiğin filtrelere döner.
- **Düzenleme** modunda **CSV indir** ile kapsamı incele ve onayla. UTF-8 dosyasında her grup bir satırdır. Türkçede noktalı virgül, İngilizcede virgül ayırıcı kullanılır. Dosya proje adlarını, görev sayılarını, ilerlemeyi ve en erken açık teslim tarihini içerir. Özel proje adlarını paylaşmadan önce kontrol et. Görev başlıkları, geçmiş ve hatırlatıcılar eklenmez. Rapor yedek olarak kullanılamaz.
- Varsayılan CSV önceki 14 sütunu korur. **Alt görev sayılarını ve ilerlemesini ekle** seçeneği sadece o indirme için yedi sütun ekler. Sırasıyla listeli görev, toplam adım, tamamlanan adım, kalan adım, adım ilerlemesi, adımı kalan görev ve bu görevlerden tamamlandı olarak işaretlenenlerin sayısı yazılır. Listesiz projelerin adım yüzdesi boş kalır. Adım başlıkları ve not metinleri iki biçimde de paylaşılmaz.
- **Salt okunur** modda raporu görebilir ve görevleri filtreleyebilirsin. İndirme düğmesi kapalıdır. Aynı tarayıcıdaki başka bir sekmeden değişiklik geldiğinde açık indirme onayı iptal edilir.

**Bir dakikalık kontrol** — Örnekte iki görev tamamlandığı için ilerleme %33,3 görünür. **Bugün** düğmesiyle görevi aç, **Tamamlandı** durumuna getir ve onayla. Raporda %50 görmelisin. İş panelinde **Görev geçmişi** ile son değişikliği geri al. İlerleme yeniden %33,3 olur.

## Kendi komutunu ekle

**Görev özeti** yazdığında tamamlanan görevleri, açık görev sayısını ve ilerleme yüzdesini görürsün. **İş yüküm** örneğinde görevlerle birlikte gelecek ve zamanı gelmiş hatırlatıcıları da sayabilirsin.

1. Panelin altındaki **Eklentiler** düğmesine bas. **JSON dosyası seç** ile [examples/workload.json](examples/workload.json) dosyasını aç.
2. Önizlemeyi oku. **Bu sekmede etkinleştir** düğmesine bas ve **İş yüküm** yaz.
3. **Eklentiler → Komut oluştur** aracını aç. [Dosyayı doğrudan](web/builder.html) veya sunucu çalışıyorsa [yerel araçtan](http://127.0.0.1:48321/builder.html) da açabilirsin. Türkçe ve İngilizce metinleri düzenle. Örnek sayılarla yanıtları dene ve **JSON paketini indir** düğmesine bas.
4. Yeni dosyayı da aynı panelde onayla. Varsayılan örnekte **Gün sonu** ve **İş yüküm** birlikte çalışır. Hazır ikinci örnek [day-review.json](examples/day-review.json) dosyasındadır.
5. Aynı kimlikli paketi değiştirmek için önizlemedeki kutuyu işaretleyip **Paketi güncelle** seç. Birini kapatırsan diğerleri çalışmaya devam eder. [Komut paketi rehberi](EXTENSIONS.md) geliştirici araçlarını ve sınırları açıklar.

### Güncellemeyi geri almayı dene

1. Paneli aynı tarayıcı profilinde ve aynı adreste kullan. [Gün sonu](examples/day-review.json) paketini seç. **Bu tarayıcıda sakla ve açılışta etkinleştir** kutusunu işaretle. **Kaydet ve etkinleştir** ile onayla. Paket zaten geçici olarak açıksa yanındaki **Bu tarayıcıda sakla** düğmesini kullan.
2. F5 yap ve **Gün sonu** yaz. [Güncellemeyi](examples/day-review-v2.json) yükle, metni incele ve değişikliği onayla. **Akşam özeti** ile ilerleme yüzdesini gör.
3. **Eklentiler → Önceki sürümü incele** yolunu izle. Önizlemeyi onayla ve **Önceki sürüme dön** düğmesine bas. İlk sürümde **Gün sonu** çalışır, **Akşam özeti** tanınmaz.

Bir sekmede en fazla altı paket birlikte çalışabilir. F5 geçici paketleri kapatır. Kayıtlı şablonlar bu profilde şifresizdir. Özel bilgi yazma. **Paketi kapat** kayıtlı paketi duraklatır. **Kaydı sil** mevcut ve önceki sürümü onayla birlikte kaldırır. Görev yedekleri bu paketleri içermez. Tarayıcı verilerini temizlediğinde yerel kayıtlar silinebilir.

Panel sayısal alanları yerel olarak doldurur. JSON içeriği kod olarak çalıştırılmaz. Görevler ve yedekler eklentiden bağımsızdır.

## Yedekle ve geri yükle

Yedek alma ve geri yükleme **Düzenleme** modundadır. Kişisel, eski sürümlerle uyumlu v1 dosyalarını kullanır. İş profilindeki Ana alan v2 ve v3, adlandırılmış alanlar eşleşen v4 yedeklerini açar. İş paneli ayrıntıları kaydedildiğinde v3 dosyası proje, teslim tarihi ve başlama bilgisini de içerir. v3 için en az v0.16.0 kullan. Aynı başlığa sahip yerel görevin proje ve durum bilgileri korunur. İçe aktarmadan önce doğru profili seç. Uyumsuz dosyalar önizlemeden önce reddedilir. Bir profil etiketi dosyanın gerçekliğini doğrulamaz.

1. Panelin altındaki **Yedekle ve geri yükle** düğmesini aç. **JSON yedeğini indir** seçeneğiyle dosyayı özel bir klasöre kaydet. Dosya şifresizdir. GitHub'a yükleme ve hata bildirimine ekleme.
2. Hedef tarayıcıda **Yedek dosyası seç** düğmesine bas. Dosya yalnızca tarayıcıda okunur. Görev adlarını, durumlarını, hatırlatma zamanlarını ve atlanan kayıt sayısını kontrol et.
3. **Kayıtları ekle** ile onayla veya **İptal** ile vazgeç. Onaydan sonra normal kayıt modunda F5 ile kontrol et. Oturumluk modda tarayıcı kapanınca veriler kaybolur.

Geri yükleme yalnızca eksik kayıtları ekler. Aynı adlı görevlerde hedefteki durum korunur. Adlar karşılaştırılırken büyük harf, aksan ve boşluk farklılıkları göz ardı edilir. Başlığı ve zamanı aynı olan hatırlatıcılar yeniden eklenmez. Saatler korunur, geçmiş hatırlatıcılar listede işaretlenir. Yeni kayıtlara hedef listede yeni numaralar verilir.

**v5 İş yedeği** alt görev yokken görev notu, öncelik veya görev bağlantısı varsa oluşturulur. Ana alanda ve adlandırılmış alanlarda v0.25.0 ve üzeriyle açılır. Bağlantılar dosyadaki görev sırasından yeni numaralara çevrilir. Notlu görev veya bağlantının bir ucu yerel kayıtlarla çakışırsa tam yükleme durur. Tüm dosyayı açmak için ayrı, temiz bir tarayıcı profili kullan. Aynı yedeği değişiklik yapmadan tekrar seçmek kopya oluşturmaz.

**Eski hatırlatıcıyı eklemeden önce (v0.41.0)**

[Hatırlatıcı örneğini aç](web/backup-demo.html#tr-times). Prova 10.00’dan 11.00’e taşınmış. Eski yedeği seçince **Sen seç** grubunda iki saati görürsün. 11.00 korunur. **Kayıtları ekle** ile yalnızca yeni Kargo kaydı eklenir. 10.00 için de ayrı uyarı istiyorsan önce **Bu hatırlatıcıyı da ekle** kutusunu işaretle. Tek başına işaretlemek kayıt yapmaz.

Yedekte kalıcı kimlik yoktur. Başlık ve zaman birebir eşleşirse kayıtlar adet bazında karşılanır. Cihazda aynı veya normalleştirilmiş başlık varsa kalan kopyalar ve farklı saatler seçim bekler. Birden fazla yerel eşleşmede bir örnek ve diğerlerinin sayısı görünür. Başlığı tamamen değişen bir kaydı sistem tanıyamaz. Boş hedefte yedekteki tekrarlar korunur. Filtreler seçimi korur. İptal, dosyayı tekrar seçme ve güncelliğini yitiren onay seçimi sıfırlar.

**Karşılaştırma ve kısmi geri yükleme (v0.26.0).** [Çevrimdışı örneği aç](web/backup-demo.html). Örnek cihazda üç görev, yedekte altı görev var. İki görevin bağlı olduğu zincir çakışır. Bağımsız iki görevi önizleyip onayladığında cihazdaki görev sayısı beş olur. F5 örneği sıfırlar.

- Bir dosya seçtiğinde her yedek kaydı **Yeni**, **Sen seç**, **Aynı**, **Atlanacak** veya **Çakışma** grubunda gösterilir. Yalnızca cihazda olan kayıtlar korunur. Karşılaştırma, cihaz ve yedekteki durumları ve farklı alanları gösterir. Not metinleri ekrana yazılmaz. Filtreler ve 20 satırlık sayfalar eklenecek kayıtları değiştirmez.
- **Çakışma** varsa bağlı görev zincirinin tamamı korunur. Bağımsız yeni görevler varsa **Bağımsız görevleri önizle** ile listeyi incele. **Görevleri ekle** ile ikinci kez seçim yapana kadar veri yazılmaz. Tamamen yeni bir zincir kendi bağlantılarıyla eklenebilir. Kısmi yükleme tüm hatırlatıcıları atlar, çünkü bunlar bağımsızdır ve doğrulanabilir bir görev bağlantısı taşımaz.
- Başka sekme listeyi değiştirdiğinde dosyayı tekrar seç. İptal, hatalı dosya ve alan uyuşmazlığı yazma işlemini engeller. Geçersiz bir yedeğin sağlam görünen satırları da yüklenmez. Kısmi ekleme öncesi güncel listeyi ayrı yedekle. Kaydı onayladıktan sonra toplu geri alma yoktur.

Yedek Community görevlerini, varsa görev notlarını ve hatırlatıcıları içerir. Ses, dil ayarları, API anahtarı ve onaylanmamış taslaklar dosyaya eklenmez. Yalnızca kendi oluşturduğun Community yedeklerini seç. Dosya sınırı 2 MiB, birleştirilmiş liste sınırı 5.000 kayıttır. Ekleme veya alan kurtarma sonrası oluşturulabilecek yedek de 2 MiB sınırına uymalıdır.

**Silmeden dene.** Bir örnek görev ekle, yedek indir ve aynı dosyayı hemen seç. Yeni kayıt olmadığını görmelisin. Geri yüklemeyi baştan sona denemek için aynı paneli boş bir tarayıcı profilinde aç.

## Ses girişini kontrol et

**Mikrofon testi → Ses girişini yerel olarak ölç** ile yeni sekmeyi aç. İstersen [seviye ekranını](web/level.html) doğrudan ayıklanan klasörden de açabilirsin. **5 saniyelik ölçümü başlat** düğmesine basıp izin ver ve normal sesinle say. Ses cihazda ölçülür. Kayıt oluşturulmaz. **Durdur**, Esc veya sekmeden ayrılmak ölçümü bitirir. Ses sinyali ortam gürültüsünden de kaynaklanabilir.

## Üç adımda mikrofon testi

**v0.57.0-rc.30** sürümünde komut kutusunun üstündeki **Mikrofon testi** düğmesini aç. Mikrofon izni isteğe bağlıdır. Tarayıcı sesi kendi hizmetine gönderebilir. Her adım için düğmeye basıp ekranda vurgulanan cümleyi söyle. Test görevlerini değiştirmez. Başarı durumunda **3/3** görünür. Sorun yaşarsan [hata kodlarına bak](VOICE-CHECK.md).

Ayrı deneme için ayıkladığın klasörde [web/voice.html](web/voice.html) dosyasını aç. **Sonuç raporunu incele** bölümünde her adımın kaçıncı denemede geçtiğini ve son hata kodunu görebilirsin. **Raporu indir (.txt)** ile yalnızca bu özeti kaydedersin. Söylediklerin, görevlerin ve cihaz bilgilerin özete eklenmez. Dosyadan izin alamazsan yerel paneli kullan.

Önceki Community sunucusu çalışıyorsa yalnızca o terminalde Ctrl+C kullan. Yeni klasörden başlat ve aynı adreste aynı tarayıcı profilini kullan. Dosyadan doğrudan açılan önceki listeler farklı bir konumda olabilir.

## Ses ve kayıtlar

- TR veya EN seçip mikrofona bas. Açıklamayı oku, istersen izin ver. Her basış bir komut içindir. Yeniden basmak dinlemeyi durdurur. Arka planda sürekli dinleme yoktur.
- Tarayıcı birden çok olası metin sunarsa panel bunların aynı işlemi belirttiğini kontrol eder. Sonuç belirsizse işlemi uygulamaz. Taslağı korur. Tarayıcı tek metin de döndürebilir. Standart önizlemeyi her zaman kontrol et.
- Komut kutusuna yazmaya başladığında dinleme durur. Sonradan gelen sesli onay işleme alınmaz.
- Bazı tarayıcılar ses tanıma için sesi kendi hizmetlerine gönderebilir. [Tarayıcı davranışı](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition). Özel konuşmaları kullanma. Hoparlör düğmesi yalnızca cihazda bulunan uygun dildeki sesleri kullanır.
- Görevler bu tarayıcı profilinin yerel depolamasındadır. Şifrelenmiş bir kasa değildir. Site verilerini silmek listeyi de siler. Özel veya ticari kayıt tutma. Oturumluk modda kapatınca kayıtlar gider.
- Başlık sınırı 100 karakterdir. Hatırlatıcılar onaydan itibaren 1 saniye ile 7 gün arasında ayarlanabilir. Bunlar sayfa içi uyarılardır. Sekme açık kalmalı. Uyku veya arka plan kısıtlamalarında gecikebilir. Kapalıyken süresi dolan kayıt yeniden açınca görünür.
- Yardım ekranında tüm listeyi temizleyebilirsin. Bu işlem onay ister. Birden fazla sekmede aynı anda düzenleme yapmaktan kaçın. Taslaklar yenileme sırasında silinir.

## Sohbeti ücretsiz dene

[web/chat.html](web/chat.html) dosyasını aç. **Güneş enerjisi → Planı oluştur → 2. Örnek → Özetle** adımlarını izle. Konu her yanıtta görünür. Yeni bir konu için **Sohbeti temizle** seçeneğini kullan. Bu ekran yerel şablonlarla çalışır. Ağ isteği yapmaz, mikrofonu açmaz ve görevlerini okumaz. API anahtarı olmadan ana panelde **Yapay zekâya sor** aynı örneğin sesli sürümünü açar.

## Sesli sohbet

[web/talk.html](web/talk.html) dosyasını aç. Dosyadan izin alamazsan yerel sunucuyu başlat ve [sesli denemeyi aç](http://127.0.0.1:48321/talk.html). Bu sayfa sunum örneğini kullanır. Anahtar gerektirmez ve OpenAI API’sini çağırmaz. [Tarayıcı ses tanıma hizmeti](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) sesi internet üzerinden işleyebilir. Özel bilgi söyleme.

1. **Konuş → Dinlemeyi başlat** ile “Güneş enerjisi” de. Metni düzelt ve **Planı oluştur** seç.
2. **Konuş** ile “Örnek ver” de, metni gözden geçir ve **Bölümü göster** seç. İki çatıyı karşılaştıran bir örnek görmelisin.
3. Aynı şekilde “Özetle” de ve **Bölümü göster** seç. **Yanıtı dinle** son yanıtı cihazdaki uygun sesle okur. **Yanıtları sesli oku** seçeneği yeni yanıtların otomatik okunmasını sağlar.
4. **Sohbeti temizle** yeni bir konu başlatır. Ses tanıma veya [cihazda uygun bir ses](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService) yoksa metinle devam edebilirsin. [Cihaz kontrolü](VOICE-CHECK.md)

**Tek komut** varsayılandır. Bu modda her konuşma için yeniden bas. Sesli metin yazdıklarının sonuna eklenir. Dinlerken yazmak dinlemeyi bitirir. Tekrar **Konuş** seçmek önce okumayı durdurur. Sekmeden ayrılmak ses girişini ve okunmakta olan yanıtı durdurur. Yanıt sonrası mikrofon kendi kendine açılmaz.

### Üç turlu prova

[Sesli sohbet](web/talk.html) içinde **3 turlu prova → Mikrofonsuz dene** ile adımları çevrimdışı izle. Bu yol konuşma tanımayı veya hoparlörü başlatmaz.

Mikrofonu denemek istersen **Mikrofonla dene** seç. Tarayıcı sesi bir tanıma hizmetine gönderebilir. İstersen yerel okuma kutusunu işaretle. **Onayla ve başlat** ile en fazla üç tur ve toplam 60 saniye için izin ver. Yalnızca **Dinliyorum** yazısı çıktığında sırasıyla “Güneş enerjisi”, “Örnek ver” ve “Özetle” de. Tanıma oturumu kapanınca yerel örnek yanıt görünür. Seçtiysen okuma da tamamlandıktan sonra sıradaki dinleme başlar. Tek dinleme için bekleme sınırı 18 saniyedir.

**Durdur**, Esc, mod veya dil değişimi, sekmenin gizlenmesi, beklenmeyen ifade ve tanıma hatası ses girişini bitirir. Uygulama otomatik tekrar denemez. Tarayıcı ikinci mikrofon açılışını reddedebilir. İlk yanıt bittiyse sunulan yazılı devam seçeneğini kullan. Aksi halde tek komut veya mikrofonsuz prova seç. Eşzamanlı konuşma ve uyandırma sözcüğü yoktur.

Bu yol yalnızca üç örnek niyeti yerel olarak işler. Görev çalıştırmaz, mesaj göndermez ve ücretli sohbete bağlanmaz. Tek komut taslağı mod değiştirirken korunur. Dil değişimi ve F5 örneği temizler. [Gerçek cihaz testi](VOICE-CHECK.md)

**Prova hangi aşamada durdu?** v0.42.0 ile başlamadan önce **Bu prova için süreleri göster** kutusunu işaretle. İzin ve seslendirme kararları ayrıdır. Prova bitince tamamlanan tur sayısı, son aşama ve toplam süre görünür. **Teknik raporu incele** ile göreli süreleri ve sonuç kodunu gör. İstersen **Raporu indir (.txt)** seç. Mikrofonsuz örneğin süreleri yapaydır.

Rapor ses, metin, görev, aygıt adı ve kesin tarih içermez. Yalnızca bu deneme için açıktır. **Raporu temizle**, sonraki deneme, mod veya dil değişimi ve F5 sayfadaki raporu siler. Daha önce indirdiğin dosyalar cihazında kalır. [Kodları yorumla ve Windows’ta dene](VOICE-CHECK.md).

## İsteğe bağlı cihaz hafızası

**İlk deneme için** [hafıza örneğini](web/memory.html) veya sunucu açıkken [yerel denemeyi](http://127.0.0.1:48321/memory.html) aç. “Güneş enerjisi” yaz ve **Planı oluştur → 2. Örnek → Hafıza** adımlarını izle. Önizlemeyi incele. Son soru ve yanıt seçilidir. İstersen görünen tüm konuşmayı seçebilirsin. En fazla üç soru ve yanıt saklanır.

1. Yeni ve benzersiz bir parola belirle, iki kez gir ve **Şifrele ve kaydet** seç. Parola 12–128 karakter olmalı. Unutursan kaydı açamazsın.
2. F5 ile yenile. Aynı tarayıcı profili, adres, mod ve dilde **Hafıza → Kaydı aç** ile parolanı kullan. Ardından **Özetle** seç. Özet aynı konuyu kullanmalı.
3. **Sohbeti temizle** açık konuşmayı temizler. **Hafıza → Kaydı sil… → Kaydı kalıcı olarak sil** yalnızca o dil ve moddaki kayıtlı kopyayı siler. Her ikisini de kaldırmak istiyorsan iki adımı da uygula.

Ana panelde **Yapay zekâya sor → Hafıza** ile aynı özelliği kullanabilirsin. Bağımsız hafıza örneği, paneldeki yerel örnek ve gerçek API sohbeti ayrı tutulur. Kayıt açmak istek göndermez. Gerçek API’ye geçmiş eklemek için her seferinde geçmiş kutusunu işaretle. Yalnızca kaydettiğin anın bir kopyası tutulur. Yeni yanıtlar otomatik kaydedilmez.

Görev yedekleri sohbet içermez. Tarayıcı verilerini silmek şifreli kaydı da siler. Dosyadan açılan sayfalarda kalıcılık tarayıcıya bağlıdır. Düzenli kullanımda yerel sunucu adresini tercih et. [Hafızanın kapsamı ve sınırları](MEMORY.md)

## İsteğe bağlı yapay zekâ

Anahtar tanımlandığında **Yapay zekâya sor** penceresinden gönderilen soru ve yanıt dili yerel sunucu üzerinden OpenAI Responses API’ye gider. Sunucu `gpt-5-mini` kullanır. Görevler ve yedekler isteğe eklenmez. Yanıtlar komut çalıştırmaz. **Konuş** ile oluşturduğun taslak da düzenlenebilir. OpenAI isteği için gönder düğmesini kullan. **Konuş** tek başına bir OpenAI isteği yapmaz. Ana paneldeki görev mikrofonu ayrı çalışır.

1. Örneğin “Yağmur nasıl oluşur?” diye sor. İlk yanıtı bekle.
2. “Bunu iki cümleye indir” yaz. Önceki konuşma gerekiyorsa gönderimden önce geçmiş kutusunu işaretle. Penceredeki en fazla üç soru ve yanıt eklenir. Her takip sorusu için yeniden seçim gerekir.
3. Kutuyu boş bırakırsan yalnızca yeni soru ve dil gönderilir. Yanıt geldiğinde yeni konuşma başlar. **Sohbeti temizle**, pencereyi kapatma veya F5 açık konuşmayı temizler. Elle kaydedilen şifreli kopya korunur. Başarısız istekler otomatik tekrarlanmaz.

Gerçek API istekleri ücret doğurabilir. Önceki mesajları eklemek girdi miktarını artırır. İsteklerde `store: false` kullanılır. Yerel geçmişi temizlemek veya isteği durdurmak önceden gönderilmiş verileri geri almaz ve ücreti iptal etmeyebilir. Özel bilgi yazma. Otomatik testler benzetilmiş yanıt kullanır.

Kişisel kullanım için istersen ayrı bir OpenAI API anahtarını yalnızca sunucu sürecine `JARVIS_COMMUNITY_OPENAI_KEY` ortam değişkeni olarak tanımla. Windows PowerShell'de proje klasöründeyken aşağıdaki yöntem anahtarı komut metnine yazmaz. Açık Community sunucusunu önce durdur. Kodu yalnızca gerçek istek kullanmak istediğinde çalıştır.

```powershell
$secret = Read-Host "Community API key" -AsSecureString
try {
  $env:JARVIS_COMMUNITY_OPENAI_KEY = [System.Net.NetworkCredential]::new("", $secret).Password
  node server.mjs
} finally {
  Remove-Item Env:JARVIS_COMMUNITY_OPENAI_KEY -ErrorAction SilentlyContinue
  $secret.Dispose()
}
```

Paneli aynı yerel adreste aç. Oturumu kapatmak için Ctrl+C kullan, ardından terminali kapat. Bu sunucuyu ortak bilgisayara veya internete açma. Bilgisayardaki başka bir program da yerel hizmete erişebilir. Anahtarı dosyaya, tarayıcıya, GitHub'a veya destek mesajına ekleme. [OpenAI anahtar kullanım rehberi](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety).

## Geliştirici örneği

```js
const cmd = require('./web/commands.js');
const state = cmd.initial();
const intent = cmd.parse('Görev ekle sunum hazırla');
const draft = cmd.preview(state, intent);
console.log(draft); // Liste henüz boş
// Kullanıcı onaylarsa cmd.apply(state, draft) çağrılır.
```

`node examples/demo.cjs` ile çalıştır. `web/extensions.js` salt okunur bir yanıt örneği sağlar. [Geliştirme ve gizlilik notları](CONTRIBUTING.md).

## English

### v0.56.0 · Keep typing through a disconnect

In [Voice chat](web/talk.html), choose **EN → 3-turn practice → Simulate connection loss on turn 2 · No mic**. Wait about five seconds, select **Continue by typing**, then submit **Give an example** and **Summarize**. Leave your connection on. [Try it](PILOT.md)

During a mic exercise, a disconnect invalidates a pending permission check when switching back from typing. Reconnection keeps the keyboard open. Returning to voice requires a fresh choice, a new check and confirmation within the original minute.

### v0.55.0 · Stop reading and type

In [Voice chat](web/talk.html), choose **EN → 3-turn practice → Test readout delays · No mic → No end event**. With the first reply on screen, choose **Stop reading and type**. Enter **Give an example** and **Summarize** in order. The rest of this practice is keyboard-only within the original 60 seconds. Stop and Esc still end the whole run. [Test steps](PILOT.md)

### v0.54.0 · Inspect readout delays

In [Voice chat](web/talk.html), choose **EN → 3-turn practice → Show timings for this run → Test readout delays · No mic**. Run either [silent example](PILOT.md). Stop two seconds after the first reply appears. The optional report distinguishes missing start and end events. A browser event cannot confirm that sound was audible.

### v0.53.0 · Finish the next prompt in writing after readout loss

Open [Voice chat](web/talk.html) and select **EN → 3-turn practice → Simulate readout loss on reply 2 · No mic**. After about six seconds, select **Continue by typing**. Enter **Summarize** and check that the first two replies stay in place. No microphone permission or speech playback is needed for the simulation.

If local playback fails after the first or second reply is displayed, one written continuation is available within the original 60 seconds. The interrupted readout is never replayed. Returning to the mic requires a separate permission check and fresh consent. Esc or hiding the tab cancels the offer. [Practice checks](VOICE-CHECK.md)

### v0.52.0 · Keep the reply when local speech is unavailable

In the [main panel](web/index.html), use **Spoken replies** while reading an answer or reviewing a draft. A separate status line reports availability. When a matching local voice arrives, press the button again to opt in. Only the short confirmation is spoken on activation.

On an output error or five seconds without a start or end signal, the panel requests cancellation and turns readout off. A failed read cannot change the result of a task save. Earlier alerts are never queued for a retry. No microphone, cloud fallback or new permission is required. [Try it](PILOT.md)

### v0.51.0 · Hear a new reminder alongside overdue ones

When a review delays an alert until the next one is due, the panel summarizes both. If local readout is enabled, the focused visible page can speak only the reminders due since its last regular check. Each summary has its own count and up to three titles. Opening or returning to a tab stays silent. Delivery state remains in memory per page. See [the test guide](PILOT.md) for a two-tab check.

### v0.50.0 · Explore the reminder filters at your own pace

With a reminder in the main panel, submit **Tour filters**. All, Due and Upcoming are highlighted for six seconds each. Move the pointer, scroll or press an arrow key to pause. Enter **Continue** to recheck the panel and resume the same step. Use **Stop** to see how many filters were shown, or Escape to dismiss. A manual filter selection ends the tour. It expires after one minute including pauses. No filter is selected by the tour or by **Apply now** during it. This is a local, typed exercise with no screen capture, microphone or desktop control.

### v0.49.0 · Correct a guide without selecting a filter

In the [main panel](web/index.html) with at least one reminder, leave **All** selected. Type **Show the upcoming button**. While the outline is visible, send **Cancel, just show the due reminders button** within 12 seconds. You can copy the correction before starting.

Only **Due** should be marked. **All** stays selected. The corrected guide ignores **Apply now**. Press Escape to dismiss it. To select a filter, click it yourself or start a fresh **Show** request followed by **Apply now**. Repeating a correction does not extend its timer. [Try the checks](PILOT.md).

### v0.48.0 · Apply the shown reminder filter

With at least one reminder in the [main panel](web/index.html), select **All**. Type **Show the upcoming reminders button** and press Enter. Within 12 seconds type **Apply now** as a separate command. Check the selected filter and its count. Only the view changes. Try **Due** and **All** as well.

Each guide can be used once. Escape, manual selection, expiry, a changed list or an unavailable control requires a fresh guide. Pending drafts and stale profiles block application. Viewers keep the same filtering rights as with manual selection. Use the button yourself if the browser cannot verify visibility. No task confirmation, speech, screen capture or AI call is involved. [Try the checks](PILOT.md).

### v0.47.0 · Find a filter without selecting it

With at least one reminder in the [main panel](web/index.html), leave **All** selected. Type **Show the upcoming reminders button** and press Enter. Look for the dashed outline and an explanation below the command box. Scroll to Reminders on small screens. Press Esc or wait 12 seconds to dismiss. Try **Show the due button** and **Show the all button** too.

This aid only handles typed requests for these three controls. It does not move focus, change filters, approve a draft or alter alert delivery. No desktop, microphone, screen capture or AI access is needed. [Try it](PILOT.md).

### v0.46.0 · Type the rest of an interrupted exercise

In [Voice chat](web/talk.html) choose **EN → 3-turn practice → Simulate lost permission on turn 2 · No mic**. After the first reply select **Continue by typing**. Type “Give an example” and press Enter. Type “Summarize” and press Enter again. The simulation never checks permissions or opens a device.

In mic practice, a supported interruption during the second or third input can leave the remaining prompts available for typing. Only the local lesson is accepted. The original 60-second deadline still applies. **Resume with mic** checks browser permission when the field is empty. If access is confirmed, **Agree and resume** starts a new voice segment at the unfinished turn. Recognition may use a browser speech service. You can keep typing if permission cannot be verified. A cancelled exercise cannot resume. [Test steps](VOICE-CHECK.md).

### v0.45.0 · Retry an interrupted turn

In [Voice chat](web/talk.html) choose **EN → 3-turn practice → Simulate a turn 3 interruption · No mic**. After two replies, choose **Resume simulation at turn 3**. In mic practice, silence, an ambiguous or unexpected phrase or an input timeout on turn two or three allows one retry. Choose **Retry turn 2** or **Retry turn 3**, then review the notice before **Agree and resume**. Browser speech services may receive audio.

The original 60 seconds include the decision. A stop, hidden tab, loss of permission or connection, switching mode or language and reload invalidate a pending retry. Readout and timing require a fresh opt-in. [Windows checks](VOICE-CHECK.md).

### v0.44.0 · Filter reminders

The main panel shows **All**, **Due** and **Upcoming** counts for a nonempty list. Use Tab, then Enter or Space. A row that becomes due leaves **Upcoming** and still triggers its normal alert. If the focused row leaves the selected group, focus returns to the filter. Read-only users can switch views. Filtering does not change delivery, confirmation targets, backups or stored data. Reloading or clearing the list resets the view to **All**.

The sorted list tracks the boundary between due and future times. A normal idle tick checks the adjacent times. Crossing a boundary in an unchanged list updates the affected rows in place. Changing saved data or language still rebuilds the list. [Try it](PILOT.md).

### v0.43.0 · Catch up on reminders

Return to the main panel to see a count and up to three newly due titles in time order. All items remain in **Reminders** until explicitly dismissed. The panel checks the active workspace again after a timer gap or when focus returns. Pending reviews, dialogs and voice input take precedence. Opening and catching up are silent. With optional local speech enabled, only a visible, focused panel may read fresh alerts on a normal tick. Reloading or opening another tab can show the same overdue reminders again. Returning tabs can coordinate catch-up summaries with Web Locks or, for local editors, IndexedDB and delivery receipts. There is no OS or cross-device guarantee. [Try it](PILOT.md).

**Try it without installing anything.** Extract the ZIP and open [web/pilot.html](web/pilot.html) locally, or choose **Try demo** in the panel. Switch to **EN**. Complete four guided steps with the same parser and task editor used by the main app. The demo never reads the saved list. Refresh to reset. See the [practice and feedback guide](PILOT.md#english).

Jarvis Community is a local, bilingual task assistant with a reusable, dependency-free command parser. Typing needs no API key. It proposes a change before applying it and checks the stored result. The command module works independently of the web interface and uses no third-party packages.

1. Extract the complete ZIP to a new folder. On Windows, run **BASLAT.cmd**. On other platforms, run `node server.mjs` using Node.js 20+ and open [the local panel](http://127.0.0.1:48321/). No install step is needed. Stop with Ctrl+C.
2. Select **EN**. Enter **Add task prepare slides** and select **Confirm**. Reload to verify storage. See the bilingual table above. Select **Commands** for interactive examples.
3. Without Node.js, open `web/index.html`. File mode has separate storage and no AI. Keep the tab open for reminders. Background tabs may be delayed. Storage belongs to this browser profile and is not encrypted.
4. Voice input is optional, activated one command at a time. Your browser may send audio to its provider. Spoken replies require an installed local voice in the selected language. Do not use confidential data. To clear the list, open Help, choose the delete option and confirm.
5. Optional AI uses the server-only environment variable `JARVIS_COMMUNITY_OPENAI_KEY`. See the PowerShell example above. Use a dedicated key on a trusted personal device. Do not expose this local server to other people or networks. The **Ask AI** dialog sends your submitted question and language. Each follow-up can explicitly include up to three recent exchanges. Without that selection, a successful answer starts a fresh thread. Responses cannot execute commands. API charges may apply. Live AI and audio hardware still require device testing.
6. Run `node --test` or **TEST.cmd**. These checks use simulated speech, simulated UI elements and a mock API provider. For a parser example run `node examples/demo.cjs`.

**Practice chat offline.** Open [web/chat.html](web/chat.html), select **EN** and choose **Create outline → 2. Example → Summarize**. This uses templates. It requires no key and makes no network requests. Switching language or refreshing clears the exercise.

**Practice voice chat.** Open [web/talk.html](web/talk.html) and switch to **EN**. If file permissions prevent recognition, use [the local exercise](http://127.0.0.1:48321/talk.html) with the server running. Choose **Speak → Start listening**, say “Solar energy”, review the draft and select **Create outline**. Press **Speak** again for “Give an example” and “Summarize”, choosing **Show section** after each. Use **Play reply** or enable **Read replies aloud**. Only matching local voices are used. You can type if audio is unavailable. This page uses templates without an API key. Your browser may send audio to its speech service. Avoid private information.

**Three-turn practice.** In [Voice chat](web/talk.html), choose **3-turn practice → Simulate without mic**. This offline path needs no audio device. For real recognition, choose **Try with mic**, review the disclosure and select **Agree and start**. The browser may send audio to its speech service. Say “Solar energy”, “Give an example” and “Summarize” in order, only when listening. The exercise uses local templates, accepts three specific intents and ends after three turns or 60 seconds. Each recognition attempt times out after 18 seconds. Optional readout uses a matching local voice. Stop, Esc, hiding the tab or an error ends the run. Recognition can require a fresh gesture in some browsers. Single-turn dictation stays the default. No tasks or paid chat are connected to this exercise.

**Where did practice stop?** Before starting, check **Show timings for this run**. After the run, **Review technical report** shows relative times, completed turns, the last stage and the result. Simulation uses synthetic timings. Recognition and optional readout have separate controls. You may download the report as plain text. It excludes speech, prompts, answers, device names, tasks and wall-clock timestamps. **Clear report**, a new attempt, switching mode or language, and reloading clear the page copy. Downloaded files remain on your device. See the [Windows checks and result codes](VOICE-CHECK.md).

**Optional device memory.** Open [the practice page](web/memory.html) or [the local exercise](http://127.0.0.1:48321/memory.html) and choose **EN**. Enter “Solar energy”, choose **Create outline → 2. Example → Memory** and review the selected text. Enter a new, unique passphrase twice and choose **Encrypt and save**. Refresh, choose **EN** again and use **Memory → Open save**. Continue with **Summarize**. Clear chat leaves the encrypted copy in place. Delete it in **Memory → Delete save…** and confirm. See [storage and privacy limits](MEMORY.md#english).

**With a key.** Submit a question in **Ask AI**. Dictation appends to a draft. Review it before sending. Capturing speech never submits a question or runs a command by itself. Check the history option before each follow-up that needs context. Previous messages add input tokens. Clear, close or refresh to discard the open conversation. The optional encrypted copy is independent. Requests use `store: false` and never include your task list or backup automatically. Stopping a request cannot recall sent data or guarantee cancellation of any charge. Failed attempts are never retried automatically.

For a local input check, open **Microphone test → Check input level locally** or [web/level.html](web/level.html) in the extracted folder. Start the five-second check and count aloud. Sound stays on the device. Stop, Escape and hiding the tab release the input. Background noise can also register.

To test speech recognition, select **Microphone test** above the command input. Click once per phrase. A 3/3 score confirms recognition of the three sample commands. The test never executes them. See the [voice guide](VOICE-CHECK.md#english) for troubleshooting.

For a standalone check, open [web/voice.html](web/voice.html) after extraction. Choose **EN**. Under **Review results** you can inspect the attempt counts and last error for each phrase, then optionally download a TXT report. It excludes speech, task data and device identifiers. Try the local panel if the browser restricts recognition from a file.

### Personal and Work profiles

Use the profile control in the top bar. Select **Work → Edit → Apply selection**, enter **Add task Draft a quote**, then confirm. Reload to verify the task. Choose **Read only** in Work. **Task summary** still works. **Delete task 1** must leave the list unchanged. Switch back to **Personal → Edit** and verify the work task is absent.

The panel keeps this setting per tab across reloads. A fresh independent tab defaults to Personal with editing enabled. Duplicating a tab can copy its selection. Switching reloads the page and drops temporary packs. Finish pending commands first. Each profile has separate tasks, reminders, saved packs and encrypted chat slots. Keep a tab for each profile open to receive both sets of reminders. The saved interface language is shared.

Read-only mode allows queries and active pack replies. It disables edits, backup and restore, extension management and chat in the panel. Anyone using the browser can change modes. These profiles provide local organization only. There is no sign-in or server-enforced access control. Keep real customer information out of the demo. Tasks and packs remain unencrypted.

### Workspaces

[Try two sample workspaces offline](web/spaces-demo.html#en). Add a task in Studio, switch to Office and return. Reload resets the example. Its records live in memory.

In the running panel select **Work → Edit → Apply selection**. Existing Work tasks stay in **Default workspace**. Select **Workspaces**, enter a name such as **Workshop**, then **Preview new workspace → Confirm and open**. Start with a letter or digit and use up to 32 characters including spaces, underscores or hyphens. Check the active workspace before editing. Switch via **Workspaces → Open workspace**. Read-only mode allows switching. Changing modes inside Work keeps the current area. Returning from Personal opens the default area.

Each named workspace has its own tasks, reminders, projects, history, calendar, packs and encrypted chat slots. Language is shared. Each tab keeps its selection on reload. Optional actions start off in new workspaces. Enable the required ones for that tab and workspace under **Module permissions**.

- Download a separate JSON backup for every workspace. Named areas use v6 for checklists, v5 for annotations without checklists and v4 otherwise. All include the name and unique ID, tasks, project details and reminders. History, packs, permissions and memory are excluded. Backups are plain text.
- To merge missing records, open the matching workspace and use **Backup and restore**. An identical name with a different ID is rejected.
- On a clean browser profile, choose **Work → Edit → Workspaces → Recover missing workspace**. Review the name, ID prefix, time and counts before confirming. Existing names and IDs block recovery. If a name conflicts, use a separate clean browser profile.
- Back up before clearing site data. After adding annotations, test older versions in a separate browser profile with a pre-upgrade backup. Named workspaces and v4 require v0.21 or later. Return to the same browser profile and address to reopen them.

Anyone with access to this browser can switch workspaces. Names and tasks are unencrypted. IDs help prevent accidental imports. They do not authenticate files. Use sample records only. Business use requires server-side authorization and tenant separation.

### Module permissions

Try the [offline example](web/modules-demo.html#en). Disable CSV download, preview and confirm. The report stays readable. Change profiles or modes to compare the available actions. Reload to reset the sample.

On Home, open **Module permissions** at the bottom of the selected profile. In Edit mode, choose actions and preview the changes before confirming. Confirmation reloads the page. Preferences survive reload in this tab and profile. A duplicated tab may inherit a copy. Personal and default Work retain their existing behavior. Optional actions start off in named workspaces. Read-only mode overrides all four choices.

- **Chat** controls the Home dialog, chat memory UI, AI status check and question requests from that panel.
- **Pack management** controls adding and changing packs. Active replies remain available.
- **CSV download** controls Work report export independently of viewing and editing.
- **Calendar alerts** controls the option to start Work alerts. Turning it on never requests browser permission by itself.

Tasks and JSON backups stay available in Edit mode. Back up session-only records and restore them in a persistent profile before applying changes. Reloading drops temporary packs. Unreadable module settings disable optional actions until reviewed and saved again.

These preferences guard local interactions. Anyone with browser access can change them. Server routes, browser site permissions, other tabs and standalone examples remain separate. Do not depend on these options for tenant or user authorization.

### Work board

Try [six sample tasks](web/work-demo.html#en) without storage. Reload to reset the example. For persistent tasks, use the local server, select **Work → Edit → Apply selection**, then **Work board**. File mode does not provide the shared board. Export existing file-mode data before switching origins.

Use **New task** or **Edit** to assign a project, a calendar due date and a status. Review the preview, then cancel or confirm. Wait for the save confirmation. Reload keeps the board and saved tasks, and resets filters and unsaved edits. Project suggestions come from task labels (up to 60 characters). Titles must be unique within the active workspace. Project filters scope the totals. Due dates use the local day, exclude completed tasks from Today and Overdue, and do not schedule reminders. Use Home to view reminders. Closing a task on the main screen moves the same task to Done. Reopening restores its previous active column. Review conflicting edits again after another tab changes the list.

### Subtasks

[Try the offline example](web/work-demo.html#en-steps). Check the second step, move it up, then choose **Preview → Confirm save**. The card shows **2 / 3**. Reload to reset the example.

- For persistent use choose **Work → Edit → Work board**, then **Add subtask** or **Subtasks** on a card. Press Enter on the last populated row to add a step. Each task supports up to 30 distinct steps of up to 100 UTF-16 units each. Some emoji use two units.
- Steps have one level. Completing all steps leaves the parent status in your hands. Cancel or press Escape to discard a draft. Reopen it if another tab changed the data. Viewers can inspect saved steps.
- A checklist protects its parent from individual deletion and creation undo. Remove every row, preview and confirm removal to clear the checklist. To undo step changes, enable subtask history separately before editing. Clearing all tasks or deleting the workspace removes the steps too. Back up first.
- Steps are stored unencrypted in this browser and in Work backups. Titles stay out of CSV and AI requests. Local views provide no enterprise authentication. Keep secrets out.

**Work backup v6** is emitted only when a checklist exists. Open it with v0.27.0 or later in the matching Work scope. Optional annotations and links travel with it. Comparison displays progress and flags differences without revealing step titles. Even a different order on a matching task protects that list and its connected chain from replacement. Older backups cannot erase local steps. Before upgrading, export each area separately. Use a separate browser profile and pre-upgrade backup for a downgrade.

### Task notes and priority

[Try the offline example](web/work-demo.html#en-notes) or choose **Work → Edit → Work board → Task notes**. Search all projects in this workspace by title, number or note. Unannotated tasks count as normal priority. Select a task, enter up to 500 UTF-16 units, set priority or link one preceding task. Review both versions with **Preview**, then cancel or confirm. The card shows the preceding task’s status. Links are advisory. Cycles are refused. Read-only users can view notes.

Use **No link** to retain text when unlinking. **Remove note and settings** clears all three fields after review. Remove the annotation and incoming links before deleting a task or undoing its creation. Bulk clear erases notes too. Notes have no undo history and are excluded from report CSV and AI requests. Keep sensitive data out of the browser and plain-text backups.

### Plan in words

[Open the offline example](web/work-demo.html#en-schedule) or use **Work → Edit → Work board → Plan in words**. Both languages work in this box. It uses local text rules without a model, microphone or network request. Home commands are unchanged.

- `Tomorrow at 10:00 Review the slides` creates a one-date draft. A weekday alone means the nearest matching day, including today. Explicit dates use a year, such as `2028-02-29`, `29.02.2028` or `29 February 2028`.
- `Every Monday and Friday at 10:00 Check the project` covers 14 days starting today. `Every weekday at 9am Review notes for 3 weeks` covers 21 days. Daily requests default to seven days. Use numeric periods of 1–28 days for daily or weekly rules. Adjust the end date in the form for longer periods.
- `Every month Prepare a report` starts today and runs through the end of the third calendar month. Short months follow the same rules as the manual planner.

Type one date or rule, an optional local time, then the task name. Keep phrases within 240 characters and names within 87. Create a draft with Enter, check the workspace, edit the fields and preview. Escape keeps your phrase. Make a fresh draft if the local day changes. Only confirmation saves dated tasks and optional reminders. The sentence itself is transient. Use the manual form or separate drafts for exceptions, multiple times and unsupported phrases.

### Manage plans

[Open the sample](web/work-demo.html#en-batch). One of the four new tasks is complete. Deselect one of the three available rows and preview the remaining two. Cancel or confirm. Reloading the sample restores ten tasks.

- In a Work editor, create at least two new tasks with a single approval in **Recurring task** or **Plan in words**. Open **Manage plans** and check the workspace and plan. The board only groups tasks explicitly linked at creation. Earlier versions, existing dates and imported backups do not acquire these links.
- Choose dates. Tasks with later active edits, completed tasks, removed tasks and previous reversals are protected. Reminders stay by default. Opt in to remove matching reminders created with the selected tasks. The ID, title and instant must still match.
- Review the exact list. Escape cancels. Confirmation permanently removes the selected records in one write. Download a backup first if needed. Reopen the review if another tab changed the list.
- With history off, only the latest plan on this page is available until the next change or reload. Partial undo also ends that window. For persistence, enable task history before creating a plan. Links retain IDs, order and reminder times locally while all original additions fit in the last 50 entries. Clearing history erases the links. Backups exclude them.

### Recurring tasks

[Try the sample](web/work-demo.html#en-repeat) or open **Work → Edit → Work board → Recurring task**. Check the workspace, enter a name (up to 87 characters), pick a project if needed and select a date range. Preview before saving. Escape cancels. Review again after a list change, midnight or an elapsed scheduled time.

- Choose daily, selected weekdays or monthly. January 31 becomes the last day of February and then March 31. Both endpoints count. The range may cover 366 days and one approval adds at most 50 new tasks. Past days are skipped.
- Each date becomes an independent task such as **Review · 2028-01-31**. An existing matching title in this workspace skips that date including its reminder, even if completed or in another project. Renaming frees up a title. Plans do not renew automatically.
- Optional local reminders skip elapsed times and existing reminders with the same dated title. A missing local time is rejected. An ambiguous time uses the earlier instant. Travel leaves saved instants fixed. Keep Home open in the corresponding workspace to see reminders. The demo does not deliver reminders.
- One approval saves the batch. Each task counts toward the optional 50-entry history. Review any eviction count. Single-task undo, completion and deletion affect only the task. Dismiss reminders separately on Home. Use **Manage plans** to undo multiple additions from one approval. Existing Work backups include tasks and reminders and exclude history.

#### Skip closed days

Set weekly working days and one-off closures in **Workload → Work calendar**. All seven days are open by default. In **Recurring task**, closed dates are marked and included unless you select **Skip closed days**. This setting belongs to one draft.

- In **Plan in words** try `Every Monday, Wednesday and Friday at 10:00 Check the project. Skip closed days.` A final “Skip closed days” after a period or comma checks that option. You can change it before the preview. This is a typed Work board command.
- Expand **Skipped closed days** for dates and reasons. Past dates and existing titles are counted first. One-off closures take precedence over weekly closures. Skipping leaves the end date in place and creates no tasks or reminders on excluded dates.
- The 50-task limit applies after filtering. A preview with no new dates cannot be approved. Review again if another tab changes the calendar. Unreadable settings block skipping and trigger a warning for unfiltered plans.
- In the [offline example](web/work-demo.html#en-workdays), Sunday is closed weekly and the first Wednesday is a one-off closure. Preview the sample phrase for five dates. Choose **Edit**, clear the checkbox and preview all seven dates with two warnings. Reload to reset.

### Review a plan before saving

When you preview a one-off or recurring Work plan, **Daily workload** shows the open deadlines before and after each proposed addition. It uses all projects in this workspace, even with a project filter. Completed tasks, undated tasks and checklist items do not count. The preview covers only dates that would be added, after past dates, duplicates and any closures you chose to skip have been removed.

- The threshold starts at the Workload selection (default 3). Try 1–20 in the preview. Edits keep that choice within the draft and leave Workload unchanged. At 3, moving from two to three tasks is fine. Moving from three to four triggers a warning.
- Only a new reminder can conflict with existing reminders in the same minute. The summary counts affected dates. Each row shows the number of existing reminders in that minute. **Go to first warning** jumps to the earliest flagged date.
- Warnings never move or skip tasks. Edit the time and preview again, cancel or choose **Confirm and add**. A change in another tab requires a fresh review.

In the [example](web/work-demo.html#en-capacity), choose **Create draft → Preview**. Tomorrow crosses the threshold. Two days from now a reminder conflicts. At threshold 4 only the reminder warning remains.

#### Change one conflicting reminder in the draft

In the [example](web/work-demo.html#en-capacity) choose **Create draft → Preview**. Raise the threshold to 4 and choose **Go to first warning**. Two days from now, 10:00 conflicts. Pick **10:15**. That row changes to **10:00 → 10:15**. Other dates, tasks and existing reminders stay put.

- Suggestions check occupied reminder minutes in this workspace only. They do not check external calendars, meeting durations or personal availability.
- Search up to two hours either side of the original time, in 15-minute steps on that local date. The nearest three options appear, later first on ties. Occupied minutes, elapsed times and missing local times during clock changes are skipped. You can keep the original even if there are no alternatives.
- Pick separate times for multiple dates. **Restore original time** resets one row. Changing the threshold keeps choices. **Edit** clears all per-date choices and returns to the shared time.
- **Cancel** writes nothing. **Confirm and add** saves the reviewed times. If another tab changes the data or an alarm expires, preview again and review the choices. Batch undo tracks the times that were actually saved.

#### Compare multiple time changes before approving

Open the [time review example](web/work-demo.html#en-times). Select **Create draft → Preview**. Four days have conflicts. Choose **Try first suggestions · 3**. **Changed times** lists 10:00 → 10:15, 10:00 → 09:45 and 10:00 → 10:30 in date order. Every nearby slot on the fourth day is taken. Use **Go to first warning** to inspect it. Confirming as shown adds another reminder at 10:00 on that day.

- The combined action appears if at least two dates initially offer alternatives. Its count shows remaining conflicts with suggestions. Previous choices stay in place.
- Select a comparison row to focus the date. **Restore original time** resets one date. **Reset all times** resets every choice, including manual picks. A restored date is eligible again on the next combined action.
- **Review time changes** takes you back to the comparison from the bottom of the list. If a single requested time has expired, preview again. No part of that selection is applied. Only **Confirm and add** saves records.

#### Keep the task and skip its new reminder

In the [time review example](web/work-demo.html#en-times), choose **Create draft → Preview → Try first suggestions · 3 → Go to first warning**. Select **Skip reminder** on the fourth day. The row shows **Task only** and conflicts drop to zero. All seven tasks remain, with one fewer new reminder. Existing reminders stay intact.

- Each new reminder can be skipped independently. Deadline counts and workload warnings stay the same. A time that has elapsed or a reminder with the same task title already on file creates no new alarm and offers no switch.
- **Review skipped reminders** returns to the comparison. Select the date and choose **Restore** to bring back the last chosen time while it is still valid. Otherwise preview again. **Try first suggestions** and **Reset active times** leave skipped reminders off.
- **Edit** returns to the form and clears both choices. **Cancel** writes nothing. **Confirm and add** saves the final review. Running the same rule again does not backfill reminders for existing tasks.

### Add a reminder from a saved task

In **Work → Edit → Work board**, select **Remind** on any open task. This also works for a date you skipped in an earlier plan.

1. Check the task number and workspace. The date defaults to a current or future deadline, otherwise today. Pick a date, enter a local time and choose **Preview**.
2. The same normalized title in the same minute blocks a duplicate. Comparison folds case, accents and whitespace. For other conflicts, preview a nearby time or explicitly choose **Add in same minute**.
3. Check any closed-day or late warnings. Suggestions only update the review. **Confirm and add** saves one reminder. **Cancel** and Escape discard it. Start again if the list, day or selected instant changes.
4. Keep **Home → Reminders** open in that workspace. Sleeping or background tabs may deliver late. To dismiss a reminder, select its remove control and confirm.

The task ID selects the source. The independent reminder copies its current title. Other times with a matching title are advisory. Renaming, completing or deleting the task and undoing its original plan leave this reminder intact. With history off, saving ends temporary undo for the previous plan.

### Reschedule a reminder

Choose **Work → Edit → Work board → Reminders** when the workspace has reminders. The picker includes the entire active workspace, independent of project filters. Upcoming items come first.

1. Check the number, title and current time. Pick a future local minute and choose **Preview**.
2. An unchanged minute or another reminder with the same normalized title in that minute cannot be approved. For other collisions, try a suggestion or select **Move to same minute**.
3. **Confirm change** updates the time in place at the start of the selected minute. **Cancel** or Escape discards the review. Keep Home open in this workspace for alerts. Sleeping tabs can deliver late.
4. **Undo time change → Confirm undo** restores the original timestamp including fractional seconds. Only the last edit can be undone, before the old time passes, another record changes or this page reloads or closes. Restoring a duplicate is blocked.

Deadlines and plan history stay intact. Undoing a plan can remove reminders only while their ID, title and time match its original records. Moving one protects it from that removal. Restoring the original time can restore the match. With history off, a save ends temporary undo of the previous plan.

### Workload and due date review

Open **Work board → Workload** for seven days starting today. Move by seven days or pick a bar to inspect one day. Each open parent counts once, regardless of hours, assignee or checklist size. The project filter and threshold reset on reload. The default threshold is 3, adjustable from 1 to 20. Only days strictly above it count as busy.

**Busy days** counts days in the selected period. Its list includes every open task on those days. **Overdue**, **Predecessor open** and **Undated** check all dates for the selected project. These groups may overlap. A direct predecessor may belong to another project in the same workspace.

1. Open the [example](web/work-demo.html#en-workload). Raise the threshold to 4 to clear the busy day, then restore 3.
2. Choose **Busy days → Publish the landing page → Change date → In 3 days → Preview**. Today would go from four open tasks to three. Check the predecessor warning and cancel. Nothing should change.
3. Repeat and choose **Confirm date**. Six open tasks remain in the period. Reload resets the example.

The real board previews counts across all projects in this workspace. Past dates, threshold crossings and direct links are advisory. Confirmation moves just one deadline. Check reminders and dates embedded in recurring titles separately. Enable task history before changing a date to make undo available. Read-only mode and damaged history disable date editing. Review again if local data or the day changes. Everything runs locally with existing backup formats.

### Workspace working days

Open **Work board → Workload → Work calendar**. All seven days start open. For example, a team working on Saturdays can uncheck Sunday alone. Leave at least one weekday selected. Select a date and press **Add** for each one-off closure, up to 366 distinct dates. Use × to remove one.

- **Preview** compares the saved and proposed settings and counts affected open deadlines across all projects. **Confirm calendar** saves them. **Reset** also requires review. Viewers can inspect settings only.
- Workload and the monthly calendar mark closed days. **On closed days** covers all dates in the selected project. Suggestions skip closed days. Manual single-task reviews warn when you choose one. Deadlines, recurrence rules and reminders stay in place.
- Settings are local and unencrypted. Task history cannot undo them. If a setting is unreadable, tasks remain visible and suggestions stop until you review and reset or restore the calendar.

**Keep two backups.** Task backups omit calendar settings. In the local panel use **Download saved calendar** separately. The JSON contains the format, version, workspace ID and saved days. Choose **Review backup**, select a calendar file up to 8 KiB and confirm the proposed change. Default files only apply to the default workspace. Named workspaces require the same ID. Recreating the same display name creates a new ID. In a new browser, recover the named workspace from its task backup first. Matching IDs help prevent mistakes. Files are unsigned and unencrypted.

In the [offline example](web/work-demo.html#en-workload), add today as a closure and preview four open deadlines. File controls are unavailable in the example and refresh restores the defaults.

### Date suggestions

In **Workload**, select **Change date** or **Add date**, then **Suggest dates**. The window covers 14 calendar days starting today, even when the chart shows another week. Each option shows how the open count would change across all projects in this workspace.

| Priority | Ranking |
| --- | --- |
| High | Earliest date first |
| Normal | Avoid delays first, then choose quieter days within each group |
| Low | Lightest days first, even if later than the current date |

Earlier dates break ties. The list contains up to three dates. **Weekdays only** additionally skips Saturdays and Sundays and resets on each new edit. Add holidays as closures yourself. Work hours and task duration are outside this calculation.

- The current date and days that would exceed the threshold are excluded. Reaching the threshold exactly is allowed.
- Only direct open links constrain suggestions. Dates must fall strictly after the predecessor and strictly before the earliest dependent. Missing linked dates or no eligible days produce an explanation. No linked task moves.
- In the [example](web/work-demo.html#en-workload), choose **Publish the landing page → Change date → Suggest dates**. At threshold 3 with weekends included, the first option is two days from today. The predecessor is due tomorrow. The proposed day goes from one open task to two.
- Pick a suggestion to preview it. **Cancel** discards it. **Edit** lets you revise it. Manual date entry and shortcuts remain available. Only **Confirm date** writes the chosen deadline.

These local rules store no suggestions and send no task content to any model or external service.

### Deadline calendar and optional alerts

Use **Work board → Calendar**, try [the offline example](web/work-demo.html#en-calendar) or open [the live calendar](http://127.0.0.1:48321/work.html#calendar) on the local server. Select a project and a date. Use arrow keys, Home/End or Page Up/Down to move between days, week edges and months. **New task** prefills the chosen date and project. Review, then confirm. Changes use the shared Work list and existing history controls. No separate reminder is created.

Counts show open tasks. A check mark means all tasks for that day are complete. Select a date for the full list. **Next 7 days** starts tomorrow and includes day seven. **Overdue** includes earlier months. **No date** includes open legacy tasks. Reload returns to today and resets filters. The example resets its sample tasks on reload.

**Browser alerts → Enable on this page** is optional in the live Work editor. The browser may ask for site permission. If any open Work task is due today or overdue, the page requests one generic notification per local day across projects in the active workspace, regardless of filters. It contains no task names, project names or counts. Work board, report and calendar share this setting until you turn it off, reload, leave for Home or close the page. Each tab is independent. Enable it in just one tab. The browser may retain site permission. Sleeping tabs, platform settings or a denied permission can delay or prevent delivery. The offline example and read-only mode never request permission.

### Task history and undo

Open **Work board → Task history → Enable history** and confirm. Recording is off by default. It starts with your next single-task change on Home or the board. The [offline sample](web/work-demo.html#en) includes six temporary entries and resets on reload.

Choose a task in history, compare Before and After, then preview **Undo**. Confirm to reverse the latest outstanding change for that task alone. Reversing an addition removes that task. Reversing a deletion restores its original ID, metadata and status. Resolve any title collision first. Reload the review if another tab updates the list. Read-only mode allows viewing only.

The last 50 individual changes include old names and deleted tasks. They are unencrypted in this browser and visible to other users with access. Do not enter sensitive data. Use **Erase and turn off history** to remove only the history. Bulk clear erases history as well as tasks and reminders. Neither reminders, bulk clear nor backup merges are undoable. JSON backups omit the history and opt-in. Back up current tasks separately and avoid mixing application versions in open tabs.

### Subtask history and undo

[Try the example](web/work-demo.html#en-step-history). Preview and confirm undo of the removed checklist on “Test the mobile menu”. Its card shows 2 / 3. Reopen **Task history → Subtask history** and undo the earlier check to see 1 / 3. Reload to reset the example.

1. In **Work → Edit → Work board → Task history**, enable task history if needed. Then separately confirm **Enable subtask history** in that workspace. Even existing task history users start with this second option off.
2. Each confirmed checklist edit records the saved and new list as one change. This includes creating, reordering, checking and removing lists. The first change captures the list as it stands. Previously deleted steps cannot be recovered.
3. Open **Task history → Subtask history → Preview undo**. Compare both versions. Cancel to leave everything intact. If another tab changes the data, reopen the review.
4. Confirming undoes only the latest retained edit for that parent. Its status, notes and reminders stay intact. Continue in reverse order for that task. Undo consumes the entry. There is no redo. The read-only view does not expose subtask history.

Each workspace retains up to 20 checklist changes separately from its 50 parent entries. The next change evicts the oldest entry when full. Both versions can include deleted step titles and stay unencrypted in this browser. Keep sensitive details out. JSON backups include live steps only. Neither step history nor its opt-in travels with backups. CSV excludes step titles and history.

Erasing subtask history preserves current lists and parent history. Turning off parent history erases both histories. Removing a task, including undo of its creation, permanently clears its checklist history even if that task is later restored. If only subtask history is damaged, erase that log separately. Back up current records first. Use a separate browser profile and a pre-upgrade backup when testing older versions.

### Project report

Use **Work board → Project report** or try [the offline example](web/work-demo.html#en-report). The report covers all tasks in the selected workspace regardless of board filters. Every task has equal weight. The overall percentage is completed tasks divided by total tasks. Unassigned tasks form a separate group and count towards the overall rate. Completed tasks are excluded from open deadlines. Dates follow the device's local calendar.

The [example](web/work-demo.html#en-report) contains 2/6 completed tasks (33.3%) and 4/7 completed steps (57.1%). **Tasks with steps left · 2** opens both parents. “Finish the script” is complete but still needs proofreading. Check the remaining step, preview and confirm. Returning to the report shows 5/7 steps (71.4%) with task progress unchanged.

Each step counts once, including unfinished steps on completed tasks. A warning flags these parents. Use **Tasks with steps left** for the whole workspace or one project. Clearing a task’s final outstanding step removes it from that view. Toggle the same filter on the board to show all statuses. Projects without lists have no step percentage. If the workspace has no lists, the original report layout remains.

Select a project or an overdue count to open the matching tasks. **Work board** returns to the previous filters. Reload keeps the report open and resets sample data in the offline example. In the sample, completing today's task changes progress from 33.3% to 50%. Undo restores 33.3%.

Editors can review and download a UTF-8 CSV with one row per group. Project names, counts, progress and earliest open deadlines are included. Check project names before sharing. Task titles, history and reminders are excluded. A CSV cannot restore your data. English uses comma separators, Turkish uses semicolons. A change from another tab cancels a pending download review. Read-only mode supports viewing and filtering.

The default CSV retains its 14 columns. **Include subtask counts and progress** appends seven columns for this download only. They contain tasks with lists, total steps, completed steps, remaining steps, step progress, tasks with steps left and completed tasks with steps left. A project without lists has a blank step percentage. Both formats omit step titles and notes.

### First task by keyboard

On a freshly opened page, press **Tab** and then **Enter** to skip to the command box. Use the demo sample or type **Add task Slides** in the panel. Press **Enter** to preview. Focus starts on **Cancel**. Press **Esc** to discard, or **Tab** to **Confirm** and **Enter** to save. After a row action, focus returns to its button or to the matching add button when the row is gone.

### Compare spoken commands

Use number words from 1 to 99 for task IDs or delays. Try **Complete task twenty-one** or **Remind me in twenty five minutes to stretch**. In the demo, expand **Compare two commands** to check two interpretations without opening the microphone or running either command.

If the recognizer supplies conflicting alternatives, Jarvis keeps the draft for review. A recognizer may supply only one interpretation. Check the preview before approving. Typing in the command box stops a pending recognition session and ignores late results.

### Add a command

Type **Task summary** to see your progress. To add an optional command, open **Extensions → Choose JSON file** and select [examples/workload.json](examples/workload.json). Review the preview, click **Enable in this tab** and type **My workload**. Then open [the command builder](web/builder.html), choose **EN**, edit the bilingual example, and download its JSON. Enable the new file in the same panel and try **Daily review**. Up to six packs can coexist. Replies use counts only. Replacement requires separate approval. Temporary packs clear on reload. Optionally select **Save in this browser and enable on startup**. Saved text is unencrypted and tied to the browser profile and address. Omit sensitive information. Pause, resume or forget a saved pack individually.

To test updates, save [the first version](examples/day-review.json), reload and type **Daily review**. Approve [the next version](examples/day-review-v2.json) and try **Evening recap**. Use **Review previous version → Restore previous version** and confirm. **Daily review** still works, while **Evening recap** disappears. See the [developer guide](EXTENSIONS.md#english) for a standalone Node.js example, the format and the validator.

### Backup and restore

Personal retains v1 compatibility, including all previous backups. The default Work area reads v2 and v3. Named workspaces read matching v4 files. Both Work scopes use v5 when notes, priorities or links exist without checklists. Use v0.25.0 or later for these files. Restore remaps one-based task positions to new IDs. An exact replay is safe. Conflicting annotations or partially matching links stop full import. Use a clean browser profile to restore everything. Default Work exports with project details use v3 and require v0.16.0 or newer. Matching task titles keep all local fields, even across projects. A mismatched file is refused before preview. Backups can be edited externally, so only open files you trust.

**Review reminder times (v0.41.0)**

[Try the reminder example](web/backup-demo.html#en-times). Rehearsal moved from 10 to 11. The **Choose** group shows both times. Confirming keeps 11 and adds the new Delivery reminder. To also add 10 as a separate entry, check **Add this reminder too** before confirmation.

Backups carry no stable reminder IDs. Exact title and timestamp matches consume one occurrence each. Remaining reminders with a matching normalized title on this device require a choice, including extra copies. When several match, the panel shows one example and the number of others. A renamed reminder may appear new. An empty target preserves repeats. File changes, cancellation and stale approvals discard the selection.

**Compare before restoring (v0.26.0).** [Try the offline example](web/backup-demo.html#en). Inspect the conflicting chain and preview two independent tasks. Confirm to go from three to five sample tasks. Reload to reset.

- The preview groups records in the file as **New**, **Choose**, **Identical**, **Skipped** or **Conflict**. Local-only records remain untouched. Changed fields and the two versions are shown without note bodies. Filters and pages of 20 rows change only the view.
- A conflict protects the entire connected chain. If other new tasks remain, choose **Preview independent tasks**. Review all pages and choose **Add tasks** to confirm. Wholly new chains keep their links. Partial recovery excludes all reminders because they have no verifiable task references.
- Cancel to keep the list. If another tab edits it, select the file again. Invalid data and mismatched workspaces never offer partial recovery. Back up the current list first. There is no bulk undo for a confirmed import.

In Edit mode at the bottom of the panel, select **Backup and restore → Download JSON backup**. The unencrypted file contains task titles, completion flags, any annotations and reminders with their original timestamps. Keep it private. Never attach a real backup to an issue.

Use **Choose backup file**, review the additions and skipped count and press **Add items** to confirm. The browser reads the file locally. Existing tasks keep their status when their normalized titles match. Matching reminders keep their original time. Imported items get new local IDs. Previously declined reminders can be offered again. Limits are 2 MiB and 5,000 combined entries. The resulting list must also fit a new 2 MiB export. In session-only mode, closing the tab loses the imported items.

### Developer notes

Use `compare(...).reviewSelected(rows)` for interactive recovery. Pass only optional row objects from the same comparison. Omitting the array skips all optional entries. The original `preview()` and `review()` APIs retain exact matching and include every unmatched occurrence, even at a different time. Use plan counts for approvals. A conflicting chain only allows `reviewIndependent()`, which omits all reminders.

[Security and privacy / Güvenlik ve gizlilik](SECURITY.md)

## Lisans / License

[MIT](LICENSE) · BilgiliMedia contributors. This project is independent and is not affiliated with OpenAI.
