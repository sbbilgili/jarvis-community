# Komut paketi geliştirme / Building a command pack

[Türkçe](#türkçe) · [English](#english) · [workload.json](examples/workload.json)

## Türkçe

Paneldeki **Görev özeti** komutu kurulum gerektirmez. Kendi komutunu eklemek için [örnek dosyayı](examples/workload.json) kopyala. Aşağıdaki örnek, tamamlanmış görev sayısını ve ilerlemeyi gösterir.

```json
{
  "format": "jarvis-community-replies",
  "version": 1,
  "commands": [
    {
      "id": "brief",
      "tr": {
        "phrases": ["Kısa rapor"],
        "title": "{done} görev tamamlandı",
        "detail": "İlerleme %{percent}"
      },
      "en": {
        "phrases": ["Quick report"],
        "title": "Completed tasks · {done}",
        "detail": "Progress {percent}%"
      }
    }
  ]
}
```

1. Bu içeriği UTF-8 biçiminde `brief.json` olarak proje klasörüne kaydet.
2. Node.js 20 veya üstüyle proje klasöründe `node checks/extension.cjs brief.json` çalıştır. Örnek sayılarla iki dilde yanıt ve `OK · 1` görmelisin.
3. Panelin altında **Eklentiler → JSON dosyası seç** yolunu izle. Önerilen yanıtları oku. **Bu sekmede etkinleştir** düğmesine bas ve **Kısa rapor** yaz.
4. EN seçip **Quick report** yaz. Dili değiştirince komutlar çalışmaya devam eder. Sayfa yenilendiğinde paket kapanır. Görevler ayrı saklanır.

Bir seferde tek paket etkin olabilir. Yeni bir dosyayı seçmek veya hatalı dosya açmak etkin paketi değiştirmez. Yeni paket onaylandığında öncekinin yerini alır. Paket içindeki tüm komutlar birlikte doğrulanır.

### Alanlar

| Alan | Türkçe | English |
| --- | --- | --- |
| `{open}` | Açık görevler | Open tasks |
| `{done}` | Tamamlanan görevler | Completed tasks |
| `{total}` | Toplam görev | All tasks |
| `{percent}` | Yuvarlanmış tamamlanma yüzdesi, boş listede 0 | Rounded completion percentage, 0 if empty |
| `{due}` | Zamanı gelmiş hatırlatıcılar | Due reminders |
| `{scheduled}` | Gelecek hatırlatıcılar | Upcoming reminders |
| `{reminders}` | Toplam hatırlatıcı | All reminders |

Yalnızca bu sayısal alanlar kullanılabilir. Komut paketine başlıklar, ses kayıtları veya anahtarlar verilmez. Dosya bir JSON veri dosyasıdır. Kod çalıştırılmaz, yanıtlar komuta dönüştürülmez. İfadeler ve yanıtlar paketi hazırlayan kişiden gelir. Yalnızca güvendiğin içerikleri etkinleştir.

### Kontrol kuralları

- En fazla 64 KiB ve 1–12 komut. Her komutta `id`, `tr` ve `en` bulunur. Kimlik küçük Latin harfiyle başlar ve en fazla 40 küçük harf, rakam veya kısa çizgi içerir.
- Her dilde 1–6 ifade gerekir. İfade ve başlık en fazla 80, açıklama en fazla 240 karakterdir. Uygulama JavaScript dize uzunluğunu kullanır.
- Panel iki dildeki ifadeleri de tanır ve seçili dilde yanıt verir. Büyük harfler, aksanlar, ek boşluklar ve sondaki soru işareti gibi farklar eşleşmeyi değiştirmez. İfadeler tekil olmalıdır.
- `conflict` kodu için kimliği veya takma ifadeyi değiştir. `placeholder` için alan adlarını, `large` için dosya boyutunu, `invalid` için JSON yapısını kontrol et. Dosyada fazladan alanlara izin verilmez.

## English

Copy the JSON above to `brief.json`. From the project directory, run `node checks/extension.cjs brief.json` with Node 20+. The validator prints sample replies in both languages and exits with code 1 on a bad file. Without arguments it validates the bundled workload example.

Choose **Extensions → Choose JSON file**, inspect the preview, and select **Enable in this tab**. Type **Quick report**. Switch to TR and try **Kısa rapor**. Reload or disable the pack to remove it. Each tab holds one optional pack in memory. Only explicit activation replaces a working pack.

Use UTF-8 JSON with the exact keys in the example. The maximum file size is 64 KiB. Supply 1–12 commands. Each ID must match `^[a-z][a-z0-9-]{0,39}$`. Both languages need 1–6 phrases. Phrases and titles are limited to 80 JavaScript string units and details to 240. Use only the numeric fields in the table above. Phrases match across languages, ignoring case, accents and extra spaces. Built-in commands and IDs are reserved. One invalid entry rejects the whole pack.

The panel reads the file locally. It treats replies as plain text. Templates have no access to task names, recordings or credentials. Review text before enabling a pack. Error codes identify format problems (`invalid`), collisions (`conflict`), unsupported fields in templates (`placeholder`) or excessive file size (`large`).

### Node.js

```js
const fs = require('node:fs');
const replies = require('./web/extensions.js');
const pack = replies.withPack(fs.readFileSync('examples/workload.json', 'utf8'));
console.log(pack('My workload', {lang: 'en', open: 2, done: 1, scheduled: 3, due: 1}));
```

Run `node --test tests/extensions.test.cjs` to check formats and collisions. Run `node --test` before submitting a change.
