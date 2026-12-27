# Mikrofon testi / Microphone test

## rc.75 · Sesli Sohbet

Durdurma isteği hata verirse tarayıcı göstergesini kontrol et. Otomatik deneme [PILOT.md](PILOT.md) içinde. Uyarı cihazın açık veya kapalı olduğunu kesinleştirmez. Eski ses sonuçları işlenmez.

## rc.65 · Aygıt arızası örneği

[Prova adımları](PILOT.md) çevrimdışı çalışır. Süre raporunda mode=simulation ve result=audio-capture görülür. İzin reddi örneğinde result=not-allowed kalır. Yazıya geçince önceki rapor temizlenir.

## rc.63 · Simülasyon

[Deneme adımları](PILOT.md) gerçek izin gerektirmez. Teknik rapor açılırsa ret örneğini mode=simulation ve result=not-allowed değerleriyle tanıyabilirsin. Yazıya geçince önceki rapor temizlenir.

## rc.62 · İlk izin reddi

[Deneme adımlarında](PILOT.md) ret sonrasında odak “Yazıyla devam et” düğmesine gelmeli. İlk 60 saniye içinde tek seçim yapılabilir. Gecikmiş izin sonucu veya süre sonu mikrofonu açmamalı.

## rc.61 · Ses tanıma desteği

[Deneme adımlarında](PILOT.md) destek yoksa mikrofon düğmesi devre dışıdır. Otomatik örnek kullanılabilir. Destek varsa mikrofon seçeneği ve açık onay adımı korunur.

## rc.60 · Yeniden başlatma

[Deneme adımlarında](PILOT.md) klavye ile yeniden başlatma mikrofon izni istememeli. Sekme gizlendiğinde veya kullanıcı odağı başka yere aldığında odak zorla değiştirilmemeli.

## rc.59 · Klavye

[Deneme adımları](PILOT.md) çevrimdışı çalışır. İlk turdan itibaren mikrofon seçeneği gizli kalmalı. Üçüncü yanıttan sonra yazı alanı kapanmalı.

## rc.58 · Kesinti sonrası seçim

[Mikrofonsuz deneme](PILOT.md) sırasında sayaç ayrı bir timer öğesidir. Odak seçim düğmesinde kalmalı. Fiziksel ekran okuyucu denemesinde her saniye yeni bir otomatik anons duyulmamalı.

## rc.57 · Yazı alanı

[Deneme adımları](PILOT.md). İlk 60 saniyelik süreyi, klavye odağını ve taslağı kontrol et. Sayaç ayrı bir timer öğesinde yer alır. Gerçek ekran okuyucu ve cihaz doğrulaması bekliyor.

## rc.55 · Geciken izin reddi

Süre dolmadan gelen ret yazıyla devamı engellememeli. Süre dolduğunda gelen ret veya sorgu hatası, odak olayını beklemeden etkin yazı alanını kapatmalı. Yeni bir dinleme veya yanıt oluşmamalı. Gerçek cihaz kabulü açık.

## rc.52 · Çevrimdışı düzeltme

[Prova](PILOT.md) sırasında kesinti ve yanlış ifade sırasını değiştir. İki bilgi de görünmeli, bağlantı dönüşü kayıt veya dinleme başlatmamalı. Otomatik senaryolar fiziksel cihaz kabulünden ayrı tutulur.

## rc.51 · Üçüncü tur

[Çevrimdışı denemede](PILOT.md) üçüncü turu yazıyla tamamla. Özel giriş yöntemi kullanılıyorsa aday karakteri seçen Enter mesajı göndermemeli. Gönderim için ayrı Enter kullanılmalı. Gerçek klavye ve sağlayıcı kabulü açık.

## rc.50 · Sekme değişimi

Sekmeyi gizlemek provayı durdurur. Geri dönmek mikrofonu başlatmamalı. Yeni provada yazılan ifade, önceki provanın geciken olaylarıyla gönderilmemeli veya değiştirilmemeli. [Mikrofonsuz deneme](PILOT.md) ve otomatik denetimler fiziksel mikrofon kabulü yerine geçmez. Gerçek izin değişimi, cihaz ve uyku dönüşü açık.

## Bağlantı giderse / Losing the connection

Önce [mikrofonsuz örneği](PILOT.md) çalıştır. Bu örnek ağ ayarlarını değiştirmez. Aşağıdaki isteğe bağlı kontrol için diğer işleri etkilemeyen, boş bir test profilinde [yerel sohbeti](http://127.0.0.1:48321/talk.html) aç. Tarayıcı konuşmayı dış hizmete gönderebilir. Yalnızca bunu kabul ediyorsan örnek cümlelerle dene.

1. **3 turlu prova → Mikrofonla dene → Onayla ve başlat** seç. Okumayı kapalı bırak. İlk turda “Güneş enerjisi”, ikinci dinlemede “Merhaba” de. İkinci ifade bu örneğe uymadığı için prova durmalı.
2. **Yazıyla devam et** seç. “Örnek” yaz ve göndermeden bekle. İstersen yalnız bu sekmede geliştirici araçlarının Ağ bölümündeki çevrimdışı seçeneğini kullan. Bilgisayarın ağ ayarını değiştirme. Bildirim geldiyse yazı korunmalı ve mikrofona dönüş beklemeli.
3. Aynı ayarı önceki durumuna getir. Kendiliğinden onay ekranı, dinleme veya yanıt oluşmamalı. “Örnek ver” şeklinde tamamlayıp Enter’a bas. Sonra “Özetle” gönder. Süre ilk başlatmadan itibaren 60 saniye. Geç kalırsan deneme kapanır.
4. Ayrı denemede yazı alanı boşken **Mikrofonla sürdür** seç. Tarayıcı izin durumunu doğrularsa bağımsız onay ekranı beklenir. **Vazgeç** seç. Mikrofon açılmamalı. İzin kontrolü sırasında kesintiyi yakalayamadıysan bu durumu gerçek cihazda doğrulanmış sayma.
5. Önceki ağ ayarına döndüğünü kontrol et. Tarayıcı, dil, tur, sonuç kodu, tekrarlanan yanıt ve beklenmeyen dinleme sayıları yeterli. Taslağı veya ses kaydını paylaşma.

Ağ bildirimi ses hizmetinin erişilebilirliğini kanıtlamaz. Yazı alanı açıkken gelen kesinti, bekleyen izin kontrolünü geçersiz kılar. Kullanıcı sese dönmek isterse yeniden seçer ve onaylar. **Okumayı bırak ve yaz** ile başlayan geçişte kalan bölüm yalnızca yazılıdır. Okuma devam ederken geçişten önceki bağlantı kaybı provayı sonlandırır.

Try the [silent example](PILOT.md) first. If you accept browser speech processing, use the local page in a separate test profile. Say “Solar energy”, then deliberately say “Hello” at the next prompt. Choose **Continue by typing**, enter part of **Give an example** and keep the text unsent. Optionally emulate offline in this tab only. Restore the tab's network setting. The draft should remain with no automatic mic, consent or reply. Finish typing within the original minute. A fresh mic choice requires permission and confirmation. Log missed timing windows as untested. No transcript is needed.

## Okumadan yazıya geçiş / Readout to typing

Önce [sessiz denemeyi](PILOT.md) yap. Gerçek Windows denemesi isteğe bağlıdır. Tarayıcı sesini harici bir tanıma hizmetine gönderebilir. Yalnızca bu koşulu kabul ediyorsan örnek ifadeleri kullan.

1. **3 turlu prova → Bu prova için süreleri göster → Mikrofonla dene → Yanıtları cihazdaki sesle oku → Onayla ve başlat** seç.
2. “Güneş enerjisi” de. İlk yanıt bitince ikinci dinlemede “Örnek ver” de. İkinci yanıt hâlâ okunurken **Okumayı bırak ve yaz** seç. Bitiş önce geldiyse bu düğme kapanır. Eski düğme başka bir tura uygulanmamalı.
3. İlk iki yanıt korunmalı. Hoparlörde sesin kesilip kesilmediğini ayrıca kaydet. Tarayıcının mikrofon göstergesi kapalı kalmalı. **Özetle** yazıp Enter’a bas. Üç ayrı yanıt ve `readout_skipped=2 | keyboard_from=3` bekle.
4. Ayrı bir denemede **Durdur** veya Esc kullan. Prova kapanmalı. Ses çıkışı kullanılamıyorsa sonucu “denenmedi” olarak kaydet.

`completed` kullanıcının ekranda kabul ettiği yanıtı da sayar. `readout_skipped` o yanıtın okunmasının bırakıldığını belirtir. `mode` başlangıç biçimini gösterir. Tüm ifadeler ve ses kaydı rapor dışında kalır. Tarayıcıdaki [iptal isteği](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/cancel) sentez kuyruğunu temizleyebilir. Test sırasında aynı sayfada başka okuma başlatma. İstek hata verirse `cancel-failed` ile prova kapanır. Bu işaretler fiziksel sesin durduğunu kanıtlamaz.

For the optional Windows test, enable timings and local readout with explicit mic consent. Say “Solar energy”, wait for the second prompt and say “Give an example”. During the second readout choose **Stop reading and type**. Observe actual speaker output and confirm the mic stays off. Enter **Summarize**. Expect three replies, `readout_skipped=2 | keyboard_from=3` and no voice return. If cancellation throws, practice closes with `cancel-failed`. Keep speaker and headset observations separate.

## Okuma nerede bekledi? / Where did readout wait?

[İki sessiz örneği](PILOT.md) gerçek cihazdan ayrı dene. Windows’ta tanıma hizmetine ses gönderilebileceğini kabul ediyorsan **3 turlu prova → Bu prova için süreleri göster → Mikrofonla dene → Yanıtları cihazdaki sesle oku → Onayla ve başlat** seç. İlk dinlemede “Güneş enerjisi” de. Yanıt ekranda görünürken okuma bitmeden durdur veya doğal bir gecikmede süre sonunu bekle. Durdur ve Esc oturumu tamamen kapatır.

| Teknik rapor | Yorum |
| --- | --- |
| `phase=speaking` ve `readout_start=unreported` | Durdurma veya süre sonundan önce o yanıt için başlangıç bildirilmedi. Sesin kesinlikle çıkmadığı söylenemez. |
| `readout_start=reported` | En az bir parça için başlangıç bildirildi. Yanıtın tamamı için bitiş henüz alınmadı. |
| `start_elapsed_ms` | O bölümün başından ilk geçerli başlangıç bildirimine kadar geçen süre. Duvar saati veya ses uzunluğu değildir. |

Okuma tamamlanırsa bu kesinti alanlarını bekleme. Dil, tarayıcı, kulaklık veya hoparlör, süre ve ne duyduğunu ayrı kaydet. Sorun görülmezse “tekrarlanmadı” yaz. Ham ses, kişisel bilgi veya ekran görüntüsü gerekmez.

Run the [silent examples](PILOT.md) separately. For an optional Windows test with explicit mic consent, enable timings and local readout. Say “Solar energy”. Stop during readout or wait for a natural timeout. A reported start marks the first observed chunk start in this reply. The relative timestamp is measured from the start of the current segment. A missing signal leaves audibility unknown. Record actual sound separately. Ended replies need no interruption marker.

## Panelde ses çıkışı / Panel readout

[Sesli yanıtlar kontrolü](PILOT.md) mikrofon kullanmaz. Ses geç hazır olduğunda düğmeye yeniden bas. Metnin ve açık taslağın kaldığını kontrol et. Ses hatası sonrasında eski yanıt kendiliğinden tekrarlanmamalı. Bu kontrolü üç turlu mikrofon provası ve gerçek Windows uykusundan ayrı kaydet.

The [main panel exercise](PILOT.md) checks output without microphone access. Record late availability, preserved text and repeat counts separately from speech recognition, the three-turn practice and physical sleep.

## Türkçe

### Önce ses girişini ölç

Tek dosyalık mikrofon ekranını tarayıcıda açabilirsin. Alternatif olarak **BASLAT.cmd** ile açılan panelde **Mikrofon testi → Ses girişini yerel olarak ölç** seç. Bağlantı yeni bir sekme açar. Ölçüm ve konuşma tanıma ayrı işlemlerdir.

1. **5 saniyelik ölçümü başlat** düğmesine bas ve istersen mikrofon izni ver. **Şimdi konuşabilirsin** yazısını bekle.
2. Normal sesinle birden beşe say. Ölçüm beş saniye sonra biter. **Durdur**, Esc veya başka sekmeye geçmek de ölçümü durdurur.
3. Sonucu kontrol et. Bekleyen izin penceresi varsa kapat. Süre dolduktan veya ölçümü durdurduktan sonra gelen izin kullanılmaz.

| Ekran kodu | Anlamı ve sonraki adım |
| --- | --- |
| input / signal | Sinyal geldi. Ortam sesi de olabilir. Panelden üç komutu ayrıca dene. |
| input / quiet | Giriş zayıf veya sessiz. Windows ses ayarlarından varsayılan giriş cihazını ve ses düzeyini kontrol et. |
| input / denied | Tarayıcı ve Windows mikrofon izinlerini kontrol et. |
| input / missing, busy, disconnected | Bağlantıyı, ses aygıtını ve mikrofonu kullanan programları kontrol et. |
| input / unsupported, unavailable | Güncel bir tarayıcıda **BASLAT.cmd** ile açılan yerel paneli dene. |
| input / timeout, stopped | Eski izin penceresini kapatıp tekrar başlat. |

Seviye ekranı mikrofonu kendiliğinden açmaz. Ses dosyası oluşturmaz, cihaza ait bilgileri listelemez ve işlem sonucunu göndermez. Tarayıcı verdiğin izni hatırlayabilir. Sonucu bildirirken yalnızca ekrandaki kodu ilet.

### Paneli açmadan sesli komutları dene

Tek dosyalık **SesTesti** sayfasını tarayıcıda aç. ZIP kullandıysan tamamını ayıkla ve [web/voice.html](web/voice.html) dosyasını aç. Tarayıcın konuşmanı tanıma hizmetine gönderebilir. Yalnızca aşağıdaki üç örnek cümleyi kullan. Dosyadan izin alamazsan aynı testi yerel panelde aç. Ses seviyesini ölçmek için ayrı **Mikrofon** sayfasını kullan.

**Sonuç raporunu incele** ilk denemeden sonra veya ses tanıma desteklenmiyorsa görünür. Test sürerken rapor gizlenir. İndirmeden önce metni incele. Rapor, sürüm ve dilin yanında her adımın durumunu, deneme sayısını ve son hata kodunu içerir. Görevler, ses, söylenenler, hesap ve cihaz kimliği eklenmez. İndirmek paylaşım yapmaz.

Örneğin `2 list | passed | attempts=2 | last_error=network` satırı, ikinci komutun iki denemede geçtiğini ve son başarısız girişimde bağlantı sorunu yaşandığını gösterir. `pending` henüz denenmemiş adımı, `retry` yeniden denenecek adımı gösterir. Testi sıfırlamak, bağımsız sayfada dil değiştirmek, sayfayı yenilemek veya paneldeki test penceresini kapatmak özeti temizler.

### Ardından komutları kontrol et

1. Önceki Community sürümü açıksa yalnızca onun terminalinde **Ctrl+C** ile durdur. Yeni paketi ayrı bir klasöre ayıkla. **BASLAT.cmd** dosyasını aç ve terminali açık tut. Node.js 20 veya üstüyle [yerel panel](http://127.0.0.1:48321/) açılır. Sağ altta **v0.57.0-rc.63** yazdığını kontrol et.
2. **TR** seç. Onay bekleyen bir değişiklik varsa önce sonuçlandır. Komut kutusunun üstündeki **Mikrofon testi** düğmesine bas. Sadece bu pencereyi açmak mikrofonu çalıştırmaz.
3. Tarayıcın sesi bir tanıma hizmetine gönderebilir. Özel bilgi söyleme. Bunu kabul ediyorsan **Mikrofonu başlat** düğmesine bas ve istenirse izin ver. Test için API anahtarı gerekmez.
4. **Şimdi konuşabilirsin** yazısını bekle ve vurgulanan komutu söyle. Her yeni adımda düğmeye tekrar bas. Arada F5 yapma.

| Adım | Komut | Testte beklenen |
| --- | --- | --- |
| 1 | Saat kaç? | 1/3 |
| 2 | Görevlerimi göster | 2/3 |
| 3 | Kaç görevim kaldı? | 3/3 |

**3/3**, üç komutun da tanındığını gösterir. Test görev listesini açmaz, komutları çalıştırmaz ve sonuçları yalnızca test süresince bellekte tutar. İndirdiğin rapor cihazında kalır. Ses çıkışını da denemek için pencereyi kapat. Ana panelde hoparlörü açıp ortadaki mikrofonla “Saat kaç?” de. Bu işlem ayrı bir mikrofon onayı isteyebilir. Cihazda uygun yerel ses yoksa yazılı yanıt devam eder.

### İkinci yanıtta yerel okuma kesilirse

[Mikrofonsuz örnekte](PILOT.md) ilk iki yazılı yanıt korunur. Birinci okuma tamamlanmış, ikincisi kesilmiş kabul edilir. Rapor isteğe bağlıdır. `phase=speaking`, `result=playback` ve `retained_text=2/3` yanında `completed=1/3` görmek bu yüzden beklenir. `mode=simulation` ve `readout=off` gerçek ses çıkışı olmadığını gösterir. Devam bölümünü raporlamak için kutuyu yeniden işaretle. Yazılı devamda `completed_before` önceki kabul edilen metinleri de içerir.

Yerel ses gerçekten kesilirse veya uygun ses bulunamazsa, ilk denemede metni gösterilen birinci veya ikinci yanıttan sonra bir kez yazıyla devam edebilirsin. Üçüncü yanıtın ardından yeni tur açılmaz. Sesi tekrar açman gerekmez. Yeni sesli deneme istersen ve tarayıcının ses işleme koşullarını kabul ediyorsan boş yazı kutusunda **Mikrofonla sürdür** seç. İzin doğrulanırsa **Onayla ve sürdür** gerekir. Okuma yeniden işaretlenmedikçe kapalı kalır.

Durdur, Esc, sekmeyi gizleme, süre sonu veya başka bir devam denemesindeki hata yeni bir hak vermez. Ses hatasını denemek için cihaz sürücüsünü kapatma. Gerçek cihazda kendiliğinden sorun oluşmazsa o satırı “denenmedi” bırak.

### Windows’ta üç turlu prova

1. [Yerel sesli sohbet](http://127.0.0.1:48321/talk.html) açıldığında **Tek komut** seçili ve mikrofon kapalı olmalı. Örnek bir taslak yaz. **3 turlu prova → Mikrofonsuz dene** seç. Üç yerel yanıt, sıfır mikrofon istemi ve sessizlik beklenir. Tek komuta dönünce taslak korunmalı.
2. Provaya dön. **Mikrofonla dene → Vazgeç** seç. Ses başlamamalı. Tarayıcının tanıma hizmeti sesini işleyebilir. Yalnızca örnek ifadeleri kullan.
3. İzin vermeyi seçersen **Mikrofonla dene → Onayla ve başlat** seç. İlk denemede okumayı kapalı tut. Her **Dinliyorum** işaretinde bir ifade söyle. “Güneş enerjisi” → “Örnek ver” → “Özetle”. Yeni düğmeye basmadan en çok üç tur beklenir. Sonrasında yeni dinleme başlamamalı. Tarayıcının mikrofon göstergesini de kontrol et.
4. Yerel okumayı açıp kulaklıkla ve hoparlörle ayrı dene. Okuma sırasında **Durdur** veya Esc kullan. Yeni tur başlamamalı. Başka bir denemede sekmeyi gizle ve geri gel. Tekrar izin vermeden uygulama dinlememeli.
5. İstersen yalnızca deneme sitesinin mikrofon iznini reddet. Oturum durmalı. İzin geri gelince otomatik açılmamalı. Tarayıcı izin penceresi bekliyorsa elle kapat. Yeniden başlatmayı engelleyen tarayıcılarda tek komut moduna dön.
6. EN ile “Solar energy” → “Give an example” → “Summarize” dene. Sonuçları Windows sürümü, tarayıcı sürümü, dil, tamamlanan tur, çıkış aygıtı ve durma nedeni ile kaydet. Ses dosyası veya kişisel veri gönderme.

### İkinci turda yazıya geçiş

1. **3 turlu prova → 2. turda izin kaybını dene · Mikrofonsuz** seç. Yaklaşık beş saniye sonra bir yanıt ve örnek izin kaybı görünmeli. İzin sorulmamalı. Bu yolda mikrofona dönüş yoktur.
2. **Bu prova için süreleri göster → Yazıyla devam et** seç. Önce “Özetle” yazıp Enter’a bas. Yanıt sayısı birde kalmalı. “Örnek ver” ile değiştir, Enter’a bas. Ardından “Özetle” yazıp **Yanıtı göster** seç. Üç ayrı yanıt olmalı. Raporda `mode=keyboard`, `completed=3/3`, `retry_from=2` beklenir. `typing` giriş bekleme, `written` ise yerel yanıtın eklenmesidir. Yazdığın metin rapora girmez.
3. Başka bir denemede yazarken Esc kullan. Metin ve devam seçeneği kaybolmalı. Durdur, gizlenme, dil değişimi, F5 veya ilk 60 saniyenin dolması sonrası eski oturum açılamaz.
4. Gerçek ses testini ayrı yap. Tarayıcının sesi işlemesini kabul ediyorsan **Mikrofonla dene → Onayla ve başlat** seç. İlk dinlemede “Güneş enerjisi” de. İkinci dinlemede “Merhaba” de. **Yazıyla devam et** seçip “Örnek ver” yaz, Enter’a bas. Üçüncü girişte boş kutuyla **Mikrofonla sürdür** seç. İzin doğrulanırsa önce **Vazgeç** odakta olmalı. **Onayla ve sürdür** seçmeden dinleme başlamamalı. Onay verirsen yalnızca “Özetle” de. İlk iki yanıt tekrarlanmamalı.
5. İstersen farklı bir denemede ikinci dinleme sırasında bu test sitesinin mikrofon iznini geri çek. Mikrofon kapanmalı. Tanıma veya izin değişikliği bildirildiğinde yazılı devamı kontrol et. İzni geri vermek otomatik dinleme başlatmamalı. Tarayıcı izin değişikliği için sayfayı yeniler veya gizlerse deneme kapanır. Bu sonucu ayrı kaydet. Kullanıcı onayıyla başlatılan bir sesli devam tekrar kesilirse yeni bir prova gerekir.

### Kesintiden sonra devam

1. **3 turlu prova → Bu prova için süreleri göster → 3. turda kesintiyi dene · Mikrofonsuz** seç. Yaklaşık 10 saniye sonra iki yanıt, 2/3 ve `result=no-speech` beklenir. Bu kasıtlı bir duraklamadır. Mikrofon göstergesi açılmamalı.
2. İlk raporu saklamak istersen şimdi indir. Süreleri tekrar seç ve **Simülasyonu 3. turdan sürdür** düğmesine bas. Yaklaşık dört saniye sonra önceki yanıtlar ve tek bir üçüncü yanıt görünür. `completed=3/3` tüm provayı, `retry_from=3` devam edilen turu, `completed_before=2` önceki ilerlemeyi gösterir. `timing=segment` olduğunda zamanlar yalnızca devam bölümünü kapsar.
3. Ayrı bir mikrofon denemesinde izin veriyorsan “Güneş enerjisi” de. İkinci turda “Merhaba” de. **2. turu yeniden dene** seç. Mikrofon kendiliğinden açılmamalı. Önce **Vazgeç** ile çık. İkinci denemede aynı adımları izleyip **Onayla ve sürdür** seç. Dinleme başlayınca “Örnek ver”, ardından “Özetle” de. Aynı provada bir daha kesilirse yeniden deneme sunulmamalı.
4. Ayrı ayrı Esc, sekmeyi gizleme, izin iptali ve ilk başlatmadan itibaren 60 saniye beklemeyi dene. Devam seçeneği kapanmalı. Başlatılmış yeni bir prova ilk turdan başlar. Eski tanımanın geç kapanışı yanıt üretmemeli. İzin veya ağ hatası doğrudan mikrofon tekrarı sunmaz. İlk giriş tamamlandıysa yazı seçeneğini kontrol et. Mikrofonsuz örnek çevrimdışı çalışabilir.

### Prova raporunu okuma

**3 turlu prova → Bu prova için süreleri göster → Mikrofonsuz dene** seç. Yaklaşık 12 saniye sonra **Simülasyon · 3/3** beklenir. **Teknik raporu incele** ile `mode=simulation`, `completed=3/3` ve `result=complete` satırlarını kontrol et. Bu süreler cihaz performansı ölçmez. İstersen **Raporu indir (.txt)** seç. **Raporu temizle** yalnız sayfadaki kopyayı kaldırır.

Mikrofon denemesi için süre kutusunu tekrar işaretle. **Mikrofonla dene** ve izin açıklamasını kabul ediyorsan **Onayla ve başlat** seç. İlk turu okumadan, sonraki provayı yerel okumayla dene. Tarayıcı sesi harici bir tanıma hizmetine gönderebilir. Kişisel bilgi söyleme. **Durdur** ve Esc her aşamada kullanılabilir.

| Sonuç veya aşama | Nasıl yorumlanır? |
| --- | --- |
| `mode=microphone` | Mikrofonlu yol seçildi. Fiziksel aygıtın çalıştığını tek başına göstermez. |
| `input-timeout` ve `opening` | Tek giriş sınırı içinde dinleme başladı olayı alınmadı. Site iznini ve giriş seçimini kontrol et. |
| `input-timeout` ve `listening` | Dinleme başladı, kesin sonuç gelmedi. Sessiz ortamda ilk turu dene. |
| `input-timeout` ve `closing` | Tanıma sonucu geldi ancak kapanış bildirilmedi. Bekleyen metin atıldı. Yeni yanıt veya tur başlamaz. |
| `timeout` | Oturum sınırı 60 saniye. Geçersiz saat de oturumu güvenli biçimde durdurur. `speaking` ve `readout=local` görülürse okumayı kapatarak karşılaştır. |
| `permission-lost`, `not-allowed`, `audio-capture` | Sırasıyla izin değişikliği, ret ve giriş cihazı hatası. İzin genişletmeden tek komut modunda yazabilirsin. |
| `offline`, `network`, `hidden`, `stopped` | Tarayıcının bağlantı kaybı bildirimi, tanıma hizmeti hatası, gizli sekme veya durdurma. Otomatik yeniden başlatma yoktur. |

`turn` geçerli tur, `completed` yanıtı biten tur sayısıdır. `ms` başlangıçtan itibaren geçen milisaniyeyi gösterir. Bir aşamanın süresi için sonraki satırın zamanından o aşamanın başlangıcını çıkar. Son aşama `elapsed_ms` ile biter. Süreler 60.000 ms ile sınırlıdır. `speaking` okumayı kapattığında ekranda gösterilen yanıtın bekleme süresidir. `pause` iki tur arasındaki beklemedir. Aşama tek başına arıza nedenini kanıtlamaz.

Önerilen kayıt her deneme için tarayıcı, dil, okumayı açıp açmadığın, çıkış türü ve son aşamadır. Ses, taslak veya özel ekran görüntüsü gerekmez. Yerel rapor kendiliğinden gönderilmez. İndirmeden önce metni incele. Mod veya dil değiştirirsen, yeni deneme başlatırsan ya da sayfayı yenilersen sayfadaki kopya silinir.

### Sesli sohbeti cihazda kontrol et

[Sesli sohbet denemesini](web/talk.html) aç. Metin denemesi [ayrı bir sayfada](web/chat.html) mikrofon kullanmadan çalışır. Sesli denemede tarayıcı sesini tanıma hizmetine gönderebilir. Yalnızca örnek cümle kullan.

| Deneme | Beklenen davranış |
| --- | --- |
| Konuş → Vazgeç | Dinleme başlamaz. |
| Konuş → Dinlemeyi başlat → “Güneş enerjisi” | Metin kutuya gelir. Planı oluştur seçilene kadar yanıt oluşmaz. |
| Planı oluştur → Konuş → “Örnek ver” → Bölümü göster | Yanıtta güneşli ve gölgeli çatılar karşılaştırılır. |
| Konuş → “Özetle” → Bölümü göster → Yanıtı dinle | Üçüncü konuşmada da konu korunur. Yerel ses varsa yanıt okunur. |
| Okuma sırasında Konuş veya dinleme sırasında yazma | Önceki ses işlemi durur. Yazdığın metin korunur. |
| Dili değiştir veya F5 kullan | Önceki konuşma temizlenir. Mikrofon kendiliğinden açılmaz. |

İzin verilmezse yazı yazarak aynı adımları dene. Sorun bildirirken yalnızca tarayıcı sürümü, dil, adım ve beklenen davranışı belirt. Kayıt, anahtar veya kişisel konuşma paylaşma.

### Hata olursa

| Kod | Yapılacak işlem |
| --- | --- |
| unsupported, service-not-allowed | Yazılı komutları kullan veya ses tanımayı destekleyen başka bir tarayıcı dene. |
| not-allowed | Site izinlerini ve Windows mikrofon erişimini kontrol et. |
| audio-capture | Ses girişi olarak seçilen mikrofonu kontrol et. |
| network | Bağlantıyı kontrol et ve aynı adımı tekrarla. |
| no-speech, mismatch | Dinleme başlayınca tek cümle söyle. Panel dilini kontrol et. |
| ambiguous | Olası metinler uyuşmadı veya birden fazla komut parçası geldi. Tek komutla tekrar dene. Ana panelde varsa taslak korunur. |
| timeout, stopped | Düğmeye basıp aynı adımdan devam et. |
| language-not-supported | Desteklenen dili veya başka bir tarayıcıyı dene. |

Örneğin **tr-TR · 1/3 · network**, ilk komutun geçtiğini ve ikincisinde bağlantının kesildiğini gösterir. Sorun bildirirken ilgili sonuç satırını, sürümü ve tarayıcını paylaşabilirsin. Ses kaydı, gerçek görev, ekran görüntüsü veya anahtar gerekmez.

### Yanlış onayı önleme

Panel yalnızca tarayıcının sunduğu yorumları karşılaştırabilir. Bazı tarayıcılar tek yorum döndürür. Görev numarasını ve adı kontrol et. Komut kutusuna yazmaya başlamak dinlemeyi durdurur. Örneğin, yeni bir görev taslağı açıkken mikrofona basıp yazılı olarak **İptal et** girebilirsin. Liste aynı kalmalı. Gerçek görevleri silerek test yapma.

## English

### Check local input first

Open the standalone microphone page or choose **Microphone test → Check input level locally** in the main panel. Start the five-second check, allow access if you wish and count from one to five. No audio is stored or transmitted by the level page. Stop, Escape or switching tabs ends the check. Close any outstanding permission prompt. The browser may remember your permission.

**signal** means input was detected, including possible background sound. For **quiet**, check input volume and mute. For **denied**, check browser and Windows permissions. For **missing**, **busy** or **disconnected**, check your device or other programs. For **unsupported** or **unavailable**, try the local panel via **BASLAT.cmd** in an up-to-date browser. After a timeout or stop, dismiss any old prompt and retry.

### Check voice commands without starting the panel

Open the standalone **SesTesti** HTML or extract the full ZIP and open [web/voice.html](web/voice.html). Choose **EN**. Use only the sample phrases below. Your browser may send audio to its provider. Try the local panel if the browser restricts recognition from a file. The separate **Mikrofon** page measures the input level locally.

**Review results** opens a summary after an attempt or if recognition is unsupported. A successful retry keeps the last error code. For example, `2 list | passed | attempts=2 | last_error=network` means the second phrase passed on a retry after a network error. Pending steps have zero attempts. Only version, language, progress, step counts and fixed codes are included. Downloading saves a local text file. No report is sent automatically. Resetting, reloading, changing languages on the standalone page or closing the test dialog discards the in-memory results.

### Check voice chat on a device

**Switch to typing.** Choose **Simulate lost permission on turn 2 · No mic**. After one reply, enable timings and choose **Continue by typing**. Try “Summarize” first. No reply should be added. Enter “Give an example”, then “Summarize”. Expect three replies and `mode=keyboard`. Check that Esc discards typed input. The simulation never offers a microphone.

For a separate mic test, say “Solar energy”, then “Hello”. Type “Give an example” on turn two. On turn three, choose **Resume with mic** with an empty field. Only a confirmed permission plus **Agree and resume** should allow a new input. Test permission loss separately. A site reload or hidden tab cancels the attempt. Never send private data.

**Interrupted practice.** Choose **3-turn practice → Show timings for this run → Simulate a turn 3 interruption · No mic**. Check for two replies and `no-speech`. Opt in to timings again and **Resume simulation at turn 3**. Expect three replies and `retry_from=3`. Durations with `timing=segment` cover only the retry. With mic consent, try “Solar energy” and then “Hello”. **Retry turn 2** must wait for **Agree and resume**. Try **Cancel** first. On a fresh run, resume and say “Give an example” then “Summarize”. Test expiry while waiting for consent. Never send a recording or private text.

**Timing report.** Select **3-turn practice → Show timings for this run → Simulate without mic**. Expect three completed turns and `mode=simulation`. Inspect or manually download the plain-text report. Clear it and opt in again for a mic run. A mic run is a choice of input path, not proof of a working device. Recognition may use an external service. Report data stays on the page until cleared, a new attempt, a mode or language switch or reload. Downloaded copies remain on disk.

- `completed` counts finished replies and `turn` is the last active turn. Each `ms` is relative to the start, capped at 60,000. Subtract consecutive offsets for stage durations. The last stage ends at `elapsed_ms`.
- `input-timeout` covers a single 18-second attempt. The last phase separates missing start (`opening`), missing final result (`listening`) and missing disconnect (`closing`). No pending text is processed after failure.
- `timeout` covers the 60-second session limit or an invalid clock. `speaking` covers local readout or the on-screen reply delay. Compare with readout off. `pause` is the gap between turns.
- Permission changes, denial, failed capture, tab hiding, offline events and recognition network failures are distinct outcomes. A report records observable events. Test actual playback and capture on Windows separately.

**Interrupted readout.** In the [no-mic example](PILOT.md), the optional report records one finished turn and two visible replies. `retained_text=2/3` describes the number of replies kept, never their contents. `completed_before` on continuation includes accepted written replies. The third turn is the last. Do not disable audio drivers to provoke a failure. Record simulated and physical results separately.

**Optional guided session.** Choose **3-turn practice → Simulate without mic** first. Verify three replies, no permission request and no audio. Then try **Try with mic → Cancel**. If you agree to browser recognition, start again and choose **Agree and start**. Speak only when prompted. Use “Solar energy”, “Give an example”, then “Summarize”. Check the browser microphone indicator after stop, Esc, tab changes, permission loss and the final turn. Try local playback separately with headphones and speakers. Log browser, language and completed turns without audio or personal data.

Open [the voice chat exercise](web/talk.html) and switch to **EN**. Your browser may send audio to its speech service. Decline the first prompt and check that nothing starts. Then choose **Speak → Start listening**, say “Solar energy” and verify that the draft is editable before you select **Create outline**. Dictate “Give an example” and “Summarize” in separate turns. Review and choose **Show section** each time. Check that the example compares two rooftops and the last answer keeps the topic. Try **Play reply** with a local voice. Starting the microphone stops readout. Typing stops capture. Switching language or reloading clears the exercise. If permission is denied you can still type.

### Check speech recognition separately

Extract to a new folder and stop any older Community server on the same port. Run **BASLAT.cmd** with Node 20+, keep the terminal open and check **v0.57.0-rc.63** at [the local panel](http://127.0.0.1:48321/). Choose **EN** and finish any pending edit. Select **Microphone test** above the command box.

Your browser may send audio to its speech provider. Avoid sensitive details. To opt in, choose **Start microphone**. Wait for **Speak now.** and say the highlighted phrase. Press the button for each step without refreshing.

1. What time is it?
2. List my tasks
3. How many tasks are left?

**3/3** means all three intents were recognized. The test does not run commands or read your tasks. It does not check speaker output. For a separate speaker check, close the test, enable the speaker and ask for the time using the main microphone. It may ask for consent again.

Follow the prompt on errors. Retry the same step without refreshing. If reporting a problem, give only the result line, version and browser. Never include private tasks, credentials or recordings.

An **ambiguous** result means the recognizer returned conflicting interpretations or multiple command fragments. Retry with one phrase. The panel retains a pending draft. Some browsers return only one result. Always review IDs and titles before confirming. Typing into the command box stops recognition. Test cancellation with a sample draft.
