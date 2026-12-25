import { ErpDatabase } from "./types";
import { formatINR } from "./engine";
import { localIso } from "./dates";
import { todaySummary } from "./today";

type Target = "payroll" | "crops" | "backup";

export function TodayPanel({ db, language, onOpen }: { db: ErpDatabase; language: "en" | "ta"; onOpen: (t: Target) => void }) {
  const s = todaySummary(db, localIso(), new Date());
  const L = (en: string, ta: string) => (language === "ta" ? ta : en);
  const rows: [Target, string, string][] = [
    ["payroll", L("Attendance not marked today", "இன்று வருகை பதியாதவர்கள்"), String(s.unmarked)],
    ["payroll", L("Unpaid wages (before deductions)", "வழங்க வேண்டிய கூலி (பிடித்தத்திற்கு முன்)"), formatINR(s.unpaidWages)],
    ["crops", L("Fertiliser due in 7 days or overdue", "7 நாட்களுக்குள் / தாமதமான உரம்"), String(s.fertDue)],
    ["crops", L("Irrigation due", "பாசனம் செய்ய வேண்டியவை"), String(s.irrigationDue)],
    ["backup", L("Days since last backup", "கடைசி காப்புப்பிரதி (நாட்கள்)"), s.backupAge === null ? L("Never", "இல்லை") : String(s.backupAge)],
  ];
  return (
    <section className="card">
      <h2 className="card-title">{L("Today", "இன்று")}</h2>
      {rows.map(([to, label, value]) => (
        <button type="button" key={label} className="today-row" onClick={() => onOpen(to)}>
          <span>{label}</span><strong>{value}</strong>
        </button>
      ))}
    </section>
  );
}
