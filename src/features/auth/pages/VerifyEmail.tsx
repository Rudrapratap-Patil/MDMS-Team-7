import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import API from "../../../services/http";
import { message } from "../session";

export default function VerifyEmail() {
  const { token } = useParams();
  const [params] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const preferred = params.get("choice");
  async function decide(choice: string) {
    setBusy(true);
    setError("");
    try {
      const { data } = await API.post("/auth/verify-email", { token, choice });
      setResult(data.decision);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return <main className="auth-page centered"><section className="auth-card">
    <h1>Confirm your email</h1>
    {result ? <p role="status">Verification {result}.</p> : <>
      <p>Accept to enable your new MDMS account. Reject if you did not request it.</p>
      {["accept", "reject"].map(choice => <button key={choice} disabled={busy}
        className={choice === (preferred || "accept") ? "primary-btn" : "secondary-btn"}
        onClick={() => decide(choice)}>{choice === "accept" ? "Accept" : "Reject"}</button>)}
    </>}
    {error && <p role="alert">{error}</p>}
    <Link className="back-link" to="/login">Back to sign in</Link>
  </section></main>;
}
