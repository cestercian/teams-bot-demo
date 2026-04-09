const DB = "https://teams-bot-demo-a1d97-default-rtdb.firebaseio.com";
const now = Date.now();
const h = (n) => now - n * 3600_000;
const d = (n) => now - n * 86400_000;
const fd = (n) => now + n * 86400_000;

const entries = [
  { name: "Tanaka Hiroshi", stageName: "HIRO", age: 28, gender: "Male", status: "available", company: "Stardust Promotion", category: "Actor", skills: ["Action", "Drama", "Voice Acting"], fields: { height: "178cm", languages: "Japanese, English", experience: "8 years" }, visibility: "public", createdAt: h(1), source: "manual", owner: "yuki@hit-talent.co" },
  { name: "Suzuki Aoi", stageName: "AOI", age: 24, gender: "Female", status: "on-set", currentProject: "Tokyo Nights (Netflix)", company: "Amuse Inc.", category: "Actress", skills: ["Drama", "Romance", "Musical"], fields: { height: "165cm", languages: "Japanese", shooting_until: "2026-05-20" }, visibility: "public", createdAt: h(3), source: "teams", owner: "kenji@hit-talent.co" },
  { name: "Watanabe Kenji", stageName: "KEN", age: 35, gender: "Male", status: "unavailable", currentProject: "Personal leave — burnout recovery", company: "Oscar Promotion", category: "Actor", skills: ["Thriller", "Action", "Period Drama"], fields: { return_date: "2026-06-01", agent_note: "Do NOT pitch new projects until cleared", medical: "confidential" }, visibility: "restricted", createdAt: h(6), source: "memo", owner: "mika@hit-talent.co" },
  { name: "Yamamoto Sakura", stageName: "SAKURA", age: 22, gender: "Female", status: "available", company: "Sony Music Artists", category: "Model / Actress", skills: ["Fashion", "Commercial", "Variety Show"], fields: { height: "170cm", instagram: "@sakura_official (1.2M)", rate: "Premium tier" }, visibility: "public", createdAt: h(0.5), source: "manual" },
  { name: "Nakamura Ren", stageName: "REN", age: 31, gender: "Male", status: "on-set", currentProject: "Samurai Legacy (Toho Film)", company: "Top Coat", category: "Actor", skills: ["Period Drama", "Action", "Sword Fighting"], fields: { height: "182cm", wrap_date: "2026-04-30", next_available: "2026-05-05" }, visibility: "internal", createdAt: h(12), source: "teams", owner: "yuki@hit-talent.co" },
  { name: "Kobayashi Mei", stageName: "MEI", age: 27, gender: "Female", status: "on-hold", currentProject: "Contract renegotiation with Fuji TV", company: "Horipro", category: "Actress", skills: ["Comedy", "Drama", "Hosting"], fields: { contract_status: "Under legal review", hold_reason: "Exclusivity clause dispute", lawyer: "Tanaka & Associates" }, visibility: "restricted", createdAt: h(8), source: "memo", owner: "mika@hit-talent.co" },
  { name: "Ito Yuto", stageName: "YUTO", age: 20, gender: "Male", status: "available", company: "Johnny & Associates", category: "Actor / Idol", skills: ["Musical", "Dance", "Variety"], fields: { height: "175cm", fanbase: "Large (Gen Z)", debut: "2024" }, visibility: "internal", createdAt: h(2), source: "manual", owner: "kenji@hit-talent.co" },
  { name: "Takahashi Rina", stageName: "RINA", age: 29, gender: "Female", status: "on-set", currentProject: "Horizon Zero (Amazon Prime)", company: "Stardust Promotion", category: "Actress", skills: ["Sci-Fi", "Action", "English-fluent roles"], fields: { height: "168cm", languages: "Japanese, English, French", location: "Vancouver (shooting)", return: "2026-05-15" }, visibility: "public", createdAt: h(24), source: "teams" },
  { name: "Sato Daiki", stageName: "DAIKI", age: 40, gender: "Male", status: "available", company: "Ken-On", category: "Actor", skills: ["Drama", "Executive roles", "Narration"], fields: { height: "176cm", awards: "Japan Academy Award 2024", rate: "A-list" }, visibility: "public", createdAt: h(4), source: "manual", owner: "yuki@hit-talent.co" },
  { name: "Fujimoto Hana", stageName: "HANA", age: 19, gender: "Female", status: "unavailable", currentProject: "University exams — hiatus until June", company: "LDH Japan", category: "Model / Actress", skills: ["Fashion", "Youth Drama", "Social Media"], fields: { return_date: "2026-06-15", note: "Manager approved hiatus", followers: "800K TikTok" }, visibility: "internal", createdAt: h(48), source: "memo" },
];

const proposals = [
  { projectName: "Tokyo Nights", productionCompany: "Netflix Japan", type: "tv", talentAssigned: "Suzuki Aoi", startDate: d(30), endDate: fd(40), outcome: "active" },
  { projectName: "Samurai Legacy", productionCompany: "Toho Studios", type: "film", talentAssigned: "Nakamura Ren", startDate: d(60), endDate: fd(20), outcome: "active" },
  { projectName: "Horizon Zero", productionCompany: "Amazon Studios", type: "tv", talentAssigned: "Takahashi Rina", startDate: d(45), endDate: fd(35), outcome: "active" },
  { projectName: "Suntory Premium Malt's CM", productionCompany: "Dentsu", type: "commercial", talentAssigned: "Sato Daiki", startDate: d(90), endDate: d(80), outcome: "completed" },
  { projectName: "Uniqlo Spring Campaign", productionCompany: "Hakuhodo", type: "commercial", talentAssigned: "Yamamoto Sakura", startDate: d(20), endDate: d(5), outcome: "completed" },
  { projectName: "Tokyo Fashion Week 2026", productionCompany: "CFDT", type: "event", talentAssigned: "Yamamoto Sakura", startDate: fd(30), outcome: "negotiating" },
  { projectName: "Eternal Bloom", productionCompany: "Shochiku", type: "film", talentAssigned: "Tanaka Hiroshi", startDate: fd(14), outcome: "negotiating" },
  { projectName: "NHK Taiga Drama 2027", productionCompany: "NHK", type: "tv", talentAssigned: "Sato Daiki", startDate: fd(90), outcome: "negotiating" },
  { projectName: "Shiseido Global Face", productionCompany: "Shiseido", type: "modeling", talentAssigned: "Takahashi Rina", startDate: fd(10), outcome: "negotiating" },
];

async function post(path, body) {
  const r = await fetch(`${DB}/${path}.json`, { method: "POST", body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  return r.json();
}

for (const e of entries) { await post("entries", e); process.stdout.write("."); }
for (const p of proposals) { await post("proposals", p); process.stdout.write("."); }
console.log(`\nSeeded ${entries.length} talent + ${proposals.length} projects`);
