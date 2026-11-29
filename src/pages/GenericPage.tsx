import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Plus, Printer, Filter } from "lucide-react";
import { PageHeader, DataTable } from "../components/UI";
import { api } from "../services/api";

type Row = Record<string, unknown>;

const titles: Record<string, string> = {
  bills: "My bills",
  "meter-data": "Meter data",
  alerts: "Alerts & notifications",
  meters: "Meter management",
  users: "User management",
  reports: "Reports & analytics",
  settings: "Settings",
  zones: "Zone management",
  "audit-logs": "Audit logs",
};

export default function GenericPage() {
  const { role = "" } = useParams();
  const loc = useLocation();
  const nav = useNavigate();

  // Fixed: Replaced .at(-1) with .slice(-1)[0]
  const section = loc.pathname.split("/").filter(Boolean).slice(-1)[0] ?? "";

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("All");

  const title = titles[section] ?? "Details";

  useEffect(() => {
    setLoading(true);

    const calls: Record<string, () => Promise<unknown>> = {
      bills: api.bills,
      "meter-data": api.meters,
      alerts: api.alerts,
      meters: api.meters,
      users: api.users,
      reports: api.chartSeries,
      zones: api.zones,
      "audit-logs": api.auditLogs,
      settings: api.settings,
    };

    (calls[section] ?? api.zones)()
      .then((v) => setRows(v as Row[]))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, [section]);

  let filtered = rows;

  if (section === "bills" && filter !== "All") {
    filtered = rows.filter((r) => r.status === filter);
  }

  if (section === "alerts" && filter === "Unread") {
    filtered = rows.filter((r) => r.read === false || r.status === "Open");
  }

  const columns =
    section === "bills"
      ? ["id", "month", "amount", "dueDate", "status"]
      : section === "meters" || section === "meter-data"
        ? ["id", "ownerId", "zoneId", "status", "lastReading", "tariffCategory"]
        : section === "users"
          ? ["id", "name", "email", "role", "zoneId", "status"]
          : section === "alerts"
            ? ["id", "title", "meterId", "severity", "status", "createdAt"]
            : section === "zones"
              ? ["id", "name", "location", "pincode", "adminId", "status"]
              : section === "audit-logs"
                ? ["id", "userId", "action", "resource", "status", "timestamp"]
                : section === "reports"
                  ? ["label", "period", "current", "previous"]
                  : [
                      "id",
                      "scope",
                      "zoneId",
                      "highConsumption",
                      "lowConsumption",
                    ];

  const scoped =
    role === "zone"
      ? filtered.filter((r) => !r.zoneId || r.zoneId === "Z001")
      : role === "user" && section === "bills"
        ? filtered.filter((r) => r.userId === "U006")
        : filtered;

  return (
    <>
      <PageHeader
        title={title}
        subtitle={
          role === "enterprise"
            ? "Organisation-wide view"
            : role === "zone"
              ? "Mangalore zone · operational view"
              : "Your account and meter information"
        }
      >
        {["meters", "zones"].includes(section) && (
          <button
            className="primary-btn small"
            onClick={() =>
              alert("Phase 1: form validation demo only. Data is read-only.")
            }
          >
            <Plus size={16} /> Add {section === "zones" ? "zone" : "meter"}
          </button>
        )}

        {section === "bills" && (
          <button className="secondary-btn" onClick={() => window.print()}>
            <Printer size={16} /> Print
          </button>
        )}
      </PageHeader>

      {section === "bills" && (
        <div className="notice">
          All bills are generated on the 1st of every month.
        </div>
      )}

      {["bills", "alerts"].includes(section) && (
        <div className="filter-row">
          <Filter size={16} />
          <span>Filter:</span>

          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {(section === "bills"
              ? ["All", "Paid", "Pending", "Overdue"]
              : ["All", "Unread"]
            ).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
      )}

      {section === "settings" ? (
        <SettingsPanel />
      ) : section === "reports" ? (
        <div className="panel">
          <h3>Consumption analysis</h3>
          <p>
            Chart series are loaded from JSON Server. Select a report period in
            the dashboard to compare trends.
          </p>
          <DataTable rows={scoped} columns={columns} />
        </div>
      ) : loading ? (
        <div className="loading panel">Loading records…</div>
      ) : (
        <DataTable rows={scoped} columns={columns} />
      )}

      {section === "bills" && (
        <p className="footnote">
          Phase 1 is read-only. Payment actions are displayed as a demo only.
        </p>
      )}
    </>
  );
}

function SettingsPanel() {
  return (
    <div className="settings-grid">
      <div className="panel">
        <h3>Alert thresholds</h3>

        <label>
          High consumption (kWh)
          <input defaultValue="500" />
        </label>

        <label>
          Low consumption (kWh)
          <input defaultValue="5" />
        </label>

        <label>
          Abnormal reading frequency
          <input defaultValue="6" />
        </label>

        <label>
          Inactive meter duration (days)
          <input defaultValue="30" />
        </label>

        <button
          className="primary-btn"
          onClick={() => alert("Phase 1: settings are read-only.")}
        >
          Validate settings
        </button>
      </div>

      <div className="panel">
        <h3>Notifications</h3>

        <label className="check">
          <input type="checkbox" defaultChecked />
          Email notifications
        </label>

        <label className="check">
          <input type="checkbox" defaultChecked />
          SMS notifications
        </label>

        <p className="footnote">
          Loaded demo settings. Saving is not included in Phase 1.
        </p>
      </div>
    </div>
  );
}
