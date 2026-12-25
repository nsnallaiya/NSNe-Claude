import { useState } from "react";
import { ErpDatabase } from "./types";
import { formatINR } from "./engine";
import { localIso } from "./dates";
import { cashFlowForecast, profitPerAcre, receivablesAgeing } from "./money";

export function MoneyPanel({ db, language }: { db: ErpDatabase; language: "en" | "ta" }) {
  const today = localIso();
  const [from, setFrom] = useState(`${Number(today.slice(0, 4)) - (today.slice(5) < "04-01" ? 1 : 0)}-04-01`);
  const L = (en: string, ta: string) => (language === "ta" ? ta : en);
  const table = (title: string, head: string[], rows: string[][]) => (
    <section className="card" style={{ overflowX: "auto" }}>
      <h2 className="card-title">{title}</h2>
      {rows.length === 0 ? <p className="muted">{L("No records", "பதிவுகள் இல்லை")}</p> : (
        <table style={{ width: "100%" }}>
          <thead><tr>{head.map((h) => <th key={h} align="left">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      )}
    </section>
  );
  const acreTable = (by: "crop" | "block", title: string) =>
    table(title, [L("Name", "பெயர்"), L("Acres", "ஏக்கர்"), L("Profit", "லாபம்"), L("Per acre", "ஏக்கருக்கு")],
      profitPerAcre(db, by, from, today).map((r) => [r.name, r.acres.toFixed(2), formatINR(r.profit), formatINR(r.perAcre)]));
  const c = cashFlowForecast(db, today);
  return (
    <>
      {table(L("Expected cash flow per month (last 90 days’ average)", "மாத எதிர்பார்ப்பு (கடந்த 90 நாள் சராசரி)"), [L("Item", "விவரம்"), L("Per month", "மாதத்திற்கு")], [
        [L("Sales", "விற்பனை"), formatINR(c.income)], [L("Farm expenses", "பண்ணைச் செலவு"), formatINR(c.expenses)],
        [L("Daily wages", "தினக்கூலி"), formatINR(c.wages)], [L("Monthly salaries", "மாதச் சம்பளம்"), formatINR(c.salaries)], [L("Net", "நிகரம்"), formatINR(c.net)],
      ])}
      <label className="card">{L("Profit from date", "லாபக் கணக்கு தொடக்கத் தேதி")} <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      {acreTable("crop", L("Crop profit per acre (excl. monthly salaries)", "பயிர் வாரி ஏக்கர் லாபம் (மாதச் சம்பளம் தவிர)"))}
      {acreTable("block", L("Block profit per acre (before wages)", "பிளாக் வாரி ஏக்கர் லாபம் (கூலிக்கு முன்)"))}
      {table(L("Buyer dues by age (days)", "வியாபாரி நிலுவை (நாட்கள்)"), [L("Buyer", "வியாபாரி"), "0–30", "31–60", "60+", L("Total", "மொத்தம்")],
        receivablesAgeing(db, today).map((r) => [r.name, formatINR(r.d30), formatINR(r.d60), formatINR(r.older), formatINR(r.total)]))}
    </>
  );
}
