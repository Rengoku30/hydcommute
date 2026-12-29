# HydCommute — Hyderabad Multi-Stop Commute & Cost Comparator

**Live Site:** [https://rengoku30.github.io/hydcommute/](https://rengoku30.github.io/hydcommute/) · **Short Link:** [https://tinyurl.com/23dqdvy4](https://tinyurl.com/23dqdvy4)

A mobile-first, zero-API-key web app built exclusively for **Hyderabad, India (Phase 1)** to compare multi-stop road distances, Hyderabad traffic-adjusted travel times, and trip costs across **Hyderabad Metro (HMRL)**, **TGSRTC Buses**, **MMTS Suburban Rail**, **Personal Fuel/EV (Petrol, Diesel, CNG, Electric)**, and **Ride-Hailing (Uber, Ola, Rapido)**.

![HydCommute Screenshot](docs/screenshot.png)

## Key Features
- **Strict Queue-Order Multi-Stop Routing (`A → B → C`)**: Always follows your exact stop sequence. If a shorter permutation exists, a non-destructive banner lets you **Preview on Map** or **Switch** only if you choose to. Includes **Drag-and-Drop** reordering and a **Lock End** toggle.
- **Complete Hyderabad Transit**:
  - **HMRL Metro (57 stations across Red, Blue & Green lines)** with official slab fares (`₹10–₹60`), interchanges (`Ameerpet`, `MGBS`, `Parade Ground / JBS`), first/last-mile feeders, **10% Smart Card discount**, and `6:00 AM – 11:00 PM` operating-hours check.
  - **TGSRTC Metro Express City Bus**, **TGSRTC Pushpak AC Airport Bus** (for RGIA Shamshabad routes), and **MMTS Suburban Rail**.
- **Fuel & EV Cost Engine**: Editable Hyderabad rates for **Petrol**, **Diesel**, **CNG**, and **EV (`₹/kWh`)**, vehicle class presets, custom mileage, Hyderabad peak-hour idle fuel burn, optional parking, and Outer Ring Road (ORR) toll.
- **Uber, Ola & Rapido**: Hyderabad-calibrated fare bands with 12-hour departure presets, traffic surge bands, multi-stop cab wait fees vs. separate bike/auto leg bookings, and one-tap deep links (`Open Uber`, `Open Ola`, `Open Rapido`, `Google Maps`).
- **Commuter Extras**: **1–4 Passenger split-fare**, **Round Trip (×2)**, **22-working-day monthly savings**, saved **Home / Office** favorites, **Recent Routes**, **Light / Dark Mode**, and installable offline **PWA** support.

## Local Development (Windows)
1. Run `setup.bat` (or `npm install`) to install dependencies.
2. Run `start.bat` (or `npm run dev`) to start the local Vite server at `http://localhost:5173`.
3. Run `npm test` to execute the Vitest unit test suite, or `npm run build` to build the static `dist/` bundle.
