# Jarvis Community · v0.57.0-rc.63 · 26 Aralık 2026

## İlk turda mikrofonsuz izin reddi simülasyonu

[main · 0d4958d](https://github.com/sbbilgili/jarvis-community/commit/0d4958d18a78cd7f81e94c73820bc34489e70da5) ve rc.62 tesliminin 235 dosya özeti doğrulandı. web/talk.html ve web/chat.css içinde ayrı düğme eklendi. web/practice.js bir saniye sonra yapay not-allowed olayı üretir. Mevcut ilk tur seçim ve süre mantığı kullanılır. Gerçek izin istenmediği açıklanır.

Linux Node 24.24.0. node --test tests/practice.test.cjs tests/voice-session.test.cjs başlangıç 177/177. Altı yeni test eski kodda BAŞARISIZ. Düzeltmeden sonra 183/183 GEÇTİ. Ses ve sohbet alt kümesi 220/220 GEÇTİ. node --test toplam 1.176 geçti, hata ve atlama yok. İlk 10 saniye sonra 50 saniye kaldı. 999 ve 1.000 ms anlarında iptal, seçim ve yazım sırasında süre sonu, üç örnek yanıt ve sıfır izin sorgusu doğrulandı. checks/chat.mjs üzerinden checks/voice-practice.mjs çağrılır.

J02, J10, J12 ve J13 kapsamında izinler, süre ve veri saklama korundu. Dış kod, ücretli hizmet, yeni bağımlılık veya lisans değişikliği yok. Fiziksel Windows W01–W08, gerçek izin penceresi, mikrofon, ekran okuyucu, uyku ve iki sekme BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. [Deneme](PILOT.md).

## Arşiv · rc.62 · 26 Aralık 2026

## İlk turda izin reddi

[main · 9d0ba69](https://github.com/sbbilgili/jarvis-community/commit/9d0ba6921ff6417085d6b32d195b6a7e1cee7562) ve rc.61 tesliminin 228 dosya özeti doğrulandı. web/voice-session.js ilk turda not-allowed veya permission-lost alınca tek kullanımlık yazılı devam hakkı verir. İlk tur numarası artık süreyi yenilemez. web/practice.js seçim yapılana kadar yazmayı başlatmaz. Yalnız yazılı devam ve durdurma sunulur.

Linux Node 24.24.0. node --test tests/practice.test.cjs tests/voice-session.test.cjs başlangıç 170/170. Önceki ilk tur reddi beklentisi yeni hedefe göre değiştirildi. Cihaz, servis ve ağ hataları ayrı tutuldu. Yedi yeni test eski kodda BAŞARISIZ. Düzeltmeden sonra 177/177 GEÇTİ. Ses ve sohbet alt kümesi 214/214 GEÇTİ. node --test toplam 1.170 geçti, hata ve atlama yok. 6. saniyede ret, 10. saniyede yazıya geçiş ile 50 saniye kaldı. İptal, uykudan dönüş ve geç tıklama sınandı. checks/voice-practice.mjs TR ve EN için üç yanıtı, tek ilk sorguyu ve ek dinleme olmadığını denetler.

J02, J10, J12 ve J13 kapsamında izinler, süre ve depolama korundu. Dış kod, ücretli hizmet, yeni bağımlılık veya lisans değişikliği yok. Fiziksel Windows W01–W08, gerçek izin penceresi, mikrofon, ekran okuyucu, uyku ve iki sekme BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. [Deneme](PILOT.md).

## Arşiv · rc.61 · 26 Aralık 2026

## Ses tanıma olmadan yazılı provaya erişim

[main · 53a13b1](https://github.com/sbbilgili/jarvis-community/commit/53a13b17f69010d54bb47ef7b2a1d423a73096df) ve rc.60 tesliminin 221 dosya özeti doğrulandı. Tarayıcı ses tanımayı desteklemese bile konuşma yönergeleri ve simülasyon önerisi görünüyordu. web/chat-demo.js yazılı adımları gösterir. web/practice.js ve web/chat.css klavye düğmesini vurgular. Kullanıcı düğmeyi etkinleştirene kadar süre başlamaz.

Linux Node 24.24.0. node --test tests/practice.test.cjs başlangıç 101/101. Altı yeni testin dördü eski kodda BAŞARISIZ. TR ve EN için destekli tarayıcı kontrolleri her iki sürümde geçti. Düzeltmeyle 107/107 GEÇTİ. Ses ve sohbet alt kümesi 207/207 GEÇTİ. node --test toplam 1.163 geçti, hata ve atlama yok. checks/voice-practice.mjs her iki tanıma API’sini devre dışı bırakarak çevrimdışı üç yanıtı, yeniden başlatmayı ve izin sorgusu sayısını sınar.

J02, J10, J12 ve J13 kapsamında izinler, süre sınırı ve depolama korundu. Dış kod, ücretli hizmet, yeni bağımlılık veya lisans değişikliği yok. Fiziksel Windows W01–W08, mikrofon, ekran okuyucu, uyku ve iki sekme BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. [Deneme](PILOT.md).

## Arşiv · rc.60 · 26 Aralık 2026

## Yazılı provada odak dönüşü

[main · 9c8791d](https://github.com/sbbilgili/jarvis-community/commit/9c8791d27db2f656a5033c84e83c4c35189c36d8) ve rc.59 tesliminin 214 dosya özeti doğrulandı. web/practice.js içinde bitişte genel simülasyon düğmesi seçiliyordu. Artık doğrudan yazıyla başlayan oturum kendi düğmesine döner. Yeniden deneme seçenekleri önceliğini korur. Odak başka yerdeyse veya sekme gizliyse odak taşınmaz.

Linux Node 24.24.0. node --test tests/practice.test.cjs başlangıç 93/93. Eklenen sekiz testten altısı eski kodda BAŞARISIZ. TR ve EN için tamamlama, iptal ve süre sonu düzeltildi. İki koruma testi her iki sürümde de geçti. Düzeltmeyle 101/101 GEÇTİ. Ses ve sohbet alt kümesi 201/201 GEÇTİ. node --test toplam 1.157 geçti. Hata ve atlama yok. checks/voice-practice.mjs Enter ve Tab tuşlarını, süreyi, odağı ve izin sorgularını denetler.

J02, J10, J12 ve J13 kapsamında veri saklama, izinler ve süre sınırı korundu. Dış proje kodu, ücretli hizmet, yeni bağımlılık veya lisans değişikliği yok. Fiziksel Windows W01–W08, mikrofon, ekran okuyucu, uyku ve iki sekme BEKLEMEDE. W03 yalnız önceki bir sürümde KISMEN GEÇTİ. [Deneme](PILOT.md).

## Arşiv · rc.59 · 26 Aralık 2026

## İlk turdan yazıyla giriş

[main · 86a5e1e](https://github.com/sbbilgili/jarvis-community/commit/86a5e1e6bb687675cd249f7470e3ebfab68d7314) ve rc.58 tesliminin 207 dosya özeti doğrulandı. Mikrofonsuz örnek otomatik ilerliyordu. web/talk.html ve web/practice.js artık ayrı bir klavye seçeneği sunuyor. web/voice-session.js aynı oturumun yalnızca yazı yolunu ilk turdan başlatıyor.

Linux Node 24.24.0. node --test tests/practice.test.cjs başlangıç 89/89. Dört yeni test eski kodda BAŞARISIZ. Düzeltmeyle 93/93 GEÇTİ. Ses ve sohbet alt kümesi 193/193 GEÇTİ. node --test toplam 1.149 geçti, hata ve atlama yok. TR ve EN çevrimdışı üç yanıt, sıfır mikrofon izin sorgusu ve sıfır dinleme doğrulandı. Hatalı giriş ve tekrar başlatma süreyi uzatmadı. İlk 60 saniyede süre dolduğunda geç gönderim reddedildi. checks/voice-practice.mjs Enter ile üç yanıtı ve sıfır ses çıkışını da denetler.

J02, J10, J12 ve J13 kapsamında veri saklama, izinler ve ilk süre sınırı korundu. Dış kod, ücretli hizmet, yeni bağımlılık veya lisans değişikliği yok. Fiziksel Windows W01–W08, gerçek mikrofon, ekran okuyucu, uyku ve iki sekme BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. [Deneme](PILOT.md).

## Arşiv · rc.58 · 26 Aralık 2026

## Kesinti sonrası karar süresi

[main · 850f7fc](https://github.com/sbbilgili/jarvis-community/commit/850f7fca600689621196de8b7e2ff5941c233b65) ve rc.57 özel paketinin 200 dosya özeti doğrulandı. Yazarken sayaç vardı ancak yeniden deneme ve yazı arasında seçim yaparken süre görünmüyordu. web/practice.js mevcut seçim süresini okur. web/talk.html ve web/chat.css içinde ayrı bir timer öğesi kullanılır. aria-live off ile saniyelik anonslar önlenmek istenir.

| TR ve EN kontrolü | Önce | Sonra |
|---|---|---|
| Üçüncü tur kesintisi | Gösterge yok | GEÇTİ · 9.600 ms sonra 51 saniye, 10.000 ms sonra 50 saniye. Yazıya geçerken süre korunur |
| Yalnızca yazı, uykudan dönüş | Gösterge yok | GEÇTİ · Son 1 ms içinde 1 saniye görünür, süre dolunca geç tıklama etkisiz kalır |
| Mikrofona dönüş onayında bağlantı kaybı | Gösterge yok | GEÇTİ · 7 saniye sonra 53 saniye kalır. Ek dinleme yok |

Linux Node 24.24.0. node --test tests/practice.test.cjs başlangıç 83/83. Yeni altı test rc.57 üzerinde BAŞARISIZ. Düzeltme sonrası 89/89 GEÇTİ. Ses ve panel testleri 413/413 GEÇTİ. node --test toplam 1.145 geçti. Hata ve atlama yok. Alt kümeler tekrar sayılmadı. checks/browser.mjs üzerinden checks/chat.mjs ve checks/voice-practice.mjs çağrılır.

J10, J12 ve J13 kapsamında mevcut açık onay, ilk süre sınırı ve geç tıklama kontrolleri korundu. Yapay ses ve saat kullanıldı. Lisans, bağımlılıklar ve depolama değişmedi. Gerçek mikrofon ve ücretli hizmet kullanılmadı. Fiziksel W01–W08 BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. Gerçek ekran okuyucu, uyku dönüşü, mikrofon ve iki sekme açık. [Deneme](PILOT.md).

## Arşiv · rc.57 · 26 Aralık 2026

## Üç turlu provada yazarken kalan süre

[main · ea8ef80](https://github.com/sbbilgili/jarvis-community/commit/ea8ef809a7bc13925ecacc566ddec7f95938f125) ve rc.56 tesliminin 193 dosya özeti doğrulandı. Tur aralarında süre görünüyordu. Yazıya geçince sayaç kayboluyor, kullanıcı taslağı göndermek için kalan süreyi göremiyordu. web/practice.js iki görünüm için aynı zaman hesabını kullanır. web/talk.html ve web/chat.css yazı alanına ayrı bir timer ekler. aria-live off ayarı otomatik saniye anonslarını önlemeyi amaçlar.

| TR ve EN kontrolü | Önce | Şimdi |
|---|---|---|
| İkinci turda yazıya geçiş, taslak ve üçüncü tur | Gösterge yok | GEÇTİ · 2.500 ms sonra 58 saniye, 3.000 ms sonra 57 saniye görünür. Odak ve taslak korunur. İlk son tarihte kapanır |
| Tur arası seçimden yazıya geçiş, saatin 15 saniye atlaması | Gösterge yok | GEÇTİ · Dönüşte 42 saniye görünür. Tek güncelleme zamanlayıcısı ve oturum son tarihi korunur |

Linux Node 24.24.0. node --test tests/practice.test.cjs başlangıçta 79/79. Dört yeni test eski kodda BAŞARISIZ. Düzeltme sonrası 83/83 GEÇTİ. İlgili panel ve ses testleri 407/407 GEÇTİ. node --test toplam 1.139 geçti. Hata ve atlama yok. Alt kümeler tekrar sayılmadı. checks/browser.mjs üzerinden checks/chat.mjs ve checks/voice-practice.mjs çağrılır.

J12, J13 ve J16 kapsamında yapay ses, yapay saat ve geçici metin kullanıldı. İzin, depolama biçimi, lisans ve bağımlılıklar değişmedi. Gerçek mikrofon ve ücretli servis kullanılmadı. Fiziksel W01–W08 BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. Gerçek ekran okuyucu, uyku dönüşü, mikrofon ve iki sekme açık. [Deneme](PILOT.md).

## Arşiv · rc.56 · 26 Aralık 2026

## Uykudan dönüşte bekleyen hatırlatıcıyı açık sekmenin göstermesi

[main · d61ba4d](https://github.com/sbbilgili/jarvis-community/commit/d61ba4d4cba06fba53758f672d824764e94586c5) ve rc.55 özel paketinin 185 dosya özeti karşılaştırıldı. Mevcut Chrome denetimi bir sekmeyi gerçekten kapatıyordu. Yeni test, pagehide gelirken document.hidden henüz false olduğunda bekleyen işlemlerin çalışmasını sağlar. Bu sıralamada ayrılan sayfa hatırlatıcıyı seçiyor ve açık sekmede özet görünmüyordu.

web/app.js sayfa ayrılırken bekleyen seçimi geçersiz kılar. Kilit alınmadan ve gösterimden önce geçerlilik denetlenir. Geri yüklemede yeni sayfa kendi seçimini yapar. Önceden gösterilmiş bildirimler tekrar okunmaz. Kayıt yapısı, görev kilitleri ve izinler aynı kaldı.

| Kontrol | İlk bulgu | Düzeltme sonrası |
|---|---|---|
| Kilit sırası ve kilit alınırken çıkış | İki durumda açık panelde özet yok | GEÇTİ · İlk özet ve sonraki hatırlatıcı birer defa |
| Hızlı geri yükleme | Önceki seçim yeni sayfayı etkiledi | GEÇTİ · Yeni seçim bağımsız |
| Dönüşte değişmiş liste | Güncel başlık korundu | GEÇTİ · Ek zamanlayıcı gerekmedi |
| Web Locks olmayan panel | Sayfadan ayrıldıktan sonra uyarı göründü | GEÇTİ · Geri dönüşe kadar bekledi |

Linux Node 24.24.0. tests/ui.test.cjs içinde Wake tabs ve Wake handoff başlangıçta 9/9. Beş ek denemeyle rc.55 üzerinde 10 geçti, 4 BAŞARISIZ. İlk düzeltme 13/14, hızlı geri yükleme sırasında bekleyen ilk kontrol sırayı etkiledi. Kontrolü sayfaya bağlayınca 14/14 GEÇTİ. İlgili panel ve hatırlatıcı testleri 294/294 GEÇTİ. node --test toplam 1.135 geçti, 0 hata ve 0 atlama. Alt kümeler toplamın içinde. checks/browser.mjs, checks/reminder-alerts.mjs üzerinden Türkçe ve İngilizce tarayıcı denetimini çağırır.

J08 profil ayrımı ve J13 yinelenen işlem denetimleri otomatik kapsamda GEÇTİ. J12 ve J16 için yapay ses, yapay zaman ve geçici liste kullanıldı. Gerçek mikrofon veya ücretli servis yok. Özel veri, yeni bağımlılık ve lisans değişikliği yok. Web Locks kullanılamazsa uyarılar panel bazındadır. Fiziksel W01–W08 BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. Gerçek Windows uykusu, mikrofon ve iki sekme [fiziksel denemesi](PILOT.md) açık.

## Arşiv · rc.55 · 26 Aralık 2026

## Mikrofona dönüşte ret ve sorgu hatası

[main · cb40f4f](https://github.com/sbbilgili/jarvis-community/commit/cb40f4fe2e4e0953a8ca8545621f380ec8ab4292) ile aynı rc.54 özel kaynak paketinin önceki 178 özeti doğrulandı. Olumlu izin için süre denetimi vardı. Ret ve sorgu hatası, odak veya zamanlayıcı gelene kadar süresi dolmuş alanı açık bırakıyordu. İstenmeyen mikrofon açılışı gözlenmedi. web/practice.js etkin turu belirledikten sonra önce ilk son tarihi denetler. Yazı değişikliği eski sorguyu geçersiz kılsa da süre kontrolü çalışır.

| TR ve EN · ret ve sorgu hatası | Önce | Sonra |
|---|---|---|
| 59.999 ms | GEÇTİ | Yazı alanı son 1 ms kullanılabilir, ardından kapanır |
| 60.000 ms | BAŞARISIZ | Odaktan önce kapanır |
| 60.001 ms · arada taslak değişti | BAŞARISIZ | Alan kapanır, eski taslak silinir |

Linux Node 24.24.0. node --test tests/practice.test.cjs ilk 67/67. Eklenen 12 vaka ile eski kodda 71 geçti ve 8 başarısız. Düzeltmeyle 79/79 GEÇTİ. Prova, ses oturumu, sohbet sesi ve panel alt kümesi 398/398 GEÇTİ. node --test 1.130 geçti, 0 hata, 0 atlama. Alt kümeler ayrıca toplanmadı. tests/practice.test.cjs yapay saatte 2.500 ms başlangıç süresini düşer. checks/voice-practice.mjs tarayıcıda 61 saniyelik sıçrama uygular.

J10, J12, J13 ve J16 kapsamında yeni onay, dinleme veya ek yanıt yok. Eski taslak, zamanlayıcı ve oturum dinleyicileri temizlendi. Yapay giriş ve izin sağlayıcısı kullanıldı. Lisans, depolama ve bağımlılıklar değişmedi. Ücretli hizmet, canlı mikrofon veya özel işletme verisi kullanılmadı. Fiziksel W01–W08 BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. Gerçek ses, uyku ve iki sekme kabulü açık.

## Arşiv · rc.54 · 26 Aralık 2026

## İkinci turda gecikmiş mikrofon izni

[main · ba6c6d7](https://github.com/sbbilgili/jarvis-community/commit/ba6c6d75dd0be9decda49aaf55f4b5a4fc6eef8c) ve 22 Aralık kaynak paketi rc.54. Önceki testler odak dönüşünü ve eski izin yanıtlarını ayrı ayrı ele alıyordu. İzin yanıtı odaktan önce işlenirse süresi geçmiş onayın açılması ve istenmeyen dinleme riski vardı. web/practice.js izni aldıktan sonra web/voice-session.js içindeki requestVoice, valid ve checkDeadline ilk süreyi denetliyor. Bu akışta hata gözlenmedi. Çalışan kod, depolama, izinler, MIT lisansı ve bağımlılıklar değişmedi.

| TR ve EN kontrolü | Sonuç | Kanıt |
|---|---|---|
| Başlangıçtan 59.999 ms | GEÇTİ. İzin tek başına başlatmadı. Açık onay iki kez çağrıldığında ikinci tur bir kez başladı ve 1 ms sonra kapandı | tests/practice.test.cjs |
| 60.000 ve 60.001 ms, izin önce ve sayfa dönüşü önce | GEÇTİ. Yeni onay, dinleme veya ek yanıt yok. Geciken zamanlayıcılar oturumu başlatmadı. İzin ve ağ dinleyicileri temizlendi | Aynı test, iki dilde sekiz durum |
| Eski izin yeni yazı turundayken ulaştı | GEÇTİ. Yeni taslak ve ilk yanıt korundu. Taslak kendi süresi sonunda temizlendi | Aynı test, iki dil |

Linux, Node 24.24.0. İlk node --test tests/practice.test.cjs koşusu 55/55, eklemelerle 67/67. Yardımcı ilk 2.500 ms süreyi tüketir. jump yalnız duvar saatini ilerletir. İlgili dört dosya 386/386. node --test toplam 1.118 geçti, 0 hata ve 0 atlama. Alt kümeler toplama eklenmedi. checks/browser.mjs üzerinden checkChat, checkVoicePractice çağırır. Chrome için 61 saniyelik saat sıçraması eklendi. Milisaniye sınırlarının kanıtı Node testleridir.

## Kapsam ve açık kontroller

J10, J12, J13 için otomatik senaryolar GEÇTİ. J16 için deneme günlüğünde ek yanıt yok. Sahte sağlayıcı, yapay görev ve geçici oturum kullanıldı. Ücretli servis, gerçek mikrofon ve kalıcı konuşma kaydı yok. Fiziksel W01–W08 BEKLEMEDE. W03 yalnız eski sürümde KISMEN GEÇTİ. Windows uyku dönüşü, gerçek ses ve iki sekmede tek uyarı ayrıca açık. W01 silme denetimi korundu. Yeni dış kaynak kullanılmadı.

## Arşiv · 22 Aralık 2026 · rc.54

## W01 · 18.1 / 21.1 · Görev silme

[rc.53 · 6153e6c](https://github.com/sbbilgili/jarvis-community/commit/6153e6ca481d1ab45d7fae74f6bfa57abac16525) kayıt sırasında eski isteği reddediyordu. İki yeni testte değişiklik bildirimi alındığı halde eski onay etkin kaldı. Gerçek veri kaybı gözlenmedi. web/work.js aynı liste karşılaştırmasını önizleme ve kayıt için sunar. web/work-panel.js değişikliği algıladığında silme ve düzenleme düğmelerini kapatır, iptali erişilebilir tutar. Liste düzeyinde koruma nedeniyle başka bir görev değiştiğinde de yeniden inceleme gerekebilir.

| Durum | Önce | Düzeltme sonrası |
|---|---|---|
| Form açıkken diğer sekme başlığı değiştirdi | Eski silme onayı etkin | Önizlemede uyarı var, silme kapalı |
| Silme önizlemesi açıkken başlık değişti | Onay etkin kaldı | Yenilemede uyarı var, yeni başlık ve geçmiş korundu |
| Geç bildirim ve iptal | Kayıt korundu | Korundu. Yeni geçerli çift onay tek silme ve tek geçmiş kaydı üretti |

Linux Node 24.24.0 üzerinde tests/work-review.test.cjs yapay görevler ve geçici DOM ile 6/6 geçti. İlgili 256 test ve tam koşuda 1103 eski, 3 yeni toplam 1106 test geçti. Hata ve atlama yok. Tekrar için node --test tests/work-review.test.cjs ve node --test çalıştır. checks/work.mjs iki sekme ve iptal kontrolünü TR ve EN yürütür. [Deneme](PILOT.md).

Fiziksel W01–W08 açık, W03 geçmiş sürümde kısmi. Mikrofon, uyku dönüşü ve iki sekmede tek uyarı bekliyor. Zhilly-PC 14618c5, Zhilly 73ab431, halilozat/jarvis 7e189de ve xiaozhi-esp32 caf76ef değişmedi. Önceki karşılaştırma korundu.

## Arşiv · v0.57.0-rc.53

## W01 · 18.1 / 21.1 · Görev düzenleme

[rc.52 · ce213c0](https://github.com/sbbilgili/jarvis-community/commit/ce213c0b8e474fc778627806dd4e531d492ef751) üzerinde üç yeni test başarısız oldu. Mevcut Chrome testi açık önizlemenin diğer sekmeyle çakışmasını kapsıyordu. Yeni testler eski düğme işleyicilerini doğrudan çağırır. Bu deney fiziksel kullanıcı tıklamasının aynı sonucu doğurduğunu göstermez.

| İşlem | Önce | Düzeltme sonrası |
|---|---|---|
| Diğer sekmenin kaydından sonra eski kartı çağır | Eski görev açıldı | Kart yok sayıldı. Yeni kart güncel başlığı gösterdi |
| İptal edilmiş onayı yeni pencere açıkken çağır | İptal edilen başlık yazıldı | Sıfır yazma. Güncel onay iki kez çağrıldığında bir yazma |
| Aynı penceredeki ilk önizlemeyi değiştir | Eski iptal yeni incelemeyi kapattı | Eski iptal ve onay etkisiz. Yeni başlık bir kez yazıldı |

web/work-panel.js görev nesnesini güncel listeyle, düğmeyi açık pencereyle eşleştirir. Kayıt anında sürüm ve yetki kontrolleri korunur. tests/work-review.test.cjs gerçek panel ve görev koduyla geçici DOM kullanır. Linux Node 24.24.0 üzerinde 242 odak testi ve 1103 tam test geçti. 1100 önceki, 3 yeni, hata ve atlama yok. Tekrar için node --test tests/work-review.test.cjs ve node --test çalıştır. checks/work.mjs iki sekmeli TR ve EN senaryosunu içerir. [Deneme](PILOT.md).

Fiziksel W01–W08 açık, W03 geçmiş sürümde kısmi. Mikrofon, uyku dönüşü ve iki sekmede tek uyarı ayrıca bekliyor. Zhilly-PC 14618c5, Zhilly 73ab431, halilozat/jarvis 7e189de ve xiaozhi-esp32 caf76ef değişmedi. Önceki karşılaştırma korundu.

## Arşiv · v0.57.0-rc.52

## Kapsam ve kontrol · 18.1 / 21.1

[rc.51 · 72e1961](https://github.com/sbbilgili/jarvis-community/commit/72e196179d16a687e76f0bd0cad975de7909a478) üzerinde son olay diğer uyarıyı siliyordu. web/practice.js her turda düzeltme metnini bağlantıdan ayrı tutar. Zamanlayıcı ve mikrofon yetkileri değişmedi.

| Senaryo | Beklenen ve gözlenen | Kanıt |
|---|---|---|
| TR/EN çevrimdışı yanlış ifade | İki bilgi görünür. Düzenleme yalnızca hatayı kaldırır. Açık gönderim bir yanıt ekler | tests/practice.test.cjs, Node 24 |
| TR/EN yanlış ifadeden sonra kesinti | Uyarılar korunur. Yeniden bağlanınca taslak değişmez, dinleme başlamaz. 60 saniyede kapanır | Aynı test, yapay saat ve izin |
| Tarayıcı denetimi | İki yanıt, giriş alanı, dönüş düğmesi, düzeltme ve Enter kontrolü | checks/voice-practice.mjs, GitHub Actions |

Linux Node 24.24.0 üzerinde önce 51 prova testi geçti ve dört yeni test başarısız oldu. Düzeltme sonrası 55/55 geçti. Tam koşuda 1096 eski ve 4 yeni test geçti, hata ve atlama yok. Tekrar için node --test tests/practice.test.cjs ve node --test çalıştır. Fiziksel W01–W08 açık. W03 geçmiş sürümde kısmi. Gerçek ses, Windows uyku dönüşü ve iki sekmede tek uyarı bekliyor. Zhilly-PC 14618c5, Zhilly 73ab431, halilozat/jarvis 7e189de ve xiaozhi-esp32 caf76ef değişmedi. Önceki karşılaştırma ve lisans sınırları korundu.

## Arşiv · v0.57.0-rc.51

## Kapsam

Taban [rc.50 · 72e95a0](https://github.com/sbbilgili/jarvis-community/commit/72e95a07004927e35eb514af78625eaea184d3ba), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50997077061). rc.50 farklı oturumları sınamıştı. Aynı oturumda eski Enter işleyicisi tuşu tüketiyor, yazı oluşturma bayrağı kapalıyken 229 kodlu Enter gönderim yoluna giriyordu. web/practice.js tuşu işlemeden önce etkin turu ve yazım durumunu denetler. checks/voice-practice.mjs ikinci izin yanıtını üçüncü taslağın açılmasına kadar geciktirir. Gerçek mikrofon, sağlayıcı veya görev kaydı yok.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.50 üzerinde önceki 136 test ve iki yeni izin testi geçti. Her iki dilde eski Enter ve 229 senaryoları başarısız oldu. Düzeltme sonrası 142 odak testi geçti. Tam koşuda **1090 eski, 6 yeni, 1096 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| 18.1 | retired Enter · TR/EN | Node VM | Eski yazı, tuş ve gönderim taslağı korudu. Süre 60 saniyede doldu | Geçti | tests/practice.test.cjs | Uyku dönüşü |
| Yazıyla devam | composing Enter · TR/EN | Node VM | Tekrar ve 229 gönderilmedi. Normal Enter yalnızca bir yanıt ekledi | Geçti | tests/practice.test.cjs | Fiziksel giriş yöntemi |
| İzin | delayed second-turn grant · TR/EN | Sahte mikrofon | Önceki izin yeni onayı açmadı. Yeni sorgu onay bekledi, ek dinleme başlamadı | Geçti | tests/practice.test.cjs | Gerçek sağlayıcı |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sahte ses ve izin olayları kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.50

## Kapsam

Taban [rc.49 · d4eb839](https://github.com/sbbilgili/jarvis-community/commit/d4eb8390c245d2fe61306bc5bfe7da87744f5fa6), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50994980440). Önceki testler bağlantı değişimi ve sekme gizlemeyi ayrı ayrı kapsıyordu. Eski yazı alanı işleyicisi yeni provada izin kontrolü sürerken dönüş düğmesini etkinleştirdi ve çevrimdışı uyarısını değiştirdi. Kendiliğinden mikrofon açıldığı gözlenmedi. web/practice.js yazı olayını işlemeden etkin oturum, tur, görünürlük ve kapanma durumunu denetler. checks/voice-practice.mjs sahte izin yanıtı, eski ses sonucu ve gönderimi yeni oturum açıldıktan sonra tetikler. Gerçek mikrofon ve görev kaydı kullanılmadı.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.49 üzerinde eski 130 test ve iki yeni süre testi geçti. İki dilde ikişer yeni test başarısız oldu. Düzeltme sonrası 136 test geçti. Tam koşuda **1084 eski, 6 yeni, 1090 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| Ses ve izin | retired input · TR/EN | Node VM | Yeni izin sorgusu beklerken eski olay düğmeyi açmadı. Yeni yazı onayı engelledi | Geçti | tests/practice.test.cjs | Sağlayıcı gecikmesi |
| 18.1 | old callbacks · TR/EN | Node VM | Çevrimdışı uyarısı ve taslak korundu. İkinci tur gönderilmedi | Geçti | tests/practice.test.cjs | Gerçek sekme zamanlaması |
| Süre | old microphone events · TR/EN | Sahte saat | İlk 60 saniye dolunca yazı temizlendi. Ek dinleme ve zamanlayıcı kalmadı | Geçti | tests/practice.test.cjs | Gerçek uyku dönüşü |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sahte ses ve izin olayları kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.49

## Kapsam

Taban [rc.48 · 6701345](https://github.com/sbbilgili/jarvis-community/commit/67013459707727c1758a4c15190d3f452c65fdb5), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50993380501). web/local-text.html durum alanını programlı odak için erişilebilir yapar. web/local-text.js okuma sırasında duruma, başarıda aramaya, eklemede listeye, geri almada başlığa geçer. Eski ekleme isteğinde başlığa dönülür. Başka alana taşınmış odak korunur. checks/document.mjs sentetik dosya seçiminden sonra yalnızca klavye ile ilerler. Yerel dosya iletişim kutusu ve fiziksel klavye bu senaryonun dışındadır. Gerçek liste, pano, ağ ve kalıcı kayıt eklenmedi.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.48 üzerinde düğme devre dışı kalınca odağın kaybını modelleyen altı yeni senaryonun dördü başarısız oldu. İlgisiz odağı koruyan ikisi ve eski 65 test geçti. Düzeltmeden sonra 71 odak testi geçti. Tam koşuda **1078 eski, 6 yeni, 1084 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Reading from the keyboard, A slow read | Node VM | Durumdan aramaya geçildi, kullanıcı yön değiştirdiyse odak korundu | Geçti | tests/local-text.test.cjs | Yerel dosya seçici |
| J12–13 | Adding transfers, Undo returns, A stale confirmation | Node VM | Eklemede liste, geri alma ve geçersiz istekte başlık etkin. Eski istek kayıt eklemedi | Geçti | tests/local-text.test.cjs | Gerçek ekran okuyucu |
| 18.1 | Add and undo leave unrelated focus alone | Node VM | Başka denetim etkinse odak değişmedi | Geçti | tests/local-text.test.cjs | Fiziksel cihaz açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.48

## Kapsam

Taban [rc.47 · a3d1955](https://github.com/sbbilgili/jarvis-community/commit/a3d1955b8218d76b0a9907d5ba3711be94527ead), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50991766051). web/local-text.js yalnızca son başarılı eklemenin nesnesini tutar. Güncel düğme, açık taslak ve son öğe doğrulanır. JarvisCommands.preview ve apply geçici listede tek kaldırmayı uygular. Bekleyen ekleme kontrolü geçersiz olur. HTML ve CSS hedef numarasını ve düğme durumunu gösterir. checks/document.mjs klavye, önceki satırlar ve başlık korumasını sınar. Gerçek listeye erişim, pano, ağ ve kalıcı kayıt yok.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.47 üzerinde 60 odak testi geçti. Geri alma olmadığı için beş yeni test başarısız oldu. Düzeltmeden sonra 65 odak testi geçti. Tam koşuda **1073 eski, 5 yeni, 1078 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Only the latest, Undo invalidates | Node VM | Çift istek yalnız son öğeyi kaldırdı, eski ekleme reddedildi. Tekrar kontrolle yeniden eklendi | Geçti | tests/local-text.test.cjs | Tek adım |
| J12–13 | A reset, Reopening | Node VM | Yeniden kullanılan kimlik ve eski düğme yeni listeyi etkilemedi | Geçti | tests/local-text.test.cjs | Tek sayfa |
| 18.1 | Old undo | Node VM | Gizleme, çıkış, temizleme ve belge değişimi eski işlemi engelledi | Geçti | tests/local-text.test.cjs | Fiziksel cihaz açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.47

## Kapsam

Taban [rc.46 · 2215f8b](https://github.com/sbbilgili/jarvis-community/commit/2215f8ba7973b5b9cb0959175f0c4de0cffd78dd), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50990028962). web/local-text.js deneme listesini açık belgenin belleğinde tutar. Kontrol edilen başlık ve liste yeniden karşılaştırılır. Tek kullanımlık onay işlemden önce tüketilir. JarvisCommands.apply yalnızca deneme listesinde sabit add önizlemesinin sürümünü ve geçerliliğini doğrular. HTML ve CSS geçici listeyi gösterir. checks/document.mjs ekleme, yinelenen başlık, düz metin ve sıfırlamayı denetler. Gerçek görevler, pano, ağ ve kalıcı kayıt kullanılmaz.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.46 üzerinde 55 odak testi geçti. Ekleme olmadığı için beş yeni test başarısız oldu. Düzeltmeden sonra 60 odak testi geçti. Tam koşuda **1068 eski, 5 yeni, 1073 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Checking never adds | Node VM | Kontrol eklemedi, çift onay tek öğe ekledi, yeniden kontrol yineleneni reddetti | Geçti | tests/local-text.test.cjs | Gerçek liste kapsam dışı |
| J12–13 | An old click, Reset invalidates | Node VM | Düzenleme, sessiz değişim, yeni kontrol ve sıfırlama eski onayı geçersiz kıldı | Geçti | tests/local-text.test.cjs | Tek sayfa |
| 18.1 | Cancel, Added demo rows | Node VM | İptal ve gezinme bekleyen eklemeyi engelledi. Belge değişimi ve gizleme geçici satırları sildi | Geçti | tests/local-text.test.cjs | Fiziksel cihaz açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.46

## Kapsam

Taban [rc.45 · 40515db](https://github.com/sbbilgili/jarvis-community/commit/40515dbe796abc05f2f355860ed3ab2feff8ca4a), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50988391828). checks/build-pilot.mjs mevcut web/commands.js modülünü yerel okuyucuya dahil eder. web/local-text.js yalnızca initial ve preview kullanır. Her açık istekte görünen tek örnekle yeni bir deneme listesi hazırlanır. Eylem türü sabit add değeridir. Komut ayrıştırma, onay, gerçek liste, ağ, pano ve kalıcı kayıt yok. HTML ve CSS deneme kapsamını görünür kılar. checks/document.mjs üç sonuç, düzenleme, Enter ve iptali sınar.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.45 üzerinde 50 odak testi geçti. Yeni beş test kontrol düğmesi ve sonuç alanı olmadığı için başarısız oldu. Düzeltmeden sonra 55 odak testi geçti. Tam koşuda **1063 eski, 5 yeni, 1068 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Explicit demo validation | Node VM | Tek okuma, sabit ekleme önizlemesi, iki denemede liste değişmedi | Geçti | tests/local-text.test.cjs | Gerçek liste sınanmadı |
| J04 | Demo duplicates | Node VM | Türkçe başlık ve ASCII eşdeğeri yinelenen, boş ve 101 birim geçersiz, 100 geçerli | Geçti | tests/local-text.test.cjs | Örnek liste tek görev |
| J12–13, 18.1 | Editing, Discard demo, Hidden document | Node VM | Düzenleme eski kararı sildi. Gizli belge, iptal, arama ve belge değişiminde sonuç yok | Geçti | tests/local-text.test.cjs | Fiziksel klavye açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.45

## Kapsam

Taban [rc.44 · 3918a07](https://github.com/sbbilgili/jarvis-community/commit/3918a07839d2e8ae11e51b59c373727f72a0f64c), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50986586812). web/commands.js başlık sınırı, web/work.js planlama ve web/work-panel.js düzenleme yetkisi incelendi. Okuyucu bu modülleri yüklemez. web/local-text.js, HTML ve CSS yalnızca geçici başlık alanını yönetir. Satır sonları ve sekmeler boşluğa çevrilir. Başlık için 100 UTF-16 birimi sınırı uygulanarak uyarı gösterilir. Komut ayrıştırma, gerçek liste, ağ, pano ve kalıcı kayıt yok. checks/document.mjs düz metin, Enter, iptal ve odak dönüşünü denetler.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.44 üzerinde 45 odak testi geçti. Taslak olmadığı için beş yeni test başarısız oldu. Düzeltmeden sonra 50 odak testi geçti. Tam koşuda **1058 eski, 5 yeni, 1063 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | A quote needs, Manual excerpts | Node VM | Tek okuma, açık istek ve özgün alıntı korundu. Komut ve etiket düz metin kaldı | Geçti | tests/local-text.test.cjs | Elle düzenleme gerekir |
| J04 | Draft reports | Node VM | Boş başlık ve 102 birim uyarı verdi, 100 kabul edildi. Kırpma yok | Geçti | tests/local-text.test.cjs | Yinelenen başlık denetlenmez |
| J12–13, 18.1 | Draft cancel, Draft cannot survive | Node VM | Esc, iptal, arama, sonuç, gizleme, alıntı ve belge değişimi temizledi | Geçti | tests/local-text.test.cjs | Fiziksel klavye açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.44

## Kapsam

Taban [rc.43 · d891222](https://github.com/sbbilgili/jarvis-community/commit/d89122240db036f32efb9392d5ea4b84c3d45d1a), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50985077026). web/text-search.js mevcut satır dizininden özgün satırı çıkarır. web/local-text.js, HTML ve CSS etkin satırı istek üzerine gösterir. Elle seçimde 30 saniye sınırı korunur. Satır önizlemesi güncel sonucu kullanır. Ek okuma, izin, ağ, pano veya kalıcı kayıt yok. checks/document.mjs kısayol, odak, düz metin ve uzun satır kontrolleri içerir.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.43 üzerinde 40 odak testi geçti. Yeni 5 test satır önizlemesi olmadığı için başarısız oldu. Düzeltmeden sonra 45 odak testi geçti. Tam koşuda **1053 eski, 5 yeni, 1058 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Extract only the original hit row | Node | CRLF, LF, CR ve özgün Unicode ile doğru tek satır | Geçti | tests/text-search.test.cjs | Görsel kayma ayrı satır sayılmaz |
| J04–05 | Ctrl Enter, Line preview | Node VM | Esc aramaya döndü, 500 kabul, 501 ret, tek okuma | Geçti | tests/local-text.test.cjs | Birleşik karakterler |
| J12–13, 18.1 | Line button, Composing | Node VM | Sonuç değişimi temizledi, gizli belge, değişen dosya ve yazım sırasında açılmadı | Geçti | tests/local-text.test.cjs | Fiziksel klavye açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.43

## Kapsam

Taban [rc.42 · ec0d6c8](https://github.com/sbbilgili/jarvis-community/commit/ec0d6c82c2530afd766459b9edd9bc41cd141c50), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50983620139). web/local-text.js, HTML ve CSS alıntıyı yalnızca açık istekte gösterir. Seçimin iki ucu, geçerliliği ve süresi yeniden kontrol edilir. Yerel sınırlar 30 saniye ve 500 Unicode kod noktasıdır. Metin textContent ile gösterilir. Ek okuma, izin, ağ, pano veya kalıcı kayıt yok. checks/document.mjs gerçek DOM seçimi ile etiketin düz metin kaldığını denetler.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.42 üzerinde 35 odak testi geçti. Alıntı özelliği olmadığı için beş yeni test başarısız oldu. Düzeltmeden sonra 40 odak testi geçti. Tam koşuda **1048 eski, 5 yeni, 1053 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J04–05 | Quote requires, Quote limit | Node VM | Açık istek, tek okuma, düz etiket, 500 kabul, 501 ret | Geçti | tests/local-text.test.cjs | Birleşik karakterler |
| J12–13 | Reject blank, Reject an expired selection | Node VM | Belge dışı, değişmiş, boş ve 30000 ms seçim reddedildi, 29999 ms kabul edildi | Geçti | tests/local-text.test.cjs | Dokunmatik seçim |
| 18.1 | Discard quote | Node VM | Arama, dosya değişimi, temizleme, gizleme ve çıkışta alıntı silindi | Geçti | tests/local-text.test.cjs | Fiziksel cihaz açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.42

## Kapsam

Taban [rc.41 · 925c755](https://github.com/sbbilgili/jarvis-community/commit/925c755bd846f42833197a9cad5d3cd5eb49465e), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50982098054). web/text-search.js satır dizinini kullanır ve özgün metindeki sözcükleri açılışta bir kez sayar. web/local-text.js, HTML ve CSS sayıları gösterir ve temizler. Yeni izin, ağ isteği, dosya okuması veya saklama yok. checks/document.mjs dar ekranda belge ve arama değişikliklerini denetler.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. rc.41 üzerinde 30 odak testi geçti. Sayım olmadığı için beş yeni test başarısız oldu. Düzeltmeden sonra 35 odak testi geçti. Tam koşuda **1043 eski, 5 yeni, 1048 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Counts mixed breaks | Node | CRLF, CR, LF, boş ve son satırlar doğru | Geçti | tests/text-search.test.cjs | Görsel satır kayması sayılmaz |
| J05 | Turkish suffixes, Punctuation | Node | Türkçe ek, ayrışık harf, sekme, rakam, emoji ve tire kurala uygun | Geçti | tests/text-search.test.cjs | Dilbilimsel ayrıştırma yok |
| J04 | Counts stay stable | Node | 64 KiB metinde 32768 sözcük, aynı sayaç nesnesi | Geçti | tests/text-search.test.cjs | Cihaz hızı ölçülmedi |
| J12–13, 18.1 | Stats follow the open document | Node VM | Tek okuma, seçim, temizle, gizleme ve çıkışta sayılar silindi | Geçti | tests/local-text.test.cjs | Fiziksel cihaz açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.41

## Kapsam

Taban [rc.40 · 930f762](https://github.com/sbbilgili/jarvis-community/commit/930f762c4da50185b748ca55482c52cb47bfecdb), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50980621465). web/local-text.js etkin satırın ilk işaretini DOM Range ile ölçer. Önceki satır işareti gizlediğinde yalnız kesit panelinin kaydırma konumu ayarlanır. Yeni izin, ağ isteği, dosya okuması veya saklama yok. checks/document.mjs 360 pikselde gezinme, odak ve sayfa konumunu denetler.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. Önceki 27 odak testi ve görünür satır kontrolü geçti. rc.40 tam ve kısmi kırpılmayı gideremedi. Düzeltmeden sonra 30 odak testi geçti. Tam koşuda **1040 eski, 3 yeni, 1043 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Reveal an obscured row | Node VM | Uzun komşudan sonra etkin işaret görünür, dönüşte kaydırma sıfır, tek okuma | Geçti | tests/local-text.test.cjs | Gerçek yazı tipi boyutu |
| J05 | Leave a visible context row | Node VM | Alt sınıra tam oturan satır kaymaz | Geçti | tests/local-text.test.cjs | Tarayıcı ölçeği |
| J12–13, 18.1 | A partially clipped row | Node VM | Bir piksel taşma giderildi, temizle kesiti sıfırladı | Geçti | tests/local-text.test.cjs | Fiziksel cihaz açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.40

## Kapsam

Taban [rc.39 · 1882690](https://github.com/sbbilgili/jarvis-community/commit/18826908546ba697f8b847d45bea39d33721ddeb), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50979134191). web/text-search.js özgün satır dizininden en fazla üç satır alır. web/local-text.html, local-text.css ve local-text.js kesiti düz metin olarak gösterir. Yeni izin, bağımlılık, depolama veya ağ aktarımı yok. checks/document.mjs çevrimdışı Chrome kontrolünü genişletir.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. İlk odak koşusunda önceki 22 test geçti. rc.39 kesit sunmadığı için 5 yeni senaryo başarısız oldu. Düzeltme sonrası 27 odak testi ve tam koşu geçti. **1035 eski, 5 yeni, 1040 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Context clips, Trailing line break | Node | İlk ve son satır, CRLF ve son boş komşu doğru | Geçti | tests/text-search.test.cjs | Uzun satır kaydırması |
| J04–05 | Context preserves, Single line | Node | Özgün Unicode ve boşluk korundu, sınır dışı konum boş | Geçti | tests/text-search.test.cjs | Eski tarayıcılar |
| J12–13, 18.1 | Context follows navigation | Node VM | Tek okuma, doğru gezinme, Esc, seçim değişimi ve sonuçsuz aramada kesit yok | Geçti | tests/local-text.test.cjs | Fiziksel cihaz açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.39

## Kapsam

Taban [rc.38 · fd2a919](https://github.com/sbbilgili/jarvis-community/commit/fd2a919a807ba0cee51de8ed32fd5e92d437b8d7), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50977789416). web/text-search.js özgün metnin satır başlangıçlarını açılışta bir kez çıkarır. Aramada önceki ve sonraki eşleşmelerin kaynak satırı bu listeden ikili aramayla bulunur. web/local-text.html, local-text.css ve local-text.js sonucu gösterir ve temizler. checks/document.mjs, tests/local-text.test.cjs ve tests/text-search.test.cjs kontrol kapsamını genişletir. Belgeler ve sürüm etiketleri güncellendi. Yeni bağımlılık, izin, veri şeması veya sunucu değişikliği yok.

## 8–13 · Kanıtlar

Linux, Node 24.24.0. İlk odak koşusunda önceki 17 test geçti. rc.38 satır konumunu sunmadığı için beş yeni senaryo başarısız oldu. Düzeltme sonrası 22 odak testi ve bunları içeren tam koşu geçti. **1030 eski, 5 yeni, 1035 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Handle LF, CRLF and CR | Node | Tekrarlanan sonuç ve boş satır numaraları 1, 1, 2, 4, 5, 7 | Geçti | tests/text-search.test.cjs | Kapsam LF, CRLF, CR |
| J05 | Unicode folding, Visual wrapping | Node | Ayrışık Türkçe ve uzun satır özgün konumu korudu | Geçti | tests/text-search.test.cjs | Eski tarayıcı uyumluluğu |
| J04 | Source line lookup | Node | 65536 baytlık metnin son karakteri 65536. satırda | Geçti | tests/text-search.test.cjs | Fiziksel cihaz hızı ölçülmedi |
| J12–13, 18.1 | Line follows navigation | Node VM | Sarmalı gezinme, seçim değişimi, Esc ve sonuçsuz arama doğru. Dosya bir kez okundu | Geçti | tests/local-text.test.cjs | Gerçek kullanıcı cihazı açık |

Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Deneme ve geri dönüş](PILOT.md). [Platform ve Chrome koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Takip

Fiziksel W01–W08 açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme kontrolleri korunur. Yeni kontroller sentetik belge kullanır. Gerçek sağlayıcı, mikrofon ve ücretli servis yok. Referans revizyonları değişmedi. Zhilly-PC 14618c5 çevrimdışı işlem, halilozat/jarvis 7e189de kurulum ayrımı, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korundu.

## Arşiv · v0.57.0-rc.38

## Kapsam

Taban [rc.37 · a15e1dc](https://github.com/sbbilgili/jarvis-community/commit/a15e1dc4249cd6283ee12873a5dfb64d8d018940), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50975593190). web/text-search.js metin konumlarını bulur. web/local-text.html, local-text.css ve local-text.js aramayı gösterir. checks/build-pilot.mjs, checks/document.mjs, tests/text-search.test.cjs ve tests/local-text.test.cjs paketleme ve testleri içerir. Belgeler ve sürüm etiketleri güncellendi. Dosya okuma sınırları, kullanıcı kayıtları, sunucu ve izinler değişmedi.

## 8–13 · Kontroller

Linux, Node 24.24.0. İlk denemede mevcut sekiz okuyucu testi geçti, arama bulunmadığından sekiz yeni test başarısız oldu. Ek Unicode denemesinde birleşen bir Korece heceden sonra Türkçe sözcüğün vurgusu bir karakter kaydı. Uzunluk değiştiğinde özgün konumlar Intl.Segmenter ile eşlendi. Destek vermeyen eski tarayıcılarda temel Türkçe harf dönüşümü kullanılır. Ayrışık Unicode biçimlerinin eşdeğerliği bu tarayıcılarda sınırlıdır.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05 | Turkish, Combining, Hangul | Node | İ/i ve I/ı ayrıldı, vurguda özgün yazım korundu | Geçti | tests/text-search.test.cjs | Eski tarayıcılar |
| J04 | All hits | Node | 65536 eşleşmenin sonuna erişildi | Geçti | tests/text-search.test.cjs | Fiziksel cihaz performansı ölçülmedi |
| J09, 18.1 | Search cycles, Keyboard | Node VM | Etiketler metin kaldı. Önceki ve sonraki döngüsü doğru. Tek dosya okuması | Geçti | tests/local-text.test.cjs | Gerçek klavye düzeni |
| J12–13 | Changing files | Node VM | Seçim, temizleme ve görünürlük değişiminde sorgu ve metin silindi | Geçti | tests/local-text.test.cjs | Tarayıcı dışı izler ölçülmedi |

1021 önceki ve 9 yeni test. **1030 geçti, 0 hata, 0 atlama**. 17 odak testi bu toplamın içindedir. Tekrar için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Kılavuz ve geri dönüş](PILOT.md). [Chrome ve platform koşuları](https://github.com/sbbilgili/jarvis-community/actions).

## Kabul sınırları

W01–W08 fiziksel kabulü açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve iki sekme testleri korunur. Dosya örnekleri sentetiktir. Gerçek model veya ücretli hizmet kullanılmadı. Referansların son revizyonları değişmedi. Zhilly-PC 14618c5 için yerel kullanım, halilozat/jarvis 7e189de için kurulum ayrımı, Zhilly 73ab431 için cihaz doğrulaması ve xiaozhi-esp32 caf76ef için kaynak sınırları korundu.

## Arşiv · v0.57.0-rc.37

## Kapsam ve değişiklikler

Taban [rc.36 · fa496c9](https://github.com/sbbilgili/jarvis-community/commit/fa496c97d4df8ad243dec31b89a554e3f25a5118), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50974009303). rc.36 yapay örneklerle sınırlıydı. Yeni web/local-text.html, local-text.js ve local-text.css bağımsız denemesi mevcut document-reader.js sınırlarını kullanır. checks/build-pilot.mjs, checks/document.mjs, checks/browser.mjs ve tests/local-text.test.cjs üretimi ve kabulü kapsar. Arayüz sürüm etiketleri ve belgeler güncellendi. Sunucu, kayıt biçimi, mikrofon ve sohbet davranışları aynı kaldı.

## 8–13 · Sonuçlar

Linux, Node 24.24.0. İlk sekiz senaryo rc.36 üzerinde buildLocalText bulunmadığı için başarısız oldu. Uygulama sonrası 1013 önceki ve 8 yeni test geçti. **1021 geçti, 0 hata, 0 atlama**. `node --test tests/local-text.test.cjs` yalnız yeni testleri çalıştırır.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05–06, 18.2.7 | Local text, Reject missing | Node VM | Yalnız seçilen tek nesne okundu. Dizin, yol, yanlış tür ve boyut okunmadı | Geçti | tests/local-text.test.cjs | Gerçek dosya sistemi bağlantısı çözülemez |
| J04, J13 | Timeout, Clear | Yapay FileReader | İptal, süre aşımı ve gizlenme eski okumayı durdurdu | Geçti | tests/local-text.test.cjs | Fiziksel uyku açık |
| J10, 18.1 | Same-name, Recheck | Node VM | Aynı addaki yeni seçim eski sonucu geçersiz kıldı | Geçti | tests/local-text.test.cjs | Tarayıcı dosya nesnesine dayanır |
| J01–03, J09 | Missing MIME, Read failure | Node VM | Bozuk içerik ve ham hata bilgisi gösterilmedi | Geçti | tests/local-text.test.cjs | Ekrandaki metni kullanıcı görebilir |

Tam koşu için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [PILOT](PILOT.md) denemeyi ve geri dönüşü açıklar. Chrome kontrolü sentetik dosyaları bağlantı kapalıyken yükler. Sonuç [Actions](https://github.com/sbbilgili/jarvis-community/actions) üzerinden izlenir.

## Kabul sınırları

Gerçek bilgisayarda kullanıcı seçimi ve fiziksel W01–W08 açık. W03 eski sürümde kısmi. Gerçek üç turlu ses, uyku dönüşü ve iki sekme takibi sürüyor. Vosk yayıncı özeti bekleniyor. Dört referans değişmedi. Zhilly-PC 14618c5 için çevrimdışı başlangıç ve açık işlem korunuyor. halilozat/jarvis 7e189de, Zhilly 73ab431 ve xiaozhi-esp32 caf76ef için önceki kurulum, cihaz ve bellek planları geçerli.

## Arşiv · v0.57.0-rc.36

## Kapsam ve değişiklikler

Taban [rc.35 · de46b39](https://github.com/sbbilgili/jarvis-community/commit/de46b39c9dde07baec5c14331f6641abfc80db34). [Önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50972243562) başarılı. Yeni okuma deneyi bağımsız HTML içinde çalışır. Mevcut yedek ve eklenti içe aktarıcıları değiştirilmedi. Sunucu, sohbet, şema, izinler ve Windows test kimlikleri korunur.

web/document-reader.js okuma sınırlarını, web/document-demo.js yapay seçimleri, document.html ve document.css görünümü içerir. checks/build-pilot.mjs önizlemeyi üretir. checks/document.mjs ve checks/browser.mjs çevrimdışı Chrome denetimini bağlar. tests/document.test.cjs kalıcı regresyon testlerini içerir. Sürüm alanları, README, CHANGELOG, PILOT, ROADMAP, VOICE-CHECK ve bu rapor güncellendi.

## 8–13 · Güvenlik ve sonuçlar

Linux, Node 24.24.0. İlk on test rc.35 içinde okuyucu bulunmadığından geçmedi. Uygulamada varsayılan parametre ve strict yönergesi arasındaki sözdizimi çakışması düzeltildi. İlk tam koşuda 1012 test geçti, bir VM testi başarısız oldu. TextEncoder ve Uint8Array aynı ortamdan sağlanınca yeniden test geçti. Sonuç 1001 eski ve 12 yeni test, **1013 geçti, 0 hata, 0 atlama**.

| Kontrol | Test | Ortam | Beklenen ve gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|
| J05–06, 18.2.7 | Only a single, Reject links | Yapay belge | Türkçe korundu. Bağlantı ve yanlış şema okuma öncesi reddedildi | Geçti | tests/document.test.cjs | Gerçek disk yolu sınanmadı |
| J04–06 | Enforce, Fatal UTF-8 | Node | 65536 bayt kabul, fazlası ve bozuk metin reddedildi | Geçti | tests/document.test.cjs | Tür denetimi düz metinle sınırlı |
| J09, 18.1 | Instruction, Portable document | VM | Metin ve işaretleme eylem oluşturmadı | Geçti | tests/document.test.cjs | Yalnız yapay içerik |
| J12–13 | Cancellation, Timeout, Late delivery, Portable preview | VM ve sanal saat | İptal, seçim değişimi, gizlenme ve süre sonu eski sonucu engelledi | Geçti | tests/document.test.cjs | Askıda kalan olay döngüsü bildirimi geciktirebilir |

Tekrar üretmek için `node --test`, `node examples/demo.cjs --confirm`, `node checks/extension.cjs` ve `node checks/build-pilot.mjs` çalıştır. [Prova ve geri dönüş](PILOT.md). GitHub koşuları için [Actions](https://github.com/sbbilgili/jarvis-community/actions) sayfasını kontrol et.

## Kabul sınırları

Chrome denetimi 360 pikselde çevrimdışı sayfayı, klavyeyi, metin gösterimini, axe taramasını ve iptali sınar. Yerel VM sonucu tarayıcı kabulünden ayrıdır. W01–W08 fiziksel Windows kontrolleri açık. W03 önceki sürümde kısmi. Üç turlu gerçek ses, uyku dönüşü ve çift sekmede tek uyarı bekliyor. Gerçek mikrofon, Vosk, klasör, sağlayıcı ve hesap kullanılmadı.

Referans revizyonları değişmedi. halilozat/jarvis 7e189de kurulum ayrımı, Zhilly-PC 14618c5 beklemede dış çağrı yapmama, Zhilly 73ab431 cihaz kanıtı ve xiaozhi-esp32 caf76ef kaynak sınırları önceki planda korunur.

## Arşiv · v0.57.0-rc.35

## Yerel doğrulama / Local verification

[rc.30](https://github.com/sbbilgili/jarvis-community/commit/35e4bf268a98db99f81485e8c0f12f75b9dbb0c0) üzerine rc.31–35 değişiklikleri. Linux ve Node.js 24.24.0 üzerinde 1001 test geçti. Hata ve atlama yok. [Manuel prova](PILOT.md) ve [model değerlendirmesi](WAKE-EVALUATION.md).

```sh
node --test
node examples/demo.cjs --confirm
node checks/extension.cjs
node checks/build-pilot.mjs
```

| Kapsam | Kontrol ve sonuç |
|---|---|
| rc.31 | model-source.test.cjs iki yayıncı kaydını denetler. İncelenen iki model için SHA-256 kanıtı eksik. Model yüklenmedi. |
| rc.32 | wake-request.test.cjs onay öncesinde sıfır ve çift onayda tek sahte çağrı doğrular. |
| rc.33 | wake-response.test.cjs yanıt süresini, iptali ve geç sonuçları sınar. Prova onayı 30 saniye, yanıt sınırı 3 saniye. |
| rc.34 | consent-demo.test.cjs alıcı değişiminde eski onayın iptalini ve otomatik geçiş olmadığını doğrular. |
| rc.35 | Aynı test dosyası ikinci sağlayıcıya yalnız onaylanan soru ve dilin iletildiğini doğrular. |

Normal akışta rc.34 geçmiş aktarmıyordu. Deneme sırasında altı farklı içerik değişikliği son kontrolden geçebiliyordu. Yeni kontrol fazla alanı veya değiştirilmiş değeri reddeder. Alıcıya ulaşmış istekte sonradan oluşan hata ayrı gösterilir. Bu kontrollerin kapsamı TekOnay provasıdır. Ana sohbet ve sunucu değişmedi.

The isolated demo uses mock recipients and simulated controls. The local Node suite does not establish microphone quality, browser compatibility, real provider behavior or physical Windows acceptance. W01–W08 remain open, with partial historical evidence for W03. See [Actions](https://github.com/sbbilgili/jarvis-community/actions) for hosted runs.

## Arşiv · v0.57.0-rc.30

## 1–7 · Kapsam ve başlangıç

Taban [rc.29 · 6bf4e97](https://github.com/sbbilgili/jarvis-community/commit/6bf4e97b932ff68454240f1d14af05dcb7fdc4a6), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50961563309). Önceki Windows ZIP özeti doğrulandı. rc.29 arşiv karşılaştırma komutunu içermediği için sekiz yeni test başarısız oldu. Testler/before30.log ilk koşuyu gösterir.

[WAKE-EVALUATION.md](WAKE-EVALUATION.md) yerel dosya yönlendirmesini açıklar. Araç Node yerleşik SHA-256 uygulamasını kullanır. Arşiv açılmaz. Referansın kaynağını kullanıcı doğrulamalı. Gerçek Vosk paketi, dili, güvenilirliği veya kurulumu sınanmadı.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 947 eski ve sekiz yeni test. 955 geçti. 212 odak kontrolü alt kümedir. Testler/final30.log ve Testler/focused30.log. Testler/archive30.log ile Testler/archivezip30.log bağımsız Python karşılaştırmalarını içerir.

| Örnek | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| Yapay ZIP ve Python özeti | 175 bayt eşleşti | Geçti |
| Bir bayt değişti veya son bayt eksik | Eşleşmedi | Geçti |
| Referans eksik veya bozuk | Okuma başlamadan ret | Geçti |
| Boş girdi veya son veriden sonra okuma hatası | Başarılı sayılmadı | Geçti |
| İkili veri ve parçalı akış | Baytlar korunarak karşılaştırıldı | Geçti |
| 8.750.000 bayt | Python ile aynı sonuç | Geçti |

## 14–20 · Teslim ve sınırlar

Uygulama, verileri ve izinleri değişmedi. Deneyi kapatıp ayrı klasördeki rc.29 ile devam edilebilir. Gerçek model, mikrofon ve Windows cihaz kabulü açık. W01–W08 bekliyor, eski W03 kısmi.

## Arşiv · v0.57.0-rc.29

## 1–7 · Kapsam ve başlangıç

Taban [rc.28 · 7d4e0ec](https://github.com/sbbilgili/jarvis-community/commit/7d4e0ec9ee0770b552338af4c3664190f7633d74), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50877380522). Önceki teslimin SHA-256 listesi ve Windows paketi doğrulandı. rc.28 içinde ön kontrol komutu olmadığı için sekiz yeni senaryo başarısız oldu. Testler/before29.log ilk koşunun başlangıcını gösterir.

[WAKE-EVALUATION.md](WAKE-EVALUATION.md) desteklenen düzeni açıklar. Yalnız Windows Python sanal ortamı ve iki seçili küçük model adı için dosya yapısına bakılır. Yeniden adlandırılmış veya bozuk dosyalar geçebilir. Sürücü harfiyle eşlenmiş ağ klasörleri ayırt edilemez. Deneyde yalnız geçici yerel klasörler kullanıldı.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 939 eski ve sekiz yeni test. 947 geçti. 204 odak kontrolü alt kümedir. Testler/final29.log ve Testler/focused29.log içinde.

| Yapay senaryo | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| İki model düzeni ve Windows ortamı | Yalnız yapı eşleşmesi | Geçti |
| Dil ve klasör adı uyuşmuyor | Ret | Geçti |
| Eksik grafik ve boş DLL | İki ayrı sorun | Geçti |
| Eksik modern düzen ve program yerine dizin | Ret | Geçti |
| Bağlantılı üst klasör, ortam veya grafik | Ret | Geçti |
| Göreli, eksik, üst dizine çıkan veya UNC yol | Ret | Geçti |
| Sabit adlara bakma | İçerik okuma, yazma ve listeleme yok | Geçti |
| Komut çıktısı | Hata kodu ve özel yol gizliliği korundu | Geçti |

## 14–20 · Teslim ve sınırlar

Uygulama ve izinleri değişmedi. Komut kapatılabilir, ayrı klasördeki rc.28 ile devam edilebilir. Gerçek Vosk, Python çalıştırma, model, ses veya mikrofon kabulü yok. Fiziksel W01–W08 bekliyor, eski W03 kısmi.

## Arşiv · v0.57.0-rc.28

## 1–7 · Kapsam ve başlangıç

Taban [rc.27 · e7f6957](https://github.com/sbbilgili/jarvis-community/commit/e7f6957f542b9b292aec8fcfb445f9b5c1f1c82f), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50874143215). rc.27 süre sınırını ve iptal isteğini uygulamadı. Yedi yeni senaryo başarısız oldu. Testler/before28.log ilk koşuyu gösterir.

[WAKE-EVALUATION.md](WAKE-EVALUATION.md) süre sınırını açıklar. Yapay tanıyıcı başına varsayılan 5000 ms, özel zaman aşımı denemesinde 250 ms seçildi. Gerçek bir motor veya mikrofon çalıştırılmadı. Girdi okuma süresi bu sınırın dışında. Eşzamanlı bloke olan kod zorla sonlandırılamaz. İptal sinyalini yok sayan tanıyıcının kendi kaynaklarını bırakması garanti edilmez.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 932 eski ve yedi yeni test. 939 geçti. 196 odak kontrolü alt kümedir. Testler/final28.log ve Testler/focused28.log. Python wave ile dokuz bağımsız biçim kontrolü Testler/audio28.log içinde. Dört komutun sonuçları Testler/batch28.log içinde.

| Senaryo | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| Ortada zaman aşımı | PCM sıfırlandı, geç başarı yok sayıldı, sonraki koşu bağımsız | Geçti |
| Önceden iptal | Sıfır tanıyıcı çağrısı | Geçti |
| Aynı anda iptal ve yanıt | İptal öncelikli | Geçti |
| Beklerken iptal, geç hata | Eşzamanlı diğer grup tamamlandı | Geçti |
| Başarı sonrası bekleme | Zamanlayıcı ve dinleyici temizlendi | Geçti |
| Geçersiz süre | Çağrı yapılmadan reddedildi | Geçti |
| Yanıtsız son çağrı | Puan yok, hata çıkışı 1 | Geçti |

## 14–20 · Teslim ve sınırlar

Güncel GitHub sonuçları için ilgili PR ve toplu paketteki CI kaydına bak. Uygulama kayıtları ve izinler değişmedi. Deneyi kapatıp ayrı klasördeki rc.27 ile devam edilebilir. W01–W08 fiziksel kabulü bekliyor, önceki W03 kısmi.

## Arşiv · v0.57.0-rc.27

## 1–7 · Kapsam ve başlangıç

Taban [rc.26 · 0df0a76](https://github.com/sbbilgili/jarvis-community/commit/0df0a765d2473d0dd2fe14d6f7e4dfd93db07d99), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50871146301). Önceki sürümde toplu ölçüm komutu bulunmadığı için yedi yeni senaryo başarısız oldu. Testler/before27.log ilk koşuyu gösterir.

[WAKE-EVALUATION.md](WAKE-EVALUATION.md) deneyin sınırlarını açıklar. On iki sentetik örnekte sayısal işaretler ve sessizlik kullanıldı. Gerçek konuşma başarımı ölçülmedi. Mevcut WAV denetimi, tek çağrı aktarımı, son metin doğrulaması ve puanlama kullanıldı.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 925 eski ve yedi yeni test. 932 geçti. 189 odak kontrolü alt kümedir. Testler/final27.log ve Testler/focused27.log. Python wave ile dokuz bağımsız biçim kontrolü Testler/audio27.log içinde. Toplu komutların çıktısı Testler/batch27.log içinde.

| Yapay girdi | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| 12 örnek ters sırada | Her kimlik bir kez, dil başına iki eşleşme ve dört doğru ret | Geçti |
| Bilerek hatalı iki yanıt | Türkçede bir kaçırma ve İngilizcede bir yanlış uyanma | Geçti |
| Eksik, fazla, yinelenen veya bilinmeyen kimlik | Ret | Geçti |
| Son klip bozuk | İlk çağrıdan önce ret | Geçti |
| Son çağrıda hata | Standart çıktı boş ve çıkış kodu 1 | Geçti |
| Altıncı sonuç kısmi | Tekrar yok, yeni koşu bağımsız | Geçti |
| İki PCM örneği yer değiştirdi | İlgili dilde sayaçlar değişti | Geçti |

## 14–20 · Teslim ve sınırlar

Güncel GitHub sonuçları için ilgili PR ve toplu paketteki CI kaydına bak. Uygulama kayıtları ve izinler değişmedi. Deneyi kapatıp ayrı klasördeki rc.26 ile devam edilebilir. Yanıt vermeyen tanıyıcıda süre sınırı açık. W01–W08 fiziksel kabulü bekliyor, önceki W03 kısmi.

## Arşiv · v0.57.0-rc.26

## 1–7 · Kapsam ve başlangıç

Taban [rc.25 · 8ccd8be](https://github.com/sbbilgili/jarvis-community/commit/8ccd8be0fc718726eeec5081320afd38a04957a6), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50866692703). Önceki sürüm aktarım işlevini desteklemediği için yedi yeni senaryonun tamamı başarısız oldu. Testler/before26.log ilk koşuyu gösterir.

[WAKE-EVALUATION.md](WAKE-EVALUATION.md) aktarım sözleşmesini açıklar. Mevcut WAV denetimi ve son metin ayrıştırıcısı kullanıldı. Yalnız güvenilir yapay tanıyıcılarla çalışır. Yanıt vermeyen bir tanıyıcı için zaman aşımı uygulanmadı. Geçici kopya çağrı sonuçlandığında sıfırlanır. Tanıyıcının alabileceği başka kopyalar bu kapsamın dışındadır.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 918 eski ve yedi yeni test. 925 geçti. 182 odak kontrolü alt kümedir. Testler/final26.log ve Testler/focused26.log. Python wave ile üretilen dokuz biçim örneği Testler/audio26.log içinde. Paket açıldıktan sonra sonuçlar Testler/audiozip26.log içinde.

| Yapay girdi | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| 250 ms sıfır örnek | Tek çağrı, 8000 bayt, boş son metin | Geçti |
| Kesik veya fazla uzun WAV | Sıfır çağrı | Geçti |
| İki eşzamanlı örnek | Baytlar karışmadı | Geçti |
| Doğrudan hata veya reddedilen asenkron çağrı | Genel hata, tekrar yok, kopya sıfırlandı | Geçti |
| Kısmi veya geçersiz son metin | Hata, sessizlik sayılmadı | Geçti |

## 14–20 · Teslim ve sınırlar

Güncel GitHub sonuçları için ilgili PR ve toplu paketteki CI kaydına bak. Uygulama kayıtları ve izinler değişmedi. Deneyi kapatıp ayrı klasördeki rc.25 ile devam edilebilir. Mikrofon veya gerçek tanıyıcı kullanılmadı. W01–W08 fiziksel kabulü açık, eski W03 kısmi.

## Arşiv · v0.57.0-rc.25

## 1–7 · Kapsam ve başlangıç

Taban [rc.24 · c8193d7](https://github.com/sbbilgili/jarvis-community/commit/c8193d7cd82f503a757c6f3f5c850e644320e4fd), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50863908986). Önceki sürümde denetim komutu bulunmadığı için yapay sessizlik örneğiyle ilk çağrı başarısız oldu. Testler/before25.log ilk koşuyu gösterir.

[WAKE-EVALUATION.md](WAKE-EVALUATION.md) kabul edilen dar biçimi açıklar. Deney için 10 saniyelik bir sınır ve 44 baytlık standart başlık seçildi. Ek bilgi bölümleri desteklenmiyor. Aynı uzunluktaki bozuk ses içeriğini yalnız başlık bilgisiyle saptamak mümkün değil.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 910 eski ve sekiz yeni test. 918 geçti. 175 odak kontrolü alt kümedir. Testler/final25.log ve Testler/focused25.log. Python wave ile üretilen dokuz ayrı örnek Testler/audio25.log içinde. Paket açıldıktan sonra sonuçlar Testler/audiozip25.log içinde.

| Yapay girdi | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| 250 ms sessizlik | 4000 çerçeve, yalnız teknik bilgiler | Geçti |
| 1 ve 160000 çerçeve | Kabul | Geçti |
| 160001 çerçeve, stereo, 8 bit ve 8 kHz | Ret | Geçti |
| Kesik, fazladan bayt, tutarsız bildirim | Ret | Geçti |
| Başlıkta tek tek değişen 352 bit | Her değişiklik reddedildi | Geçti |
| Parçalı ve yarıda hata veren akış | Tam akış kabul edildi, hata rapor üretmedi | Geçti |

## 14–20 · Teslim ve sınırlar

Güncel GitHub sonuçları için ilgili PR ve toplu paketteki CI kaydına bak. Uygulama kayıtları, veri biçimi ve izinler değişmedi. Denetimi kapatıp ayrı klasördeki rc.24 ile devam edilebilir. Mikrofon veya tanıyıcı çalıştırılmadı. W01–W08 fiziksel kabulü açık, eski W03 kısmi.

## Arşiv · v0.57.0-rc.24

## 1–7 · Kapsam ve başlangıç

Taban [rc.23 · 1780126](https://github.com/sbbilgili/jarvis-community/commit/1780126e16ed782f9eda3f58a3de93268019eeff), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50861334584). rc.23 yeni komut seçeneklerini tanımadığı için yedi yeni senaryo başarısız oldu. Testler/before24.log ilk koşuyu gösterir. Mevcut eşleştirici ve sayaçlar yeniden kullanıldı.

[WAKE-EVALUATION.md](WAKE-EVALUATION.md) girdi biçimini açıklar. Olay etiketi dışarıdan sağlanır. Bu turda sadece yapay, tek bölümlü sonuçlar işlendi. Motor, gerçek ses ve doğruluk ölçümü yok.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 903 eski ve yedi yeni test. 910 geçti. 167 odak kontrolü alt kümedir. Testler/final24.log ve Testler/focused24.log.

| Yapay girdi | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| 12 son metin, ters sıra | Her dilde iki eşleşme ve dört doğru ret | Geçti |
| tr1 boş ve en5 Jarvis | Bir Türkçe kaçırma ve bir İngilizce yanlış uyanma | Geçti |
| Kısmi, eksik, tekrar veya karışık alanlar | Grup reddedildi | Geçti |
| Bozuk JSON ve uzun metin | Sabit hata, metin çıktıya yazılmadı | Geçti |
| Türkçe kaçış dizisi ve alıntı | Doğru eşleşme ve ret | Geçti |

## 14–20 · Teslim ve sınırlar

Güncel GitHub sonuçları için ilgili PR ve toplu paketteki CI kaydına bak. Uygulama veri biçimi, kayıtlar ve izinler değişmedi. Aracı kapatıp ayrı klasördeki rc.23 ile devam edilebilir. W01–W08 fiziksel kabulü açık, eski W03 kısmi.

## Arşiv · v0.57.0-rc.23

## 1–7 · Kapsam ve başlangıç

Taban [rc.22 · 8fe221e](https://github.com/sbbilgili/jarvis-community/commit/8fe221eaf1024467aaf8bcd962ac2c49e3449d9d), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50857961054). Eski sürümde toplu ölçüm aracı yoktu. İlk çağrı MODULE_NOT_FOUND verdi. Testler/before23.log bu eksikliği gösterir. Çalışan metin eşleştiricisi korundu.

[WAKE-EVALUATION.md](WAKE-EVALUATION.md) seçenekleri ve sınırları açıklar. Vosk ilk ölçüm adayı. Model ve ses kurulumu yapılmadı. Donanım hızına veya tanıma doğruluğuna dair sonuç yok.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 896 eski ve yedi yeni test. 903 geçti. 160 odak kontrolü alt kümedir. Testler/final23.log ve Testler/focused23.log.

| Yapay girdi | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| Referans metinleri, ters sıra | Dil başına iki eşleşme ve dört doğru ret | Geçti |
| tr2 boş ve en4 yalnız Jarvis | Bir Türkçe kaçırma ve bir İngilizce yanlış uyanma | Geçti |
| Eksik, fazla, yinelenen veya etiketi değiştirilmiş kayıt | Rapor verilmedi | Geçti |
| Bozuk JSON, UTF-8 veya boyut aşımı | Sabit hata, girdi çıktıya yazılmadı | Geçti |

## 14–20 · Teslim ve sınırlar

Güncel GitHub sonuçları için ilgili PR ve toplu paketteki CI kaydına bak. Veri biçimi ve izinler değişmedi. Aracı kapatıp ayrı klasördeki rc.22 ile devam edilebilir. Yeni kontrol fiziksel ses testi değildir. W01–W08 fiziksel kabulü açık, önceki W03 kısmi.

## Arşiv · v0.57.0-rc.22

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.21 · a9012e8](https://github.com/sbbilgili/jarvis-community/commit/a9012e8d0183163d9f679b939e69beef6930adad), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50854872942). Eski kodda yedi yeni senaryodan altısı başarısızdı. Sayfadan ayrılma temizliği zaten çalışıyordu. Toplu pakette Testler/before22.log kaydına bak.

web/wake-demo.js artık bekleyen yapay sonucu sekme gizlenince bırakır. Görünürlük olayı gecikirse sonuç tesliminde gizlilik durumunu tekrar kontrol eder. Kullanıcının yazısı sekme değişiminde korunur. Bu seçim, ekran geri geldiğinde yazının görüneceği anlamına gelir.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 889 eski ve yedi yeni test. 896 geçti. 153 odak kontrolü alt kümedir. Testler/final22.log ve Testler/focused22.log.

| Deney | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| Beklet ve sekmeyi gizle | Sonuç silindi, yazı kaldı | Geçti |
| Gizliyken sonuç veya yeni giriş | Eşleşme tetiklenmedi | Geçti |
| Sekmeye dön | Otomatik deneme başlamadı, yeni seçim çalıştı | Geçti |
| Sayfadan ayrıl | Taslak da temizlendi | Geçti |

## 14–20 · Teslim ve sınırlar

Güncel GitHub sonuçları için ilgili PR ve toplu paketteki CI kaydına bak. Görünürlük değişimi simüle edildi. Mikrofon, gerçek uyandırma, komut ve sağlayıcı kullanılmadı. Fiziksel W01–W08 açık, eski W03 kısmi. Deneyi kapatmak yeterli. Geri dönüşte ayrı klasördeki rc.21 kullanılabilir. Veri biçimi değişmedi.

## Arşiv · v0.57.0-rc.21

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.20 · 5a74f3a](https://github.com/sbbilgili/jarvis-community/commit/5a74f3a41a0d8092f9fccc8c835c58263ec23237), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50850479628). İlk koşuda sekiz eski metin testi geçti. Sekiz yeni test olay modülü bulunmadığı için kaldı. Testler/before21.log.

web/wake-events.js her deneme için ayrı bir sonuç işlevi üretir. İlk kesin sonuç göstergeye iletilmeden önce deneme kapatılır. Metin geçmişi veya zaman tabanlı tekrar engeli tutulmaz. web/wake-demo.js yalnız simülasyonda eski işlevi elle çağırarak gecikmeyi gösterir. Ana sohbet, gerçek ses oturumu ve görevler değişmedi.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 881 eski ve sekiz yeni test. 889 geçti. 146 odak kontrolü alt kümedir. Testler/final21.log ve Testler/focused21.log.

| Deney | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| Tekrar, çelişen sonuç, gösterim sırasında tekrar | İlk kesin sonuç tek kez işlendi | Geçti |
| Yarım ifade ve dil | Yarım sonuç işlenmedi, olay dili başlangıç seçimini değiştirmedi | Geçti |
| İptal, yeni deneme ve geçersiz dil | Önceki deneme sonucu etkisiz kaldı | Geçti |
| Aynı metinle bağımsız denemeler | Her yeni deneme kabul edildi | Geçti |

## 14–20 · Teslim ve sınırlar

Kimlik aynı denemenin geri çağrısına bağlıdır. Ayrı başlatılan iki deneme bağımsızdır. Sonuç yalnızca görseldir, onay vermez. Gerçek mikrofon, arka plan dinleme ve akustik yanlış tetikleme sınanmadı. Fiziksel W01–W08 açık, eski W03 kısmi. Deneyi kapatmak yeterli. Geri dönüşte ayrı klasördeki rc.20 kullanılabilir. Veri biçimi değişmedi.

## Arşiv · v0.57.0-rc.20

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.19 · ef2da4f](https://github.com/sbbilgili/jarvis-community/commit/ef2da4f9d35f7e4994c51b7c76847f66e1c359a2), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50844030914). Önceki sürümde bağımsız metin eşleştirici ve dağıtılabilir uyandırma sayfası yoktu. İlk sekiz deney bu eksik bileşenler nedeniyle başarısız oldu. Testler/before20.log.

web/wake.js tamamlanmış tek metinden doğru veya yanlış döndürür. web/wake-demo.js bu sonucu gösterir. Ana ses oturumu, görevler ve komut yorumlayıcısı değişmedi. Kişisel içerik girmeden PILOT.md adımlarını uygula.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 873 eski ve sekiz yeni test. 881 geçti. 138 odak kontrolü alt kümedir. Testler/final20.log ve Testler/focused20.log.

| Deney | Beklenen ve gözlenen | Sonuç |
|---|---|---|
| Türkçe ve İngilizce | Ad ve desteklenen selamlamalar eşleşti | Geçti |
| Alıntı, üçüncü şahıs, ek komut | Eşleşme olmadı | Geçti |
| Yarım ifade, biçim hatası, gizli karakter | Geçersiz girdi reddedildi | Geçti |
| Art arda deneme | Önceki sonuç sonraki denemeye taşınmadı | Geçti |
| Taşınabilir sayfa | Üretim tekrarlanabilir, dış bağlantılar kapalı | Geçti |

## 14–20 · Teslim ve sınırlar

Metin, konuşmacı kimliğini veya niyetini kanıtlamaz. Tek başına Jarvis yazılması eşleşir. Deney gerçek ses tanıma, mikrofon, uyku dönüşü veya akustik yanlış tetikleme ölçümü içermez. Hiçbir eşleşme kullanıcı onayı sayılmaz. Fiziksel W01–W08 açık, eski W03 kısmi. Örneği kapatmak yeterli. Geri dönüşte ayrı klasördeki rc.19 korunabilir. Kayıt biçimi değişmedi.

## Arşiv · v0.57.0-rc.19

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.18 · f3f8433](https://github.com/sbbilgili/jarvis-community/commit/f3f843327de831c090a2dfa2c9aa7f6c61b5dda1), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50838511489). Altı yeni deney ilk koşuda başarısız oldu. Beşinde eski onayla önceki kayıt değişti. Altıncıda yeni onayla doğru içerik kaydedildi ancak işlem sırasında seçim kilitlenmedi. Testler/before19.log.

web/memory-panel.js seçim değişince önizlemeyi günceller, önceki onayı kaldırır ve gönderimde seçimle önizlemeyi karşılaştırır. Kayıt sürerken kapsam ve onay değiştirilemez. Parola hatası veya başarısız yazma sonrası yeniden onay gerekir. Şifreli veri biçimi aynı kaldı.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 867 eski ve altı yeni test. 873 geçti. 282 odak kontrolü alt kümedir. Testler/final19.log ve Testler/focused19.log.

| Kontrol | Memory replacement consent | Beklenen ve gözlenen | Sonuç |
|---|---|---|---|
| J08–11 | expand, narrow, round-trip | Eski onay kaldırıldı, önceki kayıt aynı kaldı | Geçti |
| J08–11 | silent, retry | Değişim olayı yokken ve geçersiz parola sonrası eski onay kullanılamadı | Geçti |
| J08–11 | approved | İki çift geri okunarak doğrulandı, yazma sırasında seçim kilitli | Geçti |

İlk [PR koşusunda](https://github.com/sbbilgili/jarvis-community/actions/runs/50840731725) iki sekmeli İngilizce hatırlatıcı deneyi ilk sekmede beklenen özet yerine başlangıç iletisini gördü. İlk sekmede de ikinci sekme gibi beklenen özetin görünmesini sınırlı süre bekliyoruz. Beklenen metin, ses ve bildirim sayıları korunuyor. Hatırlatıcı uygulama kodu değişmedi.

[PR 67](https://github.com/sbbilgili/jarvis-community/pull/67) kontrolleri geçtikten sonra [ana dalda](https://github.com/sbbilgili/jarvis-community/actions/runs/50842462750) aynı özet altı saniye içinde görülmedi. Yalnız sonuç beklemek yeterli olmadı. Test artık sanal saati ilerletmeden önce değişen depolama değerinin ilk sekmede okunabildiğini doğruluyor. Bildirimler hâlâ geciktiriliyor. Bu düzenleme test önkoşulunu sabitler. Önceki koşunun kök nedeni kesin olarak belirlenmedi.

## 14–20 · Teslim ve sınırlar

Deneme kayıtları geçicidir. Onay yerel arayüze aittir. Ücretli işlem yok. Fiziksel W01–W08 açık, eski W03 kısmi. Yeni klasör ve ayrı profil kullan. Geri dönüş için yalnızca bu Community terminalini Ctrl+C ile durdur ve önceki rc.18 klasöründeki BASLAT.cmd dosyasını aç.

## Arşiv · v0.57.0-rc.18

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.17 · b2fed65](https://github.com/sbbilgili/jarvis-community/commit/b2fed65fecb72ec00f3bb40f88e7e369ad4c4ad9), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50834702515). İlk beş deneyden dördü geçti. Profil değişimi, modül kapatma ve okunamayan oturumda yazma zaten reddedildi. Yetkili değişiklik çalıştı. Kapatma önceki kopyayı korudu ancak bekleyen istek kilit bırakılana kadar kuyrukta kaldı. Testler/before18.log.

web/chat-memory.js mevcut panel iptal sinyalini Web Locks isteğine geçirir. Kilit alınırken iptal gelmesi ihtimaline karşı yazma içindeki kontrol korunur. Eski gecikme deneyi, iptal sinyalini dikkate almayan kilit taklidi ile çalışmaya devam eder. Kayıt biçimi ve profil yetkileri değişmedi.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 862 eski ve beş yeni test. 867 geçti. 276 odak kontrolü alt kümedir. Testler/final18.log ve Testler/focused18.log.

| Kontrol | Queued chat memory replacement | Beklenen ve gözlenen | Sonuç |
|---|---|---|---|
| J08–11 | profile, module, unreadable | Önceki kopya aynı, eski panel ikinci yazmayı başlatamadı | Geçti |
| J08–11 | close | Kilit bırakılmadan bekleyen istek kaldırıldı | Geçti |
| J08–11 | allowed | Yeni kopya açıldı ve içeriği doğrulandı | Geçti |

## 14–20 · Teslim ve sınırlar

İptal yalnız bekleyen işlemi etkiler. Tamamlanan yazmayı geri almaz. Web Locks olmayan ortamda mevcut doğrudan kayıt yolu korunur. İki denetim arasında değişip geri gelen izin algılanmayabilir. Ücretli işlem yok. Fiziksel W01–W08 açık, eski W03 kısmi. Yeni klasör ve ayrı profil kullan. Geri dönüş için yalnızca bu Community terminalini Ctrl+C ile durdur ve önceki rc.17 klasöründeki BASLAT.cmd dosyasını aç.

## Arşiv · v0.57.0-rc.17

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.16 · 8dcd9ed](https://github.com/sbbilgili/jarvis-community/commit/8dcd9ed6ef150aa07cffbaca60bb73c5d18c6233), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50831449015). İlk beş deneyden dördü başarısız oldu. Sohbet modülü açma öncesinde veya sırasında kapatılınca kayıtlı iki mesaj göründü. Profil değişiminde ve okunamayan oturumda depolama denetimi içeriği korudu ancak panel açık kaldı. Yetkili geri yükleme geçti. Testler/before17.log.

web/memory-panel.js işlem öncesinde ve hata dönüşünde, web/chat-panel.js hafızadan dönüşte mevcut erişim denetimini çağırır. İzin doğrulanamazsa geçici sohbet, parola alanı ve eski panel temizlenir. Şifreli depolama kodu aynı kalır.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 857 eski ve beş yeni test. 862 geçti. 271 odak kontrolü alt kümedir. Testler/final17.log ve Testler/focused17.log.

| Kontrol | Chat memory restore access | Beklenen ve gözlenen | Sonuç |
|---|---|---|---|
| J08–11 | profile, unreadable | Eski panel devre dışı, kayıt değişmedi | Geçti |
| J08–11 | module, during-open | Mesaj gösterilmedi, ses başlamadı, yeni soru geçmiş olmadan gitti | Geçti |
| J08–11 | allowed | Kayıtlı yanıt açıldı, otomatik paylaşım ve ses yok | Geçti |

HTML örneğindeki yapay ses motorunda stop eksikti. İlk çalışmada on senaryo geçti, biri hata verdi. Örnek düzeltildi ve on bir senaryo geçti. Testler/demoBefore17.log ve Testler/provider17.log.

## 14–20 · Teslim ve sınırlar

Denetim işlem anlarında yapılır. Arada değişip geri gelen izin algılanmayabilir. Sunucu hesabı izolasyonu bu çalışmanın dışında. Ücretli işlem ve veri biçimi değişikliği yok. Fiziksel W01–W08 açık, eski W03 kısmi. Yeni klasör ve ayrı profil kullan. Geri dönüş için yalnızca bu Community terminalini Ctrl+C ile durdur ve önceki rc.16 klasöründeki BASLAT.cmd dosyasını aç.

## Arşiv · v0.57.0-rc.16

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.15 · 0fe782e](https://github.com/sbbilgili/jarvis-community/commit/0fe782ee7393159709f3a5d939e3536a398c398c), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50828710382). Altı yeni deneyin ilk koşusunda beş erişim kontrolü başarısız oldu. Durdurma zaten çalışıyordu. Testler/before16.log.

web/chat-voice.js tekrar oynatmada ve ses seçimi sonrasında her parça için mevcut sohbet erişimini denetler. Biten parçanın bağlantısı temizlenir. Böylece erişim kaybında panel kapanırken tamamlanmış parça için gereksiz iptal çağrısı yapılmaz. Durdurma ve bağımsız alıştırmalar korunur.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 851 eski ve altı yeni test. 857 geçti. 249 odak kontrolü alt kümedir. Testler/final16.log ve Testler/focused16.log.

| Kontrol | Chat readout access | Beklenen ve gözlenen | Sonuç |
|---|---|---|---|
| J08–11 | profile, module, unreadable | Yeni ses yok, geçici sohbet boş, kalıcı kayıtlar aynı | Geçti |
| J08–11 | voice-selection | Ses seçilirken değişen erişim ilk parçayı engelledi | Geçti |
| J08–11 | next-part | Sadece ilk parça başladı, yinelenen bitiş olayı etkisiz | Geçti |
| J08–11 | stop | İzin değişmesine rağmen iptal çağrısı bir kez yapıldı | Geçti |

## 14–20 · Teslim ve sınırlar

Denetim işlem anlarında yapılır. Tarayıcıya iletilmiş parça durdurulana veya bitene kadar duyulabilir. Fiziksel hoparlör sınanmadı. Ücretli işlem ve veri biçimi değişikliği yok. Fiziksel W01–W08 açık, eski W03 kısmi. Yeni klasör ve ayrı profil kullan. Geri dönüş için yalnızca bu Community terminalini Ctrl+C ile durdur ve önceki rc.15 klasöründeki BASLAT.cmd dosyasını aç.

## Arşiv · v0.57.0-rc.15

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.14 · 524bf6e](https://github.com/sbbilgili/jarvis-community/commit/524bf6e7400a736b07d7d0074809c03183a2607a), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50825973852). Altı yeni senaryo önce başarısız oldu. Geç metin taslağa eklenebiliyor, izin kaybından sonra mikrofon başlatılabiliyor veya durdurma çağrısı eksik kalıyordu. Testler/before15.log.

web/chat-panel.js mevcut erişim kontrolünü web/chat-voice.js modülüne iletir. Dikte isteğinde, onayda, odak değişiminden sonra, tanıma başlangıcında ve sonuç veya hata geldiğinde izin denetlenir. Yetki kaybı saptanırsa panel geçici bilgileri siler ve eski ses oturumunu kapatır. Bağımsız alıştırmalar profil gerektirmez.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 845 eski ve altı yeni test. 851 geçti. 243 odak kontrolü alt kümedir. Testler/final15.log ve Testler/focused15.log.

| Kontrol | Chat dictation retires | Beklenen ve gözlenen | Sonuç |
|---|---|---|---|
| J08–11 | profile, module, unreadable | Eski taslak boş, sonuç gönderilmedi, kayıtlar değişmedi | Geçti |
| J08–11 | consent, focus | Erişim kaybında tanıyıcı başlatılmadı | Geçti |
| J08–11 | start | Durdurma çağrıldı, eski panel yeniden dinlemedi | Geçti |

## 14–20 · Teslim ve sınırlar

Kontrol olay anlarındadır. Arada değişip geri gelen izin algılanmayabilir. Tarayıcının daha önce ilettiği ses geri alınamaz. Gerçek aygıtın kapandığı ölçülmedi. Ücretli işlem ve veri biçimi değişikliği yok. Fiziksel W01–W08 açık, eski W03 kısmi. Yeni klasör ve ayrı profil kullan. Geri dönüş için yalnızca bu Community terminalini Ctrl+C ile durdur ve önceki rc.14 klasöründeki BASLAT.cmd dosyasını aç.

## Arşiv · v0.57.0-rc.14

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.13 · a5c6bbe](https://github.com/sbbilgili/jarvis-community/commit/a5c6bbe0170ee884693000eb4d17501604c0600f), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50822421888). Zamanlayıcı çağrısını bekletip saati ilerlettik. İlk koşuda dört geç yanıt kabul edildi, geçerli yanıt doğru işlendi. Testler/before14.log.

web/app.js içindeki askOpenAI, mevcut iptal mekanizmasına ek olarak performance.now() ile geçen süreyi başlıklar geldiğinde ve JSON okunduktan sonra denetler. Sınır dahil 40 saniyeyi dolduran istek iptal edilir.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 840 eski ve beş yeni test. 845 geçti. 237 odak kontrolü alt kümedir. Testler/final14.log ve Testler/focused14.log.

| Kontrol | Delayed chat timer | Beklenen ve gözlenen | Sonuç |
|---|---|---|---|
| J08–11 | headers 40000 ve 41000 ms | Gövde açılmadı, yeni isteğe eski bağlam eklenmedi | Geçti |
| J08–11 | body 40000 ve 40001 ms | Taslak korundu, ses ve mikrofon çağrısı yok | Geçti |
| J08–11 | 39999 ms | Geçerli yanıt bir kez seslendirildi | Geçti |

## 14–20 · Teslim ve sınırlar

Saat, sağlayıcı ve ses yapay. Gerçek sekme askıya alma ve işletim sistemi uykusu sınanmadı. Sayfa duraklatılırsa kutu hemen açılamayabilir. Uzak işlemin durması garanti edilmez. Ücretli işlem ve veri biçimi değişikliği yok. Fiziksel W01–W08 açık, eski W03 kısmi. Yeni klasör ve ayrı profil kullan. Geri dönüş için yalnızca bu Community terminalini Ctrl+C ile durdur ve önceki rc.13 klasöründeki BASLAT.cmd dosyasını aç.

## Arşiv · v0.57.0-rc.13

## 1–7 · Kapsam ve hata geçmişi

Taban [rc.12 · 6a4623f](https://github.com/sbbilgili/jarvis-community/commit/6a4623f6474cbd35959b2d6488f9f01d405e5205), [önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50818610997). Dört yeni Chat deadline deneyi ilk koşuda başarısız oldu. İptal sinyali tek başına beklemeyi sonlandırmıyordu. Testler/before13.log.

web/app.js içindeki askOpenAI, yanıtın tamamını ve iptali Promise.race ile bekler. İptal önce gerçekleşirse gelen başlıkların gövdesi açılmaz. Başlamış JSON okumasının sonradan dönmesi paneli etkilemez. Zamanlayıcı ve dinleyici temizlenir.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 836 eski ve dört yeni test. 840 geçti. 232 odak kontrolü alt kümedir. Testler/final13.log ve Testler/focused13.log.

| Kontrol | Chat deadline senaryosu | Beklenen ve gözlenen | Sonuç |
|---|---|---|---|
| J08–11 | headers | Geç başlıklar için JSON okunmadı | Geçti |
| J08–11 | body | Taslak korundu, ses ve mikrofon çağrısı yok | Geçti |
| J08–11 | stalled body | Yeni istek yalnızca önceki geçerli çifti izinle aldı | Geçti |
| J08–11 | late provider error | Geç hata tekrar isteği oluşturmadı | Geçti |

## 14–20 · Teslim ve sınırlar

Sahte sağlayıcı ve zamanlayıcı kullanıldı. Zamanlayıcının arka planda gecikmesi açık risk. Uzak işlemin durduğu garanti edilmez. Ücretli işlem veya veri biçimi değişikliği yok. Fiziksel W01–W08 bekliyor, eski W03 kısmi. Yeni klasör ve ayrı tarayıcı profili kullan. Geri dönüş için yalnızca bu Community terminalini Ctrl+C ile durdur ve koruduğun rc.12 klasöründeki BASLAT.cmd dosyasını aç.

## Arşiv · v0.57.0-rc.12

## 1–7 · Kapsam ve hata geçmişi

Taban [v0.57.0-rc.11 · 98b905f](https://github.com/sbbilgili/jarvis-community/commit/98b905fbba7d0009a533d1ef938ba15de889272c), kaynak ağacı bc1a06b5da230e3d439a74f8a1c856740409770b. [Önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50815062584) geçti. Dört referansın son revizyonu değişmedi.

Gönderim öncesi denetim çalışıyordu. Yanıt gövdesi bekletildiğinde profil, rol veya sohbet izni değişebiliyordu. İlk beş deney başarısız oldu. Eski panelde içeriğin görünmesi, seslendirme çağrısı veya eski panelin tekrar kullanılabilmesi gözlendi. Testler/before12.log ilk sonuçları içerir.

web/app.js paneli mevcut session.can('chat') kontrolüne bağlar. web/chat-panel.js gönderim, hafıza açılışı, yanıt dönüşü ve seslendirme öncesinde denetim yapar. Doğrulama başarısızsa geçici mesajlar ve taslak temizlenir, ses denetimleri kapatılır ve eski panel devre dışı kalır. Bağımsız yerel örnekler kendi mevcut profil gerektirmeyen akışını korur.

İlk tekrar koşusunda beş yeni ve bir eski testin beşi geçti. İngilizce dil tercihi zaten saklandığı için boş depolama varsayımı hatalıydı. Dil ayarından sonraki tüm kayıtları alıp yanıt sonrasıyla karşılaştırdık. Altı kontrol geçti. Testler/interim12.log ve Testler/focused12.log kayıtlarına bak.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 831 önceki ve 5 yeni test, 836/836 geçti. 249 odak kontrolü alt kümedir. Testler/final12.log tam koşuyu içerir. Sağlayıcı, ses motoru ve mikrofon yapaydır.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| J08–11 | Pending chat · profile | İş → Kişisel | Eski içerik görünmesin | Geçici mesaj yok, kayıtlar aynı | Geçti | focused12.log | Sunucu hesapları ayrı |
| J08–11 | Pending chat · module | Sahte istek | İzin kaybında oynatma yok | Okuma ve yeni dinleme sıfır | Geçti | focused12.log | Fiziksel ses |
| J08–11 | Pending chat · unreadable | Oturum okuma hatası | Erişim reddedilsin | Panel kapalı, ek istek yok | Geçti | focused12.log | Tarayıcı ayarları |
| J12–14 | Pending chat cannot forward | Rol değişimi | Eski geçmiş taşınmasın | Eski panel gönderemedi, yeni istek geçmişsiz | Geçti | focused12.log | Önceden iletilen içerik |
| J12–14 | Pending chat rechecks | Odak olayı | Ses öncesi tekrar denetim | Mesaj temizlendi ve ses isteği yok | Geçti | focused12.log | Donanım açık |

## 14–20 · Teslim ve sınırlar

Bu denetim yerel profil ve modül durumunu belirtilen işlem anlarında okur. Arada değişip eski değerine dönen bir tercih algılanmayabilir. Sürekli hesap doğrulaması veya işletmeler arası sunucu izolasyonu sağlamaz. Önceden iletilen istek geri alınamaz. Yeni kalıcı kayıt, bağımlılık veya ücretli çağrı yok. Fiziksel W01–W08 ve ses aygıtları bekliyor. W03 eski sürümde kısmi. Ayrı klasör ve profil kullan. Önceki sürüme dönüş için terminali Ctrl+C ile durdurup önceki klasörde BASLAT.cmd çalıştır.

## Arşiv · v0.57.0-rc.11

## 1–7 · Kapsam ve hata geçmişi

Taban [v0.57.0-rc.10 · 6fa0a9e](https://github.com/sbbilgili/jarvis-community/commit/6fa0a9e32e5ce16146b4f97fa84c7c15b56ee264), kaynak ağacı 15ae07ca7a8762f389a3a240c1bc063bec68c779. [Önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50812170670) geçti. Dört referans revizyonu değişmedi.

İlk beş deneyin birinde mevcut model iptalden sonra gelen sonucu zaten reddetti. Diğer dört deneyde model işlemi tamamlamış, panel henüz yanıtı göstermemişti. Bu arada sohbet temizlenince eski başarı seslendirmeye ulaşabiliyor, taslağı silebiliyor veya hata yeni bekleme durumunu değiştirebiliyordu. Testler/before11.log ilk sonuçları gösterir. İlk düzeltme bu beş kontrolü geçirdi. Ek odak deneyinde panel odağı devrederken sohbet temizlendi ve artık görünmeyen yanıt için okuma başlatıldı. Testler/focusBefore11.log bu başarısızlığı gösterir.

web/chat-panel.js temizlemede konuşma sayacını artırır. Gönderim anındaki değer yanıt işlenmeden ve seslendirme çağrısından önce karşılaştırılır. Sayaç yalnız açık panelin belleğinde kalır. Mevcut iptal mekanizması ve kayıt biçimi korunur. Son koşuda altı senaryo geçti.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 825 önceki ve 6 yeni senaryo, 831/831 geçti. 139 odak kontrolü alt kümedir. İstekler bellek içi sahte sağlayıcıya verildi. Gerçek mikrofon, ses motoru, anahtar veya ücretli çağrı kullanılmadı. Testler/final11.log ve Testler/focused11.log toplu pakette.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| 18.2/1 · J12–14 | Provider handoff ignores a cleared success | TR ve EN yapay panel | Eski yanıt okunmasın | İkinci soru korundu, tek güncel okuma ve sıfır mikrofon | Geçti | focused11.log | Gerçek hoparlör |
| J12–14 | Provider handoff ignores a cleared error | Sahte 429 | Yeni istek beklemede | Gönderim durumu ve bekleme metni korundu | Geçti | focused11.log | Canlı servis yok |
| J13–14 | Provider handoff cannot expose | Otomatik okuma kapalı | Taslak kalsın | Eski oynatma yok, taslak korundu | Geçti | focused11.log | Cihaz etkileşimi |
| J12 | Provider handoff discards | İptali görmezden gelen sağlayıcı | İptal sonrası sonuç etkisiz | Önce ve sonra geçti | Geçti | before11.log | Dış isteğin maliyeti |
| J12–14 | Provider handoff does not play | Odak sırasında temizleme | Ses başlatılmasın | Ek denetimle sıfır okuma | Geçti | focusBefore11.log ve focused11.log | Fiziksel test açık |

## 14–20 · Teslim ve sınırlar

Bu değişiklik yerel paneli korur. Daha önce iletilen bir isteğin uzaktaki işlemesini veya ücretini geri alamaz. Gerçek sağlayıcı, mikrofon, hoparlör ve fiziksel Windows W01–W08 bekliyor. W03 eski sürümde kısmi. Yeni izin, bağımlılık ya da kayıt biçimi yok. Ayrı klasör ve profil kullan. Geri dönüş için aday terminalini Ctrl+C ile durdurup önceki klasörde BASLAT.cmd çalıştır. PILOT.md çevrimdışı adımları içerir.

## Arşiv · v0.57.0-rc.10

## 1–7 · Kapsam ve hata geçmişi

Taban [v0.57.0-rc.9 · 2364695](https://github.com/sbbilgili/jarvis-community/commit/2364695f7be06d2eec344eec18e969afc75ce95e), kaynak ağacı 99e03dd8c320b97e96396be1d43ebdc215ffbc0a. [Önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50809438872) geçti.

Seçim kilidi beklerken liste değişti ve depolama bildirimi gecikti. Önceki sürüm eski özeti reddetti ancak bir sonraki zamanlayıcıya kadar güncel özet ve satırlar bekledi. Kalıcı veri kaybı gözlenmedi. İlk dört senaryonun üçü başarısız oldu. Bekleyen onay koruması geçti. Testler/before10.log ilk koşunun özetidir.

web/app.js değişmiş listeyi tespit ettiğinde kilit bırakıldıktan sonra bir kez daha okur. Yeni veri de değişirse beklemeyi normal zamanlayıcı devralır. Ek okuma aynı yetki, görünürlük ve taslak kontrollerinden geçer. Beşinci senaryo bu sınırı doğrular.

## 8–13 · Kanıtlar

Linux Node 24.24.0. 820 önceki ve 5 yeni senaryo. Tam koşu 825/825, hata ve atlama yok. 192 odak kontrolü alt kümedir. Testler/final10.log ve Testler/focused10.log toplu pakette.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| 18.2/4 · J12–13 | Wake handoff keeps the live | Yapay kilit | Kalan kayıt gecikmesin | Sonraki zamanlayıcı olmadan yalnız Beta | Geçti | focused10.log | Fiziksel uyku |
| J12–13 | Wake handoff clears | Gecikmiş bildirim | İptal sonrası satır yok | Sıfır gecikmiş satır ve kilit | Geçti | focused10.log | Tarayıcı farkları |
| J13 | Wake handoff leaves | Sanal saat | Ertelenen kayıt erken görünmesin | Yeni zamanda gösterildi | Geçti | focused10.log | Gerçek saat değişimi |
| J08–11 | Wake handoff keeps an active | Yapay onay | Onay korunmalı | Kullanıcı iptal edince güncel özet geldi | Geçti | focused10.log | Fiziksel etkileşim |
| J12–13 | Wake handoff retries | Değişen liste | Ek denetim sınırlı | İki seçimden sonra normal tur devraldı | Geçti | focused10.log | Sürekli düzenlemede gecikme |

## 14–20 · Teslim ve sınırlar

Aynı kökende Web Locks kullanan açık sayfalar kapsamda. Zaten teslim edilen özeti başka ekrana taşıma veya tarayıcı kapalıyken işletim sistemi bildirimi yok. Kilit API'si çalışmazsa önceki sayfa bazlı davranış korunur. W01–W08 ve fiziksel uyku bekliyor. W03 eski sürümde kısmi. Yeni izin veya veri biçimi yok. Ayrı klasör ve profil kullan. Önceki sürüme dönüş için terminali Ctrl+C ile durdurup önceki klasörde BASLAT.cmd çalıştır. PILOT.md adımları içerir.

## Arşiv · v0.57.0-rc.9

## 1–7 · Kapsam ve hata geçmişi

Taban v0.57.0-rc.8, [ana dal b281409](https://github.com/sbbilgili/jarvis-community/commit/b281409c044e7514c94c7e0fdf335794dcc96b59), kaynak ağacı 48cebcfc4f5e2b23b036c9e479c016e8c3a56ed9. [Önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50805330788) geçti.

rc.8 iki panelde aynı özeti iki kez gösteriyordu. İki profil senaryosunda da bir yerine iki özet gözlendi. Gecikmiş kilit deneyi sırasında kaldırılan hatırlatıcı için eski özet görünüyordu. Kilit yokken tek panel davranışı zaten çalışıyordu. İlk koşu 1/4, düzeltme sonrası 4/4. Testler/before9.log ve Testler/focused9.log kayıtlarına bak.

web/app.js dönüş anında kaydı yeniden okur. Yetki, görünürlük, bekleyen işlem ve veri eşleşmesini kilit bekledikten sonra tekrar kontrol eder. web/reminder-alerts.js profil ve alan bazında seçimi sıralar. Her hatırlatıcı kimliği ve planlanan zaman için geçici kilit alır. Başlık kilit adına girmez. Kilit adı profil, varsa alan kimliği, hatırlatıcı numarası ve zaman içerir. Bu, aynı kökendeki kodlara karşı bir yetki sınırı sağlamaz. Yeni kalıcı kayıt veya dış çağrı yok.

## 8–13 · Kanıtlar

Linux Node 24.24.0. Önceki 816 ve 4 yeni test. Tam koşu 820/820, hata ve atlama yok. 187 odak kontrolü alt kümedir. Testler/final9.log ve Testler/focused9.log toplu pakette.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| 18.2/4 · J12–13 | Wake tabs show one | İki sanal panel | Tek özet ve iki liste | Tek özet, yeni zamanda tekrar bir özet | Geçti | focused9.log | Fiziksel uyku |
| J12–13 | Wake tabs keep Personal | Yapay profil | Alanlar bağımsız | Kişisel ve İş birer özet, görüntüleyici kaydı değiştirmedi | Geçti | focused9.log | Farklı cihaz kapsam dışı |
| J08–11 | Wake tabs recheck | Bekletilmiş kilit | Geçersiz özet yok | İptal, profil değişimi, taslak ve gizleme korundu | Geçti | focused9.log | Sekme kapanması |
| J13 | Wake tabs fall back | Reddedilen kilit | Yerel uyarı korunsun | Panel bir kez gösterdi | Geçti | focused9.log | Sekmeler tekrarlayabilir |
| 18.2/4 | Yerleşik kilit tekrarı | Node 24 | Silme sonrası kilit kalmasın | 50 tekrarda birer özet ve sıfır kalan kilit | Geçti | native9.log | Gerçek cihaz açık |

## 14–20 · Teslim ve sınırlar

Özet sahibi sayfa açık kaldığı ve kayıt aynı zamanda durduğu sürece dönüş talepleri eşgüdümlüdür. Normal zamanlayıcı, ilk yükleme ve F5 ayrı çalışır. Kilit desteği yoksa veya reddedilirse aynı uyarı farklı sekmelerde görülebilir. Cihazlar arası bildirim kapsam dışıdır. Windows W01–W08 ve fiziksel uyku bekliyor. W03 önceki sürümde kısmi. Ayrı klasör ve profil kullan. Önceki sürüme dönüş için terminali Ctrl+C ile durdur ve önceki klasörden BASLAT.cmd çalıştır. Kayıt biçimi aynı. PILOT.md adımları içerir.

## Arşiv · v0.57.0-rc.8

## 1–7 · Kapsam ve hata geçmişi

Taban v0.57.0-rc.7, [ana dal d59ec8b](https://github.com/sbbilgili/jarvis-community/commit/d59ec8baa4f14be44bb5e15f7ef974efde176a7a), kaynak ağacı 13b5a69a3ccdbc69da80d0aa00dee117f9fdd241. [Önceki CI](https://github.com/sbbilgili/jarvis-community/actions/runs/50801984101) geçti.

Sanal duvar saati ilerletildi, zamanlayıcılar bekletildi. Önceki adayda manuel ve otomatik geçişin koruması yeni dinlemeyi zaten engelledi. Diğer dört senaryoda seçim düğmesi, aktif dinleme, bekleyen tekrar onayı veya geçici yazı alanı zamanlayıcı teslimine kadar açık kaldı. İlk sonuç 1/5. Testler/before8.log ilk koşunun özetini içerir.

web/voice-session.js içindeki checkDeadline aynı bitiş anını kullanır. web/practice.js odağa ve pageshow olayına döndüğünde etkin oturumu veya bekleyen teklifi denetler. Sayaç sıfıra ulaşırsa mevcut kapanış yolunu çalıştırır. Panel kaldırıldığında dinleyiciler ayrılır. Yeni izin, harici servis, veri biçimi ya da sürekli çalışan ek zamanlayıcı yok.

## 8–13 · Kanıtlar

Linux Node 24.24.0 · 811 önceki ve 5 yeni senaryo. Tam koşu 816/816, hata ve atlama yok. 102 odak ve 39 önizleme kontrolü alt kümedir. Testler/final8.log ve Testler/preview8.log toplu pakettedir. Yedi gömülü betik kaynakla eşleşti.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| J12 · 18.1/5 | Wake countdown callback | Sanal saat | Eski seçim kapanmalı | Yeni prova 3 tur bitti | Geçti | focused8.log | Gerçek zamanlama |
| J10, J13 | Wake focus | Sahte mikrofon | İki odak olayında bir kez durmalı | Bir iptal, geç sonuç atıldı | Geçti | focused8.log | Donanım göstergesi |
| J12 · 18.2/1 | Wake pageshow | Yeniden deneme | Süresi geçmiş onay etkisiz | Yeni giriş açılmadı | Geçti | focused8.log | Gerçek sayfa dönüşü |
| J14 | Wake before expiry | Yapay DOM | Sınırdan önce geçerli, sınırda kapanmalı | 59.999 ms seçim korundu, 60.000 ms yazı alanı temizlendi | Geçti | focused8.log | Fiziksel uyku |
| J13 | Wake late manual | Sanal olaylar | Ek dinleme olmasın | Her modda bir giriş | Önce ve sonra geçti | before8.log ve focused8.log | Tarayıcı sırası |

## 14–20 · Teslim ve sınırlar

Pencere odağı veya sayfaya dönüş sinyali yoksa denetim ilk ilgili zamanlayıcıya veya olaya bağlıdır. İşletim sistemi uyurken kod yürütme garantisi yoktur. W01–W08 fiziksel kabulü, gerçek mikrofon ve uyku dönüşü bekliyor. W03 önceki sürümde kısmi. Ayrı klasör ve profil kullan. Adayı Ctrl+C ile durdurup önceki klasörden BASLAT.cmd çalıştırarak geri dön. Kayıt biçimi korunur. PILOT.md mikrofonsuz adımları içerir.

## Arşiv · v0.57.0-rc.7

## 1–7 · Kapsam ve hata geçmişi

Taban [PR 54](https://github.com/sbbilgili/jarvis-community/pull/54) sonrası ana dal 768cd63323fb1cfc0c21bc583f82d80129dfc015, v0.57.0-rc.6. Kaynak ağacı ea2d7b87d86317166e0efb6c6b8abe308de64cf6. Önceki adayın [GitHub kontrolleri](https://github.com/sbbilgili/jarvis-community/actions/runs/50799242853) sonradan geçti. Arşivdeki Chrome bekleme kaydı ilk yerel teslim anına aittir.

Kullanıcı seçim yaparken sürenin ne kadar kaldığını göremiyordu. Önceki kodda dört yeni Choice countdown testi gösterge bulunamadığı için başarısız oldu. web/voice-session.js artık ilk başlangıca göre kalan milisaniyeyi salt okunur olarak bildiriyor. web/practice.js saniye değişiminde değeri yeniden hesaplıyor. web/talk.html ve web/chat.css içinde durum mesajının dışında bir sayaç var. Varsayılan otomatik akışa ek zamanlayıcı kurulmaz.

## 8–13 · Kanıtlar

Linux Node 24.24.0 üzerinde 807 önceki ve 4 yeni test geçti. 811/811, hata ve atlama yok. 97 odak ve 34 önizleme kontrolü bu sayının alt kümeleridir. Toplu pakette Testler dizinine bak.

| Kontrol | Test veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| 18.1/5 · J12–14 | tests/practice.test.cjs | TR ve EN sanal saat | Süre turda sıfırlanmasın | 3,6 saniyede 57, 8 saniyede 52, son saniyede 1 | Geçti | focused7.log | Fiziksel uyku |
| J10, J12 | Choice countdown stays off | Yapay DOM | Otomatik modda gizli, çıkışta temiz | Durdurma, gizleme, çevrimdışı ve yazıya geçişte eski çağrı etkisiz | Geçti | focused7.log | Cihaz olayları |
| 18.2/1 | Choice countdown does not reset | Sahte mikrofon | İlk son tarih korunsun | Yeniden denemeden sonra 50 saniye gösterildi, 60. saniyede bitti | Geçti | final7.log | Gerçek mikrofon |
| Önizleme | Sesli sohbet HTML | Yapay DOM | Kaynakla aynı | 7 betik eşleşti, 34 kontrol geçti | Geçti | preview7.log | Ekran okuyucu |

## 14–20 · Teslim ve sınırlar

Chrome senaryosu iki dilde görünürlük, azalma, timer rolü, aria-live=off ve yazıya geçişi denetler. Güncel GitHub sonuçları için ilgili PR ve toplu paketteki CI kaydına bak. Otomatik erişilebilirlik kontrolü gerçek ekran okuyucu kullanımını kanıtlamaz. W01–W08 fiziksel kabulü ertelendi. W03 eski sürümde kısmi. Yeni veri, sağlayıcı, izin veya kayıt biçimi yok. Ayrı klasör ve profil kullan. Geri dönmek için aday terminalini Ctrl+C ile kapat ve önceki klasörde BASLAT.cmd çalıştır.

## Arşiv · v0.57.0-rc.6

## 1–7 · Kapsam ve hata geçmişi

GitHub ana dalı v0.56.0, 5f5ed9716be8fb2ee6174e82b614253b7916ff62. Dört referansın revizyonu değişmedi. İzole taban v0.57.0-rc.5 Windows ZIP özeti e894581c10a0da8597e8e4721f2022e8a9cb9587a83d4ed3eab7dda23278ce3e kayıtla eşleşti.

Önceki adayda kullanıcı yazıya geçmek için 600 ms aralıkta hızlı davranmak zorundaydı. Bekleme seçildiğinde tek giriş bekleyen iki yeni testte ikinci giriş başladı. web/voice-session.js artık seçim beklerken otomatik geçiş kurmuyor. web/talk.html, web/chat.css ve web/practice.js ile tek kullanımlık devam ve yazıya geçiş denetimleri sunuluyor. İsteğe bağlı ölçümde turn_control=manual kullanılıyor. Ses veya metin eklenmedi.

İlk uygulamada bağlantı kesilmişken olay geç gelirse ikinci dinleme başlıyordu. Manual next refuses testi başarısız oldu. Başlangıçta çevrimiçi görünen oturumda devam anında çevrimdışı bilgisi varsa mikrofon kapalı tutuluyor. Tarayıcı ağ göstergesi gerçek hizmet erişimini garanti etmez. Düzeltme sonrası aynı test geçti.

## 8–13 · Kanıtlar

21 Aralık 2026 · Linux · Node 24.24.0 · 797 eski ve 10 yeni test. Tam koşu 807 geçti, hata ve atlama yok. Alt kümeler toplamı artırmaz. Günlükler toplu pakette Testler klasöründe.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| 18.1/5 · J10, J12 | tests/voice-session.test.cjs | Sanal saat | Seçimsiz giriş olmasın | Eski ve süresi dolmuş seçimler reddedildi | Geçti | focused6.log | Fiziksel zamanlama |
| J13–J14 | tests/practice.test.cjs | Yapay TR ve EN | İki bekleme ve yazıyla bitirme | Üç tur mikrofonsuz tamamlandı | Geçti | preview6.log | Gerçek klavye ve odak |
| J12 · 18.2/1 | tests/practice.test.cjs | Sahte mikrofon | İzin kaybında, gizlenmede ve kesintide güvenli duruş | Eski düğme dinleme başlatmadı | Geçti | focused6.log | Cihaz izni |
| Regresyon | node --test | Linux | Eski kapsam korunsun | 807/807 | Geçti | final6.log | Windows açık |
| Önizleme | checks/build-pilot.mjs | Yapay DOM | Kaynakla eşleşme | 7 betik aynı, 30/30 kontrol | Geçti | preview6.log | Tarayıcı açık |

## 14–20 · Teslim ve sınırlar

93 odak testi geçti. checks/voice-practice.mjs iki dil için genişletildi ve sözdizimi kontrol edildi. Chromium çalıştırıcısı yok. Gerçek Chrome, ekran okuyucu, mikrofon, Windows ve GitHub CI doğrulanmadı. W01–W08 ertelendi. W03 önceki sürümde kısmi. GitHub'a yazılmadı. Kayıt biçimi ve bağımlılıklar değişmedi. Ayrı klasör ve ayrı profil kullan. Geri dönmek için aday terminalini Ctrl+C ile kapatıp önceki klasörden BASLAT.cmd çalıştır. Paket özeti SHA256.txt içinde. Açılan ZIP koşusu zip6.log içinde.

## Arşiv · v0.57.0-rc.5

## 1–7 · Kapsam ve hata geçmişi

GitHub ana dalı 5f5ed9716be8fb2ee6174e82b614253b7916ff62. İzole çalışma tabanı v0.57.0-rc.4 Windows ZIP. SHA-256 c53f2af322ff5afbebaf3fe503c243502e61a95fa7341a88fcccee2a8b40ba0e paket kaydıyla eşleşti. Dört referansın revizyonu değişmedi.

Eski adayda okuma bittiğinde klavye düğmesi gizleniyordu. Üç yeni denetleyici senaryosu başarısız oldu. Türkçe ve İngilizce simülasyonda bir giriş beklenirken ikinci mikrofon oturumu oluştu. Yeni sürüm aynı düğme ve aynı yanıt bağlantısını tur arasına taşıyor. Başka bir turda eski işlev geçersiz. Okuma zaten tamamlandığı için ses motoruna ikinci durdurma gönderilmiyor.

web/practice.js ve web/voice-session.js güncellendi. Okuma sürerken kullanılan eski writeInstead sözleşmesi korunuyor. Yeni typeBetweenTurns yalnız görünür yanıtla, ilk oturumun ilk iki turunda ve bekleme aşamasında geçerli. Gecikmiş zamanlayıcı turu ilerletemez. İlk odak koşusunda 82/83 geçti. Bir test yardımcı işlevi faz kayıtlarını tutmadığından son durum sorgusu hata verdi. Testte faz kaydını etkinleştirip beklentiyi koruduk. Sonuç 83/83.

## 8–13 · Kanıtlar

21 Aralık 2026 · Linux · Node 24.24.0 · 790 önceki ve 7 yeni test. Tam koşuda 797 başarılı, 0 başarısız, 0 atlanan. Alt kümeler ve zamanlama örnekleri toplama eklenmedi. Günlükler toplu pakette Testler klasöründedir.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| 18.1/5 · J12–J14 | tests/practice.test.cjs | Yapay TR ve EN | Aynı yanıt korunsun, ek dinleme olmasın | 0, 300 ve 599 ms seçimleri doğru turdan sürdü. Rapor 3/3 | Geçti | Keyboard choice survives | Gerçek tıklama zamanlaması |
| J10, J13 | tests/voice-session.test.cjs | Sanal saat | Kuyruğa alınmış eski çağrı etkisiz kalsın | İki aralıkta 0–599 ms için 1.200 denemede ek giriş ve çıkış yok | Geçti | Between turns a queued timer | Fiziksel gecikme ölçülmedi |
| J12 · Durdurma | tests/voice-session.test.cjs | Yapay olaylar | Süre uzamasın ve oturum canlanmasın | 60 saniye sınırı, iptal, izin kaybı ve gizlenme korundu | Geçti | Gap handoff | Uyku dönüşü ayrı |
| J13 · Eski seçim | tests/practice.test.cjs | Yapay panel | Sonraki dinlemede eski seçim etkisiz | 600 ms sonrası önceki işlev reddedildi | Geçti | A gap click | Tarayıcı olay sırası |
| Paket | checks/build-pilot.mjs | Node ve yapay DOM | Betikler aynı çalışsın | Yedi gömülü betik kaynakla eşleşti, 22 kontrol geçti | Bileşen düzeyi | Testler/preview5.log | Gerçek Chrome bekliyor |

İsteğe bağlı raporda after_pause=true ve keyboard_from alanları bulunur. Tamamlanmış yanıt atlanmış okuma olarak işaretlenmez. Metin, ses veya cihaz bilgisi eklenmedi. Eski Chrome senaryosundaki anında gizleme beklentisi yeni davranış için güncellendi. Sonraki dinlemede gizlenme kontrolü korundu. checks/voice-practice.mjs sözdizimi doğrulandı, tarayıcı çalıştırıcısı bulunmadığı için bu senaryo Chrome'da yürütülmedi. 18.2 kapsamındaki diğer akışlara yeni fiziksel başarı yazılmadı.

## 14–20 · Teslim ve sınırlar

Yerel aday, GitHub değişmedi. Varsayılan tur aralığı 600 ms. Kullanıcı için hızlı seçim hâlâ zor olabilir. Sesle söz kesme ve gerçek hoparlör performansı doğrulanmadı. W01–W08 ertelendi, W03 önceki sürümde kısmi. Yeni klasör ve ayrı profil kullan. Geri dönüş için aday terminalini Ctrl+C ile kapatıp önceki klasörde BASLAT.cmd çalıştır. Kayıt biçimi ve bağımlılıklar değişmedi.

## Arşiv · v0.57.0-rc.4

## 1–7 · Sorun ve değişiklik

GitHub ana dalı 5f5ed9716be8fb2ee6174e82b614253b7916ff62. Yerel rc.3 Windows paketinin SHA-256 özeti 9cde6fca6f82393440f4ace211e7e88a4d0cfaab7dfc1e354a488f2ee34ac521 ile teslim kaydı eşleşti. Dört referans revizyonu değişmedi. GitHub'a yazılmadı.

Mevcut oturum testleri, başarılı ses iptalinden sonra geç gelen başlangıç, bitiş ve hata olaylarını zaten denetliyordu. Eski kodda tek komut modunda durdurma isteği hata verdiğinde mikrofon akışı veya yeni okuma başlayabiliyordu. Üç turlu provada mevcut oturum sonlanıyordu ancak sonraki mikrofon denemesini engelleyen ortak bir durum yoktu. Yapay aygıtlarla dört sohbet ve iki prova kontrolü önce başarısız oldu.

web/chat-voice.js, web/practice.js ve web/talk.html değiştirildi. Durdurma hatası aynı sayfada iki sohbet modunda geçerlidir. Kullanıcı durdurmayı yeniden isteyebilir. İlk düzeltmede altı kontrol geçti. Ardından tekrar tıklamanın yanıta ses vermemesi için ayrı düğme eklendi. Dil değişimi ve tekrarlanan tıklama da sınandı. Depolama, izin veya sağlayıcı eklenmedi.

## 8–13 · Doğrulama ve güvenlik

Linux, Node 24.24.0, 21 Aralık 2026. Tam koşu 782 mevcut + 8 yeni = 790 başarılı. Atlanan ve başarısız test yok. İki odak dosyasında 41 kontrol, taşınabilir HTML içinden çıkarılan betiklerle 19 prova kontrolü aynı toplamın alt kümeleridir. Testler klasöründe ortam günlükleri vardır.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| J12 · Kesilen okuma | tests/chat-voice.test.cjs | Yapay Türkçe tanıma | Önceden izin verilmiş olsa bile mikrofon başlamasın | Yeni giriş yok, taslak korundu | Geçti | Failed interruption, Failed readout | Fiziksel ses ölçülmedi |
| J12–J14 · 18.1/5 | tests/practice.test.cjs | Yapay TR ve EN | Önceki satır korunsun, eski olay tur açmasın | İlk satır aynı, gecikmiş olaylardan ek okuma veya dinleme yok | Geçti | Readout stop failure | Gerçek zamanlama açık |
| J13 · Tekrar | tests/chat-voice.test.cjs | Yapay motor | Kurtarma tıklaması oynatma başlatmasın | Gizli sayfa ve tekrarlı tıklamada ek çağrı yok | Geçti | A repeated recovery click | Tarayıcı odağı ayrıca incelenecek |
| J12 · Dil değişimi | tests/chat-voice.test.cjs | Aynı bağlamda yeni sohbet | Hata durumu korunsun | Otomatik okuma engellendi, motor hata ayrıntısı gösterilmedi | Geçti | A new chat, Late start | Farklı sekmeler kapsanmıyor |
| Paket | checks/build-pilot.mjs | Node ve yapay DOM | Gömülü kod kaynakla eşleşsin | Yedi betik eşleşti, 19 prova kontrolü geçti | Bileşen düzeyi | Testler/preview4.log | Gerçek Chrome yok |

Sınır, konuşma sayfasındaki yerel motorun cancel() çağrısının istisna üretmesidir. Hata döndürmeden sesin sürmesi algılanamaz. Durdurma çağrısının hata vermemesi hoparlörün sustuğunu kanıtlamaz. Tekrar deneme yarım kalan provayı canlandırmaz. Gerçek tanıma hizmeti, sürekli dinleme, akustik yankı engelleme ve sesle söz kesme bu turda sınanmadı. 18.2/1 önceki otomatik kapsamda kaldı. Diğer ilgisiz kontroller için yeni başarı yazılmadı.

## 14–20 · Teslim ve geri dönüş

Yerel aday. Chromium başlatıcısının çalıştırılabilir hedefi yoktu. Gerçek Chrome ve Windows sonuçları bekliyor. W01–W08 fiziksel kabul ertelendi. Yeni klasör ve ayrı profil kullan. Geri dönüş için yalnız aday sunucusunu Ctrl+C ile kapatıp koruduğun önceki klasörden BASLAT.cmd başlat. Eski karşılaştırma toplu pakette arşiv olarak yer alır.

## Arşiv · v0.57.0-rc.3

## 1–7 · Kapsam ve bulgular

GitHub ana dalı 5f5ed9716be8fb2ee6174e82b614253b7916ff62. İzole çalışmada rc.2 Windows ZIP özeti paket manifestiyle eşleşti (SHA-256 1fbb8544819511bfdf47dcce881c2ea1acc28c20c525c64322de59126d898be6). Ana panelde İş profili onayları incelendi. Referansların son kontrol edilen revizyonları değişmedi.

rc.2 geç gelen başarılı kilit sonucunu doğru biçimde yok sayıyordu. Ancak ilk W01 koşusunda 14 kontrolden beşi başarısız oldu. Düğme, metin, Esc, depolama bildirimi ve bir taslaktan gelen iki isteğin iptalinde kilit beklemeleri sürüyordu. Yerleşik Node kilidinde eski sayfadan ayrılma uyarısı etkin kaldı. Eski görev yazılmadı.

web/app.js artık bir taslağın bekleyen onaylarına aynı iptal sinyalini verir. Önce taslak geçersizleşir, sonra sinyal gönderilir. web/profiles.js isteğe bağlı sinyali Web Locks mekanizmasına iletir. Yeni önizleme ayrı sinyal alır. Geç dönen kilit yanıtında kimlik kontrolü korunur. Veri biçimi, bağımlılıklar, gerçek kullanıcı verileri ve GitHub değişmedi.

## 8–13 · Doğrulama

21 Aralık 2026 · Linux · Node 24.24.0 · 775 mevcut + 7 yeni = 782 test. Tam koşuda 782 başarılı, 0 başarısız ve 0 atlanan. W01 alt kümesi toplamın içindedir. Testler klasöründeki günlükler ortama göre ayrılır.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| W01 · J10, J13 · 18.2/3 | tests/ui.test.cjs | Yapay kilit | Eski onay yeni taslağı yazmasın | Eski işlem 0 kayıt, yeni işlem kendi onayıyla 1 kayıt | Geçti | W01 late successful lock | Gerçek sekmeler bekliyor |
| W01 · J13 | tests/ui.test.cjs | İptal sinyalini işleyen sahte kilit | İptal edilen istek ve ayrılma uyarısı kalksın | Dört iptal yolu geçti | Geçti | W01 withdraw pending | Node kilit listesi farklı davranıyor |
| W01 · J08, J10 | tests/ui.test.cjs | Gecikmiş sahte sonuçlar | Aynı başlıkla yeni taslak bağımsız kalsın | Önceki iki istek iptal edildi, yeni onay tek kayıt oluşturdu | Geçti | W01 withdrawing two | Kişisel profil kilitsiz |
| W01 · J13 | tests/ui.test.cjs | Yerleşik Node kilidi ve yapay panel | Başka sahip kilidi bırakmadan uyarı kalksın | Uyarı kalktı, kilit açılınca eski görev yazılmadı | Geçti | W01 native lock cancellation | Tarayıcı testi yapılmadı |

İlk yerleşik kilit deneyinde anında boş kuyruk beklentisi karşılanmadı. Ayrı bir Node deneyinde iptal isteği AbortError döndürdü. Kilit hâlâ tutulurken 500 ms sonra bile query() bir bekleyen istek gösterdi. Kilit bırakılınca liste boşaldı ve iptal edilen işlev çalışmadı. Kalıcı test uyarının hemen kalkmasını, yazma olmamasını ve kilit bırakılınca kuyruğun boşalmasını denetler. Her ortamda anında kuyruktan silinme iddiası yok.

## 14–20 · Teslim ve sınırlar

Yerel aday. Yeni klasörde ve ayrı bir profilde kullan. Geri dönüş için aday terminalini Ctrl+C ile kapatıp sakladığın önceki sürümü başlat. Gerçek Chrome çalıştırıcısı mevcut değildi. Fiziksel Windows kabulü ve W01–W08 ertelendi. W03 önceki sürümde kısmi. Diğer 18.1 ve 18.2 senaryoları için cihaz sonucu eklenmedi. Kişisel profilin eşzamanlı yazma davranışı ve yedek içe aktarma bu değişikliğin dışında kaldı.

## Arşiv · v0.57.0-rc.2

## 1–7 · Kapsam ve düzeltme

Ana dal 5f5ed9716be8fb2ee6174e82b614253b7916ff62 (v0.56.0). Kaynak v0.57.0-rc.1 Windows ZIP, SHA-256 f1ce7de8d30e810b1f2b0790f1b01bf91ff0a318077683b508959b3c6b3d1cfb. İzole çalışma. GitHub değişmedi. Odak ana paneldeki görev ve hatırlatıcı önizlemeleri.

İlk beş yeni kontrol rc.1 üzerinde başarısız oldu. Özellikle Alpha için açılan temizleme önizlemesi, bildirim gelmeden aynı revizyonda Beta ile değiştirilen kişisel listeyi boşalttı. Gerçek kullanıcı verisi kullanılmadı. Eski düğme işlevleri de yeni taslağa etki edebiliyordu. web/app.js her iki işlemi taslak kimliğine bağladı ve kişisel listelerde de kaydetmeden önce tam içerik karşılaştırmasına geçti.

Ara sürümde kilit reddi yeni önizleme bilgisinin üzerine yazdı. Hata bildirimi isteği açan taslakla sınırlandı. İlk panel koşusunda salt okunur profilin etkin olmayan düğmesinde işleyici eksikti. Pasif işleyici eklendi. İlk tam koşuda 774/775 geçti. Taslaksız yazılı onayda salt okunur mesajı kaybolmuştu. Mevcut yetki kontrolü yeniden kullanıldı. Önceki testlerin beklentileri değiştirilmedi.

## 8–13 · Kanıtlar

21 Aralık 2026 · Linux, Node 24.24.0 · `node --test` sonucunda 767 önceki ve 8 yeni testin tamamı geçti. 775 başarılı, 0 başarısız, 0 atlanan. Paket içindeki Testler klasöründe koşu günlükleri bulunur. Tekrarlar sayıya eklenmez.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| J10 · 18.2/3 | W01 · tests/ui.test.cjs | Yapay panel | Eski işlem etkisiz | İptalden veya depolama olayından kalan onay ve iptal yeni taslağı değiştirmedi | Geçti | W01 a delayed approval, an old cancellation, a stale storage-event | Gerçek tarayıcı sırası |
| J10, J13 | W01 | Yapay depolama | Eşit revizyonlu değişmiş kaydı koru | Temizleme reddedildi, değişmiş hatırlatıcı korundu | Geçti | W01 clear, typed approval | Okuma ile yazma arasında eşzamanlı değişiklik olasılığı |
| J08, J13 · 18.2/3 | W01 | Yapay Web Locks | Tek kayıt ve yetki kontrolü | Çift onay tek revizyon, görüntüleyiciye geçişte yazma yok | Geçti | W01 overlapping approvals | Gerçek sekmeler ve kurumsal kimlik denenmedi |
| J13 | W01 | Yapay kilit reddi | Eski hata yeni taslağı bozmasın | Yeni hedef görünür kaldı, geçerli yeniden deneme kaydetti | Geçti | W01 a rejected lock, a failed work lock | Gerçek tarayıcı kilidi bekliyor |
| Fiziksel kabul | W01–W08 | Windows | Ayrı cihaz kanıtı | Ertelendi | Bekliyor | PILOT.md | W03 önceki sürümde kısmi |

18.1 ve 18.2 diğer akışlar bu değişikliğin dışında. Chromium başlatıcısının hedefi bulunamadı. HTML paket denetimi gerçek Chrome testi sayılmaz. Karşılaştırma içerik farkında güvenli biçimde reddedebilir. Kişisel profil için tarayıcılar arası atomik kilit sağlanmadı. Yeni kayıt biçimi, sağlayıcı veya ağ izni yok.

## 14–20 · Teslim ve geri dönüş

Yerel aday, yayımlanmadı. Yeni klasöre çıkar. Önceki klasörü koru. Daha sonra deneme için ayrı profil kullan. Geri dönüşte aday sunucusunu kendi terminalinde Ctrl+C ile durdurup önceki klasörde BASLAT.cmd çalıştır. Gerçek kayıtlarda test yapma. Arşivdeki eski karşılaştırma önceki revizyonlara aittir.

## Arşiv · v0.57.0-rc.1

**Yerel sürüm adayı.** [v0.56.0 tabanı](https://github.com/sbbilgili/jarvis-community/tree/5f5ed9716be8fb2ee6174e82b614253b7916ff62) üzerine izole kopyada hazırlandı. Yeni bir GitHub revizyonu veya yayın oluşturulmadı. 16–21 Aralık v0.56.0 test kaydı ve W01–W08 kimlikleri korunuyor.

## 1–7 · Değişiklik ve hata geçmişi

Yazıdan mikrofona dönerken onay açıkken izin veya bağlantı kaybolduğunda önceki sürüm provayı kapatıyordu. Eski bir onay işlevi elde tutulursa daha sonraki bir onay ekranında da çalışabiliyordu. Bu davranış yapay olaylarla üretildi. Fiziksel mikrofonda izinsiz kayıt gözlemi yok.

İlk 15 denetleyici testinden 6’sı eski uygulamada başarısız oldu. Dördü bağlantı veya izin değişimi ve gecikmiş olaylar, biri geri dönüş süresi, biri eski onay işlevi içindi. İlk 15 test düzeltmeden sonra geçti. Sonrasında Türkçe üçüncü tur, değişmeyen bağlantı göstergesi ve oturum katmanında eski ses hakkının geçersizleşmesi eklendi.

## 8–13 · Test, güvenlik ve veri uyumluluğu

Linux · Node.js 24.24.0 · yerel saat 21 Aralık 2026. Tam çalıştırma için proje kökünde `node --test` kullanıldı. 757 mevcut ve 10 yeni testten oluşan 767 test geçti. Atlanan, iptal edilen veya başarısız test yok. Alt kümeler ve farklı paketlerdeki aynı kontroller toplama eklenmedi.

| Kontrol | Mevcut test kimliği veya belge | Ortam | Beklenen | Gözlenen | Durum | Kanıt | Kalan risk |
|---|---|---|---|---|---|---|---|
| J12–J14 · 18.1/5 | tests/practice.test.cjs | Yapay izin ve saat | Eski onay geçersiz, yazı açık seçimle | İkinci ve üçüncü tur korundu, mikrofon kendiliğinden başlamadı | Geçti | Mic return, Turkish third turn | Tarayıcı olay sırası |
| 18.2/1 | tests/practice.test.cjs | Gecikmiş izin | Taslak korunsun | Bağlantı döndükten sonra taslak aynı | Geçti | Typing during disconnect | Gerçek hizmet denenmedi |
| Durdurma ve süre | tests/practice.test.cjs | Sanal saat | 60 saniye uzamasın, gizlenme ve iptal sonlandırsın | Süre dolunca yazı silindi, eski onay çalışmadı | Geçti | Return fallback, saved confirmation | Gerçek uyku bekliyor |
| Tek kullanım | tests/voice-session.test.cjs | Node | Klavyeye geçince eski ses hakkı iptal edilsin | Eski oluşturucu reddedildi, klavyeden tekrar ses açılamadı | Geçti | Downgrading pending mic consent | Cihaz katmanı yok |
| Önizleme | checks/build-pilot.mjs | Linux | Gömülü kod bütünlüğü | 23 HTML için betik ve stil özetleri eşleşti. Sesli sohbet içinden çıkarılan kodla 17 kontrol geçti | Bileşen düzeyinde geçti | tests/practice.test.cjs | Görsel etkileşim doğrulanmadı |
| İki dilde tarayıcı | checks/voice-practice.mjs | Chrome | İzin ve ağ kaybı sonrası yazılı devam | Senaryo güncellendi, sözdizimi kontrolü geçti. Chromium çalıştırılabilir dosyası yok | Bekliyor | checks/browser.mjs | v0.56.0 CI sonuçları adaya aktarılmadı |

İlk zaman sınırı ve tamamlanan yanıtlar korunur. Yalnız yazıya dönüş kararı oturum katmanında da uygulanır. Ağ göstergesinin baştan beri çevrimdışı kalması tek başına yeni kesinti sayılmaz. Tanıma hizmetinin çevrimdışı çalışması garanti edilmez. Yeni izin, sağlayıcı, veri biçimi, kayıt veya ücretli istek eklenmedi. Açık izinle başlatılan gerçek tarayıcı tanıması dış hizmet kullanabilir.

18.1/1–4 kılavuz kontrolleri ve 18.2/2–9 diğer kapsamlar için önceki kanıt sınırları korunur. Yeni tarayıcı, ticari sistem veya donanım doğrulaması yapılmadı.

## 14–20 · Teslim ve sonraki aşama

Windows kaynak paketi ve taşınabilir HTML dosyaları yerel adaydır. Önceki sürüm klasörünü sakla. Daha sonra gerekirse adayı ayrı klasörde, ayrı tarayıcı profiliyle çalıştır. Geri dönüşte adayın sunucusu açıksa kendi terminalinde Ctrl+C ile durdur ve önceki klasöre dön. Gerçek verileri deneme profiline aktarma.

W03 eski sürümde kısmi kalıyor. W01–W08 fiziksel sonuçları ertelendi. Sırada gerçek Chrome bulunan bir test ortamında iki dilli tarayıcı denemesi ve W01 kapsamında sahte verilerle onaysız, çift veya eski kayıt kontrolleri var. Şu anda kullanıcıdan fiziksel deneme beklenmiyor.

### rc.2 teslimindeki plan

Taban 5f5ed97, yerel aday 0.57.0-rc.2. Taslağa bağlı onay ve eşit revizyon koruması 775 Node testiyle doğrulandı. Gerçek Chrome ve W01–W08 açık. Sonraki tek iş, kilit bekleyen onay iptal edildikten sonra yeni taslak açılırsa eski kilit başarıyla döndüğünde hiçbir kayıt oluşmadığını ve yeni taslağın yalnız kendi onayıyla bir kez kaydedildiğini sınamak. Mevcut test kapsıyorsa tekrarlama.

### rc.3 teslimindeki plan

5f5ed97 tabanlı v0.57.0-rc.3 adayı. W01 bekleyen kayıt iptali 782 testlik koşuda doğrulandı. Chrome uygun olduğunda iki dilli kontrolleri çalıştır. Sonraki tek bağımsız iş sesli provada kullanıcı okuma sırasında kontrolü devraldığında gecikmiş ses başlangıç, bitiş ve hata olaylarını sınamak. Mevcut kapsamı kontrol et. Yanıt kaybolmamalı, yeni mikrofon veya ikinci okuma başlamamalı, iptal edilen oturum geri gelmemeli. Fiziksel kabul ayrı kalacak.

### rc.4 teslimindeki plan

5f5ed97 tabanlı yerel 0.57.0-rc.4 adayı. Durdurma hatası sonrası güvenli toparlanma ve kullanıcı seçimi 790 Node testiyle sınandı. Gerçek Chrome ve W01–W08 açık. Sonraki tek öncelik üç turlu provada okuma biterken klavyeye geçme isteğinin 600 ms tur aralığında kaybolup kaybolmadığını sınamak. Yalnız doğrulanmış bir açık varsa değiştir. Eski düğme başka turu onaylamamalı. Geçerli geçişten sonra mikrofon açılmamalı, yanıt korunmalı ve süre uzamamalı.

### rc.5 teslimindeki plan

5f5ed97 tabanlı yerel 0.57.0-rc.5 adayı. Turlar arası yazıya geçiş 797 Node testiyle kontrol edildi. Chrome ve fiziksel kabul bekliyor. Sonraki tek öncelik hızlı seçim gerektirmeyen isteğe bağlı tur geçişi. Önce mevcut erişilebilirlik ve duraklatma davranışını ölç. Varsayılanı koru. Kullanıcı beklemeyi seçmişse yeni dinleme kendi seçimi olmadan başlamamalı, yazılı devam mümkün olmalı ve ilk süre sınırı aşılmamalı.

### rc.6 teslimindeki plan

5f5ed97 tabanlı yerel v0.57.0-rc.6 ile kullanıcı tur geçişini seçebiliyor. 807 Node testi geçti. Chrome ve fiziksel W01–W08 bekliyor. Beklerken süre fark edilmeden bitebilir. Tek sonraki iş kalan süreyi görünür kılmak. İlk 60 saniye uzamamalı, saniyelik sesli anons olmamalı, çıkışta zamanlayıcı kalmamalı ve otomatik mod değişmemeli.

### rc.7 teslimindeki plan

768cd63 tabanlı v0.57.0-rc.7 ile seçim sırasında süre görünür. 811 yerel test geçti. Fiziksel W01–W08 ve ekran okuyucu bekliyor. Sonraki tek iş uyku dönüşünde geciken olayları sınamak. Saat ilk 60 saniyeyi aştığında eski seçim veya zamanlayıcı yeni dinleme başlatmamalı, sayaç temizlenmeli ve başka provaya etki etmemeli. Önce mevcut test kapsamını karşılaştır. Yalnız doğrulanan eksik için değişiklik yap.

### rc.8 teslimindeki plan

d59ec8b tabanlı v0.57.0-rc.8 ile geciken zaman aşımı ve tekrar onayı sınandı. 816 yerel test geçti. Fiziksel W01–W08 bekliyor. Tek sonraki iş iki sekmede uyku dönüşü sonrası aynı hatırlatıcıyı sınamak. Aynı profil ve aynı oluşum için en fazla bir uyarı görülmeli, farklı profiller veya sonraki planlı oluşumlar engellenmemeli. Önce mevcut testleri incele.

### rc.9 teslimindeki plan

b281409 tabanlı v0.57.0-rc.9, iki açık panelde dönüş özetini koordine eder. 820 yerel test geçti. Fiziksel W01–W08 bekliyor. Tek sonraki iş kilit sahibi sekme seçim sırasında kapanırsa geçerli uyarının diğer sekmede kaybolmadığını ve iptal edilen kaydın geri gelmediğini sınamak. Mevcut testleri koru.

### rc.10 teslimindeki plan

2364695 tabanlı v0.57.0-rc.10 ile kapanan sekmeden sonra değişen liste bir kez daha okunur. 825 yerel test geçti. Fiziksel W01–W08 bekliyor. Sıradaki tek iş sesli sohbet sağlayıcısının iptal sonrası geç yanıtını sahte sağlayıcıyla sınamak. Eski yanıt yeni konuşmaya yazılmamalı, seslendirilmemeli veya yeniden mikrofon açmamalı. Mevcut korumaları ve testleri önce incele.

### rc.11 teslimindeki plan

6fa0a9e tabanlı v0.57.0-rc.11 temizlenen sohbetin bekleyen panel ve ses güncellemelerini engeller. 831 yerel test geçti. Fiziksel W01–W08 bekliyor. Tek sonraki iş, bekleyen yanıt sırasında sohbet yetkisi veya profil geçersizleşirse eski içeriğin ekrana, seslendirmeye ve sonraki bağlama ulaşmadığını sahte sağlayıcıyla sınamak. Gönderim öncesi denetimleri tekrarlama.

### rc.12 teslimindeki plan

98b905f tabanlı v0.57.0-rc.12 bekleyen sohbet yanıtının profil ve modül iznini denetliyor. 836 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş zaman aşımından sonra dönen sağlayıcı yanıtını sahte saat ve sağlayıcıyla sınamak. İptal sinyali yok sayılsa bile geç yanıt ekrana, geçmişe veya seslendirmeye ulaşmamalı. Otomatik tekrar ve ücretli işlem başlatma.

### rc.13 teslimindeki plan

6a4623f tabanlı rc.13 zamanlayıcı çalışınca geç yanıtı engeller. 840 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş arka plana alınan bir sekmede zamanlayıcı gecikirse 40 saniyeden sonra, fakat zamanlayıcı çalışmadan dönen yanıtı sanal saatle sınamak. Sınırdan hemen önceki geçerli yanıt korunmalı. Süreyi aşan yanıt ekrana, geçmişe veya seslendirmeye ulaşmamalı.

### rc.14 teslimindeki plan

a5c6bbe tabanlı rc.14 geciken zamanlayıcıya rağmen süreyi denetler. 845 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş dikte sürerken profil veya sohbet izni değişirse geç gelen tanıma sonucunu yapay mikrofonla sınamak. Yetkisi kaybolan oturumda metin görünmemeli, gönderilmemeli ve mikrofon yeniden açılmamalı.

### rc.15 teslimindeki plan

524bf6e tabanlı rc.15 dikte erişimini denetler. 851 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, profil veya sohbet izni değiştikten sonra eski yanıtın sesli tekrar oynatılmasını yapay ses motoruyla sınamak. Erişim yoksa yeni okuma başlamamalı, durdurma her zaman kullanılabilmeli.

### rc.16 teslimindeki plan

0fe782e tabanlı rc.16 sesli yanıt erişimini denetler. 857 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, şifreli sohbet hafızası açıldıktan sonra profil veya izin değişirse geri yüklenen yanıtın eski panele aktarılıp aktarılmadığını yapay kayıtla sınamak. Yetkisiz içerik görünmemeli, okunmamalı ve sonraki isteğe eklenmemeli. Şifreli kayıt değişmemeli.

### rc.17 teslimindeki plan

8dcd9ed tabanlı rc.17 hafıza dönüşünü denetler. 862 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, kullanıcı yeni bir şifreli sohbet kaydı oluşturmayı onayladıktan sonra izin değişirse bekleyen yazmayı yapay kayıtla sınamak. Önceki kopya korunmalı, eski panel yazmayı tekrar başlatamamalı. Mevcut depolama denetimlerini incele, çalışan kontrolleri tekrarlama.

### rc.18 teslimindeki plan

b2fed65 tabanlı rc.18 kapanan hafıza panelinin kilit isteğini kuyruktan çeker. 867 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, açık hafıza panelinde kullanıcı üzerine yazma onayı verdikten sonra kayıt seçimi değişirse onayın yeni içeriğe taşınıp taşınmadığını sınamak. Değişen kapsam için yeniden açık onay alınmalı, eski kopya korunmalı.

### rc.19 teslimindeki plan

f3f8433 tabanlı rc.19 seçim değişince yeni onay ister. 873 yerel test geçti. Fiziksel W01–W08 açık. B aşamasında sıradaki tek iş çevrimdışı Jarvis uyandırma deneyi. Önce mevcut tetikleme kodunu incele. Türkçe ve İngilizce yapay girdilerle doğrudan seslenme ile cümle içinde geçen adı ayır. Yalnız deneme göstergesi değişsin. Mikrofon açma, komut yürütme veya sağlayıcı çağrısı yapma. Gerçek akustik tanıma ayrı ölçüm gerektirir.

### rc.20 teslimindeki plan

ef2da4f tabanlı rc.20 metin deneyi içerir. 881 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, çevrimdışı deneye yapay tanıma olayları eklemek. Aynı ifadenin yinelenen son sonucu yalnız bir kez gösterilmeli. İptal veya sıfırlamadan sonra gelen eski sonuç göstergeyi değiştirmemeli. Mikrofon, komut ve sağlayıcı bağlantısı açma.

### rc.21 teslimindeki plan

5a74f3a tabanlı rc.21 yapay tanıma sonuçlarını yönetir. 889 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, çevrimdışı uyandırma deneyi için sekme görünürlüğünü sınamak. Sekme gizlendiğinde bekleyen deneme iptal edilmeli. Görünür olunca eski sonuç göstergeyi değiştirmemeli ve yeni deneme açık kullanıcı seçimiyle başlamalı. Mikrofon, komut ve sağlayıcı bağlantısı açma.

### rc.22 teslimindeki plan

a9012e8 tabanlı rc.22 gizlenen sekmede bekleyen denemeyi iptal eder. 896 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş Windows için yerel Türkçe ve İngilizce uyandırma seçeneklerini karşılaştırmak. Her seçenek için model ve kod lisanslarını, çevrimdışı çalışmayı, kaynak ihtiyacını ve donanımsız test yolunu doğrula. Kanıtı eksik olanı işaretle. Kurulum, mikrofon ve ücretli servis başlatma.

### rc.23 teslimindeki plan

8fe221e tabanlı rc.23 iki dilin yapay uyandırma hatalarını ayrı sayar. 903 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, Vosk biçimindeki yapay son sonuçları ölçüm aracına bağlamak. Kısmi, bozuk ve mükerrer sonuçlar puanlanmamalı. Geçerli boş sonuç korunmalı. Kurulum, ağ ve mikrofon yok.

### rc.24 teslimindeki plan

1780126 tabanlı rc.24 yapay Vosk son metinlerini ölçer. 910 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, çevrimdışı ölçüm öncesinde kısa WAV örneklerinin biçimini bellekte doğrulamak. Yapay PCM 16 kHz, 16 bit, mono örneği kabul et. Kesik veri, tutarsız uzunluk ve yanlış biçimi reddet. Dosya taraması, kurulum, mikrofon ve ağ yok.

### rc.25 teslimindeki plan

c8193d7 tabanlı rc.25 kısa WAV biçimini bellekte doğrular. 918 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, doğrulanmış WAV verisini bellekte sahte bir tanıyıcıya bağlamak. Geçersiz örnekte çağrı sayısı sıfır, geçerli örnekte bir olmalı. Başlığı aktarma. Tanıyıcı hatasını sessizlik sayma. Gerçek model, mikrofon veya ağ kullanma.

### rc.26 teslimindeki plan

8ccd8be tabanlı rc.26 doğrulanmış sesi sahte tanıyıcıya bir kez iletir. 925 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, 12 yapay WAV örneğini sahte tanıyıcı üzerinden mevcut iki dilli ölçüme bağlamak. Geçerli grupta her kimlik bir kez işlensin. Bozuk örnek veya tanıyıcı hatasında eksik puan yayımlanmasın. Gerçek model, mikrofon ve ağ kullanma.

### rc.27 teslimindeki plan

0df0a76 tabanlı rc.27 on iki yapay WAV örneğini birlikte ölçer. 932 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, yanıt vermeyen yapay tanıyıcı için süre sınırı ve iptal eklemek. Süre dolunca grup puansız bitsin, geç yanıt yok sayılsın ve sonraki koşu etkilenmesin. PCM kopyası temizlensin. Gerçek model, mikrofon ve ağ kullanma.

### rc.28 teslimindeki plan

e7f6957 tabanlı rc.28 yapay tanıyıcıya süre sınırı ve iptal ekler. 939 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, isteğe bağlı yerel Vosk deneyi için kurulum öncesi uygunluk kontrolü. Yalnız açıkça belirtilen konumda dil modeli ve yerel çalışma ortamı eksiklerini bildir. Eksik veya uyuşmayan modelle tanıma başlatma. Yapay klasörlerle sına. Otomatik kurulum, genel disk taraması, mikrofon ve ağ kullanma.

### rc.29 teslimindeki plan

7d4e0ec tabanlı rc.29 model ve ortam klasör yapısını kontrol eder. 947 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, isteğe bağlı yerel deneye geçmeden önce seçilen model arşivinin bütünlüğünü güvenilir, bağımsız bir SHA-256 değeriyle doğrulamak. Eksik referansı doğrulanmış sayma. Yapay örneklerde eşleşme, değişiklik ve kesinti durumlarını sına. Arşivi açma, kurulum yapma, mikrofon ve ağ kullanma.

### rc.30 teslimindeki plan

6bf4e97 tabanlı rc.30 seçilen arşivin akışını verilen SHA-256 ile karşılaştırır. 955 yerel test geçti. Fiziksel W01–W08 açık. Sonraki tek iş, seçilen Türkçe ve İngilizce küçük Vosk modelleri için bağımsız doğrulama kaynağını incelemek. Her modelin tam sürümünü ve yayıncı kanıtını kaydet. Güvenilir SHA-256 bulunamazsa durumu doğrulanamadı olarak bırak. Eksik kanıtla gerçek tanıma başlatma. Model indirme, kurulum ve mikrofon yok.

### rc.35 teslimindeki plan

C aşamasının ilk bağımsız işi olarak seçili tek UTF-8 metin belgesini yapay dosyayla salt okunur dene. Boyut ve süre sınırı, iptal ve geçersiz kodlama kontrolleri uygula. Belge içindeki emirler işlem veya izin oluşturmasın. Başka dosya, kalıcı hafıza ve sağlayıcı çağrısı olmasın.

### rc.36 teslimindeki plan

de46b39 tabanlı rc.36 yapay metin okuma provasını içerir. 1013 Node testi geçti. Gerçek dosya ve fiziksel cihaz kabulü açık. Ayrı bir yerel provada kullanıcı tarafından açıkça seçilen tek TXT belgesini tarayıcının dosya seçicisiyle oku. Yalnız seçilen dosya nesnesini kullan. Seçim değişirse eski okumayı iptal et. Boyut ve UTF-8 sınırlarını koru. Sentetik dosyalarla dene. Yol, klasör, kalıcı kayıt ve ağ erişimi ekleme.

### rc.37 teslimindeki plan

fa496c9 tabanlı rc.37 tek seçili TXT dosyasını çevrimdışı okur. 1021 Node testi geçti. Fiziksel kabul açık. Yalnız açık metinde yerel arama ekle. Türkçe İ/i ve I/ı eşleşmelerini, önceki ve sonraki sonucu ve seçim değişince arama izlerinin silinmesini test et. Dosyayı yeniden okuma, kalıcı kayıt veya dış çağrı yapma.

### rc.38 teslimindeki plan

a15e1dc tabanlı rc.38 açık TXT metninde arama içerir. 1030 Node testi geçti. Fiziksel kabul açık. Bulunan ifadenin özgün belgedeki satır numarasını göster. LF, CRLF, CR ve ekranda kendiliğinden alt satıra kayan uzun metinleri ayır. Dosyayı yeniden açma. Seçim değişince konum da silinsin.

### rc.39 teslimindeki plan

fd2a919 tabanlı rc.39 sonuç satırını gösterir. 1035 Node testi geçti. Fiziksel kabul açık. Açık belgede etkin sonucun çevresini yerel olarak incelemeyi sağla. Yalnız eşleşen satır ile varsa bir önceki ve bir sonraki satırı numaralarıyla göster. İlk ve son satırı, boş satırı ve seçim değişince temizliği sına. Dosyayı yeniden açma, kopyalama, kayıt veya dış gönderim ekleme.

### rc.40 teslimindeki plan

1882690 tabanlı rc.40 numaralı kesiti gösterir. 1040 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Uzun komşu satır nedeniyle etkin satır görünüm dışında kaldığında yalnızca bağlam panelini kaydır. Dar ekranda ileri ve geri gezinirken etkin satır başlangıcı görünsün, arama odağı ve sayfa konumu korunsun. Yeni dosya okuması yapma.

### rc.41 teslimindeki plan

930f762 tabanlı rc.41 etkin satır başlangıcını görünür tutar. 1043 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Açık TXT belgesinde yalnızca yerel olarak satır ve sözcük sayısını göster. CRLF ve boş satırları, Türkçe karakterleri, sekmeleri ve seçim değişiminde temizliği sına. Dosyayı tekrar okuma ve istatistikleri saklama.

### rc.42 teslimindeki plan

925c755 tabanlı rc.42 yerel belge sayımını tamamlar. 1048 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Açık TXT içinden kullanıcının seçtiği kısa bölümü yalnızca açık istekle salt okunur alıntı önizlemesine al. Boş, belge dışı veya süresi geçmiş seçimleri reddet. Dosya değişimi, sekmenin gizlenmesi ve iptalde temizle. Komut çalıştırma, kayıt, pano ve ağ erişimi ekleme.

### rc.43 teslimindeki plan

ec0d6c8 tabanlı rc.43 seçili alıntı önizlemesini tamamlar. 1053 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Alıntı önizlemesini klavyeyle kullanılabilir hâle getir. Yalnızca açık istekle, etkin arama sonucunun geçtiği tek kaynak satırını önizle. 500 karakter sınırını koru. Arama değiştiğinde eski alıntıyı temizle. Pano, kayıt, ağ ve komut çalıştırma ekleme.

### rc.44 teslimindeki plan

d891222 tabanlı rc.44 etkin satır önizlemesini tamamlar. 1058 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Açık TXT alıntısından yalnızca kullanıcı isterse düzenlenebilir bir görev taslağı oluştur. Önce mevcut görev önizlemesi ve izin kontrollerini incele. Alıntıyı komut olarak yorumlama. İptal, sekmeyi gizleme ve belge değişimi taslağı silsin. Kalıcı görev oluşturma, ağ ve pano ekleme.

### rc.45 teslimindeki plan

3918a07 tabanlı rc.45 geçici görev taslağını tamamlar. 1063 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Düzenlenen başlığı yalnızca kullanıcı isteğiyle mevcut görev önizleme kurallarına göre izole bir deneme listesinde doğrula. Geçersiz ve yinelenen başlıkları ayır. Düzenleme ve belge değişimi eski sonucu geçersiz kılsın. Komut ayrıştırma, gerçek listeye erişim, onay ve kalıcı kayıt ekleme.

### rc.46 teslimindeki plan

40515db tabanlı rc.46 izole taslak doğrulamasını tamamlar. 1068 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Geçerli taslağı ayrı bir açık istekle yalnızca bellekteki deneme listesine ekleme provasını yap. Değişen başlık, değişen liste, yinelenen tıklama ve belge değişimi eski kontrolü geçersiz kılsın. Gerçek görev listesine erişme, kalıcı kayıt ve ağ ekleme.

### rc.47 teslimindeki plan

2215f8b tabanlı rc.47 geçici listeye ayrı onayla eklemeyi tamamlar. 1073 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Deneme listesine son eklenen görevi ayrı bir istekle geri alma provasını yap. Yalnızca son eklenen öğe geri alınabilsin. Örnek görev korunsun. Eski kontrol, çift tıklama, sıfırlama ve belge değişimi yeni listeyi etkilemesin. Gerçek liste, kalıcı kayıt ve ağ ekleme.

### rc.48 teslimindeki plan

a3d1955 tabanlı rc.48 tek adımlı geri almayı tamamlar. 1078 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Yerel TXT denemesindeki tek belge ve görev akışını klavye ile uçtan uca değerlendir. Özellikle ekleme ve geri alma sonrası devre dışı kalan düğmelerde odak kaybını sına. Kaybı doğrularsan odağı uygun etkin denetime taşı. Gerçek görev listesi, kalıcı kayıt ve ağ ekleme.

### rc.49 teslimindeki plan

6701345 tabanlı rc.49 klavye geçişlerini düzenler. 1084 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Yerel belge akışından sonra sesli devamın hata yollarına dön. Üç turlu provada sekme gizlenip geri geldiğinde geç kalan mikrofon olaylarıyla yazılı taslağın etkileşimini mevcut Türkçe ve İngilizce testlerle karşılaştır. Kapsanmayan ilk geçişi sahte sağlayıcıyla sına. Eski oturum mikrofonu açmamalı, taslağı değiştirmemeli ve görev kaydetmemeli. Fiziksel kabulü ayrı tut.

### rc.50 teslimindeki plan

d4eb839 tabanlı rc.50 önceki provadan kalan yazı olaylarını engeller. 1090 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Üç turlu provada aynı oturumun ikinci turundan üçüncü turuna geçerken gecikmiş yazı, gönderim ve izin olaylarını incele. Mevcut testlerle karşılaştır. Kapsanmayan ilk geçişte yeni taslak, onay durumu ve özgün süre korunsun. Türkçe ve İngilizce sahte sağlayıcıyla sına. Fiziksel mikrofon kabulünü ayrı tut.

## Önceki hedef · rc.51

72e95a0 tabanlı rc.51 üçüncü tur girişini korur. 1096 Node testi geçti. Gerçek ses, uyku dönüşü ve iki sekme kabulü açık. Üç turlu provada üçüncü tur yazılırken bağlantı kesilir ve yanlış ifade gönderilirse çevrimdışı uyarısının kaybolup kaybolmadığını sına. Eksikse bağlantı ve düzeltme bilgisini birlikte göster. Bağlantı dönünce kendiliğinden dinleme veya gönderim olmasın. Süreyi koru. TR ve EN sahte sağlayıcıyla doğrula.

## Önceki hedef · rc.52

rc.52 bağlantı ve düzeltme uyarılarını korur. W01 için iki sekmede aynı yapay görev değiştiğinde önceki onayı denetle. Var olan kapsamı karşılaştır. Eski onay kaydı değiştirmemeli, yeni geçerli onay bir kez uygulanmalı.

## Önceki hedef · rc.53

rc.53 görev düzenleme onayını korur. Sıradaki W01 kontrolü, görev silme onayı beklerken diğer sekmede görev yeniden adlandırıldığında eski silme isteğini sınamak. Yeni başlık korunmalı, yeni onay olmadan silme ve geçmiş kaydı oluşmamalı. Var olan testleri karşılaştır.

## Önceki hedef · 22 Aralık

rc.54 eski silme onayını devre dışı bırakır. Sıradaki tek iş, üç turlu provada mikrofona dönüş izni beklenirken uyku süresini yapay saatle ilerletmek. Süre dolduğunda odak geri gelmeden hemen önce ulaşan izin yanıtı onayı açmamalı, dinleme başlatmamalı ve süreyi uzatmamalı. Var olan testleri karşılaştır.

## Önceki hedef · rc.54

Taban ba6c6d7, aday rc.54. 1.118 Node testi geçti. Gecikmiş olumlu izin yanıtı otomatik olarak doğrulandı. Fiziksel kabul açık. Aynı uyku dönüşünde izin isteği reddedilir veya sorgu hata verirse süresi dolan yazı alanının odak olayı gelmeden kapanıp kapanmadığını test et. Yeni onay veya dinleme olmamalı, eski taslak temizlenmeli. Önce mevcut testlerle karşılaştır.

## Önceki hedef · rc.55

Taban cb40f4f, aday rc.55. 1.130 Node testi geçti. Gecikmiş ret ve hata sonrası kapanış doğrulandı. Fiziksel kabul açık. Uyku dönüşünde iki sekmeden biri hatırlatıcıyı göstermek üzereyken kapanırsa diğer sekmede tek uyarı kalmasını denetle. Mevcut tests/ui.test.cjs denemeleriyle karşılaştır. Aynı hatırlatıcı kaybolmamalı, ikinci kez duyurulmamalı, sonraki hatırlatıcı korunmalı.

## Önceki hedef · rc.56

Taban d61ba4d, aday rc.56. 1.135 Node testi geçti. İki sekme devir denetimi otomatik ortamda geçti. Fiziksel kabul açık. Üç turlu provada ses kesilip yazıya geçilince kullanıcı taslağını göndermek için kaç saniyesi kaldığını görebilsin. Mevcut tur arası sayacı incele. Yazı alanında ilk 60 saniyelik son tarihi koru, süreyi yeniden başlatma ve her saniye sesli anons üretme. TR ve EN ile doğrula.

## Önceki hedef · rc.57

Taban ea8ef80, aday rc.57. 1.139 Node testi geçti. Yazı alanında süre görünür. Fiziksel kabul açık. Kesintiden sonra kullanıcı yeniden deneme ile yazıya geçiş arasında seçim yaparken kalan süreyi de görebilsin. Mevcut seçim ekranını incele. İlk süre korunmalı, seçenekler süre dolunca kapanmalı, ek dinleme ve saniyelik anons oluşmamalı.

## Önceki hedef · rc.58

Taban 850f7fc, aday rc.58. 1.145 Node testi geçti. Kesinti sırasında süre görünür. Fiziksel kabul açık. Mikrofonu olmayan kullanıcı üç turlu provaya ilk turdan doğrudan yazıyla başlayabilsin. Önce mevcut seçenekleri doğrula. TR ve EN için üç yanıt, tek süre sınırı, sıfır izin sorgusu ve sıfır dinleme ile sına.

## Önceki hedef · rc.59

Taban 86a5e1e, aday rc.59. Yazıyla başlayan provada bitiş, iptal ve süre dolumu sonrasında klavye odağı “Yazıyla başla” düğmesine dönsün. TR ve EN için Tab ve Enter ile yeniden başlatmayı, sıfır izin sorgusunu ve sesli akışın korunmasını doğrula.

## Önceki hedef · rc.60

Taban 9c8791d, aday rc.60. Ses tanıma desteği olmayan tarayıcıda kullanıcıyı doğrudan yazılı provaya yönlendir. TR ve EN için ses tanıma API’si olmadan üç yanıt, sıfır izin sorgusu ve klavyeyle yeniden başlatma doğrulansın.

## Önceki hedef · rc.61

Taban 53a13b1, aday rc.61. İlk turda mikrofon izni reddedildiğinde yazıyla devam seçeneği sun. TR ve EN için ilk 60 saniyelik süreyi koru, yeniden izin isteme ve kullanıcı seçmeden yazılı provayı başlatma.

## Önceki hedef · rc.62

Taban 9d0ba69, aday rc.62. İlk turdaki izin reddini gerçek mikrofon açmadan deneyebilmek için ayrı bir çevrimdışı örnek ekle. TR ve EN için seçim, üç yazılı yanıt, iptal ve süre sonunu sıfır izin sorgusu ve sıfır dinlemeyle doğrula.

## Sonraki tur

Taban 0d4958d, aday rc.63. İlk turda mikrofon aygıtına erişilemediğinde (audio-capture) yazıyla devam seçeneği sun. Bu hatayı izin reddinden ayır. Türkçe ve İngilizce olarak ilk süre sınırını, açık seçimi ve ek dinleme olmamasını doğrula.
