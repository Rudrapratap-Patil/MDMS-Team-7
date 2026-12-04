import { useContext, useEffect, useState } from "react";
import {
  Activity,
  CreditCard,
  Gauge,
  MapPin,
  AlertTriangle,
  Zap,
  ArrowUpRight,
  Download,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AuthContext } from "../features/auth/session";
import { useRows } from "../features/workspace/data";
import {
  periodBounds,
  groupUsage,
  type Period,
} from "../features/workspace/usage";
import ZoneMap from "../features/workspace/ZoneMap";
import { api } from "../services/api";
import type { Alert, Bill, Meter, User, Zone } from "../types";
import { PageHeader, StatCard } from "../components/UI";
export default function Dashboard({
  role,
}: {
  role: "user" | "zone" | "enterprise";
}) {
  const [data, setData] = useState<{
    zones: Zone[];
    users: User[];
    meters: Meter[];
    bills: Bill[];
    alerts: Alert[];
  }>({ zones: [], users: [], meters: [], bills: [], alerts: [] });
  const [period, setPeriod] = useState<Period>("Week"),
    [error, setError] = useState("");
  useEffect(() => {
    Promise.all([
      api.zones(),
      api.users(),
      api.meters(),
      api.bills(),
      api.alerts(),
    ])
      .then(([zones, users, meters, bills, alerts]) =>
        setData({ zones, users, meters, bills, alerts }),
      )
      .catch(() =>
        setError("Could not load data. Start JSON Server on port 3000."),
      );
  }, []);
  const account = useContext(AuthContext)!;
  const zone = data.zones.find((z) => z.id === account.zoneId),
    myMeters = data.meters,
    myBills = data.bills
      .filter((b) => b.userId === account.id)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const critical = data.alerts.filter((a) => a.severity === "Critical");
  const today = new Date().toISOString().slice(0, 10),
    { start, end } = periodBounds(today, period);
  const previousDate = new Date(+start - 1).toISOString().slice(0, 10);
  const previous = periodBounds(previousDate, period);
  const readings = useRows(
    "/readings",
    new URLSearchParams({
      timestamp_gte: previous.start.toISOString(),
      timestamp_lte: new Date(+end - 1).toISOString(),
    }).toString(),
  );
  const samples = readings.rows.map((r) => ({
    timestamp: r.timestamp,
    consumption: r.consumption,
  }));
  const previousPoints = groupUsage(samples, previousDate, period);
  const graph = groupUsage(samples, today, period).map((v, i) => ({
    label: v.date,
    current: v.consumption,
    previous: previousPoints[i].consumption,
  }));
  const totals = new Map<string, number>();
  for (const r of readings.rows) {
    if (String(r.timestamp) >= start.toISOString()) {
      const id = String(r.zoneId);
      totals.set(id, (totals.get(id) || 0) + Number(r.consumption));
    }
  }
  const kwh = graph.reduce((sum, p) => sum + p.current, 0);
  const unpaid = myBills.filter((b) => b.status !== "Paid");
  const latestPaid = myBills.find((b) => b.status === "Paid");
  const heading =
    role === "user"
      ? "Your energy at a glance"
      : role === "zone"
        ? "Zone operations overview"
        : "Enterprise overview";
  return (
    <>
      <PageHeader
        title={heading}
        subtitle="Here’s what’s happening across your energy network today."
      >
        <span className="sync-label">● Live demo data · JSON Server</span>
      </PageHeader>
      {error && <div className="error-banner">{error}</div>}
      {role === "user" ? (
        <>
          <div className="welcome-banner">
            <div>
              <span className="eyebrow">WELCOME, {account.name}</span>
              <h2>Take control of your energy.</h2>
              <p>
                {zone?.name} · {myMeters.map((m) => m.id).join(", ")}
              </p>
            </div>
            <div className="welcome-mark">
              <Zap size={36} />
            </div>
          </div>
          <div className="stats-grid">
            <StatCard
              label="Current consumption"
              value={kwh.toFixed(1) + " kWh"}
              hint={period}
              icon={<Gauge />}
            />
            <StatCard
              label="Latest bill"
              value={`₹${myBills[0]?.amount ?? 0}`}
              hint={myBills[0]?.dueDate}
              icon={<CreditCard />}
            />
            <StatCard
              label="Outstanding balance"
              value={"₹" + unpaid.reduce((sum, b) => sum + b.amount, 0)}
              hint={unpaid.length + " unpaid bills"}
              icon={<Activity />}
            />
            <StatCard
              label="Last payment"
              value={latestPaid ? "₹" + latestPaid.amount : "—"}
              hint="Latest paid bill"
              icon={<Zap />}
            />
          </div>
        </>
      ) : (
        <div className="stats-grid">
          {(role === "zone"
            ? [
                {
                  label: "Active meters",
                  value: myMeters.filter((m) => m.status === "Active").length,
                  hint: zone?.name || "Zone",
                  icon: <Gauge />,
                },
                {
                  label: "Average usage",
                  value:
                    (
                      kwh /
                      Math.max(
                        1,
                        data.users.filter((u) => u.role === "customer").length,
                      )
                    ).toFixed(1) + " kWh",
                  hint: "Per customer · " + period,
                  icon: <Activity />,
                },
                {
                  label: "Pending alerts",
                  value: data.alerts.filter((a) => a.status === "Open").length,
                  hint: "Needs attention",
                  icon: <AlertTriangle />,
                },
              ]
            : [
                {
                  label: "Total zones",
                  value: data.zones.length,
                  hint: "Across the network",
                  icon: <MapPin />,
                },
                {
                  label: "Total meters",
                  value: data.meters.length,
                  hint: "Registered devices",
                  icon: <Gauge />,
                },
                {
                  label: "Critical alerts",
                  value: critical.length,
                  hint: "Across all zones",
                  icon: <AlertTriangle />,
                },
              ]
          ).map((x) => (
            <StatCard key={x.label} {...x} />
          ))}
        </div>
      )}
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>
                {role === "enterprise"
                  ? "Consumption by zone"
                  : "Consumption overview"}
              </h3>
              <p>Compare energy usage over time</p>
            </div>
            <div className="segmented">
              {["Day", "Week", "Month", "Year"].map((x) => (
                <button
                  className={period === x ? "selected" : ""}
                  onClick={() => setPeriod(x as Period)}
                  key={x}
                >
                  {x}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={290}>
            {role === "enterprise" ? (
              <BarChart
                data={data.zones.map((z) => ({
                  name: z.name,
                  usage: Number((totals.get(z.id) || 0).toFixed(2)),
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="usage" fill="#5965e8" radius={[6, 6, 0, 0]} />
              </BarChart>
            ) : (
              <LineChart data={graph}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="current"
                  name="Current"
                  stroke="#5965e8"
                  strokeWidth={3}
                />
                <Line
                  type="monotone"
                  dataKey="previous"
                  name="Previous"
                  stroke="#16a68a"
                  strokeWidth={2}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </section>
        <section className="panel quick-panel">
          <div className="panel-head">
            <div>
              <h3>Quick actions</h3>
              <p>Common tasks at your fingertips</p>
            </div>
          </div>
          {(role === "user"
            ? [
                ["View bill history", "/user/bills"],
                ["Detailed meter usage", "/user/meter-data"],
                ["Manage notifications", "/user/alerts"],
              ]
            : role === "zone"
              ? [
                  ["Manage meters", "/zone/meters"],
                  ["View customers", "/zone/users"],
                  ["Review alerts", "/zone/alerts"],
                ]
              : [
                  ["Manage zones", "/enterprise/zones"],
                  ["View all meters", "/enterprise/meters"],
                  ["Audit activity", "/enterprise/audit-logs"],
                ]
          ).map(([label, path]) => (
            <a className="quick-link" href={path} key={path}>
              {label}
              <ArrowUpRight size={17} />
            </a>
          ))}
          <button className="secondary-btn" onClick={() => window.print()}>
            <Download size={16} /> Export / Print view
          </button>
        </section>
      </div>
      {role === "enterprise" && <ZoneMap />}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>
              {role === "enterprise"
                ? "Recent critical alerts"
                : "Recent activity & alerts"}
            </h3>
            <p>Latest updates from your network</p>
          </div>
        </div>
        <div className="alert-list">
          {(role === "enterprise" ? critical : data.alerts)
            .slice(0, 5)
            .map((a) => (
              <div className="alert-row" key={a.id}>
                <span className="alert-symbol">
                  <AlertTriangle size={17} />
                </span>
                <div>
                  <b>{a.title}</b>
                  <small>
                    {a.meterId} · {a.createdAt.slice(0, 10)}
                  </small>
                </div>
                <span className={`pill ${a.severity.toLowerCase()}`}>
                  {a.severity}
                </span>
              </div>
            ))}
        </div>
      </section>
    </>
  );
}
