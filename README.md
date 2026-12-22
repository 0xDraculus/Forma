# Forma Home

منظّم يومي للتمارين والمهام والدراسة والعمل والصحة. تضم المكتبة 176 تمرينًا مع البحث بالعربي والإنجليزي. تبقى بياناتك على أجهزتك، وتقدر تفعّل المزامنة بين الأجهزة على شبكة البيت.

## تحميل البرنامج

افتح [ملفات التحميل](https://github.com/0xDraculus/Forma/releases) من حساب عنده صلاحية الوصول للمستودع الخاص. اختر الملف المناسب من الجدول.

| الجهاز | الملف | التشغيل |
| --- | --- | --- |
| Windows x64 | `Forma-Setup-Windows-x64.exe` | شغّل المثبّت وافتح Forma Home |
| Linux Mint amd64 | `Forma-Setup-LinuxMint-amd64.deb` | ثبّت الحزمة وافتح Forma Home من قائمة البرامج |
| هاتف أو تابلت أندرويد | `Forma-Android.apk` | ثبّت التطبيق على جهاز يدعم ملفات APK |
| آيفون مع كمبيوتر ويندوز | `Forma-iPhone-Windows-x64.exe` | شغّل الملف على الكمبيوتر لعرض رمز QR |
| آيفون مع كمبيوتر Linux Mint | `Forma-iPhone-LinuxMint-amd64.deb` | ثبّت الحزمة وافتح Forma for iPhone |
| مشروع آيفون مستقل | `Forma-iPhone-Xcode.zip` | يحتاج Mac وXcode وتوقيع Apple. اقرأ دليل المشروع داخل الملف |
| نسخة محمولة | `Forma-Home-Gym100.zip` | فك الضغط واقرأ [دليل التشغيل](work/plus/README.md) |

**على الآيفون** افتح رابط QR في Safari على شبكة منزلية موثوقة، ثم اختر مشاركة ← إضافة إلى الشاشة الرئيسية. افتح الأيقونة قبل إدخال البيانات. يلزم بقاء مشغّل الكمبيوتر على عنوان الشبكة نفسه لفتح التطبيق مجددًا والمزامنة. تُحمّل الصفحة عبر HTTP محلي. مشروع Xcode منفصل ولم يُختبر على آيفون فعلي.

**للمزامنة** افتح Settings & Data Vault في تطبيق الكمبيوتر، ثم Home network ثم Enable home sync. اختر عنوان الكمبيوتر في شبكة البيت وأدخل العنوان والمنفذ ورمز الاقتران على الهاتف واضغط Sync now. المنفذ الافتراضي للمزامنة هو `43821` ومشغّل الآيفون يستخدم `43822`. احتفظ بنسخة احتياطية قبل نقل بياناتك أو تغيير عنوان الشبكة.

## Project guide

| Path | Contents |
| --- | --- |
| [work](work/README.md) | Original React and TypeScript web planner. The original offline [Forma.html](outputs/Forma.html) opens locally after download. |
| [work/plus](work/plus/README.md) | Expo companion, desktop extension, LAN bridge, exercise catalog and [verification notes](work/plus/tests/RESULTS.md). |
| [work/setup](work/setup) | Packaging scripts for Windows, Linux Mint and Android. |
| [work/iphone](work/iphone) | Local QR launcher, SwiftUI shell, WebKit tests and Xcode project generator. |
| [SHA256SUMS.txt](SHA256SUMS.txt) | SHA-256 checksums of the downloadable packages. |

### Run locally

Use Node.js 24 or newer. To open the existing desktop companion without installing development dependencies, run `node bridge/desktop.cjs` in `work/plus`. To stop it, use `node bridge/desktop.cjs --stop`. See the [setup guide](work/plus/README.md) to pair devices or import previous records.

Run the original web development server from `work` with `npm ci` followed by `npm run dev`. Run `npm test` there for the web tests. From `work/plus/mobile`, use `npm ci`, `npm run typecheck`, `npm run check:core`, and `npm start`. Use `npm run build:addons` for the bridge and desktop extension and `npm run export` to generate the mobile bundle.

### Packaging notes

The build scripts use relative paths. Run them from their own directories. On Windows with Python 3, PowerShell 7, Edge and the .NET Framework compiler, prepare the mobile export first. From `work/setup`, use `python tools.py` to fetch the pinned toolchain and verify every download. If a vendor's latest archive has changed, obtain the matching version. Keep the checksum checks enabled. Then run `node assemble.cjs`, `node icon.cjs` and `python android/assets.py`. The platform scripts are `windows.ps1`, `mint.py` and `apk.ps1`. Android signing material stays in the ignored local `private` folder. A new key cannot update an APK signed with a previous key.

For the iPhone helper run `node gen.cjs` in `work/iphone` with Playwright WebKit installed, then `python package.py` and `windows.ps1`. Generate the standalone project with `python project.py`. For the QR test, provide `dist/jsQR.js` from jsQR 1.4.0 as `work/iphone/qrtest.js`. The test uses temporary ports 43981 and 43982. For the portable archive, extract `outputs/Forma-source.zip` into `work`, copy the three launchers and `bridge/desktop.cjs` from `work/plus` to the same relative paths in `outputs/Forma-Home`, then run `node gym-release.mjs` in `work/plus` after the mobile export.

Signing keys, pairing data, session records, toolchains and installed dependencies are excluded from this repository.
