import type { ErpDatabase } from "./types";

export function todaySummary(db: ErpDatabase, today: string, now: Date) {
  const marked = new Set(db.attendance.filter((a) => a.date === today).map((a) => a.employeeId));
  const limit = new Date(`${today}T00:00:00Z`);
  limit.setUTCDate(limit.getUTCDate() + 7);
  const soon = limit.toISOString().slice(0, 10);
  const last = db.settings.lastBackupAt;
  return {
    unmarked: db.employees.filter((e) => e.active && !marked.has(e.id)).length,
    unpaidWages: db.attendance.filter((a) => !a.settlementId).reduce((sum, a) => sum + (a.lockedWage || 0), 0),
    fertDue: db.fertPlan.filter((f) => !f.doneDate && !/done|complete|cancel|skip/i.test(f.status) && f.plannedDate <= soon).length,
    backupAge: last ? Math.max(0, Math.floor((now.getTime() - new Date(last).getTime()) / 86400000)) : null,
  };
}
