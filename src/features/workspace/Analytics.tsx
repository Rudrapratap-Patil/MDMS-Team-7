import { useContext, useEffect, useState } from "react";
import { PieChart, Pie, Tooltip, ResponsiveContainer } from "recharts";
import UsageChart from "../zone/components/UsageChart";
import { AuthContext, message } from "../auth/session";
import { periodBounds, type Period } from "./usage";
import ZoneMap from "./ZoneMap";
import API from "../../services/http";

type UsagePoint = { date: string; consumption: number };
type UsageSeries = { points: { label: string; consumptionKwh: number | null }[] };
type UserStatus = {
  joinedInYear: number;
  active: number;
  deactivated: number;
  availableYears: number[];
};

export default function Analytics({
  title,
  map = false,
}: {
  title: string;
  map?: boolean;
}) {
  const user = useContext(AuthContext)!;
  const [period, setPeriod] = useState<Period>("Week");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [usage, setUsage] = useState<UsagePoint[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { start, end } = periodBounds(date, period);
  const from = start.toISOString().slice(0, 10);
  const to = new Date(+end - 1).toISOString().slice(0, 10);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const load = async () => {
      if (user.area === "user") {
        const { data: meters } = await API.get<
          { id: number; number: string }[]
        >("/me/meters", { signal: controller.signal });
        if (!meters.length) {
          setUsage([]);
          return;
        }
        const meter = meters[0];
        const { data } = await API.get<{
          current: UsageSeries;
        }>(`/meters/${meter.id}/usage`, {
          params: {
            period: period.toLowerCase(),
            asOf: date,
            from,
            to,
          },
          signal: controller.signal,
        });
        setUsage(
          data.current.points.map((point) => ({
            date: point.label,
            consumption: Number(point.consumptionKwh ?? 0),
          })),
        );
        return;
      }

      const { data } = await API.get<{
        series: UsageSeries["points"];
      }>("/reports/consumption", {
        params: {
          from,
          to,
          period: period.toLowerCase(),
          ...(user.area === "zone" ? { zoneId: user.zoneId } : {}),
        },
        signal: controller.signal,
      });
      setUsage(
        data.series.map((point) => ({
          date: point.label,
          consumption: Number(point.consumptionKwh ?? 0),
        })),
      );
    };

    load()
      .catch((cause) => {
        if (!controller.signal.aborted) setError(message(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [user.area, user.zoneId, period, date, from, to]);

  return (
    <div className="md-stack">
      <h1>{title}</h1>
      <div className="md-actions">
        <label>
          Period{" "}
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value as Period)}
          >
            {["Day", "Week", "Month", "Year"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Date (UTC){" "}
          <input
            type="date"
            value={date}
            onChange={(event) => {
              if (event.target.value) setDate(event.target.value);
            }}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <p>Loading usage data…</p>
      ) : (
        <UsageChart title="Electricity consumption" usage={usage} />
      )}
      {map && <ZoneMap />}
      {user.area === "enterprise" && <UsersByYear />}
    </div>
  );
}

export function UsersByYear() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [status, setStatus] = useState<UserStatus | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    API.get<{ userStatus: UserStatus }>("/reports/enterprise", {
      params: { year },
      signal: controller.signal,
    })
      .then(({ data }) => setStatus(data.userStatus))
      .catch((cause) => {
        if (!controller.signal.aborted) setError(message(cause));
      });
    return () => controller.abort();
  }, [year]);

  const values = [
    { name: "Active", value: status?.active ?? 0, fill: "#19795b" },
    { name: "Deactivated", value: status?.deactivated ?? 0, fill: "#aa4c41" },
  ];
  return (
    <section className="md-panel">
      <h2>User status at year end</h2>
      <label>
        Year{" "}
        <input
          type="number"
          value={year}
          min={1900}
          max={9998}
          onChange={(event) => setYear(Number(event.target.value))}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {status && (
        <>
          <p>Joined: {status.joinedInYear} · Active: {status.active} · Deactivated: {status.deactivated}</p>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={values} dataKey="value" nameKey="name" innerRadius={40} outerRadius={72} />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </>
      )}
    </section>
  );
}
