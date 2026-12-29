# UPI Spend Analyzer

Private, offline-capable web app to analyze UPI bank statement CSVs directly in your browser. No backend, no analytics, and no data leaves your device.

**Live Demo:** https://swarangoud52-jpg.github.io/upi-spend-analyzer/

## Features

- **Upload CSV or try sample data** — Load any bank statement CSV locally, or click **Try with sample data** (`public/sample-data/sample.csv`).
- **Smart column mapping** — Auto-detects Date, Description, Debit, and Credit columns (including Indian bank variations like `Txn Date`, `Narration`, `Withdrawal Amt.`, `Deposit Amt.`) with manual dropdown overrides.
- **Indian formats supported** — Handles `DD/MM/YYYY`, `DD-MM-YY`, `YYYY-MM-DD`, and amounts like `1,23,456.78` or `₹ 1,240.00`.
- **UPI merchant extraction** — Cleans noisy bank narrations (`UPI/DR/423456.../SWIGGY/HDFC/...`) into readable merchant names.
- **Editable categories** — Automatically tags transactions into `Food`, `Travel`, `Bills`, `Shopping`, `Transfers`, or `Other` with live editable keyword rules.
- **Anomaly detection with reasons** — Flags:
  - **Recurring payments** (same merchant, similar amount ±5%, across 2+ months)
  - **Possible duplicates** (same merchant & exact amount within 1 day)
  - **Unusually large expenses** (median-based outlier detection, `>= max(3 × median, ₹2,000)`)
- **Interactive dashboard** — Summary stat cards, category donut chart, monthly spent-vs-received bar chart, top merchants bar list, and searchable/filterable transaction table.
- **Formula-safe CSV export** — Exports filtered rows as CSV while neutralizing spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
- **Dark mode & PWA** — Persistent light/dark theme toggle, installable web app manifest, and offline-capable service worker.

## Screenshots

> Add your screenshots to `docs/screenshots/` (using only made-up/sample data — never real bank statements!) and link them here:
>
> - `![Dashboard (Light mode)](docs/screenshots/dashboard-light.png)`
> - `![Dashboard (Dark mode)](docs/screenshots/dashboard-dark.png)`
> - `![Flagged Insights & Table](docs/screenshots/flags-table.png)`

## Tech Stack

- **React 19** + **TypeScript (strict)**
- **Vite 6**
- **Papa Parse** (CSV parsing)
- **Recharts** (charts)
- **Vitest** (unit tests)
- **GitHub Actions** + **GitHub Pages** (deployment)

## Folder Structure

```text
src/
  components/         # React UI components
  lib/
    parser/           # CSV parsing, column detection, date & amount normalization
    categorizer/      # UPI merchant extraction & keyword rule categorization
    detector/         # Recurring, duplicate, and large-expense detection
    analytics.ts      # Totals, category breakdown, monthly trend, top merchants
    exportCsv.ts      # RFC-4180 CSV export with formula-injection protection
    pwa.ts            # Service worker registration helper
  types/              # Shared TypeScript interfaces
tests/                # Vitest unit tests (pure logic)
public/
  icons/              # PWA icons (SVG, 192px, 512px)
  sample-data/        # Demo sample.csv (synthetic data only)
  manifest.webmanifest
  sw.js               # Offline service worker
```

## Privacy & Security

- **100% client-side:** CSV files are read via `file.text()` and processed strictly in browser memory.
- **Safe exports:** Leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters are prefixed with `'` before CSV export so Excel / Google Sheets cannot execute injected formulas.
- **Git safety:** `.gitignore` ignores `*.csv`, `*.pdf`, and `*.xls*` (except `public/sample-data/sample.csv`) so real bank statements are never accidentally committed.

## Local Development

```bash
npm install
npm run dev        # Start local dev server
npm run test:run   # Run Vitest unit tests once
npm run build      # Type-check with tsc and build dist/
npm run preview    # Preview production build (including PWA service worker)
```

## Deploying to GitHub Pages

Push to `main` and GitHub Actions (`.github/workflows/deploy.yml`) will automatically test, type-check, build with `--base=/upi-spend-analyzer/`, and deploy `./dist` to GitHub Pages.

> **One-time GitHub setting:** Open your repository → **Settings → Pages** → under **Build and deployment**, set **Source** to **GitHub Actions**.

Once deployed over HTTPS, you can install **UPI Spend Analyzer** directly on your phone or desktop from your browser menu. All PWA paths (`manifest.webmanifest`, `sw.js`, icons, and `sample.csv`) use relative paths and `import.meta.env.BASE_URL` so they resolve correctly under `/upi-spend-analyzer/`.
