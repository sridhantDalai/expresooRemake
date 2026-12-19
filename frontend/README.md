# Expresso NITP website

Run it: `npm install`, then `npm run dev`, and open http://localhost:5173. `npm run build` writes the deployable site to `dist/`.

- `src/content.json`: all text, team, events, FAQ and artwork credits. Edit this to update the site.
- `src/places.js`: where each section and art form sits on the page, and its colour.
- `src/world/`: the 3D sketchbook (models, paint, physics, sound). `src/ui/panels.js`: the section sheets.
- `scripts/import-old-site.py <old-repo>`: regenerates `content.json` and `public/img` from the old repository. It overwrites manual edits.
