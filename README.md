# LWP Christmas Auction

Open [the auction](https://madhu-u.github.io/LWP-auction/) in Chrome or Edge. The app ships with no players. Visitors start in **Practice** and their edits stay in that browser.

## Running the event

- Select **Host sign in** and enter the private host code on the event laptop. Wait for **Host · Synced**. Only the signed-in host can save or retrieve the live session. Practice edits are separate.
- Use one host tab. Refreshing the tab keeps the session. A new tab or laptop requires signing in again. The same code loads the latest synced auction.
- Each change saves on the host device and queues a snapshot for Supabase. If Wi-Fi drops, continue in the same tab. Keep it open until **Synced** appears. Offline changes stay on that device until sent. The hosted app caches its interface after an online visit in browsers with service workers enabled.
- For a full recovery file, pause and use **Host controls → Download backup**. Keep this JSON private. To recover from a file, sign in and choose **Restore backup**. This replaces the current game after confirmation. Backups include department names. Files saved before departments became editable cannot be restored. CSV exports are for reporting.
- If two devices submit competing changes, the second sees **Conflict**. Stop using the other device, download a backup of the local copy, then choose **Load cloud version** to continue from the database.
- To switch devices or finish, pause if needed, wait for **Synced**, and sign out in **Host controls**. Use a trusted browser profile. Pending snapshots are stored locally, and signing out removes the current device’s host save.
- For an offline practice session, open `dist/index.html` after building. The file and the website have separate local storage.

## Host guide

1. The auction starts with six teams and eight empty departments: Production, Decor, Design, Accounts & Admin, Client Servicing & Social Media, and Others 1–3. Open **Setup** and paste each department's players, one name per line. Leave out captains who are not playing. Departments are auctioned from top to bottom. You can rename them at any time, add more at the end with **Add department**, and remove one that has no players or results. Names must be different. In **Setup**, select **Add team**, enter the team and captain names and choose **Save setup**. Each added team gets 1,000 points and joins the current department without changing existing results. You can remove the last extra team if it has no wins or current bids. Once play begins, Setup edits remaining players. **Clear player list** empties every department. Saving it after bidding starts requires confirmation and resets results.
2. To choose who goes next, tap **Player X of Y** before bidding starts and choose **Bring up** beside anyone left in the current department. The player who was on the block moves to second place. Press **Start bidding**. During the first 10 seconds, select the highest written amount and click its team. You can also press 1–9 for the first nine teams or 0 for team ten. The host resolves opening ties. The 15-second live clock follows automatically. Each team click raises by 10 after the first bid. A 150-point bid ends the sale immediately.
3. Pause or open a different view to stop the clock. Returning to the auction requires **Resume**. Reloading while running keeps the original deadline. **Undo bid** removes a mistaken bid. **Undo** after a sale refunds it and returns that player for a fresh auction.
4. The main bidding screen shows the round number and player name. Department names remain available in the queue, team rosters, history and CSV export. Teams sit out when ahead within a department. Teams below 20 points cannot bid or hold up others. If the previous department had fewer players than teams, teams that missed out have first pick until each has won once or cannot afford to bid.
5. Skips and rounds with no bids are unsold. **History** lets you retry unsold players at the front of their departments and export results as CSV. **Teams** shows the current rosters and balances. After **Finish auction**, choose **View teams → Export Excel** to download a workbook with a summary, a roster for every team, and a separate tab for any unsold players. This works offline.
6. To start over with the same players, choose **Setup → Reset auction** and confirm. This saves your setup edits, puts sold and unsold players back in the queue, clears bids and history, and restores 1,000 points per team. Download a backup first if you might want to recover the results.

## Development

Use Node.js 24 or later. Run `npm ci`, then `npm run dev`. Run `npm test` for the auction rules and `npm run build` for type checking and the single-file build. Run `npx playwright install chromium` or set `CHROME_PATH` to an installed Chrome executable, then run `npm run test:browser` for the offline browser test.

GitHub Pages serves the root of the `build/github-pages` branch. Publish `dist/index.html` and `dist/sw.js` there alongside an empty `.nojekyll` file. Changes to `main` alone do not update the live site.

The database migration under `supabase/migrations` limits snapshot access to the authenticated owner with the server-assigned `auction_host` flag in app metadata. The client uses a publishable key. Never place host codes or administrative keys in the repository. The optional integration test in `tests/cloud.mjs` takes the project secret on standard input from a secure credential provider, uses an isolated temporary Auth user, and removes that user and its test snapshots on completion.

Team artwork uses Microsoft Fluent Emoji distributed by LobeHub under the MIT license. Icons are from Lucide. Fraunces and DM Sans are distributed through Fontsource under the SIL Open Font License.
