# Jarvis Community · Deneme ve geri bildirim / Practice and feedback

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

### Geri bildirim

- Bir adımda sorun çıkarsa sayfayı yenilemeden **Geri bildirim hazırla** düğmesine bas. Konu seç, metni incele ve istersen **TXT indir** seç. Dosyaya sürüm, dil, tamamlanan adım sayısı, aşama, işlem durumu ve konu yazılır.
- Görev adları, komutlar, hesap bilgileri, tarayıcı kimliği ve kayıtlar eklenmez. İndirme hiçbir şey göndermez.
- Sorunu paylaşmak istersen önce [açık bildirimlere](https://github.com/sbbilgili/jarvis-community/issues) bak. Aynı hata yoksa **New issue** ile yeniden üretme adımlarını, beklediğin ve gördüğün sonucu yaz. Paylaşım herkese açıktır. Kişisel veri, yedek ve ses kaydı ekleme.
- Uygulamanın gerçek bir işini kolaylaştırdığı veya zorlaştırdığı bir örnek varsa onu da anlatabilirsin. Başarılı her deneme için bildirim açmak gerekmez.

### Tek dosya oluşturma

Kaynak klasöründe Node.js 20 veya üstüyle `node checks/build-pilot.mjs` çalıştır. `dist` klasörüne yazılan Deneme HTML dosyası tek başına çalışır. Aynı komut ayrı bir mikrofon seviye ekranı da üretir. Bu işlem paket kurulumu veya sunucu gerektirmez.

## English

Open the standalone HTML in a browser. Alternatively, extract the repository ZIP and open [web/pilot.html](web/pilot.html) locally or select **Try demo** at the bottom of the panel. Choose **EN**. No account, microphone or API key is needed.

1. Preview and cancel the sample task. Check that the list is empty. Preview it again and confirm.
2. Preview the rename. Confirm and verify the new name.
3. Complete the task and confirm. Progress should reach 100%.
4. Show the summary. You should see one of one complete.

Try your own phrasing or use **Use example**. Switching languages keeps your place. Restart or refresh to clear the in-memory demo. Use the main panel for persistent tasks, microphone, extensions and backups.

If you get stuck, choose **Prepare feedback** before refreshing. Select a topic, review the report, then optionally download it. It contains only version, language, completion count, stage, status and topic. Nothing is sent automatically.

To report a reproducible issue, check [existing issues](https://github.com/sbbilgili/jarvis-community/issues) first. Summarize the steps and expected and actual results. Issues are public. Never share personal data, task backups or recordings.

Run `node checks/build-pilot.mjs` with Node 20+ to produce a self-contained, offline HTML file in `dist`. A separate microphone level page is built alongside the demo.
