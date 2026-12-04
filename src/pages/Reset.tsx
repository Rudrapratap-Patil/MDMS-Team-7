import { ResetPassword } from "../features/auth/pages/AuthPages";
export default function Reset() {
  return (
    <div className="auth-page centered">
      <main className="auth-card">
        <ResetPassword />
      </main>
    </div>
  );
}
