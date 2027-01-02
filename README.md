# DevInventor

Website for **DevInventor** – custom embedded systems & IoT project services.

## Features
- **Home page** – services, how it works, pricing, contact, floating WhatsApp button
- **Login / Sign up** – built into the project page; customers must log in before submitting a project
- **Project request form** – customer details, project category, board, connectivity, deliverables, sensors, description, budget, deadline (drafts auto-save)
- **Private coupon codes** – stored only as SHA-256 hashes in `js/config.js` (the code itself is never in the site)
- **Payment info** – shows the PhonePe number (9618705747); payment is arranged after the quote on WhatsApp
- **Send by WhatsApp** – all details are formatted and opened in WhatsApp to your number with one tap

## Automatic WhatsApp alerts to the owner
Every customer **sign-up, login and project request** sends an automatic WhatsApp message to the owner's number (via the free CallMeBot API). One-time setup:
1. Save **+34 644 66 32 62** in your phone contacts.
2. From your WhatsApp (9618428273) send it: `I allow callmebot to send me messages`
3. Paste the API key you receive into `callmebotApiKey` in `js/config.js`.

## Setup (required)
Edit `js/config.js`:
```js
whatsappNumber: "919618428273", // your WhatsApp: country code + number, digits only
phonepeNumber: "9618705747",    // PhonePe number shown to customers
contactEmail: "...", contactPhone: "...",
```

## Run locally
```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Host free on GitHub Pages
Repo **Settings → Pages → Deploy from branch** → pick your branch and `/ (root)`.

## Notes
- Login is browser-based (accounts are stored in the visitor's browser via localStorage). It works on static hosting with no server; for accounts that work across devices, connect Firebase Authentication or a backend later.

## Dev Inventor learning platform (`learn/`)
A separate Node.js app with a student website (sign up, courses, videos, source code, progress and time spent) and an admin control panel for uploading videos and courses. See [`learn/README.md`](learn/README.md). Once it is online, put its URL in `learnUrl` in `js/config.js` to show a "Learn" link on the home page.

## Bommalata video studio (`studio/`)
Turns a script into a presenter video in the browser, with Telugu, Hindi and 12 other languages. See [`studio/README.md`](studio/README.md).

## Paata music player (`paata/`)
Full songs from independent artists with no ads and a new mix every day. See [`paata/README.md`](paata/README.md).
