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
  const [editId, setEditId] = useState("");
  const [deleteId, setDeleteId] = useState("");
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
    const old = db.cultivationCycles.find((c) => c.id === editId);
    // An edit keeps the cycle's identity, history and watering date; only the form fields change.
    const next = old
      ? { ...old, cropId: cycle.cropId, cropNameSnapshot: cycle.cropNameSnapshot, blockId: cycle.blockId, blockNameSnapshot: cycle.blockNameSnapshot, areaAcres: cycle.areaAcres, plantingDate: cycle.plantingDate, irrigation: cycle.irrigation && { ...cycle.irrigation, lastDone: old.irrigation?.lastDone } }
      : cycle;
    onSave({ ...db, cultivationCycles: old ? db.cultivationCycles.map((c) => (c.id === old.id ? next : c)) : [...db.cultivationCycles, next] });
    setEditId("");
    setF(blank);
    setError("");
  }

  function edit(c: CultivationCycle) {
    const p = c.irrigation;
    setEditId(c.id);
    setError("");
    setF({ cropId: c.cropId, blockId: c.blockId ?? "", area: String(c.areaAcres), sown: c.plantingDate, mode: p?.everyDays ? "every" : p?.sowingDays ? "sowing" : "none", every: String(p?.everyDays ?? ""), days: p?.sowingDays?.join(", ") ?? "" });
  }

  const harvest = (id: string) =>
    onSave({ ...db, cultivationCycles: db.cultivationCycles.map((c) => (c.id === id ? { ...c, status: "harvested" as CultivationCycle["status"], actualHarvestDate: localIso() } : c)) });

  // Cycles with linked money records are kept so reports stay correct.
  const linked = (id: string) => [...db.expenses, ...db.revenues, ...db.cropActivities].some((r) => r.cycleId === id);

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
        <button type="button" className="btn-secondary" onClick={add}>{editId ? L("Save changes", "மாற்றங்களைச் சேமி") : L("Add crop cycle", "சுழற்சி சேர்")}</button>
        {editId && <button type="button" className="btn-sm" onClick={() => { setEditId(""); setF(blank); setError(""); }}>{L("Cancel edit", "ரத்து")}</button>}
      </div>
      {db.cultivationCycles.map((c) => {
        const next = nextIrrigation(c);
        return (
          <div className="today-row" key={c.id}>
            <span>{c.cropNameSnapshot} · {c.blockNameSnapshot}<br /><small>{next ? `${L("Next water", "அடுத்த பாசனம்")}: ${next}` : L("No irrigation due", "பாசனம் இல்லை")}</small></span>
            {next && next <= localIso() && <button type="button" className="btn-sm btn-secondary" onClick={() => done(c.id)}>{L("Watered today", "இன்று பாய்ச்சப்பட்டது")}</button>}
            <span style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              <button type="button" className="btn-sm btn-secondary" onClick={() => edit(c)}>{L("Edit", "திருத்து")}</button>
              {!c.actualHarvestDate && <button type="button" className="btn-sm btn-secondary" onClick={() => harvest(c.id)}>{L("Harvested today", "இன்று அறுவடை")}</button>}
              {!linked(c.id) && <button type="button" className="btn-sm btn-danger" onClick={() => (deleteId === c.id ? onSave({ ...db, cultivationCycles: db.cultivationCycles.filter((x) => x.id !== c.id) }) : setDeleteId(c.id))}>{deleteId === c.id ? L("Tap again to delete", "நீக்க மீண்டும் தட்டவும்") : L("Delete", "நீக்கு")}</button>}
            </span>
          </div>
        );
      })}
    </section>
  );
}
