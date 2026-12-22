# Forma Home verification

Tested on Windows with Node.js 26.15.0, Expo 58.1.3, React Native 0.88.2 and Microsoft Edge. All records were examples created for the test. The tests used temporary storage and random, short-lived pairing codes.

## Scope

The bridge listened on loopback and a private IPv4 interface of one computer. Three independent clients made actual HTTP requests with authenticated, encrypted payloads. A second test used the desktop page and two isolated Expo Web sessions sized for phone and tablet. The mobile sessions called the bridge through the private interface. Only the static preview files came from the browser test harness. The sync route used the live server. The two test browser profiles were granted local network access.

These checks exercise transport, persistence, merge semantics and the UI on one host. They do not prove connectivity between separate physical devices through a router. Native permission prompts, secure device signing, background behavior on hardware, and real-device keyboard and touch behavior remain unverified. Follow the [Wi-Fi checklist](../README.md#5-verify-on-your-own-wi-fi) on your own devices.

## Results

| Check | Result |
| --- | --- |
| TypeScript | Passed strict checking of the app, shared logic, desktop extension and bridge. |
| Expo export | Produced iOS and Android Hermes bundles and a web build with local font assets. Metro reported a file resolution fallback for a crypto dependency. All three exports succeeded. |
| Original planner | The prebuilt bridge returned the original page byte for byte. A version 1 backup imported in a clean browser profile with the same tasks, days and original 20 exercises. |
| Library | All 176 exercises validated on one training day. The 100 additions have distinct IDs, names, drawings, Arabic labels and form cues. Upgrading the previous 76 twice preserved the original items without duplication. The 100 new items synced on three split days with individual sets, reps and rest. |
| Desktop | Filtered 176 exercises down to 100, searched in Arabic for Bulgarian split squat, set 4 × 12 reps and 75 seconds of rest and verified those fields on the tablet layout. The phone layout found Rowing machine by its Arabic name. The previous Cable crossover still scheduled six sets. |
| Pairing | A wrong code was rejected. Starting a blank peer with another date preserved the host schedule. All three copies converged. |
| Concurrent edits | Verified delayed delivery of an older name, separate exercise insertions, sets and rest on different entries, a split rename, a project edit, water, sleep and a meal. The copies matched after another round. |
| Recovery | Stopped and restarted the server with the same temporary database, checked retry, retained a deletion against a stale peer and merged simultaneous check-offs on separate active sets. |
| Interface sync | Manual pairing and five-second polling transferred a phone task and water edit to the desktop, tablet reps to the desktop, and desktop task completion to the tablet. |
| Interface flows | Started and finished a session, checked a set, skipped the timer, completed study and work steps, switched to weekly priority view and reloaded the phone view with the local task intact. No uncaught page errors. |

## Reproduce

Start in the extracted **Forma-Home** folder. Install Node.js and Microsoft Edge. Use a private network adapter for the LAN check. If none is available, the tests report loopback. Stop the Expo development server first if you are rebuilding the preview.

```sh
cd mobile
npm ci
npm run typecheck
npm run check:core
npm run build:addons
npm run export
npm run check:ui
node --import tsx preview-library.ts
```

Only the add-on and bridge are built by `build:addons`. The original HTML stays untouched. Expo exports to `mobile/bundle`. Check scripts create disposable test directories in `tests` and update screenshots in `tests/results`. The installed app and live `bridge/data` folder are outside the tests.

## Implementation map

- `mobile/App.tsx`, `Plans.tsx`, `Training.tsx`, `Health.tsx` and `ui.tsx` implement the responsive companion. `state.tsx` coordinates local AsyncStorage, pairing and foreground sync.
- `mobile/shared/library.ts` combines the original movements and the previous 56 additions with the 100 bilingual records in `mobile/shared/gym.ts`. `art.ts` renders the new inline SVGs from individual pose coordinates and equipment details. The original drawings are in `original-art.json`.
- `mobile/shared/model.ts` and `seed.ts` preserve the original schema and examples. Stable exercise IDs supply the more specific equipment and muscle labels in both extended interfaces. Older standalone clients only know their original broad categories.
- `ledger.ts` assigns per-record timestamps and retains deletions. `replica.ts` reconciles pending edits with incoming changes. `wire.ts` restricts destinations to loopback or private IPv4 and encrypts requests and replies.
- `desktop/index.html` hosts the original page. The separate `addon.ts` listens for local storage changes and extends the vault and library in that view. Its DOM hooks target this specific original page.
- `bridge/server.ts` validates and merges records before atomically replacing the local file. `bridge/start.ts` selects the adapter and generates a new pairing code on launch. Its bundled output is `bridge/start.cjs`.
