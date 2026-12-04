# Lionel.com — Portfolio Tracker

A personal savings and investment tracker, shaped like a monthly spreadsheet:
groups (emergency fund, investment, EPF…) → one row per platform and fund →
one column per update date.

## Features

- **Monthly updates**: "New update" copies the last figures, so you only type what moved. Changed cells are highlighted.
- **Headline figures**: net worth, change since last update, accessible money (excluding locked groups such as EPF), unrealised profit/loss, USD exposure, annualised growth.
- **Charts**: net worth trend with a per-group breakdown on hover; allocation donut by group or by platform.
- **Goals**: a target per group (e.g. emergency fund RM 30,000) with a progress bar.
- **Insights**: biggest gain and drop, concentration in one holding, emergency-fund months, unchanged and zero holdings.
- **Holdings table** grouped by group or by device (Phone / iPad / Web) as an update checklist; a history table with one column per update.
- **USD holdings** entered in US$ with an exchange rate per update.
- Hide-amounts toggle, English / 中文, light / dark.

## Privacy

Everything is stored in the browser (localStorage) on the device you use. Nothing is sent to a server.
Use **Export → Backup file (JSON)** to back up or move to another device, and **Import backup** to load it.
**Export → Spreadsheet (CSV)** opens in Excel.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run lint
npm run typecheck
```

## Deploy

A plain Next.js app with no environment variables or database: import the repository into
[Vercel](https://vercel.com/new) and deploy with the defaults, then add your domain in the
project's Domains settings.
