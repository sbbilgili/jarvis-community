# Jarvis Community v0.57.0-rc.249 · İki iptal ve yeni vade

## v0.57.0-rc.300 · Offline archive checks

This update covers rc.250–300. It adds profile-scoped recovery, offline dialogue and 32 version panels. Run Node 20 or newer and use the following commands from the repository root.

```sh
node checks/build-pilot.mjs
node checks/build-versions.cjs
node checks/build-bridge.cjs
node --test --test-concurrency=2
```

Open `dist/Jarvis-rc300-A03.html` and `dist/Jarvis-rc300-Kopru.html` after building. The local rc.300 suite passed 6,258 tests. A03 remains under review. The second English 100-record benchmark and the English restore flow timed out. Physical-device testing is pending. This build does not enable live access.


30 Aralık 2026 · V2.6 · A aşaması · Özel test paketi

rc.248 kaynak arşivinin SHA-256 değeri önceki raporla eşleşti.
`50319f7a55141af2f1ac3b2552b40b986136b422649513afbb43d1e5a1584a69`

## Sonuç

Chromium 131.0.6778.0, Linux, Playwright, yapay saat. Türkçe 360 px, İngilizce 1280 px. Her dilde ayrı geçici profil ve beş farklı tarayıcı süreci kullanıldı. İki ilk uyarının vadeleri 5 ve 8 saniyeydi. İkisi sırayla onaylanarak kaldırıldı. Üçüncü uyarının kimliği ve başlığı değişmeden vadesi açık onayla 12 saniyeden 22 saniyeye taşındı.

| Kontrol | TR | EN |
|---|---:|---:|
| Normal yeniden açılışta iptal edilen veya eski vadede gösterilen | 0 | 0 |
| Eski çalışma kopyasıyla açılışta geri gelen iptal | 0 | 0 |
| 21.999 ms anına kadar erken uyarı | 0 | 0 |
| 22.000 ms anında panel uyarısı | 1 | 1 |
| Aynı anda, ardından 23.000 ms ve yeniden açılışta tekrar | 0 | 0 |

Her iki depoda tek gösterim kaydı kaldı. Kimlik 3 ve vade 22.000 ms idi. Örnek görev ve sonraki kimlik korundu. Normal açılışın ardından eski çalışma belgesi deneme amacıyla geri kondu. IndexedDB kaydı korundu. Son işlemden sonra tarayıcı bir kez daha tamamen kapatılıp açıldı.

## Kurtarma sınırı

Aynı profil ve çalışma alanı için en fazla 32 geçiş tutulur. Revizyon, kimlik, vade ve belge özetleri doğrulanır. Zincirin bir adımı uyuşmazsa kısmi onarım yazılmaz. Başlık ve notlar doğrulama kaydına kopyalanmaz. Erteleme, mevcut vade ile şimdiki zamanın daha geç olanına 10 saniye ekler. Kurtarmada onaylanan mutlak vade kullanılır.

Yeni senaryoda onay kayıtlarının yazılması beklendi. Kayıt tamamlanmadan güç kesilmesi, iki deponun birlikte silinmesi ve sekmeler arasında eşzamanlı düzenleme bu sonuçla doğrulanmış sayılmaz.

## Ek kontroller

rc.248’in eksik Türkçe IndexedDB kesinti testi kaynak sürümde geçti. rc.249’da hem Türkçe hem İngilizce için localStorage ve IndexedDB onarımı sırasında geçici Chromium süreci kesildi. Dört koşuda da yalnız eksik depo onarıldı, iptal edilen uyarı dönmedi ve sonraki vade bir kez uyardı. TR/EN şema kontrolü geçti.

Node.js v24.24.0 · 5.720 test geçti. Hata, iptal ve atlama yok.

Komutlar ve ortam için PILOT.md, çıktılar için kanit-249 klasörü kullanılabilir. A aşamasının tüm kabul grupları bu turda yeniden çalıştırılmadı. Uyarı ölçümü panelde yapıldı. Fiziksel Windows ve işletim sistemi bildirimleri ertelendi. Gerçek kişisel veri, mikrofon, cihaz veya dış servis kullanılmadı.

## Sonraki hedef

V2.6’da iki geçici sekmede aynı yapay hatırlatıcıyı birinde iptal edip diğerinde erteleyelim. Eski onay geçersiz kalsın. Kapanıştan sonra yalnız geçerli karar korunsun. TR/EN yapay saat kullanalım. Fiziksel testler ertelensin ve gerçek erişim kapalı kalsın.
