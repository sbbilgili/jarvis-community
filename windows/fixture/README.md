## D · 35.3 C · Tek pencere provası

Izin-Provasi.html ile biten dosyayı aç. “Bir kez prova” ile başla. Doğrulama sırasında “Durdur” veya Esc kullan. Yeniden başlatıp “Yeniden aç” seçeneğini dene. HWND 20 aynı kalır, örnek numarası değişir ve yeni izin gerekir. Gösterge ile durdurma düğmesini aynı anda görebileceğin bir boyutta kullan. HTML yalnızca yapay bir modeldir.

Windows kaynakları windows/fixture altında. Ana panelde BASLAT.cmd bunları başlatmaz. Win32 uygulaması sadece kendi pencere ve düğme kimliğini kullanarak gözlemi benzetir. UI Automation okuyucusu derlemeye bağlı değildir. Gerçek erişim için ayrı karar gerekir.

## Build and acceptance

The Node application does not build or launch this optional Windows-only lab. Use a standard user, no elevation. With an existing MSVC C++17 toolchain and Windows SDK, open a Developer Command Prompt in this directory. Run build.cmd. It compiles and runs the portable session test and builds JarvisFixture.exe. Start that program manually. No executable is distributed. The simulation does not use UI Automation, enumerate the desktop, inject input or connect to a service. It is an independent process, not an OS sandbox.

1. Expect a closed indicator, no start on launch and an inert Preview button in the owned Rapor window.
2. Start one simulation. Look for the visible waiting notice, then the simulated confirmation. Stop or press Esc inside the application. Confirm that reopening never restarts the request.
3. Repeat and close or reopen Rapor during the 600 ms delay. The old event must never confirm a new request. Try minimizing, switching applications and closing the controller.
4. Repeat after 12 seconds. No old confirmation should remain. Record OS build, compiler, display scale and outcome without private screenshots. Report untested steps as pending.

## Boundary

session.hpp is the shared native guard. The HTML mirror is independent. Only synthetic observations are linked. uia_readonly.cpp is unbuilt source for review. There is no COM creation, live lease implementation or runtime toggle. Never infer authorization from a simulated grant. A future authorized integration needs a cancellable worker, a trusted current generation and process binding, latest visibility and revocation checks, and a fail-closed acceptance test. The number 101 belongs exclusively to the inert button in this fixture. No desktop fallback or general window selector.

Linux guard test in this directory: g++ -std=c++17 -Wall -Wextra -Werror -pedantic session_test.cpp -o /tmp/jarvis-session-test && /tmp/jarvis-session-test
