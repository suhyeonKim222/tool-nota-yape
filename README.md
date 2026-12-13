# Nota de Venta and Quote with Yape / Plin QR

Create a clear Spanish sales note (`Nota de Venta`) or quote (`Cotización`) with your payment QR, then share it as a crisp PNG or print/save it as a PDF. This free, static tool is designed for Peruvian and LATAM micro-sellers who sell through WhatsApp, Instagram, TikTok, delivery, or a neighborhood shop.

> **Document status:** This is an internal, non-fiscal sales document. It is not a SUNAT receipt or invoice. The app displays the applicable disclaimer on screen and on exported receipts.

## Features

- Build sales notes and quotes with customer, business, items, quantity, price, discount, delivery, and optional IGV details.
- Use PEN, USD, COP, or MXN, with consistent minor-unit calculations and document numbering.
- Add a business logo and Yape or Plin QR image, and choose between two free receipt templates.
- Download a high-resolution PNG, share using the device's share sheet when supported, or print/save as PDF.
- Save a local product catalog and recent document history; filter history by month and export sales to CSV.
- Try the one-click example, which uses synthetic sample data and a decorative, non-payment QR fixture.
- Install the app as a PWA and use its cached assets offline after the app has loaded once.

## Zero-cost, local-first design

The app is plain HTML, CSS, and JavaScript modules served directly from `docs/`. It has no build step, runtime packages, paid APIs, account, or backend. All app resources are local; the app does not transmit seller details, sales, logos, or QR images. Business settings, catalog entries, counters, and recent documents are kept in the browser's local storage (with an in-memory fallback if browser storage is unavailable). Clearing browser data removes saved records.

The `docs/` directory is both the source of truth and the deployable site root. Relative asset paths allow the same bundle to work from a domain root or a repository subpath. The service worker caches the app bundle for offline use. Core calculation and receipt logic under `docs/js/core/` is pure JavaScript and can be tested with Node.

## Run locally

Requirements: Python 3 for the static server and Node.js 20 or newer for automated tests. No `npm install` is needed.

From the repository root, start the site:

```bash
python3 -m http.server 8080 -d docs
```

Open <http://localhost:8080> in a browser. Serve over HTTP rather than opening `index.html` directly, so module loading and service worker behavior work as expected. Stop the server with Ctrl+C.

## Deploy

Deploy the contents of `docs/` as the static site. No build command or dependency installation is required.

### GitHub Pages

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the desired branch and the `/docs` folder, then save.
5. Open the Pages URL shown in the settings. The relative paths support both project and user/organization sites; `docs/.nojekyll` disables Jekyll processing.

### Cloudflare Pages

1. Create a Pages project and connect the Git repository, or upload a direct-upload bundle.
2. For a Git-connected project, set the framework preset to **None**, the build command to empty, and the build output directory to `docs`.
3. For direct upload, upload the contents of `docs/` as the site root.
4. Deploy and open the provided Pages URL.

## Automated verification

Run from the repository root. These commands require no third-party packages:

```bash
node --test tests/*.test.mjs
python3 scripts/verify_static.py
```

The Node suite covers core calculations, storage, rendering helpers, and static integrity cases. The Python verifier checks the deployable bundle for external network URLs, broken relative asset and module links, Service Worker pre-cache coverage, required privacy and disclaimer copy, JavaScript syntax, and secret hygiene.

## Two-minute human smoke test

1. Start the local server with `python3 -m http.server 8080 -d docs` and open <http://localhost:8080>.
2. Select **Probar con un ejemplo**. Confirm that a receipt preview and total appear, and that the privacy notice and non-fiscal disclaimer are visible.
3. Switch between **Clásico Bodega** and **Moderno WhatsApp**. Download a PNG and confirm it includes the example items and disclaimer.
4. Save the document, confirm it appears in **Historial**, then reload the page and confirm it remains there in the same browser profile.
5. Choose **Imprimir o guardar PDF** and confirm the print dialog shows the receipt rather than the editor controls; cancel after checking.

For an offline check, after the first successful load, disconnect the browser from the network and reload the page. Service worker installation and offline caching require a secure context; localhost qualifies.
