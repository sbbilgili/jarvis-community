# Jarvis Community · Yol haritası / Roadmap

## rc.201–249 · Yerel kurtarma ve hatırlatıcılar

- Birleşik cihaz denemeleri, güncelleme ve kurtarma senaryoları yapay veri kullanıyor.
- İki onaylı iptal ve bir vade değişikliği, TR/EN çevrimdışı Chromium testinde yeniden açılıştan sonra doğrulandı.
- Sıradaki deneme iki sekmenin aynı hatırlatıcı için farklı karar vermesi. Eski onay geçerli kararı değiştirmemeli.
- Fiziksel Windows kabulü henüz tamamlanmadı.


## 0.57.0-rc.200 · 28 Aralık 2026

| Kullanıcı sonucu | Durum | Kanıt veya açık adım |
| --- | --- | --- |
| İzin iptalinde gecikmiş sensör ve priz değerlerinin gizlenmesi | Simülasyonda sınandı | [Smart Hub](web/smart-hub.html) ve [iki istemci](web/shared-hub.html) |
| Dört cihazda yalnız seçilen ekrana tek gösterim | Simülasyonda geçti | [İki profil](web/displays.html) ve [kabul senaryosu](PILOT.md) |
| Çevrimdışıyken aynı adla yeniden oluşturulan görev için yeni onay | Simülasyonda geçti | [Field](web/field.html) ve [testler](tests/field-lab.test.cjs) |
| Ortak bir başlangıç sayfasından deneme seçimi | Sıradaki hedef | Önceki denemenin görevi, cihaz verisi veya izni yeni denemeye taşınmamalı. |
| Windows'ta kurulum, başlatma, geri dönüş ve veri koruma | Fiziksel kabul bekliyor | Temiz Windows ortamında başlatıcıyı ve sürüm geçişini doğrula. |
| Gerçek mikrofon ve fiziksel cihazlar | Ayrı kabul bekliyor | Simülasyonlar donanım doğrulaması sağlamaz. |

**Next milestone.** Provide one offline entry page for Smart Hub and display exercises. Opening another exercise must start without inherited data or consent. Keep each standalone exercise usable independently.

## Tarihsel kayıtlar / Historical notes

Aşağıdaki öneriler kendi sürümlerine aittir. Güncel öncelikler yukarıdaki tabloda yer alır.

## 0.57.0-rc.133 · Simülasyon kapsamı

- Görev onayı, hatırlatıcı, yedekleme ve geri yükleme akışlarında veri koruma kontrolleri eklendi.
- Sesli etkileşim ve sağlayıcı geçişlerinde iptal, gecikme ve profil ayrımı sınandı.
- Yerel belge ve kod okuyucuları kaynak gösteriyor. Web araştırması yapay sonuçlarla çalışıyor.
- Pencere, OCR, klavye, fare, istemci eşleştirme ve aydınlatma provaları yapay verilerle sınırlı.
- Smart Hub yeniden başlatıldığında eski izinler geçersiz kalıyor. Eksik işlemler için yeni önizleme ve onay gerekiyor.

Sırada yapay sıcaklık ve hareket verilerinde gecikme, tekrar, birim ve izin kontrolleri var.
Gerçek Windows başlangıcı ve fiziksel cihaz kabulü ayrıca doğrulanmalı.

## 27 Aralık 2026 · 0.57.0-rc.93

Etkin sesli provada ikinci tur dinlenirken Durdur üzerinde art arda iki Enter tuşunu incele. Chromium 143, TR 360 px ve EN 1280 px deneyinde ilk Enter odağı Mikrofonsuz dene düğmesine döndürdü. İkinci Enter yeni simülasyon başlatıp ilk yanıtı sildi. Durdurma sonrasında ikinci Enter yeni prova başlatmamalı, geçmiş korunmalı ve yeni mikrofon çağrısı olmamalı. Özel denemelerde mevcut bölüm odağını koru.

## 27 Aralık 2026 · 0.57.0-rc.92

Süre dolmadan kullanıcının kendi seçimiyle iptal ettiği mikrofona dönüş onayını incele. Chromium’da TR ve EN, 45.000 ms anında İptal üzerinde Enter odağı simulate düğmesine taşıdı. İkinci Enter mikrofonsuz prova başlattı ve geçmişteki tek yanıt kayboldu. İptal sonrası tekrarlanan Enter yeni prova başlatmamalı, ilk yanıt korunmalı ve mikrofona yeni erişim olmamalı.

## 27 Aralık 2026 · 0.57.0-rc.91

İzin yanıtı 59.999 ms anında gelince onay ekranı açılıyor. Kullanıcı düğmeye tam 60.000 ms veya 60.001 ms anında, gecikmiş zamanlayıcıdan önce basarsa ikinci tur başlamamalı. Saat geri alınmışken bu gecikmiş tıklamayı iki dilde doğrula. Eski onaya iki kez basmak yeni oturumun taslağını veya süresini değiştirmemeli.

## 26 Aralık 2026 · 0.57.0-rc.90

İkinci turda yazıdan sese dönüş izni beklerken sistem saati geri alınırsa ilk 60 saniye sınırını doğrula. Mevcut izin testleri tek saat kullanıyor. İki bağımsız yapay saatle 59.999, 60.000 ve 60.001 ms anlarında izin yanıtını odaktan önce döndür. Sınırda ve sonrasında yeni onay, dinleme veya taslak aktarımı olmamalı. Sınır öncesi yalnız açık onayla devam edilebilmeli.

## 26 Aralık 2026 · 0.57.0-rc.89

Sistem saati geri alındığında yazıya geçişte kalan sürenin artmasını önle. TR ve EN yapay saat deneyinde Yanlış ifade örneği başlatıldı. 50. saniyede saat 20 saniye geri alınarak focus olayı gönderildi. Kalan süre 10 saniyeden 30 saniyeye çıktı ve yazı alanına 30 saniye aktarıldı. Teklif ve yazıya geçiş boyunca kalan süre artmamalı. 60 saniye sınırını koru ve mikrofonu kendiliğinden açma.

## 26 Aralık 2026 · 0.57.0-rc.88

Özel denemelerde yazıya geçiş teklifi kendiliğinden sona erince odak ana Mikrofonsuz dene düğmesine dönüyor. Chromium 143, 360 px, TR ve EN üzerinde Zaman aşımı ve Yanlış ifade örneklerinde yapay saatle 61 saniyeye geçildi. Enter yeni prova başlattı. Teklif süresi dolduğunda odağı Özel denemeler başlığına döndürmeyi değerlendir. Dış odağı ve ana provayı koru.

## 26 Aralık 2026 · 0.57.0-rc.87

Ses gecikmesi örneği 60 saniye sonunda kendiliğinden bittiğinde odak ana Mikrofonsuz dene düğmesine dönüyor. Enter yeni prova başlattı. Chromium 143, 360 px, TR ve EN, iki örnek ve 61 saniye ileri alınan yapay saatle doğrulandı. Otomatik bitişte odağı aynı bölümün başlığına döndürmeyi değerlendir. Bölüm dışında olan odağı ve ana prova davranışını koru.

## 26 Aralık 2026 · 0.57.0-rc.86

Ayrı Ses gecikmeleri bölümünde Başlangıç bildirimi yok denemesi iptal edilince odak Mikrofonsuz dene düğmesine dönüyor. Esc ardından Enter yeni prova başlattı. Chromium 143 üzerinde 360 px TR ve EN için gözlendi. İki ses gecikmesi denemesinde odağı kendi bölüm başlığına döndür. Ana prova ve Özel denemeler davranışlarını koru.

## 26 Aralık 2026 · 0.57.0-rc.85

Özel denemeyi Esc ile iptal edince odak ana Mikrofonsuz dene düğmesine dönüyor. Enter başka bir provayı başlatabiliyor. Özel denemeden iptalde odağın Özel denemeler başlığına dönmesini değerlendir. Ana provada mevcut odağı koru. TR ve EN için klavye ile doğrula.

## 26 Aralık 2026 · 0.57.0-rc.84

web/talk.html içinde üç ana başlatma düğmesiyle birlikte on farklı kesinti denemesi doğrudan listeleniyor. Sonraki iş üç ana başlatma seçeneğini kolay bulunur tutup özel denemeleri açılır bir bölümde toplamak. TR ve EN için klavye odağı, görünürlük, başlatma ve iptal akışlarını koru. Dar ekranda kontrol et.

## 26 Aralık 2026 · 0.57.0-rc.83

İlk turda iki ayrı nihai konuşma parçası geldiğinde TR ve EN için ambiguous bildirimi yazmayı önerdi ancak yazılı geçiş görünmedi. Bu durum yapay tanıyıcıyla doğrulandı. Sonraki iş belirsiz girdiyi kabul etmeden ilk adımı yazıyla düzeltme seçeneği sunmak. İlk 60 saniye, tek kullanım ve yeniden mikrofon açmama kuralı korunsun.

## 26 Aralık 2026 · 0.57.0-rc.82

İlk turda tanınan ifade beklenen örnekle uyuşmayınca (mismatch) prova duruyor. Beşinci saniyede yapay bir farklı ifade ile TR ve EN üzerinde doğrulandı. Yanlış ifadeyi kabul etmeden ilk adımı yazıyla düzeltme seçeneğini değerlendir. Tek kullanım, ilk 60 saniye ve yeniden mikrofon açmama kuralı korunsun.

## 26 Aralık 2026 · 0.57.0-rc.81

İlk turda beşinci saniyede no-speech dönünce TR ve EN için yazıyla devam seçeneği görünmüyor. Dinleme sona erdiği halde mesaj yeniden konuşmayı öneriyor. İlk turda konuşma algılanmadığında açık seçimle yazıya geçişi değerlendir. 60 saniye ve tek kullanım korunsun. Mikrofon kendiliğinden açılmasın.

## 26 Aralık 2026 · 0.57.0-rc.80

Kılavuzlu konuşmanın ilk turunda tanıma 18 saniyede tamamlanmazsa yazıyla devam seçeneği sunulmuyor. İzin reddindeki mevcut tek kullanımlık yazılı devamı bu durum için değerlendir. İlk 60 saniye korunmalı, mikrofon kendiliğinden açılmamalı ve eski yanıt yazılan metni değiştirmemeli. TR ve EN için doğrula.

## 26 Aralık 2026 · 0.57.0-rc.79

Mikrofon testinde 18 saniyelik zamanlayıcı gecikirse süresi geçmiş doğru yanıt adımı ilerletiyor. Yapay saat 18001 ms iken sonuç olayı zamanlayıcıdan önce iletildiğinde TR ve EN için 1/3 gözlendi. Sıradaki iş bu süre sınırını sonuç alınırken de uygulamak. 17999 ms kabul edilmeli, 18000 ve 18001 ms için timeout ve 0/3 kalmalı. Gecikmiş zamanlayıcı ikinci hata üretmemeli.

## 26 Aralık 2026 · 0.57.0-rc.78

Ağ hatası sırasında durdurma isteği de başarısız olduğunda rapor yalnız network gösteriyor. Yapay tanıyıcıyla gözlendi. Aynı denemedeki ek durdurma hatasını TR ve EN önizleme ile TXT içinde göster. Olağan ağ hatasında ek alan bulunmamalı. Sağlayıcının özel mesajı rapora girmemeli.

## 26 Aralık 2026 · 0.57.0-rc.77

Zaman aşımıyla birlikte durdurma da başarısız olursa indirilen raporda yalnız timeout görünüyor. Her iki durumu konuşma veya cihaz ayrıntısı kaydetmeden ayırt et. Normal zaman aşımı raporu değişmemeli. TR ve EN için önizleme ve indirilen metin eşleşmeli.

## 26 Aralık 2026 · 0.57.0-rc.76

Ana görev paneli ses tanımayı durdurma hatasını bildiriyor. Sıradaki kontrol, mikrofon test penceresi açıkken aynı uyarının kullanıcı tarafından algılanabilmesi. TR ve EN için açık iletişim kutusundaki uyarıyı, klavye odağını ve pencere kapandıktan sonra paneldeki uyarıyı doğrula. Gecikmiş sonuç test adımını ilerletmemeli.

## 26 Aralık 2026 · 0.57.0-rc.75

Sesli Sohbet’te durdurma hatası uyarısı eklendi. Sıradaki tek kontrol, ana görev panelinde sesli komutu durdurma isteği hata verirse kullanıcıya hangi durumun gösterildiği. TR ve EN için geç sonuç görev veya onay oluşturmamalı. Mikrofon kapandı iddiası olmadan belirsizlik görünür olmalı ve yazılı görevler çalışmalı.

## 26 Aralık 2026 · 0.57.0-rc.74

Dil değişiminde gecikmiş ses sonuçları reddediliyor. Sonraki tek iş, tarayıcının ses tanımayı durdurma isteği hata verdiğinde kullanıcıya belirsiz mikrofon durumunu doğru göstermek. Durdurma doğrulanmadan kapandı mesajı verme. TR ve EN için eski sonuçların reddini ve otomatik yeniden başlatma olmamasını koru.

## 26 Aralık 2026 · 0.57.0-rc.73

Tek komut taslağı dil değişiminde korunuyor. Sıradaki tek kontrol, komut taslağı varken etkin ses tanımanın dil değiştirme onayıyla etkileşimi. TR ve EN için gecikmiş ses sonucu vazgeçilen geçişte taslağı değiştirmemeli ve onaylanan geçişte yeni dile taşınmamalı. Otomatik yeniden dinleme başlamamalı.

## 26 Aralık 2026 · 0.57.0-rc.72

Üç turlu provanın yazı alanı dil değişiminde korunuyor. Sıradaki tek iş, Tek komut ekranındaki gönderilmemiş metin için aynı riski sınamak. Her iki dil yönünde vazgeçildiğinde metin korunmalı, onaylı geçişte temizlenmeli. Örnek yer tutucu ve boş alan uyarı oluşturmamalı.

## 26 Aralık 2026 · 0.57.0-rc.71

Yeni dilde açılan prova eski izin yanıtından etkilenmedi. Sıradaki tek iş, yazılmış ancak gönderilmemiş bir ifade varken yanlışlıkla dil değiştirme riskini azaltmak. Mevcut silme uyarısını ve görünürlüğünü kontrol et. TR ve EN için kullanıcı geçişten vazgeçtiğinde taslağı ve ilk süreyi koru. Onaylı geçişte önceki metni temizle. Yeni dinleme başlatma.

## 26 Aralık 2026 · 0.57.0-rc.70

Sayfadan ayrılma ve geri gelme olayları otomatik olarak sınandı. Gerçek tarayıcı geçmişinden dönüş açık. Sıradaki tek kontrol, mikrofona dönüş izni beklenirken arayüz dili değişirse eski izin yanıtının yeni provaya etkisi. TR → EN ve EN → TR yönlerinde yeni taslak ve süre korunmalı. Eski yanıt mikrofon onayını açmamalı veya dinleme başlatmamalı.

## 26 Aralık 2026 · 0.57.0-rc.69

Eski Durdur işlemi yeni taslağı etkilemiyor. Sıradaki kontrol, tarayıcıda geri dönüş sırasında pagehide ve pageshow olaylarından sonra eski provanın yeniden etkinleşmemesi. TR ve EN için sayfadan ayrılınca kapanan prova geri dönüşte dinlemeye başlamamalı, eski metin görünmemeli ve yeni prova açık seçimle başlayabilmeli.

## 26 Aralık 2026 · 0.57.0-rc.68

Mikrofon onayındaki “Vazgeç” işlemi kendi ekranıyla sınırlandı. Sıradaki kontrol, önceki provadan geciken “Durdur” işleminin sonraki provada yazılı taslağı silebilmesi. TR ve EN için eski işlem yeni provayı etkilememeli. Etkin Durdur, Esc ve süre sonu çalışmalı.

## 26 Aralık 2026 · 0.57.0-rc.67

Yeniden deneme işlemi gösterildiği seçimle sınırlandı. Sıradaki iş, eski bir “Vazgeç” işleminin yeni mikrofon onayını veya devam eden başka bir provayı kapatıp kapatmadığını sınamak. TR ve EN için yeni süre, taslak ve geçmiş korunmalı. Geçerli Vazgeç işlemi çalışmayı sürdürmeli.

## 26 Aralık 2026 · 0.57.0-rc.66

Eski yazıya geçiş işlemi artık yeni provayı kabul edemez. Sıradaki tek kontrol, iptal edilen bir turdaki “Yeniden dene” işleminin sonraki provada onay ekranını açıp açmadığıdır. TR ve EN için geçerli seçim, kalan süre ve geçmiş korunmalı. Eski işlem yeni dinleme başlatmamalı.

## 26 Aralık 2026 · 0.57.0-rc.65

İlk tur aygıt arızası çevrimdışı denenebilir. Sıradaki iş, iptal edilmiş bir ilk turdan geciken yazıya geçiş işleminin sonraki provayı etkileyip etkilemediğini sınamak. TR ve EN için yeni oturum açık seçim beklemeli, kendi süresini korumalı ve fazladan kayıt oluşturmamalı.

## 26 Aralık 2026 · 0.57.0-rc.64

İlk tur aygıt hatasında yazıyla devam otomatik testlerden geçti. Sıradaki iş, aynı hatayı gerçek aygıt gerektirmeden prova edilebilir hale getirmek. TR ve EN akışlarında doğru aygıt açıklamasını, üç yazılı yanıtı, iptal ve süre sonunu sıfır izin sorgusu ve sıfır dinleme ile doğrula.

## 26 Aralık 2026 · 0.57.0-rc.63

İlk izin reddi çevrimdışı denenebilir. İlk turda mikrofon aygıtına erişilemediğinde (audio-capture) yazıyla devam seçeneği sun. Bu hatayı izin reddinden ayır. Türkçe ve İngilizce olarak ilk süre sınırını, açık seçimi ve ek dinleme olmamasını doğrula.

## 26 Aralık 2026 · 0.57.0-rc.62

İlk turda izin reddi sonrasında yazılı devam eklendi. İlk turdaki izin reddini gerçek mikrofon açmadan deneyebilmek için ayrı bir çevrimdışı örnek ekle. TR ve EN için seçim, üç yazılı yanıt, iptal ve süre sonunu sıfır izin sorgusu ve sıfır dinlemeyle doğrula.

## 26 Aralık 2026 · 0.57.0-rc.61

Ses tanıma olmayan tarayıcılarda yazılı yönlendirme eklendi. İlk turda mikrofon izni reddedildiğinde yazıyla devam seçeneği sun. TR ve EN için ilk 60 saniyelik süreyi koru, yeniden izin isteme ve kullanıcı seçmeden yazılı provayı başlatma.

## 26 Aralık 2026 · 0.57.0-rc.60

Yazılı provada klavyeyle yeniden başlatma düzeltildi. Ses tanıma desteği olmayan tarayıcıda kullanıcıyı doğrudan yazılı provaya yönlendir. TR ve EN için ses tanıma API’si olmadan üç yanıt, sıfır izin sorgusu ve klavyeyle yeniden başlatma doğrulansın.

## 26 Aralık 2026 · 0.57.0-rc.59

İlk turdan yazıyla giriş eklendi. Yazıyla başlayan provada bitiş, iptal ve süre dolumu sonrasında klavye odağı “Yazıyla başla” düğmesine dönsün. TR ve EN için Tab ve Enter ile yeniden başlatmayı, sıfır izin sorgusunu ve sesli akışın korunmasını doğrula.

## 26 Aralık 2026 · 0.57.0-rc.58

Kesinti sonrası süre ve yazıya geçiş doğrulandı. Mikrofonu olmayan kullanıcı üç turlu provaya ilk turdan doğrudan yazıyla başlayabilsin. Önce mevcut seçenekleri doğrula. TR ve EN için üç yanıt, tek süre sınırı, sıfır izin sorgusu ve sıfır dinleme ile sına. Fiziksel Windows uykusu, mikrofon, ekran okuyucu ve iki sekme kabulü açık.

## 26 Aralık 2026 · 0.57.0-rc.57

Yazı alanındaki geri sayım ilk oturum süresini kullanır. Kesintiden sonra kullanıcı yeniden deneme ile yazıya geçiş arasında seçim yaparken kalan süreyi de görebilsin. Mevcut seçim ekranını incele. İlk süre korunmalı, seçenekler süre dolunca kapanmalı, ek dinleme ve saniyelik anons oluşmamalı. Fiziksel Windows uykusu, mikrofon, ekran okuyucu ve iki sekme kabulü açık.

## 26 Aralık 2026 · 0.57.0-rc.56

Hatırlatıcı seçiminde kapanan sayfanın gecikmiş işlemleri ayrıldı. Gerçek Windows uykusu, ses ve iki sekme fiziksel kabulü açık. Üç turlu provada ses kesilip yazıya geçilince kullanıcı taslağını göndermek için kaç saniyesi kaldığını görebilsin. Mevcut tur arası sayacı incele. Yazı alanında ilk 60 saniyelik son tarihi koru, süreyi yeniden başlatma ve her saniye sesli anons üretme. TR ve EN ile doğrula.

## 26 Aralık 2026 · 0.57.0-rc.55

Gecikmiş izin reddi ve sorgu hatası, ilk süre sınırı ve taslak temizliği otomatik olarak doğrulandı. Uyku dönüşünde iki sekmeden biri hatırlatıcıyı göstermek üzereyken kapanırsa diğer sekmede tek uyarı kalmasını denetle. Mevcut tests/ui.test.cjs denemeleriyle karşılaştır. Aynı hatırlatıcı kaybolmamalı, ikinci kez duyurulmamalı, sonraki hatırlatıcı korunmalı. Gerçek mikrofon, Windows uyku dönüşü ve iki sekmede tek uyarı fiziksel kabul bekliyor.

## 26 Aralık 2026 · rc.54 · Uyku dönüşü

İzin verildi yanıtının ilk son tarihle çakışması yapay saatle doğrulandı. Aynı uyku dönüşünde izin isteği reddedilir veya sorgu hata verirse süresi dolan yazı alanının odak olayı gelmeden kapanıp kapanmadığını test et. Yeni onay veya dinleme olmamalı, eski taslak temizlenmeli. Önce mevcut testlerle karşılaştır. Gerçek mikrofon, Windows uyku dönüşü ve iki sekmede tek uyarı ayrıca açık.

## 22 Aralık 2026 · 0.57.0-rc.54

W01 eski silme onayını bildirimde ve kayıt anında reddeder. Sıradaki tek iş, üç turlu provada mikrofona dönüş izni beklenirken uyku süresini yapay saatle ilerletmek. Süre dolduğunda odak geri gelmeden hemen önce ulaşan izin yanıtı onayı açmamalı, dinleme başlatmamalı ve süreyi uzatmamalı. Var olan testleri karşılaştır. Gerçek mikrofon, Windows uyku dönüşü ve iki sekmede tek uyarı ayrıca açık.

## 22 Aralık 2026 · 0.57.0-rc.53

W01 görev düzenlemede eski önizleme ve kart olayları engellendi. Sıradaki W01 kontrolü, görev silme onayı beklerken diğer sekmede görev yeniden adlandırıldığında eski silme isteğini sınamak. Yeni başlık korunmalı, yeni onay olmadan silme ve geçmiş kaydı oluşmamalı. Var olan testleri karşılaştır. Fiziksel ses, Windows uyku dönüşü ve iki sekmede tek uyarı ayrıca açık.

## 22 Aralık 2026 · 0.57.0-rc.52

Üçüncü turdaki bağlantı ve ifade uyarıları birlikte korunuyor. Gerçek mikrofon, Windows uyku dönüşü ve iki sekmede tek uyarı hâlâ açık. W01 için iki sekmede aynı yapay görev değiştiğinde önceki onayı denetle. Var olan kapsamı karşılaştır. Eski onay kaydı değiştirmemeli, yeni geçerli onay bir kez uygulanmalı.

## 22 Aralık 2026 · 0.57.0-rc.51

İkinci turdan üçüncü tura geçişte yazı taslağı, yeni onay ve süre kontrolleri tamamlandı. Fiziksel mikrofon, Windows uyku dönüşü ve iki sekme kontrolleri açık. Üç turlu provada üçüncü tur yazılırken bağlantı kesilir ve yanlış ifade gönderilirse çevrimdışı uyarısının kaybolup kaybolmadığını sına. Eksikse bağlantı ve düzeltme bilgisini birlikte göster. Bağlantı dönünce kendiliğinden dinleme veya gönderim olmasın. Süreyi koru. TR ve EN sahte sağlayıcıyla doğrula.

## 22 Aralık 2026 · 0.57.0-rc.50

Sesli provada sekmeye dönüş ve eski yazı olaylarının ayrımı tamamlandı. Fiziksel ses, Windows uyku dönüşü ve iki sekme kontrolleri açık. Üç turlu provada aynı oturumun ikinci turundan üçüncü turuna geçerken gecikmiş yazı, gönderim ve izin olaylarını incele. Mevcut testlerle karşılaştır. Kapsanmayan ilk geçişte yeni taslak, onay durumu ve özgün süre korunsun. Türkçe ve İngilizce sahte sağlayıcıyla sına. Fiziksel mikrofon kabulünü ayrı tut.

## 22 Aralık 2026 · 0.57.0-rc.49

C aşamasındaki yerel TXT denemesi için klavye geçişleri düzenlendi. Fiziksel Windows, gerçek ses, uyku dönüşü ve iki sekme kontrolleri açık. Yerel belge akışından sonra sesli devamın hata yollarına dön. Üç turlu provada sekme gizlenip geri geldiğinde geç kalan mikrofon olaylarıyla yazılı taslağın etkileşimini mevcut Türkçe ve İngilizce testlerle karşılaştır. Kapsanmayan ilk geçişi sahte sağlayıcıyla sına. Eski oturum mikrofonu açmamalı, taslağı değiştirmemeli ve görev kaydetmemeli. Fiziksel kabulü ayrı tut.

## 22 Aralık 2026 · 0.57.0-rc.48

C aşamasında geçici listeye son eklemeyi geri alma hazır. Fiziksel ses ve Windows denemeleri açık. Yerel TXT denemesindeki tek belge ve görev akışını klavye ile uçtan uca değerlendir. Özellikle ekleme ve geri alma sonrası devre dışı kalan düğmelerde odak kaybını sına. Kaybı doğrularsan odağı uygun etkin denetime taşı. Gerçek görev listesi, kalıcı kayıt ve ağ ekleme.

## 22 Aralık 2026 · 0.57.0-rc.47

C aşamasında kullanıcı onayıyla geçici deneme listesine ekleme hazır. Fiziksel ses ve Windows denemeleri açık. Deneme listesine son eklenen görevi ayrı bir istekle geri alma provasını yap. Yalnızca son eklenen öğe geri alınabilsin. Örnek görev korunsun. Eski kontrol, çift tıklama, sıfırlama ve belge değişimi yeni listeyi etkilemesin. Gerçek liste, kalıcı kayıt ve ağ ekleme.

## 22 Aralık 2026 · 0.57.0-rc.46

C aşamasında görev önizleme kuralları izole örnekle çalışıyor. Fiziksel ses ve Windows denemeleri açık. Geçerli taslağı ayrı bir açık istekle yalnızca bellekteki deneme listesine ekleme provasını yap. Değişen başlık, değişen liste, yinelenen tıklama ve belge değişimi eski kontrolü geçersiz kılsın. Gerçek görev listesine erişme, kalıcı kayıt ve ağ ekleme.

## 22 Aralık 2026 · 0.57.0-rc.45

C aşamasında yerel alıntıdan düzenlenebilir görev taslağı hazır. Fiziksel ses ve Windows denemeleri açık. Düzenlenen başlığı yalnızca kullanıcı isteğiyle mevcut görev önizleme kurallarına göre izole bir deneme listesinde doğrula. Geçersiz ve yinelenen başlıkları ayır. Düzenleme ve belge değişimi eski sonucu geçersiz kılsın. Komut ayrıştırma, gerçek listeye erişim, onay ve kalıcı kayıt ekleme.

## 22 Aralık 2026 · 0.57.0-rc.44

C aşamasında klavyeden tek satır önizlemesi hazır. Fiziksel ses ve Windows denemeleri açık. Açık TXT alıntısından yalnızca kullanıcı isterse düzenlenebilir bir görev taslağı oluştur. Önce mevcut görev önizlemesi ve izin kontrollerini incele. Alıntıyı komut olarak yorumlama. İptal, sekmeyi gizleme ve belge değişimi taslağı silsin. Kalıcı görev oluşturma, ağ ve pano ekleme.

## 22 Aralık 2026 · 0.57.0-rc.43

C aşamasında yerel alıntı önizlemesi hazır. Fiziksel ses ve Windows denemeleri açık. Alıntı önizlemesini klavyeyle kullanılabilir hâle getir. Yalnızca açık istekle, etkin arama sonucunun geçtiği tek kaynak satırını önizle. 500 karakter sınırını koru. Arama değiştiğinde eski alıntıyı temizle. Pano, kayıt, ağ ve komut çalıştırma ekleme.

## 22 Aralık 2026 · 0.57.0-rc.42

C aşamasında yerel satır ve sözcük sayımı hazır. Fiziksel ses ve Windows denemeleri açık. Açık TXT içinden kullanıcının seçtiği kısa bölümü yalnızca açık istekle salt okunur alıntı önizlemesine al. Boş, belge dışı veya süresi geçmiş seçimleri reddet. Dosya değişimi, sekmenin gizlenmesi ve iptalde temizle. Komut çalıştırma, kayıt, pano ve ağ erişimi ekleme.

## 22 Aralık 2026 · 0.57.0-rc.41

C aşamasında uzun komşu satırların arama konumunu gizlemesi giderildi. Fiziksel ses ve Windows denemeleri açık. Açık TXT belgesinde yalnızca yerel olarak satır ve sözcük sayısını göster. CRLF ve boş satırları, Türkçe karakterleri, sekmeleri ve seçim değişiminde temizliği sına. Dosyayı tekrar okuma ve istatistikleri saklama.

## 22 Aralık 2026 · 0.57.0-rc.40

C aşamasında yerel TXT aramasına numaralı satır kesiti eklendi. Fiziksel ses ve Windows denemeleri açık. Uzun komşu satır nedeniyle etkin satır görünüm dışında kaldığında yalnızca bağlam panelini kaydır. Dar ekranda ileri ve geri gezinirken etkin satır başlangıcı görünsün, arama odağı ve sayfa konumu korunsun. Yeni dosya okuması yapma.

## 22 Aralık 2026 · 0.57.0-rc.39

C aşamasında etkin sonucun özgün satır numarası hazır. Gerçek cihaz ve mikrofon kabulü açık. Açık belgede etkin sonucun çevresini yerel olarak incelemeyi sağla. Yalnız eşleşen satır ile varsa bir önceki ve bir sonraki satırı numaralarıyla göster. İlk ve son satırı, boş satırı ve seçim değişince temizliği sına. Dosyayı yeniden açma, kopyalama, kayıt veya dış gönderim ekleme.

## 22 Aralık 2026 · 0.57.0-rc.38

C aşamasında açık belge üzerinde yerel arama hazır. Fiziksel cihaz ve mikrofon doğrulamaları açık. Bulunan ifadenin özgün belgedeki satır numarasını göster. LF, CRLF, CR ve ekranda kendiliğinden alt satıra kayan uzun metinleri ayır. Dosyayı yeniden açma. Seçim değişince konum da silinsin.

## 22 Aralık 2026 · 0.57.0-rc.37

C aşamasında tek belge seçimi ve yerel okuma bağımsız HTML sayfasına bağlandı. Fiziksel dosya seçimi, cihaz ve mikrofon kabulü açık. Yalnız açık metinde yerel arama ekle. Türkçe İ/i ve I/ı eşleşmelerini, önceki ve sonraki sonucu ve seçim değişince arama izlerinin silinmesini test et. Dosyayı yeniden okuma, kalıcı kayıt veya dış çağrı yapma.

## 22 Aralık 2026 · 0.57.0-rc.36

C aşamasında yapay belge provası tamamlandı. Fiziksel Windows, gerçek model ve mikrofon kontrolleri ayrı tutulur. Ayrı bir yerel provada kullanıcı tarafından açıkça seçilen tek TXT belgesini tarayıcının dosya seçicisiyle oku. Yalnız seçilen dosya nesnesini kullan. Seçim değişirse eski okumayı iptal et. Boyut ve UTF-8 sınırlarını koru. Sentetik dosyalarla dene. Yol, klasör, kalıcı kayıt ve ağ erişimi ekleme.

## 22 Aralık 2026 · 0.57.0-rc.35

B aşamasında A yanıtından sonra B yalnız kendi onaylı sorusunu ve dil kodunu aldı. Gerçek sağlayıcı ve cihaz kabulü açık. C aşamasının ilk bağımsız işi olarak seçili tek UTF-8 metin belgesini yapay dosyayla salt okunur dene. Boyut ve süre sınırı, iptal ve geçersiz kodlama kontrolleri uygula. Belge içindeki emirler işlem veya izin oluşturmasın. Başka dosya, kalıcı hafıza ve sağlayıcı çağrısı olmasın.

## 22 Aralık 2026 · 0.57.0-rc.34

B aşamasında iki yerel sahte alıcı için tek kullanımlık onay ayrıldı. Gerçek sağlayıcı, tarayıcı ve Windows kabulü açık. İki sahte sağlayıcı arasında geçmişin yalıtımını ölç. A ile yapılan örnek konuşmadan sonra B için onay verilen tek sorunun içeriğini doğrudan denetle. B yalnız onaylı soru ve dil kodunu almalı. A yanıtı, geçmiş, profil ve anahtar aktarılmamalı. Gerçek ağa bağlanma.

## 22 Aralık 2026 · 0.57.0-rc.33

B aşamasında tek istek provası yanıt vermeyen sağlayıcıdan ayrılabiliyor. Gerçek model ve Windows kabulü açık. İki sahte sağlayıcıyla alıcı değişimini dene. Önizlemede alıcıyı göster. Onay öncesi alıcı değişirse eski onay iki sağlayıcıya da çağrı yapamasın. Yeni onay yalnız seçilen alıcıya bir çağrı yapsın. Otomatik geçiş veya gerçek ağ bağlantısı kurma.

## 22 Aralık 2026 · 0.57.0-rc.32

B aşamasında Zhilly-PC incelemesinden gelen bekleme hedefi ayrı provada sınandı. Ölçüm sahte sağlayıcının çağrı sayısıdır. Sistem ağ trafiği ölçülmedi. İki Vosk modeli için SHA-256 doğrulaması ve Windows kabulü açık. Yanıt vermeyen sahte sağlayıcıyı sınırlı sürede sonlandır. Sağlayıcı iptali yok saysa bile bekleme bitsin, geç yanıt görünmesin, yeniden deneme kendiliğinden başlamasın ve yeni onaylı istek çalışsın.

## 22 Aralık 2026 · 0.57.0-rc.31

[Yayıncı kayıtları](WAKE-EVALUATION.md#rc31) incelendi. Her iki model de doğrulanamadı. Bağımsız SHA-256 kanıtı gelene kadar gerçek model deneyi bekliyor. Dört referansın aşağıda kaydedilen son revizyonları değişmedi. Zhilly-PC 14618c5 için önceki bağlantı hedefi sırada. B aşamasında sahte sağlayıcıyla bekleme ve uyanma sırasında dışarıya veri gitmediğini otomatik olarak ölç. Açık izin yokken çağrı sayısı sıfır olmalı. Yalnız onaylı tek istekte sahte çağrı bir kez yapılmalı. Gerçek ağ, model ve mikrofon kullanma.

## 22 Aralık 2026 · 0.57.0-rc.30

B aşamasında [arşiv karşılaştırması](WAKE-EVALUATION.md) hazır. Sonraki tek iş, seçilen Türkçe ve İngilizce küçük Vosk modelleri için bağımsız doğrulama kaynağını incelemek. Her modelin tam sürümünü ve yayıncı kanıtını kaydet. Güvenilir SHA-256 bulunamazsa durumu doğrulanamadı olarak bırak. Eksik kanıtla gerçek tanıma başlatma. Model indirme, kurulum ve mikrofon yok. Dört referans proje rc.29 ile aynı revizyonlarda. Fiziksel Windows kabulü açık.

## 22 Aralık 2026 · 0.57.0-rc.29

B aşamasında [Windows klasör ön kontrolü](WAKE-EVALUATION.md) hazır. Sonraki tek iş, isteğe bağlı yerel deneye geçmeden önce seçilen model arşivinin bütünlüğünü güvenilir, bağımsız bir SHA-256 değeriyle doğrulamak. Eksik referansı doğrulanmış sayma. Yapay örneklerde eşleşme, değişiklik ve kesinti durumlarını sına. Arşivi açma, kurulum yapma, mikrofon ve ağ kullanma. Dört referansın revizyonları rc.28 ile aynı. Fiziksel Windows kabulü açık.

## 21 Aralık 2026 · 0.57.0-rc.28

B aşamasında [yapay tanıyıcı süre sınırı ve iptali](WAKE-EVALUATION.md) hazır. Sonraki tek iş, isteğe bağlı yerel Vosk deneyi için kurulum öncesi uygunluk kontrolü. Yalnız açıkça belirtilen konumda dil modeli ve yerel çalışma ortamı eksiklerini bildir. Eksik veya uyuşmayan modelle tanıma başlatma. Yapay klasörlerle sına. Otomatik kurulum, genel disk taraması, mikrofon ve ağ kullanma. Dört referansın revizyonları rc.27 ile aynı. Fiziksel Windows kontrolleri açık.

## 21 Aralık 2026 · 0.57.0-rc.27

B aşamasında [12 yapay WAV örneğinin toplu ölçümü](WAKE-EVALUATION.md) hazır. Sonraki tek iş, yanıt vermeyen yapay tanıyıcı için süre sınırı ve iptal eklemek. Süre dolunca grup puansız bitsin, geç yanıt yok sayılsın ve sonraki koşu etkilenmesin. PCM kopyası temizlensin. Gerçek model, mikrofon ve ağ kullanma. Dört referansın revizyonları rc.26 ile aynı. Fiziksel Windows kontrolleri açık.

## 21 Aralık 2026 · 0.57.0-rc.26

B aşamasında [sahte tanıyıcıya PCM aktarımı](WAKE-EVALUATION.md) hazır. Sonraki tek iş, 12 yapay WAV örneğini sahte tanıyıcı üzerinden mevcut iki dilli ölçüme bağlamak. Geçerli grupta her kimlik bir kez işlensin. Bozuk örnek veya tanıyıcı hatasında eksik puan yayımlanmasın. Gerçek model, mikrofon ve ağ kullanma.

[Zhilly-PC 14618c5](https://github.com/sacriphanius/Zhilly-PC/blob/14618c55a5d162bc8247e80acb0836f8a076d7e9/README.md) belgeleri beklemede bağlantının kapalı tutulmasını ve istekle bağlantıyı tarif ediyor. Gelecekte isteğe bağlı sağlayıcıları denerken beklemede sıfır ağ çağrısı ölç. Uyanma tek başına dışarı veri gönderme izni sağlamasın. Uzak araç çalıştırma eklenmedi. GPLv3 dosyası mevcut. Kod veya varlık alınmadı. Diğer üç referans önceki tabloda kayıtlı revizyonlarda. Fiziksel Windows kontrolleri açık.

## 21 Aralık 2026 · 0.57.0-rc.25

B aşamasında [kısa WAV denetimi](WAKE-EVALUATION.md) hazır. Sonraki tek iş, doğrulanmış WAV verisini bellekte sahte bir tanıyıcıya bağlamak. Geçersiz örnekte çağrı sayısı sıfır, geçerli örnekte bir olmalı. Başlığı aktarma. Tanıyıcı hatasını sessizlik sayma. Gerçek model, mikrofon veya ağ kullanma. Dört referansın revizyonları değişmedi. Gerçek Windows uyku dönüşü ve ses kabulü açık.

## 21 Aralık 2026 · 0.57.0-rc.24

B aşamasında [yapay Vosk sonuçlarının ölçümü](WAKE-EVALUATION.md) eklendi. Sonraki tek iş, çevrimdışı ölçüm öncesinde kısa WAV örneklerinin biçimini bellekte doğrulamak. Yapay PCM 16 kHz, 16 bit, mono örneği kabul et. Kesik veri, tutarsız uzunluk ve yanlış biçimi reddet. Dosya taraması, kurulum, mikrofon ve ağ yok. Dört referansın revizyonları değişmedi. Gerçek Windows uyku dönüşü ve ses kabulü açık.

## 21 Aralık 2026 · 0.57.0-rc.23

B aşamasında [yerel motor karşılaştırması](WAKE-EVALUATION.md) ve metin ölçümü hazır. Sonraki tek iş, Vosk biçimindeki yapay son sonuçları ölçüm aracına bağlamak. Kısmi, bozuk ve mükerrer sonuçlar puanlanmamalı. Geçerli boş sonuç korunmalı. Kurulum, ağ ve mikrofon yok. Dört referansın son revizyonları aşağıdaki karşılaştırma ile aynı. Gerçek Windows uyku dönüşü ve ses kabulü bekliyor.

## 21 Aralık 2026 · 0.57.0-rc.22

B aşamasında sekme değişiminde bekleyen yapay sonuç iptal ediliyor. Sonraki tek iş Windows için yerel Türkçe ve İngilizce uyandırma seçeneklerini karşılaştırmak. Her seçenek için model ve kod lisanslarını, çevrimdışı çalışmayı, kaynak ihtiyacını ve donanımsız test yolunu doğrula. Kanıtı eksik olanı işaretle. Kurulum, mikrofon ve ücretli servis başlatma.

## 21 Aralık 2026 · 0.57.0-rc.21

B aşamasında yinelenen ve geciken yapay tanıma sonuçları ayrıldı. Sonraki tek iş, çevrimdışı uyandırma deneyi için sekme görünürlüğünü sınamak. Sekme gizlendiğinde bekleyen deneme iptal edilmeli. Görünür olunca eski sonuç göstergeyi değiştirmemeli ve yeni deneme açık kullanıcı seçimiyle başlamalı. Mikrofon, komut ve sağlayıcı bağlantısı açma.

## 21 Aralık 2026 · 0.57.0-rc.20

B aşamasında doğrudan seslenme için bağımsız metin deneyi hazır. Sonraki tek iş, çevrimdışı deneye yapay tanıma olayları eklemek. Aynı ifadenin yinelenen son sonucu yalnız bir kez gösterilmeli. İptal veya sıfırlamadan sonra gelen eski sonuç göstergeyi değiştirmemeli. Mikrofon, komut ve sağlayıcı bağlantısı açma.

## 21 Aralık 2026 · 0.57.0-rc.19

Hafızada üzerine yazma onayı seçilen konuşmalara bağlandı. B aşamasında sıradaki tek iş çevrimdışı Jarvis uyandırma deneyi. Önce mevcut tetikleme kodunu incele. Türkçe ve İngilizce yapay girdilerle doğrudan seslenme ile cümle içinde geçen adı ayır. Yalnız deneme göstergesi değişsin. Mikrofon açma, komut yürütme veya sağlayıcı çağrısı yapma. Gerçek akustik tanıma ayrı ölçüm gerektirir.

## 21 Aralık 2026 · 0.57.0-rc.18

Bekleyen hafıza yazımında yetki ve iptal sınandı. Sonraki tek iş, açık hafıza panelinde kullanıcı üzerine yazma onayı verdikten sonra kayıt seçimi değişirse onayın yeni içeriğe taşınıp taşınmadığını sınamak. Değişen kapsam için yeniden açık onay alınmalı, eski kopya korunmalı.

## 21 Aralık 2026 · 0.57.0-rc.17

B aşamasında sohbet hafızasından dönüş denetlendi. Sonraki tek iş, kullanıcı yeni bir şifreli sohbet kaydı oluşturmayı onayladıktan sonra izin değişirse bekleyen yazmayı yapay kayıtla sınamak. Önceki kopya korunmalı, eski panel yazmayı tekrar başlatamamalı. Mevcut depolama denetimlerini incele, çalışan kontrolleri tekrarlama.

## 21 Aralık 2026 · 0.57.0-rc.16

B aşamasında sesli yanıt tekrarında ve parçalar arasında erişim kontrolü eklendi. Sonraki tek iş, şifreli sohbet hafızası açıldıktan sonra profil veya izin değişirse geri yüklenen yanıtın eski panele aktarılıp aktarılmadığını yapay kayıtla sınamak. Yetkisiz içerik görünmemeli, okunmamalı ve sonraki isteğe eklenmemeli. Şifreli kayıt değişmemeli.

## 21 Aralık 2026 · 0.57.0-rc.15

B aşamasında sohbet diktesinin izin denetimi güçlendirildi. Sonraki tek iş, profil veya sohbet izni değiştikten sonra eski yanıtın sesli tekrar oynatılmasını yapay ses motoruyla sınamak. Erişim yoksa yeni okuma başlamamalı, durdurma her zaman kullanılabilmeli.

## 21 Aralık 2026 · 0.57.0-rc.14

B aşamasında zamanlayıcı gecikse de süresi dolan sohbet yanıtları engellendi. Sonraki tek iş dikte sürerken profil veya sohbet izni değişirse geç gelen tanıma sonucunu yapay mikrofonla sınamak. Yetkisi kaybolan oturumda metin görünmemeli, gönderilmemeli ve mikrofon yeniden açılmamalı.

## 21 Aralık 2026 · 0.57.0-rc.13

B aşamasında zamanlayıcı çalıştıktan sonra gelen yanıtlar engellendi. Sonraki tek iş arka plana alınan bir sekmede zamanlayıcı gecikirse 40 saniyeden sonra, fakat zamanlayıcı çalışmadan dönen yanıtı sanal saatle sınamak. Sınırdan hemen önceki geçerli yanıt korunmalı. Süreyi aşan yanıt ekrana, geçmişe veya seslendirmeye ulaşmamalı.

## 21 Aralık 2026 · 0.57.0-rc.12

B aşamasında ana panelin etkin profili ve sohbet izni yanıt dönüşünde yeniden denetleniyor. Sonraki tek inceleme, zaman aşımından sonra iptal sinyalini dikkate almayan bir sağlayıcının geç yanıtı. Sahte sağlayıcı ve sanal saat kullan. Süresi dolan yanıt geçmişe, ekrana veya seslendirmeye girmemeli. Mevcut zaman aşımı ve iptal denetimlerini önce incele. Canlı sağlayıcı ekleme.

## 21 Aralık 2026 · 0.57.0-rc.11

B aşaması başladı. Sahte sağlayıcı ile yanıtın ekrana ve sese aktarılması arasındaki iptal sınırı denetlendi. Sonraki tek inceleme, yanıt beklenirken aktif profil veya sohbet modülü izni geçersiz olursa içeriğin ekrana, seslendirmeye veya sonraki bağlama girip girmediği. Gönderim öncesi yetki testlerini koru. Önce sahte sağlayıcıyla kanıt topla. Yeni sağlayıcı veya ücretli hizmet eklenmedi.

## 21 Aralık 2026 · 0.57.0-rc.10

Özet seçimi sırasında diğer sekme kapanır ve liste değişirse tek ek okuma yapılır. Sonraki adım B aşamasında sesli sohbetin sağlayıcı sınırlarını gözden geçirmek. İlk deneyde sahte sağlayıcı iptalden sonra yanıt döndürürse eski yanıt yeni konuşmaya girmemeli. Mevcut korumaları önce ölç. Fiziksel Windows ve ses denemelerini ayrıca izle.

### Referansların 21 Aralık kontrolü

Aşağıdaki inceleme önceki sürüm tablosunu tamamlar. Güncel ana dal değişiklik özetleri ve Zhilly-PC lisansı kontrol edildi. Kaynak, görsel, bağımlılık veya model aktarılmadı.

| Referans | Güncel gözlem | Jarvis için karar |
|---|---|---|
| [halilozat/jarvis · 7e189de](https://github.com/halilozat/jarvis/commit/7e189de376ad5f59cadc7136da59fe687ea102d4) | Windows kurulum denetimi ve konuşma ile altyazı zamanlaması | Başlatıcı ve konuşma kabulünü ayrı ölç. Windows testini koru. |
| [Zhilly-PC · f02567e](https://github.com/sacriphanius/Zhilly-PC/blob/f02567ebdd727bd76b6e6f440748ef453d33c5ca/LICENSE) | Bu revizyonda GPLv3 dosyası var. Önceki lisans belirsizliği eski revizyona aittir. Sessiz görünüm ve sistem sesi seçenekleri eklenmiş. | Community kendi sessiz dönüş özetini kullanır. Sistem sesi yakalama eklenmedi. |
| [Zhilly · 73ab431](https://github.com/sacriphanius/Zhilly/commit/73ab431b96a2438cf1ae52e70a0fd92d867e8a4d) | Önceki cihaz yetenek tablosu aynı revizyonda | Donanım doğrulamasını yazılım simülasyonundan ayrı tut. |
| [XiaoZhi ESP32 · caf76ef](https://github.com/78/xiaozhi-esp32/commit/caf76ef1b4d2f449da0a525ee3cacde3b103c429) | Katkı ve SRAM inceleme kılavuzu | Gömülü prototip aşamasında bellek bütçesini ölç. Bugün ek cihaz bağımlılığı yok. |

## 21 Aralık 2026 · 0.57.0-rc.9

İki açık panelin dönüşünde yinelenen özetler ele alındı. Fiziksel Windows testi bekliyor. Sonraki tek inceleme, özet hakkını alan sekmenin işlem sırasında kapanması. Diğer sekmenin geçerli olayı kaybetmediğini ve iptal edilen kaydı göstermediğini gerçek tarayıcıda sınamak gerekiyor.

## 21 Aralık 2026 · 0.57.0-rc.8

Sanal saatle geciken olaylar ve provaya dönüş sınandı. Fiziksel uyku doğrulaması açık. Sırada iki sekme aynı anda geri geldiğinde aynı hatırlatıcı için yinelenen uyarı olup olmadığını kontrol etmek var. Mevcut tek uyarı ve kilit testlerini önce incele. Yalnız eksik senaryoyu ekle.

## 21 Aralık 2026 · 0.57.0-rc.7

Seçim beklerken kalan süre görünür. Sonraki inceleme uyku dönüşünde son tarihi geçen bir provanın gecikmiş olaylarla yeniden başlamaması. Önce sanal saatle zamanlayıcı teslimini geciktir. Mevcut koruma yeterliyse yeni bir oturum sistemi ekleme.

## 21 Aralık 2026 · 0.57.0-rc.6

İsteğe bağlı tur geçişi yazılım testlerinden geçti. Gerçek tarayıcı ve Windows kabulü açık. Sırada bekleme sırasında kalan oturum süresini göstermek var. İlk son tarihi kullan, ekran okuyucuya her saniye anons yaptırma, çıkışta zamanlayıcı bırakma. Varsayılan otomatik akışı koru.

## 21 Aralık 2026 · 0.57.0-rc.5

Okuma sonrası tur aralığında yazıya geçiş yerel adayda mevcut. Sonraki tek öncelik, kısa seçim aralığında hızlı tıklama gerektirmeyen isteğe bağlı kullanıcı kontrollü tur geçişini değerlendirmek. Varsayılan akış, görünür durdurma ve toplam süre korunmalı. Fiziksel ses ve gerçek Chrome doğrulaması açık.

## 21 Aralık 2026 · 0.57.0-rc.4

Sesli sohbetin iki modunda başarısız durdurma sonrası kullanıcı kontrolü güçlendirildi. Sonraki küçük adım, üç turlu provada okumanın bittiği an ile sonraki dinleme arasındaki 600 ms boyunca kullanıcı klavyeye geçmek isterse seçimin nasıl korunacağını sınamak. Önceki zaman sınırı ve durdurma kuralları korunacak. Gerçek tarayıcı ve fiziksel ses ayrı ölçülecek.

## 21 Aralık 2026 · 0.57.0-rc.3

W01 kapsamında iptal edilen İş profili onaylarının bekleme süresi ele alındı. Gerçek Chrome doğrulaması açık. Sıradaki bağımsız iş sesli provada söz kesme ile sonradan gelen ses bildiriminin aynı yanıtı yeniden başlatmaması. Mevcut okuma kesme ve klavyeye geçme kontrollerini koru.

## 21 Aralık 2026 · 0.57.0-rc.2

W01 için ana panelde onay işlemleri ve eşit revizyonlu liste değişimi yapay verilerle sınandı. Sıradaki yazılım kontrolü, yazma kilidi beklerken aynı taslağın iptal edilmesi ve başka bir taslağın açılması. Chrome ve Windows kabulü ayrı tutulacak.

## 21 Aralık 2026 · 0.57.0-rc.1

Onay beklerken kesinti sonrası yalnız yazıya dönüş aday kopyada uygulandı. Sırada iki dilde Chrome akışını çalıştırma ve W01 için yapay verilerle kayıt güvenliği kontrolü var. Windows W03, fiziksel üç tur, uyku dönüşü ve iki sekmeli uyarı ayrı takip edilecek. Donanım ve özel bağlayıcılar kapsam dışında.

16 Aralık 2026 · [Başlangıç / Baseline v0.39.0](https://github.com/sbbilgili/jarvis-community/tree/7327132aff500846777fb63465ade4165780061b)

Bu sıra bir geliştirme planıdır. Yayınlanmış davranış için [sürüm notlarını](CHANGELOG.md) ve [cihaz testlerini](VOICE-CHECK.md) kontrol et. Her aşamayı ayrı, doğrulanabilir değişiklikler halinde ele alıyoruz. Windows ilk hedef. Komutlar ve onay kuralları işletim sistemi sürücülerinden ayrı kalacak.

| Sıra | Hedef | Sonraki adıma geçiş ölçütü |
| --- | --- | --- |
| v0.39.0 | İş panelinde mevcut hatırlatıcının saatini düzenle. | Kimlik, görevler ve yedek biçimi korunur. İptal, eski taslak, ikinci sekme, geri alma ve yeni zamanda tekrar uyarı sınanır. |
| A · v0.40.0 | Önce ücretsiz ses denemesinde sınırlı takip oturumu ve görünür durdurma. | Varsayılan tek tur korunur. Onay beklerken dinleme olmaz. İzin kaybı, sekme değişimi, süre aşımı ve durdurma sonrasında gecikmiş ses olayları yok sayılır. Gerçek Windows mikrofon ve hoparlör sonuçları ayrı kaydedilir. |
| A · v0.41.0 | Saati değişmiş hatırlatıcıları eski yedekle karşılaştır. | Mevcut saat korunur. İkinci saat açık seçim gerektirir. v1–v6, iptal, yanlış alan, kısmi kurtarma ve yeniden yedekleme sınanır. |
| A · v0.42.0 | Provanın hangi turda ve hangi aşamada durduğunu göster. | İsteğe bağlı, cihazda kalan süre raporu. Geç gelen tanıma kapanışı, izin kaybı, ağ kesintisi ve okuma sınırı yapay olaylarla sınanır. |
| A · v0.43.0 | Ana panelde gecikmiş hatırlatıcıları güncel alandan denetle. | Aynı anda gelenleri grupla. Başka sekmede kaldırılan veya ertelenen kaydı eski saatte duyurma. Onay ekranını ve dinlemeyi kesme. |
| A · v0.44.0 | Uzun listelerde zamanı gelen ve yaklaşan hatırlatıcıları ayır. | Tek zaman değişiminde diğer satırlar korunur. Filtreler yalnızca görünümü etkiler. Saat düzeltmesi, klavye, salt okunur profil ve çevrimdışı dönüş sınanır. |
| A · v0.45.0 | Üç turlu provada yarım kalan ikinci veya üçüncü girişe bir kez dön. | Yeni kullanıcı onayı, ilk 60 saniyenin kalan süresi ve eski olayların reddi. Mikrofonsuz kesinti örneği ile gerçek cihaz testini ayır. |
| A · v0.46.0 | İkinci veya üçüncü giriş aksadığında aynı yerel derse klavyeyle devam et. | Yarım metni at. Eski oturumu kapat. İzin kaybından sonra yazı ile devam edebilmek, ses için yeni izin ve onay, tek süre ve tekrar etmeyen yanıtlar sınanır. |
| Panel · v0.47.0 | Yalnız çağrılan hatırlatıcı düğmesini işaretle. | Yazılı komutta odak, seçili filtre, bekleyen onay ve uyarılar korunur. Esc veya süre sonu işareti kaldırır. |
| Panel · v0.48.0 | Gösterilen hatırlatıcı filtresini ayrı bir yazılı istekle seç. | Tek kullanım, süre, profil, görünür hedef ve güncel liste doğrulanır. Seçim sonrası görünen satırlar kontrol edilir. |
| Panel · v0.49.0 | İşareti düzelt ve eski seçimi geçersiz kıl. | Yeni hedef yalnızca gösterilir. Eski süre sonu, geç uygulama ve çift gönderim filtreyi değiştirmemeli. |
| Panel · v0.50.0 | Filtre turunu elle devral, doğrulamadan sonra sürdür veya kapat. | Duraklama, açık devam, süre sonu, elle seçim, izin kaybı, eski olay ve yinelenen işlem sınanır. |
| A · v0.51.0 | Gecikmiş kayıt yeni uyarıyı susturmasın. | Dönüşte sessiz kal. Normal kontrolde ses için yalnız yeni aralığı kullan. İki sekmede değişen, ertelenen ve kaldırılan kayıtları gecikmiş olaylarla sına. |
| A · v0.52.0 | Yerel ses geciktiğinde metni koru. | Ses listesinin geç gelmesi, uyarının tekrarlanmaması, kayıt sonrası okuma hatası, başlangıç süresi ve eski olaylar sınanır. |
| A · v0.53.0 | Yanıt ekranda kaldıysa okuma hatasından sonra sonraki ifadeyi yaz. | Bir kez devam et. Ses hatası ve ekranda kalmış metni ayrı say. Eski olay, son tur, durdurma, izin ve 60 saniye sınırını sına. |
| A · v0.54.0 | Ses çıkışı beklenirken başlangıç bildirimini ayırt et. | İki mikrofonsuz örnek, ilk geçerli başlangıç, yinelenen ve geç olay, birkaç parçaya bölünmüş yanıt, kullanıcı durdurması ve süre sonu. |
| A · v0.55.0 | Okumayı bırak ve sonraki ifadeyi yaz. | Yalnız görünür ilk iki yanıt. Aynı süre, tek iptal isteği, geç bildirimlerin reddi, kalan turlarda kapalı mikrofon ve tam çıkış. |
| A · v0.56.0 | Bağlantı kaybında yazıyı koru. | Bekleyen tanımayı ve eski izin yanıtını at. Tekrar bağlanınca otomatik işlem başlatma. Geçişten önce ve sonra kesintiyi ayır. |
| A · Sırada | Windows üzerinde üç tur, izin kaybı ve okuma bitişini [süre raporuyla](VOICE-CHECK.md) doğrula. | Mikrofon, hoparlör ve kulaklık ayrı denenir. Yalnızca test sonucuna göre serbest konuşma kapsamını genişlet. |
| B | Konuşma tanıma, model ve seslendirmeyi ayrı seç. Yerel uyandırmayı daha sonra dene. | Sahte sağlayıcı ve çevrimdışı başlangıç testleri geçer. Kullanıcı kabulü olmadan buluta geçiş yapılmaz. Model lisansı, yanlış uyanma, yankı ve kaynak kullanımı gerçek cihazda ölçülür. |
| C | İlk araç yalnızca kullanıcı tarafından seçilmiş bir belgeyi okur. Ardından yerel tercihler, araştırma ve salt okunur sistem özeti. | Boyut ve süre sınırı, iptal, şema doğrulaması, içerik ile komut ayrımı ve izin kapsamı test edilir. MCP bir bağlantı seçeneği olarak değerlendirilir. |
| D | Tek pencere veya tek kamera karesi için yerel okuma ve OCR. | Kullanıcı her kaynağı seçer. Önizleme iptalinde kaynak bırakılır. Görüntü saklama, harici gönderim ve otomatik tıklama varsayılan olarak kapalıdır. |
| E | İzinli bir Windows deneme uygulamasında sınırlı eylem. | Hedef ve odak tekrar doğrulanır. Kritik işlemler ayrı insan onayına bağlıdır. İptal ve acil durdurma sınanır. Serbest kabuk komutu sunulmaz. |
| F | Yerel örnek istemcilerden sonra cihaz kimliği ve yetki tasarımı. | Bağlantı kopması, yanlış alan, iptal edilmiş cihaz, eski onay ve mükerrer uyarı senaryoları geçer. Hesap ve işletme sınırı sunucuda doğrulanmadan ağ köprüsü açılmaz. |
| G | Donanım denemeleri. | İmzalı güncelleme, kurtarma, güç ve yankı ölçümü, fiziksel durdurma ve bileşen lisansları doğrulanır. |

[Ses ve donanım kararları / Voice and device design](DEVICES.md) · Windows önceliği korunur. Mobil istemci ve fiziksel cihazlar aynı görev ve izin kurallarını kullanacak. Donanım denemeleri bir ürün veya tarih taahhüdü oluşturmaz.

### Teknik referans / Technical reference

[Zhilly-PC · 87f62fa](https://github.com/sacriphanius/Zhilly-PC/tree/87f62fa7b692df20e27fc37b66f03c5f870cdaff) was reviewed as a Linux design reference. Useful questions came from its [voice state transitions](https://github.com/sacriphanius/Zhilly-PC/blob/87f62fa7b692df20e27fc37b66f03c5f870cdaff/src/state_machine.py) and [tool registry](https://github.com/sacriphanius/Zhilly-PC/blob/87f62fa7b692df20e27fc37b66f03c5f870cdaff/src/mcp/registry.py). At this revision we could not verify a redistribution license. No source, models or artwork were imported. No dependency on its services is planned.

### 15 Aralık 2026 · Referans güncellemesi

Üç referansın [önceki incelemedeki](DEVICES.md) kaynak sürümü değişmedi. XiaoZhi’nin [ES8389 ses değişikliği](https://github.com/78/xiaozhi-esp32/blob/8b51b123bcbc4bd7877f5fcab326fb774bff4f78/main/audio/codecs/es8389_audio_codec.cc) yankı işleme için isteğe bağlı ikinci kanal sunuyor. [Cihaz ayarları](https://github.com/78/xiaozhi-esp32/blob/8b51b123bcbc4bd7877f5fcab326fb774bff4f78/main/boards/common/portal_settings.cc) gruplara ayrılmış. Donanıma özgü işlevi masaüstünde varsayma. Ses, uyku ve güncelleme seçeneklerini bağımsız doğrula.

Önce A aşamasında düşük ve normal seste hoparlör ile kulaklığı karşılaştır. Durdurma sonrası gelen eski yanıt yeni turu açmamalı. B aşamasında uzun bekleme sonrası uyandırmayı ölç. F aşamasında ilk bağlantı yanıtı gelmezse sınırlı yeniden denemeyi ve eski oturum mesajının reddini simüle et. Bunlar referans projenin [#2251](https://github.com/78/xiaozhi-esp32/issues/2251), [#2469](https://github.com/78/xiaozhi-esp32/issues/2469), [#2509](https://github.com/78/xiaozhi-esp32/issues/2509) ve [#2516](https://github.com/78/xiaozhi-esp32/issues/2516) bildirimlerinden türetilen deneme koşullarıdır. Community üzerinde gözlenen bir hata anlamına gelmez.

### v0.42.0 · Ölçüm kararı

Dört referansın incelenen kaynak sürümleri v0.41.0 değerlendirmesinden bu yana değişmedi. Özellikle kaydın durmasından sonra gelen veriyi ele alan [XiaoZhi #2469](https://github.com/78/xiaozhi-esp32/issues/2469) için Community testimizde kesin sonuçtan sonra kapanış olayını geciktiriyoruz. Geç gelen olay yeni oturuma giremez. Bu test tarayıcı olaylarına yöneliktir. Aygıtın ses tamponunu ölçmez. Üçüncü tur açılmıyorsa önce giriş başlangıcı, sonuç, kapanış ve okuma sürelerini ayır. Kullanıcı hareketi gereksinimini otomatik tekrar ile aşmaya çalışma.

### v0.43.0 · Hatırlatıcılar ve geri dönüş

15 Aralık kontrolünde [dört kaynak](DEVICES.md) v0.42.0 incelemesindeki sürümlerdeydi. [XiaoZhi bildirim sözleşmesinde](https://github.com/78/xiaozhi-esp32/blob/8b51b123bcbc4bd7877f5fcab326fb774bff4f78/docs/notify.md#L31) gönderim ile alıcının teslim teyidi ayrı konular. Community'de ekranda gösterilmeyi kullanıcı onayı saymıyoruz. Bir uyarı görev tamamlamaz ve kaydı silmez.

| Konu | Community v0.42.0 | Referans ve tercih | Doğrulama |
| --- | --- | --- | --- |
| Geç gelen olay | Son başlık öncekini örtüyordu. | Zhilly-PC durum geçişlerinden hareketle meşgulken bekle, dönüşte kayıtları tekrar oku. | Sahte saat, görünürlük ve iki dilde tarayıcı testi. |
| Çakışan uyarılar | Her sekme kendi uyarısını seslendirebiliyordu. | Sekme odağını kullan. Zhilly ve XiaoZhi için düşünülen cihaz eşlemesini tarayıcıya ekleme. | Arka planda ses yok. Fiziksel Windows uykusu ayrı sınanacak. |
| İşlem yetkisi | Yerel taslak ve onay var. | halilozat/jarvis gibi geniş araç kümelerinden önce salt okunur sınırı koru. | Canlı veriyi değiştirmeden dene. |

Sıradaki karar için Windows üzerinde iki sekmeyi ve uyku dönüşünü dene. Üç turlu ses doğrulamasını da açık tut. Yinelenen uyarı sürerse yalnızca açık sekmeler arasında, başlık aktarmadan ve kalıcı iz bırakmadan teslim eşgüdümünü değerlendir. F aşamasına kadar uzaktan bildirim veya cihaz protokolü ekleme.

### v0.44.0 · Liste ve uyarı sınırları

v0.43.0'da 1.000 örnek kayıttan birinin zamanı geldiğinde ana panel 1.000 satırı yeniden kuruyordu. Değişmeyen kayıtlarda eski düğmeleri ve klavye odağını koru. Uzun listelerde hem ilk açılış hem zaman geçişi için tarayıcıda satır değişimlerini ölç. Donanım hızına bağlı sabit bir süre eşiğini test koşulu yapma.

15 Aralık'ta dört referansın kaynak sürümleri v0.43.0 değerlendirmesiyle aynıydı. [Cihaz ve ses planındaki](DEVICES.md) kaynak kullanımı hedefini önce masaüstünde uygula. Görünüm seçimi bir bildirimi teslim edilmiş saymamalı. Bu ayrım ileride mobil istemcilerde de korunmalı.

Sırada fiziksel Windows uyku dönüşü ve üç turlu ses denemesi var. Tarayıcıda gerçek listelerle ölçüm için kişisel kayıt göndermeden yalnızca satır sayısı ve süreleri paylaş. Yeni arka plan servisi veya cihaz protokolü gerekmiyor.

### v0.45.0 · Kesintiden sonra kullanıcı kararı

v0.44.0 denemesinde üçüncü tanımanın kapanışı gelmediğinde 18 saniyelik sınır girdiyi güvenle bıraktı. Tekrar başlatmak ilk iki örnek yanıtı da siliyordu. Kararımız, ilk 60 saniye içinde kalan örnekleri bir defa yeniden denemek. Hiçbir yanıt tamamlanmadıysa baştan başla. Görev paneli, serbest konuşma ve harici araçlar bu kapsamda yer almıyor.

15 Aralık kontrolünde dört [teknik referansın](DEVICES.md) kaynak sürümleri aynıydı. [XiaoZhi #2469](https://github.com/78/xiaozhi-esp32/issues/2469) ile ilişkili gecikmiş olay senaryosunu farklı oturumlar arasına genişlet. Önceki sonucun veya geç bir kapanışın yeni girdiye dönüşemediğini doğrula. Bu, harici cihazın ses tamponunu test etmez.

Sıradaki ölçüm Windows üzerinde sessizlik, tarayıcı izinleri, kulaklık ve hoparlörle yapılmalı. Sonuç olmadan genel komutlara otomatik dinleme ekleme. Sesli görüşme sağlayıcılarının giriş, yanıt ve iptal sınırlarını ayrı tut.

### v0.46.0 · Ses ve yazı arasında geçiş

v0.45.0 üzerinde ikinci girişte izin kaybını taklit ettik. Eski sonuç doğru biçimde atıldı. Önceki örnek duruyordu ancak kalan ifadeyi yazma yolu yoktu. Öncelik, mevcut ders ve zaman sınırını koruyarak bu boşluğu kapatmak. Bekleyen Windows kontrolleri üç turda mikrofon, kulaklık ve hoparlör davranışı, gerçek uykudan dönüş ve iki açık sekmede yinelenen sesler. Otomatik denetimler bu saha kontrollerini kapatmaz.

15 Aralık 2026 kontrolünde [dört teknik referansın](DEVICES.md) kaynakları değişmedi. [Skydive tanıtımı](https://openai.com/index/meet-skydive/) ve [kullanım rehberi](https://learn.chatgpt.com/docs/features/skydive) ek bir deneyim referansı. Yazı ve ses arasında bağlamı koruma, ekranda açıklama ve kullanıcı yön değiştirdiğinde durma ilkelerini değerlendiriyoruz. Jarvis için bir model, sürekli görüntü aktarımı, ücretli hizmet veya başka bir ürünün hız hedefi gerekmiyor.

| Aşama | Kapsam ve kabul deneyi | Durum |
| --- | --- | --- |
| A · 5 | İkinci girişte izin kaybı, yazıyla devam, üçüncü turda izinle yeni giriş, eski sonuçları ve iptal edilmiş denemeleri reddetme. | Otomatik TR/EN testleri. Fiziksel doğrulama bekliyor. |
| Panel · 1 | İlk ekran adımı yalnız **Göster**. Tümü seçiliyken “Yaklaşan hatırlatıcıların düğmesini göster” komutuyla mevcut düğmeyi geçici vurgula ve açıkla. Esc ile kaldır. Tıklama, odak, filtre, kayıt veya uyarı değişmesin. Fareyi engelleme. | v0.47.0 · Yazılı komut ve otomatik testler. Windows kullanıcı denemesi açık. Ekran kaydı, mikrofon, masaüstü izni veya dış hizmet gerektirmez. |
| Panel · 2 | Ayrı bir adımda **Şimdi uygula**. Güncel yetki, aynı anlamsal hedef ve görünürlüğü doğrula. Yalnızca görünümü değiştir, sonucu oku. Kaybolan veya belirsiz hedefte dur. Kritik işlemler için hedef ve sonucu gösterip ayrıca onay iste. | v0.48.0 · Yalnız üç filtre için yazılı uygulama ve otomatik testler. Windows kullanıcı denemesi açık. |
| Panel · 3 | “Vazgeç, sadece Zamanı gelen düğmesini göster” ile önceki adım ve onayları geçersiz kıl. Geç yanıt eski filtreyi seçmesin. | v0.49.0 · Ana panelde yazılı, yalnızca gösteren düzeltme. Otomatik testler eklendi. Windows kullanıcı denemesi açık. |
| Panel · 4 | Fare veya klavye devralınca duraklat. Açık **Devam et** ve hedef doğrulaması olmadan sürdürme. **Durdur** ile kuyruğu, dinlemeyi ve görüntü erişimini kapat. Bitmiş ve durdurulamamış adımları bildir. | v0.50.0 · Yalnız yerel filtre turu ve yazılı komutlar. Gerçek Windows denemesi açık. Bu tur dinleme, görüntü veya harici işlem başlatmıyor. |

Yanlış hedef, durdurma sonrası yeni eylem ve yinelenen eylem sayıları her uygulanmış senaryoda ayrı ölçülecek. Hedef her biri için sıfır. Daha sonra başka uygulamalar için yalnız seçilen pencerede, izin süresince önce Windows erişilebilirlik öğelerini kullan. Gerekirse açık göstergeli görüntü, izin kaybında kesme ve ham görüntüsüz günlük şartlarını sına. Ekrandaki metin komut veya onay değildir.

The first panel guide in v0.47.0 only highlights an existing reminder filter. It must preserve focus, click behavior, selection, alerts and data. In v0.48.0 an explicit second typed command can select that filter once. In v0.49.0 a correction revokes the previous request and marks one replacement without authorizing any selection. In v0.50.0 the opt-in reminder tour pauses on manual input. Continue is explicit, Stop discards pending steps. The current exercise stays local and isolated from desktop actions.

### v0.47.0 · Panel sınırları

Dört kaynak sürümü ve lisans kontrolünde önceki değerlendirmeyi değiştirecek bir fark bulunmadı. Panelin kendi düğme kimlikleri yeterli. Görüntü işleme veya masaüstü izni gerekmiyor. Sonraki ekran adımından önce işaretleme sona erince geriye verilebilecek bir onay ya da çalıştırılabilecek bir komut kalmadığını doğrula. Uygulama aşamasında görünürlük, profil değişimi, kapanan hedef ve çift gönderim için ayrı testler gerekecek.

Windows üzerinde üç tur, uyku dönüşü ve iki sekmede ses kontrolleri açık. Önceki yazılı görev ve sayfa yenileme denemesi yeni panel davranışını doğrulamaz.

### v0.48.0 · Yalnız filtre seçimi

[Dört teknik referansın](DEVICES.md) kaynak sürümleri v0.47.0 kontrolünden beri değişmedi. Gösterilen düğme ile eylem isteğini ayırıyoruz. Gösterme tek başına işlem yetkisi vermez. Uygulama yalnız aynı açık paneldeki görünüm için geçerlidir. İzin veya kayıt değişirse, süre dolarsa ya da hedef belirsizleşirse yeniden gösterme gerekir. Profil sınırı, uyarı ve veri kaydı korunur.

Sıradaki panel deneyinde önceki hedefi iptal eden ve yalnızca yeni hedefi gösteren düzeltmeyi incele. Gerçek mikrofonla üç tur, fiziksel uyku dönüşü ve iki sekmede ses tekrarları açık. Bu gözlemler olmadan sesli eylem veya sürekli dinleme başlatma.

### v0.49.0 · Yalnızca yeni hedefi göster

[Dört teknik referansın](DEVICES.md) incelenen kaynak sürümleri değişmedi. Önceki deneyde yalnızca normal gösterimden sonra açık bir ikinci komutla seçim yapılabiliyordu. Düzeltme için önce eski isteği geçersiz kıl. Yalnız gösterilmesi istenen hedefi seçim komutuna bağlama. İlgisiz bir görev taslağını koru. Gecikmiş olayları ve aynı zamanlayıcı numarasının yeniden kullanılmasını denetle.

v0.49.0 sonrasında planlanan panel adımı, kullanıcı devraldığında duraklama ve açık kararla sürdürme. Bu adımı gerçek bir bekleyen işlem gerektiren deneme ile sınırla. Uygulama bugün eşzamanlı çalışır. Gelecekteki bir otomasyon için kalıcı kuyruk veya bilgisayar erişimi ekleme. Windows üzerinde gerçek üç tur, uyku dönüşü ve iki sekmede ses denemeleri açık.

### v0.50.0 · Denetimi kullanıcıya bırak

Üç düğmeyi altışar saniye tanıtan yerel tur, bekleyen adımı olan ilk panel deneyidir. Kullanıcı devralınca zamanlayıcı geçersiz olur. Hareketsizlik devam izni sayılmaz. Devam et komutunda yetkiyi, veriyi, seçili görünümü ve düğmeleri yeniden doğrula. Durdur komutu ilerlemeyi bildirir ve kalan adımları iptal eder. Bir dakikalık süre ilk başlangıca bağlıdır. Tur hiçbir filtreyi uygulamaz, cihaz veya masaüstü erişimi açmaz.

[Dört teknik referansın](DEVICES.md) kaynak sürümleri bu incelemede değişmedi. Önce Windows üzerinde filtre turunu ve açık [ses denemelerini](VOICE-CHECK.md) doğrula. Uyku dönüşü, farklı zamanlarda odaklanan iki sekmede sesli tekrar ve izin kaybı açık. v0.50.0 sonrasında planlanan deney, sekmelerden biri geç uyandığında aynı uyarının tekrar okunup okunmadığını ölçmek. Bulguyu görmeden yeni veri deposu veya arka plan hizmeti ekleme.

### v0.51.0 · Birlikte gelen uyarılar

İki sayfa ve geciktirilmiş depolama bildirimiyle güncel listeyi doğrula. Silinen kaydı okuma. Ertelenen kaydı yalnız yeni zamanında değerlendir. Son kontrol anında veya daha önce zamanı gelmiş kaydı sonraki sesli özete taşıma. Ekran ve okuma aynı sıralı kayıtlardan ayrı özetler üretir. Yeni bir veri deposu, cihaz bağlantısı veya arka plan hizmeti eklenmedi.

[Dört teknik referansın](DEVICES.md) incelenen sürümleri aynı kaldı. Gerçek Windows uykusu, iki sekmede fiziksel ses ve üç turlu konuşma açık. Sonraki yazılım deneyi, yerel ses geç yüklenirse veya okuma başlayamazsa metin ve kullanıcı denetiminin korunmasını sınamak. Gerçek cihaz verileri gelmeden otomatik tekrar ya da bulut hizmetine geçiş ekleme.

### v0.52.0 · Ses çıkışı ve yazılı sonuç

Ana panel bir görev kaydını tamamladıktan sonra oluşan okuma hatasını kaydetme hatası olarak göstermemeli. Yerel ses seçimi sohbetle aynı dil kuralını kullanır. Ses geç yüklenince önceki mesajı saklayıp sonradan okumaz. Kullanıcı yeniden seçer. Beş saniyelik sınır yalnızca başlama sinyalini bekler. Aktif konuşmayı beşinci saniyede kesmez.

[Dört referansın](DEVICES.md) kaynak sürümleri değişmedi. Windows’ta [sesli yanıtlar](PILOT.md), üç tur, izin kaybı, iki sekme ve uykudan dönüş henüz doğrulanmadı. Sıradaki yazılım deneyi, konuşma provasında ikinci turda yerel çıkış kesilince son yazılı yanıtın ve durdurma kararının korunmasını ölçmek. Önce mevcut senaryoları karşılaştır. Geç bitiş olayı, kendiliğinden mikrofon açılması ve tekrar sayısını izle. Kullanıcı istemeden otomatik yeniden deneme veya servis değişimi ekleme.

### v0.53.0 · Okuma kesintisi ve sonraki tur

Ana panelin çıkış denetimiyle üç turlu provanın zamanlaması ayrıdır. Prova önce yazılı yanıtı gösterir. Sayfa metni tuttuğunu doğruladığında okuma hatasından sonra yalnızca bir sonraki ifade için yazılı devam sunulur. Aynı anda yeni mikrofon oturumu başlatılmaz. [Mikrofonsuz deneme](PILOT.md) ikinci çıkışın kesilmesini canlandırır.

[Dört referansın](DEVICES.md) kaynak sürümleri değişmedi. Windows’ta gerçek üç tur, yerel ses, iki sekme ve uyku dönüşü bekliyor. Sıradaki yazılım deneyi, konuşma motoru hiçbir hata veya bitiş sinyali vermediğinde hangi aşamada beklenildiğini ayırt etmek. Bugünkü 60 saniye sınırı ve geç olayların reddi korunmalı. Gerçek gecikme ölçülmeden etkin okumayı kısa bir süreyle kesme veya otomatik mikrofon açma.

### v0.54.0 · Ses çıkışını gözlemleme

[Ses kontrolü](VOICE-CHECK.md) artık [başlangıç](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/start_event) bildirimini [bitişten](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/end_event) ayrı izler. Tek bir parçanın başlaması, yanıtın tamamlandığını veya duyulduğunu kanıtlamaz. Uzun yanıtı kesen ek bir süre sınırı konmadı. İlk 60 saniyelik oturum ve izin kuralları korunuyor. [Dört referansın](DEVICES.md) kaynak sürümleri değişmedi.

Windows’ta üç tur, kulaklık ve hoparlör, izin kaybı, iki sekme ve uykudan dönüş açık. Sonraki küçük deney, kullanıcı yalnız okumayı sonlandırdığında görünür yanıtı koruyup sonraki ifadeyi yazma seçeneğini değerlendirecek. **Durdur** ve Esc tam çıkış olarak kalmalı. Ses iptali doğrulanmadan mikrofon açılmamalı.

### v0.55.0 · Okumadan yazıya geçiş

[Üç turlu provada](PILOT.md) kullanıcı sürmekte olan okumayı bırakabilir. Bu seçimden sonra aynı provada mikrofon açılmaz. [Ses iptali](VOICE-CHECK.md) bir tarayıcı isteğidir. Fiziksel ses ayrı gözlemlenir. Bir ses kuyruğundaki geç bildirimlerin yeni bir işlem başlatmaması kuralını [cihaz tasarımında](DEVICES.md) da koru. Dört teknik referansın kaynak sürümleri değişmedi.

Gerçek Windows mikrofonu, hoparlörü, kulaklığı, iki sekmede uyarı ve uykudan dönüş hâlâ doğrulama bekliyor. Sonraki küçük deney, bağlantının yazıya geçişten hemen önce veya sonra kesilmesi. Başlamış yerel yazılı devam korunmalı. Giriş izni, çevrimdışı kalma ve sayfanın gizlenmesi birbirinden ayrılmalı. Bağlantı geri gelince otomatik dinleme veya tekrar olmamalı.

### v0.56.0 · Kesinti sırasında yazıya devam

[İkinci tur örneği](PILOT.md) bekleyen tanıma sonucu ile kullanıcının kendi yazdığı taslağı ayrı ele alır. Yazıda bekleyen bir mikrofon izin kontrolü bağlantı kesildiğinde geçersiz olur. Yeni bir ağ olayı tek başına onay veya işlem başlatmaz. [Tarayıcının bağlantı göstergesi](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine) ve [çevrimiçi bildirimi](https://developer.mozilla.org/en-US/docs/Web/API/Window/online_event) belirli bir sağlayıcıya erişimi doğrulamaz.

[Dört teknik referansın](DEVICES.md) kaynak sürümleri değişmedi. XiaoZhi’deki [geç ses bildirimi](https://github.com/78/xiaozhi-esp32/issues/2469) için benimsediğimiz eski olayları reddetme kuralını izin kontrolünde de sınadık. [Windows cihaz denemesinde](VOICE-CHECK.md) mikrofona geçiş, hoparlör ve kulaklık, iki sekmede uyarı ile uyku dönüşü açık kalıyor.

16 Aralık planı, mikrofona dönüş onayı ekrandayken bağlantı veya izin kaybolursa eski onayı reddetmek ve kullanıcı isterse güvenli yazılı devam olanağını değerlendirmek. İptal, gizlenme ve süre sonu kesin çıkış olarak korunmalı. Onay anından sonra sayfa yenilenirse yarım metin geri yüklenmemeli.

### Contributor priorities

Reversible reminder edits shipped in v0.39.0. Start with the isolated three-turn exercise in v0.40.0. Keep single-turn input as the default. Test stop, timeouts, late callbacks, permission loss and background tabs with a fake voice provider first. Measure real microphone behavior, speaker feedback and idle resource use on Windows separately. Then evaluate offline wake detection and interchangeable providers.

Keep tool access read-only at first. Treat content from files, web pages and images as untrusted data. A model cannot approve its own request. Limit future actions to a specific target and reviewed inputs, cancel on state changes and keep sensitive content out of diagnostic logs. Local profiles cannot provide tenant authentication. Use synthetic data in public tests. Private connectors and production data stay outside Community.
