const DB = "https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com";
const now = Date.now();
const h = (n) => now - n * 3600_000;

const entries = [
  { title: "Acme Corp — Q2 expansion interest", client: "Acme Corp", industry: "Retail", summary: "CTO mentioned planning 3 new warehouses in APAC by Q3. Open to automation pitch.", fields: { contact: "John Park (CTO)", budget_hint: "$1.2M", next_step: "Follow up next week" }, visibility: "internal", createdAt: h(2), source: "memo", owner: "priya@demo.co" },
  { title: "Globex — signed renewal", client: "Globex", industry: "Manufacturing", summary: "Renewed 2-year contract. Happy to be a public reference.", fields: { contract_value: "$480K/yr", reference_ok: "yes" }, visibility: "public", createdAt: h(24), source: "manual", owner: "raj@demo.co" },
  { title: "Initech — internal politics", client: "Initech", industry: "Finance", summary: "VP of Ops is blocking the deal due to personal conflict with our champion. Do NOT share externally.", fields: { blocker: "VP Ops", champion: "Dir. Eng", risk: "high" }, visibility: "restricted", createdAt: h(5), source: "audio", owner: "maya@demo.co" },
  { title: "Umbrella Health — pilot kickoff", client: "Umbrella Health", industry: "Healthcare", summary: "6-week pilot starts Monday. Success criteria: reduce intake time 30%.", fields: { start: "2026-04-13", kpi: "intake_time_-30%" }, visibility: "internal", createdAt: h(0.5), source: "teams" },
  { title: "Stark Industries — case study published", client: "Stark Industries", industry: "Manufacturing", summary: "Joint case study live on our site. Share freely with prospects.", visibility: "public", createdAt: h(48), source: "manual" },
  { title: "Wayne Enterprises — pricing leak concern", client: "Wayne Enterprises", industry: "Conglomerate", summary: "Legal flagged that competitor may have seen our pricing deck. Restrict distribution.", fields: { legal_ticket: "LEG-4421", status: "under review" }, visibility: "restricted", createdAt: h(10), source: "memo" },
  { title: "Hooli — expansion to EU", client: "Hooli", industry: "Tech", summary: "Expanding to Germany + France. Wants localized onboarding.", fields: { regions: "DE, FR", timeline: "Q3 2026" }, visibility: "internal", createdAt: h(6), source: "audio" },
  { title: "Pied Piper — new logo win", client: "Pied Piper", industry: "Tech", summary: "Closed $220K ARR. OK to announce publicly next week.", visibility: "public", createdAt: h(72), source: "manual" },
];

const d = (days) => now - days * 86400_000;
const proposals = [
  { client: "Acme Corp", industry: "Retail", title: "Warehouse automation v1", date: d(120), outcome: "won" },
  { client: "Acme Corp", industry: "Retail", title: "POS modernization", date: d(300), outcome: "lost" },
  { client: "Globex", industry: "Manufacturing", title: "IoT monitoring", date: d(400), outcome: "won" },
  { client: "Hooli", industry: "Tech", title: "Data platform", date: d(60), outcome: "pending" },
  { client: "Initech", industry: "Finance", title: "Risk dashboard", date: d(200), outcome: "won" },
  { client: "Umbrella Health", industry: "Healthcare", title: "Patient intake AI", date: d(15), outcome: "pending" },
];

async function post(path, body) {
  const r = await fetch(`${DB}/${path}.json`, { method: "POST", body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  return r.json();
}

for (const e of entries) { await post("entries", e); process.stdout.write("."); }
for (const p of proposals) { await post("proposals", p); process.stdout.write("."); }
console.log(`\nSeeded ${entries.length} entries + ${proposals.length} proposals`);
