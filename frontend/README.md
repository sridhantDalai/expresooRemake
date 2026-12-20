# Expresso NITP

The website of Expresso, the Literary and Arts club of NIT Patna. Vite, three.js and plain JavaScript.

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # static site in dist/

- `src/content.json` holds every word, name and link from the old site. Edit text here.
- `public/img` holds the photos and artworks (`name.webp` large, `name.s.webp` small).
- `scripts/import-old-site.py <old repo>` rebuilds both from the old site.
- `src/gl` is the 3D: `home` (bead sculpture), `forms` (the twelve art forms, built in a worker), `art`, `literature`, `debate`, `events`, all drawn by `stage`.
- `src/ui/pages.js` is the club page and the side sheets. The debate motions are in `src/main.js`.
