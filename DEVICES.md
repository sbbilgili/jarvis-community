# Ses oturumu ve cihaz sınırları / Voice and device boundaries

15 Aralık 2026 · [Yol haritası](ROADMAP.md) · [Deneme](web/talk.html) · [Cihaz kontrolü](VOICE-CHECK.md)

## Bugünkü sınır

Komut çözümleyicisi, değişiklik önizlemesi ve kayıt adımı ayrı kalır. Tarayıcıdaki bir ses sonucu, bir cihaz düğmesi veya bir model yanıtı tek başına değişiklik onayı sayılmaz. Ana panelin tek seferlik diktesi, API sohbeti ve şifreli kayıtları kendi kurallarını korur.

İlk çok turlu deneme yalnızca sunum örneğinde çalışır. Hem yapay olaylar hem tarayıcı aynı oturum akışını kullanır. Dinleme başlamadan izin alınır. Yanıt ancak tanıma bağlantısı kapanınca işlenir. Okuma varsa son ses parçası bitmeden bir sonraki dinleme başlamaz. Durdurma, hata, gizlenme ve zaman aşımı oturumu geçersiz kılar. İzin veya bağlantı geri gelince yeniden başlatma kararı kullanıcıya aittir.

## Tasarım karşılaştırması

| İncelenen kaynak | Yararlı gözlem | Community kararı |
| --- | --- | --- |
| [halilozat/jarvis](https://github.com/halilozat/jarvis/tree/daf7d6038e6f0ad92609180cf90f1611f264d42c) | [Sağlayıcı seçimi](https://github.com/halilozat/jarvis/blob/daf7d6038e6f0ad92609180cf90f1611f264d42c/server/src/providers.ts#L12) ve deneme yanıtları ayrılabiliyor. | Tanıma, model ve okumayı ayrı seç. Bir sesi birden fazla hizmete otomatik gönderme. |
| [Zhilly-PC](https://github.com/sacriphanius/Zhilly-PC/tree/87f62fa7b692df20e27fc37b66f03c5f870cdaff) | [Durumlar](https://github.com/sacriphanius/Zhilly-PC/blob/87f62fa7b692df20e27fc37b66f03c5f870cdaff/src/state_machine.py) ve yanıt bitişiyle tekrar dinleme. | Beklemede mikrofonu bırak. Linux araçları ve sağlayıcı protokolü çekirdeğe girmez. |
| [Zhilly](https://github.com/sacriphanius/Zhilly/tree/73ab431b96a2438cf1ae52e70a0fd92d867e8a4d) | [Saatte dokunma, düğme ve ekran](https://github.com/sacriphanius/Zhilly/blob/73ab431b96a2438cf1ae52e70a0fd92d867e8a4d/T-Watch-S3/main/boards/t-watch-s3/t_watch_s3.cc#L157) tek arayüzde birleşiyor. | Girdi türleri aynı durdurma kuralına bağlı olsun. Kart başına çekirdeği kopyalama. |
| [XiaoZhi ESP32](https://github.com/78/xiaozhi-esp32/tree/2aadcead61dca64a8b8d18e8831cb45d7593c2f6) | [Sınırlı ses kuyrukları](https://github.com/78/xiaozhi-esp32/blob/2aadcead61dca64a8b8d18e8831cb45d7593c2f6/main/audio/audio_service.h#L40) ve kart arayüzü var. [Sesli bildirimler](https://github.com/78/xiaozhi-esp32/blob/2aadcead61dca64a8b8d18e8831cb45d7593c2f6/docs/notify.md#L31) teslim onayı taşımıyor. | Ölçümden sonra ses aktarımını değerlendir. Görev bildiriminin teslim ve süre kurallarını ayrıca tasarla. |

## Future device experiments

1. **Simulate first.** A test peer may offer a task draft. Only the local reviewer can apply it. Exercise dropped sessions, stale drafts, wrong workspaces, rescheduled alerts and duplicate deliveries. A fake transport does not establish authentication or real message delivery.
2. **Before any network bridge**, require a separate design review. Bind a short-lived pairing challenge to a physical action, issue revocable per-device credentials and check the user, tenant, workspace and action on the authoritative side. A local profile, name or UUID cannot prove identity. Do not accept remote approvals, arbitrary shell input or executable extensions.
3. **After trust is established**, evaluate one encrypted transport first. Reconnect with a fresh session and bounded delays. Drop old audio and approvals. Give notifications an event ID, revision and expiry. Suppress duplicates, acknowledge delivery explicitly, and keep content hidden on locked devices.
4. **Hardware trials** need a visible microphone indicator, physical stop, safe defaults without internet, licensed models, speaker echo measurements and idle power measurements. Check the board target and signature before updates, test boot failure and power loss, and retain a verified recovery path. [ESP-IDF OTA documentation](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/ota.html)

No firmware, broker, device account, cross-device synchronization or third-party assets ship with this exercise. The two firmware repositories have MIT root notices. Their components and artwork need separate review. The [ESP-SR license](https://github.com/espressif/esp-sr/blob/master/LICENSE) specifically refers to Espressif products. We found no repository-wide redistribution license for the other two references. No reference code was imported.
