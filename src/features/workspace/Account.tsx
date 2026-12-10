import { useContext, useState, type FormEvent } from "react";
import API from "../../services/http";
import {
  AuthContext,
  message,
  setUser,
} from "../auth/session";
import { label, useRows, type Row } from "./data";

export function Profile({ tab = "Profile" }: { tab?: string }) {
  const user = useContext(AuthContext)!;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true);
    setNotice("");

    try {
      if (tab === "Profile") {
        const profile = {
          name: String(values.get("name") ?? "").trim(),
          phone: String(values.get("phone") ?? "").trim(),
          address: String(values.get("address") ?? "").trim(),
        };
        await API.put("/settings/profile", profile);
        setUser({ ...user, ...profile });
        setNotice("Profile saved.");
      } else if (tab === "Notifications") {
        const preferences = {
          emailEnabled: values.has("emailNotifications"),
          smsEnabled: values.has("smsNotifications"),
        };
        await API.put("/settings/preferences", preferences);
        setUser({
          ...user,
          emailNotifications: preferences.emailEnabled,
          smsNotifications: preferences.smsEnabled,
        });
        setNotice("Notification preferences saved.");
      } else {
        const currentPassword = String(values.get("currentPassword") ?? "");
        const newPassword = String(values.get("password") ?? "");
        const confirmation = String(values.get("confirmation") ?? "");
        if (!currentPassword || !newPassword) {
          setNotice("Enter your current password and a new password.");
          return;
        }
        if (newPassword !== confirmation) {
          setNotice("The new passwords must match.");
          return;
        }
        await API.post("/auth/change-password", {
          currentPassword,
          newPassword,
        });
        setNotice("Password changed.");
        (form.elements.namedItem("currentPassword") as HTMLInputElement).value =
          "";
        (form.elements.namedItem("password") as HTMLInputElement).value = "";
        (form.elements.namedItem("confirmation") as HTMLInputElement).value =
          "";
      }
    } catch (cause) {
      setNotice(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="md-panel md-stack" onSubmit={save}>
      <div className="md-stack" hidden={tab !== "Profile"}>
        <label>
          Name <input name="name" required defaultValue={user.name} />
        </label>
        <label>
          Email{" "}
          <input
            name="email"
            type="email"
            readOnly
            value={user.email}
            aria-describedby="email-note"
          />
        </label>
        <small id="email-note">Email address changes are not supported by this API.</small>
        <label>
          Phone <input name="phone" defaultValue={user.phone} />
        </label>
        <label>
          Address <input name="address" defaultValue={user.address} />
        </label>
      </div>
      <div className="md-stack" hidden={tab !== "Security"}>
        <label>
          Current password{" "}
          <input
            type="password"
            name="currentPassword"
            autoComplete="current-password"
          />
        </label>
        <label>
          New password{" "}
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
          />
        </label>
        <label>
          Confirm new password{" "}
          <input
            type="password"
            name="confirmation"
            autoComplete="new-password"
            minLength={8}
          />
        </label>
      </div>
      <div className="md-stack" hidden={tab !== "Notifications"}>
        {(["emailNotifications", "smsNotifications"] as const).map((key) => (
          <label key={key}>
            <input type="checkbox" name={key} defaultChecked={user[key]} />{" "}
            {label(key)}
          </label>
        ))}
      </div>
      <button disabled={busy}>Save</button>
      <p role="status">{notice}</p>
    </form>
  );
}

export function Settings() {
  const user = useContext(AuthContext)!;
  const area = user.area === "zone" ? "zone" : "enterprise";
  const result = useRows(
    user.area === "user" ? "" : "/settings",
    user.area === "zone" ? "zoneId=" + user.zoneId : "scope=enterprise",
  );
  if (user.area === "user")
    return <p>Settings are available to zone and enterprise administrators.</p>;
  return result.rows[0] ? (
    <SettingsForm row={result.rows[0]} area={area} />
  ) : (
    <p>{result.error || "Loading settings…"}</p>
  );
}

function SettingsForm({ row, area }: { row: Row; area: "zone" | "enterprise" }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const fields = Object.keys(row).filter(
    (key) => !["id", "zoneId", "scope"].includes(key),
  );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const values: Record<string, string | number | boolean> = {};
    for (const key of fields) {
      values[key] =
        typeof row[key] === "boolean"
          ? form.has(key)
          : typeof row[key] === "number"
            ? Number(form.get(key))
            : String(form.get(key) ?? "");
    }

    if (
      area === "zone" &&
      Number(values.lowConsumptionKwh) >= Number(values.highConsumptionKwh)
    ) {
      setNotice("Low consumption threshold must be below the high threshold.");
      setBusy(false);
      return;
    }

    try {
      await API.put(
        area === "zone" ? "/settings/zone" : "/settings/enterprise",
        area === "zone"
          ? { ...values, zoneId: Number(row.zoneId) }
          : values,
      );
      setNotice("Settings saved.");
    } catch (cause) {
      setNotice(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="md-panel md-stack" onSubmit={save}>
      <h1>Settings</h1>
      {fields.map((key) => (
        <label key={key}>
          {label(key)}{" "}
          {typeof row[key] === "boolean" ? (
            <input type="checkbox" name={key} defaultChecked={Boolean(row[key])} />
          ) : (
            <input
              required
              name={key}
              defaultValue={String(row[key])}
              min={0}
              type={typeof row[key] === "number" ? "number" : "text"}
            />
          )}
        </label>
      ))}
      <button disabled={busy}>Save settings</button>
      <p role="status">{notice}</p>
    </form>
  );
}

export function Bell() {
  const [version, refresh] = useState(0);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const latest = useRows("/notifications", "", version);
  const unread = useRows("/notifications", "read=false", version);

  async function read(id?: string) {
    setBusy(true);
    setNotice("");
    try {
      if (id) await API.patch(`/notifications/${id}/read`);
      else await API.post("/notifications/read-all");
      refresh((current) => current + 1);
    } catch (cause) {
      setNotice(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <details>
      <summary>Notifications ({unread.total})</summary>
      <div className="md-panel">
        <button disabled={busy || !unread.total} onClick={() => read()}>
          Mark all as read
        </button>
        {latest.rows.slice(0, 5).map((item) => (
          <p key={item.id}>
            {item.title}{" "}
            {!item.read && (
              <button disabled={busy} onClick={() => read(item.id)}>
                Mark read
              </button>
            )}
          </p>
        ))}
        {notice || latest.error || unread.error}
      </div>
    </details>
  );
}
