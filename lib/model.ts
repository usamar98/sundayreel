import type { Asset, Draft } from "./timeline";
import type { Attribution } from "./measurement";
import type { Tier,Terms,Currency,Market } from "./catalog";
export type Job = {
  director?: { seconds: number; started?: number };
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
  catalog?: "original" | "2026" | "cinema" | "cinema-v2";
  terms?: Terms;
  market?: Market;
  currency?: Currency;
  funded?: number;
  finishWithAI?: boolean;
  status: "pending" | "failed" | "paid" | "refunded" | "expired" | "test";
  created: number;
  approval: Draft;
  event: string;
  session?: string;
  intent?: string;
  paid?: number;
  delivered?: number;
  measured?:boolean;
  metaSent?: boolean;
  metaNext?:number;
  pixelClaimed?:number;
};
export type Contribution = {
  id: string;
  text: string;
  photo?: string;
  voice?: string;
  clip?: string;
  chapter?: string;
  late?: boolean;
  epilogue?: boolean;
  giftJob?: string;
  submission?: string;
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
  recipient?: string;
  closing?: string;
  cover?: string;
  share?: boolean;
  due?: number;
  chapters?: string[];
  claims?: {chapter:string; actor:string; until:number}[];
  funding?: boolean;
};
export type Fund = {
  id: string;
  amount: number;
  currency: string;
  state: "pending" | "cleared" | "refunded" | "cancelled";
  at: number;
};
export type Ticket = {
  id: string;
  asset: string;
  session: string;
  actor?: string;
  clip?: boolean;
  expires: number;
  bytes: number;
};
export type MotionJob = {
  model?: import("./film-ai").MotionModel;
  id: string;
  scene: string;
  photo: string;
  created: number;
  status: "queued" | "running" | "failed" | "ready";
  lease: number;
  claim?: string;
  request?: string;
  asset?: string;
};
export type Project = {
  adminTest?: boolean;
  adminAI?: boolean;
  readingAttempts?: number;
  readingClaims?: { key: string; attempt: string; until: number }[];
  motions?: MotionJob[];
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
  funds?: Fund[];
  jobs: Job[];
  orders: Order[];
  tickets: Ticket[];
  consent: boolean;
  journey?:string;
  attribution?:Attribution;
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
  | "funds"
  | "demo"
  | "rights"
> & {
  adminTest?: boolean;
  adminAI?: boolean;
  adminAIAvailable?: boolean;
  filmVoice?: boolean;
  director?: boolean;
  offerDirector?: boolean;
  offerFilmAI?: boolean;
  motionModels?: ("minimax" | "muse")[];
  local: boolean;
  ai: boolean;
  narrator: boolean;
  readings?: import("./voiceover").Reading[];
  motionEnabled: boolean;
  motions: Pick<MotionJob, "id" | "scene" | "photo" | "status" | "asset" | "model">[];
  fundingEnabled: boolean;
  funded: number;
  hasFunding: boolean;
  colorization: boolean;
  canUndo: boolean;
  jobs: (Omit<Job, "snapshot" | "attemptId"> & { burn: boolean; coverOptions?:string[]; deliveryRecipient?:string })[];
  orders: Omit<Order, "approval" | "session" | "intent" | "event"|"metaNext"|"pixelClaimed"|"measured">[];
  grants: (Omit<Grant, "hash" | "pin">&{protectedByPin:boolean})[];
  hash: string;
  openingHash: string;
};
export type Session = {
  verifiedAdmin?: string;
  pid: string;
  epoch: number;
  until: number;
  scope: "owner" | "gift" | "invite";
  grant?: string;
  actor?: string;
};
export type EventRow = {
  device?: "mobile" | "desktop";
  journey?:string;
  attribution?:Attribution;
  currency?:string;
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
