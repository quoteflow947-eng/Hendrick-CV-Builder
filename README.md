# Hendrick CV Builder

Free, professional, ATS-friendly CV builder. Static site — no backend.

## Run locally

    python -m http.server 8080

Then visit http://localhost:8080

## Structure

- `index.html` — landing page
- `templates.html` — gallery
- `builder.html` — editor + live preview
- `dashboard.html` — saved CVs, export/import, storage stats
- `js/` — schema, storage, editor, validation, PDF, app
- `templates/` — template renderers (each returns HTML string)
- `css/` — global, gallery, builder, CV-template-scoped, print styles

## Data

All CV data lives in `localStorage`. Nothing is transmitted. Export any CV
as JSON from the dashboard to back it up.

## PDF

PDF export uses the browser's print-to-PDF pipeline with a dedicated print
stylesheet — this produces vector (ATS-parseable) PDFs. JS libraries that
rasterize HTML to canvas are intentionally avoided.
