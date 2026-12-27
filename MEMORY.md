# Cihaz hafızası / Device memory

## rc.110 · Görev hafızası / Task memory

Görev hafızası, sohbet kayıtlarından ayrı bir kopya saklar. Dil değiştirmek aynı profil ve çalışma alanındaki kopyayı değiştirmez. Dosyalardan otomatik metin aktarımı, geri yükleme, bulut gönderimi ve yedek kapsamına ekleme yok. Tarayıcı verisi silinirse kayıt kaybolur. Parola unutulursa bu panelden açma veya unutma işlemi yapılamaz. Asıl görevler ile geçmiş yedekler bağımsızdır.

The task-context adapter uses the existing encrypted snapshot codec in a separate authenticated storage slot. It does not send data to chat. Profiles separate local data but are not user authentication. Web Locks, a secure context and browser storage are required for changes. The passphrase stays in memory while the copy is unlocked. Forget removes only the current snapshot, not original records or other copies. The chat-specific rules below apply to chat saves only.

## Türkçe

Sohbeti kapattığında sonradan geri dönebilmek için seçtiğin metni kaydet. **Hafıza** düğmesini açmak tek başına kayıt oluşturmaz. Taslaklar, ses, görev listesi ve API anahtarı kopyaya eklenmez. Mesajın içine kendin yazdığın her bilgi seçili metne dahil olabilir. Özel bilgi kullanma.

| İşlem | Sonuç |
| --- | --- |
| Şifrele ve kaydet | Önizlemedeki son soru ve yanıtı veya seçersen görünen en fazla üç konuşma turunu kaydeder. |
| Üzerine yaz | Ayrı onayla aynı dil ve moddaki tek kaydı değiştirir. Eski kopyaya uygulamadan geri dönemezsin. |
| Kaydı aç | Boş bir sohbete yükler. Seslendirme başlatmaz ve istek göndermez. Açık bir taslak varsa önce tamamla veya kaldır. |
| Sohbeti temizle | Ekranı temizler. Kayıtlı kopyayı korur. |
| Kaydı sil | Açık konuşmayı korur. Onaydan sonra tarayıcı kaydını kaldırır. Silme için parola gerekmez. |

Kayıtlar tarayıcı profiline ve adrese bağlıdır. Ana panelde Kişisel ve İş ayrı kayıt kullanır. Eski kayıtlar Kişisel profilinde kalır. Ana panel sohbetine yalnızca Düzenleme modunda erişilir. TR ve EN ayrı kayıt kullanır. Ayrıca bağımsız hafıza örneği, paneldeki yerel sunum ve API sohbeti ayrıdır. Kaydı hangi sayfada ve hangi dilde oluşturduysan oradan aç. Dosya konumu değişince veya gizli sekme kapanınca kayıt kullanılamayabilir.

Şifreleme tarayıcıya yazılan kopyayı korur. Açık konuşma ekranda görünür. Bilgisayarına erişimi olan biri kaydı silebilir. Uygulama parolanı kaydetmez veya sıfırlamaz. Güvenilir bir tarayıcı kullan. Üçüncü taraf eklentiler ve parola yöneticileri ayrı çalışır. Bu özellik müşteri arşivi ya da cihazlar arası yedekleme amacı taşımaz.

## English

Open Memory to review the latest completed pair or select all visible pairs, up to three. Only the preview is saved. Anything you type into a message can appear in that preview. Leave out private information. Drafts, microphone audio, task state and application credentials are excluded. The task backup does not include chat saves.

Each local panel profile has one slot per browser origin, language and mode. Personal retains the original slot names. Work has a different authenticated slot name. Select Edit to use chat. The standalone exercise remains independent. The standalone exercise, the panel template and the panel API chat use separate slots. Open a save in an empty conversation in the same language and mode. Loading does not speak or send anything. A subsequent API question sends previous exchanges only when the history checkbox is selected for that submission.

There is no automatic saving, password recovery or cloud sync. Use a unique passphrase. An encrypted copy does not protect an unlocked screen, a compromised browser or data sent to a provider. Someone with access to the profile can remove a save without the passphrase. Replacing and deleting the slot require explicit confirmation. Clearing a conversation leaves any saved copy intact. Clearing browser data removes the copy. [File storage behavior](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) varies by browser.

### Implementation and verification

- The browser adapter accesses storage only when the user opens Memory. The [storage module](web/chat-memory.js) accepts injected storage and Web Crypto. The [chat module](web/chat.js) validates restored pairs. The UI only restores to an empty thread.
- Format v1 uses PBKDF2-HMAC-SHA-256 with 600,000 iterations, a fresh 16-byte salt, AES-256-GCM with a fresh 12-byte IV and a 128-bit tag. The slot name is authenticated. The storage key reveals profile, mode and language. The value starts with `v1.` and contains the Base64 encoding of salt, IV and ciphertext with tag. Plaintext fallback is disabled.
- Closing during a pending save cancels any remaining write. The app compares the saved value with the one seen at preview time and uses Web Locks where available. Without locks, avoid simultaneous writes from multiple tabs. If verification fails, reopen Memory and check the slot.
- Run `node --test tests/memory.test.cjs` and the [browser checks](CONTRIBUTING.md). Rehearse a wrong passphrase, a cancelled delete and a reload with sample text only. Never include passwords or actual saved records in reports.
