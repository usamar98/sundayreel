import type { Asset, Draft } from "./timeline";
import type { Tier } from "./catalog";
export type Job = {
  id: string;
  hash: string;
  kind: "opening" | "proof" | "final";
  status: "queued" | "running" | "ready" | "failed" | "cancelled";
  attempts: number;
  done: number;
  total: number;
  lease: number;
  output?: string;
  vertical?: string;
  vtt?: string;
  order?: string;
  reviewedAt?: number;
  snapshot: Draft;
  created: number;
  attemptId?: string;
};
export type Order = {
  id: string;
  hash: string;
  amount: number;
  tier: Tier;
  status: "pending" | "failed" | "paid" | "refunded" | "expired";
  created: number;
  approval: Draft;
  event: string;
  session?: string;
  intent?: string;
  paid?: number;
  delivered?: number;
  metaSent?: boolean;
};
export type Contribution = {
  id: string;
  text: string;
  photo?: string;
  voice?: string;
  kind: "memory" | "thanks";
  state: "pending" | "approved" | "bonus";
  at: number;
};
export type Grant = {
  hash: string;
  kind: "gift" | "invite";
  expires: number;
  pin?: string;
  release: number;
  message: string;
  download: boolean;
  job?: string;
  played?: number;
};
export type Ticket = {
  id: string;
  asset: string;
  session: string;
  expires: number;
  bytes: number;
};
export type Project = {
  id: string;
  created: number;
  expires: number;
  email?: string;
  user?: string;
  epoch: number;
  revision: number;
  assets: Asset[];
  draft: Draft;
  history: Draft[];
  kept: boolean;
  previewed?: number;
  grants: Grant[];
  queue: Contribution[];
  jobs: Job[];
  orders: Order[];
  tickets: Ticket[];
  consent: boolean;
  campaign: string;
  demo: boolean;
  rights?: number;
  aiCount: number;
};
export type Studio = Pick<
  Project,
  | "id"
  | "created"
  | "expires"
  | "email"
  | "revision"
  | "assets"
  | "draft"
  | "kept"
  | "queue"
  | "demo"
  | "rights"
> & {
  local: boolean;
  ai: boolean;
  narrator: boolean;
  canUndo: boolean;
  jobs: (Omit<Job, "snapshot" | "attemptId"> & { burn: boolean })[];
  orders: Omit<Order, "approval" | "session" | "intent" | "event">[];
  grants: Omit<Grant, "hash" | "pin">[];
  hash: string;
  openingHash: string;
};
export type Session = {
  pid: string;
  epoch: number;
  until: number;
  scope: "owner" | "gift" | "invite";
  grant?: string;
};
export type EventRow = {
  event: string;
  at: number;
  scope: string;
  campaign: string;
  ms?: number;
  path?: string;
  value?: number;
};
export type Usage = {
  kind: string;
  at: number;
  scope: string;
  campaign: string;
  quantity: number;
  unit: string;
  price: number | null;
  cost: number | null;
  retry?: number;
};
