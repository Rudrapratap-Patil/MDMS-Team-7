import { useEffect, useState } from "react";
import API from "../../services/http";
import { message, sessionUser } from "../auth/session";
export type Row = { id: string } & Record<
  string,
  string | number | boolean | null
>;

interface PagedResponse<T> {
  items: T[];
  totalCount: number;
}

type BackendRow = Record<string, unknown>;

function requiredId(row: BackendRow) {
  if (row.id === undefined || row.id === null)
    throw new Error("The API returned a record without an ID.");
  return String(row.id);
}

function activeStatus(row: BackendRow) {
  return row.isActive === true ? "Active" : "Deactivated";
}

function normalizeRow(collection: string, value: unknown): Row {
  const row = value as BackendRow;
  const id = requiredId(row);

  if (collection === "zones")
    return {
      ...row,
      id,
      city: String(row.location ?? ""),
      status: activeStatus(row),
      adminId: row.adminId == null ? null : String(row.adminId),
    } as Row;

  if (collection === "users" || collection === "customers") {
    const role =
      row.role === "Customer"
        ? "customer"
        : row.role === "ZoneAdmin"
          ? "zone"
          : row.role === "EnterpriseAdmin"
            ? "enterprise"
            : String(row.role ?? "");
    return {
      ...row,
      id,
      role,
      zoneId: row.zoneId == null ? null : String(row.zoneId),
      status: activeStatus(row),
      createdAt: String(row.joinedOn ?? ""),
    } as Row;
  }

  if (collection === "meters")
    return {
      ...row,
      id,
      meterNumber: String(row.number ?? ""),
      ownerId: String(row.ownerId ?? ""),
      consumerName: String(row.ownerName ?? ""),
      zoneId: row.zoneId == null ? null : String(row.zoneId),
      installedDate: String(row.installedOn ?? ""),
      status: activeStatus(row),
    } as Row;

  if (collection === "bills")
    return {
      ...row,
      id,
      userId: String(row.customerId ?? ""),
      month: String(row.month ?? ""),
      meterId: row.meterId == null ? null : String(row.meterId),
      amount: Number(row.amount ?? 0),
      consumption: 0,
    } as Row;

  if (collection === "alerts")
    return {
      ...row,
      id,
      title: String(row.message ?? row.type ?? "Alert"),
      meterId: row.meterId == null ? null : String(row.meterId),
      zoneId: String(row.zoneId ?? ""),
      createdAt: String(row.timestamp ?? ""),
      read: false,
    } as Row;

  if (collection === "notifications")
    return {
      ...row,
      id,
      title: String(row.message ?? row.type ?? "Notification"),
      createdAt: String(row.timestamp ?? ""),
      read: row.isRead === true,
    } as Row;

  if (collection === "auditLogs")
    return {
      ...row,
      id,
      userId: String(row.userId ?? ""),
      description: String(row.resource ?? ""),
      createdAt: String(row.timestamp ?? ""),
    } as Row;

  if (collection === "settings")
    return {
      ...row,
      id: String(row.zoneId ?? "1"),
      zoneId: row.zoneId == null ? null : String(row.zoneId),
    } as Row;

  return { ...row, id } as Row;
}

function requestParams(collection: string, query: string, area: string) {
  const source = new URLSearchParams(query);
  const params = new URLSearchParams();
  const search = source.get("q") || source.get("search");
  if (search) params.set("search", search);

  const status = source.get("status");
  if (status)
    params.set("status", status === "Deactivated" ? "Inactive" : status);

  const zoneId = source.get("zoneId");
  if (zoneId) params.set("zoneId", zoneId);

  const sortAliases: Record<string, string> = {
    meterNumber: "number",
    consumerName: "owner",
    installedDate: "installedOn",
    createdAt: "timestamp",
    dueDate: "month",
  };
  const sortBy = source.get("_sort");
  if (sortBy) params.set("sortBy", sortAliases[sortBy] ?? sortBy);

  const order = source.get("_order");
  if (order) params.set("descending", String(order === "desc"));

  const page = source.get("_page");
  const pageSize = source.get("_limit");
  if (page) params.set("page", page);
  if (pageSize) params.set("pageSize", pageSize);

  if (collection === "users" && area === "enterprise") {
    const role = source.get("role");
    if (role)
      params.set(
        "role",
        role === "customer"
          ? "Customer"
          : role === "zone"
            ? "ZoneAdmin"
            : role,
      );
  }

  if (collection === "alerts") {
    const severity = source.get("severity");
    if (severity) params.set("severity", severity);
  }

  if (collection === "auditLogs") {
    const action = source.get("action");
    if (action) params.set("actionFilter", action);
  }

  if (collection === "notifications" || (collection === "alerts" && area === "user"))
    params.set("unreadOnly", String(source.get("read") === "false"));

  return params;
}

async function loadRows(path: string, query: string, signal: AbortSignal) {
  const user = sessionUser();
  if (!user) throw new Error("Sign in to load MDMS data.");

  const collection =
    path === "/auditLogs" ? "auditLogs" : path.slice(1);
  let endpoint = path;
  if (collection === "users")
    endpoint = user.area === "zone" ? "/customers" : "/users";
  else if (collection === "bills")
    endpoint = user.area === "user" ? "/me/bills" : "/bills";
  else if (collection === "alerts")
    endpoint = user.area === "user" ? "/notifications" : "/alerts";
  else if (collection === "auditLogs") endpoint = "/audit-logs";
  else if (collection === "settings")
    endpoint = user.area === "zone" ? "/settings/zone" : "/settings/enterprise";

  const params = requestParams(collection, query, user.area);
  const { data } = await API.get<unknown>(endpoint, { params, signal });
  if (collection === "settings")
    return { rows: [normalizeRow(collection, data)], total: 1 };

  const page = data as Partial<PagedResponse<unknown>>;
  const items = Array.isArray(data) ? data : page.items;
  if (!Array.isArray(items))
    throw new Error("The MDMS API returned an invalid list response.");
  return {
    rows: items.map((item) =>
      normalizeRow(
        collection === "alerts" && user.area === "user"
          ? "notifications"
          : collection,
        item,
      ),
    ),
    total: Array.isArray(data) ? items.length : Number(page.totalCount ?? items.length),
  };
}

export function useRows(path: string, query = "", version = 0) {
  const [result, setResult] = useState({
    rows: [] as Row[],
    total: 0,
    error: "",
    key: "",
  });
  const key = path + "?" + query + "#" + version;
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    loadRows(path, query, controller.signal)
      .then(({ rows, total }) => {
        setResult({
          rows,
          total,
          error: "",
          key,
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ rows: [], total: 0, error: message(error), key });
      });
    return () => controller.abort();
  }, [path, query, key]);
  return result.key === key
    ? result
    : { rows: [] as Row[], total: 0, error: "", key: "" };
}
export function label(key: string) {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (letter) => letter.toUpperCase());
}
export async function downloadCsv(name: string, rows: object[]) {
  const { default: Papa } = await import("papaparse");
  const url = URL.createObjectURL(
    new Blob([Papa.unparse(rows, { escapeFormulae: true })], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function downloadPdf(title: string, lines: string[]) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  let y = 18;
  for (const line of [title, "", ...lines]) {
    for (const part of pdf.splitTextToSize(line, 175)) {
      if (y > 275) {
        pdf.addPage();
        y = 18;
      }
      pdf.text(part, 15, y);
      y += 7;
    }
  }
  pdf.save(title + ".pdf");
}
