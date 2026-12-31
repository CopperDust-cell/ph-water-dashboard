# Data sources and terms

The MIT license in this repository covers the code only. The files in `data/` keep the terms of their sources, listed here as they were read on 31 December 2026. Check the source before you reuse them.

## PSA water accounts

- **Files:** `psa_years.json`, `psa_sectors.json`, `value_m3.json`, `spend_sector.json`, `water_sources.json`, and the water resource totals in `refs.json`
- **Source:** Philippine Statistics Authority (PSA), [Water Accounts of the Philippines, 2016 to 2025](https://psa.gov.ph/content/countrys-water-use-efficiency-declined-php-22148-cubic-meter-2025), with the 2015 figures from the [previous edition](https://psa.gov.ph/system/files/enrad/2.%20Highlights_WFA.pdf)
- **Terms:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), under [PSA's terms of use](https://psa.gov.ph/terms-use). The two resource totals in `refs.json` come from a [PSA presentation on a UN site](https://seea.un.org/sites/seea.un.org/files/4_water_accounts_of_the_philippines_for_31st_london_group_mtg.pdf), which states no terms that were found.
- **How PSA works out the figures:** [technical notes](https://psa.gov.ph/content/technical-notes-water-accounts-philippines-flow-accounts-2016-2025)
- **Changes:** the figures were copied into JSON. The 2026 estimates, the split by island, "without hydropower" before 2023 and the percentage changes are worked out in `js/calc.js`. They are not PSA figures, and PSA does not endorse this project.

## World Bank permit table

- **File:** `permits.json`
- **Source:** World Bank Group. 2023. *Water*. Philippines CCDR Background Papers, PH-2. Washington, DC: World Bank Group. [Table A-1](https://documents1.worldbank.org/curated/en/099100523112115531/pdf/P1775860ac58a20db0a9e2055a6f6e78768.pdf). © 2023 The World Bank Group.
- **Terms:** noncommercial use with full attribution. **Do not use this file commercially** without permission from pubrights@worldbank.org.
- **Changes:** its regions were grouped into Luzon, Visayas and Mindanao, and each was given a rough map position. The World Bank Group does not endorse this project or guarantee the figures.

## PAGASA dam levels

- **Files:** `dams_base.json`, `dams_new` and `angat_daily` in `latest.json`
- **Source:** [DOST-PAGASA dam levels](https://pagasa.dost.gov.ph/flood). Lake Lanao and Pulangi come from an [Inquirer report](https://newsinfo.inquirer.net/2296995/water-levels-in-lanao-del-surs-lake-bukidnons-pulangi-dam-recede).
- **Terms:** none found on PAGASA's page. Under Section 176 of the Intellectual Property Code, Philippine government works carry no copyright, but using them for profit needs the agency's approval.

## Utilities, MWSS, projects and news reports

- **Files:** `utilities.json`, `utility_use.json`, `utility_pattern.json`, `mwss_allocation.json`, `angat_history.json`, `losses.json`, `projects.json`, the Maynilad figures in `refs.json`, and `utility_new` in `latest.json`
- **Sources:** company filings, water district reports and news stories. Most rows carry their own `source` and `url`. For the two files that don't, see [Maynilad](https://www.mayniladwater.com.ph/maynilad-reports-operating-and-financial-results-for-first-nine-months-of-2026/), [Manila Water](https://tribune.net.ph/2026/11/10/manila-water-profit-slips-5-to-p12b) and the [Inquirer on lost water](https://newsinfo.inquirer.net/2358497/half-of-water-distributed-in-ph-lost-or-unbilled-data-show).
- **Terms:** no open license found. Only figures were taken, not text or images.

## Map and guidance

- **Map outline:** [Natural Earth](https://www.naturalearthdata.com/), public domain, simplified
- **Daily water needs in `refs.json`:** [UN human rights guidance](https://sr-watersanitation.ohchr.org/en/rightstowater_5.html)
