# Heroes Sales Overview

Dibuat oleh [Lalu Arif Trasna Ashari](https://github.com/LALUARIFTA) · [Portofolio](https://porto.laluarif.site/)

A responsive storefront dashboard template built with JavaScript, Tailwind CSS, and Chart.js. Explore sales KPIs, orders, campaigns, customers, and inventory without an account or backend.

[Open the live demo](https://laluarifta.github.io/heroes-sales-overview/) · [Use this template](https://github.com/LALUARIFTA/heroes-sales-overview/generate)

## Preview

![Heroes Sales Overview dashboard with storefront KPIs, a weekly revenue chart, and inventory alerts.](docs/images/dashboard-preview.png)

The dashboard uses sample data. Edits and notification states stay in your browser; they are not shared with other visitors. Use **Reset demo data** in the profile menu to restore the sample records. Reports can be downloaded as CSV or JSON.

## Run locally

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

For a production preview:

```sh
npm run build
npm run preview
```

## Project structure

```text
.github/workflows/   GitHub Pages deployment
docs/images/         README preview
public/              Static site assets
src/
  dashboard/         Page views, charts, metrics, and tables
  data/              Sample records and browser storage
  lib/               Formatting and shared UI helpers
  styles/            Dashboard styles and Tailwind entry
  main.js            Navigation, interactions, and forms
index.html           Dashboard shell
```

Edit `src/data/demo.js` to replace the sample records, or `tailwind.config.js` and `src/styles/dashboard.css` to change the look. Sample photos use Unsplash and the typefaces are loaded from Google Fonts; the dashboard itself does not depend on either service to run.

## Publish your copy

Create a repository with **Use this template**. In your repository, open **Settings → Pages** and choose **GitHub Actions** as the source. Push to `main` or run **Deploy to GitHub Pages** from the **Actions** tab. The deployment job shows your site's URL. You can also upload the contents of `dist/` to another static host.
