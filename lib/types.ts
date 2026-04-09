export type Visibility = "public" | "internal" | "restricted";
export type Role = "sales" | "manager" | "admin";

export interface Entry {
  id: string;
  title: string;
  client: string;
  industry: string;
  summary: string;
  fields?: Record<string, string>;
  visibility: Visibility;
  createdAt: number;
  source: "memo" | "audio" | "manual" | "teams";
  owner?: string;
}

export interface Proposal {
  id: string;
  client: string;
  industry: string;
  title: string;
  date: number;
  outcome: "won" | "lost" | "pending";
}

export const ROLE_ACCESS: Record<Role, Visibility[]> = {
  sales: ["public"],
  manager: ["public", "internal"],
  admin: ["public", "internal", "restricted"],
};

export function canSee(role: Role, v: Visibility) {
  return ROLE_ACCESS[role].includes(v);
}
