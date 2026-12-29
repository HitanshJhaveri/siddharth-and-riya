# Siddharth & Riya — Taj Lake Palace, Udaipur (Digital Wedding Invitation)

Mobile-first (`9:16`) interactive digital wedding invitation featuring hand-painted pastel watercolor palace doors, matte **SR** wax seal, transparent **S & R** Udaipur shikara couple logo, faceless interior event illustrations, continuous `1.5x` auto-scroll (2s start delay, 3s idle auto-resume), ambient Web Audio chimes, live countdown, interactive RSVP, `.ics` calendar export, and Google Maps link.

## Package Contents
- `index.html` — Modular production entry point (ready for GitHub Pages, Vercel, or Netlify).
- `src/style.css` — All typography, slide spacing, gate animation, and responsive layout styles.
- `src/script.js` — Opening gate sequence, `1.5x` continuous auto-scroll (`75 px/sec`), Web Audio soundscape, countdown, RSVP (`localStorage`), and `.ics` calendar download.
- `assets/` — Full-chroma 4:4:4 graded `.jpg` slide backgrounds, transparent `.png` wax seal & couple logo, `favicon.png`, and `og-preview.jpg` (1200×630 WhatsApp/OpenGraph share card).
- `standalone-offline-preview.html` — Self-contained single-file version with all artwork embedded inline (double-click to open locally without a server).

## Quick Edits
- **Names, Dates, Timings & Venues:** Edit the text directly inside `index.html`, and update `weddingStartISO` and `.ics` details in `src/script.js`.
- **Auto-Scroll Speed:** Adjust `autoScrollPxPerSec` (`75` = 1.5×), `initialStartDelayMs` (`2000`), or `idleResumeDelayMs` (`3000`) at the top of `src/script.js`.

## Deploy (Vercel / Netlify / GitHub Pages)
Push the contents of this folder to a GitHub repository and connect it to Vercel, Netlify, or GitHub Pages (root directory, no build step required).
