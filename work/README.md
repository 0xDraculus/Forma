# Forma · Offline web planner

Download [Forma.html](../outputs/Forma.html) and open the file in a modern browser. The page includes the app, font, icons and exercise illustrations. You can use all five planners without a network connection.

## Keep your records

The first launch creates example records based on your local date. Choose **Settings & Data Vault → Storage → Start fresh** before entering personal records if you want an empty planner. The exercise library stays available. Resetting the planner replaces all records.

For the expanded exercise library and optional device pairing, see the [Forma Home guide](plus/README.md).

Use the same browser profile and file location each time. Browser storage belongs to that location and profile. Browsers can handle local file storage differently. Moving the file, switching profiles, using private browsing or clearing site data can make your records unavailable. Export a backup before making changes. A temporary session discards records when the page reloads or closes.

Local storage uses readable JSON. Anyone with access to the browser profile could read it. The encryption option applies to exported backups and manual transfers.

## Plan a day

- Select the date or use the arrows beside it. Deadlines use the displayed date as their reference.
- Select **Quick add** to create a task, project, workout day or meal.
- In **Daily**, choose **This week** to see seven days starting on the selected date. Drag a task to a date, or open its name and edit its date. For repeating tasks, choose one occurrence or the series.
- In **Sports**, the split repeats from the first launch date. Select a day to edit it. Use **Plan for** to override one calendar date. Reordering the split changes the rotation. Arrow buttons also move days and exercises.
- Select an exercise to choose a day and adjust sets, reps, weight, effort and rest. The time estimate uses 55 seconds per set plus rest.
- Starting a session copies the routine. Closing the dialog keeps your session. **Finish workout** records the checked sets and elapsed time in history.
- In **Study** and **Work**, open a task to see its steps. **Due soon** includes overdue items and the next three days.
- In **Health**, edit the water amount or goal, enter meals and update daily recovery. Select an energy or readiness value again to clear it.

## Back up and restore

Choose **Settings & Data Vault → Backups**. Select **Export JSON** for a readable file. To protect the file, enter a passphrase of at least 10 characters and select **Export encrypted**. Keep your passphrase separately. Forma has no recovery service.

To restore, select a backup file. Enter its passphrase if encrypted. **Review import** validates the records and shows the totals. **Replace local data** replaces everything in the planner. The app accepts files up to 16 MB. Your browser may enforce a smaller local storage quota.

## Connect your own snapshot server

Sync is off by default. In **Settings & Data Vault → Sync**, enable transfers and enter your own endpoint and backup passphrase. Closing the panel clears those fields. Only an explicit push or pull starts a request.

The server must accept an encrypted JSON document at one URL. A PUT replaces that document. A GET returns it. Use HTTPS, or HTTP on localhost. The endpoint must accept your browser origin and any required cross-origin preflight. Local files may use an opaque origin. A trusted local web server gives the app a stable origin.

Forma omits browser credentials and refuses redirects, embedded credentials, URL queries and fragments. The server receives encrypted contents and ordinary request metadata. Provide your own access controls. A push overwrites the remote copy. A pull requires confirmation before it overwrites the local copy. No background sync or merge runs.

## Run the source

Use Node.js 22.13 or newer and npm. The first install needs access to the public npm registry. The built app works offline.

```sh
npm ci
npm run dev
```

To test and produce a single portable page, run the following commands.

```sh
npm test
npm run build
```

Open `dist/index.html` or rename a copy to `Forma.html`. The development server and the file use separate browser storage. Transfer records through a backup.

The browser checks require Microsoft Edge. Run them after building. Both scripts create isolated offline profiles and use synthetic records. Screenshots go to `test-results`.

```sh
node flows.mjs
node verify.mjs
```

## Find the implementation

- `src/model.ts` defines the versioned schema, calendar and list operations.
- `src/repository.ts` handles local persistence, validation, encryption and explicit transfers.
- `src/store.tsx` coordinates the selected day, navigation, dialogs and records.
- `src/seed.ts` creates fictional records and the exercise catalog.
- `src/Artwork.tsx` contains the custom inline illustrations.
- `src/main.tsx` composes the overview, navigation and section views.
- `src/styles.css`, `overview.css` and `planners.css` define the visual system.
- [Product notes](PRODUCT.md) and [design notes](DESIGN.md) describe the planner and its interface.

The sample plans demonstrate the interface. Set exercise targets and health goals to your own preferences.
