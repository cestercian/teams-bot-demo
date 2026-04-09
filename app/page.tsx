"use client";

import { useEffect, useMemo, useState } from "react";
import { ref, onValue, push, set, remove } from "firebase/database";
import { getFirebase } from "@/lib/firebase";
import { Entry, Proposal, Role, Visibility, canSee } from "@/lib/types";
import { SEED_ENTRIES, SEED_PROPOSALS } from "@/lib/seed";
import { Lang, t, ENTRY_TRANSLATIONS, PROPOSAL_TRANSLATIONS } from "@/lib/i18n";

const VIS_META: Record<Visibility, { dot: string; ring: string; text: string; bg: string }> = {
  public: { dot: "bg-emerald-400", ring: "ring-emerald-500/30", text: "text-emerald-300", bg: "bg-emerald-500/10" },
  internal: { dot: "bg-amber-400", ring: "ring-amber-500/30", text: "text-amber-300", bg: "bg-amber-500/10" },
  restricted: { dot: "bg-rose-400", ring: "ring-rose-500/30", text: "text-rose-300", bg: "bg-rose-500/10" },
};

type Tab = "entries" | "analytics";

export default function Page() {
  const [role, setRole] = useState<Role>("admin");
  const [lang, setLang] = useState<Lang>("en");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [connected, setConnected] = useState(false);
  const [filter, setFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [tab, setTab] = useState<Tab>("entries");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const { db } = getFirebase();
    if (!db) return;
    setConnected(true);
    const unsubE = onValue(ref(db, "entries"), (snap) => {
      const val = snap.val() || {};
      const list: Entry[] = Object.entries(val).map(([id, v]) => ({ id, ...(v as Omit<Entry, "id">) }));
      list.sort((a, b) => b.createdAt - a.createdAt);
      setEntries(list);
    });
    const unsubP = onValue(ref(db, "proposals"), (snap) => {
      const val = snap.val() || {};
      const list: Proposal[] = Object.entries(val).map(([id, v]) => ({ id, ...(v as Omit<Proposal, "id">) }));
      setProposals(list);
    });
    return () => { unsubE(); unsubP(); };
  }, []);

  const visible = useMemo(
    () => entries.filter((e) => {
      if (!canSee(role, e.visibility)) return false;
      if (!filter) return true;
      const q = filter.toLowerCase();
      const eTr = lang === "ja" ? ENTRY_TRANSLATIONS[e.title] : null;
      return (
        e.title.toLowerCase().includes(q) || e.client.toLowerCase().includes(q) || e.industry.toLowerCase().includes(q) ||
        (eTr && (eTr.title.includes(q) || eTr.client.includes(q) || eTr.industry.includes(q)))
      );
    }),
    [entries, role, filter, lang]
  );

  const byClient = useMemo(() => {
    const m: Record<string, { total: number; won: number; lost: number; pending: number }> = {};
    proposals.forEach((p) => {
      if (!m[p.client]) m[p.client] = { total: 0, won: 0, lost: 0, pending: 0 };
      m[p.client].total++;
      m[p.client][p.outcome]++;
    });
    return Object.entries(m).sort((a, b) => b[1].total - a[1].total);
  }, [proposals]);

  async function seed() {
    const { db } = getFirebase();
    if (!db) return alert("Firebase not configured.");
    for (const e of SEED_ENTRIES) await set(push(ref(db, "entries")), e);
    for (const p of SEED_PROPOSALS) await set(push(ref(db, "proposals")), p);
  }

  async function wipe() {
    const { db } = getFirebase();
    if (!db) return;
    if (!confirm(t("wipeConfirm", lang) as string)) return;
    await remove(ref(db, "entries"));
    await remove(ref(db, "proposals"));
  }

  async function addEntry(form: FormData) {
    const { db } = getFirebase();
    if (!db) return alert("Firebase not configured.");
    const entry: Omit<Entry, "id"> = {
      title: String(form.get("title") || ""),
      client: String(form.get("client") || ""),
      industry: String(form.get("industry") || ""),
      summary: String(form.get("summary") || ""),
      visibility: (form.get("visibility") as Visibility) || "internal",
      createdAt: Date.now(),
      source: "manual",
    };
    await set(push(ref(db, "entries")), entry);
    setShowForm(false);
  }

  const hiddenCount = entries.length - visible.length;

  function locEntry(e: Entry) {
    if (lang === "en") return e;
    const tr = ENTRY_TRANSLATIONS[e.title];
    if (!tr) return e;
    return { ...e, title: tr.title, client: tr.client, industry: tr.industry, summary: tr.summary, fields: tr.fields || e.fields };
  }

  function locProposal(p: Proposal) {
    if (lang === "en") return p;
    const tr = PROPOSAL_TRANSLATIONS[p.title];
    if (!tr) return p;
    return { ...p, title: tr.title, client: tr.client, industry: tr.industry };
  }

  return (
    <div className="h-screen flex bg-[var(--background)] text-neutral-100 overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? "w-16" : "w-56"} flex-shrink-0 bg-[var(--sidebar)] border-r border-[var(--border)] flex flex-col transition-all duration-200`}>
        <div className="p-4 flex items-center gap-2.5 border-b border-[var(--border)]">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">H</span>
          </div>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <div className="font-semibold text-sm leading-tight truncate">{t("appName", lang) as string}</div>
              <div className="text-[10px] text-neutral-500 leading-tight">Sample DB</div>
            </div>
          )}
        </div>

        <nav className="flex-1 p-2 space-y-0.5">
          <SidebarBtn icon="grid" label={t("dashboard", lang) as string} active={tab === "entries"} collapsed={sidebarCollapsed} onClick={() => setTab("entries")} />
          <SidebarBtn icon="chart" label={t("analytics", lang) as string} active={tab === "analytics"} collapsed={sidebarCollapsed} onClick={() => setTab("analytics")} />
        </nav>

        <div className="p-2 border-t border-[var(--border)] space-y-1">
          <button onClick={() => setSidebarCollapsed((s) => !s)} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-neutral-500 hover:text-neutral-300 hover:bg-white/5 text-xs transition">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={sidebarCollapsed ? "M13 5l7 7-7 7M5 5l7 7-7 7" : "M11 19l-7-7 7-7M19 19l-7-7 7-7"} /></svg>
            {!sidebarCollapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-14 flex items-center justify-between px-6 border-b border-[var(--border)] bg-[var(--sidebar)]/60 glass flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-medium text-sm">{tab === "entries" ? t("entries", lang) as string : t("analytics", lang) as string}</h2>
            <div className={`text-[10px] px-2 py-0.5 rounded-full ring-1 flex items-center gap-1.5 ${connected ? "ring-emerald-500/40 text-emerald-300 bg-emerald-500/10" : "ring-rose-500/40 text-rose-300 bg-rose-500/10"}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-400 animate-pulse-dot" : "bg-rose-400"}`} />
              {connected ? t("live", lang) as string : t("notConfigured", lang) as string}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Language toggle */}
            <button
              onClick={() => setLang((l) => (l === "en" ? "ja" : "en"))}
              className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border)] hover:border-indigo-500/50 hover:bg-indigo-500/10 transition font-medium"
            >
              {lang === "en" ? "JP" : "EN"}
            </button>
            {/* Role switcher */}
            <div className="flex bg-[var(--card)] border border-[var(--border)] rounded-lg p-0.5">
              {(["sales", "manager", "admin"] as Role[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition ${role === r ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/25" : "text-neutral-400 hover:text-neutral-200"}`}
                >
                  {t(r, lang) as string}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Page body */}
        <main className="flex-1 overflow-auto p-6">
          {tab === "entries" ? (
            <EntriesView
              lang={lang} role={role} entries={entries} visible={visible}
              hiddenCount={hiddenCount} filter={filter} setFilter={setFilter}
              showForm={showForm} setShowForm={setShowForm}
              seed={seed} wipe={wipe} addEntry={addEntry}
              locEntry={locEntry} byClient={byClient} proposals={proposals} locProposal={locProposal}
            />
          ) : (
            <AnalyticsView lang={lang} entries={entries} proposals={proposals} byClient={byClient} locProposal={locProposal} />
          )}
        </main>
      </div>
    </div>
  );
}

/* ---------- Entries tab ---------- */

function EntriesView({ lang, role, entries, visible, hiddenCount, filter, setFilter, showForm, setShowForm, seed, wipe, addEntry, locEntry, byClient, proposals, locProposal }: {
  lang: Lang; role: Role; entries: Entry[]; visible: Entry[]; hiddenCount: number; filter: string; setFilter: (v: string) => void;
  showForm: boolean; setShowForm: (v: boolean | ((s: boolean) => boolean)) => void; seed: () => void; wipe: () => void; addEntry: (f: FormData) => void;
  locEntry: (e: Entry) => Entry; byClient: [string, { total: number; won: number; lost: number; pending: number }][];
  proposals: Proposal[]; locProposal: (p: Proposal) => Proposal;
}) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label={t("totalEntries", lang) as string} value={entries.length} color="indigo" />
        <StatCard label={t("visibleEntries", lang) as string} value={visible.length} color="emerald" />
        <StatCard label={t("hiddenEntries", lang) as string} value={hiddenCount} color="amber" />
        <StatCard label={t("proposals", lang) as string} value={proposals.length} color="purple" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Entry list */}
        <div className="xl:col-span-3 space-y-3">
          <div className="flex items-center gap-2">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t("search", lang) as string}
              className="flex-1 bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition placeholder:text-neutral-600"
            />
            <button onClick={() => setShowForm((s: boolean) => !s)} className="px-3 py-2 text-xs bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium transition">
              {t("newEntry", lang) as string}
            </button>
            <button onClick={seed} className="px-3 py-2 text-xs bg-[var(--card)] border border-[var(--border)] hover:border-neutral-600 rounded-lg transition">
              {t("seed", lang) as string}
            </button>
            <button onClick={wipe} className="px-3 py-2 text-xs bg-[var(--card)] border border-[var(--border)] hover:border-rose-500/50 rounded-lg text-rose-400 transition">
              {t("wipe", lang) as string}
            </button>
          </div>

          {showForm && (
            <form action={addEntry} className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3 desktop-shadow animate-fade-in">
              <div className="grid grid-cols-2 gap-3">
                <input name="title" required placeholder={t("title", lang) as string} className="col-span-2 bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
                <input name="client" required placeholder={t("client", lang) as string} className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
                <input name="industry" required placeholder={t("industry", lang) as string} className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
                <textarea name="summary" required placeholder={t("summary", lang) as string} className="col-span-2 bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm h-20 focus:outline-none focus:border-indigo-500 resize-none" />
                <select name="visibility" className="col-span-2 bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm">
                  <option value="public">{t("public", lang) as string}</option>
                  <option value="internal">{t("internal", lang) as string}</option>
                  <option value="restricted">{t("restricted", lang) as string}</option>
                </select>
              </div>
              <button className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium text-sm transition">{t("saveEntry", lang) as string}</button>
            </form>
          )}

          <div className="space-y-2">
            {visible.length === 0 && (
              <div className="bg-[var(--card)] border border-dashed border-[var(--border)] rounded-xl p-12 text-center text-neutral-500 text-sm">
                {entries.length === 0 ? t("noEntries", lang) as string : t("noVisible", lang) as string}
              </div>
            )}
            {visible.map((e, i) => (
              <div key={e.id} className="animate-fade-in" style={{ animationDelay: `${i * 30}ms` }}>
                <EntryCard entry={locEntry(e)} lang={lang} role={role} />
              </div>
            ))}
            {hiddenCount > 0 && (
              <div className="text-xs text-neutral-600 text-center pt-2">
                {(t("hiddenCount", lang) as (n: number) => string)(hiddenCount)}
              </div>
            )}
          </div>
        </div>

        {/* Side panel */}
        <div className="space-y-3">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 desktop-shadow">
            <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">{t("roleAccess", lang) as string}</h3>
            <div className="space-y-2">
              <RoleRow color="emerald" label={t("sales", lang) as string} desc={t("salesDesc", lang) as string} />
              <RoleRow color="amber" label={t("manager", lang) as string} desc={t("managerDesc", lang) as string} />
              <RoleRow color="rose" label={t("admin", lang) as string} desc={t("adminDesc", lang) as string} />
            </div>
          </div>
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 desktop-shadow">
            <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">{t("proposals", lang) as string}</h3>
            {byClient.length === 0 ? (
              <p className="text-xs text-neutral-600">{t("noProposals", lang) as string}</p>
            ) : (
              <div className="space-y-2.5">
                {byClient.map(([client, stats]) => (
                  <div key={client}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-neutral-300">{lang === "ja" ? (PROPOSAL_TRANSLATIONS[Object.keys(PROPOSAL_TRANSLATIONS).find(k => PROPOSAL_TRANSLATIONS[k].client === client) || ""]?.client || client) : client}</span>
                      <span className="text-[10px] text-neutral-500">{(t("proposalCount", lang) as (n: number) => string)(stats.total)}</span>
                    </div>
                    <div className="flex gap-1 mt-1">
                      {stats.won > 0 && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/20">{t("won", lang) as string} {stats.won}</span>}
                      {stats.lost > 0 && <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-300 ring-1 ring-rose-500/20">{t("lost", lang) as string} {stats.lost}</span>}
                      {stats.pending > 0 && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 ring-1 ring-amber-500/20">{t("pending", lang) as string} {stats.pending}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-4">
            <h3 className="text-xs font-semibold text-indigo-300 mb-2">{t("demoTip", lang) as string}</h3>
            <p className="text-[11px] text-indigo-200/60 leading-relaxed">{t("demoTipText", lang) as string}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Analytics tab ---------- */

function AnalyticsView({ lang, entries, proposals, byClient, locProposal }: {
  lang: Lang; entries: Entry[]; proposals: Proposal[];
  byClient: [string, { total: number; won: number; lost: number; pending: number }][];
  locProposal: (p: Proposal) => Proposal;
}) {
  const byIndustry = useMemo(() => {
    const m: Record<string, number> = {};
    entries.forEach((e) => {
      const ind = lang === "ja" ? (ENTRY_TRANSLATIONS[e.title]?.industry || e.industry) : e.industry;
      m[ind] = (m[ind] || 0) + 1;
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [entries, lang]);

  const byVis = useMemo(() => {
    const m: Record<Visibility, number> = { public: 0, internal: 0, restricted: 0 };
    entries.forEach((e) => m[e.visibility]++);
    return m;
  }, [entries]);

  const total = entries.length || 1;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Visibility breakdown */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 desktop-shadow">
          <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4">{lang === "en" ? "Visibility Breakdown" : "公開レベル内訳"}</h3>
          <div className="space-y-3">
            {(["public", "internal", "restricted"] as Visibility[]).map((v) => (
              <div key={v}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className={VIS_META[v].text}>{t(v, lang) as string}</span>
                  <span className="text-neutral-500">{byVis[v]}</span>
                </div>
                <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-500 ${VIS_META[v].dot}`} style={{ width: `${(byVis[v] / total) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* By industry */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 desktop-shadow">
          <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4">{lang === "en" ? "By Industry" : "業種別"}</h3>
          {byIndustry.length === 0 ? (
            <p className="text-xs text-neutral-600">{lang === "en" ? "No data." : "データなし"}</p>
          ) : (
            <div className="space-y-2.5">
              {byIndustry.map(([ind, n]) => (
                <div key={ind} className="flex items-center justify-between">
                  <span className="text-xs text-neutral-300">{ind}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(n / total) * 100}%` }} />
                    </div>
                    <span className="text-[10px] text-neutral-500 w-4 text-right">{n}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Client proposals */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 desktop-shadow">
          <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4">{t("proposals", lang) as string}</h3>
          {byClient.length === 0 ? (
            <p className="text-xs text-neutral-600">{t("noProposals", lang) as string}</p>
          ) : (
            <div className="space-y-2.5">
              {byClient.map(([client, s]) => (
                <div key={client} className="flex items-center justify-between text-xs">
                  <span className="text-neutral-300">{lang === "ja" ? (PROPOSAL_TRANSLATIONS[Object.keys(PROPOSAL_TRANSLATIONS).find(k => PROPOSAL_TRANSLATIONS[k].client === client) || ""]?.client || client) : client}</span>
                  <div className="flex gap-1">
                    <span className="text-emerald-400">{s.won}W</span>
                    <span className="text-rose-400">{s.lost}L</span>
                    <span className="text-amber-400">{s.pending}P</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Proposal table */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl desktop-shadow overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--border)]">
          <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">{lang === "en" ? "All Proposals" : "全提案一覧"}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-neutral-500">
                <th className="text-left px-5 py-2.5 font-medium">{t("title", lang) as string}</th>
                <th className="text-left px-5 py-2.5 font-medium">{t("client", lang) as string}</th>
                <th className="text-left px-5 py-2.5 font-medium">{t("industry", lang) as string}</th>
                <th className="text-left px-5 py-2.5 font-medium">{lang === "en" ? "Outcome" : "結果"}</th>
                <th className="text-left px-5 py-2.5 font-medium">{lang === "en" ? "Date" : "日付"}</th>
              </tr>
            </thead>
            <tbody>
              {proposals.map((p) => {
                const lp = locProposal(p);
                return (
                  <tr key={p.id} className="border-b border-[var(--border)]/50 hover:bg-white/[0.02] transition">
                    <td className="px-5 py-2.5 text-neutral-200">{lp.title}</td>
                    <td className="px-5 py-2.5 text-neutral-400">{lp.client}</td>
                    <td className="px-5 py-2.5 text-neutral-400">{lp.industry}</td>
                    <td className="px-5 py-2.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        p.outcome === "won" ? "bg-emerald-500/10 text-emerald-300" :
                        p.outcome === "lost" ? "bg-rose-500/10 text-rose-300" :
                        "bg-amber-500/10 text-amber-300"
                      }`}>{t(p.outcome, lang) as string}</span>
                    </td>
                    <td className="px-5 py-2.5 text-neutral-500">{new Date(p.date).toLocaleDateString(lang === "ja" ? "ja-JP" : "en-US")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------- Components ---------- */

function SidebarBtn({ icon, label, active, collapsed, onClick }: { icon: string; label: string; active: boolean; collapsed: boolean; onClick: () => void }) {
  const icons: Record<string, string> = {
    grid: "M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z",
    chart: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
  };
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition ${active ? "bg-indigo-600/15 text-indigo-300" : "text-neutral-400 hover:text-neutral-200 hover:bg-white/5"}`}>
      <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={icons[icon]} /></svg>
      {!collapsed && label}
    </button>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: Record<string, string> = {
    indigo: "from-indigo-500/10 to-transparent border-indigo-500/20 text-indigo-300",
    emerald: "from-emerald-500/10 to-transparent border-emerald-500/20 text-emerald-300",
    amber: "from-amber-500/10 to-transparent border-amber-500/20 text-amber-300",
    purple: "from-purple-500/10 to-transparent border-purple-500/20 text-purple-300",
  };
  return (
    <div className={`bg-gradient-to-br ${colors[color]} border rounded-xl p-4`}>
      <div className="text-[10px] uppercase tracking-wider text-neutral-400 mb-1">{label}</div>
      <div className={`text-2xl font-semibold ${colors[color].split(" ").pop()}`}>{value}</div>
    </div>
  );
}

function RoleRow({ color, label, desc }: { color: string; label: string; desc: string }) {
  const c: Record<string, string> = { emerald: "text-emerald-300 bg-emerald-500", amber: "text-amber-300 bg-amber-500", rose: "text-rose-300 bg-rose-500" };
  return (
    <div className="flex items-center gap-2">
      <span className={`w-1.5 h-1.5 rounded-full ${c[color].split(" ")[1]}`} />
      <span className={`text-xs ${c[color].split(" ")[0]}`}>{label}</span>
      <span className="text-[10px] text-neutral-600 ml-auto">{desc}</span>
    </div>
  );
}

function EntryCard({ entry, lang, role }: { entry: Entry; lang: Lang; role: Role }) {
  const meta = VIS_META[entry.visibility];
  const when = new Date(entry.createdAt).toLocaleString(lang === "ja" ? "ja-JP" : "en-US");
  const sourceLabel = t(entry.source as "memo" | "audio" | "manual" | "teams", lang) as string;
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] hover:border-neutral-600/50 rounded-xl p-4 transition desktop-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`inline-flex items-center gap-1.5 text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full ring-1 ${meta.ring} ${meta.bg} ${meta.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} /> {t(entry.visibility, lang) as string}
            </span>
            <span className="text-[9px] uppercase tracking-wider text-neutral-600 px-1.5 py-0.5 rounded bg-neutral-800/50">{sourceLabel}</span>
          </div>
          <h3 className="font-semibold text-sm text-neutral-100 leading-snug">{entry.title}</h3>
          <div className="text-[11px] text-neutral-500 mt-0.5">{entry.client} · {entry.industry}</div>
        </div>
        <div className="text-[10px] text-neutral-600 whitespace-nowrap">{when}</div>
      </div>
      <p className="text-[13px] text-neutral-400 mt-2.5 leading-relaxed">{entry.summary}</p>
      {entry.fields && Object.keys(entry.fields).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {Object.entries(entry.fields).map(([k, v]) => (
            <span key={k} className="text-[10px] bg-neutral-800/60 text-neutral-400 px-2 py-0.5 rounded-md border border-[var(--border)]">
              <span className="text-neutral-600">{k}:</span> {v}
            </span>
          ))}
        </div>
      )}
      {entry.owner && (
        <div className="text-[10px] text-neutral-700 mt-2.5">
          {t("capturedBy", lang) as string} {entry.owner} · {t("visibleTo", lang) as string} {t(role, lang) as string}
        </div>
      )}
    </div>
  );
}
