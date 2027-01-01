# Philippine Water

A webpage designed to track an estimated water consumption of the entire Philippines from Luzon to Mindanao. Data for each island group is also available.

**Live page:** https://copperdust-cell.github.io/ph-water-dashboard/

Designed by Aldrich Fenix and assisted by Claude Code. This is an independent, noncommercial project. It is not a publication of PSA, PAGASA, NWRB, MWSS, the World Bank or any water utility.

## What it shows

- **Tap water now:** an estimate of what customers of the main utilities have used so far today
- **All water now** and **By year:** water taken by every user, from PSA's accounts for 2015 to 2025 and an estimate for 2026
- **A map** with five layers: dam levels, utilities, planned projects, water permits and sea life. Search for a town to see which utility supplies it.
- **Dam levels** in a tank, the Angat Dam chart, and the rain expected at each dam over the next seven days
- **More details:** who supplies the water, new projects, permits, the years in charts, and how good the 2026 estimate is

A sign near the top says how full Angat Dam is, in Filipino and English. Words with a dotted line explain themselves when tapped, and **Ask about this page** looks up answers in the page's own data. It isn't AI, and questions stay in the browser. **Share** gives a link that opens on the same island, tab, year and dam.

The header is a lagoon with a **pawikan** (sea turtle) that swims to wherever you tap. Its light follows the time in Manila, and picking an island group brings in another animal: the butanding for Luzon, the lawihan for Visayas and the dugong for Mindanao. **Life in the sea** has sourced facts about all four, and the map shows six places to meet them. The sea can be stopped with one button, and it starts still on devices set to reduce motion.

The layout is shared with its sister page, the [Philippine Grid dashboard](https://github.com/CopperDust-cell/ph-grid-dashboard).

The "now" figures are not metered. They spread a daily or yearly estimate evenly through the day.

## How the 2026 estimate works

Each national figure takes PSA's 2025 number and adds its median yearly growth since 2015. The page tests the same method on 2019 to 2025 and shows how far off it was.

Utility totals add what was billed so far in 2026 to what is usually billed in the rest of the year. The island split of all water follows an older permit table, so it is rough.

The calculations are in [`js/calc.js`](js/calc.js).

## Run it on your computer

The page loads its data files, so it needs a small web server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. There is nothing to build or install.

## Files

| Path | What it holds |
|---|---|
| `index.html`, `css/style.css` | The page and its styling |
| `js/dash.js` | Loads the data and fills in the page |
| `js/calc.js` | Every figure the page works out |
| `js/page.js` | Numbers, tables and controls |
| `js/charts.js` | The charts and the dam tank |
| `js/map.js`, `js/geo.js` | The map and its outline |
| `js/explore.js` | Search, the details card, map filters and the section bar |
| `js/wall.js` | Headline figures, the tabbed panel and the short notes |
| `js/friendly.js` | The plain answer, word explanations, help and larger text |
| `js/kultura.js` | The greeting and the Filipino answer |
| `js/hayop.js` | The sea animals, drawn in code, and how they swim |
| `js/dagat.js` | The lagoon, the sea life section, the dam banner's water and the sea floor |
| `js/rain.js` | The rain forecast |
| `js/chat.js` | "Ask about this page" |
| `scripts/build_latest.py` | Checks new figures and writes `data/latest.json` |
| `data/latest.json` | Dam levels and other figures that change often |
| `data/*.json` | Everything else |

## Update the figures

Edit `data/latest.json`. For a new dam level, change that dam's entry in `dams_new`. For Angat, also add a line to `angat_daily` so the chart keeps its history:

```json
{"id": "2026-12-31", "date": "2026-12-31", "level_m": 214.13, "source": "PAGASA", "url": "https://pagasa.dost.gov.ph/flood"}
```

Then set `checked_at` in `lastcheck` to the time you checked.

## License

The code is under the [MIT license](LICENSE), © 2026 Aldrich Fenix.

**The data is not covered by the MIT license.** Each source keeps its own terms, and the World Bank table allows noncommercial use only. See [DATA-SOURCES.md](DATA-SOURCES.md) before you reuse anything in `data/`.
