# LWP Christmas Auction

Open [the live auction](https://madhu-u.github.io/LWP-auction/) in Chrome or Edge on the host laptop. The host enters bids on one screen. Other devices get independent sessions. Keep the same browser profile, address and tab throughout the event. The default roster is public. The browser saves edits and auction progress locally. Export results before starting a new auction.

For offline use, run `npm run build` after installing dependencies and open `dist/index.html` before entering the roster. The offline file and the hosted site have separate saved data.

## Host guide

1. Use **Setup** to name the six teams and captains. The event starts with 97 players across 11 groups. Remove captains from the list if they are not playing. Edit department lists one name per line. Leave unused departments empty. Once play begins, Setup edits remaining players. **Restore event roster** brings back all 97 players and keeps your teams and captains. Saving a new or restored roster after bidding starts requires confirmation and resets results.
2. Press **Start bidding**. During the first 10 seconds, select the highest written amount and click its team or press its number key. The host resolves opening ties. The 30-second live clock follows automatically. Each team click raises by 10 after the first bid. A 150-point bid ends the sale immediately.
3. Pause or open a different view to stop the clock. Returning to the auction requires **Resume**. Reloading while running keeps the original deadline. **Undo bid** removes a mistaken bid. **Undo** after a sale refunds it and returns that player for a fresh auction.
4. Teams sit out when ahead within a department. Teams below 20 points cannot bid or hold up others. If fewer than six players were in the previous department, teams that missed out have first pick until each has won once or cannot afford to bid.
5. Skips and rounds with no bids are unsold. **History** lets you retry unsold players at the front of their departments and export results as CSV. **Teams** shows the current rosters and balances.

## Development

Use Node.js 24 or later. Run `npm ci`, then `npm run dev`. Run `npm test` for the auction rules and `npm run build` for type checking and the single-file build. Run `npx playwright install chromium` or set `CHROME_PATH` to an installed Chrome executable, then run `npm run test:browser` for the offline browser test.

GitHub Pages serves the root of the `build/github-pages` branch. Publish the built `dist/index.html` there as `index.html` alongside an empty `.nojekyll` file. Changes to `main` alone do not update the live site.

Team artwork uses Microsoft Fluent Emoji distributed by LobeHub under the MIT license. Icons are from Lucide. Fraunces and DM Sans are distributed through Fontsource under the SIL Open Font License.
