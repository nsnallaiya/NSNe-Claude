import { useState } from "react";
import { ErpDatabase, CultivationCycle } from "./types";
import { uid } from "./engine";
import { localIso } from "./dates";
import { nextIrrigation } from "./irrigation";

type Props = { db: ErpDatabase; language: "en" | "ta"; onSave: (next: ErpDatabase) => void };

export function IrrigationPanel({ db, language, onSave }: Props) {
  const L = (en: string, ta: string) => (language === "ta" ? ta : en);
  const blank = { cropId: "", blockId: "", area: "", sown: localIso(), mode: "none", every: "", days: "" };
  const [f, setF] = useState(blank);
  const [error, setError] = useState("");
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  function add() {
    const crop = db.crops.find((c) => c.id === f.cropId);
    const block = db.blocks.find((b) => b.id === f.blockId);
    const every = Math.floor(Number(f.every));
    const days = f.days.split(",").map((d) => d.trim()).filter(Boolean).map(Number);
    if (!crop || !block || !(Number(f.area) > 0) || !f.sown) return setError(L("Choose crop, block, acres and sowing date.", "பயிர், பிளாக், ஏக்கர், விதைப்புத் தேதி தேவை."));
    if ((f.mode === "every" && !(every > 0)) || (f.mode === "sowing" && (!days.length || days.some((d) => !Number.isInteger(d) || d < 0))))
      return setError(L("Check the irrigation days.", "பாசன நாட்களைச் சரிபார்க்கவும்."));
    const cycle: CultivationCycle = {
      id: uid("cycle"), cropId: crop.id, cropNameSnapshot: crop.name, variety: "", cycleName: `${crop.name} ${f.sown}`,
      blockId: block.id, blockNameSnapshot: block.name, areaAcres: Number(f.area), plantingDate: f.sown, plantingDetails: "",
      yieldUnit: "kg", currentStage: "", status: "active" as CultivationCycle["status"], notes: "",
      irrigation: f.mode === "every" ? { everyDays: every } : f.mode === "sowing" ? { sowingDays: days } : undefined,
    };
    onSave({ ...db, cultivationCycles: [...db.cultivationCycles, cycle] });
    setF(blank);
    setError("");
  }

  const done = (id: string) =>
    onSave({ ...db, cultivationCycles: db.cultivationCycles.map((c) => (c.id === id && c.irrigation ? { ...c, irrigation: { ...c.irrigation, lastDone: localIso() } } : c)) });

  return (
    <section className="card">
      <h2 className="card-title">{L("Crop cycles and irrigation", "பயிர் சுழற்சி & பாசனம்")}</h2>
      <div style={{ display: "grid", gap: 8 }}>
        <label>{L("Crop", "பயிர்")}<select value={f.cropId} onChange={set("cropId")}><option value="">—</option>{db.crops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>{L("Block", "பிளாக்")}<select value={f.blockId} onChange={set("blockId")}><option value="">—</option>{db.blocks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label>{L("Acres", "ஏக்கர்")}<input type="number" min="0" step="0.1" value={f.area} onChange={set("area")} /></label>
        <label>{L("Sowing / start date", "விதைப்புத் தேதி")}<input type="date" value={f.sown} onChange={set("sown")} /></label>
        <label>{L("Irrigation plan (optional)", "பாசனத் திட்டம் (விருப்பம்)")}<select value={f.mode} onChange={set("mode")}>
          <option value="none">{L("No plan", "இல்லை")}</option>
          <option value="every">{L("Regular: every N days", "வழக்கமாக: N நாட்களுக்கு ஒருமுறை")}</option>
          <option value="sowing">{L("Days after sowing", "விதைத்த பின் நாட்கள்")}</option>
        </select></label>
        {f.mode === "every" && <label>{L("Every how many days", "எத்தனை நாட்களுக்கு")}<input type="number" min="1" value={f.every} onChange={set("every")} /></label>}
        {f.mode === "sowing" && <label>{L("Days, separated by commas", "நாட்கள் (காற்புள்ளியுடன்)")}<input placeholder="1, 4, 12, 25" value={f.days} onChange={set("days")} /></label>}
        {error && <p role="alert">{error}</p>}
        <button type="button" className="btn-secondary" onClick={add}>{L("Add crop cycle", "சுழற்சி சேர்")}</button>
      </div>
      {db.cultivationCycles.map((c) => {
        const next = nextIrrigation(c);
        return (
          <div className="today-row" key={c.id}>
            <span>{c.cropNameSnapshot} · {c.blockNameSnapshot}<br /><small>{next ? `${L("Next water", "அடுத்த பாசனம்")}: ${next}` : L("No irrigation due", "பாசனம் இல்லை")}</small></span>
            {next && next <= localIso() && <button type="button" className="btn-sm btn-secondary" onClick={() => done(c.id)}>{L("Watered today", "இன்று பாய்ச்சப்பட்டது")}</button>}
          </div>
        );
      })}
    </section>
  );
}
