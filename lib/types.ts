export type Visibility = "public" | "internal" | "restricted";
export type Role = "sales" | "manager" | "admin";
export type TalentStatus = "available" | "on-set" | "unavailable" | "on-hold";

export interface Entry {
  id: string;
  name: string;
  stageName?: string;
  age?: number;
  gender?: string;
  status: TalentStatus;
  currentProject?: string;
  company: string;
  category: string;
  skills?: string[];
  fields?: Record<string, string>;
  visibility: Visibility;
  createdAt: number;
  source: "memo" | "audio" | "manual" | "teams";
  owner?: string;
  // legacy compat
  title?: string;
  client?: string;
  industry?: string;
  summary?: string;
}

export interface Proposal {
  id: string;
  projectName: string;
  productionCompany: string;
  type: "film" | "tv" | "commercial" | "event" | "modeling";
  talentAssigned?: string;
  startDate: number;
  endDate?: number;
  outcome: "active" | "completed" | "negotiating";
  // legacy compat
  client?: string;
  industry?: string;
  title?: string;
  date?: number;
}

export const ROLE_ACCESS: Record<Role, Visibility[]> = {
  sales: ["public"],
  manager: ["public", "internal"],
  admin: ["public", "internal", "restricted"],
};

export function canSee(role: Role, v: Visibility) {
  return ROLE_ACCESS[role].includes(v);
}

export const STATUS_META: Record<TalentStatus, { label: string; color: string }> = {
  available: { label: "Available", color: "emerald" },
  "on-set": { label: "On Set", color: "blue" },
  unavailable: { label: "Unavailable", color: "rose" },
  "on-hold": { label: "On Hold", color: "amber" },
};
