import type { ErpDatabase } from "./types";

/** Money still owed by each buyer, aged from the sale date. */
export function receivablesAgeing(db: ErpDatabase, today: string) {
  const rows = new Map<string, { name: string; d30: number; d60: number; older: number; total: number }>();
  for (const r of db.revenues) {
    const due = r.amount - (r.amountReceived || 0);
    if (due <= 0) continue;
    const row = rows.get(r.buyerId) ?? { name: r.buyerNameSnapshot, d30: 0, d60: 0, older: 0, total: 0 };
    const age = Math.floor((Date.parse(today) - Date.parse(r.date)) / 86400000);
    row[age <= 30 ? "d30" : age <= 60 ? "d60" : "older"] += due;
    row.total += due;
    rows.set(r.buyerId, row);
  }
  return [...rows.values()].sort((a, b) => b.total - a.total);
}

/** Profit per acre by cultivation cycle's block or crop, for records dated from..to. Monthly salaries and unlinked records are excluded. */
export function profitPerAcre(db: ErpDatabase, by: "block" | "crop", from: string, to: string) {
  const rows = new Map<string, { name: string; acres: number; profit: number }>();
  const byCycle = new Map<string, string>();
  for (const c of db.cultivationCycles) {
    const key = by === "crop" ? c.cropId : c.blockId;
    if (!key) continue;
    byCycle.set(c.id, key);
    const row = rows.get(key) ?? { name: by === "crop" ? c.cropNameSnapshot : c.blockNameSnapshot, acres: 0, profit: 0 };
    // Cycles that overlap the period; a block reused by successive cycles counts its land once.
    const end = c.actualHarvestDate || to;
    if (c.plantingDate <= to && end >= from) row.acres = by === "block" ? Math.max(row.acres, c.areaAcres || 0) : row.acres + (c.areaAcres || 0);
    rows.set(key, row);
  }
  const add = (date: string, amount: number, cropId: string, cycleId?: string) => {
    const key = by === "crop" ? cropId : cycleId && byCycle.get(cycleId);
    const row = key ? rows.get(key) : undefined;
    if (row && date >= from && date <= to) row.profit += amount;
  };
  db.revenues.forEach((r) => add(r.date, r.amount, r.cropId, r.cycleId));
  db.expenses.forEach((e) => add(e.date, -e.amount, e.cropId, e.cycleId));
  // Attendance carries a crop but no cycle, so wages can only be assigned by crop.
  if (by === "crop") db.attendance.forEach((a) => add(a.date, -a.lockedWage, a.cropId));
  return [...rows.values()]
    .filter((r) => r.acres > 0)
    .map((r) => ({ ...r, perAcre: r.profit / r.acres }))
    .sort((a, b) => b.perAcre - a.perAcre);
}

/** Monthly run-rate from the last 90 days, used as a simple forecast. Salaries come from active monthly employees. */
export function cashFlowForecast(db: ErpDatabase, today: string) {
  const from = new Date(Date.parse(today) - 89 * 86400000).toISOString().slice(0, 10);
  const recent = (r: { date: string }) => r.date >= from && r.date <= today;
  const sum = (values: number[]) => values.reduce((a, b) => a + (b || 0), 0);
  const income = sum(db.revenues.filter(recent).map((r) => r.amount)) / 3;
  const expenses = sum(db.expenses.filter(recent).map((e) => e.amount)) / 3;
  const wages = sum(db.attendance.filter(recent).map((a) => a.lockedWage)) / 3;
  const salaries = sum(db.employees.filter((e) => e.active && e.payType === "monthly").map((e) => e.monthlySalary ?? 0));
  return { income, expenses, wages, salaries, net: income - expenses - wages - salaries };
}
