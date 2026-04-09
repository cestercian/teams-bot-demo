"use client";

import { useEffect, useMemo, useState } from "react";
import { ref, onValue, push, set, remove } from "firebase/database";
import { getFirebase } from "@/lib/firebase";
import { Entry, Proposal, Role, Visibility, TalentStatus, canSee, STATUS_META } from "@/lib/types";
import { SEED_ENTRIES, SEED_PROPOSALS } from "@/lib/seed";
import { Lang, t, TALENT_JA, PROJECT_JA } from "@/lib/i18n";

const VIS_META: Record<Visibility, { dot: string; ring: string; text: string; bg: string }> = {
  public: { dot: "bg-emerald-400", ring: "ring-emerald-500/30", text: "text-emerald-300", bg: "bg-emerald-500/10" },
  internal: { dot: "bg-amber-400", ring: "ring-amber-500/30", text: "text-amber-300", bg: "bg-amber-500/10" },
  restricted: { dot: "bg-rose-400", ring: "ring-rose-500/30", text: "text-rose-300", bg: "bg-rose-500/10" },
};

const STATUS_COLORS: Record<TalentStatus, { dot: string; bg: string; text: string }> = {
  available: { dot: "bg-emerald-400", bg: "bg-emerald-500/10", text: "text-emerald-300" },
  "on-set": { dot: "bg-blue-400", bg: "bg-blue-500/10", text: "text-blue-300" },
  unavailable: { dot: "bg-rose-400", bg: "bg-rose-500/10", text: "text-rose-300" },
  "on-hold": { dot: "bg-amber-400", bg: "bg-amber-500/10", text: "text-amber-300" },
};

type Tab = "talent" | "projects";

export default function Page() {
  const [role, setRole] = useState<Role>("admin");
  const [lang, setLang] = useState<Lang>("en");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [connected, setConnected] = useState(false);
  const [filter, setFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [tab, setTab] = useState<Tab>("talent");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [statusFilter, setStatusFilter] = useState<TalentStatus | "all">("all");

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
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (!filter) return true;
      const q = filter.toLowerCase();
      const ja = lang === "ja" ? TALENT_JA[e.name] : null;
      return (
        e.name?.toLowerCase().includes(q) || e.stageName?.toLowerCase().includes(q) ||
        e.company?.toLowerCase().includes(q) || e.category?.toLowerCase().includes(q) ||
        (ja && (ja.name.includes(q) || ja.company.includes(q) || ja.category.includes(q)))
      );
    }),
    [entries, role, filter, lang, statusFilter]
  );

  const statusCounts = useMemo(() => {
    const m: Record<string, number> = { available: 0, "on-set": 0, unavailable: 0, "on-hold": 0 };
    entries.forEach((e) => { if (e.status) m[e.status] = (m[e.status] || 0) + 1; });
    return m;
  }, [entries]);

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
      name: String(form.get("name") || ""),
      stageName: String(form.get("stageName") || ""),
      company: String(form.get("company") || ""),
      category: String(form.get("category") || ""),
      status: (form.get("status") as TalentStatus) || "available",
      visibility: (form.get("visibility") as Visibility) || "internal",
      createdAt: Date.now(),
      source: "manual",
    };
    await set(push(ref(db, "entries")), entry);
    setShowForm(false);
  }

  const hiddenCount = entries.length - visible.length;

  function locTalent(e: Entry) {
    if (lang === "en" || !e.name) return e;
    const ja = TALENT_JA[e.name];
    if (!ja) return e;
    return {
      ...e,
      name: ja.name,
      stageName: ja.stageName || e.stageName,
      company: ja.company,
      category: ja.category,
      currentProject: ja.currentProject || e.currentProject,
      skills: ja.skills || e.skills,
      fields: ja.fields || e.fields,
    };
  }

  function locProject(p: Proposal) {
    if (lang === "en" || !p.projectName) return p;
    const ja = PROJECT_JA[p.projectName];
    if (!ja) return p;
    return { ...p, projectName: ja.projectName, productionCompany: ja.productionCompany };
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
              <div className="text-[10px] text-neutral-500 leading-tight">{lang === "en" ? "Talent Mgmt" : "タレント管理"}</div>
            </div>
          )}
        </div>

        <nav className="flex-1 p-2 space-y-0.5">
          <SidebarBtn icon="people" label={t("talent", lang) as string} active={tab === "talent"} collapsed={sidebarCollapsed} onClick={() => setTab("talent")} />
          <SidebarBtn icon="film" label={t("projects", lang) as string} active={tab === "projects"} collapsed={sidebarCollapsed} onClick={() => setTab("projects")} />
        </nav>

        {/* Status legend in sidebar */}
        {!sidebarCollapsed && (
          <div className="px-3 pb-3">
            <div className="text-[9px] text-neutral-600 uppercase tracking-wider mb-2">{t("availability", lang) as string}</div>
            {(["available", "on-set", "on-hold", "unavailable"] as TalentStatus[]).map((s) => (
              <div key={s} className="flex items-center gap-2 py-0.5">
                <span className={`w-1.5 h-1.5 rounded-full ${STATUS_COLORS[s].dot}`} />
                <span className="text-[10px] text-neutral-400">{t(s, lang) as string}</span>
                <span className="text-[10px] text-neutral-600 ml-auto">{statusCounts[s] || 0}</span>
              </div>
            ))}
          </div>
        )}

        <div className="p-2 border-t border-[var(--border)]">
          <button onClick={() => setSidebarCollapsed((s) => !s)} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-neutral-500 hover:text-neutral-300 hover:bg-white/5 text-xs transition">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={sidebarCollapsed ? "M13 5l7 7-7 7M5 5l7 7-7 7" : "M11 19l-7-7 7-7M19 19l-7-7 7-7"} /></svg>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-14 flex items-center justify-between px-6 border-b border-[var(--border)] bg-[var(--sidebar)]/60 glass flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-medium text-sm">{tab === "talent" ? t("talent", lang) as string : t("projects", lang) as string}</h2>
            <div className={`text-[10px] px-2 py-0.5 rounded-full ring-1 flex items-center gap-1.5 ${connected ? "ring-emerald-500/40 text-emerald-300 bg-emerald-500/10" : "ring-rose-500/40 text-rose-300 bg-rose-500/10"}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-400 animate-pulse-dot" : "bg-rose-400"}`} />
              {connected ? t("live", lang) as string : t("notConfigured", lang) as string}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang((l) => (l === "en" ? "ja" : "en"))}
              className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border)] hover:border-indigo-500/50 hover:bg-indigo-500/10 transition font-medium"
            >
              {lang === "en" ? "JP" : "EN"}
            </button>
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
          {tab === "talent" ? (
            <TalentView
              lang={lang} role={role} entries={entries} visible={visible}
              hiddenCount={hiddenCount} filter={filter} setFilter={setFilter}
              statusFilter={statusFilter} setStatusFilter={setStatusFilter}
              showForm={showForm} setShowForm={setShowForm}
              seed={seed} wipe={wipe} addEntry={addEntry}
              locTalent={locTalent} statusCounts={statusCounts}
              proposals={proposals} locProject={locProject}
            />
          ) : (
            <ProjectsView lang={lang} proposals={proposals} locProject={locProject} />
          )}
        </main>
      </div>
    </div>
  );
}

/* ---------- Talent tab ---------- */

function TalentView({ lang, role, entries, visible, hiddenCount, filter, setFilter, statusFilter, setStatusFilter, showForm, setShowForm, seed, wipe, addEntry, locTalent, statusCounts, proposals, locProject }: {
  lang: Lang; role: Role; entries: Entry[]; visible: Entry[]; hiddenCount: number; filter: string; setFilter: (v: string) => void;
  statusFilter: TalentStatus | "all"; setStatusFilter: (v: TalentStatus | "all") => void;
  showForm: boolean; setShowForm: (v: boolean | ((s: boolean) => boolean)) => void; seed: () => void; wipe: () => void; addEntry: (f: FormData) => void;
  locTalent: (e: Entry) => Entry; statusCounts: Record<string, number>;
  proposals: Proposal[]; locProject: (p: Proposal) => Proposal;
}) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard label={t("totalTalent", lang) as string} value={entries.length} color="indigo" />
        <StatCard label={t("available", lang) as string} value={statusCounts.available || 0} color="emerald" />
        <StatCard label={t("on-set", lang) as string} value={statusCounts["on-set"] || 0} color="blue" />
        <StatCard label={t("on-hold", lang) as string} value={statusCounts["on-hold"] || 0} color="amber" />
        <StatCard label={t("unavailable", lang) as string} value={statusCounts.unavailable || 0} color="rose" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Talent list */}
        <div className="xl:col-span-3 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t("search", lang) as string}
              className="flex-1 min-w-[200px] bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 transition placeholder:text-neutral-600"
            />
            {/* Status filter pills */}
            <div className="flex bg-[var(--card)] border border-[var(--border)] rounded-lg p-0.5">
              {(["all", "available", "on-set", "on-hold", "unavailable"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-2 py-1 text-[10px] font-medium rounded-md transition ${statusFilter === s ? "bg-white/10 text-white" : "text-neutral-500 hover:text-neutral-300"}`}
                >
                  {s === "all" ? (lang === "en" ? "All" : "全て") : t(s, lang) as string}
                </button>
              ))}
            </div>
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

          {showForm && <TalentForm lang={lang} addEntry={addEntry} />}

          <div className="space-y-2">
            {visible.length === 0 && (
              <div className="bg-[var(--card)] border border-dashed border-[var(--border)] rounded-xl p-12 text-center text-neutral-500 text-sm">
                {entries.length === 0 ? t("noEntries", lang) as string : t("noVisible", lang) as string}
              </div>
            )}
            {visible.map((e, i) => (
              <div key={e.id} className="animate-fade-in" style={{ animationDelay: `${i * 30}ms` }}>
                <TalentCard entry={locTalent(e)} lang={lang} role={role} />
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
            <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-3">{t("projects", lang) as string}</h3>
            {proposals.length === 0 ? (
              <p className="text-xs text-neutral-600">{t("noProjects", lang) as string}</p>
            ) : (
              <div className="space-y-2">
                {proposals.slice(0, 6).map((p) => {
                  const lp = locProject(p);
                  const outMeta = p.outcome === "active" ? "text-blue-300 bg-blue-500/10" : p.outcome === "completed" ? "text-emerald-300 bg-emerald-500/10" : "text-amber-300 bg-amber-500/10";
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs text-neutral-300 truncate">{lp.projectName}</div>
                        <div className="text-[10px] text-neutral-600">{lp.productionCompany}</div>
                      </div>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${outMeta}`}>{t(p.outcome, lang) as string}</span>
                    </div>
                  );
                })}
                {proposals.length > 6 && <div className="text-[10px] text-neutral-600 text-center">+{proposals.length - 6} more</div>}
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

/* ---------- Projects tab ---------- */

function ProjectsView({ lang, proposals, locProject }: {
  lang: Lang; proposals: Proposal[]; locProject: (p: Proposal) => Proposal;
}) {
  const byType = useMemo(() => {
    const m: Record<string, number> = {};
    proposals.forEach((p) => { if (p.type) m[p.type] = (m[p.type] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [proposals]);

  const byOutcome = useMemo(() => {
    const m: Record<string, number> = { active: 0, completed: 0, negotiating: 0 };
    proposals.forEach((p) => { if (p.outcome) m[p.outcome]++; });
    return m;
  }, [proposals]);

  const total = proposals.length || 1;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <StatCard label={lang === "en" ? "Active" : "進行中"} value={byOutcome.active} color="blue" />
        <StatCard label={lang === "en" ? "Completed" : "完了"} value={byOutcome.completed} color="emerald" />
        <StatCard label={lang === "en" ? "Negotiating" : "交渉中"} value={byOutcome.negotiating} color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* By type */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 desktop-shadow">
          <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4">{t("type", lang) as string}</h3>
          <div className="space-y-3">
            {byType.map(([tp, n]) => (
              <div key={tp}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-neutral-300">{t(tp as "film" | "tv" | "commercial" | "event" | "modeling", lang) as string}</span>
                  <span className="text-neutral-500">{n}</span>
                </div>
                <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full transition-all duration-500" style={{ width: `${(n / total) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* By outcome */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-5 desktop-shadow lg:col-span-2">
          <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-4">{t("status", lang) as string}</h3>
          <div className="flex gap-4 items-end h-32">
            {(["active", "completed", "negotiating"] as const).map((o) => {
              const h = (byOutcome[o] / total) * 100;
              const colors = { active: "bg-blue-500", completed: "bg-emerald-500", negotiating: "bg-amber-500" };
              return (
                <div key={o} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-neutral-400">{byOutcome[o]}</span>
                  <div className="w-full bg-neutral-800 rounded-t-lg overflow-hidden relative" style={{ height: `${Math.max(h, 8)}%` }}>
                    <div className={`absolute inset-0 ${colors[o]} rounded-t-lg opacity-60`} />
                  </div>
                  <span className="text-[10px] text-neutral-500">{t(o, lang) as string}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full table */}
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl desktop-shadow overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--border)]">
          <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">{t("allProjects", lang) as string}</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-neutral-500">
                <th className="text-left px-5 py-2.5 font-medium">{lang === "en" ? "Project" : "プロジェクト"}</th>
                <th className="text-left px-5 py-2.5 font-medium">{t("productionCo", lang) as string}</th>
                <th className="text-left px-5 py-2.5 font-medium">{t("type", lang) as string}</th>
                <th className="text-left px-5 py-2.5 font-medium">{t("talentAssigned", lang) as string}</th>
                <th className="text-left px-5 py-2.5 font-medium">{t("status", lang) as string}</th>
                <th className="text-left px-5 py-2.5 font-medium">{t("startDate", lang) as string}</th>
              </tr>
            </thead>
            <tbody>
              {proposals.map((p) => {
                const lp = locProject(p);
                const outMeta = p.outcome === "active" ? "bg-blue-500/10 text-blue-300" : p.outcome === "completed" ? "bg-emerald-500/10 text-emerald-300" : "bg-amber-500/10 text-amber-300";
                return (
                  <tr key={p.id} className="border-b border-[var(--border)]/50 hover:bg-white/[0.02] transition">
                    <td className="px-5 py-2.5 text-neutral-200 font-medium">{lp.projectName}</td>
                    <td className="px-5 py-2.5 text-neutral-400">{lp.productionCompany}</td>
                    <td className="px-5 py-2.5"><span className="px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 text-[10px]">{t(p.type as "film" | "tv" | "commercial" | "event" | "modeling", lang) as string}</span></td>
                    <td className="px-5 py-2.5 text-neutral-300">{p.talentAssigned || "—"}</td>
                    <td className="px-5 py-2.5"><span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${outMeta}`}>{t(p.outcome, lang) as string}</span></td>
                    <td className="px-5 py-2.5 text-neutral-500">{new Date(p.startDate).toLocaleDateString(lang === "ja" ? "ja-JP" : "en-US")}</td>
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

function TalentForm({ lang, addEntry }: { lang: Lang; addEntry: (f: FormData) => void }) {
  return (
    <form action={addEntry} className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 space-y-3 desktop-shadow animate-fade-in">
      <div className="grid grid-cols-2 gap-3">
        <input name="name" required placeholder={t("name", lang) as string} className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
        <input name="stageName" placeholder={t("stageName", lang) as string} className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
        <input name="company" required placeholder={t("company", lang) as string} className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
        <input name="category" required placeholder={t("category", lang) as string} className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500" />
        <select name="status" className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm">
          <option value="available">{t("available", lang) as string}</option>
          <option value="on-set">{t("on-set", lang) as string}</option>
          <option value="on-hold">{t("on-hold", lang) as string}</option>
          <option value="unavailable">{t("unavailable", lang) as string}</option>
        </select>
        <select name="visibility" className="bg-[var(--background)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm">
          <option value="public">{t("public", lang) as string}</option>
          <option value="internal">{t("internal", lang) as string}</option>
          <option value="restricted">{t("restricted", lang) as string}</option>
        </select>
      </div>
      <button className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium text-sm transition">{t("saveEntry", lang) as string}</button>
    </form>
  );
}

function TalentCard({ entry, lang, role }: { entry: Entry; lang: Lang; role: Role }) {
  const visMeta = VIS_META[entry.visibility];
  const statColor = STATUS_COLORS[entry.status] || STATUS_COLORS.available;
  const when = new Date(entry.createdAt).toLocaleString(lang === "ja" ? "ja-JP" : "en-US");

  return (
    <div className="bg-[var(--card)] border border-[var(--border)] hover:border-neutral-600/50 rounded-xl p-4 transition desktop-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            {/* Status badge */}
            <span className={`inline-flex items-center gap-1.5 text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full ${statColor.bg} ${statColor.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${statColor.dot}`} /> {t(entry.status, lang) as string}
            </span>
            {/* Visibility badge */}
            <span className={`inline-flex items-center gap-1.5 text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full ring-1 ${visMeta.ring} ${visMeta.bg} ${visMeta.text}`}>
              {t(entry.visibility, lang) as string}
            </span>
            {entry.category && <span className="text-[9px] uppercase tracking-wider text-neutral-600 px-1.5 py-0.5 rounded bg-neutral-800/50">{entry.category}</span>}
          </div>

          <div className="flex items-baseline gap-2">
            <h3 className="font-semibold text-sm text-neutral-100">{entry.name}</h3>
            {entry.stageName && <span className="text-xs text-indigo-400">{entry.stageName}</span>}
            {entry.age && <span className="text-[10px] text-neutral-600">{entry.age}{lang === "ja" ? "歳" : "y/o"}</span>}
            {entry.gender && <span className="text-[10px] text-neutral-600">{entry.gender}</span>}
          </div>
          <div className="text-[11px] text-neutral-500 mt-0.5">{entry.company}</div>
        </div>
        <div className="text-[10px] text-neutral-600 whitespace-nowrap">{when}</div>
      </div>

      {entry.currentProject && (
        <div className="mt-2 px-2.5 py-1.5 bg-neutral-800/40 border border-[var(--border)] rounded-lg text-xs text-neutral-300">
          <span className="text-neutral-500">{t("currentProject", lang) as string}:</span> {entry.currentProject}
        </div>
      )}

      {entry.skills && entry.skills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {entry.skills.map((s) => (
            <span key={s} className="text-[10px] bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-500/20">{s}</span>
          ))}
        </div>
      )}

      {entry.fields && Object.keys(entry.fields).length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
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

function SidebarBtn({ icon, label, active, collapsed, onClick }: { icon: string; label: string; active: boolean; collapsed: boolean; onClick: () => void }) {
  const icons: Record<string, string> = {
    people: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 7a4 4 0 100-8 4 4 0 000 8zm14 14v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
    film: "M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z",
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
    blue: "from-blue-500/10 to-transparent border-blue-500/20 text-blue-300",
    amber: "from-amber-500/10 to-transparent border-amber-500/20 text-amber-300",
    rose: "from-rose-500/10 to-transparent border-rose-500/20 text-rose-300",
    purple: "from-purple-500/10 to-transparent border-purple-500/20 text-purple-300",
  };
  const textColor = colors[color]?.split(" ").pop() || "text-neutral-300";
  return (
    <div className={`bg-gradient-to-br ${colors[color]} border rounded-xl p-4`}>
      <div className="text-[10px] uppercase tracking-wider text-neutral-400 mb-1">{label}</div>
      <div className={`text-2xl font-semibold ${textColor}`}>{value}</div>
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
