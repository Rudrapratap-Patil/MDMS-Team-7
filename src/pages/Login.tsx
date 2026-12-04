import API from "../services/http";
import {
  clearSession,
  message,
  setUser,
  type SessionUser,
} from "../features/auth/session";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Zap, Eye, EyeOff, ArrowRight } from "lucide-react";
export default function Login() {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [show, setShow] = useState(false),
    [error, setError] = useState("");
  const nav = useNavigate();
  const [query] = useSearchParams(),
    [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const remember = new FormData(e.currentTarget).has("remember");
    setBusy(true);
    setError("");
    try {
      const { data } = await API.post<{ user: SessionUser; token: string }>(
        "/auth/login",
        { email, password },
      );
      clearSession();
      (remember ? localStorage : sessionStorage).setItem(
        "mdms.token",
        data.token,
      );
      setUser(data.user);
      const next = query.get("next");
      nav(
        next === "/profile" || next?.startsWith("/" + data.user.area + "/")
          ? next
          : "/" + data.user.area + "/dashboard",
        { replace: true },
      );
    } catch (error) {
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
