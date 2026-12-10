import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import API from "../services/http";
import { clearSession, message } from "../features/auth/session";

function passwordError(password: string) {
  if (
    password.length < 8 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/\d/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  )
    return "Use at least 8 characters, including uppercase, lowercase, a number, and a symbol.";
}

export default function Reset() {
  const [query] = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const email = query.get("email") ?? "";
  const token = query.get("token") ?? "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = passwordError(password);
    if (validation) {
      setError(validation);
      return;
    }
    if (password !== confirmation) {
      setError("Passwords do not match.");
      return;
    }
    if (!email || !token) {
      setError("This reset link is incomplete. Request a new reset email.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    try {
      await API.post("/auth/reset-password", {
        email,
        token,
        newPassword: password,
      });
      clearSession();
      setNotice("Password updated successfully.");
      navigate("/login", { replace: true });
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page centered">
      <div className="auth-card">
        <div className="auth-brand"><b>MDMS</b></div>
        <h1>Set new password</h1>
        <p>Use a strong password that meets the MDMS account requirements.</p>
        <form className="form" onSubmit={submit}>
          <label>
            New password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
          <label>
            Confirm password
            <input
              type="password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="new-password"
              required
            />
          </label>
          {error && <p role="alert" className="error">{error}</p>}
          {notice && <p role="status">{notice}</p>}
          <button className="primary-btn" disabled={busy}>
            {busy ? "Updating…" : "Update password"}
          </button>
        </form>
        <Link className="back-link" to="/login">Back to Login</Link>
      </div>
    </div>
  );
}
