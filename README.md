# Power Units

Offline app for tracking prepaid electricity units, usage and costs, set up for City of Tshwane prices.

- Host the files with GitHub Pages: Settings > Pages > Deploy from a branch > main / root.
- To install on Android, open the site in Chrome, then choose menu > Add to home screen.
- Readings stay on the phone, stored in the browser (IndexedDB). Export Excel or a backup from Settings.
- `seed.js` holds the history imported from Kragverbruik.xlsx. It is only used the first time the app opens.
- To change the app, edit the files and upload them again. Then change `CACHE` in `sw.js` (for example to `power-units-v2`) so phones pick up the new version.
- SheetJS (`xlsx.mini.min.js`) is licensed under Apache 2.0. See `xlsx-LICENSE.txt`.
