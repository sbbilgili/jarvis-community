# Katkı rehberi / Contributing

[Güvenlik bildirimi / Security reports](SECURITY.md) · [Örnek yedek / Sample backup](PILOT.md)

For restore changes run `node --test tests/reminder-recovery.test.cjs tests/backup-diff.test.cjs tests/ui.test.cjs`. Use only synthetic files. Include opt-in, cancellation, stale data, scope mismatch and the ability to export again.

## Türkçe

- Kurulum gerektirmeyen komut örneğini `node examples/demo.cjs` ile çalıştır.
- Yeni bir Türkçe ifade için `web/commands.js` içinde tanıma kuralını düzenle. Asıl başlığın harflerini ve aksanlarını koru. Yanlış anlaşılabilecek bir karşı örneği de test et.
- Bilgi gösteren yanıtlar için [JSON komut paketi](EXTENSIONS.md) oluştur. Komutları Türkçe ve İngilizce dene. Mevcut komutlarla çakışmaları `node checks/extension.cjs examples/workload.json dosya.json` ile kontrol et.
- Yeni bir kayıt türü eklediğinde onay, iptal, tekrarlı istek, güncel olmayan taslak ve yazma hatası durumlarını sına. Model yanıtlarını komuta dönüştürme.
- `node --test` çalıştır. Başarılı otomatik testlerin ardından Windows'ta yazılı ve sesli deneme yap.
- Hata raporu için tarayıcı sürümü, dil, sentetik komut, beklenen ve gözlenen sonuç yeterlidir. Gerçek isim, anahtar, özel kayıt, ekran görüntüsünde kimlik veya özel proje bağlantısı paylaşma.

[Sohbet modülünü](web/chat.js) `node examples/chat.cjs` ile çevrimdışı dene. Her pencere için ayrı bir oturum oluştur. İstek alanlarını genişletmeden önce tek soru, geçmiş izni, temizleme ve geç yanıt testlerini çalıştır.

Önce `node --test tests/voice-session.test.cjs` çalıştır. [Cihaz sınırları](DEVICES.md) ve [manuel ses denemesi](VOICE-CHECK.md) ayrı doğrulanır.

Dikte testi için `node --test tests/chat-voice.test.cjs tests/ui.test.cjs` çalıştır. Sesli sohbetin metin taslağı görev komutlarına bağlanmamalı. Tarayıcıdaki izin, ses tanıma ve seslendirme sonuçlarını [cihazda](VOICE-CHECK.md) ayrıca kontrol et.

Ses girişini değiştirirken ses, sessizlik, izin reddi, geç gelen izin ve iptal durumlarını kontrol et. Chrome testi yapay sinyal üretir. Gerçek cihaz sonucunu ayrıca belirt.

İş panelinde örnek verilerle F5, iptal, iki sekmede çakışma ve geciken görev filtrelerini dene. Profil değişikliklerinde `node --test tests/profiles.test.cjs tests/ui.test.cjs tests/work.test.cjs tests/history.test.cjs` çalıştır. Eski Kişisel yedeği, İş yedeği, salt okunur mod, başka sekmede güncelleme ve bekleyen onay akışlarını kontrol et. Hata raporunda profil adını ve modu belirt. Örnek veriler kullan.

Kayıtlı görevden hatırlatıcı eklerken `node --test tests/task-reminders.test.cjs` çalıştır. Denemede 4 numaralı kartı kullan. Atlanmış bir saati ekleme, aynı dakika, iptal, geçersizleşen önizleme ve ana ekrandan kaldırma adımlarını kontrol et. Aynı adlı kayıtlardan sahiplik ilişkisi çıkarma.

Saat düzenlemede `node --test tests/reschedule.test.cjs tests/ui.test.cjs` çalıştır. Kimlik korunurken uyarının yeni anda yeniden gösterildiğini, iptal ve eski taslakları, plan geri almayı ve yaz saati sınırlarını dene. Gerçek cihaz teslimini ayrı raporla.

## English

Use `node examples/demo.cjs` to try the parser. Add command patterns to `web/commands.js` with both a positive and a negative test. Preserve original capitalization and accents. Write read-only replies as a [JSON pack](EXTENSIONS.md#english). Test both languages, conflicting phrases and disabled behavior. Check the pack with `node checks/extension.cjs examples/workload.json file.json`. Mutations must support preview, cancellation, explicit confirmation, replay protection and stale state checks. Never run AI output as a command.

Run `node --test` before testing real audio. Report issues with browser version, locale, a synthetic command and expected versus actual outcomes. Never include real credentials or private records.

### Reuse chat without the interface

Test the bounded session with `node --test tests/voice-session.test.cjs`. Keep the simulation free of recording, provider requests and task writes. Verify late callbacks after stop. Log real device results separately.

Run [the offline example](examples/chat.cjs) with `node examples/chat.cjs`. Create one session per window with `create(language, respond)`. The callback receives a payload and an abort signal and returns text or a promise for text. Use `send(question)` for an independent question. Only call `send(question, true)` when the user has selected context for that request. Call `clear()` on close. It discards local turns, aborts the current request and ignores late replies. The module handles no accounts or persistent storage. Test with `node --test tests/chat.test.cjs tests/server.test.cjs`.

## Yerel kontrol / Local check

- [ ] TR and EN can each create a task and cancel a second task.
- [ ] Refresh keeps confirmed items in the same browser profile.
- [ ] The next microphone session starts after three consecutive voice commands.
- [ ] Denying microphone permission leaves the text box usable.
- [ ] The ten-second reminder appears in the open tab and can be dismissed.
- [ ] Run `node --test tests/work-calendar.test.cjs`. Close today and two days ahead in the [Workload example](web/work-demo.html#en-workload). Check five affected open deadlines, then task 8 should suggest three days ahead. In a disposable profile verify separate calendar backup, reset, restore, wrong workspace rejection and viewer access. See `checks/work-calendar.mjs`.
- [ ] Run `node --test tests/date-suggestions.test.cjs`. In [Workload](web/work-demo.html#en-workload) try task 8 with weekends included. The first choice is two days ahead. Verify a 1 → 2 preview even with the Website filter active. Test cancellation, weekdays and a manual date when task 4 has no suggestion. See `checks/workload.mjs` for browser checks.
- [ ] Run `node --test tests/workload.test.cjs`. In [Workload](web/work-demo.html#en-workload), check the threshold at 3 and 4. Preview task 8 three days ahead, cancel, then confirm. Check that six open deliveries remain. Test cross-project links, unchanged reminders and history undo in a disposable workspace. Browser coverage lives in `checks/workload.mjs`.
- [ ] Run `node --test tests/step-history.test.cjs`. In [Subtask history](web/work-demo.html#en-step-history), cancel once, restore the checklist and undo the previous check. Verify 2/3 then 1/3. Test both opt-ins separately in a disposable workspace. Confirm that a stale review and a cancelled queued write cannot overwrite data. Check erasure, viewer mode, the 20-entry limit and export privacy. Browser checks are in `checks/step-history.mjs`.
- [ ] Run `node --test tests/step-report.test.cjs`. Try the [step report](web/work-demo.html#en-report). Follow the two parents with unfinished steps, finish proofreading and verify 4/7 → 5/7 steps while task completion stays at 2/6. Verify the 14-column default CSV and 21-column opt-in CSV. Check that cancellation resets the option. Use disposable data for separate workspaces, viewer mode and stale downloads. Browser coverage lives in `checks/step-report.mjs`.
- [ ] Run `node --test tests/report.test.cjs`. Open the sample report, complete today's task, then undo. Check 33.3% → 50% → 33.3%, the unassigned group, both CSV separators and cancellation if another tab updates the list. Use synthetic project names only.
- [ ] Run `node --test tests/checklists.test.cjs`. In [Subtasks](web/work-demo.html#en-steps), reorder a checked step, cancel and confirm separately. In a disposable Work area check reload, viewer access, protected deletion and v6 export. Review a reordered backup with equal progress and verify that the conflicting list stays intact. Use only synthetic step titles.
- [ ] Run `node --test tests/backup-diff.test.cjs tests/ui.test.cjs`. Open [Compare backups](web/backup-demo.html#en). Cancel once, then confirm the independent tasks. Check three to five tasks, the protected chain, omitted alarms and reload. Use synthetic records in a disposable browser profile to test stale tabs, read-only mode and conflicts. Never share a real backup or note text.
- [ ] Run `node --test tests/notes.test.cjs`. Use [Task notes](web/work-demo.html#en-notes) to change priority, cancel once and confirm. Link two tasks and check that reversing the link would create a cycle. In a disposable Work area, verify reload, both protected endpoints, read-only access and v5 recovery with new IDs. Keep notes out of reports, history and public bug reports.
- [ ] Run `node --test tests/batches.test.cjs`. Try [Manage plans](web/work-demo.html#en-batch). Confirm two dates, keep the completed one and check that reminders require opt-in. Test cancellation, a delayed lock, changed data, old backups and the history-off window in an isolated browser profile.
- [ ] Run `node --test tests/schedule.test.cjs`. Try [Plan in words](web/work-demo.html#en-schedule) with a valid request in each language. Test an impossible date and two times in one request. Confirm that Escape preserves the sentence, that the edited draft wins, and that the original input stays out of storage.
- [ ] Run `node --test tests/reschedule.test.cjs tests/ui.test.cjs`. Check the same ID at a later instant, exact undo, conflicts, stale tabs, plan removal and queued cancellation. [Chrome tests](checks/reschedule.mjs) use synthetic records. Record physical delivery separately.
- [ ] Run `node --test tests/task-reminders.test.cjs`. Try task 4 in the [time example](web/work-demo.html#en-times). Check conflicts, cancellation, independent dismissal on Home and undo of the original plan. Shared local clock rules live in [reminder-times.js](web/reminder-times.js). Keep the title check separate from task identity.
- [ ] Run `node --test tests/optional-reminders.test.cjs`. Skip one reminder in the [example](web/work-demo.html#en-times) and restore its chosen time. Verify unchanged workload, final counts, cancellation and undo in a disposable area. See `checks/optional-reminders.mjs` for the real writer and portable sample.
- [ ] Run `node --test tests/time-review.test.cjs`. In the [multi-date example](web/work-demo.html#en-times), try the first suggestions. Check three changed dates, one remaining warning, keyboard navigation, manual choices and both resets. See `checks/reminder-times.mjs` for offline and real board checks.
- [ ] Run `node --test tests/reminder-times.test.cjs`. Use the [time suggestion example](web/work-demo.html#en-capacity) to compare a single-date choice with the original plan. Test restore, edit, threshold changes, cancel, a competing write and undo with reminders in a disposable workspace. See `checks/reminder-times.mjs`.
- [ ] Run `node --test tests/plan-load.test.cjs`. In the [plan preview](web/work-demo.html#en-capacity), check that moving from 3 to 4 clears the threshold warning but keeps one reminder conflict. Use the keyboard jump, edit the time and cancel. Check that a competing write requires fresh review. Browser coverage lives in `checks/plan-load.mjs`.
- [ ] Run `node --test tests/working-days.test.cjs`. In the [working days example](web/work-demo.html#en-workdays), compare five open dates against all seven. Verify the Wednesday and Sunday reasons, an empty plan, cancellation and a calendar change from a different tab. See `checks/working-days.mjs`.
- [ ] Run `node --test tests/recurrence.test.cjs`. In [practice](web/work-demo.html#en-repeat), check two weeks of Mondays and Fridays and a January 31 monthly plan. In a disposable workspace, confirm a plan, reload and repeat it. Check no duplicates, unchanged other areas and separate dismissal of reminders.
- [ ] Check the calendar on a leap day and across month boundaries. Test the seven-day range, keyboard movement, old undated tasks, prefilled fields, cancellation, undo and read-only mode. Run the calendar tests in more than one time zone. Browser CI uses a simulated notification provider. Document any manual desktop result separately and keep real task names private.
- [ ] On the Work board, enable history, change one task from Home, then edit a second task. Undo only the first change and check the second task and alarms. Erase history and verify current tasks remain. Never post real task history.
- [ ] Use Personal and Work in separate tabs. Verify task lists, saved packs and reminders stay separate. Block changes in read-only mode and confirm the correct profile after reload.
- [ ] Restore v1 backups in Personal and v2/v3 backups in Work. Reject mismatches before showing rows. Run `node --test tests/profiles.test.cjs tests/ui.test.cjs tests/work.test.cjs tests/history.test.cjs` for changes to these paths.
- [ ] The [workload sample](examples/workload.json) activates only after confirmation and disappears on reload unless saved.
- [ ] Save [day review](examples/day-review.json). Restart the browser and verify it works. Approve [its update](examples/day-review-v2.json), try **Evening recap**, then restore the previous version and verify the new phrase disappears.
- [ ] Pause, resume and forget a saved pack. Check that task contents and unrelated browser data stay intact. Exercise storage recovery only in a throwaway profile.
- [ ] Follow-up chat keeps the topic, clearing removes it, and task data stays unchanged.
- [ ] Voice chat waits for an explicit submission. Typing interrupts dictation. A late transcript after closing cannot reach the next session.
- [ ] Memory remains opt-in. A saved conversation reopens without playback or submission. Open chat and encrypted save can be cleared independently.
- [ ] Download an example from the builder, preview it with the workload pack and test both languages. Disable one pack and check the other still works. A conflicting update leaves the active set intact.
- [ ] No personal data, secrets or machine-specific files in the release archive.

### Reviewing a draft from Node.js

Use the same immutable draft in a UI or extension. Only the caller with edit permission should request explicit approval and apply the latest reviewed draft inside the workspace lock. Leave rejected changes unsaved and request a fresh review after a stale clock or list.

```js
const {plan} = require('./web/recurrence.js')
const draft = plan(state, rule, {now, space})
const review = draft.suggestedCount ? draft.withSuggestions(now) : draft
// Only dates and clock labels, sorted by day. No existing reminder titles.
for (const {due, from, to} of review.timeChanges) console.log(due, from, to)
```

Here `state` is the current Work snapshot, `rule` is a recurrence input and `space` is the workspace descriptor or null. Pass the current timestamp in milliseconds at each step. Use `withTime(due, label)` for one listed choice or `restoreTimes()` for active time changes. An empty combined action throws `choice`. The methods return a fresh review and perform no I/O. Never treat a proposed change as approval.

Use `review.withReminder(due, false, now)` to omit one new alarm after a user selects that date. Keep the returned review. Use `withReminder(due, true, now)` on it to restore the chosen time. Invalid dates, unchanged choices and rows with no original alarm raise `choice`. Expired times require a fresh preview. The draft exposes these distinct values.

| Field | Meaning |
| --- | --- |
| `rows` and `count` | Actual task rows and number of alarms that approval would create. An `at` of `null` allocates no reminder ID. |
| `skippedReminders` | Frozen list of explicitly omitted dates in plan order. Does not include elapsed or retained alarms. |
| `changes` and `timeChanges` | The map remembers choices for restoration in this draft. The comparison array includes only active time changes. |

Use the approved rows for undo receipts. Do not infer a reminder from a task's next ID. The following task can occupy that ID.

## Otomatik kontroller / Automated checks

Ana dala gönderilen değişiklikler ve katkı istekleri Windows ve Linux üzerinde sınanır. Yerelde **TEST.cmd** veya `node --test` kullan. Tarayıcı testi için Chrome ve aşağıdaki test paketleri gerekir. Chrome standart konumunda bulunamıyorsa `CHROME_BIN` değişkenine çalıştırılabilir dosyanın yolunu ver. Sesli komutlar benzetimle denenir. Gerçek cihaz için [mikrofon testi](VOICE-CHECK.md) gerekir.

Run `node --test`, `node checks/extension.cjs` and `node examples/demo.cjs --confirm`. The example runs in memory. The Linux job also runs `node checks/browser.mjs` in a temporary Chrome profile. Set `CHROME_BIN` to your Chrome executable when needed. The browser check simulates speech and uses a temporary copy of the panel. It needs no credentials. Run the following in the repository root for this optional test only.

```sh
npm install --no-save --package-lock=false --ignore-scripts --no-audit --no-fund playwright-core@1.56.1 axe-core@4.10.3
node checks/browser.mjs
```

### Klavye ve erişilebilirlik / Keyboard and accessibility

- Chrome denetimi ana paneli ve tek dosyalık denemeyi 360 ve 1280 piksel genişlikte açar. Klavye odağını ve ilk ekranla önizlemedeki otomatik erişilebilirlik bulgularını kontrol eder. Eklentiler yalnızca test içindir.
- Klavyeyle bir görevi tamamla. Silme önizlemesini açıp Esc ile iptal et. Görev yerinde kalmalı ve odak silme düğmesine dönmeli. Ekran okuyucuyla denerken düğmelerin işlem, numara ve başlıkla okunmasını kontrol et. Özel görev adlarını bildirimlere ekleme.
- Run the Chrome check above. It drives the panel and portable demo using keyboard events and runs axe-core on both the initial view and the preview at 360 and 1280 CSS pixels. The rules cover a subset of WCAG 2.0 and 2.1 A and AA criteria. Manual checks with assistive technology are still needed.
- Try a keyboard-only task change and cancel a deletion. Check that focus returns to the same row and that a screen reader announces the action, item number and title. Report only sample data and include the browser and assistive technology versions used.

### Yedekleme denemesi / Backup checks

- İki boş tarayıcı profiliyle dene. Bir görev ve bir hatırlatıcı ekle. Aynı dosyayı ikinci kez seçince yeni kayıt oluşmadığını kontrol et.
- Gerçek yedek dosyalarını depoya veya hata bildirimlerine ekleme. Testlerde yalnızca yapay kayıt kullan.
- Test export and restore using two temporary browser profiles. Check cancellation, conflicts and a repeated import. Keep personal files out of commits and issue reports.

### Deneme sayfası / Guided demo

- Deneme sürümünde bir sorun bildirildiğinde önce aynı dil ve adımla yeniden üret. Hatayı gösteren bir test ekle. Düzeltmeyi hem ana panelde hem denemede doğrula. Özel bildirimleri sahibinin izni olmadan yayımlama.
- `node --test tests/pilot.test.cjs` komutu önizleme, iptal, dil, rapor ve çevrimdışı paket kontrollerini çalıştırır. `node checks/build-pilot.mjs` dağıtılabilir HTML üretir.
- Reproduce a report in the stated language and step. Add a failing test, fix the issue and check both the demo and the main app. Keep private reports private. The automated browser check exercises disposable copies of both pages.

### Sesli komut raporu / Voice report

- Panelde ve tek dosyalık ses testinde bir adımı durdur, tekrar dene ve tamamla. Raporda deneme sayısı artmalı ve son hata kodu kalmalı. Yeni test eski sonuçları taşımamalı.
- The Chrome suite simulates the recognizer and checks a real TXT download against the preview. Reproduce hardware problems with sample phrases and note the browser used. Avoid attaching recordings or private tasks. Do not count simulated results as device tests.

### Input meter

The browser suite uses a Web Audio oscillator and a silent stream in isolated pages. It does not open a real microphone. Check that all tracks end on cancel, page exit and normal completion. Keep the local meter independent from speech recognition. The indicator displays the RMS level over short windows on a scale from −60 to 0 dBFS. Three samples at or above −50 dBFS count as a signal. This is a troubleshooting aid. Ambient noise can pass the threshold.

### Modül izinleri / Module permissions

- `node --test tests/modules.test.cjs tests/profiles.test.cjs tests/ui.test.cjs` ile izinleri, eski profilleri ve bekleyen işlemleri kontrol et. Tarayıcı denemesinde İş profilinde CSV indirmeyi kapat. Raporu görüntüle, görevi düzenle, yedek alma seçeneğini kontrol et ve eski tercihi geri yükle.
- Keep the operation list in `web/modules.js` fixed in source. Give new actions the narrowest profile scope. An unrecognized action must stay disabled. Review first-visit behavior and migration of saved preferences before adding a default.
- Check the current session at the action boundary as well as in the UI. Include cancellation, stale approval, read-only and denied-storage cases. Never store credentials, task content or customer identifiers with preferences. The local controls do not enforce server access.
- Run the Chrome suite for both languages. `checks/modules.mjs` covers retained editing, a cancelled CSV export, the offline example, keyboard input and accessibility. Use disposable records and a fresh tab.

### Çalışma alanlarını doğrula / Verify workspace boundaries

- `node --test tests/spaces.test.cjs tests/ui.test.cjs tests/profiles.test.cjs tests/backup.test.cjs` çalıştır. İki ayrı alan oluştur. A alanında örnek proje ve görev ekle. B alanında aynı adı kullan ve farklı teslim tarihi ver. İki sekmenin takvim ve raporlarını karşılaştır. A yedeğini B alanında denediğinde kayıtlar korunmalı.
- Keep the original Personal and default Work keys stable. Directory entries are the named task keys themselves. The first write creates the area and its complete task list together. Never adopt an existing ID, even if only a pack or memory key remains.
- Write through the current profile adapter and scope new storage slots, lock names and change events to the same workspace. Serialize creation with Web Locks where available. Without Web Locks concurrent tabs cannot be fully serialized. Use one tab for changes on those browsers.
- Test v4 and v5 recovery in a fresh browser profile. Exercise cancellation, collisions, storage limits, a stale tab, the viewer and an interrupted write. Ensure a failed selection after a successful write can be recovered by reopening the list. Use synthetic data only.
