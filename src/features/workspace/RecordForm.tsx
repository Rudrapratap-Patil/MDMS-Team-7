import { useState, type FormEvent } from "react";
import API from "../../services/http";
import { message } from "../auth/session";
import { label, useRows, type Row } from "./data";

export default function RecordForm({
  collection,
  row,
  zoneId,
  done,
  cancel,
}: {
  collection: string;
  row?: Row;
  zoneId: string | null;
  done: (notice?: string) => void;
  cancel: () => void;
}) {
  const fields =
    collection === "users"
      ? zoneId
        ? ["name", "email", "phone", "address"]
        : ["name", "phone", "address", "role", "zoneId"]
      : collection === "zones"
        ? ["name", "city", "pincode", "description", "latitude", "longitude"]
        : [
            "meterNumber",
            "ownerId",
            "address",
            "installedDate",
            "tariffCategory",
          ];
  const owners = useRows(
    collection === "meters" ? "/users" : "",
    collection === "meters"
      ? "role=customer&zoneId=" + (row?.zoneId ?? zoneId ?? "")
      : "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const raw = Object.fromEntries(new FormData(event.currentTarget));
    let endpoint = collection;
    let values: Record<string, unknown> = raw;

    if (collection === "zones") {
      values = {
        name: raw.name,
        location: raw.city,
        pincode: raw.pincode,
        description: raw.description,
        latitude: raw.latitude ? Number(raw.latitude) : null,
        longitude: raw.longitude ? Number(raw.longitude) : null,
        isActive: row ? row.status === "Active" : true,
        adminId: row?.adminId ? Number(row.adminId) : null,
      };
    } else if (collection === "meters") {
      values = {
        number: raw.meterNumber,
        ownerId: Number(raw.ownerId),
        address: raw.address,
        installedOn: raw.installedDate,
        tariffCategory: raw.tariffCategory,
        isActive: row ? row.status === "Active" : true,
      };
    } else if (collection === "users" && zoneId) {
      endpoint = "customers";
      values = {
        name: raw.name,
        email: raw.email,
        phone: raw.phone,
        address: raw.address,
        zoneId: Number(zoneId),
      };
    } else if (collection === "users") {
      values = {
        name: raw.name,
        phone: raw.phone,
        address: raw.address,
        role:
          raw.role === "zone"
            ? "ZoneAdmin"
            : raw.role === "enterprise"
              ? "EnterpriseAdmin"
              : "Customer",
        zoneId: raw.zoneId ? Number(raw.zoneId) : null,
      };
    }

    try {
      if (row) {
        await API.put(`/${endpoint}/${row.id}`, values);
        done();
      } else if (collection === "users" && zoneId) {
        const { data } = await API.post<{
          setupEmailSent: boolean;
          smtpConfigured: boolean;
        }>("/customers", values);
        done(
          data.setupEmailSent
            ? "Customer created and setup email sent."
            : data.smtpConfigured
              ? "Customer created, but setup email delivery failed."
              : "Customer created, but SMTP is not configured; setup email was not sent.",
        );
      } else {
        await API.post(`/${endpoint}`, values);
        done();
      }
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="md-panel md-stack" onSubmit={save}>
      <h2>
        {row ? "Edit" : "Add"}{" "}
        {collection === "users"
          ? zoneId
            ? "customer"
            : "user"
          : collection === "meters"
            ? "meter"
            : "zone"}
      </h2>
      {fields.map((key) => (
        <label key={key}>
          {label(key)}{" "}
          {key === "ownerId" ? (
            <select
              required
              name={key}
              defaultValue={String(row?.ownerId ?? "")}
            >
              <option value="">Choose owner</option>
              {owners.rows.map((owner) => (
                <option value={owner.id} key={owner.id}>
                  {owner.name}
                </option>
              ))}
            </select>
          ) : key === "role" ? (
            <select name={key} defaultValue={String(row?.role ?? "customer")}>
              <option value="customer">Customer</option>
              <option value="zone">Zone admin</option>
              <option value="enterprise">Enterprise admin</option>
            </select>
          ) : (
            <input
              required={
                !["phone", "latitude", "longitude", "description"].includes(key)
              }
              name={key}
              type={
                key.toLowerCase().includes("email")
                  ? "email"
                  : key === "installedDate"
                    ? "date"
                    : key === "latitude" || key === "longitude" || key === "zoneId"
                      ? "number"
                      : "text"
              }
              defaultValue={String(
                row?.[key === "city" ? "city" : key] ?? "",
              ).slice(0, key === "installedDate" ? 10 : undefined)}
            />
          )}
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={busy}>Save</button>{" "}
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
