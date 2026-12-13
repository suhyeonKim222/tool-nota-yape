# SPEC.md — Cotizador & Nota de Venta con QR (Yape / Plin)

## 1. Overview
- **Project**: `tool-nota-yape`
- **Type**: Zero-server, offline-first static web application (`tool`)
- **Target Users**: Peruvian and LATAM micro-sellers operating via WhatsApp, Instagram, TikTok, home bakeries, apparel shops, delivery sellers, and neighborhood *bodegas*.
- **Value Proposition**: Generate a clean, mobile-friendly Spanish sales receipt (`Nota de Venta`) or quote (`Cotización`) embedded with the seller's Yape/Plin payment QR code as a crisp WhatsApp-ready PNG image or printable PDF in under 10 seconds—entirely offline and at $0 cost.
- **Explicit Out of Scope (MVP)**:
  - Backend servers, databases, or user accounts/authentication.
  - Official SUNAT electronic invoicing (`Boleta/Factura Electrónica`) API integrations.
  - Real-time payment gateways or payment verification webhooks.
  - Paid APIs, analytics trackers, or external CDNs.

---

## 2. Non-Negotiable Constraints

### 2.1 Zero-Cost ($0) & Zero External Dependencies
- **Runtime**: Zero-build Vanilla HTML5, CSS3, and ES Modules JavaScript served directly from `docs/`.
- **No External Network Assets**: Zero external `<script>`, `<link>`, `@import`, font URLs (e.g., no Google Fonts), CDN libraries, or remote images inside `docs/`. All icons, sample QR graphics, and stylesheets are local files.
- **No Build Toolchain Required**: The repository may include a minimal root `package.json` (`"type": "module"`, zero `dependencies` / `devDependencies`) solely for running Node's built-in `node --test` runner. No `node_modules/` installation is required.
- **Static Hosting Ready**: All asset and Service Worker paths use relative URLs (`./...`) so the app works identically when served from a root domain, `python3 -m http.server 8080 -d docs`, Cloudflare Pages, or a GitHub Pages repository subpath (`/tool-nota-yape/`).

### 2.2 Local-First Privacy & Legal Disclaimers
- **100% Client-Side Data**: Business profiles, logos, Yape/Plin QR images, product catalogs, and receipt history are persisted exclusively in the user's browser `localStorage`. Nothing is ever transmitted over the network.
- **Visible Privacy Notice**: The UI MUST display a clear Spanish notice stating that all sales data, logos, and QR images stay strictly on the user's device.
- **Mandatory Non-Fiscal Disclaimer**: Both the web UI and every rendered receipt PNG / printed PDF MUST clearly display:
  `Documento no tributario — Nota de Venta interna (no válido como comprobante SUNAT)` (or `Cotización referencial — Documento no tributario` when in quote mode).

### 2.3 Secrets & Repository Safety
- Never commit `.env`, API keys, OAuth tokens, real seller phone numbers, or real personal Yape/Plin QR codes.
- Demo fixtures (e.g., `docs/assets/sample-qr.svg`) MUST use synthetic non-payment placeholder data (e.g., `DEMO-QR-YAPE-PLIN-NOT-REAL`).

### 2.4 Language Policy
- **Code, comments, tests, commits, and technical planning docs**: English.
- **End-user UI, receipt image labels, PDF print labels, and `SPANISH_COPY_CHECKLIST.md`**: Natural Peruvian/LATAM Spanish (`S/`, `Yape`, `Plin`, `Nota de Venta`, `Cotización`, `Delivery`, `IGV`, `Descuento`).
- **Human development status reports (when requested)**: Korean.

---

## 3. Architecture & Directory Layout

The static web bundle lives directly in `docs/` so there is a single source of truth with zero build or copy drift between source files and the GitHub Pages deployment root.

```text
tool-nota-yape/
├── BRIEF.md                      # Original product brief
├── SPEC.md                       # Architecture & phase specification (this file)
├── TASKS.md                      # Atomic, phase-ordered task backlog
├── AGENTS.md                     # Autonomous worker operating rules
├── STATE.md                      # Relay-hub handoff state
├── REVIEW.md                     # Verification & phase review log
├── README.md                     # User & deployment documentation (Phase 3)
├── SPANISH_COPY_CHECKLIST.md     # Native LATAM Spanish review sheet (Phase 3)
├── package.json                  # Minimal ESM config ("type": "module", 0 deps)
├── docs/                         # Deployable static bundle (GitHub/Cloudflare Pages)
│   ├── .nojekyll                 # Disable Jekyll processing on GitHub Pages
│   ├── index.html                # Mobile-first single-page Spanish UI
│   ├── manifest.webmanifest      # Offline PWA manifest (relative paths)
│   ├── sw.js                     # Versioned cache-first Service Worker
│   ├── css/
│   │   ├── styles.css            # Mobile-first responsive UI styling
│   │   └── print.css             # Dedicated @media print layout for PDF export
│   ├── assets/
│   │   ├── sample-qr.svg         # Synthetic demo QR for 1-tap tryout & smoke test
│   │   ├── icon-192.png          # Local PWA icon (192x192)
│   │   └── icon-512.png          # Local PWA icon (512x512)
│   └── js/
│       ├── app.js                # App bootstrap, state orchestration, SW registration
│       ├── core/                 # 100% pure, DOM-free business logic (unit-tested in Node)
│       │   ├── currencies.js     # Currency registry (PEN default, USD, COP, MXN) & formatting
│       │   ├── calculator.js     # Integer-centavos math, discounts, delivery, IGV/tax
│       │   ├── receipt.js        # Document schema, auto-numbering, dates, disclaimers
│       │   ├── templates.js      # 2 free templates + extensible premium skin & unlock hook
│       │   └── csv.js            # RFC 4180 CSV export + formula-injection neutralization
│       ├── storage/              # Browser persistence & local media compression
│       │   ├── store.js          # Versioned localStorage wrapper + in-memory fallback
│       │   └── image-compress.js # Offscreen canvas compression for logo & crisp QR storage
│       ├── render/               # Receipt visual generation & sharing/export
│       │   ├── canvas-renderer.js# Pure layout metrics + HTML5 Canvas 2D PNG renderer
│       │   └── exporter.js       # PNG download, Web Share API, WhatsApp text fallback, Print
│       └── ui/                   # Focused DOM controllers
│           ├── form-view.js      # Seller profile, customer, items, totals, QR/logo inputs
│           ├── catalog-view.js   # Quick-add saved products CRUD
│           └── history-view.js   # Recent receipts list, filter by month, reload, CSV export
├── tests/                        # Automated Node test suites (node --test)
│   ├── core.test.mjs             # Tests for docs/js/core/*
│   ├── storage.test.mjs          # Tests for docs/js/storage/store.js (mocked Storage)
│   ├── render.test.mjs           # Tests for layout math, wrapping, filenames, WA text
│   └── static.test.mjs           # Node wrapper invoking/verifying static integrity rules
└── scripts/
    └── verify_static.py          # Python static analyzer (no CDNs, links, SW cache, secrets)
```

---

## 4. Data Flow & Module Contracts

```text
[User Input / Saved Profile / Quick Catalog]
                    │
                    ▼
        [docs/js/ui/* Controllers]
                    │
        ┌───────────┴───────────┐
        ▼                       ▼
[docs/js/storage/store.js]  [docs/js/core/* Pure Engine]
  - Profile + compressed      - currencies.js (centavos)
    logo/QR data URLs         - calculator.js (totals/IGV)
  - Product catalog           - receipt.js (ID & model)
  - Sequence counters         - templates.js (theme tokens)
  - Receipt history (<=200)             │
        │                               ▼
        │                   [docs/js/render/canvas-renderer.js]
        │                     - Computes dynamic layout height
        │                     - Renders 2x crisp PNG receipt
        │                               │
        ▼                               ▼
[docs/js/core/csv.js]       [docs/js/render/exporter.js]
  - Monthly sales CSV         - Download PNG
  - Formula-safe cells        - Web Share API (WhatsApp image)
                              - WhatsApp text fallback
                              - window.print() -> PDF
```

### 4.1 Core Calculation Engine (`docs/js/core/`)
- **Exact Money Arithmetic**: Convert user-entered decimal amounts to integer minor units (`centavos`, 100 per unit for PEN/USD/MXN; 0 or 2 decimals configurable per currency, defaulting to 2 decimals for PEN/USD/MXN and 0 decimals for COP) before summing, multiplying, applying discounts, or computing tax, then convert back for display.
- **Discounts**: Support `none`, `fixed` (currency amount), and `percent` (`0..100`). Clamp discount so `discountedSubtotal >= 0`.
- **Tax / IGV Modes**:
  - `none`: No tax line displayed (`taxAmount = 0`).
  - `excluded` (*Más IGV*): Tax is computed on `discountedSubtotal` (`tax = round(base * rate)`), added to total alongside `delivery`.
  - `included` (*IGV incluido*): Prices already include tax (`base = round(gross / (1 + rate))`, `tax = gross - base`), displayed transparently as an informative breakdown without increasing the customer total.
  - Default rate: `18%` (Peruvian IGV), editable (`0–30%`).
- **Delivery**: Added as a separate non-discounted line item (`Delivery`) to the grand total.
- **Document Numbering**:
  - `Nota de Venta`: `NV-<YYYY>-<0001>`
  - `Cotización`: `COT-<YYYY>-<0001>`
  - Counters increment monotonically per `(documentType, year)` on issuance/save.

### 4.2 Templates & Extensible Premium Skins (`docs/js/core/templates.js`)
- **Free Built-in Templates (Unlocked by Default)**:
  1. `clasico` (*Clásico Bodega*): Clean thermal-receipt aesthetic with crisp borders, high legibility on small phones, and a highlighted Yape/Plin payment card.
  2. `moderno` (*Moderno WhatsApp*): Rounded card layout with accent header band, Yape purple (`#742284`) / Plin teal (`#00B8B0`) payment badges, and spacious item rows.
- **Premium Skin Architecture (Future Monetization Extension Point)**:
  - Skins are declarative theme token objects (`id`, `name`, `tier: 'free' | 'pro'`, `palette`, `headerStyle`, `badgeText`, `borderStyle`).
  - Previewable structure with a pure offline license hook (`validateLocalLicenseKey(key)`) designed for future offline Hotmart license keys (checksum/prefix-validated locally with zero network requests). MVP ships with 2 fully functional free templates plus 2 clearly labeled preview/extensible pro skin definitions (`boutique-rosa`, `gourmet-oscuro`) that demonstrate the clean separation without blocking core MVP usage.

### 4.3 Storage & Client-Side Media Compression (`docs/js/storage/`)
- **Storage Namespace**: `nota_yape_v1` JSON envelope (or per-domain keys `nota_yape_v1:profile`, `nota_yape_v1:catalog`, `nota_yape_v1:history`, `nota_yape_v1:counters`, `nota_yape_v1:prefs`).
- **Resilience**: Wrap every `localStorage` read/write in `try/catch`; if storage is blocked or full (`QuotaExceededError`), transparently fall back to an in-memory store and surface a non-blocking Spanish notice to the user.
- **Image Compression**:
  - Business logo: resize proportionally to max `240x240` px, output PNG/WebP data URL (`<= 80 KB` target).
  - Payment QR (Yape/Plin): resize proportionally to max `480x480` px using crisp scaling (`imageSmoothingEnabled = false` when appropriate or high-quality PNG) so QR finder patterns remain reliably scannable by banking apps (`<= 180 KB` target).
  - Accept only `image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`.

### 4.4 High-Resolution Canvas Renderer & Export (`docs/js/render/`)
- **Canvas Dimensions**: Logical width `540px`, rendered at `2x` scale (`1080px` physical width) for razor-sharp WhatsApp image compression survival. Height is computed dynamically by a pure `computeReceiptLayout(receipt, template)` function so layout math is unit-testable in Node without DOM.
- **Export Channels**:
  1. **Download PNG**: `canvas.toBlob(..., 'image/png')` -> `<a download="NV-2026-0001.png">`.
  2. **Share via WhatsApp / Web Share API**: Uses `navigator.share({ files: [pngFile], title, text })` when `navigator.canShare({ files })` returns `true`; otherwise downloads the PNG and offers one-click copy of a clean Spanish WhatsApp message summary.
  3. **Print / Save as PDF**: Renders a dedicated print view container synced with the active receipt and calls `window.print()`, styled via `docs/css/print.css` (`@media print` hides all editor controls and renders only the crisp receipt + QR + disclaimer).

### 4.5 CSV Export Security (`docs/js/core/csv.js`)
- Prepend UTF-8 BOM (`\uFEFF`) so Spanish accents (`Cotización`, `S/`, `N°`) open cleanly in Microsoft Excel on Windows/Mac.
- Neutralize spreadsheet formula injection: any string cell whose trimmed or raw start is `=`, `+`, `-`, `@`, `\t`, or `\r` is prefixed with a single quote (`'`).
- Columns: `Numero,Tipo,Fecha,Cliente,Moneda,Subtotal,Descuento,IGV,Delivery,Total,MetodoPago,Estado`.

### 4.6 Offline PWA (`docs/manifest.webmanifest`, `docs/sw.js`)
- `manifest.webmanifest` uses `start_url: "./"`, `scope: "./"`, `display: "standalone"`, Spanish `name`/`short_name`, and local icons `./assets/icon-192.png` and `./assets/icon-512.png`.
- `sw.js` pre-caches every static app asset listed in an explicit `PRECACHE_ASSETS` array using relative URLs (`./`, `./index.html`, CSS, JS modules, icons, `sample-qr.svg`), cleans up old cache versions on `activate`, and serves cache-first with network fallback for same-origin requests.

---

## 5. Development Phases & Verification Criteria

### Phase 1: Core Calculation & Receipt Model + Unit Tests
- **Scope**:
  - Minimal zero-dependency `package.json` (`"type": "module"`) and directory scaffold.
  - Pure DOM-free modules in `docs/js/core/`: `currencies.js`, `calculator.js`, `receipt.js`, `templates.js`, `csv.js`.
  - Automated unit test suite in `tests/core.test.mjs`.
- **Verification Criteria**:
  - `node --test tests/core.test.mjs` exits with code `0` and 0 failures.
  - Floating-point precision edge cases (e.g., `0.1 + 0.2`, `19.99 * 3`, IGV included/excluded rounding, discount > subtotal clamping, negative inputs, COP 0-decimal formatting) are explicitly tested and passing.
  - CSV export tests verify RFC 4180 quoting, UTF-8 BOM, and formula-injection neutralization.
  - All modules under `docs/js/core/` have zero DOM (`window`, `document`, `localStorage`) references.

### Phase 2: Mobile-First Spanish UI, Canvas PNG Renderer & LocalStorage
- **Scope**:
  - `docs/js/storage/store.js` and `docs/js/storage/image-compress.js` + `tests/storage.test.mjs`.
  - `docs/js/render/canvas-renderer.js` and `docs/js/render/exporter.js` + `tests/render.test.mjs`.
  - Local assets (`docs/assets/sample-qr.svg`, `docs/assets/icon-192.png`, `docs/assets/icon-512.png`).
  - Mobile-first Spanish UI (`docs/index.html`, `docs/css/styles.css`, `docs/css/print.css`) and interactive wiring (`docs/js/app.js`, `docs/js/ui/*`).
- **Verification Criteria**:
  - `node --test tests/*.test.mjs` passes all `core`, `storage`, and `render` unit tests with exit code `0`.
  - Every JS file in `docs/js/` passes Node syntax check (`node --check`).
  - `docs/index.html` contains zero external `http://`/`https://` resource loads, includes explicit Spanish privacy notice and non-fiscal disclaimer, and supports 1-click sample demo loading (`sample-qr.svg` + sample items).
  - Print stylesheet (`docs/css/print.css`) isolates receipt output cleanly for PDF export.

### Phase 3: Offline PWA, Native-Review Copy Sheet & GitHub Pages Packaging
- **Scope**:
  - `docs/manifest.webmanifest`, `docs/sw.js`, and `docs/.nojekyll`.
  - Automated static integrity & security verification (`scripts/verify_static.py` and `tests/static.test.mjs`).
  - Native LATAM Spanish review sheet (`SPANISH_COPY_CHECKLIST.md`).
  - Deployment & usage documentation (`README.md`).
- **Verification Criteria**:
  - `node --test tests/*.test.mjs` exits `0`.
  - `python3 scripts/verify_static.py` exits `0`, confirming:
    - Zero external CDN/network URLs in `docs/`.
    - All local `href`/`src`/module import paths resolve cleanly.
    - All static files in `docs/` are covered by `docs/sw.js` `PRECACHE_ASSETS`.
    - Mandatory Spanish privacy and non-fiscal disclaimer text are present.
    - No secrets or unmasked personal credentials exist in the repository.
  - `SPANISH_COPY_CHECKLIST.md` and `README.md` are complete and include the 2-minute human smoke test (`python3 -m http.server 8080 -d docs`).
