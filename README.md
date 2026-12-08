# Caffeine 1992 — interactive prototype & proposal

A static, click-through presentation for the owner of Caffeine 1992: intro, live demos (phone-number loyalty, Google + WhatsApp linking, customer rewards page, owner dashboard, live menu, staff attendance, SEO/GEO, international coffee shop), timeline, and the two-option proposal.

All demo data is fake and lives in the visitor's browser (localStorage). "Reset demo data" is in the ☰ Steps menu.

## Edit prices, contact, rewards
Everything is in **`config.js`**: retainer price, minimum term, one-time price, your WhatsApp number (turns on the "Go with Option A" buttons), timeline weeks, loyalty rules.

## Publish on GitHub Pages
1. Create a **public** repo named `caffeine1992` and upload these files (or push this folder).
2. Settings → Pages → Build and deployment → Source: **Deploy from a branch** → `main` / `(root)` → Save.
3. After ~1 minute it is live at `https://<your-username>.github.io/caffeine1992/`.
