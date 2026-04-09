"use client";

import { useEffect, useMemo, useState } from "react";
import { ref, onValue, push, set, remove } from "firebase/database";
import { getFirebase } from "@/lib/firebase";
import { Entry, Proposal, Role, Visibility, canSee } from "@/lib/types";
import { SEED_ENTRIES, SEED_PROPOSALS } from "@/lib/seed";

const VIS_META: Record<Visibility, { label: string; dot: string; ring: string; text: string }> = {
  public: { label: "Public", dot: "bg-emerald-500", ring: "ring-emerald-500/30 bg-emerald-500/10", text: "text-emerald-300" },
  internal: { label: "Internal", dot: "bg-amber-500", ring: "ring-amber-500/30 bg-amber-500/10", text: "text-amber-300" },
  restricted: { label: "Restricted", dot: "bg-rose-500", ring: "ring-rose-500/30 bg-rose-500/10", text: "text-rose-300" },
};

export default function Page() {
  const [role, setRole] = useState<Role>("sales");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [connected, setConnected] = useState(false);
  const [filter, setFilter] = useState("");
  const [showForm, setShowForm] = useState(false);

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
    return () => {
      unsubE();
      unsubP();
    };
  }, []);

  const visible = useMemo(
    () =>
      entries.filter((e) => {
        if (!canSee(role, e.visibility)) return false;
        if (!filter) return true;
        const q = filter.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          e.client.toLowerCase().includes(q) ||
          e.industry.toLowerCase().includes(q)
        );
      }),
    [entries, role, filter]
  );

  const byClient = useMemo(() => {
    const m: Record<string, number> = {};
    proposals.forEach((p) => (m[p.client] = (m[p.client] || 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [proposals]);

  async function seed() {
    const { db } = getFirebase();
    if (!db) return alert("Firebase not configured. Set env vars in .env.local");
    for (const e of SEED_ENTRIES) {
      const r = push(ref(db, "entries"));
      await set(r, e);
    }
    for (const p of SEED_PROPOSALS) {
      const r = push(ref(db, "proposals"));
      await set(r, p);
    }
  }

  async function wipe() {
    const { db } = getFirebase();
    if (!db) return;
    if (!confirm("Wipe all entries and proposals?")) return;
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
    const r = push(ref(db, "entries"));
    await set(r, entry);
    setShowForm(false);
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="border-b border-neutral-800 bg-neutral-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600" />
            <div>
              <h1 className="font-semibold text-lg leading-none">SalesMemory</h1>
              <p className="text-xs text-neutral-400 mt-1">Teams-bot knowledge base · demo</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`text-xs px-2 py-1 rounded-full ring-1 ${connected ? "ring-emerald-500/40 text-emerald-300 bg-emerald-500/10" : "ring-rose-500/40 text-rose-300 bg-rose-500/10"}`}>
              {connected ? "● Live" : "● Not configured"}
            </div>
            <RoleSwitcher role={role} setRole={setRole} />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search by client, industry, title…"
              className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
            />
            <button onClick={() => setShowForm((s) => !s)} className="px-3 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium">
              + New
            </button>
            <button onClick={seed} className="px-3 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 rounded-lg">
              Seed
            </button>
            <button onClick={wipe} className="px-3 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 rounded-lg text-rose-300">
              Wipe
            </button>
          </div>

          {showForm && (
            <form action={addEntry} className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input name="title" required placeholder="Title" className="col-span-2 bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm" />
                <input name="client" required placeholder="Client" className="bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm" />
                <input name="industry" required placeholder="Industry" className="bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm" />
                <textarea name="summary" required placeholder="Summary" className="col-span-2 bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm h-20" />
                <select name="visibility" className="col-span-2 bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm">
                  <option value="public">Public</option>
                  <option value="internal">Internal</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>
              <button className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 rounded font-medium text-sm">Save entry</button>
            </form>
          )}

          <div className="space-y-3">
            {visible.length === 0 && (
              <div className="bg-neutral-900 border border-dashed border-neutral-800 rounded-xl p-10 text-center text-neutral-400 text-sm">
                {entries.length === 0 ? "No entries yet. Click Seed to load demo data." : "No entries visible to this role."}
              </div>
            )}
            {visible.map((e) => (
              <EntryCard key={e.id} entry={e} role={role} />
            ))}
            {entries.length > visible.length && (
              <div className="text-xs text-neutral-500 text-center pt-2">
                {entries.length - visible.length} entr{entries.length - visible.length === 1 ? "y" : "ies"} hidden from “{role}” role
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
            <h3 className="text-sm font-semibold mb-3">Role access</h3>
            <ul className="text-xs text-neutral-400 space-y-1.5">
              <li><span className="text-emerald-300">● Sales</span> → Public only</li>
              <li><span className="text-amber-300">● Manager</span> → Public + Internal</li>
              <li><span className="text-rose-300">● Admin</span> → Everything</li>
            </ul>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4">
            <h3 className="text-sm font-semibold mb-3">Proposal history</h3>
            {byClient.length === 0 ? (
              <p className="text-xs text-neutral-500">No proposals yet.</p>
            ) : (
              <ul className="space-y-2">
                {byClient.map(([client, n]) => (
                  <li key={client} className="flex items-center justify-between text-sm">
                    <span className="text-neutral-300">{client}</span>
                    <span className="text-xs text-neutral-500">{n} proposal{n > 1 ? "s" : ""}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 text-xs text-neutral-400 leading-relaxed">
            <h3 className="text-sm font-semibold mb-2 text-neutral-200">Demo tip</h3>
            Switch roles in the top-right to show how the same data reveals or hides itself based on permission labels.
          </div>
        </aside>
      </main>
    </div>
  );
}

function RoleSwitcher({ role, setRole }: { role: Role; setRole: (r: Role) => void }) {
  const roles: Role[] = ["sales", "manager", "admin"];
  return (
    <div className="flex bg-neutral-900 border border-neutral-800 rounded-lg p-0.5">
      {roles.map((r) => (
        <button
          key={r}
          onClick={() => setRole(r)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition ${
            role === r ? "bg-indigo-600 text-white" : "text-neutral-400 hover:text-neutral-200"
          }`}
        >
          {r}
        </button>
      ))}
    </div>
  );
}

function EntryCard({ entry, role }: { entry: Entry; role: Role }) {
  const meta = VIS_META[entry.visibility];
  const when = new Date(entry.createdAt).toLocaleString();
  return (
    <div className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-xl p-4 transition">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-wide font-semibold px-2 py-0.5 rounded-full ring-1 ${meta.ring} ${meta.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} /> {meta.label}
            </span>
            <span className="text-[10px] uppercase tracking-wide text-neutral-500">{entry.source}</span>
          </div>
          <h3 className="font-semibold text-neutral-100 truncate">{entry.title}</h3>
          <div className="text-xs text-neutral-400 mt-0.5">{entry.client} · {entry.industry}</div>
        </div>
        <div className="text-[10px] text-neutral-500 whitespace-nowrap">{when}</div>
      </div>
      <p className="text-sm text-neutral-300 mt-3 leading-relaxed">{entry.summary}</p>
      {entry.fields && Object.keys(entry.fields).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Object.entries(entry.fields).map(([k, v]) => (
            <span key={k} className="text-[11px] bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded">
              <span className="text-neutral-500">{k}:</span> {v}
            </span>
          ))}
        </div>
      )}
      {entry.owner && <div className="text-[10px] text-neutral-600 mt-3">Captured by {entry.owner} · visible to {role}</div>}
    </div>
  );
}
