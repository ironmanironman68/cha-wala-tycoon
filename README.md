# চা-ওয়ালা টাইকুন 🍵 (Cha-Wala Tycoon)

মামার টং থেকে প্রিমিয়াম ক্যাফে! A full-screen, mobile-first Bengali tea-stall tycoon game.
Plain HTML/CSS/JS — no build step, no backend. Progress saves in `localStorage`.

## How to play
- Customers arrive with orders — tap the matching menu item before their patience bar runs out.
- Fast service earns tips and combo bonuses. Hit each day's earnings target for stars.
- Menu: রং চা, দুধ চা, লেবু চা, আদা চা, মালাই চা, কফি, বিস্কুট, সিঙ্গারা, বনরুটি, কেক (unlocks by day).
- Events: rain (more customers), rush hour, load-shedding, VIP customers, and police — tap "দোকান গুটাও!" in time or pay a fine.
- **Bangladesh map:** buy outlets in 10 regions (ঢাকা → কক্সবাজার), play at any outlet,
  upgrade each outlet, and earn passive income from the ones you're not playing.
- **Shop evolution:** 6 visual tiers — টং → উন্নত টং → চা ঘর → ক্যাফে → প্রিমিয়াম ক্যাফে → লাক্সারি লাউঞ্জ.
- Multi-level upgrades, daily goals, achievements, and prestige (+25% income per prestige).

## Run locally
```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy
- **GitHub Pages:** push to a repo, enable Pages from the `main` branch root.
- **Vercel:** import the repo or deploy the folder as a static site (`vercel.json` sets security headers).

## Files
- `index.html` — page shell
- `css/styles.css` — full-screen mobile layout, shop tiers, map, panels
- `js/app.js` — game engine, save system, outlets/upgrades/events
- `assets/logo.svg`, `manifest.webmanifest`, `vercel.json`
