# Komut paketi geliştirme / Building a command pack

[Türkçe](#türkçe) · [English](#english) · [workload.json](examples/workload.json)

## Türkçe

### Kod yazmadan başla

[Komut oluştur](web/builder.html) aracını tarayıcıda aç. Sayfada bir Türkçe ve bir İngilizce ifade, her dilde bir başlık ve açıklama düzenleyebilirsin. Başlığa veya açıklamaya tıkla ve bir sayısal alan seç. İmlecin olduğu yere eklenir. Örnek sayılar gerçek kayıtlarına erişmeden yanıtı denemeni sağlar. İndirilen dosya yalnızca komut tanımını içerir.

**JSON paketini indir** ile dosyayı oluştur. **Eklentiler → JSON dosyası seç** ile panelde önizle ve onayla. Tek başına dosya indirmek paketi etkinleştirmez. Ad çakışmaları diğer etkin paketlerle birlikte panelde kontrol edilir. Daha çok ifade veya komut için aynı biçimde JSON düzenleyebilirsin.

### Dosya örneği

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

### Paketleri birlikte kullan

- Her sekmede en fazla altı paket etkin olabilir. Her paketin kimliği dosya adından bağımsız olarak ilk komutun `id` değeridir. Güncellemelerde ilk kimliği sabit tut.
- Mevcut paketin kimliğiyle gelen dosya yalnızca o paketi günceller. Önizlemeyi ve kaldırılacak komutları kontrol et. Kutuyu işaretle ve **Paketi güncelle** seç. Diğer paketler korunur.
- Bir komutun kimliği veya ifadesi farklı bir paketle çakışırsa dosyanın tamamı reddedilir. Onaylanmamış bir önizleme veya hatalı bir dosya çalışan paketleri değiştirmez.
- Panelde **Paketi kapat** ile yalnızca ilgili dosyanın komutlarını kaldırabilirsin. Bu işlem diskteki JSON dosyasını silmez.
- İki dosyayı önceden birlikte denemek için `node checks/extension.cjs examples/workload.json examples/day-review.json` çalıştır. Beklenen son satır `OK · 2` olur. Bir çakışma durumunda önceki dosyaların örnek çıktıları yazılmadan hata verilir.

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
- `conflict` kodu için kimliği veya takma ifadeyi değiştir. `placeholder` için alan adlarını, `large` için dosya boyutunu, `invalid` için JSON yapısını kontrol et. Paket sayısı aşılırsa `limit` döner. Dosyada fazladan alanlara izin verilmez.

## English

### Build and preview without writing code

Open [the builder](web/builder.html), select **EN**, and edit the example in both languages. Focus a title or detail, then click a numeric field to insert it at the cursor. The preview uses editable sample counts. Download the JSON pack and load it under **Extensions**. The exported file contains one command and one phrase per language. No sample counts or user records are included. The panel checks for additional collisions with active packs.

### Format and validation

Copy the JSON above to `brief.json`. From the project directory, run `node checks/extension.cjs brief.json` with Node 20+. The validator prints sample replies in both languages and exits with code 1 on a bad file. Without arguments it validates the bundled workload example.

Choose **Extensions → Choose JSON file**, inspect the preview, and select **Enable in this tab**. Type **Quick report**. Switch to TR and try **Kısa rapor**. Reload or disable the pack to remove it. Each tab supports up to six packs. Try [day-review.json](examples/day-review.json) alongside [workload.json](examples/workload.json). The first command ID is the pack ID. Keep it stable across updates. To update a pack, review the preview and removed IDs, check the replacement box and choose **Update pack**. Commands in other packs are preserved. A conflict rejects the entire candidate. Each pack can be disabled separately.

Use UTF-8 JSON with the exact keys in the example. The maximum file size is 64 KiB. Supply 1–12 commands. Each ID must match `^[a-z][a-z0-9-]{0,39}$`. Both languages need 1–6 phrases. Phrases and titles are limited to 80 JavaScript string units and details to 240. Use only the numeric fields in the table above. Phrases match across languages, ignoring case, accents and extra spaces. Built-in commands and IDs are reserved. One invalid entry rejects the whole pack.

The panel reads the file locally. It treats replies as plain text. Templates have no access to task names, recordings or credentials. Review text before enabling a pack. Error codes identify format problems (`invalid`), collisions (`conflict`), unsupported fields in templates (`placeholder`) or excessive file size (`large`).

### Node.js

```js
const fs = require('node:fs');
const replies = require('./web/extensions.js');
const pack = replies.withPack(fs.readFileSync('examples/workload.json', 'utf8'));
console.log(pack('My workload', {lang: 'en', open: 2, done: 1, scheduled: 3, due: 1}));
```

Pass multiple paths to check the combined set before loading it. A duplicate pack identifier is a conflict in a batch. The CLI outputs no partial results on failure. The `limit` error indicates too many files.

```sh
node checks/extension.cjs examples/workload.json examples/day-review.json
```

The registry is immutable. Each operation returns a new registry. Use only validated single-pack objects as inputs to `addPack`. The first command ID stays the package identifier even if the file is renamed.

```js
const fs = require('node:fs');
const registry = require('./web/extensions.js');
const load = name => fs.readFileSync('examples/' + name + '.json', 'utf8');
const both = registry.withPacks([load('workload'), load('day-review')]);
console.log(both.packs());
console.log(both('Daily review', {lang:'en', done:7, open:3, due:2}));
const remaining = both.withoutPack('workload');
const restored = remaining.addPack(registry.withPack(load('workload')));
// Use {replace:true} only after showing the user what will change.
```

Run `node --test tests/extensions.test.cjs tests/packs.test.cjs` to check formats and collisions. Run `node --test` before submitting a change.
