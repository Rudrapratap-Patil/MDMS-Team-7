import { lazy, Suspense, useContext, useEffect, useState } from "react";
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
import { Link } from "react-router-dom";
import { AuthContext, message } from "../features/auth/session";
import API from "../services/http";
import { PageHeader, StatCard } from "../components/UI";

type DashboardRole = "user" | "zone" | "enterprise";
type DashboardPoint = { label: string; consumptionKwh: number };
type DashboardAlert = {
  id: number;
  zoneId?: number;
  zoneName?: string;
  message: string;
  timestamp: string;
  severity?: string;
  meterId?: number;
};
type DashboardData = {
  zoneName?: string;
  currentMonthConsumptionKwh?: number;
  currentBill?: { amount: number; dueDate: string; status: string } | null;
  outstandingBalance?: number;
  lastPayment?: { amount: number; paidOn: string | null } | null;
  activeMeters?: number;
  pendingAlerts?: number;
  monthToDateAverageDailyMeterKwh?: number;
  priorMonthAverageDailyMeterKwh?: number;
  totalZones?: number;
  totalMeters?: number;
  criticalAlerts?: number;
  activeUsers?: number;
  consumptionByZone?: {
    zoneId: number;
    zoneName: string;
    averageDailyMeterKwh: number | null;
  }[];
  consumption?: { points: DashboardPoint[] };
  recentAlerts?: DashboardAlert[];
  recentCriticalAlerts?: DashboardAlert[];
  recentNotifications?: {
    id: number;
    type: string;
    message: string;
    timestamp: string;
    isRead: boolean;
  }[];
};

const endpoint: Record<DashboardRole, string> = {
  user: "/dashboard/end-user",
  zone: "/dashboard/zone",
  enterprise: "/dashboard/enterprise",
};
const currencyFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});
const ZoneMap = lazy(() => import("../features/workspace/ZoneMap"));

export default function Dashboard({ role }: { role: DashboardRole }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [period, setPeriod] = useState("week");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const account = useContext(AuthContext)!;

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    setLoading(true);
    API.get<DashboardData>(endpoint[role], {
      params: { period },
      signal: controller.signal,
    })
      .then(({ data: result }) => setData(result))
      .catch((cause) => {
        if (!controller.signal.aborted) setError(message(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [role, period]);

  const heading =
    role === "user"
      ? "Your energy at a glance"
      : role === "zone"
        ? "Zone operations overview"
        : "Enterprise overview";
  const series = data?.consumption?.points ?? [];
  const alerts: DashboardAlert[] =
    role === "enterprise"
      ? (data?.recentCriticalAlerts ?? []).map((alert) => ({
          ...alert,
          severity: "Critical",
        }))
      : role === "zone"
        ? (data?.recentAlerts ?? [])
        : (data?.recentNotifications ?? []).map((notification) => ({
            id: notification.id,
            message: notification.message,
            timestamp: notification.timestamp,
            severity: "Info",
            zoneName: undefined,
            meterId: undefined,
          }));

  return (
    <>
      <PageHeader
        title={heading}
        subtitle="Live, role-scoped data from the MDMS API."
      >
        <span className="sync-label">● Connected to MDMS API</span>
      </PageHeader>
      {error && <div role="alert" className="error-banner">{error}</div>}
      {loading ? (
        <div className="loading panel" role="status">
          Loading dashboard data…
        </div>
      ) : data ? (
        <>
      {role === "user" ? (
        <>
          <div className="welcome-banner">
            <div>
              <span className="eyebrow">WELCOME, {account.name}</span>
              <h2>Take control of your energy.</h2>
              <p>{data?.zoneName ?? "Your assigned zone"}</p>
            </div>
            <div className="welcome-mark">
              <Zap size={36} />
            </div>
          </div>
          <div className="stats-grid">
            <StatCard
              label="Current month consumption"
              value={`${Number(data?.currentMonthConsumptionKwh ?? 0).toFixed(1)} kWh`}
              hint={period}
              icon={<Gauge />}
            />
            <StatCard
              label="Latest bill"
              value={currencyFormat.format(data.currentBill?.amount ?? 0)}
              hint={data?.currentBill?.dueDate}
              icon={<CreditCard />}
            />
            <StatCard
              label="Outstanding balance"
              value={currencyFormat.format(data.outstandingBalance ?? 0)}
              hint="Unpaid bills"
              icon={<Activity />}
            />
            <StatCard
              label="Last payment"
              value={data.lastPayment ? currencyFormat.format(data.lastPayment.amount) : "—"}
              hint={data?.lastPayment?.paidOn ?? "No recent payment"}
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
                  value: data?.activeMeters ?? 0,
                  hint: data?.zoneName ?? "Assigned zone",
                  icon: <Gauge />,
                },
                {
                  label: "Average daily usage",
                  value: `${Number(data?.monthToDateAverageDailyMeterKwh ?? 0).toFixed(1)} kWh`,
                  hint: "Month to date",
                  icon: <Activity />,
                },
                {
                  label: "Pending alerts",
                  value: data?.pendingAlerts ?? 0,
                  hint: "Needs attention",
                  icon: <AlertTriangle />,
                },
              ]
            : [
                {
                  label: "Total zones",
                  value: data?.totalZones ?? 0,
                  hint: "Across the network",
                  icon: <MapPin />,
                },
                {
                  label: "Total meters",
                  value: data?.totalMeters ?? 0,
                  hint: "Registered devices",
                  icon: <Gauge />,
                },
                {
                  label: "Critical alerts",
                  value: data?.criticalAlerts ?? 0,
                  hint: "Across all zones",
                  icon: <AlertTriangle />,
                },
              ]
          ).map((card) => (
            <StatCard key={card.label} {...card} />
          ))}
        </div>
      )}
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <div className="panel-head">
            <div>
              <h3>
                {role === "enterprise"
                  ? "Average daily consumption by zone"
                  : "Consumption overview"}
              </h3>
              <p>Data scoped and aggregated by the backend</p>
            </div>
            <div className="segmented">
              {["day", "week", "month", "year"].map((value) => (
                <button
                  className={period === value ? "selected" : ""}
                  onClick={() => setPeriod(value)}
                  key={value}
                >
                  {value[0].toUpperCase() + value.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={290}>
            {role === "enterprise" ? (
              <BarChart data={data?.consumptionByZone ?? []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="zoneName" />
                <YAxis />
                <Tooltip />
                <Bar
                  dataKey="averageDailyMeterKwh"
                  name="Average daily kWh"
                  fill="#5965e8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            ) : (
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="consumptionKwh"
                  name="Consumption (kWh)"
                  stroke="#5965e8"
                  strokeWidth={3}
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
            <Link className="quick-link" to={path} key={path}>
              {label}
              <ArrowUpRight size={17} />
            </Link>
          ))}
          <button className="secondary-btn" onClick={() => window.print()}>
            <Download size={16} /> Print view
          </button>
        </section>
      </div>
      {role === "enterprise" && (
        <Suspense
          fallback={
            <div className="loading panel" role="status">
              Loading zone map…
            </div>
          }
        >
          <ZoneMap />
        </Suspense>
      )}
      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>{role === "enterprise" ? "Recent critical alerts" : "Recent activity & alerts"}</h3>
            <p>Latest updates returned by the MDMS API</p>
          </div>
        </div>
        <div className="alert-list">
          {alerts.slice(0, 5).map((alert) => (
            <div className="alert-row" key={alert.id}>
              <span className="alert-symbol">
                <AlertTriangle size={17} />
              </span>
              <div>
                <b>{alert.message}</b>
                <small>
                  {alert.zoneName ?? (alert.meterId ? `Meter ${alert.meterId}` : "MDMS")} ·{" "}
                  {alert.timestamp.slice(0, 10)}
                </small>
              </div>
              <span className={`pill ${(alert.severity ?? "info").toLowerCase()}`}>
                {alert.severity ?? "Info"}
              </span>
            </div>
          ))}
          {data && !alerts.length && <p>No recent alerts.</p>}
        </div>
      </section>
        </>
      ) : error ? null : (
        <p className="panel">No dashboard data is available.</p>
      )}
    </>
  );
}
