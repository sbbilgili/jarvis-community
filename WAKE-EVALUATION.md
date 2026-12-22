# Çevrimdışı uyandırma seçenekleri · 21 Aralık 2026

Windows x64 için ilk ölçüm adayı **Vosk small**. İki dilde ayrı, küçük modelleri var. Önce yalnız seçilen dili yüklemeyi değerlendir. Türkçe modelin Jarvis sözcüğünü söyleyiş farklarıyla tanıyıp tanımadığı açık. Bir sözcüğü zorla tek olası sonuç yapmak sessizliği veya farklı bir cümleyi yanlış uyanmaya çevirebilir.

| Aday | Kod ve ağırlıklar | Windows, çevrimdışı yol ve kaynaklar | Karar |
|---|---|---|---|
| [Vosk API](https://github.com/alphacep/vosk-api) | Kod Apache-2.0. [small-tr-0.3 ve small-en-us-0.15](https://alphacephei.com/vosk/models) ayrı ayrı Apache-2.0 | [Yerel PCM, 16 kHz, mono, 16 bit](https://alphacephei.com/vosk/install). Model dosyaları sırasıyla 35 ve 40 MB. Küçük modeller için tipik bellek yaklaşık 300 MB. | Kısa dosyalardan son metni ölç. Windows x64 bağlayıcısı ve bağımlılıkları ayrıca sınanmalı. Genel konuşma tanıyıcıdır. |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) | Kod MIT. [Orijinal Whisper ağırlıkları MIT](https://github.com/openai/whisper). Dönüştürülmüş dosyanın kökenini ayrıca denetle. | Windows MSVC veya MinGW ile yerel WAV. Çok dilli tiny yaklaşık 75 MiB disk ve 273 MB bellek. [Türkçe desteği](https://github.com/openai/whisper/blob/main/whisper/tokenizer.py) için tiny.en kullanma. | İkinci karşılaştırma adayı. Türkçe ve İngilizce kısa kliplerde gecikme ile sessizliğe verilen yanıtı ölç. Sürekli çalıştırma kararı açık. |
| [openWakeWord](https://github.com/dscripka/openWakeWord) | Kod Apache-2.0. Hazır ağırlıklar CC BY-NC-SA 4.0 | Windows ONNX Runtime ile yerel 16 kHz WAV. Hazır Hey Jarvis İngilizce. Windows bellek ölçümü eksik. | Hazır modeli ticari hedef nedeniyle dağıtma. Eşik tabanlı algılama ayrı ölçüm ister. İngilizce sonucu Türkçeye genelleme. |

Sayılar yayımlanan tahminlerdir. Jarvis üzerinde hiçbir motor kurulmadı. CPU, gecikme, doğruluk, Windows ARM64 ve paket bağımlılıkları doğrulanmadı. İlk kurulum ve model temini ayrı izin gerektiren bu çalışmanın dışında kaldı. Dağıtımdan önce dosya kaynağını, bildirimleri, bağımlılıkları ve test seslerinin kullanım haklarını doğrula.

## Donanımsız ölçüm / Offline scoring

Run from the source root with Node 20 or later. No microphone, model or network required. The default input is synthetic. The template lists fixed case IDs and reference phrases. For each ID replace only text with the final transcript. Use an empty string for a completed no-speech result. Never substitute an empty string for a failed run. Pipe the complete array as UTF-8 JSON to --stdin. Output contains aggregate counts only.

```sh
node checks/wake-score.cjs
node checks/wake-score.cjs --template
node checks/wake-score.cjs --template | node checks/wake-score.cjs --stdin
```

Her dilde 1 ve 2 doğrudan seslenme, 3 adın cümlede geçmesi, 4 komut, 5 sessizlik, 6 benzer sesli sözcüktür. Örnekler aynı sırada olmak zorunda değil. Girdi tam 12 sonuç, en fazla 8192 bayt ve her metin en fazla 64 UTF-16 birimi olmalı. Eksik, tekrar eden veya ek kimlikler raporu geçersiz kılar. Özel konuşma veya müşteri kaydı kullanma.

| Sayaç | Anlamı |
|---|---|
| hits | Doğru uyanma |
| misses | Kaçan seslenme |
| falseWakes | Yanlış uyanma |
| correctRejections | Doğru ret |

Örneğin tr2 sonucunu boş ve en4 sonucunu Jarvis yap. Türkçede bir kaçırma ve İngilizcede bir yanlış uyanma görülmeli. Kimlikler beklenen davranışı sabitler. Sistem yalnız son metne mevcut web/wake.js kuralını uygular. Komut yürütmez. Kaynak sesin doğruluğunu veya etiketin doğru klibe bağlandığını doğrulayamaz.

Gerçek karşılaştırmada aynı izinli klipleri ağ kapalıyken her adayda kullan. Dil, model sürümü, CPU, bellek, ilk yükleme ve sonuç gecikmesini kaydet. Sessizlik ve arka plan konuşmasında yanlış uyanmaları ayrıca süre başına ölç. Bu küçük yapay kümeden gerçek hata oranı çıkarma.

## rc.24 · Vosk biçiminde yapay sonuçlar / Simulated Vosk finals

Node 20 veya üstüyle kaynak klasöründe çalıştır. Windows için Komut İstemi (cmd.exe) kullanabilirsin.

```sh
node checks/wake-score.cjs --vosk-template | node checks/wake-score.cjs --vosk
```

Beklenen çıktı her dilde iki isabet, dört doğru ret ve sıfır hata. Bu komut şablondaki hazır metinleri sınar. Vosk veya model indirmez, mikrofon açmaz.

The outer array contains 12 Jarvis test events. Each event is a tuple of case ID, event kind and the raw JSON string from a simulated final call. The ID and kind come from the test harness. See the [Vosk C API](https://github.com/alphacep/vosk-api/blob/master/src/vosk_api.h) for the distinction between partial and final calls.

```json
["tr1", "final", "{\"text\":\"Jarvis\"}"]
```

Bu satır tek bir örnek. Tam giriş için --vosk-template kullan. Her kimlik bir defa geçmeli. Ara sonuç, hata, eksik veya yinelenen kimlik bütün grubu geçersiz kılar. Başarısız bir çağrıyı boş metne dönüştürme. Geçerli boş son metin sessizlik örneğinde doğru ret, doğrudan seslenmede kaçırma sayılır.

Yalnızca tek text alanı olan varsayılan kısa JSON metni kabul edilir. Kelime zamanlamaları, alternatifler ve birden fazla bölüm içeren kayıtlar kapsam dışı. Girdi sınırları --stdin ile aynı. Çıktıda vosk-format giriş biçimini belirtir. Olayı gönderenin final etiketini doğru verdiği varsayılır. Araç gerçek bir motorun çalıştığını kanıtlayamaz.

## rc.25 · Kısa WAV denetimi / Short WAV check

Yalnızca kullanma iznin olan kısa bir örneği seç. Toplu paketteki Sessizlik-rc25.wav yapay olarak üretilmiş 250 ms sessizliktir. Deneme için bu dosyayı Jarvis-Community klasörüne kopyala ve Windows Komut İstemi'nde o klasörden çalıştır.

```cmd
node checks/wake-wav.cjs < Sessizlik-rc25.wav
```

Beklenen çıktı

```json
{"sampleRate":16000,"channels":1,"bits":16,"frames":4000,"durationMs":250}
```

The checker reads binary standard input only. It accepts a canonical 44-byte RIFF/WAVE header with one 16-byte PCM fmt chunk followed directly by one data chunk. Samples must be 16 kHz, 16-bit mono, little-endian. The permitted range is one frame through 160,000 frames (10 seconds). The clip buffer is capped at 320,044 bytes. No file discovery, playback, microphone, recognizer or upload occurs.

Bu deney için 10 saniyeyi bellek üst sınırı olarak seçtik. Ek bilgi bölümleri içeren geçerli WAV dosyaları da bu dar biçimin dışında kalır. Ret durumunda araç 1 koduyla çıkar ve standart çıktıya veri yazmaz. Kaynağı değiştirmez. Başarılı sonuç yalnız biçimi ve bildirilen uzunlukları doğrular. Konuşma, kimlik veya ses kalitesi hakkında karar vermez. Sessizlik de geçerli bir örnek olabilir. Metin ölçümü ayrı çalışır.

## rc.26 · Yapay sessizlik aktarımı / Simulated silence

Windows Komut İstemi'nde Node 20 veya üstüyle çalıştır. Toplu paketteki Sessizlik-rc26.wav dosyasını Jarvis-Community klasörüne kopyala. O klasörde şu komutu kullan.

```cmd
node checks/wake-wav.cjs --simulate-silence < Sessizlik-rc26.wav
```

Beklenen sonuç

```json
{"source":"simulation","calls":1,"pcmBytes":8000,"emptyFinal":true}
```

250 ms yapay sessizlik için 44 baytlık başlık çıkarılır. Tanıyıcıya yalnızca 8000 baytlık PCM kopyası verilir. Deney yalnız tüm baytları sıfır olan örnek için boş son metin üretir. Sıfır dışı örnekte veya geçersiz girişte komut 1 ile çıkar. Gerçek konuşma algılama ya da gürültü ölçümü yapmaz. Önceki biçim denetimi için seçeneği kaldırabilirsin.

The developer function recognizeStream(input, recognize) validates the complete binary stream first. The injected test callback receives an isolated PCM buffer exactly once and must return a final JSON string with one text field, synchronously or via a promise. The buffer is cleared when the callback settles. Do not retain or copy it. A rejected call or invalid output fails without retry or transcript logging. A caller must handle errors separately from a valid empty string. As of rc.28, each callback has a deadline. Only use trusted test callbacks. No model, network or microphone is started.

## rc.27 · On iki örneği birlikte sınama / Synthetic batch

Kaynak klasöründe Node 20 veya üstü ile aşağıdaki komutları tek tek çalıştır. Dosya seçmen gerekmez.

```cmd
node checks/wake-batch.cjs
node checks/wake-batch.cjs --errors
node checks/wake-batch.cjs --fail-last
```

| Deney | Beklenen çıktı |
|---|---|
| Normal | 12 çağrı. Her dilde iki eşleşme ve dört doğru ret |
| --errors | tr2 boş döner, Türkçede bir kaçırma. en4 yalnız Jarvis döner, İngilizcede bir yanlış uyanma |
| --fail-last | Son çağrı hata verir. Standart çıktı boş kalır. Hata kanalında genel uyarı ve çıkış kodu 1 beklenir |

The CLI builds twelve 10 ms mono PCM WAV fixtures in memory. Each nonsilent clip carries a numeric marker in the first sample. A fake recognizer maps it to a fixed transcript. The two silence cases contain zero samples throughout. This checks data flow, case identity and error handling only. It cannot measure real speech accuracy or latency.

Kimlikler ve WAV biçimleri ilk çağrıdan önce kontrol edilir. Geçerli grup sırayla işlenir. Ara sonuç veya tanıyıcı hatası işlemi durdurur. Tamamlanan çağrılar geri alınmaz. Yalnızca tüm grup başarıyla biterse sayıların tamamı yayımlanır. Komut dosya okumaz, ağ bağlantısı veya mikrofon açmaz. rc.28 ile çağrı başına süre sınırı eklendi.

## rc.28 · Yanıtsız tanıyıcı ve iptal / Timeout and cancellation

Windows Komut İstemi'nde Node 20 veya üstüyle proje klasöründen çalıştır. İlk komutun hata kodu üretmesi beklenir. İkinci komutu ayrı çalıştır.

```cmd
node checks/wake-batch.cjs --timeout-last
node checks/wake-batch.cjs
```

İlk komut son yapay çağrıyı yanıtsız bırakır. Bu deney için çağrı başına 250 ms kullanılır. Hata kanalında `No score: recognition timed out` görünür. Çıkış kodu 1 ve standart çıktı boştur. İkinci komut 12 çağrıyla tamamlanır. Her dilde iki eşleşme ve dört doğru ret beklenir.

Both recognizeStream and evaluate accept an optional third argument `{timeoutMs, signal}`. Each recognizer call has its own 5000 ms default budget. The timer starts after WAV validation. Pass an AbortController signal to cancel the run. The callback receives (pcm, signal) for a single clip or (pcm, id, signal) for a batch. Observe the callback signal to stop work. A late fulfillment or rejection cannot publish a score. Cancellation and timeout clear the temporary PCM buffer. Normal completion removes the timer and abort listener.

Sınır yalnız tanıyıcı çağrısına uygulanır. Girdi akışını bekleme süresini veya tüm grubu kapsamaz. JavaScript olay döngüsünü engelleyen eşzamanlı işlemi zorla durduramaz. İptal sinyalini dikkate almayan bir motor çalışmayı sürdürebilir. Geç sonuçlar işlenmez. Bu değerler yapay deneye aittir. Gerçek motor gecikmesi ölçülmedi.

## rc.29 · Windows için isteğe bağlı Vosk ön kontrolü / Optional Vosk layout check

Model kurmadan sınamak için Node 20 veya üstüyle proje klasöründe `node --test tests/vosk-preflight.test.cjs` çalıştır. Denemeler geçici klasörler ve yapay dosyalar kullanır.

Aşağıdaki adresler örnektir. Yalnızca önceden edinilmiş, güvenilir ve yerel klasörler seç. Paylaşımları, eşlenmiş ağ sürücülerini ve bulut eşitleme dizinlerini kullanma. Otomatik kurulum veya arama yoktur.

```cmd
node checks/vosk-preflight.cjs tr "C:\Jarvis\vosk-model-small-tr-0.3" "C:\Jarvis\venv"
node checks/vosk-preflight.cjs en "C:\Jarvis\vosk-model-small-en-us-0.15" "C:\Jarvis\venv"
```

İlk yol modelin kendisi, ikinci yol standart Windows Python sanal ortamının köküdür. Araç yalnızca belirtilen iki yolun bileşenlerini ve aşağıdaki sabit adları dosya bilgisi üzerinden kontrol eder. Klasör listelemez. Python, DLL veya model çalıştırmaz. Çıktı yerel yolları içermez.

| Sonuç veya sorun | Anlamı |
|---|---|
| structure-only, kod 0 | Beklenen ana dosyalar var ve boş görünmüyor. Dil, içerik, sürüm, güvenilirlik ve çalışabilirlik doğrulanmadı. |
| blocked, kod 1 | En az bir koşul sağlanmadı. issues listesini incele. |
| arguments, language, model-name | Üç argüman, tr veya en ve seçilen dil için yukarıdaki tam klasör adı gerekir. |
| model-folder, runtime-folder | Klasör yok, erişilemiyor veya yol desteklenmiyor. Bağlantılar ve göreli yollar reddedilir. |
| model-acoustic, model-config, model-features | Eski düzende final.mdl ve mfcc.conf, yeni düzende am/final.mdl ile conf altında model.conf ve mfcc.conf aranır. |
| model-graph | HCLG.fst veya birlikte HCLr.fst ve Gr.fst gerekir. Yeni düzende graph altındadır. |
| venv-config, python | pyvenv.cfg veya Scripts/python.exe eksik ya da geçersiz. |
| vosk-package, vosk-library | Lib/site-packages/vosk içinde __init__.py veya libvosk.dll eksik ya da geçersiz. |

This optional developer command checks a narrow Windows virtual environment profile. It probes file metadata only. It never imports Vosk, launches Python, starts recognition or installs anything. Use trusted local directories that are not being modified. A renamed or corrupted model can pass. Mapped drives are not distinguishable from local drive letters here. Do not use this report to authorize execution. Other package layouts may be rejected.

Kaynaklar [model yapısı](https://github.com/alphacep/vosk-api/blob/62eff59f481bed86f32c16f0b5748902fee6a8f6/src/model.cc), [Python bağlayıcısı](https://github.com/alphacep/vosk-api/blob/62eff59f481bed86f32c16f0b5748902fee6a8f6/python/vosk/__init__.py) ve [model listesi](https://alphacephei.com/vosk/models).

## rc.30 · Model arşivini açmadan karşılaştırma / Offline SHA-256 comparison

Yalnızca kaynağını bildiğin yerel arşivi seç. Beklenen 64 haneli SHA-256 değerini aynı modelin aynı sürümü için güvendiğin, bağımsız bir kaynaktan edin. Böyle bir referans yoksa doğrulamayı açık bırak. Kontrol edilecek dosyadan hesapladığın değeri aynı dosyaya referans yapma.

1. Denemek için toplu paketteki Model-Ornek-rc30.zip dosyasını açmadan Jarvis-Community klasörüne kopyala. Bu küçük dosyada model yoktur.
2. Windows Komut İstemi'nde (cmd.exe) proje klasörüne geç. Node 20 veya üzeriyle şu komutu çalıştır. PowerShell metin borusu kullanma.

```cmd
node checks/model-integrity.cjs 2a413c02f6928cce7b982800e5ac7e22ed12e25eea6ead8242602f03b1510f28 < Model-Ornek-rc30.zip
```

3. Örnekte match ve 175 bayt beklenir. Yukarıdaki değer yalnız bu yapay dosyaya aittir. İlk haneyi 3 yaparak tekrar denersen mismatch beklenir. Dosya değişmez.

| status | Anlamı |
|---|---|
| match | Kod 0. Okunan baytların SHA-256 değeri verilen referansla eşleşti. |
| mismatch | Kod 1. İçerik farklı veya referans başka bir sürüme ait. |
| invalid-reference | Tek bir 64 haneli onaltılık değer gerekli. |
| input-required, empty, read-error | Sırasıyla etkileşimli giriş, boş veri veya okuma hatası. Doğrulama tamamlanmadı. |

Only a match returns zero. The command consumes binary standard input incrementally. It never extracts, installs or runs the archive. Use a direct local file redirect. A matching hash only compares the supplied bytes with the supplied reference. It does not authenticate the reference, identify the model, inspect archive safety or validate files that have already been extracted. No real Vosk checksum is bundled. A later change requires a new check.


<a id="rc31"></a>
## rc.31 · Yayıncı kanıtı / Publisher evidence

22 Aralık 2026 tarihli çevrimdışı kayıt. [Alpha Cephei model tablosu](https://alphacephei.com/vosk/models) iki satır için Apache-2.0 gösteriyor. [Yayıncının JSON listesi](https://alphacephei.com/vosk/models/model-list.json) tam dosya adlarını, sürümleri, bayt sayılarını ve MD5 alanını içeriyor. İncelenen iki kayıtta SHA-256 değeri yok.

| Komutun dil kodu | Yayıncı arşivi | Bayt | SHA-256 durumu |
|---|---|---:|---|
| tr | vosk-model-small-tr-0.3.zip | 36 855 784 | Doğrulanamadı |
| en | vosk-model-small-en-us-0.15.zip | 41 205 931 | Doğrulanamadı |

```cmd
node checks/model-source.cjs tr
node checks/model-source.cjs en
```

Komut sabit kaydı okur. Canlı sorgu yapmaz. İki dilde de unverified, sha256 alanında null ve çıkış kodu 1 beklenir. Eksik, farklı veya fazla argüman blocked döndürür. Bu çıktı tanımaya izin vermez. Klasör düzeni, dosya boyutu, MD5 veya kullanıcının sağladığı bir değerle match sonucu yayıncı doğrulaması sağlamaz. Ayrı karşılaştırma komutu bağımsız çalışmaya devam eder. Gerçek motor bağlantısı yok. Yeni kanıt geldiğinde tam sürüm, ZIP adı, güvenilir referansın kaynağı ve tarihi yeniden incelenmeli.

This is a dated offline record. Both entries return unverified and exit 1. No download, installation or recognition occurs.


## rc.32 · Uyanma ve onay sınırı

[Çevrimdışı prova](PILOT.md) yalnız önceden tanımlı sorular kullanır. Her profil ve oturum için yeni bir örnek oluştur. Ayrılırken cancel çağır. Tanıma sonucu yalnız önizlemeyi açabilir. Onay, özgün önizleme nesnesiyle ve açık kullanıcı hareketiyle verilmelidir. Otuz saniyelik süre ilk eşleşmede başlar. Yeni önizleme önceki hakkı siler. İstekten önce hak tüketilir. Yanıt gelmeden iptal edilirse mevcut sohbet iptal sinyali kullanılır. İptal daha önce iletilmiş veriyi geri alamaz.

Bu süre yalnız onay içindir. rc.32 sürümünde yanıt için bağımsız süre sınırı yoktu. Gerçek kimlik doğrulama, yetkili sunucu denetimi ve ağ trafiği ölçümü yapılmadı. Örnek güvenilir yerel arayüz varsayar. Mikrofon, model, depolama ve harici servis gerekmez.

Run `node --test tests/wake-request.test.cjs tests/consent-demo.test.cjs` to check request scoping and the packaged page with simulated controls.


## rc.33 · Bekleyen yanıtı sonlandırma

Önizlemenin 30 saniyelik onay süresi seslenmeyle başlar. Tek kullanımlık onay tüketildiği anda provaya özel 3 saniyelik yanıt süresi başlar. Süre dolarsa timeout, elle iptal veya yeni turda stale sonucu alınır. Süre dolduktan sonra zamanlayıcı henüz çalışmamış olsa bile yanıtın zamanı kontrol edilir. Önceki zamanlayıcı yeni isteği durduramaz.

Bu sınır uygulamanın beklemesini bitirir. İptal isteğini yok sayan dış işlemi zorla durdurmaz. Gönderilen veriyi geri alamaz. JavaScript olay döngüsü duraklatılırsa uyarı gecikebilir. Gerçek sunucu, model ve cihaz performansını göstermez.

`node --test tests/wake-response.test.cjs tests/consent-demo.test.cjs` ile yanıt ve HTML denetimlerini çalıştır. [Manuel prova](PILOT.md).


## rc.34 · Alıcıya bağlı onay

Her alıcının kendi oturumu, sabit yanıt işlevi ve çağrı sayacı bulunur. Önizleme alıcıyı, soruyu ve yanıt kipini sabitler. Onay sırasında seçim yeniden kontrol edilir. Eski tıklama işlevi yeni önizlemeyi onaylayamaz. Alıcı değişirse bekleyen tur iptal edilir. İletilmiş veri geri alınamaz. Otomatik yönlendirme yoktur.

`node --test tests/consent-demo.test.cjs` taşınabilir HTML içindeki kodu Node VM ve yapay kontrollerle sınar. [Manuel adımlar](PILOT.md). Üç saniyelik yanıt ve otuz saniyelik onay sınırları korunur. Bu kararı gerçek sağlayıcıya taşımadan önce sunucu tarafında alıcı ve yetki ayrıca doğrulanmalıdır.


## rc.35 · Gönderilen alanlar

Her onay için ayrı sohbet örneği açılır. Gönderim öncesinde nesnenin kendi alanları denetlenir. Yalnız onaylanan question ve language değerleri yeni, değiştirilemez bir nesneyle alıcıya iletilir. İptal sinyali taşıma denetimi için ayrı bir parametredir. Alıcı değişince önceki alan özeti silinir. Gönderimden sonraki hata, gönderim öncesindeki redden ayrı gösterilir.

Test için `node --test tests/consent-demo.test.cjs` çalıştır. VM içinde iki sahte alıcının istekleri doğrudan gözlenir. A yanıtı ve iki soru rastgele oluşturulur. Alan ekleme ve değiştirme yalnız test sırasında bellekte yapılır. İzin verilen soru metninin içine bizzat yazılan sırlar otomatik olarak ayıklanmaz. Ana sohbet, gerçek ağ ve sunucuya bu prova kuralı eklenmedi.
