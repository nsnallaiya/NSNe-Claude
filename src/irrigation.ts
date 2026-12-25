import type { CultivationCycle } from "./types";

const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);

/** Date the next irrigation falls due, or null when there is no plan or the crop is harvested. */
export function nextIrrigation(c: CultivationCycle): string | null {
  const plan = c.irrigation;
  if (!plan || c.actualHarvestDate || (c.status && c.status !== "active")) return null;
  if (plan.everyDays) return plan.lastDone ? addDays(plan.lastDone, plan.everyDays) : c.plantingDate;
  const dates = (plan.sowingDays ?? []).map((d) => addDays(c.plantingDate, d)).sort();
  return dates.find((d) => !plan.lastDone || d > plan.lastDone) ?? null;
}
