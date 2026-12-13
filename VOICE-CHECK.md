# Mikrofon denemesi / Voice check

## Türkçe

**Amaç** · Üç komut arka arkaya çalışırken sayfayı yenileme gerekip gerekmediğini kontrol et. Mikrofon izni isteğe bağlıdır. Tarayıcı sesi tanıma hizmetine gönderebilir. Bu deneme için özel bilgi veya API anahtarı gerekmez.

1. Community klasöründe **BASLAT.cmd** ile başlat. Node.js 20 veya üzeriyle açılan [yerel paneli](http://127.0.0.1:48321/) ve **TR** seçeneğini kullan.
2. Bekleyen bir taslak varsa önce sonuçlandır. Hoparlör kapalıyken mikrofona bas. Ses tanıma açıklamasından sonra izin vermek istiyorsan **Mikrofonu başlat** seçeneğine bas.
3. Aşağıdaki komutları ayrı ayrı söyle. Her defasında önce **Komut bekliyor** durumuna dönmesini bekle ve mikrofona yeniden bas. Üç deneme arasında F5 yapma.

| Komut | Beklenen yanıt |
| --- | --- |
| Saat kaç? | Yerel saat ve tarih |
| Görevlerimi göster | Mevcut liste veya boş liste bilgisi |
| Kaç görevim kaldı? | Tamamlanmamış görev sayısı |

4. İsteğe bağlı olarak **Görev ekle örnek prova** de. Taslak görünürken mikrofona tekrar bas ve **İptal et** de. Liste değişmemeli.
5. Cihazda Türkçe ses varsa hoparlörü aç, **Saat kaç?** komutunu tekrar dene. Bu deneme ses çıkışını kontrol eder.
6. Hata olursa komut sırasını, tarayıcı adını, dilini ve gösterilen hata metnini not et. Kişisel bilgi, görev listesi, ses kaydı ve erişim anahtarı paylaşma.

## English

Run **BASLAT.cmd** with Node 20+ on Windows, or run `node server.mjs`. Open the [local panel](http://127.0.0.1:48321/) and select **EN**. Only allow microphone access if you accept your browser's speech processing. The browser may send speech to its provider.

Leave spoken replies off. Tap the microphone separately for each command. Wait for **Ready** between attempts and do not refresh. “What time is it?” should show the local time. “List my tasks” should display the list or the empty state. “How many tasks are left?” should count only open tasks.

Say “Add task sample rehearsal”, wait for the preview, then tap the microphone and say “Cancel”. No task should be created. If a local English voice is installed, enable the speaker and try the time again. Report only the browser version, language, attempt number and a redacted error description.
