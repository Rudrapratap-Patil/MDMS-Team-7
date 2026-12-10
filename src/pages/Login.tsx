import API from "../services/http";
import {
  clearSession,
  message,
  restoreSession,
  storeAccessToken,
  toSessionArea,
} from "../features/auth/session";
import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { Zap, Eye, EyeOff, ArrowRight } from "lucide-react";

interface LoginResponse {
  accessToken: string;
  expiresAtUtc: string;
  name: string;
  email: string;
  role: string;
  zoneId: number | null;
  profileId: number;
}

export default function Login() {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false),
    [error, setError] = useState("");
  const nav = useNavigate(),
    location = useLocation();
  const [query] = useSearchParams(),
    [busy, setBusy] = useState(false);

  const logoutError = (location.state as { authError?: unknown } | null)
    ?.authError;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const remember = new FormData(e.currentTarget).has("remember");
    setBusy(true);
    setError("");
    clearSession();
    try {
      const { data } = await API.post<LoginResponse>(
        "/auth/login",
        { Email: email.trim(), Password: password },
      );
      storeAccessToken(data.accessToken, data.expiresAtUtc, remember);
      const user = await restoreSession();
      if (
        !user ||
        user.id !== String(data.profileId) ||
        user.area !== toSessionArea(data.role) ||
        user.zoneId !== (data.zoneId === null ? null : String(data.zoneId))
      )
        throw new Error("The authenticated account details could not be verified.");
      const next = query.get("next");
      nav(
        next === "/profile" || next?.startsWith("/" + user.area + "/")
          ? next
          : "/" + user.area + "/dashboard",
        { replace: true },
      );
    } catch (error) {
      clearSession();
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span>
            <Zap />
          </span>
          <b>MDMS</b>
        </div>
        <div className="auth-intro">
          <div className="eyebrow">WELCOME BACK</div>
          <h1>Sign in to your workspace</h1>
          <p>Access your electricity data, bills and insights.</p>
        </div>
        {typeof logoutError === "string" && (
          <p role="alert" className="error">
            {logoutError}
          </p>
        )}
        <form onSubmit={submit} className="form">
          <label>
            Email address
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="name@example.com"
            />
          </label>
          <label>
            Password
            <div className="password-wrap">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={show ? "text" : "password"}
                placeholder="Enter password"
              />
              <button type="button" onClick={() => setShow(!show)}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
          <div className="form-between">
            <label className="check">
              <input type="checkbox" name="remember" /> Remember me
            </label>
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
          {error && (
            <div role="alert" className="error">
              {error}
            </div>
          )}
          <button disabled={busy} className="primary-btn">
            Sign in <ArrowRight size={17} />
          </button>
        </form>
      </div>
      <div className="auth-side">
        <div className="side-content">
          <div className="side-kicker">SMARTER ENERGY. CLEARER INSIGHTS.</div>
          <h2>Every meter tells a story. Make it count.</h2>
          <p>
            One connected view for customers, zone teams and enterprise
            operations.
          </p>
          <div className="energy-graphic">
            <div className="energy-circle">⚡</div>
            <div className="energy-line" />
          </div>
          <div className="side-stats">
            <div>
              <b>4</b>
              <span>Zones</span>
            </div>
            <div>
              <b>48+</b>
              <span>Customers</span>
            </div>
            <div>
              <b>360°</b>
              <span>Visibility</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
