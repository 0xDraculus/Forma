# Forma Home · Desktop and mobile setup

Keep your original **Forma.html** and backup. This folder adds a companion app, an expanded exercise library and a local sync bridge. The desktop launcher loads an unchanged copy of your original page and adds the library and Home network controls while it runs.

**The launcher has separate browser storage.** Opening the original file still gives you your original planner. Follow the one-time import below if you have records there. After pairing, use the launcher for shared edits. Changes made directly in the original file stay with that file.

[Browse all 176 exercises offline](Exercises.html) · [Phone](tests/results/phone.png) · [Tablet](tests/results/tablet.png) · [Workout split](tests/results/training.png) · [Test report](tests/RESULTS.md)

## Gym 100

On Windows, double-click **Open Forma.cmd** for desktop-only use. Open **Sports → Exercise library → Gym 100**. Search the 100 additions by English or Arabic name. Try **Bulgarian split squat** to find the exercise in the library. Select the exercise, choose a training day and adjust sets, reps and rest. Tap **Gym 100** again to include your previous 76 exercises and any custom entries. [View the desktop filter](tests/results/gym.png) or [see an exercise on a phone](tests/results/gym-phone.png).

The selection draws on [StrengthLog’s workout statistics](https://www.strengthlog.com/most-popular-exercises/), [Strength Level’s exercise directory](https://strengthlevel.com/strength-standards) and [GymStreak's training data](https://www.gymstreak.com/research/how-lifters-train). The 100 additions complement the earlier library across muscle groups and equipment. Display order follows muscle group. Popularity varies by dataset.

Already using Forma Home? Reload the workspace at its usual desktop address. Your existing records stay in place and the library expands automatically. Skip the backup import if your data is already here. Reload the latest companion on all devices before syncing entries from Gym 100. If you installed another version elsewhere, keep your existing bridge data and update only the program files after stopping the bridge.

## 1. Start the home computer

1. Extract the whole **Forma-Home** folder to a writable, private location outside any cloud-synced folder. Keep it in one place. Use Node.js 24 or 26 with npm. The bridge already includes its dependencies.
2. Connect the computer, phone and iPad to the same trusted home network. Use automatic date and time on all three devices. Leave guest Wi-Fi and client isolation off for these devices.
3. For LAN pairing, first close local-only mode with **Stop Forma.cmd**. On Windows, double-click **Start Forma.cmd**. If several network interfaces are available this opens desktop-only mode and lists the IPs. Stop desktop mode and choose the home IP as described in step 4. You can also start the bridge from a terminal in **Forma-Home**.

```sh
node bridge/start.cjs
```

4. Keep the window open. It prints the desktop URL, private home IP, port and a random pairing code. If it lists several adapters and stops, choose your home Wi-Fi or Ethernet address. For example, run `node bridge/start.cjs 192.168.1.20` using your own address. If needed, add a port after the IP, as in `node bridge/start.cjs 192.168.1.20 43822`. Use the same desktop port on later launches.
5. Open [the desktop workspace](http://127.0.0.1:43821/) in your usual browser profile on that computer. If you changed the port, use the URL printed by the bridge. Keep one workspace tab open. The desktop page is available only on this computer.

If the bridge prints **Local only**, connect to an IPv4 home network and restart it. If the OS asks about network access, allow it only on your trusted private network. Avoid port forwarding.

## 2. Bring in your records once

Skip to pairing if you want an empty planner.

1. In the original **Forma.html**, open **Settings & Data Vault → Backups**. Choose **Export encrypted** with a passphrase you can recover, or **Export JSON** for a readable file. Save a copy somewhere safe.
2. In the fresh desktop workspace, open **Settings & Data Vault → Backups**. Select that file, supply its passphrase if encrypted, then choose **Review import**. Check the totals.
3. Choose **Replace local data** only in the fresh workspace, before pairing any devices. This replaces the workspace contents. Check your tasks and workout split. Your original page and its storage stay separate.

For a trial with sample content, choose **Storage → Restore examples** in an empty desktop workspace before pairing. Use one source for the first sync. Avoid importing a second copy or restoring examples on each device. Resets, replacements and deletions in a paired workspace can propagate to other devices.

## 3. Pair the desktop first

Open **Settings & Data Vault → Home network**. The original **Sync** tab still handles manual snapshot transfers. Leave that feature off for home sync.

| Field | Desktop | Phone and iPad |
| --- | --- | --- |
| Home host IP | `127.0.0.1` | Home host printed by the bridge, such as `192.168.1.20` |
| Port | `43821` by default | Same port |
| Pairing code | Eight groups shown in the bridge window | Same code, with or without hyphens |

Choose **Sync now**. Wait for **Synced at** and enable **Auto-sync**. The app contacts the configured host every five seconds while active, including after lost Wi-Fi. A change can take two cycles to appear elsewhere. Manual sync works with automatic sync off. The host address comes from your computer. No network scan or cloud account is required.

## 4. Run the phone and iPad app

The **mobile** folder contains a React Native and TypeScript project for Expo SDK 58. Use an SDK 58-compatible Expo Go on each device. The portable release includes exported Android and iOS JavaScript bundles. Installing a standalone app would require a separate native build and signing.

Open a **second** terminal in **Forma-Home**. Run these commands. Internet access is needed for the first dependency install and to obtain Expo Go. The planner syncs directly over your LAN.

```sh
cd mobile
npm ci
npm start
```

- Keep this second terminal running while using Expo Go. On later launches run only `npm start` from **mobile**. This starts the local Expo development server in offline mode. Its QR code opens the app. The bridge code pairs the data.
- Scan the QR code from Expo Go on Android or Camera on iPhone and iPad. Allow local network access when prompted. If Expo selects a virtual adapter, set `$env:REACT_NATIVE_PACKAGER_HOSTNAME='192.168.1.20'` in the second PowerShell window using your actual home IP, then restart `npm start`.
- On each device tap the gear at the top. In **Settings & Data Vault**, enter the **home IP** from the first window, bridge port and pairing code. Choose **Sync now**, confirm your desktop records appear, then enable **Auto-sync**. Use the bridge port for data, even if Expo shows a different port in its QR code.
- On phones, navigate using the floating dock. On wider tablets, the dock moves above the multi-column layout. Open **Sports** to see the split beside the library. Choose a training day, then an exercise to set sets, reps, rest, weight and effort. Both clients use the same IDs for all 176 exercises.

## 5. Verify on your own Wi-Fi

Keep all three apps visible and select the same date. Wait up to two polling cycles at each step. For manual checks, sync the device that made the edit first, then the other two.

| Action | Expected result |
| --- | --- |
| Add a phone task named **Check home sync**. | The desktop and iPad each show it once. |
| Complete that task on the desktop. | Both mobile layouts show it checked. |
| On iPad add **Pallof press** to a training day. Set 3 sets, 12 reps and 45 seconds of rest. | The same day and prescription appear on the phone and desktop. |
| Turn auto-sync off on the phone and iPad. Log water on the phone and sleep on the iPad. Sync each, then sync the phone and desktop again. | Both values survive on all devices. |
| With auto-sync off, edit the same test task on the phone. Wait a few seconds and rename it on iPad. Sync the iPad first and the phone second. | The later iPad name wins even though the phone contacted the host last. |
| Take the phone offline while the planner is open. Delete the test task on the desktop and sync. Reconnect the phone and sync it, then the iPad. | The deleted task stays deleted. Other records stay in place. |

Return to your preferred auto-sync setting. No physical phone or iPad was available for the included test run. The [test report](tests/RESULTS.md) describes exactly what ran.

## Everyday use and recovery

- **Stop or reconnect.** Disconnect clears the session code. A desktop reload or app restart also requires re-pairing. Stop the bridge with Ctrl+C. Restarting rotates the code and keeps saved records. Re-enter the new code on every device. Keep the computer awake for sync. If your home IP changes, update it on mobile.
- **Offline use.** Keep using the open planner during an outage. Sync after reconnecting. Opening the desktop page requires the local bridge. Loading the development app from scratch requires Expo. Automatic sync pauses in the background.
- **Conflicts.** The latest timestamp for an item ID wins. Equal timestamps use device IDs to break ties. Each workout day, exercise entry, dated task completion, meal, health measurement and active set check has its own key. Two edits to the same entry or the same day's water total follow the latest edit. Water totals are absolute values and do not add together. Deletion markers protect against stale copies. Independent new records have different IDs even if they have the same name.
- **Privacy.** A paired device can read and change this one shared planner. Keep the code private. Sync requests and replies use authenticated XChaCha20-Poly1305 encryption over local HTTP. The computer stores readable data in `bridge/data/home-v1.json`. Browser storage and mobile app storage also hold readable records. Use device access controls. Never distribute a folder that contains your live database.
- **Backups.** After syncing all devices, export an encrypted backup from the desktop. If copying the full bridge database, stop the server before copying its data folder. A backup imported into the original standalone file uses that file's older categories and illustrations. The expanded labels and artwork are available through Forma Home.
- **Troubleshooting.** Check host, port, private network permission and current code. Local network permissions apply to Expo Go or the native build you're using. A 422 error can mean a clock is more than five minutes ahead or data failed validation. A 413 error means the sync data exceeds the bridge's size limit of 6 MB before encryption. If storage is full, keep the client open and export or sync before clearing anything.
