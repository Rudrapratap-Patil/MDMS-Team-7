import { useContext, useEffect, useState } from "react";
import { AuthContext, message } from "../auth/session";
import { useRows } from "./data";
import Analytics from "./Analytics";
import API from "../../services/http";

interface ConsumptionReport {
  from: string;
  to: string;
  meterId: number | null;
  meterNumber: string | null;
  totalConsumption: number;
  daily: { date: string; consumptionKwh: number; metersReporting: number }[];
}

export default function Reports() {
  const user = useContext(AuthContext)!;
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [meterId, setMeterId] = useState("");
  const [report, setReport] = useState<ConsumptionReport | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const meters = useRows(
    "/meters",
    user.area === "zone" ? "zoneId=" + user.zoneId : "",
  );
  const invalid = Boolean(start && end && start > end);
  const query = new URLSearchParams();
  if (start) query.set("from", start);
  if (end) query.set("to", end);
  if (meterId) query.set("meterId", meterId);
  if (user.area === "zone") query.set("zoneId", String(user.zoneId));
  const queryString = query.toString();

  useEffect(() => {
    if (invalid) {
      setReport(null);
      return;
    }
    const controller = new AbortController();
    setError("");
    API.get<ConsumptionReport>("/reports/consumption", {
      params: new URLSearchParams(queryString),
      signal: controller.signal,
    })
      .then(({ data }) => setReport(data))
      .catch((cause) => {
        if (!controller.signal.aborted) setError(message(cause));
      });
    return () => controller.abort();
  }, [queryString, invalid]);

  async function download() {
    setBusy(true);
    setError("");
    try {
      const { data } = await API.get<Blob>("/reports/consumption/csv", {
        params: new URLSearchParams(queryString),
        responseType: "blob",
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "consumption-report.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Analytics title="Reports and analytics" />
      <section className="panel md-stack">
        <h2>Generate consumption report</h2>
        <label>
          Start date{" "}
          <input
            type="date"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </label>
        <label>
          End date{" "}
          <input
            type="date"
            value={end}
            onChange={(event) => setEnd(event.target.value)}
          />
        </label>
        <label>
          Meter (leave empty for all){" "}
          <select
            value={meterId}
            onChange={(event) => setMeterId(event.target.value)}
          >
            <option value="">All meters</option>
            {meters.rows.map((meter) => (
              <option key={meter.id} value={meter.id}>
                {meter.meterNumber}
              </option>
            ))}
          </select>
        </label>
        {invalid && <p role="alert">End date must follow start date.</p>}
        {(error || meters.error) && (
          <p role="alert">{error || meters.error}</p>
        )}
        {report && (
          <>
            <p>
              Total consumption: {Number(report.totalConsumption).toFixed(2)}{" "}
              kWh
            </p>
            <button disabled={busy || invalid} onClick={download}>
              Download report CSV
            </button>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Consumption (kWh)</th>
                  <th>Meters reporting</th>
                </tr>
              </thead>
              <tbody>
                {report.daily.map((row) => (
                  <tr key={row.date}>
                    <td>{row.date}</td>
                    <td>{Number(row.consumptionKwh).toFixed(2)}</td>
                    <td>{row.metersReporting}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </>
  );
}
