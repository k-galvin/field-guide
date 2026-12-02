# Archival Field Guide — Personal City & Destination Index

A minimalist personal field guide built with an editorial aesthetic for specialty coffee & matcha, independent ceramics studios, bakeries, literature, cinema, and seaside strolls.

---

## Workflow

1. **Pre-Trip Planning (Wishlist):**
   - Curate spots across cities, counties, and regions with notes, photos, categories, and interactive map pins.
   - Use the **Export → Move to Google Maps** drawer to quickly save your city wishlist into a native Google Maps Saved List before a trip.
2. **On the Ground:**
   - Tap **view on maps ↗** on any spot card or map popup to open its live Google Maps place page for hours, reviews, and walking directions.
3. **Post-Visit Archive (Visited):**
   - Tap **mark visited** to save personal field notes and build permanent city guides you can share with friends in read-only mode.

---

## Stack

- **Map Rendering:** Leaflet.js with Carto Positron tiles.
- **Geocoding & Autocomplete:** Photon / OpenStreetMap Nominatim or direct tap-on-map coordinate dropping.
- **Navigation:** Live Google Maps Place Search URLs (`google.com/maps/search`).
- **Data Persistence:** Supabase cloud sync + local browser storage with 1-click JSON backup export.

---

## Quickstart

Run locally using Python's built-in server:

```bash
# Start local server
npm start
# or: python3 -m http.server 3000
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To run verification tests:
```bash
npm test
```
