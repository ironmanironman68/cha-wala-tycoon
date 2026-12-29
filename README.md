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
- **Per-outlet shop evolution:** each outlet has its own level 1–6 and 3D view — রাস্তার টং → উন্নত টং → চা দোকান → চা হাউস → টি লাউঞ্জ → প্রিমিয়াম ক্যাফে. A newly bought outlet starts as a basic roadside tong; upgrading that outlet rebuilds its scene level by level.
- Multi-level upgrades, daily goals, achievements, and prestige (+25% income per prestige).
- **More than tapping (v9):** ✨ golden orders with a pour-timing mini-game (perfect = big tip),
  story customers (exam student, tired rickshawala, couple, poet) and ⭐ loyal regulars who level up,
  🔥 fever mode (12s of ×2 income), 📱 phone delivery orders packed in icon sequence,
  📦 ingredient stock (milk/sugar/tea leaves) with daily market prices, 🧪 recipe crafting
  (গুড়ের/পুদিনা/মাসালা/চকলেট চা) sold as a premium special, daily weather + discount/premium/festival
  day choices, a 10-step mission chain, and a free 🎡 lucky spin after each day.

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
