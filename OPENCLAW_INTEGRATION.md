# Openclaw ↔ Firebase RTDB Integration Guide

All credentials and the exact ways Openclaw (or any Teams bot) can read/write the demo database.

---

## 1. Firebase project credentials

| Key | Value |
|---|---|
| **Project ID** | `teams-bot-demo-a1d97` |
| **Project Number** | `740870665053` |
| **Database URL** | `https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com` |
| **Database Location** | `us-central1` |
| **Web API Key** | `AIzaSyBwCFM86XDRX9gHJAcLI7XJuozfYSVB9N0` |
| **Auth Domain** | `teams-bot-demo-a1d97.firebaseapp.com` |
| **Storage Bucket** | `teams-bot-demo-a1d97.firebasestorage.app` |
| **Messaging Sender ID** | `740870665053` |
| **Web App ID** | `1:740870665053:web:eabeb342cc8091538d6eb4` |
| **Measurement ID** | `G-RLG0SXGWHT` |
| **Rules** | `{".read": true, ".write": true}` (test mode) |

> **Note:** The web API key is a public identifier, not a secret. RTDB is in test mode — anyone with the URL can read/write. Fine for demo, lock down before production.

---

## 2. Data shape

### `/entries/{pushId}`
```json
{
  "title": "Acme — Q2 expansion",
  "client": "Acme Corp",
  "industry": "Retail",
  "summary": "CTO mentioned 3 new warehouses in APAC by Q3...",
  "fields": {
    "contact": "John Park (CTO)",
    "budget_hint": "$1.2M",
    "next_step": "Follow up next week"
  },
  "visibility": "internal",
  "createdAt": 1712600000000,
  "source": "teams",
  "owner": "priya@demo.co"
}
```

**Required fields:** `title`, `client`, `industry`, `summary`, `visibility`, `createdAt`, `source`
**Optional:** `fields` (flat key/value map), `owner`

**Allowed values:**
- `visibility`: `"public"` | `"internal"` | `"restricted"`
- `source`: `"memo"` | `"audio"` | `"manual"` | `"teams"`
- `createdAt`: Unix milliseconds (`Date.now()`)

### `/proposals/{pushId}`
```json
{
  "client": "Acme Corp",
  "industry": "Retail",
  "title": "Warehouse automation v1",
  "date": 1702000000000,
  "outcome": "won"
}
```
`outcome`: `"won"` | `"lost"` | `"pending"`

---

## 3. Ways Openclaw can talk to the DB

### Option A — REST (simplest, works from anywhere)

**Write an entry:**
```bash
curl -X POST \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Acme Q2 expansion",
    "client": "Acme Corp",
    "industry": "Retail",
    "summary": "CTO wants 3 new warehouses",
    "visibility": "internal",
    "createdAt": 1712600000000,
    "source": "teams",
    "owner": "priya@demo.co"
  }' \
  'https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com/entries.json'
```
Response: `{"name":"-NvK8..."}` ← that's the generated pushId.

**Read all entries:**
```bash
curl 'https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com/entries.json'
```

**Read one:**
```bash
curl 'https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com/entries/-NvK8....json'
```

**Query by client (needs index, but works with shallow filter):**
```bash
curl 'https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com/entries.json?orderBy="client"&equalTo="Acme+Corp"'
```

**Delete:**
```bash
curl -X DELETE 'https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com/entries/-NvK8....json'
```

### Option B — Node.js (firebase-admin, realtime)

```bash
npm install firebase-admin
```
```js
import admin from "firebase-admin";

admin.initializeApp({
  databaseURL: "https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com",
  // no credentials needed while rules are in test mode
});

const db = admin.database();

// write
await db.ref("entries").push({
  title: "Acme Q2 expansion",
  client: "Acme Corp",
  industry: "Retail",
  summary: "CTO wants 3 new warehouses",
  visibility: "internal",
  createdAt: Date.now(),
  source: "teams",
  owner: "priya@demo.co",
});

// listen in realtime
db.ref("entries").on("child_added", (snap) => {
  console.log("new entry:", snap.val());
});
```

### Option C — Python (firebase-admin)

```bash
pip install firebase-admin
```
```python
import firebase_admin
from firebase_admin import db
import time

firebase_admin.initialize_app(options={
    "databaseURL": "https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com"
})

ref = db.reference("entries")

# write
ref.push({
    "title": "Acme Q2 expansion",
    "client": "Acme Corp",
    "industry": "Retail",
    "summary": "CTO wants 3 new warehouses",
    "visibility": "internal",
    "createdAt": int(time.time() * 1000),
    "source": "teams",
    "owner": "priya@demo.co",
})

# read
print(ref.get())
```

### Option D — JS client SDK (browser or Node)

```js
import { initializeApp } from "firebase/app";
import { getDatabase, ref, push, onValue } from "firebase/database";

const app = initializeApp({
  apiKey: "AIzaSyBwCFM86XDRX9gHJAcLI7XJuozfYSVB9N0",
  authDomain: "teams-bot-demo-a1d97.firebaseapp.com",
  databaseURL: "https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com",
  projectId: "teams-bot-demo-a1d97",
  storageBucket: "teams-bot-demo-a1d97.firebasestorage.app",
  messagingSenderId: "740870665053",
  appId: "1:740870665053:web:eabeb342cc8091538d6eb4",
});

const db = getDatabase(app);
push(ref(db, "entries"), { /* ...entry... */ });
onValue(ref(db, "entries"), (snap) => console.log(snap.val()));
```

---

## 4. Suggested Openclaw flow

1. **User sends voice note / memo in Teams** → Openclaw transcribes
2. **Openclaw extracts** `{title, client, industry, summary, visibility}` via LLM
3. **POST to** `https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com/entries.json` (Option A)
4. **UI updates live** — no refresh needed, `onValue` listener on the dashboard fires instantly
5. **For queries** ("what do we know about Acme?") → Openclaw reads `/entries.json?orderBy="client"&equalTo="Acme+Corp"` and returns results in an Adaptive Card

---

## 5. .env.local (already set, copy for Vercel)

```
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyBwCFM86XDRX9gHJAcLI7XJuozfYSVB9N0
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=teams-bot-demo-a1d97.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=teams-bot-demo-a1d97
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=teams-bot-demo-a1d97.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=740870665053
NEXT_PUBLIC_FIREBASE_APP_ID=1:740870665053:web:eabeb342cc8091538d6eb4
```
