# Mikrofon testi / Microphone test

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

1. Önceki Community sürümü açıksa yalnızca onun terminalinde **Ctrl+C** ile durdur. Yeni paketi ayrı bir klasöre ayıkla. **BASLAT.cmd** dosyasını aç ve terminali açık tut. Node.js 20 veya üstüyle [yerel panel](http://127.0.0.1:48321/) açılır. Sağ altta **v0.10.0** yazdığını kontrol et.
2. **TR** seç. Onay bekleyen bir değişiklik varsa önce sonuçlandır. Komut kutusunun üstündeki **Mikrofon testi** düğmesine bas. Sadece bu pencereyi açmak mikrofonu çalıştırmaz.
3. Tarayıcın sesi bir tanıma hizmetine gönderebilir. Özel bilgi söyleme. Bunu kabul ediyorsan **Mikrofonu başlat** düğmesine bas ve istenirse izin ver. Test için API anahtarı gerekmez.
4. **Şimdi konuşabilirsin** yazısını bekle ve vurgulanan komutu söyle. Her yeni adımda düğmeye tekrar bas. Arada F5 yapma.

| Adım | Komut | Testte beklenen |
| --- | --- | --- |
| 1 | Saat kaç? | 1/3 |
| 2 | Görevlerimi göster | 2/3 |
| 3 | Kaç görevim kaldı? | 3/3 |

**3/3**, üç komutun da tanındığını gösterir. Test görev listesini açmaz, komutları çalıştırmaz ve sonuçları yalnızca test süresince bellekte tutar. İndirdiğin rapor cihazında kalır. Ses çıkışını da denemek için pencereyi kapat. Ana panelde hoparlörü açıp ortadaki mikrofonla “Saat kaç?” de. Bu işlem ayrı bir mikrofon onayı isteyebilir. Cihazda uygun yerel ses yoksa yazılı yanıt devam eder.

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

### Check speech recognition separately

Extract to a new folder and stop any older Community server on the same port. Run **BASLAT.cmd** with Node 20+, keep the terminal open and check **v0.10.0** at [the local panel](http://127.0.0.1:48321/). Choose **EN** and finish any pending edit. Select **Microphone test** above the command box.

Your browser may send audio to its speech provider. Avoid sensitive details. To opt in, choose **Start microphone**. Wait for **Speak now.** and say the highlighted phrase. Press the button for each step without refreshing.

1. What time is it?
2. List my tasks
3. How many tasks are left?

**3/3** means all three intents were recognized. The test does not run commands or read your tasks. It does not check speaker output. For a separate speaker check, close the test, enable the speaker and ask for the time using the main microphone. It may ask for consent again.

Follow the prompt on errors. Retry the same step without refreshing. If reporting a problem, give only the result line, version and browser. Never include private tasks, credentials or recordings.

An **ambiguous** result means the recognizer returned conflicting interpretations or multiple command fragments. Retry with one phrase. The panel retains a pending draft. Some browsers return only one result. Always review IDs and titles before confirming. Typing into the command box stops recognition. Test cancellation with a sample draft.
