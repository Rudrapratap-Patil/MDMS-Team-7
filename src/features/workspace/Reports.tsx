import { useContext, useState } from "react";
import { AuthContext } from "../auth/session";
import { useRows, downloadCsv } from "./data";
import Analytics from "./Analytics";

export default function Reports() {
  const user = useContext(AuthContext)!;
  const [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [selected, setSelected] = useState<string[]>([]);
  const scope = new URLSearchParams();
  if (user.area === "zone") scope.set("zoneId", String(user.zoneId));
  const meters = useRows("/meters", scope.toString());
  if (start) scope.set("timestamp_gte", start);
  if (end) scope.set("timestamp_lte", end + "T23:59:59.999Z");
  for (const id of selected) scope.append("meterId", id);
  const invalid = Boolean(start && end && start > end);
  const readings = useRows(invalid ? "" : "/readings", scope.toString());
  const totals = new Map<string, number>();
  for (const row of readings.rows) {
    const id = String(row.meterId);
    totals.set(id, (totals.get(id) || 0) + Number(row.consumption));
  }
  const summary = Array.from(totals, ([meterId, kWh]) => ({
    meterId,
    kWh: Number(kWh.toFixed(2)),
  }));
  return (
    <>
      <Analytics title="Reports and analytics" />
      <section className="panel md-stack">
        <h2>Generate meter report</h2>
        <label>
          Start date{" "}
          <input
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </label>
        <label>
          End date{" "}
          <input
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </label>
        <label>
          Meters (leave empty for all){" "}
          <select
            multiple
            value={selected}
            onChange={(e) =>
              setSelected([...e.target.selectedOptions].map((o) => o.value))
            }
          >
            {meters.rows.map((m) => (
              <option key={m.id} value={m.id}>
                {m.meterNumber}
              </option>
            ))}
          </select>
        </label>
        {invalid && <p role="alert">End date must follow start date.</p>}
        {readings.error && <p role="alert">{readings.error}</p>}
        <button
          disabled={!summary.length || invalid}
          onClick={() => downloadCsv("Meter report", summary)}
        >
          Download report CSV
        </button>
        <table>
          <thead>
            <tr>
              <th>Meter</th>
              <th>Consumption (kWh)</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((row) => (
              <tr key={row.meterId}>
                <td>{row.meterId}</td>
                <td>{row.kWh}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
