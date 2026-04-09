# SalesMemory — Teams Bot Knowledge Base (Demo UI)

Next.js + Firebase Realtime Database frontend for a Teams bot that captures sales memos. This repo is **only the DB + UI**; the Teams/Openclaw bot writes into the same Firebase RTDB and this UI renders it live.

## What it does
- Lists sales memos/entries in realtime from Firebase Realtime DB
- Permission labels: **Public / Internal / Restricted**
- Role switcher (Sales / Manager / Admin) — same data, different visibility
- Add / seed / wipe from the UI (demo convenience)
- Proposal history panel

## 1. Create Firebase project (3 min)
1. https://console.firebase.google.com → **Add project** (skip analytics).
2. Left sidebar: **Build → Realtime Database → Create Database** → location → **Start in test mode**.
3. **Project Settings → General → Your apps → Web (`</>`)** → register → copy the config.

## 2. Configure env vars
```bash
cp .env.local.example .env.local
```
Fill in the 7 values. `NEXT_PUBLIC_FIREBASE_DATABASE_URL` looks like `https://your-project-default-rtdb.firebaseio.com`.

## 3. Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000 → click **Seed** → 8 entries appear.

## 4. Deploy to Vercel
```bash
npm i -g vercel
vercel
vercel --prod
```
In Vercel dashboard → **Settings → Environment Variables** → paste the same 7 `NEXT_PUBLIC_FIREBASE_*` values → redeploy. Share the public URL.

## 5. Data shape (for the Teams bot to write)
Write to RTDB path `/entries/{pushId}`:
```json
{
  "title": "Acme — Q2 expansion",
  "client": "Acme Corp",
  "industry": "Retail",
  "summary": "CTO mentioned 3 new warehouses...",
  "fields": { "contact": "John Park", "budget_hint": "$1.2M" },
  "visibility": "internal",
  "createdAt": 1712600000000,
  "source": "teams",
  "owner": "priya@demo.co"
}
```
`visibility` must be one of `public | internal | restricted`. UI updates instantly.

## Security note
Rules are wide open (test mode) — fine for a closed demo. Lock down before real use.
