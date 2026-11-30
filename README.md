# seo-audit

Paste a site URL and get a scored audit: 14 modules, each graded 0-100, with issues grouped by severity and a copy-paste fix for every finding. The interface is Arabic RTL.

## What it does

- Crawls the home page plus up to 7 internal pages.
- Scores 14 modules: site health, crawlability, meta tags, headings, content, images, links, performance, security, accessibility, structured data, social, AI visibility, local SEO.
- Groups the same issue across pages ("affects N pages") and puts the top issues first.
- Every issue carries a fix and where it goes (head, root file, template, any stack).
- Shows a WordPress shortcut section only when WordPress is detected, labelled optional.
- Checks title, meta description, H1, canonical, viewport, lang, noindex, Open Graph, JSON-LD validity, alt text, thin content, link text, mixed content, render-blocking scripts, lazy loading, form labels, landmarks, robots.txt (including AI bot rules), sitemap.xml, llms.txt, https, and duplicate titles across pages.
- "Copy full report" produces a Markdown report with an executive summary, module table, top issues, pages and findings.

## Limits

- Pages are fetched server-side; sites that block automated requests will fail with a clear error.
- The report is text and Markdown. PDF export is not part of this build.
- The paid tier gate is a flag (`PAID_GATE`, `PAID_CODES`), not a payment integration.

## Run

```bash
npm install
npm start
```

Environment:

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port (default 3000) |
| `PAID_GATE` | `on` to require a paid access code for the connected-site tier |
| `PAID_CODES` | Comma-separated access codes |
| `PSI_KEY` | Optional PageSpeed Insights key |

Health check: `GET /healthz` returns `{ "ok": true }`.

## Tests

```bash
npm test
```
