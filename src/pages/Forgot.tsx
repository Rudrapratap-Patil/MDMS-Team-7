import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import API from "../services/http";
import { message } from "../features/auth/session";

interface ForgotResponse {
  emailDeliveryConfigured: boolean;
  message: string;
}

export default function Forgot() {
  const [email, setEmail] = useState("");
  const [response, setResponse] = useState<ForgotResponse | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResponse(null);
    try {
      const { data } = await API.post<ForgotResponse>(
        "/auth/forgot-password",
        { email: email.trim() },
      );
      setResponse(data);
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
        <h1>Forgot password?</h1>
        <p>Enter your email address to request a password reset.</p>
        {response ? (
          <>
            <p role="status">{response.message}</p>
            {!response.emailDeliveryConfigured && (
              <p>
                Email delivery is disabled. Contact your MDMS administrator to
                reset your account.
              </p>
            )}
          </>
        ) : (
          <form className="form" onSubmit={submit}>
            <label>
              Email address
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                required
                autoComplete="email"
              />
            </label>
            {error && <p role="alert" className="error">{error}</p>}
            <button className="primary-btn" disabled={busy}>
              {busy ? "Sending…" : "Send reset request"}
            </button>
          </form>
        )}
        <Link className="back-link" to="/login">Back to Login</Link>
      </div>
    </div>
  );
}
