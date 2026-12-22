# Forma Home

**A local-first planner for workouts, daily tasks, study, work and health.**

Build a workout split from 176 illustrated exercises, search by Arabic or English name and track sets alongside the rest of your day. Use the planner on one computer or pair a phone and tablet over a trusted home network.

[Downloads](https://github.com/0xDraculus/Forma/releases/tag/forma-home-176) · [Pairing guide](work/plus/README.md) · [Phone preview](work/plus/tests/results/phone.png) · [What was tested](work/plus/tests/RESULTS.md)

![Forma Home desktop showing a push-day workout and the exercise library filtered by cable equipment](work/plus/tests/results/desktop.png)

## Try the desktop planner

With Node.js 24 or later installed, run these commands from the repository root. The desktop launcher already includes its dependencies.

```sh
cd work/plus
node bridge/desktop.cjs
```

Open [the local workspace](http://127.0.0.1:43821/), choose **Sports → Exercise library** and add an exercise to a training day. To stop desktop mode, run `node bridge/desktop.cjs --stop` from the same folder.

For a single-file version of the original planner, download [Forma.html](outputs/Forma.html) and open it locally. It has its own browser storage. [Export your existing records](work/README.md#back-up-and-restore) before moving to the expanded workspace.

## Choose a download

The [release](https://github.com/0xDraculus/Forma/releases/tag/forma-home-176) includes the following packages. Compare a download with [SHA256SUMS.txt](SHA256SUMS.txt) before installing.

| Platform | Release file | How to start |
| --- | --- | --- |
| Windows x64 | `Forma-Setup-Windows-x64.exe` | Run the installer and open Forma Home |
| Linux Mint amd64 | `Forma-Setup-LinuxMint-amd64.deb` | Install the package and open it from the applications menu |
| Android phone or tablet | `Forma-Android.apk` | Install the APK on a compatible device |
| iPhone with a Windows host | `Forma-iPhone-Windows-x64.exe` | Start the helper on the PC and scan its QR code |
| iPhone with a Linux Mint host | `Forma-iPhone-LinuxMint-amd64.deb` | Start Forma for iPhone on the computer and scan the QR code |
| Native iOS project | `Forma-iPhone-Xcode.zip` | Use Xcode on a Mac with Apple signing configured |
| Portable workspace | `Forma-Home-Gym100.zip` | Extract the complete folder and follow the [portable guide](work/plus/README.md) |

The QR helper serves a page over local HTTP on port `43822`. Open it in Safari, choose **Share → Add to Home Screen** and launch the new icon before recording anything. Keep the helper running at the same address to reopen the page. Physical iPhone testing of the standalone Xcode project is still pending.

## Pair devices over home Wi-Fi

1. Export a backup. If local-only mode is running, stop it before starting the network bridge.
2. From `work/plus` run `node bridge/start.cjs`. If several adapters appear, repeat the command with your home adapter's IP address. Keep the terminal open.
3. Open **Settings & Data Vault → Home network** on the desktop. Use `127.0.0.1`, the displayed port (normally `43821`) and the pairing code. Choose **Sync now**.
4. On the companion device, use the home IP printed by the bridge and the same port and code. Sync a sample task in both directions before enabling automatic sync.

The Expo QR code opens the development app. The bridge pairing code connects its records. Restarting the bridge changes that code. Edits and deletions propagate between paired devices, and readable copies remain on each device. Keep pairing details and the bridge data folder private.

[Import older records](work/plus/README.md#2-bring-in-your-records-once) · [Check Wi-Fi sync](work/plus/README.md#5-verify-on-your-own-wi-fi) · [Recovery and troubleshooting](work/plus/README.md#everyday-use-and-recovery)

## Develop and test

| Component | Working directory | Commands |
| --- | --- | --- |
| Original web planner | [work](work/README.md) | `npm ci`, `npm test`, then `npm run dev` |
| Expo companion | [work/plus/mobile](work/plus/mobile/) | `npm ci`, `npm run typecheck`, `npm run check:core`, then `npm start` |
| Bridge and desktop extension | [work/plus/mobile](work/plus/mobile/) | `npm run build:addons` |
| Mobile bundles | [work/plus/mobile](work/plus/mobile/) | `npm run export` |

The [verification report](work/plus/tests/RESULTS.md) covers a single host with isolated clients. Use the Wi-Fi checklist to confirm behavior on separate hardware.

<details>
<summary>Packaging for Windows, Linux Mint, Android and iPhone</summary>

The build scripts use relative paths. Run them from their own directories. On Windows with Python 3, PowerShell 7, Edge and the .NET Framework compiler, prepare the mobile export first. From `work/setup`, use `python tools.py` to fetch the pinned toolchain and verify every download. If a vendor's latest archive has changed, obtain the matching version. Keep the checksum checks enabled. Then run `node assemble.cjs`, `node icon.cjs` and `python android/assets.py`. The platform scripts are `windows.ps1`, `mint.py` and `apk.ps1`. Android signing material stays in the ignored local `private` folder. Keep the original signing key for APK updates.

For the iPhone helper, run `node gen.cjs` in `work/iphone` with Playwright WebKit installed, then `python package.py` and `windows.ps1`. Generate the standalone project with `python project.py`. For the QR test, provide `dist/jsQR.js` from jsQR 1.4.0 as `work/iphone/qrtest.js`. The test uses temporary ports 43981 and 43982. For the portable archive, extract `outputs/Forma-source.zip` into `work`, copy the three launchers and `bridge/desktop.cjs` from `work/plus` to the same relative paths in `outputs/Forma-Home`, then run `node gym-release.mjs` in `work/plus` after the mobile export.

Signing keys, pairing data, session records, toolchains and installed dependencies are excluded from this repository.

</details>
