# KAGE // AUTO — Global Car Encyclopedia

An interactive, smooth-animated **3D WebGL global car encyclopedia** built directly around the typography, `#e0231c` crimson palette, and atmospheric Japanese minimalist aesthetic of `@designcodeio/threeui`'s `KageLandingPage`.

## What's Inside
- **Scroll-Driven 3D WebGL Sanctuary (`scene.js`)** — Torii wind-tunnel arches, glowing crimson sun halo, perspective horizon grid, rising embers, and a sculptural aerodynamic GT speedform (plus graceful 2D Canvas fallback).
- **Curated Global Car Encyclopedia (`data/cars.js`)** — Comprehensive technical specifications (engine, horsepower, torque, 0–100 km/h, top speed, drivetrain, transmission, curb weight, power-to-weight ratio, dimensions, USD & approx INR pricing, engineering highlights) across Hypercars, Supercars, JDM Legends, Electric, Sedans, Muscle, SUVs, Luxury, Hot Hatches, Pickups, Indian-Market Favorites, and Timeless Classics.
- **Real Photo Auto-Enrichment + Blueprint Silhouettes** — Lazy-loads high-res photos via Wikipedia's public REST API over bespoke offline-safe SVG silhouettes.
- **Side-by-Side Performance Comparator** — Compare up to 4 cars simultaneously with animated horizontal bar gauges.
- **Live Global Vehicle Registry (NHTSA vPIC API)** — Query officially registered makes & models (1981–2026) worldwide and decode real 17-digit VINs.
- **LinkedIn Ready** — Includes `assets/og-preview.png` (1200×630 social preview card), Open Graph meta tags, and a one-click LinkedIn post caption generator.
- **Optional React Wrapper (`react/Scene.tsx`)** — Preserves the exact `@designcodeio/threeui` `KageLandingPage` component snippet.

## Run Locally
No build step or Node.js required:
```bash
python3 -m http.server 8080
```
Open `http://localhost:8080` in your browser.

## Deploy Publicly for LinkedIn (Free)
- **Netlify Drop (10 seconds):** Go to https://app.netlify.com/drop and drag the `kage-auto-codex` folder onto the page to get a live HTTPS link immediately.
- **Vercel / Cloudflare Pages / GitHub Pages:** Upload this folder to a GitHub repo and connect it (output directory is `.`, zero build command).
