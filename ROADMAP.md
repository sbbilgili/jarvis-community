# Jarvis Community · Yol haritası / Roadmap

15 Aralık 2026 · [Başlangıç / Baseline v0.38.0](https://github.com/sbbilgili/jarvis-community/tree/23d0e1e35746a1ade492bb67efa09ee65784101c)

Bu sıra bir geliştirme planıdır. Yayınlanmış davranış için [sürüm notlarını](CHANGELOG.md) ve [cihaz testlerini](VOICE-CHECK.md) kontrol et. Her aşamayı ayrı, doğrulanabilir değişiklikler halinde ele alıyoruz. Windows ilk hedef. Komutlar ve onay kuralları işletim sistemi sürücülerinden ayrı kalacak.

| Sıra | Hedef | Sonraki adıma geçiş ölçütü |
| --- | --- | --- |
| Şimdi | İş panelinde mevcut hatırlatıcının saatini düzenle. | Kimlik, görevler ve yedek biçimi korunur. İptal, eski taslak, ikinci sekme, geri alma ve yeni zamanda tekrar uyarı sınanır. |
| A | Önce ücretsiz ses denemesinde sınırlı takip oturumu ve görünür durdurma. | Varsayılan tek tur korunur. Onay beklerken dinleme olmaz. İzin kaybı, sekme değişimi, süre aşımı ve durdurma sonrasında gecikmiş ses olayları yok sayılır. Gerçek Windows mikrofon ve hoparlör sonuçları ayrı kaydedilir. |
| B | Konuşma tanıma, model ve seslendirmeyi ayrı seç. Yerel uyandırmayı daha sonra dene. | Sahte sağlayıcı ve çevrimdışı başlangıç testleri geçer. Kullanıcı kabulü olmadan buluta geçiş yapılmaz. Model lisansı, yanlış uyanma, yankı ve kaynak kullanımı gerçek cihazda ölçülür. |
| C | İlk araç yalnızca kullanıcı tarafından seçilmiş bir belgeyi okur. Ardından yerel tercihler, araştırma ve salt okunur sistem özeti. | Boyut ve süre sınırı, iptal, şema doğrulaması, içerik ile komut ayrımı ve izin kapsamı test edilir. MCP bir bağlantı seçeneği olarak değerlendirilir. |
| D | Tek pencere veya tek kamera karesi için yerel okuma ve OCR. | Kullanıcı her kaynağı seçer. Önizleme iptalinde kaynak bırakılır. Görüntü saklama, harici gönderim ve otomatik tıklama varsayılan olarak kapalıdır. |
| E | İzinli bir Windows deneme uygulamasında sınırlı eylem. | Hedef ve odak tekrar doğrulanır. Kritik işlemler ayrı insan onayına bağlıdır. İptal ve acil durdurma sınanır. Serbest kabuk komutu sunulmaz. |

### Teknik referans / Technical reference

[Zhilly-PC · 87f62fa](https://github.com/sacriphanius/Zhilly-PC/tree/87f62fa7b692df20e27fc37b66f03c5f870cdaff) was reviewed as a Linux design reference. Useful questions came from its [voice state transitions](https://github.com/sacriphanius/Zhilly-PC/blob/87f62fa7b692df20e27fc37b66f03c5f870cdaff/src/state_machine.py) and [tool registry](https://github.com/sacriphanius/Zhilly-PC/blob/87f62fa7b692df20e27fc37b66f03c5f870cdaff/src/mcp/registry.py). At this revision we could not verify a redistribution license. No source, models or artwork were imported. No dependency on its services is planned.

### Contributor priorities

Finish reversible reminder edits before testing opt-in conversation sessions. Keep single-turn input as the default. Test stop, timeouts, late callbacks, permission loss and background tabs with a fake voice provider first. Measure real microphone behavior, speaker feedback and idle resource use on Windows separately. Then evaluate offline wake detection and interchangeable providers.

Keep tool access read-only at first. Treat content from files, web pages and images as untrusted data. A model cannot approve its own request. Limit future actions to a specific target and reviewed inputs, cancel on state changes and keep sensitive content out of diagnostic logs. Local profiles cannot provide tenant authentication. Use synthetic data in public tests. Private connectors and production data stay outside Community.
