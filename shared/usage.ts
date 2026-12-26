/** Only numeric readings can leave the Worker. Missing or failed readings stay null. */
export interface UsageSnapshot {
  at: string;
  apiP95Ms: number | null;
  apiRequests: number | null;
  workers: number | null;
  queries: number | null;
  databaseMB: number | null;
  computeHours: number | null;
  transferGB: number | null;
  redisMB: number | null;
  commands: number | null;
  credits: number | null;
  creditLimit: number | null;
}
