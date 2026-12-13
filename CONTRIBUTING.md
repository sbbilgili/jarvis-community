# Katkı rehberi / Contributing

## Türkçe

- Kurulum gerektirmeyen komut örneğini `node examples/demo.cjs` ile çalıştır.
- Yeni bir Türkçe ifade için `web/commands.js` içinde tanıma kuralını düzenle. Asıl başlığın harflerini ve aksanlarını koru. Yanlış anlaşılabilecek bir karşı örneği de test et.
- Yalnızca bilgi gösteren eklentiler için `web/extensions.js` içinde kısa bir eşleşme ve TR/EN cevap ekle. Örnekte eklentiye sadece dil ve açık görev sayısı geçer. Eklenti normal uygulama kodudur, güvenilmeyen kodu çalıştırma.
- Yeni bir kayıt türü eklediğinde onay, iptal, tekrarlı istek, güncel olmayan taslak ve yazma hatası durumlarını sına. Model yanıtlarını komuta dönüştürme.
- `node --test` çalıştır. Başarılı otomatik testlerin ardından Windows'ta yazılı ve sesli deneme yap.
- Hata raporu için tarayıcı sürümü, dil, sentetik komut, beklenen ve gözlenen sonuç yeterlidir. Gerçek isim, anahtar, özel kayıt, ekran görüntüsünde kimlik veya özel proje bağlantısı paylaşma.

## English

Use `node examples/demo.cjs` to try the parser. Add command patterns to `web/commands.js` with both a positive and a negative test. Preserve original capitalization and accents. Keep read-only replies in `web/extensions.js`. The example receives just language and a task count. Extension code runs with app privileges, so review it first. Mutations must support preview, cancellation, explicit confirmation, replay protection and stale state checks. Never run AI output as a command.

Run `node --test` before testing real audio. Report issues with browser version, locale, a synthetic command and expected versus actual outcomes. Never include real credentials or private records.

## Yerel kontrol / Local check

- [ ] TR and EN can each create a task and cancel a second task.
- [ ] Refresh keeps confirmed items in the same browser profile.
- [ ] The next microphone session starts after three consecutive voice commands.
- [ ] Denying microphone permission leaves the text box usable.
- [ ] The ten-second reminder appears in the open tab and can be dismissed.
- [ ] No data, secrets or machine-specific files in the release archive.

## Otomatik kontroller / Automated checks

Ana dala gönderilen değişiklikler ve katkı istekleri Windows ve Linux üzerinde sınanır. Yerelde **TEST.cmd** veya `node --test` kullan. Chrome denemesini ayrıca çalıştırmak için `node checks/browser.mjs` komutunu kullan. Chrome komut satırından bulunamıyorsa `CHROME_BIN` değişkenine çalıştırılabilir dosyanın yolunu ver. Sesli komutlar benzetimle denenir. Gerçek cihaz için [mikrofon testi](VOICE-CHECK.md) gerekir.

Run `node --test` and `node examples/demo.cjs --confirm`. The example runs in memory. The Linux job also runs `node checks/browser.mjs` in a temporary Chrome profile. Set `CHROME_BIN` to your Chrome executable when needed. The browser check simulates speech and uses a temporary copy of the panel. It needs no credentials.

### Yedekleme denemesi / Backup checks

- İki boş tarayıcı profiliyle dene. Bir görev ve bir hatırlatıcı ekle. Aynı dosyayı ikinci kez seçince yeni kayıt oluşmadığını kontrol et.
- Gerçek yedek dosyalarını depoya veya hata bildirimlerine ekleme. Testlerde yalnızca yapay kayıt kullan.
- Test export and restore using two temporary browser profiles. Check cancellation, conflicts and a repeated import. Keep personal files out of commits and issue reports.
