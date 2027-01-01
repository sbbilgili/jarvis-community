# Sürüm notları / Changelog

## v0.57.0-rc.300 · Offline archive checks

This update covers rc.250–300. It adds profile-scoped recovery, offline dialogue and 32 version panels. Run Node 20 or newer and use the following commands from the repository root.

```sh
node checks/build-pilot.mjs
node checks/build-versions.cjs
node checks/build-bridge.cjs
node --test --test-concurrency=2
```

Open `dist/Jarvis-rc300-A03.html` and `dist/Jarvis-rc300-Kopru.html` after building. The local rc.300 suite passed 6,258 tests. A03 remains under review. The second English 100-record benchmark and the English restore flow timed out. Physical-device testing is pending. This build does not enable live access.


## v0.57.0-rc.249 · A aşaması · İki iptal ve yeni vade

Add reviewed 10-second snooze and scoped recovery of up to 32 consecutive reminder changes. Verify two dismissals and one changed due time in offline Chromium across process restarts in Turkish and English.

## v0.57.0-rc.248 · A aşaması · Kesintili onarım

Test interrupted receipt repair across browser processes. Recover the last verified dismissal only from its exact prior state and retain matching receipts after clock rollback.

## v0.57.0-rc.247 · A aşaması · Uyarı depolarının eşitlenmesi

Reconcile outstanding reminder receipts on focus after staggered storage recovery. Exercise cancellation during tab closure in Chromium.

## v0.57.0-rc.246 · A aşaması · Çift kota

Wait for the transaction to commit before announcing. Keep due rows visible under dual storage pressure and reconcile after both tabs close.

## v0.57.0-rc.245 · A aşaması · Uyarı geçmişi

Coordinate reminders across tabs with a scoped IndexedDB receipt mirror and visible uncertainty on storage failures. Add offline Turkish and English quota and corruption tests.

## v0.57.0-rc.244 · A aşaması · W01–W08

Unify offline W01–W08 checks and distinguish physical acceptance from simulated results. Document repeated reminders after quota or receipt failures.

## v0.57.0-rc.243 · Profil değişiminde ses izni

Check the active profile before processing recognition events. Test two disconnects, delayed recognition start, profile switching and fresh consent in both languages.

## v0.57.0-rc.242 · Ses, klavye ve yeniden izin

Renew review controls on disconnect and cancel queued approvals. Exercise three spoken commands, keyboard fallback and fresh consent with npm run accept:three-turn.

## v0.57.0-rc.241 · Yeniden bağlantıda dinleme izni

Invalidate idle voice consent and pending prompts on disconnect. Reject retired speech events and test fresh consent, approval and reload with npm run accept:reconnect.

## v0.57.0-rc.240 · Ses kesintisinden klavyeye geçiş

Retire interrupted speech sessions, bound incomplete readout and preserve keyboard input. Check delayed speech events, explicit approval and reload with npm run accept:keyboard.

## v0.57.0-rc.239 · Uyku dönüşünde tek uyarı

Serialize wake summaries with IndexedDB when Web Locks are missing. Verify tab closure, cancellation and rescheduling in Turkish and English with npm run accept:wake.

## v0.57.0-rc.238 · Uçtan uca kurtarma

Run six offline recovery scenarios across two profiles with npm run accept:recovery. Measure duplicate wake alerts without Web Locks separately.

## v0.57.0-rc.237 · Kaynak profil kaybından kurtarma

Transfer the verified second backup to an independent profile and recover after source profile loss with fresh consent and no replay.

## v0.57.0-rc.236 · İkinci yedekleme ve kurtarma

Renew a restored profile backup with explicit consent and retain edited tasks, reminders, notes and deletion history across interrupted recovery.

## v0.57.0-rc.235 · Birleşen kayıtların temiz profilde kurtarılması

Back up merged records with explicit consent and restore active tasks and identity history into a fresh profile without replay.

## v0.57.0-rc.234 · Not ve hatırlatıcı seçimi

Choose task details, note and reminder independently. Verify the merged record before one atomic write.

## v0.57.0-rc.233 · Karma yedek önizlemesi

Review additions, edits and deletion conflicts together. Confirm each task and save all decisions in one transaction.

## v0.57.0-rc.232 · Çoklu silme ve düzenleme çakışmaları

Review multiple deletion conflicts by task ID. Require an explicit choice and confirmation for each task and commit all decisions atomically.

## v0.57.0-rc.231 · Silme ve düzenleme çakışması

Resolve a source deletion against a receiver edit with fresh consent. Preserve the local note, reminder and deletion history in one atomic decision.

## v0.57.0-rc.230 · Yeni ve silinen görevleri karşılaştırma

Compare new, edited and deleted tasks by identity. Require preserved deletion history and separate consent before updating a receiver copy.

## v0.57.0-rc.229 · Alıcı profilinde yedek yenileme

Preview and approve newer field edits in a separate synthetic receiver. Commit one complete replacement and reject stale or duplicate revisions.

## v0.57.0-rc.228 · Bağımsız profilde kurtarma

Bind a synthetic backup to a separate browser profile. Check consent and prevent duplicate restores after source profile deletion.

## v0.57.0-rc.227 · Yedek yenilemede kapanış

Check the last complete backup on open. Test browser closure during renewal and after commit before the panel receives a reply.

## v0.57.0-rc.226 · Güncel yedekten ikinci kurtarma

Require separate consent to replace the consumed backup with the edited revision. Reject stale and mismatched packets on a second recovery.

## v0.57.0-rc.225 · Onarım beklerken düzenleme

Save local edits while the vault is full. Validate the latest revision and repair the marker without replacing newer task data.

## v0.57.0-rc.224 · Dolu yedek deposunda onarım

Keep verified tasks available when acknowledgement runs out of space. Retry only the missing marker under the profile lock.

## v0.57.0-rc.223 · Bildirim öncesi kapanış

Verify the restored row before filling a missing vault acknowledgement. Never replay the restore.

## v0.57.0-rc.222 · İki depoda kurtarma

Transfer a synthetic backup into a separate database. Require fresh consent after primary loss and reject corrupt, foreign or repeated backups.

## v0.57.0-rc.221 · Çoklu geri yükleme

Validate the complete restore batch and test quota exhaustion, interruption, rollback and restart without replay.

## v0.57.0-rc.220 · Yedekleme ve kurtarma

Create and verify synthetic profile backups. Compare revisions and restore selected tasks with linked notes and reminders.

## v0.57.0-rc.219 · Sekme kapanırken profil değişimi

Handle profile switches across tab closure before and after restore commit. Abort unfinished restores on page exit and reject stale confirmations.

## v0.57.0-rc.218 · İki profilde kurtarma

Bind synthetic restores to the current profile, backup and session. Check both profiles on restart.

## v0.57.0-rc.217 · Yalıtılmış ana panel

Integrate recovery in an isolated task panel. Verify linked notes and reminders after conflicts and interrupted writes.

## v0.57.0-rc.216 · Sessiz kapanış

Reconcile saved synthetic decisions after silent tab closure. Test stale consent and full browser restarts with no notification.

## v0.57.0-rc.215 · İki sekmede tek karar

Resolve concurrent retries atomically and refresh the other tab from the validated local record. Invalidate stale approvals.

## v0.57.0-rc.214 · Yazma kesintisi

Recover intact synthetic copies after a pre-commit browser interruption. Require fresh field choices and consent before retrying.

## v0.57.0-rc.213 · Yanıt kaybı

Persist synthetic merge decisions transactionally. Reopen without reapplying the merge or restoring pending approvals. Test offline browser restarts and an outdated second tab.

## v0.57.0-rc.212 · Alan birleştirme

Preview and merge independent offline changes to a synthetic task. Require explicit per-field conflict choices and confirmation. No change to live sync.

## v0.57.0-rc.211 · Çevrimdışı çakışma

Compare two synthetic offline branches with a shared base. Require an explicit choice and confirmation for edit versus deletion, preserve both inputs and validate the history when reopening. No change to live sync.

## v0.57.0-rc.210 · Kimlikli yapay yedek

Test stable synthetic task, note and reminder identifiers and a deletion history. Validate older backup structures without matching ambiguous titles. No changes to live imports.

## v0.57.0-rc.209 · Tarihli yedekler

Compare two synthetic backups against a current workspace. Preserve newer edits as originals, label conflict copies by date and require additional permission for selected deletions. No live data migration.

## v0.57.0-rc.208 · Profil ve yedek kontrolü

Add an isolated two-profile restore exercise. Bind evidence and one-use consent to the selected profile and backup. Verify both restore orders with disposable browser profiles. No live data migration.

## v0.57.0-rc.207 · Tamamlanma kaydı

Add a synthetic restart trial and a standalone preview for missing or malformed restore receipts. Require fresh approval before metadata-only repair. Block uncertain evidence and keep workspace records intact.

## v0.57.0-rc.206 · Tarayıcı yeniden başlatma

Verify full Chromium restarts with disposable profiles, unique database markers and strict IndexedDB transactions in the isolated recovery fixture. No changes to the live restore path.

## v0.57.0-rc.205 · İki sekmede kurtarma

Test the same synthetic backup in two ephemeral Chromium tabs. Check closing a tab before and after transaction completion, competing edits, fresh consent and reopening. Live restore behavior is unchanged.

## v0.57.0-rc.204 · Ortak kurtarma

Add an offline two-panel restore trial with independent one-use approvals, stale edit protection and a shared simulated commit receipt. No live data migration.

## v0.57.0-rc.203 · Güvenli kurtarma önizlemesi

Add a standalone synthetic recovery preview using the existing comparison engine. Preserve local notes, isolate conflicted tasks, exclude ambiguous reminder times and invalidate one-use confirmation after cancellation, quota failure or simulated restart. No change to live profile storage.

## v0.57.0-rc.202

Keep the existing workspace schema. Remember delivered reminder occurrences across cold starts of the loopback app, scoped to the current profile and workspace. Keep due rows visible, respect view-only mode, and allow rescheduled occurrences to alert again. A damaged or unwritable receipt store must not block a due reminder or overwrite tasks. Preserve the three independent device trials and offline panel.

## v0.57.0-rc.201

Open Smart Hub, the two-client Hub and the four simulated displays from one portable panel. A route only names an exercise. Each visit starts in a new sandbox with no inherited pairings, readings, camera frame, summary or pending approvals. Cancel with Escape or the exit button. Test navigation history, the first rendered frame and all six directed transitions on narrow and wide screens.

## v0.57.0-rc.200

Keep only undelivered synthetic profile and link notices in the simulated transport during offline restart. Retire pre-restart notices at the hub. Verify one display per explicit consent across four screens and two profiles.

## v0.57.0-rc.199

Bind selection to the current endpoint. Reject retired mobile connections before clearing a fresh grant. Keep offline desktop targets local. Deliver stale notices in reverse order on simulated reconnect and check all four devices across both profiles.

## v0.57.0-rc.198

Start in Personal. Separate the four screens into two fixed pairs. Reset unfinished pairing challenges, task grants, queued approvals and recovery handles on profile changes. Preserve the optional shared rehearsal.

## v0.57.0-rc.197

Add Field to the shared display panel. Cover all twelve directed target changes before and after consent, stale deliveries, interruptions and center restarts. Keep three-device regression coverage.

## v0.57.0-rc.196

Support offline Field edits and same-label replacement with a fresh ID. Invalidate stale fixture actions and check consent after reconnection. Run browser cases in separate Chromium instances.

## v0.57.0-rc.195

Add an isolated Field preview and two synthetic field team profiles. Reuse the single-use display lifecycle. Exercise interruption, cross-device rejection and expiry. Monitor geolocation calls in the browser checks.

## v0.57.0-rc.194

Reject delayed selections from retired mobile sessions before clearing current consent. Check all three paired screens after lost acknowledgements, including stale handoffs during a new recovery.

## v0.57.0-rc.193

Add Watch to the shared display panel. Route pairing, task consent, interruption and expiry to the selected instance. Test delayed approvals and all six directed target changes.

## v0.57.0-rc.192

Add a Watch preview using the Pocket display lifecycle with separate pairing codes and instance-local grants. Check interruptions during consent and display, including attempts to reuse Pocket permissions.

## v0.57.0-rc.191

Retire clients on shutdown and skip unchanged screen writes. Check one continuous Desk and Pocket lifecycle in both directions, including stale approvals after pairing again.

## v0.57.0-rc.190

Validate simulated link and profile notifications against their originating session. Reject late and duplicate events without resetting current approvals, handoffs or timers. Add 68 tests.

## v0.57.0-rc.189

Separate mobile connectivity from device pairing. Reject old client handles, offline selections and handoff attempts after reconnect. Add 42 tests.

## v0.57.0-rc.188

Isolate Desk and Pocket tasks by active profile. Retire client handles and pending codes on profile changes. Add 34 tests and browser coverage for both directions.

## v0.57.0-rc.187

Retire both simulated client sessions on centre restart. Clear displays, handoff and pairing state. Verify no replay in 68 new tests and on the first browser frame.

## v0.57.0-rc.186

Simulate a dropped acknowledgement after one display. Bind handoff to the opposite client, discard the previous selection and reject replays. Add 68 tests.

## v0.57.0-rc.185

Scope desktop and mobile approvals to one selection. Consume before display and reject stale or duplicate deliveries. Add an in-memory display count and 66 tests.

## v0.57.0-rc.184

Connect simulated Desk and Pocket to one personal profile. Require target-specific approval. Add 51 tests and a standalone two-screen rehearsal.

## v0.57.0-rc.183

Clear Pocket selections, grants and summaries on lock and sleep. Bind wake to one sleep cycle and require a fresh unlock gesture. Verify the first browser frame after wake.

## v0.57.0-rc.182

Add an offline Pocket simulator, a single-use summary permission, revocation and profile isolation. Include a standalone preview and tests.

## v0.57.0-rc.181

Add a two-session shutdown control and 32 continuous Desk lifecycle tests. Verify the complete recovery path in a browser at two widths.

## v0.57.0-rc.180

Limit each Desk verification round to 15 seconds. Retire both sessions on timeout and ignore late replies during recovery. Add 28 tests and a single-reply delay control.

## v0.57.0-rc.179

Bind Desk replies to a single verification round. Ignore superseded and duplicate replies. Exercise all 24 delivery orders, including incorrect current and prior results.

## v0.57.0-rc.178

Reject mismatched Desk results and retire both sessions without replay. Add a reply selector, a change counter and 32 recovery tests.

## v0.57.0-rc.177

Discard transient centre authorization on restart. Check the same device operation using two fresh pairing keys. Reject prior readback requests, grants and duplicate commits.

## v0.57.0-rc.176

Separate the reassignment commit from its acknowledgement. Keep both displays locked until fresh pairing and explicit readback of the same operation. Reject stale requests and duplicate commits.

## v0.57.0-rc.175

Preview both synthetic Desk assignments and apply them in one step. Retire display grants before preview. Reject stale approvals and require fresh pairing after commit.

## v0.57.0-rc.174

Scope task lists and display permissions to the active simulated profile. Invalidate outstanding codes, gestures, approvals and wake cycles across profile switches. Retain the shared rehearsal as a separate option.

## v0.57.0-rc.173

Run two isolated Desk simulations together. Keep one selected screen, require per-device consent, and clear expired or revoked views without failover.

## v0.57.0-rc.172

Isolate same-name Desk targets by serial. Retire pending approvals, sessions, readings, gestures and wake cycles on every switch. Keep per-device idle preferences in memory.

## v0.57.0-rc.171

Bind simulated wake to the owner and sleep cycle. Clear the summary on sleep and keep the display locked on resume. Check the first animation frame and DOM mutations.

## v0.57.0-rc.170

Add an opt-in Desk inactivity lock. Expire pending and visible task grants, reject stale gestures and keep task deadlines independent.

## v0.57.0-rc.169

Clear Desk selections, permissions and readings on privacy lock. Block task display until the paired owner unlocks, selects and approves again.

## v0.57.0-rc.168

Replace a synthetic task while disconnected. Ignore obsolete selections without clearing a newer view. Require fresh pairing, selection and consent.

## v0.57.0-rc.167

Invalidate Desk selections on synthetic edits and deletions. Reject stale events even when the same task is selected again.

## v0.57.0-rc.166

Add a single-use Desk task display bound to the current owner and selection. Clear the selection and display on cancellation, expiry, link loss and session changes. Cover stale tickets and retained views.

## v0.57.0-rc.165

Separate the Desk ownership decision from response delivery. Block reads until explicit revalidation. Test cancellation, replay, recovery expiry and stale responses after a new owner pairs.

## v0.57.0-rc.164

Bind pairing requests, delayed approvals, cancellation and read access to separate simulated desktop and mobile clients. Invalidate competing approvals on commit. Exercise both delivery orders and offline restart.

## v0.57.0-rc.163

Add a standalone Jarvis Desk simulator with explicit pairing, strict capability and version checks, short-lived display data, and offline restart. Add deterministic tests and browser checks for denied interfaces.

## v0.57.0-rc.162

Recreate camera and motion interfaces when invalidating a client. Reject callbacks held across session boundaries. Exercise device replacement, incompatible firmware, link loss and restart in a single fixture with fresh consent checks.

## v0.57.0-rc.161

Separate synthetic serials from slot labels. Retire both clients’ handles, readings, frame requests and motion tickets on replacement. Require a serial match and fresh consent, retaining existing compatibility restrictions.

## v0.57.0-rc.160

Add a profile-scoped synthetic inventory and enforce firmware capabilities for lamp, sensor, plug, camera frame and motion access. Drop stale targets and grants on version changes.

## v0.57.0-rc.159

Separate camera motion from single-frame consent. Reject stale, duplicate, out-of-order and cross-client events. Clear event access on profile changes, restart and mobile link loss.

## v0.57.0-rc.158

Add a one-use synthetic camera request per client and profile. Clear the canvas on cancellation, expiry, profile switch and loss of visibility. Test pixel clearing and stale approvals.

## v0.57.0-rc.157

Replace the invalidated pending mobile reply after a device revocation without moving the deadline. Show per-client read permission counts. Cover mixed device grants, profile changes and timeout in the shared hub.

## v0.57.0-rc.156

Show the mobile reply deadline. Preserve existing grants on a timely single-use reply. Reject superseded, foreign and repeated responses without extending the deadline.

## v0.57.0-rc.155

Add a synthetic mobile contact timeout, isolate the last permitted mobile readings during silence, and reject delayed liveness replies and profile notices across sessions.

## v0.57.0-rc.154

Simulate independent mobile link loss. Clear mobile device handles and grants, preserve authorized desktop reads and reject pre-disconnect notices. Require fresh confirmation and consent on reconnect.

## v0.57.0-rc.153

Add two read-only views with independent consent, shared revocation, delayed notices and profile isolation. Reject obsolete or replayed notices and stale reader handles.

## v0.57.0-rc.152

Isolate the simulated Home and Work inventories. Reject delayed, replayed and expired readings. Clear the profile on hub restart or page hide. Keep the dashboard read-only.

## v0.57.0-rc.151

Add a seven-device read-only dashboard with independent read consent, explicit refresh, expiring values and immediate removal on revocation. Keep simulated link changes separate from the panel API.

## v0.57.0-rc.150

Add independent session energy limits and one dismissible panel warning per plug. Ignore equality, invalid samples and gaps. Clear warning state on revocation, simulated reset, disconnection or restart.

## v0.57.0-rc.149

Show per-plug measured time, skipped intervals and energy for active grants. Baseline each session on its first accepted sample, drop contributions on revocation and exclude gaps across disconnection or meter reset.

## v0.57.0-rc.148

Add a dual-plug simulator with one clock, independent read permissions and separate energy baselines. Reject cross-device packets, copied handles and old sessions. Require a new grant after reconnect or simulated reset.

## v0.57.0-rc.147

Add a simulated read-only P1 energy meter to the sensor hub. Reject expired, duplicate, malformed and inconsistent pairs. Invalidate queued readings on revocation and bundle the offline plug demo.

## v0.57.0-rc.146

Simulate a restart after a late receipt is consumed but before its reply reaches either mobile. Preserve the uncertain outcome, invalidate both proofs and retain manual lamp settings without replay.

## v0.57.0-rc.145

Simulate two mobile clients racing to read one delayed receipt. Bind identity proofs to clients and consume both before reading. Test both orders, cancellation, replay and manual overrides.

## v0.57.0-rc.144

Preserve the expected operation after uncertain readback. Simulate late arrivals, reject mismatches and duplicates, and require new identity and consent for a single read. Never replay the disconnected desktop command.

## v0.57.0-rc.143

Bind simulated receipts to the device, revision and operation time. Close ambiguous reads without replay. Add selectable faults and manual override tests.

## v0.57.0-rc.142

Simulate a lost desktop reply after lamp actuation. Retire the old session, require fresh mobile verification and one-use read consent, and distinguish the original effect from a manual override.

## v0.57.0-rc.141

Serialize competing desktop and mobile pairing requests in the synthetic hub. Block stale grants, copied sessions and repeated approvals. Keep manual brightness through hub restarts.

## v0.57.0-rc.140

Restart the synthetic pairing session without restoring challenges, grants, buffered packets or approvals. Preserve lamp state and show the retired receiver alongside its replacement.

## v0.57.0-rc.139

Invalidate synthetic room bindings on moves and replacements. Reject retired callbacks and buffered readings. Require fresh label verification and one-use approval.

## v0.57.0-rc.138

Bind synthetic motion and lux readings to fixed room IDs and one lamp each. Reject ambiguous labels, stale callbacks and mismatched targets. Preserve local overrides on room switches.

## v0.57.0-rc.137

Require independent motion and light grants. Expire previews with the older observation and prevent threshold oscillation from rearming a suggestion.

## v0.57.0-rc.136

Add a five-second single-use brightness suggestion for synthetic M1 motion. Preserve manual overrides and reject stale confirmations.

## v0.57.0-rc.135

Drop both read grants on link loss. Reject queued sensor packets and acquisition clock skew after reconnect. Add replay controls to the offline preview.

## v0.57.0-rc.134

Add isolated synthetic temperature and motion streams, bounded freshness, sequence checks, revocation and an offline Smart Hub preview.

## v0.57.0-rc.133

Restart the in-memory scene controller without restoring prior approvals. Reconcile synthetic device receipts, preserve manual control and preview only remaining actions.

## v0.57.0-rc.132

Add two synthetic lighting scenes with per-action results. Filter unsupported actions, require fresh consent for unfinished work and preserve manual overrides.

## v0.57.0-rc.131

Validate on, off, brightness, color and timed brightness changes separately. Stop live commands on disconnect or manual intervention. Preserve device capabilities through simulated firmware changes.

## v0.57.0-rc.130

Stage a simulated bulb update in the inactive slot, check it again before trial boot and commit only after health confirmation. Reject expired approvals and old commands across rollback.

## v0.57.0-rc.129

Simulate power loss, planned shutdown and restart. Drop pending commands and approvals, preserve revocation and distinguish previous effects from the current setting. Require a read-only review after a lost result.

## v0.57.0-rc.128

Add a two-room brightness fixture with explicit target selection, one-use consent, expiry and duplicate rejection. Separate device acceptance, application and reported state.

## v0.57.0-rc.127

Share a single synthetic task summary with a paired mobile fixture. Separate sharing consent from pairing. Clear revoked cards and reject late responses after switching profiles.

## v0.57.0-rc.126

Restart synthetic client sessions without restoring old permissions. Import unseen notifications from a recognized queue snapshot and require new consent for actions.

## v0.57.0-rc.125

Add three offline client fixtures with single-use pairing, per-target notification deduplication, revocation, profile switching and expiry checks on delivery.

## v0.57.0-rc.124

Coordinate two simulated jobs on a single draft. Invalidate competing approvals, distinguish interrupted writes from pending verification and protect user edits from stale undo.

## v0.57.0-rc.123

Separate window selection, field validation, buffered typing and readback in an offline fixture. Require fresh consent for undo and its verification.

## 0.57.0-rc.122 · 27 Aralık 2026

Türkçe Q, Türkçe F ve ABD İngilizcesi için sanal tuş eşlemesi, çok satırlı taslak ve gönderim engeli eklendi. Önceki üç izin türü ve ana veriler korundu.

## 0.57.0-rc.121 · 27 Aralık 2026

Fare, klavye ve pencere için bağımsız yapay izinler, basılı girdi takibi, acil durdurma kilidi ve alan bazında geri alma eklendi. Ana veri biçimi ve başlatıcı korundu.

## 0.57.0-rc.120 · 27 Aralık 2026

İki yapay pencereyle tek izin, önizleme, açık onay, denetimli değişiklik ve ayrı onaylı geri alma eklendi. Salt okunur hedef kontrolü D aşamasıyla ortak. Ana kayıt biçimi değişmedi.

## 0.57.0-rc.119 · 27 Aralık 2026

Yazı boyutu ve gri seviye farkı normalleştirmesi, Türkçe işaret denetimi, ikinci okuyucu karşılaştırması ve yeni bağımsız ölçüm eklendi.

## 0.57.0-rc.118 · 27 Aralık 2026

Pillow ve FreeType ile bağımsız Türkçe görüntü testi, sınıf bazlı ölçümler, hata analizi ve çevrimdışı rapor eklendi. Okuyucu ve izin eşikleri değiştirilmedi.

## 0.57.0-rc.117 · 27 Aralık 2026

Türkçe OCR provası, tema ve ölçeğe göre etiket karşılaştırması, hassas alan kırpma ve yanlış kabul ölçümü eklendi. rc.116 provası korundu.

## 0.57.0-rc.116 · 27 Aralık 2026

Bağımsız yapay OCR provası, izinli alan kırpma, maskeleme, tam etiket eşleşmesi ve tek kullanımlık okuma eklendi. Uygulama başlatıcısı, gerçek erişim ve kayıt biçimi değişmedi.

## 0.57.0-rc.115 · 27 Aralık 2026

Tek pencere izin provası, C++ oturum denetimi, Win32 kaynakları ve derleme dışında tutulan salt okunur UI Automation taslağı. Ana uygulamanın başlatıcısı ve kayıt biçimi değişmedi.

## 0.57.0-rc.114 · 27 Aralık 2026

Bağımsız sahte pencere deneyi, tek kullanımlık gözlem izni, ölçek ve hedef denetimleri eklendi. Ana panel ve kayıt biçimi korundu.

## 0.57.0-rc.113 · 27 Aralık 2026

Ana panelde görev ve hatırlatıcı satırlarını numara veya tam başlıkla gösterme eklendi. Belirsizlikte, değişen görünümde ve profil geçişinde işaret korunmaz. Kayıt biçimi ve filtre uygulama komutları korunur.

## 0.57.0-rc.112 · 27 Aralık 2026

Ana panelde beş dosya okuyucu ve yapay araştırma için ortak seçim alanı eklendi. Araçlar ayrı tarayıcı çerçevelerinde açılır. Dosya okuma, araştırma ve görev hafızasının izinleri ayrı kalır. Kalıcı veri biçimi değişmedi.

## 0.57.0-rc.111 · 27 Aralık 2026

Ana panelden ayrı sekmede açılan araştırma denemesi eklendi. Gönderim önizlemesi, tek onay, iptal, satır alıntısı, çelişki ve eşleşme yok durumları yalnızca yerel sahte sağlayıcıyla çalışır. Mevcut kayıt biçimleri değişmedi.

## 0.57.0-rc.110 · 27 Aralık 2026

Ana panele profil ve alan bazlı görev hafızası eklendi. Önizleme, tek kullanımlık onay, düzeltme ve unutma ayrı adımlardır. Mevcut görev ve sohbet kayıtlarının biçimi değişmedi.

## 0.57.0-rc.109 · 27 Aralık 2026

Seçili kaynak dosyasında izinli salt okunur arama ve numaralı satır alıntıları eklendi. Hassas içerik şüphesinde tüm dosya kapatılır. Yeni bağımlılık ve veri biçimi değişikliği yok.

## 0.57.0-rc.108 · 27 Aralık 2026

Çevrimdışı XLSX hücre sorgusu, sayfa kaynağı, formül ve ilişki kontrolleri eklendi. DOCX ve XLSX ayrı izin listeleriyle aynı sınırlı arşiv okuyucusunu kullanır. Kayıt biçimi değişmedi.

## 0.57.0-rc.107 · 27 Aralık 2026

İzinli DOCX okuyucu, paragraf alıntıları, arşiv sınırları ve etkin içerik kontrolleri eklendi. Ana panelin veri biçimi değişmedi.

## 0.57.0-rc.106 · 27 Aralık 2026

Ayrı çevrimdışı PDF okuyucu, sayfa ve alıntı ile alan yanıtı, çelişki ve izin kontrolleri eklendi. PDF.js yalnız bu önizlemede kullanılır. Veri biçimi değişmedi.

## 0.57.0-rc.105 · 27 Aralık 2026

Yerel TXT okuyucuya kaynaklı alan yanıtı eklendi. Eksik veya çelişkili değerler için yanıt uydurulmaz. Dosya değişikliği, temizleme ve sekmenin gizlenmesi soruyu, yanıtı ve kaynağı kaldırır. Beş Node testi ve Chromium denetimi eklendi.

## 0.57.0-rc.104 · 27 Aralık 2026

Sohbet düğmelerinde otomatik Enter tekrarı engellendi. Metin kutusunda yazma davranışı korundu. Türkçe ve İngilizce ana panel testleri söz kesme, takip sorusu, geç yanıt ve profil değişimini birlikte kapsıyor.

## 0.57.0-rc.103 · 27 Aralık 2026

Çevrimdışı uyandırma denemesine kapalı mod eklendi. Düğmede basılı Enter artık ikinci bir deneme başlatmıyor. Tanıma ve tek onay modülleri kapatıldığında bekleyen olaylar, onay ve sonuçlar geçersizleşiyor. Açık bir mikrofon oturumu başlatılmıyor.

## 0.57.0-rc.102 · 27 Aralık 2026

Sağlayıcının iptali yok sayması durumunda sunucunun yanıtı veya JSON gövdesini süresiz beklemesi düzeltildi. Tek süre sınırı iki adımı da kapsar. Dört saniyelik istek aralığı korunur. Beş Node testi ve Türkçe / İngilizce tarayıcı kontrolü eklendi.

## 0.57.0-rc.101 · 27 Aralık 2026

Mikrofon onay penceresinde Enter tuşunun otomatik tekrarı istemsiz başlangıç veya iptal üretebiliyordu. Başlatma, adım seçimi, tekrar deneme ve yazıdan mikrofona geçiş ortak bir denetim kullanıyor. Gerçek ses girişini durdurma yolu korundu. 28 Node ve 24 Chromium senaryosu eklendi.

## 0.57.0-rc.100 · 27 Aralık 2026

Mikrofonsuz simülasyon başlarken odağın Durdur düğmesine geçmesiyle oluşan yanlış durdurma önlendi. Sesli oturumun durdurma davranışı korundu. 18 Node testi ve 8 Chromium senaryosu eklendi.

## 0.57.0-rc.99 · 27 Aralık 2026

Yazılı prova sonunda başlangıç düğmesine taşınan otomatik Enter tekrarları engellendi. Yeni tuş basışı ve tıklama korundu. 16 Node testi ve 8 Chromium senaryosu eklendi.

## 0.57.0-rc.98 · 27 Aralık 2026

Mikrofonsuz simülasyon durduğunda veya süre dolduğunda Enter ile yanlışlıkla yanıt kaybı önlendi. Boş prova yeniden başlatılabilir. 26 Node testi ve 14 Chromium senaryosu eklendi.

## 0.57.0-rc.97 · 27 Aralık 2026

Yazılı provayı elle durdurduktan sonra ikinci Enter artık önceki yanıtları silmiyor. Boş provada hızlı yeniden başlatma korundu. 24 Node testi ve 12 Chromium senaryosu eklendi.

## 0.57.0-rc.96 · 27 Aralık 2026

Yazılı provada zaman aşımından sonra Enter ile tamamlanmış yanıtların yanlışlıkla silinmesi önlendi. Boş provanın hızlı yeniden başlaması korundu. 30 Node testi ve 12 Chromium senaryosu eklendi.

## 0.57.0-rc.95 · 27 Aralık 2026

Sesli provanın süresi dolduğunda Enter'ın yanlışlıkla yeni bir simülasyon başlatıp tamamlanan yanıtı silmesi önlendi. Dinleme, yeniden deneme ve yazıya geçiş için 48 otomatik test ve 18 Chromium senaryosu eklendi.

## 0.57.0-rc.94 · 27 Aralık 2026

Sesli provayı durdurduktan sonra ikinci Enter ile mikrofonsuz provanın açılıp geçmişin silinmesi düzeltildi. İkinci ve üçüncü turda yazıya geçiş aynı korumayı kullanıyor. 30 Node ve sekiz Chromium senaryosu eklendi.

## 0.57.0-rc.93 · 27 Aralık 2026

Üç turlu provada mikrofon onayından vazgeçildikten sonra ikinci Enter ile yeni prova başlatılması önlendi. İlk onay, tekrar deneme ve yazıdan sese dönüş ortak iptal davranışını kullanıyor. 18 Node ve dört Chromium senaryosu eklendi.

## 0.57.0-rc.92 · 27 Aralık 2026

Mikrofona dönüş onayının süresi dolunca ikinci Enter'ın mikrofonsuz prova başlatıp önceki yanıtı silmesi düzeltildi. Durum mesajı normal sekme sırasını değiştirmeden odak alabiliyor. 24 Node ve dört Chromium senaryosu eklendi.

## 0.57.0-rc.91 · 27 Aralık 2026

Gecikmiş mikrofon izni için bağımsız sistem ve geçen süre saatleriyle 24 Node testi ve altı Chromium senaryosu eklendi. İlk tur zaman aşımı ve yeniden deneme sayısı için eski tarayıcı beklentileri güncellendi. Çalışan uygulamada yalnız sürüm bilgisi değişti.

## 0.57.0-rc.90 · 26 Aralık 2026

Sesli provada sayaç artık teklif, yazılı yanıt ve sese dönüş arasında ortak. Saat geri alındığında kalan süre artmıyor. On otomatik test ve çevrimdışı Chromium kontrolü eklendi.

## 0.57.0-rc.89 · 26 Aralık 2026

Özel denemelerde yazıya geçiş teklifi veya yazılı yanıt süresi sona erdiğinde Enter ile yanlışlıkla yeniden prova başlatma düzeltildi. İki dilde 32 test eklendi.

## 0.57.0-rc.88 · 26 Aralık 2026

İki ses gecikmesi denemesinde süre dolduğunda klavye odağı kendi bölüm başlığına döner. Yazıya geçiş ve gecikmiş sayfa dönüşü dahil 20 kontrol eklendi.

## 0.57.0-rc.87 · 26 Aralık 2026

İki ses gecikmesi denemesi iptal edildiğinde klavye odağı kendi bölüm başlığına döner. Yazıya geçiş sonrası iptal dahil 24 kontrol eklendi.

## 0.57.0-rc.86 · 26 Aralık 2026

Özel denemede iptal, klavye odağını bölüm başlığına döndürür. Yazıya geçildiğinde veya sonraki tur yeniden denendiğinde de başlangıç bölümü korunur. On özel denemenin iki dildeki iptal beklentileri güncellendi ve 16 kontrol eklendi.

## 0.57.0-rc.85 · 26 Aralık 2026

Üç ana seçenek görünür kaldı. On özel senaryo kapalı açılan yerel details öğesinde toplandı. Etiketler kısaltıldı. Türkçe ve İngilizce için 23 otomatik kontrol ve bağımsız Chromium testi eklendi.

## 0.57.0-rc.84 · 26 Aralık 2026

İlk turda birden çok nihai sonuç geldiğinde yazıyla devam seçeneği sunulur. Oturumun asıl bitiş zamanı korunur. Türkçe ve İngilizce mikrofonsuz örnek ve 15 yeni otomatik test eklendi.

## 0.57.0-rc.83 · 26 Aralık 2026

İlk yanıt örnekle eşleşmediğinde yazıyla devam seçeneği sunulur. Oturumun asıl bitiş zamanı korunur. Türkçe ve İngilizce mikrofonsuz örnek ve 11 yeni otomatik test eklendi.

## 0.57.0-rc.82 · 26 Aralık 2026

İlk turda konuşma algılanmadığında yazıyla devam seçeneği sunulur. Oturumun asıl bitiş zamanı korunur. Türkçe ve İngilizce mikrofonsuz örnek ve 15 yeni otomatik test eklendi.

## 0.57.0-rc.81 · 26 Aralık 2026

İlk tanıma zaman aşımında tek kullanımlık yazılı devam eklendi. 60 saniyelik bitiş zamanı sabit. Mikrofonsuz prova ve 11 yeni otomatik test eklendi. Önceki iki geç kapanış testi yeni seçeneği de doğruluyor.

## 0.57.0-rc.80 · 26 Aralık 2026

Ses tanıma olayları işlenmeden önce oturum süresi kontrol edilir. Geç gelen kapanış bekleyen yanıtı başlatmaz. Türkçe ve İngilizce için 20 test eklendi.

## 0.57.0-rc.79 · 26 Aralık 2026

Durdurma hatası artık ağ hatası dahil diğer hata kodlarıyla aynı satırda raporlanır. Manuel durdurma hatası yinelenmez. 11 otomatik test eklendi.

## 0.57.0-rc.78 · 26 Aralık 2026

Zaman aşımına eşlik eden durdurma hatası önizleme ve TXT dosyasına eklendi. Başarılı tekrar aynı adımın son hata çiftini korur. Yeni hata önceki çifti değiştirir. Normal zaman aşımının alanları değişmedi.

## 0.57.0-rc.77 · 26 Aralık 2026

Mikrofon testi artık başarısız durdurmayı stop-unverified olarak bildirir. TR ve EN uyarısı test ekranında görünür. Manuel durdurma, kapanış, zaman aşımı ve normal durdurma için sekiz test eklendi.

## 0.57.0-rc.76 · 26 Aralık 2026 · Ön sürüm

- Ana panelde ses tanımayı durdurma hatası ayrı bir uyarı alanında gösterilir. Yazılı görevler ve onay ekranı kullanılabilir.
- Preserve a bilingual microphone warning across task updates and language switches without replacing the pending review.

## 0.57.0-rc.75 · 26 Aralık 2026 · Ön sürüm

- Sesli Sohbet artık durdurma isteği hata verdiğinde mikrofon durumunun doğrulanamadığını bildiriyor. Uyarı Tek komut ve üç turlu provada, dil değişse bile görünür kalıyor.
- Report recognition abort exceptions in voice chat without claiming the microphone is off. Ignore retired recognition results.

## 0.57.0-rc.74 · 26 Aralık 2026 · Ön sürüm

- Dil onayından önce etkin ses girişi için durdurma istenir. Geç gelen tanıma sonuçları taslağa eklenmez.
- Retire pending speech before the language prompt. Do not automatically resume recognition after dismissal.

## 0.57.0-rc.73 · 26 Aralık 2026 · Ön sürüm

- Tek komut taslağı, üç turlu prova açıkken de dil değişimi öncesinde kontrol edilir. İki taslak için tek onay yeterlidir.
- Check both voice chat drafts before a language switch. Keep focus on the visible editor after cancellation.

## 0.57.0-rc.72 · 26 Aralık 2026 · Ön sürüm

- Üç turlu provada gönderilmemiş metin varken dil değişimi için onay eklendi. Vazgeçildiğinde ilk süre geçerliyse metin alanına dönülür.
- Confirm language changes before discarding unsent practice text. Recheck the original deadline after dismissal.

## 0.57.0-rc.71 · 26 Aralık 2026 · Test sürümü

- Her iki dil yönünde gecikmiş izin, ret ve sorgu hatası boş alan ve yeni taslakla sınandı. Prova davranışı değişmedi.
- Added twelve regression cases for a pending microphone return across Turkish and English language switches.

## 0.57.0-rc.70 · 26 Aralık 2026 · Test sürümü

- TR ve EN için sayfadan ayrılma, geri gelme ve gecikmiş izin yanıtlarına on test eklendi. Uygulama davranışı değişmedi.
- Added ten lifecycle regression tests, including delayed recognition and permission responses. No runtime behavior change.

## 0.57.0-rc.69 · 26 Aralık 2026 · Ön sürüm

- Durdur düğmesi yalnızca ait olduğu prova veya seçimde geçerli. Önceki provadan kalan işlem yeni yazılı taslağı silemez.
- Scope Stop to the displayed run or offer. Retired callbacks cannot interrupt a later writing session.

## 0.57.0-rc.68 · 26 Aralık 2026 · Ön sürüm

- “Vazgeç” yalnızca açık olduğu onay ekranını kapatır. Gecikmiş iptal, yeni oturumun taslağını ve dinlemesini etkilemez.
- Retire both consent callbacks when the prompt closes. Ignore a delayed cancellation after approval or replacement.

## 0.57.0-rc.67 · 26 Aralık 2026 · Ön sürüm

- Yeniden deneme düğmesi yalnızca gösterildiği seçimde geçerli. Eski işlem yeni mikrofon onayını açamaz ve başka simülasyonu sürdüremez.
- Retry callbacks expire with their own offer. A current microphone retry still requires confirmation.

## 0.57.0-rc.66 · 26 Aralık 2026 · Ön sürüm

- İptal edilen provanın yazıya geçiş işlemi sonraki provanın seçimini kullanamaz.
- Bind the typing action to the displayed offer and remove it when that offer closes.

## 0.57.0-rc.65 · 26 Aralık 2026 · Ön sürüm

- İlk turda mikrofon arızası artık izin reddinden ayrı ve çevrimdışı denenebilir. Yazıyla devam ve durdurma mevcut süreyi korur.
- Rehearse first-turn device failure offline without permission queries or audio capture.

## 0.57.0-rc.64 · 26 Aralık 2026 · Ön sürüm

- İlk turda aygıt hatası alınırsa kullanıcı bir kez yazıya geçebilir. İzin reddi ve aygıt hatası ayrı açıklanır.
- First-turn audio-capture errors now allow a single text-only continuation within the original deadline.

## 0.57.0-rc.63 · 26 Aralık 2026 · Ön sürüm

- İlk turdaki izin reddi çevrimdışı denenebilir. Simülasyon olduğu açıkça gösterilir. Gerçek izin sorgusu ve mikrofon açılışı yapılmaz.
- Simulate first-turn denial offline, then continue by typing or stop. The original one-minute deadline applies.

## 0.57.0-rc.62 · 26 Aralık 2026 · Ön sürüm

- İlk turda mikrofon izni reddedilirse kullanıcı yazıyla devam edebilir veya durabilir. İlk süre sınırı korunur. İkinci kez izin sorulmaz.
- Offer a single keyboard-only continuation after first-turn microphone denial. Keep the original deadline and reject late actions.

## 0.57.0-rc.61 · 26 Aralık 2026 · Ön sürüm

- Ses tanıma yoksa sohbet denemesi yazılı örnekleri gösterir. Üç turlu provada “Yazıyla başla” öne çıkar. Enter veya tıklama ile süre başlar.
- Guide browsers without speech recognition to the keyboard exercise. Keep the simulation available and wait for explicit activation.

## 0.57.0-rc.60 · 26 Aralık 2026 · Ön sürüm

- Klavyeyle başlatılan provada tamamlanma, iptal ve süre sonu odağı “Yazıyla başla” düğmesine döndürür. Kullanıcı odağı başka yere taşıdıysa odak korunur.
- Restore focus to Start typing after completion, cancellation or timeout. Preserve retry choices and avoid moving focus in hidden tabs.

## 0.57.0-rc.59 · 26 Aralık 2026 · Ön sürüm

- İlk turdan başlayarak üç örnek ifadeyi mikrofonsuz yazabilirsin. Düzeltmeler ilk 60 saniyeyi uzatmaz.
- Start all three turns with the keyboard offline. Four bilingual regression tests cover completion and expiry.

## 0.57.0-rc.58 · 26 Aralık 2026 · Ön sürüm

- Kesintiden sonra kalan seçim süresi görünür. Mikrofona dönüş onayı sırasında izin kaybolursa yalnızca yazı seçeneğiyle aynı sayaç geri gelir.
- Reuse the existing countdown for retry choices. Six TR/EN regression tests cover keyboard handoff, expiry, wake and permission loss.

## 0.57.0-rc.57 · 26 Aralık 2026 · Ön sürüm

- Üç turlu provada yazıya geçince kalan süre Türkçe ve İngilizce gösterilir. Odak geri geldiğinde kalan süre oturum saatinden hesaplanır.
- Reuse the choice timer logic in the keyboard view. Retired callbacks cannot update the next turn. Added four bilingual tests and browser checks.

## 0.57.0-rc.56 · 26 Aralık 2026 · Ön sürüm

- Ana panel, sayfa gizlenmeye başladığında bekleyen hatırlatma seçimini geçersiz kılar. Geri dönülen sayfa, eski isteğin tamamlanmasını beklemeden güncel listeyi kontrol eder.
- Five regression tests cover departure before visibility updates, in-flight claims, restoration and fallback delivery. No new storage keys, dependencies or notification permissions.

## 0.57.0-rc.55 · 26 Aralık 2026 · Ön sürüm

- Prova süresi dolduğunda geç gelen izin reddi veya sorgu hatası artık yazı alanını açık bırakmıyor. İlk süre ve açık mikrofon onayı korunuyor.
- Added bilingual coverage for denial and query failure before focus, including input edited while the permission request was pending.

## 26 Aralık 2026 · rc.54 · Test kapsamı

- İkinci turda gecikmiş izin yanıtı ve uyku dönüşünün sırası iki dilde sınandı. Uygulama ve paket sürümü değişmedi.
- Regression coverage only. Exercise both wake and grant orderings at the original deadline and verify isolation of a subsequent session.

## 0.57.0-rc.54 · 22 Aralık 2026 · Ön sürüm

- Diğer sekmede yapılan değişiklik, silme önizlemesi açılmadan önce veya sonra algılandığında işlem durur. İptal düğmesi açık kalır.
- Three W01 tests cover stale removal, late notification, cancellation and one history entry on double approval. No storage migration.

## 0.57.0-rc.53 · 22 Aralık 2026 · Ön sürüm

- İş panelinde güncelliğini yitirmiş görev kartları ve kapatılmış önizlemelerin onay, düzeltme ve iptal düğmeleri devre dışı kaldı. Depolama biçimi değişmedi.
- Added three W01 regression tests and extended the two-tab Chrome scenario to verify one fresh write after a peer edit.

## 0.57.0-rc.52 · 22 Aralık 2026 · Ön sürüm

- Bağlantı kesintisi ve ifade uyuşmazlığı hangi sırayla oluşursa oluşsun, iki bilgi de yazı alanında görünür. Düzenleme düzeltme uyarısını kaldırır.
- Four TR/EN tests cover both event orders, reconnection, explicit offline submission and the original 60-second deadline.

## 0.57.0-rc.51 · 22 Aralık 2026 · Ön sürüm

- Eski tura ait Enter işleyicisi artık tuşun normal davranışını engellemiyor. Yazı oluşturma sırasında 229 koduyla gelen Enter taslağı göndermiyor.
- Six Turkish and English regression tests cover third-turn drafts, delayed microphone permission, IME composition, repeated Enter and the original deadline.

## 0.57.0-rc.50 · 22 Aralık 2026 · Ön sürüm

- Önceki provanın geciken yazı olayı yeni oturumun mikrofon düğmesini ve çevrimdışı uyarısını değiştirebiliyordu. Yalnızca görünür ve etkin tura ait olaylar kabul edilir.
- Six Turkish and English tests cover delayed permission, stale input and the original deadline. Chrome exercises a simulated tab return with fake recognition events.

## 0.57.0-rc.49 · 22 Aralık 2026 · Ön sürüm

- Okuma, ekleme ve geri alma sırasında devre dışı kalan düğmeler için odağın gideceği alan belirlendi. Başka bir alana geçen kullanıcının odağı korunur.
- Six regression tests cover focus transitions and stale input. Chrome follows the keyboard path from a synthetic file selection through cancellation without focusing intermediate controls directly.

## 0.57.0-rc.48 · 22 Aralık 2026 · Ön sürüm

- Geçici listede yalnızca en son eklenen görev bir kez geri alınabilir. Geri alma bekleyen ekleme onayını iptal eder. Düzenlenen başlık korunur.
- Five regression tests cover repeated undo, stale callbacks, reused IDs, document changes and draft reopening. Chrome checks keyboard undo and preservation of prior rows.

## 0.57.0-rc.47 · 22 Aralık 2026 · Ön sürüm

- Başlık kontrolü ve deneme listesine ekleme ayrıldı. Her başarılı kontrol tek kullanımlıktır. Listeyi sıfırla düğmesi ilk örnek görevi geri getirir.
- Five regression tests cover duplicate clicks, changed titles, resets, cancellation and document isolation. Chrome checks keyboard confirmation and literal markup.

## 0.57.0-rc.46 · 22 Aralık 2026 · Ön sürüm

- Başlık denetimi açık istekle çalışır. Geçerli, geçersiz ve deneme listesinde zaten bulunan başlıklar ayrılır. Düzenleme veya iptal eski sonucu kaldırır.
- Five tests cover preview isolation, normalized duplicates, title edits, cleanup and visibility. Chrome checks all three outcomes.

## 0.57.0-rc.45 · 22 Aralık 2026 · Ön sürüm

- Seçili alıntı veya etkin sonuç satırı açık istekle düzenlenebilir bir görev başlığına dönüştürülür. Alıntı korunur. Taslak kaydedilmez.
- Five tests cover inert command text, multiline excerpts, title bounds, cancellation and invalidation. The Chrome check includes editing and keyboard focus.

## 0.57.0-rc.44 · 22 Aralık 2026 · Ön sürüm

- Etkin sonuç satırı düğme veya Ctrl+Enter ile yerel olarak önizlenir. Esc alıntıyı kapatır ve aramaya döner. Satır değişiminde alıntı temizlenir.
- Five tests cover original line extraction, keyboard focus, explicit requests, length limits and document changes. Chrome checks use literal markup and a long line.

## 0.57.0-rc.43 · 22 Aralık 2026 · Ön sürüm

- TXT içindeki kısa seçimler istek üzerine düz metin olarak önizlenir. Süresi dolmuş ve belge dışı seçimler reddedilir. Arama, dosya değişimi ve gizleme alıntıyı temizler.
- Five tests cover explicit display, boundaries, expiry, Unicode length and cleanup. The offline Chrome check selects markup and verifies literal output.

## 0.57.0-rc.42 · 22 Aralık 2026 · Ön sürüm

- Açık TXT belgesinde satır ve sözcük sayısı gösterilir. Var olan satır dizini kullanılır. Dosya yeniden okunmaz.
- Five tests cover line endings, Unicode, punctuation, the size limit and clearing counts. Chrome checks include search and file replacement.

## 0.57.0-rc.41 · 22 Aralık 2026 · Ön sürüm

- Kesit paneli gizlenen veya alt kenarda kesilen satır işaretini görünür alana alır. Tam metindeki eşleşme vurgusu korunur.
- Three tests cover wrapping, clipping and visible rows. The 360 px Chrome check also verifies keyboard focus and page position.

## 0.57.0-rc.40 · 22 Aralık 2026 · Ön sürüm

- TXT aramasında etkin satır ve komşuları numaralı olarak görüntülenir. Boş satırlar ve özgün yazım korunur. Esc veya sonuçsuz arama kesiti kaldırır.
- Five regression tests cover boundaries, Unicode, literal markup and clearing the excerpt. The offline Chrome check covers navigation and replacement.

## 0.57.0-rc.39 · 22 Aralık 2026 · Ön sürüm

- Etkin arama sonucu için kaynak satırı gösterilir. Satır başlangıçları açık metinden bir kez hesaplanır. Türkçe eşleşme ve özgün metin korunur.
- Five regression tests cover mixed line endings, Unicode offsets, long lines, the size boundary and navigation. The offline Chrome check also covers wrapped text and selection changes.

## 0.57.0-rc.38 · 22 Aralık 2026 · Ön sürüm

- Açık TXT metninde Türkçe arama, etkin eşleşme vurgusu ve klavye ile gezinme eklendi. Sorgu ve sonuçlar dosya seçimi değiştiğinde temizlenir.
- Nine regression tests cover literal search, Unicode offsets, wraparound, cleanup and the 64 KiB limit. Only the active hit is marked to keep the document view small.

## 0.57.0-rc.37 · 22 Aralık 2026 · Ön sürüm

- Seçilen tek TXT dosyası için ayrı çevrimdışı sayfa eklendi. Onaylı okuma, iptal, geç yanıt ve dosya kimliği kontrolleri sekiz Node testiyle sınanır.
- The standalone reader uses FileReader on one explicit selection. Chrome checks exercise synthetic text files, invalid encoding, size limits and literal markup. No new server routes or dependencies.

## 0.57.0-rc.36 · 22 Aralık 2026 · Ön sürüm

- Altı yapay örnekle tek belge okuma, üç saniye sınırı, iptal ve salt metin gösterimi eklendi. 12 yeni Node testi ve Chrome denetimi hazır.
- Added a standalone, fixture-only text reader with strict UTF-8 decoding, a 64 KiB limit and cancellation. No new permissions or dependencies.

## 0.57.0-rc.35 · 22 Aralık 2026 · Ön sürüm

- TekOnay örneğinde her onaya yeni bir konuşma ayrıldı. Son veri kontrolü farklı soru, dil veya ek alanı reddeder. Alan adları ve alıcı görünür. Gönderimden sonra alınan hata ayrı bildirilir.
- Nine tests cover the actual mock payload, six altered payloads, the field receipt and post-dispatch failure.

## 0.57.0-rc.34 · 22 Aralık 2026 · Ön sürüm

- TekOnay provasında iki ayrı sahte alıcı, alıcıya göre çağrı sayıları ve seçilen alıcıyı belirten onay düğmesi eklendi. Alıcı değiştiğinde eski onay kapanır. Sekiz yeni test eklendi.
- The demo checks the selected receiver again before dispatch. Late callbacks cannot approve a replacement preview. No automatic failover.

## 0.57.0-rc.33 · 22 Aralık 2026 · Ön sürüm

- Yanıtsız sağlayıcı için provaya üç saniyelik yanıt sınırı eklendi. İptal veya yeni deneme eski beklemeyi bitirir. Tekrar gönderim yok.
- Seven request tests and two bundled page simulations cover timeout, stale callbacks, late responses and recovery after a new approval.

## 0.57.0-rc.32 · 22 Aralık 2026 · Ön sürüm

- Uyandırma ve sohbet kodlarını kullanan ayrı onay provası, 12 davranış testi ve 2 taşınabilir HTML testi eklendi. PILOT içindeki yapay ZIP örneğinin sürüm başlığı rc.30 olarak düzeltildi.
- A frozen preview is bound to one local session. Only explicit approval sends one question to the fake provider. The existing server and chat flow are unchanged.

## 0.57.0-rc.31 · 22 Aralık 2026 · Ön sürüm

- İki Vosk modelinin yayıncı bilgileri tek çevrimdışı kayıtta toplandı. Klasör kontrolü de adları bu kayıttan alır. Altı test eklendi.
- The source lookup reports missing SHA-256 evidence. Existing archive comparison and folder checks retain their original meanings.

## 0.57.0-rc.30 · 22 Aralık 2026 · Ön sürüm

- Seçilen arşivi açmadan SHA-256 karşılaştırması yapan komut ve sekiz test eklendi. Önceki klasör denetimi korundu.
- Reject empty or interrupted input, tampered bytes and missing or malformed references. Output contains status and, for completed comparisons, a byte count.

## 0.57.0-rc.29 · 22 Aralık 2026 · Ön sürüm

- İsteğe bağlı Windows Vosk deneyi için model ve sanal ortam klasörlerinde eksik dosyaları bildiren komut ve sekiz test eklendi.
- Check two model layouts and selected Windows virtual environment markers. No directory enumeration, file content reads, automatic installation or model loading.

## 0.57.0-rc.28 · 21 Aralık 2026 · Ön sürüm

- Yanıt vermeyen yapay tanıyıcı için çağrı başına zaman aşımı ve iptal desteği eklendi. Yedi yeni senaryo kaydedildi.
- Stop a batch without partial scores on timeout or cancellation. Clear temporary PCM and ignore late results. The new --timeout-last simulation intentionally exits with code 1.

## 0.57.0-rc.27 · 21 Aralık 2026 · Ön sürüm

- On iki yapay WAV örneği mevcut iki dilli ölçüme bağlandı. Yedi test eklendi. WAV örneği üreten kod ortak kullanıma alındı.
- Validate all case IDs and WAV headers before calling the fake recognizer. Report aggregate counts only after all results succeed.

## 0.57.0-rc.26 · 21 Aralık 2026 · Ön sürüm

- WAV denetimi geçince sahte tanıyıcıya başlıksız bir kopya veriliyor. Hata ile boş son metin ayrıldı. Yedi test eklendi.
- Reuse the final transcript parser and clear the temporary PCM copy on success or failure. Existing format checks remain available.

## 0.57.0-rc.25 · 21 Aralık 2026 · Ön sürüm

- Kısa ses örneklerinin biçimini ve uzunluğunu bellekte denetleyen komut ve sekiz test eklendi. Uygulamanın izinleri değişmedi.
- Validate bounded mono PCM WAV input before future wake experiments. Reject truncation, inconsistent headers and trailing bytes. Report metadata only.

## 0.57.0-rc.24 · 21 Aralık 2026 · Ön sürüm

- Ölçüm aracı yapay Vosk son metinlerini kabul eder. Yedi test eklendi. Mevcut --stdin ve --template seçenekleri korundu.
- Reject partial events, duplicate keys and incomplete batches before reporting counts. Preserve empty final transcripts. No recognizer or new dependency added.

## 0.57.0-rc.23 · 21 Aralık 2026 · Ön sürüm

- Türkçe ve İngilizce son metinler için bağımsız ölçüm aracı ve yedi test eklendi. Uygulamanın mikrofon davranışı değişmedi.
- Compare local speech recognition candidates against the same twelve labeled cases. Reject incomplete batches and report counts per language.

## 0.57.0-rc.22 · 21 Aralık 2026 · Ön sürüm

- Sekme gizlendiğinde bekleyen yapay uyandırma sonucu silinir. Yazı korunur. Geri dönüşte deneme kendiliğinden başlamaz.
- Added seven regression cases and simulated tab visibility changes in Turkish and English Chrome checks.

## 0.57.0-rc.21 · 21 Aralık 2026 · Ön sürüm

- Tanıma simülasyonu tek denemede yalnızca ilk kesin sonucu işler. İptal, sıfırlama ve yeni deneme eski sonucu geçersiz kılar.
- Added a one-shot callback per synthetic wake attempt, eight automated cases and two offline Chrome event checks. No acoustic detection or assistant action.

## 0.57.0-rc.20 · 21 Aralık 2026 · Ön sürüm

- Türkçe ve İngilizce metinle çevrimdışı seslenme deneyi eklendi. Eksik, alıntılanmış ve komut eklenmiş örnekler göstergeyi etkinleştirmez.
- Added a standalone text-only wake phrase exercise, eight automated tests and two offline Chrome scenarios. No acoustic model or live assistant integration.

## 0.57.0-rc.19 · 21 Aralık 2026 · Ön sürüm

- Kayıt kapsamı değişince veya yazma denemesi başarısız olunca üzerine yazma onayı sıfırlanır. Kayıt sırasında seçim kutuları kilitlenir.
- Require fresh consent after a selection change or failed replacement. Check preview consistency at submission. Six new panel tests and keyboard checks in Turkish and English.

## 0.57.0-rc.18 · 21 Aralık 2026 · Ön sürüm

- Hafıza paneli kapandığında bekleyen kilit isteği iptal edilir. Yazma anındaki yetki ve kayıt kontrolleri korunur.
- Pass the panel cancellation signal to Web Locks. Cover queued replacement, access changes, cancellation and successful replacement using synthetic data.

## 0.57.0-rc.17 · 21 Aralık 2026 · Ön sürüm

- Yerel izin değiştiğinde hafızadan dönen eski mesajların sohbete aktarılması engellendi. Kayıt biçimi aynı kaldı.
- Revalidate chat access before memory operations, on error and when returning to chat. Five panel regressions and two Chrome scenarios use synthetic records.

## 0.57.0-rc.16 · 21 Aralık 2026 · Ön sürüm

- Erişim kaybı algılandığında eski sohbet yanıtı tekrar okunmaz ve uzun yanıtın sonraki parçası başlamaz. Durdurma için izin aranmaz.
- Check chat access before replay and each new utterance, including after local voice selection. Six simulated regressions and two Chrome scenarios.

## 0.57.0-rc.15 · 21 Aralık 2026 · Ön sürüm

- Dikte izni verilirken, mikrofon açılırken ve sonuç dönerken sohbet erişimi doğrulanır. Eski panel yetki kaybında kapatılır.
- Reuse the chat access check during dictation. Reject late transcripts and prevent stale consent from starting capture. Six simulated regressions and two Chrome scenarios.

## 0.57.0-rc.14 · 21 Aralık 2026 · Ön sürüm

- Zamanlayıcı geciktiğinde geç dönen başlık ve yanıt gövdesi artık kabul edilmiyor. Sınırdan hemen önce tamamlanan yanıt korunuyor.
- Enforce the chat deadline using a monotonic clock at both response boundaries. Five simulated panel tests and one additional Chrome scenario.

## 0.57.0-rc.13 · 21 Aralık 2026 · Ön sürüm

- Sohbet zamanlayıcısı çalışınca iptali yok sayan isteği bekleme sona erer. Sonradan dönen gövde veya hata yeni soruyu değiştiremez.
- Bound the wait for both response headers and JSON. Keep the draft, clear history consent and never retry automatically. Four simulated panel tests and one Chrome scenario.

## 0.57.0-rc.12 · 21 Aralık 2026 · Ön sürüm

- Ana panele gelen sohbet yanıtı için profil ve modül izni yeniden doğrulanır. Erişim kaybında geçici sohbet temizlenir ve eski pencere devre dışı kalır.
- Recheck local chat permissions after a pending response and before readout. Prevent the retired panel from sending its old context even if access returns. Five new panel regressions and two Chrome scenarios.

## 0.57.0-rc.11 · 21 Aralık 2026 · Ön sürüm

- Temizlenen sohbetin bekleyen yanıtı, hatası ve seslendirme isteği yeni konuşmadan ayrıldı. Yeni yazı ve gönderim durumu korunuyor.
- Ignore stale panel updates between provider completion and rendering. Recheck before readout if a focus event clears the chat. Added six mock-provider cases and bilingual browser checks.

## 0.57.0-rc.10 · 21 Aralık 2026 · Ön sürüm

- Dönüş özeti beklerken liste değişirse bir sonraki zamanlayıcıyı beklemeden bir kez daha oku. Taslakları ve profil sınırlarını koru.
- Recheck changed reminder batches once outside the selection lock. Added delayed delivery tests and a two-page Chrome owner-close scenario. No new storage or permissions.

## 0.57.0-rc.9 · 21 Aralık 2026 · Ön sürüm

- Uyku dönüşünde aynı profil ve alandaki açık ana paneller, aynı hatırlatıcı ve zaman için sessiz özeti Web Locks ile tek sekmede gösterir. Listeler korunur. Beklerken kayıt ve yetki yeniden kontrol edilir.
- Coordinate catch-up summaries in returning tabs. Release claims on removal or rescheduling. Keep ordinary delivery and fall back to per-panel summaries when locks are unavailable.

## 0.57.0-rc.8 · 21 Aralık 2026 · Ön sürüm

- Geciken zaman aşımında pencere odağı, sayfaya dönüş veya süresi dolan seçim sayacı provayı kapatır. Yeniden deneme onayı dönüşte geçerliliğini kaybetmişse kaldırılır.
- Recheck the original practice deadline on focus, pageshow and countdown updates. Retain automatic and manual turn guards. Added five simulated regressions and bilingual browser checks.

## 0.57.0-rc.7 · 21 Aralık 2026 · Ön sürüm

- Seçim beklerken Türkçe ve İngilizce kalan süre göstergesi eklendi. Zamanlayıcı tur değişiminde temizlenir. Yeniden deneme oturumu uzatmaz.
- Show remaining session time during manual pauses without sending once-per-second live announcements. No new permissions, storage or dependencies.

## 0.57.0-rc.6 · 21 Aralık 2026 · Yerel aday

- Üç turlu provada isteğe bağlı bekleme, tek turluk devam ve klavyeyle bitirme eklendi. İlk süre sınırı ve varsayılan otomatik geçiş korundu.
- İzin veya bağlantı değişikliği bildirimi gecikirse devam düğmesi mevcut durumu yeniden denetler. Yeni bağımlılık veya kalıcı ayar yok.
- Added opt-in pacing in both practice modes and checks for stale actions, permission loss and delayed offline events.

## 0.57.0-rc.5 · 21 Aralık 2026 · Yerel aday

- Üç turlu provanın ilk iki yanıtından sonra okuma biterken yazıya geçme seçimini koru. Eski düğmeyi sonraki turda geçersiz kıl. Zamanlama raporunda doğal bitişi kesilen okumadan ayır.
- Keep the keyboard option through the gap after local readout. Guard queued timers and retain the original deadline. Seven additional automated tests. No new storage, provider or permission.

## 0.57.0-rc.4 · 21 Aralık 2026 · Yerel aday

- Konuşma sırasında yerel seslendirme durdurulamazsa yeni mikrofon ve okuma başlangıçlarını engelle. Taslağı ve görünen yanıtı koru. Türkçe ve İngilizce ayrı durdurma düğmesi ekle.
- Share failed cancellation state within the chat page. Invalidate stale readout events and keep recovery separate from replay. Eight new automated scenarios. No new storage, provider or permission.

## 0.57.0-rc.3 · 21 Aralık 2026 · Yerel aday

- İş profilinde görev önizlemesi kapatılınca bekleyen kilit isteklerine iptal bildir. Eski isteğin ayrılma uyarısını başka bir sekmenin işlemi bitmeden kaldır.
- Cancel queued requests on review dismissal, a matching storage notification or consumption of the preview. Keep the guard against stale callbacks. Seven added checks, including an optional native Node lock test. No data migration.

## 0.57.0-rc.2 · 21 Aralık 2026 · Yerel aday

- Ana panelde eski onay ve iptal işlevlerini geçersiz kıl. Aynı revizyonda değişmiş kişisel listeyi koru. Eski kilit hatalarının yeni taslağın açıklamasını kapatmasını engelle.
- Bind task review actions to their draft. Recheck personal list content before writes and retain the current preview after a lock error. Eight regression tests using synthetic storage and simulated lock scheduling. No storage migration.

## 0.57.0-rc.1 · 21 Aralık 2026 · Yayımlanmamış aday

- Mikrofon dönüşünde izin değişirse veya bağlantı düşerse önceki onay kapatılır. Kullanıcı kalan süre içinde yazıya geçebilir. Kayıt biçimi değişmedi.
- Bind confirmation callbacks to the displayed prompt. Retire voice at both controller and session level on a text-only fallback. Preserve the original turn and deadline. Add Turkish and English regression coverage.
- Physical Windows and Chrome acceptance pending. No new dependencies.

## 0.56.0

- İkinci girişin tamamlanmasını beklerken bağlantı kaybını [mikrofonsuz dene](PILOT.md). Önceki yanıt korunur. Bekleyen girdi atılır. Yazıyla devam için açık seçim gerekir.
- Fix a stale microphone permission check that could display a confirmation after a disconnect and reconnect. Preserve typed input and the initial deadline. Returning online never starts recognition or submits text.
- Add controller tests and bilingual Chrome scenarios for offline events, incomplete speech, reconnect, cancellation, consent and draft expiry. Physical Windows networking, recognition, audio and sleep still need [device checks](VOICE-CHECK.md).

## 0.55.0

- [Üç turlu provada](PILOT.md) ilk iki yanıttan biri okunurken veya okuma beklenirken **Okumayı bırak ve yaz** seçilebilir. Görünen yanıt korunur. Kalan ifadeler klavyeyle girilir. Ses iptali isteği hata verirse prova kapanır.
- Allow an explicit switch from an active readout to the next written prompt. Keep the same deadline and opt-in report. Retire stale audio events before requesting cancellation. No microphone return within this path. Stop and Esc still end practice.
- Cover the handoff with offline tests and bilingual Chrome checks using simulated speech. Actual Windows playback and cancellation still require device testing.

## 0.54.0

- [Üç turlu prova](PILOT.md) okuma başlangıcı ve bitişi beklenirken farklı durumlar gösterir. Durdurma veya süre sonunda isteğe bağlı rapor, son yanıtta başlangıç bildirimi alınıp alınmadığını gösterir. İki sessiz örnek eklendi.
- Track the first start event for the current reply only. Preserve the phase, outcome and original deadline. Ignore duplicate, stale and cancelled speech events. Add bilingual Chrome checks with simulated devices. Real Windows audio remains a manual check.

## 0.53.0

- Üç turlu provada bir yanıt ekrana geldikten sonra yerel ses kesilirse sonraki ifadeyi yazabilirsin. [Mikrofonsuz denemede](PILOT.md) ikinci yanıtın okuması kesilir. “Özetle” ile üçüncü turu tamamla.
- Allow one keyboard continuation from the next prompt only after the view explicitly retains the reply. Keep the original deadline and mic consent rules. Report retained text separately from finished playback when timing is enabled.
- Added offline session tests and bilingual Chrome checks for delayed output, no local voice, expiry, stop and a consented mic return. Devices are simulated. Physical Windows tests remain open.

## 0.52.0

- Ana panelde ses durumu ayrı gösterilir. Yerel ses geç gelirse açmak için yeniden bas. Ses hatası yazılı yanıtı, görev taslağını veya kaydetme sonucunu değiştirmez. [Deneme](PILOT.md)
- Keep text and review state across local voice discovery and playback failures. Require an explicit press after recovery and retire late speech events on stop, navigation and replacement.
- Share the local language check with chat. Cover keyboard access, a missing voice, delayed availability, startup timeout and failed playback with simulated speech. Physical Windows checks remain open.

## 0.51.0

- Gecikmiş ve yeni hatırlatıcılar aynı özete girince ilk kayıt yenisini de susturabiliyordu. Görünen tüm uyarıların özetini koruyup yerel okuma için yalnızca yeni zamanı gelenleri ayırdık. [Deneme adımları](PILOT.md).
- Fixed mixed reminder batches in the focused panel. Format the readout from the newly due portion of the same ordered batch. Keep the original display summary, silent catch-up and existing storage format.
- Added bilingual tests for staggered tabs, delayed storage events, removal, rescheduling and the cutoff during review. The browser tests use two pages with a controlled clock, focus and simulated speech. Physical Windows checks remain open.

## 0.50.0

- **Filtreleri tanıt** ile üç hatırlatıcı düğmesini seçim yapmadan sırayla incele. Fare veya klavye kullanımında tur duraklar. Yalnız **Devam et** ile yeniden doğrulanan adımdan sürer. **Durdur** tek düğme için bekleyen uygulama isteğini de iptal eder. [Deneme adımları](PILOT.md).
- Added a local **Tour filters** exercise. **Continue** rechecks permissions, stored data, view state and control identities. **Stop** reports progress. Stale callbacks cannot advance after pause, stop or replacement. No new package, storage format or device permission.
- Added bilingual tests for takeover, expiry, duplicate callbacks, manual control, alerts and pending tasks. Physical Windows checks remain open.

## 0.49.0

- Yazılı komutla işareti değiştir. **Yaklaşan düğmesini göster** sonrasında **Vazgeç, sadece Zamanı gelen düğmesini göster** gönder. Önceki istek geçersiz olur. Filtre, kayıt, uyarı ve görev taslağı korunur.
- Düzeltmenin amacı yalnızca yol göstermektir. Seçim için düğmeyi elle kullan veya yeni bir normal gösterim başlat. [Deneme adımları](PILOT.md).
- Added **Cancel, just show the due reminders button** and equivalent corrections for the other two filters. Ambiguous or stale corrections leave no applicable target. Repeated corrections do not restart the same timer.
- Isolated late expiry callbacks even when a timer ID is reused. Added Turkish and English regression checks for delayed input, pending drafts, visibility, profile changes and manual selection. No new device permissions, dependencies or data formats.

## 0.48.0

- [Ana panelde](web/index.html) gösterilen hatırlatıcı filtresini ayrı bir yazılı **Şimdi uygula** komutuyla bir kez seç. Kısa biçimi **Uygula**. Süre 12 saniye. Esc veya elle seçim gösterimi sonlandırır.
- Güncel profil, kayıtlar, tekil hedef, görünürlük ve sonuç kontrol edilir. Sadece açık panelin görünümü değişir. Kaybolan hedefe karşılık başka bir öğe seçilmez. [Kullanıcı denemesi](PILOT.md).
- Added **Apply now** and **Apply** to the typed panel guide. Recheck permission and list state, consume the reference even on rejection, verify selection and rows, and restore the previous view on a mismatch.
- Added tests for stale and ambiguous controls, delayed timers, repeated requests, drafts, read-only access and alert delivery. Data formats, dependencies and device permissions are unchanged.

## 0.47.0

- Ana panelde yazılı **Göster** komutuyla Tümü, Zamanı gelen veya Yaklaşan düğmesini bul. İşareti Esc ile kapat veya 12 saniye bekle. [Deneme adımları](PILOT.md).
- Düğme yoksa başka bir öğe işaretlenmez. Taslak, seçili filtre, odak ve mevcut uyarı korunur. Otomatik uygulama kapsam dışındadır.
- Added a text-only guide for the three existing reminder filters. The outline allows pointer input. A separate status message explains the filter without sending a command to the model or the speech service.
- Added tests for stale timers, read-only views, missing targets, pending drafts, keyboard and manual clicks. No new permissions, dependencies or data format changes.

## 0.46.0

- [Üç turlu provada](web/talk.html) ikinci veya üçüncü giriş kesildiğinde ilk yanıtları koruyarak aynı ders içinde yazıyla devam et. İkinci turda izin kaybı örneği çevrimdışı ve mikrofonsuz çalışır.
- Yerel örnek dışındaki ifadeler turu ilerletmez. Yazıdan mikrofona dönüş için tarayıcı izni ve kullanıcı onayı ayrı kontrol edilir. İlk 60 saniye değişmez. [Deneme adımları](VOICE-CHECK.md).
- Added a keyboard path for interrupted voice input. Ignore unfinished recognition, stale permission checks and repeated submissions. Optional timings exclude typed text. Stopping clears the pending field.
- Added session, browser and two-tab regression checks. No new device, network service, package or storage access. Screen guidance is planned separately. Windows microphone, sleep and audio checks remain manual.

## 0.45.0

- [Üç turlu prova](web/talk.html) ikinci veya üçüncü turda tanıma yarıda kalırsa ilk 60 saniye içinde bir kez devam edebilir. Örnek yanıtlar korunur. Mikrofon için yeniden onay istenir.
- Mikrofonsuz kesinti örneği ve [Windows kontrol adımları](VOICE-CHECK.md) eklendi. İsteğe bağlı raporda biten tur sayısı toplamı, süreler son denemeyi gösterir.
- Retry a missed, uncertain, mismatched or timed-out input once. Discard late events. Keep single-turn mode as the default. Stop, permission loss, disconnect, hiding the tab or expiry dismisses a pending mic retry.
- Added deterministic session and browser checks with simulated speech. No new dependencies, storage or permissions. Physical microphone and speaker checks remain separate.

## 0.44.0

- [Ana panelde](web/index.html) **Tümü**, **Zamanı gelen** ve **Yaklaşan** düğmeleri ile kayıt sayılarını ve seçtiğin grubu gör. Seçim geçicidir. Uyarılar ve onay kuralları aynı kalır.
- Kayıtlar değişmeden yalnız süre dolduğunda ilgili satır yerinde güncellenir. Diğer satırlar ve düğmeler korunur. Saat geri alınırsa durumlar yeniden hesaplanır.
- Filter a nonempty list without changing stored data, reminder delivery or read-only permissions. A focused control leaving the current group returns focus to its filter. The default is **All**.
- Reuse a date formatter per list build. Check the next time boundary on idle ticks. Added keyboard, clock correction, storage and 1,000-row regression checks. [Manual test](PILOT.md). No new dependency, background service or data migration.

## 0.43.0

- Ana panel biriken uyarıları tek özette gösterir. Her satır ayrı kalır. Hatırlatıcılar otomatik silinmez ve görevler tamamlanmaz.
- Odak, görünürlük veya uzun zamanlayıcı aralığı sonrası son kayıt denetlenir. Başka sekmede kaldırılan veya ertelenen öğelerin eski saate göre duyurulması önlenir. [Windows denemesi](PILOT.md).
- Main panel alerts now wait for reviews, dialogs and active recognition. Catch-up is visual only. Local speech for new reminders is limited to a focused, visible page on a normal tick. Open tabs do not share a delivery ledger. Reloading starts a new page session.
- Added TR/EN regression checks using simulated time, visibility, focus and speech. No new dependency, account, permission, service, storage key or backup migration. Physical sleep and audio need separate checks.

## 0.42.0

- [Üç turlu provada](web/talk.html) isteğe bağlı yerel süre raporu. Tamamlanan tur, son aşama, sonuç ve geçen süre görünür. Raporu inceleyebilir, silebilir veya kendi cihazına indirebilirsin.
- Sonuç alındıktan sonra tanımanın kapanışını bekleme adımı görünür. Tek girişin 18 saniyelik sınırı ile oturumun 60 saniyelik sınırı, izin kaybı, bağlantı kaybı ve gizlenen sekme ayrı bildirilir.
- Added optional per-run timings to the isolated TR/EN exercise. A fixed set of stage and outcome codes keeps transcripts and raw errors out of the report. Delayed events cannot reopen a closed run. No new permissions, dependency, storage or migration.
- Browser tests use simulated devices. Check [Windows instructions](VOICE-CHECK.md) separately. The default remains single-turn dictation.

## 0.41.0

- **Yedekle ve geri yükle** ekranında aynı başlıktaki farklı saatler ve fazladan kopyalar artık **Sen seç** grubunda. Mevcut kayıtlar korunur. Seçimi onaylayana kadar veri yazılmaz. [Çevrimdışı örnek](web/backup-demo.html#tr-times).
- Yeni eklemeler ve çalışma alanı kurtarma sonrasında listenin tekrar 2 MiB içinde yedeklenebilmesi denetlenir. v1–v6 biçimleri değişmedi. İçeri aktarmayı geri almak için toplu silme yoktur.
- The backup dialog now requires explicit opt-in for additional reminders matching a local title. Unrelated additions still share the final confirmation. Partial imports continue to exclude reminders. Existing low-level exact matching remains available. See [developer notes](README.md#developer-notes).
- Added reminder recovery regression tests, a bilingual [practice scenario](PILOT.md), and an export size check for plain lists and recovered workspaces. No new dependency, external service or data migration.

## 0.40.0

- [Sesli sohbet](web/talk.html) içinde isteğe bağlı **3 turlu prova** ve tamamen mikrofonsuz örnek. Varsayılan tek komut, görev onayları ve eski yedekler korunur.
- Tanıma kapanınca ve varsa yerel seslendirme bitince bir sonraki dinleme başlar. En fazla üç tur ve 60 saniye. Esc, durdurma, izin kaybı bildirimi, gizlenme ve hata sonrası otomatik tekrar yok.
- Added an isolated TR/EN three-turn presentation exercise, silent simulation, and tests for delayed callbacks, stale client drafts and rescheduled notifications. Browser recognition may use an external service. Real microphone, speaker and device results are tracked separately.
- [Device design](DEVICES.md) records the Windows-first roadmap and reference review. No new dependency, firmware, device pairing, task schema or cloud provider.

## 0.39.0

- **İş paneli → Hatırlatıcılar** ile mevcut bir kaydın tarih ve saatini değiştir. Aynı kimlik, görevler ve yedek biçimi korunur. Kayıtlı zamanı ve yeni zamanı karşılaştırıp onayla.
- Son değişikliği sayfa açıkken, eski saat geçmeden ve başka bir değişiklik yapılmadan önce ayrıca onaylayarak geri alabilirsin. Önceden uyarı verilmiş kayıt yeni zamanda tekrar bildirilir.
- **Work board → Reminders** now supports reviewed time changes, conflicts, nearby suggestions and one-step session undo with separate approval. A moved reminder survives undo of the original plan while its timestamp differs.
- Home now checks the due instant as well as the ID. No migration, new dependency, microphone access or external service. See the [roadmap](ROADMAP.md) for future work.

## 0.38.0

- [Açık bir görevden hatırlatıcı ekle](web/work-demo.html#times). Görev kartındaki **Hatırlat** düğmesiyle tarih ve saati önizle. Önceden atladığın bir hatırlatıcı için planı tekrarlaman gerekmez.
- Aynı başlık ve dakikada ikinci kayıt engellenir. Diğer çakışmalarda boş saatleri incele. Hatırlatıcı bağımsızdır ve ana ekrandan kaldırılır. Mevcut görevler, teslim tarihleri, plan geçmişi ve yedek biçimleri korunur.
- [Set a reminder from an open Work task](web/work-demo.html#en-times). Preview the local time, check conflicts and confirm a single independent reminder. Dismiss it separately on Home.
- Shared time suggestions with recurring plans. Added tests for duplicate minutes, expired drafts, cancellation while waiting for a lock, scoped backups, keyboard navigation and offline use. No new service, dependency or permission.

## 0.37.0

- [Plan önizlemesinde](web/work-demo.html#times) bir tarihe ait yeni hatırlatıcıyı atlayıp görevi koruyabilirsin. Geri ekleme, seçilen saat hâlâ geçerliyse onu geri getirir. Önizleme ve kayıt sonucu güncel sayıyı gösterir.
- Toplu öneriler atlanan hatırlatıcıları açmaz. Kayıtlı hatırlatıcılar ve yedek biçimleri korunur. Geri alma yalnızca onayla oluşturulan kayıtları eşleştirir.
- [Skip a reminder](web/work-demo.html#en-times) for one date while retaining the task. Restore a still-valid time before approval. Review skipped dates and the final reminder count.
- Added checks for mixed batches, stale and queued writes, clock changes, backup round trips, keyboard navigation and offline review. No new permissions, dependencies or persistent preferences.

## 0.36.0

- [Saat karşılaştırmasında](web/work-demo.html#times) birden fazla gün için ilk önerileri tek seferde dene. Önceden seçilen saatler korunur. Tarih sırasındaki özetten günün ayrıntısına git veya tüm seçimleri sıfırla.
- Onay öncesinde kalan çakışmalar ve aynı dakikaya yeni bir hatırlatıcı ekleneceği gösterilir. Süresi geçen bir seçim tüm toplu denemeyi durdurur. Kayıt ve yedek biçimi değişmedi.
- [Review changed times](web/work-demo.html#en-times) in date order. Try the first available options together while keeping prior picks. Jump to a date, reset one choice or restore them all.
- The approval area warns about unresolved conflicts. One expired selection rejects the combined change. Added regression checks for partial availability, clock changes, undo, workspace backups, keyboard use and offline review. No new dependencies or storage fields.

## 0.35.0

- [Plan önizlemesinde](web/work-demo.html#capacity) aynı dakikaya denk gelen yeni hatırlatıcılar için üçe kadar alternatif saat gösterilir. Yalnız seçilen tarihler değişir. Her seçim ortak saate döndürülebilir.
- Onay öncesinde güncel liste ve saat yeniden kontrol edilir. Geri alma gerçek kayıt zamanını izler. Önceki yedek biçimi ve varsayılan plan davranışı korunur.
- In [Work plan previews](web/work-demo.html#en-capacity), choose a nearby time for a conflicting reminder on an individual date. Compare the old and new time or restore the original before approval.
- Added tests for local clock changes, occupied minutes, stale and queued approvals, undo and backup compatibility. No new storage fields, dependencies or network requests.

## 0.34.0

- [Plan önizlemesinde](web/work-demo.html#capacity) her tarihin açık teslim sayısını ekleme öncesi ve sonrasıyla karşılaştır. Aynı dakikaya denk gelen hatırlatıcıları ayrıca gör ve ilk uyarıya klavyeyle git.
- Günlük eşiği taslak içinde dene. Uyarılar görevleri, saatleri ve kapalı gün seçimini değiştirmez. Önceki yedek biçimi korunur.
- [Preview daily workload](web/work-demo.html#en-capacity) across all projects in the current workspace. Inspect projected deadline counts, days above a temporary threshold and same-minute reminder conflicts before approving a plan.
- Added keyboard navigation and an offline example. Tests cover boundaries, repeated local times, stale previews, rollback and workspace separation. No new storage fields or dependencies.

## 0.33.0

- [Tekrarlayan görevlerde](web/work-demo.html#workdays) kapalı tarihleri gerekçeleriyle incele. İstersen bu günleri ve ilgili hatırlatıcıları taslaktan çıkar. Kaydedilmiş işler ve bitiş tarihi korunur.
- İş panelindeki yazılı planın sonuna “. Kapalı günleri atla.” eklenebilir. Onaydan önce seçim değiştirilebilir. Tüm tarihler elenirse kayıt yapılamaz.
- [Recurring plans](web/work-demo.html#en-workdays) flag weekly and one-off closures. Opt in per draft via **Skip closed days** or a final “. Skip closed days.” in a Work phrase. Unfiltered plans retain existing behavior.
- Added coverage for calendar changes during review, reminder gaps, cancellation, backup compatibility, undo, bilingual input and offline use. No new dependencies or stored fields.

## 0.32.0

- [Çalışma takvimi](web/work-demo.html#workload) ile her alan için çalışma günlerini ve tek seferlik kapanışları önizleyip onayla. Kapalı günler önerilerden çıkarılır. Mevcut teslimler taşınmadan işaretlenir.
- Görev yedeği biçimleri korundu. Takvim ayarları **Kayıtlı takvimi indir** ile ayrıca yedeklenir. Başka bir alanın takvim dosyası reddedilir.
- Added a reviewed [work calendar](web/work-demo.html#en-workload) per workspace, with weekly working days, one-off closures, an affected task count and manual date warnings. All seven days remain available by default.
- Added a separate, scoped calendar JSON backup and restoration review. Tests cover damaged settings, stale edits, quota errors, read-only access, scheduling constraints and offline use.

## 0.31.0

- [İş yükü](web/work-demo.html#workload) ekranında **Tarih öner** ile bugünden başlayan 14 gün içinde en fazla üç seçeneği incele. Öncelik, günlük eşik, doğrudan bağlı teslimler ve isteğe bağlı hafta içi filtresi dikkate alınır.
- Seçim önce önizlenir. Yalnız onaylanan görevin tarihi değişir. Manuel düzenleme, isteğe bağlı geri alma, mevcut hatırlatıcılar ve yedek biçimleri korunur.
- Added local [date suggestions](web/work-demo.html#en-workload) with priority ordering, projected workspace counts, direct dependency bounds and a weekdays filter. Unavailable options have explanations.
- A suggestion opens the existing review. No automatic changes, external services, new packages or stored preferences. Added calendar, isolation, keyboard and offline coverage.

## 0.30.0

- [İş yükü](web/work-demo.html#workload) ekranında yedi günlük açık teslimleri projeye göre incele. Günlük eşiği aşan günleri, geciken, tarihsiz ve önceki görevi açık olan işleri bul.
- Bir tarihi değiştirmeden önce tüm çalışma alanındaki etkisini gör. Kayıt için açık onay gerekir. Hatırlatıcılar değişmez. Görev geçmişi önceden açıksa geri alma kullanılabilir.
- Added a bilingual [Workload view](web/work-demo.html#en-workload) with a seven-day chart, project filters, adjustable threshold, direct dependencies and a single-date review.
- Added regression tests for stale and cancelled approvals, read-only mode, workspace scope, quota errors, undo, calendar boundaries and offline use. No dependency or backup format changes.

## 0.29.0

- [Alt görev geçmişi](web/work-demo.html#step-history) çalışma alanı başına ayrı onayla açılır. En fazla 20 değişiklik tutulur. Bir listenin kaldırılmasını, sırasını, adım adlarını ve işaretleri karşılaştırarak geri alabilirsin.
- Geçmiş şifresizdir. Güncel adımlar yedekte kalır. Eski adım metinleri ve geçmiş tercihi yedeğe eklenmez. Ana geçmişi kapatmak iki geçmişi de temizler.
- Added separately opt-in [subtask history](web/work-demo.html#en-step-history) with bounded, per-task undo. Removing a parent purges its retained checklist versions. Existing task tracking does not opt anyone in.
- Cancelled history reviews cannot commit after waiting for a lock. Added tests for stale tabs, quota errors, selective erasure, corrupted chains, backup limits, privacy and offline recovery. No backup format changes.

## 0.28.0

- [Proje raporunda](web/work-demo.html#report) ana görevler ve adımlar ayrı hesaplanır. Tamamlanmış görevlerde kalan adımlar belirtilir. Genel veya proje bazında **Adımı kalan görevler** filtresiyle ilgili kartlara ulaşabilirsin.
- Varsayılan CSV’nin 14 sütunu korunur. Her indirmede isteğe bağlı yedi toplu sütun eklenebilir. Adım metinleri dışarı aktarılmaz. Kayıt ve yedek biçimleri değişmedi.
- The [Work report](web/work-demo.html#en-report) now separates step completion from task completion, flags completed tasks with steps left and filters matching owners, including unassigned tasks.
- Added opt-in CSV aggregates and tests covering pending steps, workspace isolation, stale downloads, offline review, legacy CSV compatibility and keyboard focus after the last step.

## 0.27.0

- İş panelinde [alt görevler](web/work-demo.html#steps) eklendi. Adımları düzenle, sırala, işaretle ve onaydan önce karşılaştır. Kart ilerlemeyi gösterir. Ana görev durumunu kullanıcı belirler.
- Alt görevli İş yedekleri v6 biçimindedir. Bu dosyaları v0.27.0 veya üstünde aç. Kontrol listesi olmayan kayıtlar önceki biçimlerini korur. Liste değişikliklerinde geçmişten geri alma yoktur.
- Added [reviewed Work checklists](web/work-demo.html#en-steps), read-only inspection and progress on cards. A saved checklist protects its owner against individual deletion and undo of creation.
- Work backup v6 preserves ordered steps across ID changes and supports optional notes. Comparison flags differences even at equal progress without displaying step titles. Added core and browser coverage for cancellations, conflicts, export limits, storage failure and offline use.

## 0.26.0

- [Yedek karşılaştırma](web/backup-demo.html) eklendi. Türkçe ve İngilizce görünüm, değişen alanları ve korunacak görevleri gösterir. Not metinleri karşılaştırma ekranına yazılmaz.
- Çakışan görev zinciri korunur. Diğer yeni görevler ayrı önizleme ve onayla eklenebilir. Kısmi yüklemede hatırlatıcılar atlanır. Mevcut v1–v5 biçimleri korunur.
- Added [local backup comparison](web/backup-demo.html#en) with field differences, filters and paging. The ordinary import still refuses conflicting v5 graphs. A separate reviewed action imports only independent new tasks and complete new chains, without reminders.
- Added core, UI and browser tests for graph isolation, duplicate reminders, stale reviews, storage errors, keyboard use, accessibility and the offline example.

## 0.25.0

- İş paneline [Görev notları](web/work-demo.html#notes) eklendi. Not ara, önceliğe göre filtrele ve bir önceki görevi seç. Önizleme ve onay gerekir. Döngüler ve bağlı görevleri kaldıracak işlemler engellenir.
- Notlar şifresizdir. Görev geçmişinde ve CSV’de tutulmaz. Notlu İş alanları v5 olarak yedeklenir. Geri yüklerken v0.25.0 veya üzerini kullan. Eski sürümü ayrı tarayıcı profilinde dene.
- Added [Work task notes](web/work-demo.html#en-notes), priority filters and advisory predecessor links. Read-only users can inspect them. Protected endpoints are excluded from deletion and creation undo.
- Work backup v5 remaps task references, checks workspace identity and stops on conflicts. Existing v1–v4 formats remain available for unannotated lists. Added core and browser checks for cancellation, stale tabs, quota, links and offline use.

## 0.24.0

- İş paneline [Planları yönet](web/work-demo.html#batch) eklendi. Birlikte oluşturduğun görevlerden tarih seç, korunacak kayıtları incele ve geri almayı onayla. Hatırlatıcıları kaldırmak ayrı bir seçim gerektirir.
- Geçmiş kapalıyken son plan yalnızca açık sayfada bir sonraki değişikliğe kadar geri alınabilir. Geçmiş açıksa planın tüm ekleme kayıtları son 50 değişiklik arasında kaldığı sürece bağlantısı korunur.
- Added [selective undo for new multi-date plans](web/work-demo.html#en-batch). Only unchanged tasks can be selected. The original task IDs, optional reminder references and history are checked before a single reviewed write.
- Existing tasks are never inferred into groups. Backup formats and legacy identifiers are unchanged. Added browser and core coverage for conflicting edits, cancellation, retention, storage failure and workspace boundaries.

## 0.23.0

- İş paneline [Cümleyle planla](web/work-demo.html#schedule) alanı eklendi. Türkçe veya İngilizce yaz, tarihleri düzenle, önizle ve onayla. Gün değiştiğinde eski cümleyi tekrar değerlendir.
- Tek gün, hafta içi, hafta sonu, seçili günler ve aylık planlar mevcut kaydetme, yedek ve geri alma kurallarını kullanır. Ses ve ana ekran komutları değişmedi.
- Added [Plan in words](web/work-demo.html#en-schedule) for Work editors. Local recognition fills an editable draft. Saving uses the existing review path with no new data format, permission or dependency.
- Added parser and browser checks for calendar boundaries, ambiguous input, cancellation, edits, duplicate protection, read-only mode, offline examples and keyboard use.

## 0.22.0

- İş panelinde günlük, seçili hafta günlerinde veya aylık tekrarlayan görevleri [örnek verilerle dene](web/work-demo.html#repeat). İsteğe bağlı saat seç, tarihleri ve atlanan kayıtları incele, ardından onayla.
- Eski görevler, v3 ve v4 İş yedekleri ve çalışma alanı anahtarları korundu. Geçmiş açıksa her yeni görev ayrı geri alınabilir. Hatırlatıcılar bağımsızdır.
- Added a [bounded recurrence planner](web/work-demo.html#en-repeat) for Work editors. One reviewed write adds independent dated tasks and optional local reminders to the selected workspace. No background service or new data format.
- Added regression checks for calendar boundaries, clock changes, stale approval, repeated plans, history retention, backup limits, storage failure, workspace isolation and offline practice.

## 0.21.0

- İş profilinde adlandırılmış yerel alanlar oluştur, alanı seç ve görevlerini ayrı tut. Eski İş kayıtları Ana alanda kaldı. [Geçici örneklerle dene](web/spaces-demo.html).
- Ayrı v4 yedekleri, kimlik ve ad denetimi, onaylı kurtarma ve yanlış hedef koruması eklendi. Kişisel v1 ve Ana alan v2/v3 dosyaları korunur.
- Added named local Work areas, scoped tasks, reports, history, reminders, packs, chat slots and per-tab preferences. Optional actions start off for named areas. Existing keys remain unchanged.
- Added [offline practice](web/spaces-demo.html#en) and checks for reload, cancellation, conflicting recovery, stale reviews, storage failure and workspace-specific backups. Local areas share a browser and provide no account authentication.

## 0.20.0

- [Modül izinlerini dene](web/modules-demo.html). Sohbet ve eklenti yönetimini ayrı ayrı kapat. İş profilinde CSV indirme ve takvim uyarısı seçeneğini de kontrol et. Seçimleri onaydan önce incele.
- Sekme ve profil tercihleri görev ve yedek biçimlerini değiştirmez. Salt okunur moddaki işlemler kapalı kalır. Hatalı modül ayarı görevleri ve yedekleri engellemez.
- Added optional action controls per profile and tab. Check permissions at use time, including before a chat request or a reviewed CSV download. Existing tasks, active pack replies and backup formats are unchanged.
- Added a [standalone example](web/modules-demo.html#en) and automated checks for interrupted reviews, malformed preferences, read-only mode, tab isolation, writes and offline operation. Settings remain local to the browser.

## 0.19.0

- İş paneline pazartesi başlayan aylık takvim, proje filtresi ve teslim listeleri eklendi. Seçilen güne görev ekle, tarih değişikliğini önizle ve onayla. Mevcut İş verileri, geçmiş ve yedek biçimleri korunur.
- Düzenleme modunda tarayıcı uyarıları isteğe bağlıdır. Bildirimler görev ve proje adlarını içermez. Sayfa açıkken çalışır. [İzin istemeyen örneği dene](web/work-demo.html#calendar).
- Added a Monday-first Work calendar with keyboard navigation, project filters, upcoming and overdue tasks, and date-prefilled editing. Day boundaries use the device calendar.
- Added optional generic alerts for overdue and due-today tasks while the Work page is open. Added tests for leap dates, history, read-only mode, permission cancellation, simulated alerts, midnight rollover and offline use.

## 0.18.0

- İş paneline proje ilerlemesi ve teslim özeti eklendi. Proje ve teslim düğmelerinden ilgili görevleri aç. Rapor, onaylanan değişiklikler ve geri alma işlemleriyle güncellenir.
- Düzenleme modunda proje özetlerini CSV olarak indir. Görev adları, hatırlatıcılar ve geçmiş dosyaya eklenmez. [Örnek raporu aç](web/work-demo.html#report).
- Added task-weighted reporting with a local calendar, project filters and a standalone offline example. The report is calculated from the shared task list without additional storage.
- Added tests for rounding, older tasks, history, CSV quoting, cross-tab changes, read-only access, keyboard navigation and browser accessibility.

## 0.17.0

- İş panelinde isteğe bağlı görev geçmişi. Ana ekran ve panelden yapılan son 50 tekil değişikliği yerel olarak sakla. Göreve göre filtrele, eski ve yeni değerleri karşılaştır, geri almayı önizle ve onayla.
- İş panelinde silme önizlemesi eklendi. Geçmiş açıkken silinen görevler saklanır. Geçmişi silip kapatmak mevcut görevleri korur. Toplu silme geçmişi de temizler.
- Added opt-in Work history shared with the command panel and per-task undo. A single local write saves the task list and its history. Conflicting titles and stale reviews block restoration.
- Added browser checks for keyboard cancellation, two tabs, read-only access, reload, removal, restoration and offline practice. History is excluded from backups.

## 0.16.0

- İş profilindeki görevleri projeye, duruma ve teslim gününe göre takip et. Ana ekran ve İş paneli aynı listeyi kullanır. Önizleme, onay, salt okunur mod ve sekmeler arası değişiklik kontrolleri korunur.
- [Geçici örneklerle dene](web/work-demo.html). Gerçek listeyi yerel sunucudan aç. İş paneli ayrıntıları v3 yedeğinde yer alır. Kişisel v1 ve İş v2 dosyaları açılabilir.
- Added a Work board with project filters, three status columns and local calendar deadlines. The board and command panel use the same records. Browsers supporting Web Locks serialize Work writes across tabs. Every board save checks the original snapshot and verifies the write.
- Added an offline sample board, Work v3 backup support and browser checks covering approval, keyboard navigation, reload, conflicts, read-only mode and backup restoration.

## 0.15.0

- Kişisel ve İş profilleri aynı tarayıcıda ayrı görev, hatırlatıcı, eklenti ve sohbet kayıtları kullanır. Mevcut kayıtlar ve eski yedekler Kişisel profilinde açılır.
- Sekmenin profilini ve kullanım modunu üst çubuktan seç. Salt okunur modda görevleri ve özetleri inceleyebilirsin. Düzenlemeye herkes geri dönebilir. Bu yerel özellik ayrı kullanıcı hesapları sağlamaz.
- Added local Personal and Work profiles with independent saved data. The current tab remembers its selection on reload. Read-only mode prevents accidental changes in the panel. Anyone using this browser can return to editing.
- Preserved personal backup v1 and added work backup v2. A profile mismatch stops import before preview. Added coverage for separate tabs, edit guards, backup compatibility and encrypted memory.

## 0.14.0

- **Bu tarayıcıda sakla** seçeneğiyle bir paketi kaydet. Kayıtlı bir paketi kapatıp sonra yeniden açabilir veya silmeden önce hangi paketi seçtiğini kontrol edebilirsin. İlk açılışta kayıt seçeneği kapalıdır.
- Güncellemeden önceki kayıtlı sürümü önizleyip geri yükleyebilirsin. [İki örnekle dene](EXTENSIONS.md). F5 sonrasında görevlerin korunmasını, Chrome tamamen kapatılıp açıldığında etkin ve geçici paketlerin davranışını sınayan kontroller eklendi.
- Opt in to storing individual packs locally. Pause, resume or forget a saved pack and switch between its two latest saved versions. Temporary files still clear on reload. The v1 manifest format is unchanged.
- Added restart, conflict, stale-tab and recovery checks. Unreadable pack data is preserved until an explicit reset. Task backups remain separate.

## 0.13.0

- Aynı sekmede altı JSON komut paketi kullanılabilir. Bir paketi güncellemeden önce değişiklikler gösterilir ve ayrı onay alınır. Bir paketi kapatmak diğer paketleri etkilemez.
- Çevrimdışı komut oluşturucu iki dildeki yanıtları örnek sayılarla gösterir ve doğrulanmış JSON indirir. **Gün sonu** örneğini **İş yüküm** ile birlikte kullanabilirsin.
- The registry combines up to six compatible v1 packs. Each pack is identified by its first command ID. Cross-pack conflicts reject the entire candidate. The CLI validates multiple files together.
- Added a bilingual, offline command builder and browser checks that import the downloaded file, exercise updates and preserve task data. See the [pack guide](EXTENSIONS.md).

## 0.12.0

- Seçtiğin son soru ve yanıtı veya ekrandaki en fazla üç konuşma turunu bir parolayla tarayıcıya kaydedebilirsin. Otomatik kayıt yok. Dil ve mod değişince ayrı kayıt kullanılır.
- Tek dosyalık hafıza denemesi mikrofon ve API anahtarı istemez. Ekranı temizlemek ve şifreli kopyayı silmek ayrı işlemlerdir.
- Optional encrypted snapshots include a preview, explicit replacement and deletion, and local restore into an empty conversation. Restoring does not read aloud or send history to a provider.
- Added storage conflict, cancellation, corruption, offline reload and mock-provider checks. See [device memory](MEMORY.md) for limits and recovery behavior.

## 0.11.0

- **Yapay zekâya sor** penceresi ve ayrı sesli sohbet denemesi, söylediğin cümleyi düzenlenebilir bir taslağa ekler. Gönderim için düğmeye basman gerekir. Türkçe ve İngilizce örnekler anahtar gerektirmez.
- Son yanıt cihazda uygun ses varsa dinlenebilir. Yazmaya başlamak dinlemeyi, yeni bir konuşma başlatmak okumayı durdurur. Tarayıcı ses tanıma hizmeti internet kullanabilir.
- Added push-to-talk dictation with separate consent, editable drafts and local readout in the panel and a standalone presentation exercise. Typing, switching tabs, clearing or closing interrupts capture. Recognition may use the browser’s online service.
- Added simulated microphone and speaker tests for cancellation, delayed callbacks, three-turn follow-ups and provider payloads. Hardware and live API checks remain separate. The text-only exercise stays independent.

## 0.10.0

- Takip sorularına son üç soru ve yanıtı ekleme seçeneği geldi. Varsayılan gönderim yalnızca yeni soruyu ve yanıt dilini içerir. Temizleme ve kapatma, bekleyen yanıtın ekrana geri dönmesini engeller.
- Türkçe ve İngilizce sunum örneği API anahtarı olmadan denenebilir. Görev listesine erişmez.
- A reusable in-memory chat module supports explicit follow-up context, single-question mode, cancellation and a three-exchange limit. The server validates message pairs and assigns roles.
- The standalone presentation exercise uses local templates. Browser checks cover keyboard navigation, accessibility, clearing, consent and separation from tasks with a simulated provider.

## 0.9.0

- Üç adımlık sesli komut testi ana panelden bağımsız olarak da açılabilir. Sadece örnek komutları tanır ve görevleri çalıştırmaz.
- Sonuç raporunda her adımın deneme sayısı ve son hata kodu görünür. Daha sonra başarılı olan adımda önceki hata kodu korunur. Rapor isteğe bağlı olarak TXT biçiminde indirilebilir.
- The panel and standalone speech page share one three-step check. The report keeps retry counts and the last error without including transcripts or task names. Switching languages on the standalone page clears the test.
- Browser tests exercise simulated speech, retries, cancellation and local downloads. A physical microphone and speech provider require separate checks. The local input level meter and text practice stay independent.

## 0.8.0

- Panel ve deneme ekranındaki önizlemelerde ilk odak İptal düğmesine gelir. Tab ile Onayla’ya geçilir. Esc işlemi iptal eder. Geri bildirim penceresinde Esc yalnızca pencereyi kapatır.
- Komut kutusuna hızlı geçiş eklendi. Ana panelde görevlere ve hatırlatıcılara da klavyeyle geçilebilir. Satır düğmelerinin erişilebilir adları işlem, numara ve başlığı içerir.
- Both previews start on Cancel. Keyboard users can skip to the command box and return to a row after acting on it. The panel restores focus when a second tab invalidates a preview.
- Added keyboard journeys and automated accessibility checks to the Chrome test suite. Stored lists, backup formats and runtime dependencies are unchanged.

## 0.7.0

- Ses tanıma birbiriyle çelişen metinler sunduğunda veya birden fazla komut parçası gönderdiğinde işlem uygulanmaz. Mevcut taslak korunur. Komut kutusuna yazmaya başlamak dinlemeyi durdurur.
- Görev numaraları ve süreler için 1–99 arasındaki sayıların Türkçe ve İngilizce yazılışları desteklenir. Belirsiz görev numaraları reddedilir.
- Deneme ekranına mikrofon gerektirmeyen komut karşılaştırması eklendi. Görev, yedek ve eklenti dosyası biçimleri aynı kaldı.
- Speech disagreements and late approvals after typing no longer apply a pending change. The parser accepts Turkish and English number words up to 99. Compare two phrases in the demo without running commands.
- Browser checks use simulated transcripts. Physical microphones and recognition services require separate verification.

## 0.6.0

- Beş saniyelik ses seviyesi ölçümü eklendi. Ana paneldeki mikrofon testinden veya tek HTML dosyasından açılabilir. Ses tanıma başlatmadan girişi kontrol eder.
- Ölçüm durduğunda ses girişi bırakılır. İzin geç gelse bile eski ölçüm yeniden başlamaz.
- Added a local input meter with a separate permission request, explicit stop and automatic cleanup. No changes to saved tasks or the voice command flow.
- Automated checks use synthetic audio. Physical microphone results depend on the device and browser.

## 0.5.0

- Dört adımlı denemede Türkçe ve İngilizce komutlarla örnek görev üzerinde çalışabilirsin. Deneme bellekte açılır ve kendi görev listene dokunmaz.
- İsteğe bağlı sorun raporu ekranda incelenebilir ve metin dosyası olarak indirilebilir. Rapor, komut ve görev metinlerini içermez.
- Added an isolated practice page and a repeatable build for a single offline HTML file. Try adding, renaming, completing and summarizing a task. Optional feedback stays local until the user shares it. Existing storage and backup formats are unchanged.

## 0.4.0

- **Görev özeti** komutuyla tamamlanan, bekleyen ve toplam görev sayılarını gör.
- Panelde [Türkçe ve İngilizce komut paketlerini](EXTENSIONS.md) önizleyip etkinleştir. Her paket sadece açık sekmede, sayfa yenilenene kadar çalışır.
- Örnek paket, dosya denetleyicisi ve [ilk deneme rehberi](PILOT.md) eklendi. Görev ve yedek biçimi aynı kaldı.
- Added a built-in progress summary, opt-in JSON replies with numerical fields, a validator, a workload example and a first-run guide. No migration is required.

## 0.3.0

- Görevleri ve hatırlatıcıları JSON dosyasına yedekleme eklendi. Önizleme, mevcut listedeki kayıtları korur ve eksik kayıtları gösterir.
- Onaydan önce liste değişirse dosyayı yeniden seçmek gerekir. Bozuk veya desteklenmeyen dosyalar uygulanmaz.
- Added a local backup format, explicit merge preview, duplicate protection and checks for interrupted or stale imports. Existing browser storage and the server port are unchanged.

## 0.2.0

- TR ve EN dillerinde üç adımlı mikrofon testi eklendi. Gerçek komutları çalıştırmadan tanımayı ve yeniden başlatmayı denetler.
- İzin, ses girişi ve bağlantı hataları ayrı açıklanıyor. Geç gelen ses sonuçları durdurulan oturumu yeniden açamaz.
- Windows ve Linux otomatik kontrolleri, Chrome arayüz denemesi ve örnek hata bildirim formu eklendi.
- Added an isolated three-step voice check, per-error recovery, automated checks and a bilingual issue template. Automated speech events are simulated. Real hardware needs a separate check.
- The storage key, data format and server port are unchanged.

## 0.1.1

- Türkçe büyük harflerle yazılan “JARVİS”, “bana beş dakika sonra …” ve “Görev 2’nin adını …” kalıpları eklendi. Görev numaralarında # işareti kullanılabilir.
- Eksik hatırlatma metni ve bazı olumsuz yeniden adlandırma ifadeleri artık değişiklik taslağı oluşturmaz.
- Yeni komut örnekleri ve testleri eklendi. [Cihaz kontrolü](VOICE-CHECK.md) gerçek mikrofon denemelerini anlatır.
- Existing lists are compatible when opened at the same address in the same browser profile.
- Added Turkish inflection and wake-word handling, optional task number prefixes, more boundary checks and a manual audio test guide.

## 0.1.0 · Yerel prototip / Local prototype

- Türkçe ve İngilizce komutlar, görev önizlemesi, iptal, yerel kayıt ve süreli hatırlatıcılar.
- Local task previews, cancellation, storage and timed reminders. Optional browser speech and a separate, opt-in AI question panel.
