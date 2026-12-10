import { useContext, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import API from "../../services/http";
import { AuthContext, message } from "../auth/session";
import { label, useRows, type Row } from "./data";
import { UsersByYear } from "./Analytics";
import RecordForm from "./RecordForm";
import ImportMeters from "./ImportMeters";

const columns: Record<string, string[]> = {
  meters: ["meterNumber", "consumerName", "status", "lastReading"],
  users: ["name", "email", "role", "status"],
  zones: ["name", "city", "status"],
  bills: ["id", "dueDate", "amount", "status"],
  alerts: ["title", "severity", "status", "createdAt"],
  auditLogs: ["timestamp", "userName", "action", "description"],
};
export default function Records({
  collection,
  fixedZone,
}: {
  collection: string;
  fixedZone?: string;
}) {
  const user = useContext(AuthContext)!;
  const [params, setParams] = useSearchParams();
  const [version, refresh] = useState(0),
    [form, setForm] = useState<Row | "add" | null>(
      params.has("add") ? "add" : null,
    ),
    [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<string[]>([]),
    [busy, setBusy] = useState(false),
    [importing, setImporting] = useState(false);
  const fields = [...columns[collection]];
  if (
    user.area === "enterprise" &&
    ["meters", "users", "alerts"].includes(collection)
  )
    fields.push("zoneId");
  const showZoneFilter =
    user.area === "enterprise" && !fixedZone && fields.includes("zoneId");
  const zones = useRows(showZoneFilter ? "/zones" : "", "_sort=name");
  const query = new URLSearchParams(params);
  const page = Math.max(1, Number(params.get("_page")) || 1);
  query.set("_page", String(page));
  query.set("_limit", "10");
  query.delete("add");
  query.delete("edit");
  if (user.area === "zone") {
    query.set("zoneId", String(user.zoneId));
    if (collection === "users") query.set("role", "customer");
  }
  if (user.area === "user") query.set("ownerId", String(user.id));
  if (fixedZone) query.set("zoneId", String(fixedZone));
  if (!query.has("_sort"))
    query.set("_sort", collection === "bills" ? "dueDate" : "id");
  if (collection === "bills" && !query.has("_order"))
    query.set("_order", "desc");
  const result = useRows("/" + collection, query.toString(), version);
  const displayRows =
    collection === "alerts" &&
    user.area === "user" &&
    params.get("read") === "true"
      ? result.rows.filter((row) => row.read === true)
      : result.rows;
  const visibleRows =
    collection === "alerts" && user.area === "user"
      ? displayRows.slice((page - 1) * 10, page * 10)
      : displayRows;
  const totalRows =
    collection === "alerts" &&
    user.area === "user" &&
    params.get("read") === "true"
      ? displayRows.length
      : result.total;
  const canEdit =
    ["meters", "zones", "users"].includes(collection) && user.area !== "user";
  const zoneMeters = user.area === "zone" && collection === "meters";
  const zoneCustomers = user.area === "zone" && collection === "users";
  const selectable =
    zoneMeters || (user.area === "zone" && collection === "users");
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key !== "_page") next.delete("_page");
    if (value) next.set(key, value);
    else next.delete(key);
    setSelected([]);
    setParams(next);
  }
  function saved(notice = "Changes saved.") {
    if (params.has("add")) change("add", "");
    refresh((v) => v + 1);
    setForm(null);
    setSelected([]);
    setNotice(notice);
  }
  async function toggle(rows: Row[], bulk = false) {
    setBusy(true);
    try {
      const deactivate = bulk || rows[0].status !== "Deactivated";
      let prompt = "Deactivate " + rows.length + " selected record(s)?";
      if (deactivate && collection === "zones") {
        const count = await API.get<{ totalCount: number }>("/meters", {
          params: { zoneId: rows[0].id, page: 1, pageSize: 1 },
        });
        prompt +=
          " This zone contains " + count.data.totalCount + " meters.";
      }
      if (deactivate && !window.confirm(prompt)) return;
      if (bulk && collection === "meters" && deactivate) {
        await API.post("/meters/bulk-deactivate", {
          ids: rows.map((row) => Number(row.id)),
          confirm: true,
        });
      } else {
        const endpoint =
          collection === "users" && user.area === "zone"
            ? "customers"
            : collection;
        for (const row of rows)
          await API.patch(`/${endpoint}/${row.id}/status`, {
            isActive: !deactivate,
          });
      }
      saved();
    } catch (e) {
      setNotice(message(e));
      refresh((v) => v + 1);
    } finally {
      setBusy(false);
    }
  }
  async function exportRows(pdf: boolean) {
    try {
      const source = new URLSearchParams(query);
      source.delete("_page");
      source.delete("_limit");
      const params = new URLSearchParams();
      const search = source.get("q");
      if (search) params.set("search", search);
      const zoneId = source.get("zoneId");
      if (zoneId) params.set("zoneId", zoneId);
      const status = source.get("status");
      if (status)
        params.set("status", status === "Deactivated" ? "Inactive" : status);
      const action = source.get("action");
      if (action) params.set("actionFilter", action);
      const from = source.get("from");
      const to = source.get("to");
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const endpoint =
        collection === "meters"
          ? "/exports/meters"
          : collection === "auditLogs" && pdf
            ? "/reports/audit-logs/pdf"
            : collection === "auditLogs"
              ? "/reports/audit-logs"
              : "/exports/customers";
      const { data } = await API.get<Blob>(endpoint, {
        params,
        responseType: "blob",
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download =
        collection === "auditLogs"
          ? `audit-logs.${pdf ? "pdf" : "csv"}`
          : `${zoneCustomers ? "customers" : collection}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setNotice(message(e));
    }
  }
  const filterKey =
    collection === "bills"
      ? "status"
      : collection === "auditLogs"
        ? "action"
        : collection === "alerts" && user.area === "user"
          ? "read"
          : "status";
  const filters =
    collection === "meters"
      ? ["Active", "Deactivated"]
      : collection === "alerts"
        ? user.area === "user"
          ? ["true", "false"]
          : ["Open", "In Progress", "Resolved"]
        : collection === "bills"
          ? ["Paid", "Pending", "Overdue"]
          : collection === "auditLogs"
            ? ["Create", "Update", "Activate", "Deactivate"]
            : ["Active", "Deactivated"];
  return (
    <div className="md-stack">
      <h1>
        {collection === "users" && user.area === "zone"
          ? "Customers"
          : label(collection)}
      </h1>
      {collection === "users" && user.area === "enterprise" && <UsersByYear />}
      <div className="md-actions">
        {((user.area === "zone" && canEdit) ||
          (user.area === "enterprise" && collection === "zones")) && (
          <button onClick={() => setForm("add")}>
            Add{" "}
            {collection === "users"
              ? "customer"
              : collection === "meters"
                ? "meter"
                : "zone"}
          </button>
        )}
        {zoneMeters && (
          <button onClick={() => setImporting(!importing)}>Import CSV</button>
        )}
        {(zoneMeters || zoneCustomers || collection === "auditLogs") && (
          <button onClick={() => exportRows(false)}>Export CSV</button>
        )}
        {collection === "auditLogs" && (
          <button onClick={() => exportRows(true)}>Export PDF</button>
        )}
        {selectable && (
          <button
            disabled={
              !visibleRows.some((row) => selected.includes(row.id)) || busy
            }
            onClick={() =>
              toggle(
                visibleRows.filter((r) => selected.includes(r.id)),
                true,
              )
            }
          >
            Deactivate selected
          </button>
        )}
      </div>
      {importing && (
        <ImportMeters
          done={() => {
            setImporting(false);
            saved();
          }}
        />
      )}
      {form && (
        <RecordForm
          key={form === "add" ? "add" : form.id}
          row={form === "add" ? undefined : form}
          collection={collection}
          zoneId={user.zoneId}
          done={saved}
          cancel={() => setForm(null)}
        />
      )}
      <div className="md-actions">
        {showZoneFilter && (
          <label>
            Zone{" "}
            <select
              value={params.get("zoneId") || ""}
              onChange={(e) => change("zoneId", e.target.value)}
            >
              <option value="">All zones</option>
              {zones.rows.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Search{" "}
          <input
            value={params.get("q") || ""}
            onChange={(e) => change("q", e.target.value)}
          />
        </label>
        <label>
          {label(filterKey)}{" "}
          <select
            value={params.get(filterKey) || ""}
            onChange={(e) => change(filterKey, e.target.value)}
          >
            <option value="">All</option>
            {filters.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {collection === "alerts" && (
          <label>
            Severity{" "}
            <select
              value={params.get("severity") || ""}
              onChange={(e) => change("severity", e.target.value)}
            >
              <option value="">All</option>
              {["Low", "Medium", "High", "Critical"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Sort{" "}
          <select
            value={query.get("_sort") || "id"}
            onChange={(e) => change("_sort", e.target.value)}
          >
            {Array.from(new Set(["id", ...fields])).map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() =>
            change("_order", query.get("_order") === "desc" ? "asc" : "desc")
          }
        >
          {query.get("_order") === "desc" ? "Descending" : "Ascending"}
        </button>
      </div>
      {(notice || result.error) && (
        <p role="status">{result.error || notice}</p>
      )}
      <div className="md-panel">
        <table>
          <thead>
            <tr>
              {selectable && <th>Select</th>}
              {fields.map((k) => (
                <th key={k}>{label(k)}</th>
              ))}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={row.id}>
                {selectable && (
                  <td>
                    <input
                      aria-label={"Select " + (row.meterNumber ?? row.name)}
                      type="checkbox"
                      checked={selected.includes(row.id)}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked
                            ? [...selected, row.id]
                            : selected.filter((id) => id !== row.id),
                        )
                      }
                    />
                  </td>
                )}
                {fields.map((k) => (
                  <td key={k}>{String(row[k] ?? "")}</td>
                ))}
                <td>
                  {canEdit && (
                    <>
                      <button onClick={() => setForm(row)}>Edit</button>{" "}
                      <button disabled={busy} onClick={() => toggle([row])}>
                        {row.status === "Deactivated"
                          ? "Activate"
                          : "Deactivate"}
                      </button>{" "}
                    </>
                  )}
                  {(selectable ||
                    collection === "zones" ||
                    collection === "bills") && (
                    <Link to={String(row.id)}>Details</Link>
                  )}
                  {collection === "alerts" &&
                    user.area === "user" &&
                    !row.read && (
                      <button
                        onClick={async () => {
                          try {
                            await API.patch(
                              "/notifications/" + row.id + "/read",
                            );
                            saved();
                          } catch (e) {
                            setNotice(message(e));
                          }
                        }}
                      >
                        Mark read
                      </button>
                    )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {result.key && !displayRows.length && <p>No matching records.</p>}
      </div>
      <div className="md-actions">
        <button
          disabled={page <= 1}
          onClick={() => change("_page", String(page - 1))}
        >
          Previous
        </button>{" "}
        Page {page} of {Math.max(1, Math.ceil(totalRows / 10))}{" "}
        <button
          disabled={page * 10 >= totalRows}
          onClick={() => change("_page", String(page + 1))}
        >
          Next
        </button>
      </div>
    </div>
  );
}
