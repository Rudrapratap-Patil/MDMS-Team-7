import { useEffect, useState, useSyncExternalStore } from "react";
import { Navigate, useLocation } from "react-router-dom";
import Layout from "../../components/Layout";
import {
  AuthContext,
  restoreSession,
  sessionUser,
  subscribe,
  message,
} from "./session";

export default function SessionLayout() {
  const location = useLocation();
  const user = useSyncExternalStore(subscribe, sessionUser);
  const [ready, setReady] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    restoreSession()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, []);
  if (error) return <p role="alert">{error}</p>;
  if (!ready) return <p className="loading">Loading your account…</p>;
  if (!user)
    return (
      <Navigate
        replace
        to={
          "/login?next=" +
          encodeURIComponent(location.pathname + location.search)
        }
      />
    );
  const area = location.pathname.split("/")[1];
  if (area !== "profile" && area !== user.area)
    return <Navigate replace to="/access-denied" />;
  return (
    <AuthContext.Provider value={user}>
      <Layout />
    </AuthContext.Provider>
  );
}
