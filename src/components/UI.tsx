import { useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="head-actions">{children}</div>
    </div>
  );
}
export function StatCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <strong>{value}</strong>
      {hint && <small>{hint}</small>}
    </div>
  );
}
export function Badge({ value }: { value: string }) {
  const cls = value.toLowerCase().replace(/\s+/g, "-");
  return <span className={`badge ${cls}`}>{value}</span>;
}
export function DataTable({
  rows,
  columns,
  search = true,
}: {
  rows: Record<string, unknown>[];
  columns: string[];
  search?: boolean;
}) {
  const [q, setQ] = useState(""),
    [page, setPage] = useState(1),
    [sort, setSort] = useState(columns[0] ?? "");
  const filtered = useMemo(
    () =>
      rows
        .filter((r) =>
          JSON.stringify(r).toLowerCase().includes(q.toLowerCase()),
        )
        .sort((a, b) =>
          String(a[sort] ?? "").localeCompare(String(b[sort] ?? "")),
        ),
    [rows, q, sort],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 8)),
    visible = filtered.slice((page - 1) * 8, page * 8);
  return (
    <div className="table-card">
      {search && (
        <div className="table-toolbar">
          <div className="searchbox">
            <Search size={16} />
            <input
              placeholder="Search records…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <span>{filtered.length} records</span>
        </div>
      )}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>
                  <button className="sort-btn" onClick={() => setSort(c)}>
                    {c.replace(/([A-Z])/g, " $1")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r, i) => (
              <tr key={String(r.id ?? i)}>
                {columns.map((c) => (
                  <td key={c}>{String(r[c] ?? "—")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && <div className="empty">No records found</div>}
      </div>
      <div className="pagination">
        <span>
          Showing {visible.length} of {filtered.length}
        </span>
        <div>
          <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft size={16} />
          </button>
          <span>
            {page} / {pages}
          </span>
          <button
            disabled={page === pages}
            onClick={() => setPage((p) => p + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
