import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import SessionLayout from "./features/auth/SessionLayout";
import VerifyEmail from "./features/auth/pages/VerifyEmail";
import Mailbox from "./features/auth/pages/Mailbox";
import Records from "./features/workspace/Records";
import Analytics from "./features/workspace/Analytics";
import CustomerDetails from "./features/workspace/CustomerDetails";
import Reports from "./features/workspace/Reports";
import Profile from "./pages/Profile";
import { Settings } from "./features/workspace/Account";
const Login = lazy(() => import("./pages/Login"));
const Forgot = lazy(() => import("./pages/Forgot"));
const Reset = lazy(() => import("./pages/Reset"));
const Dashboard = lazy(() => import("./pages/Dashboard"));

const DetailPage = lazy(() => import("./pages/DetailPage"));

const Utility = lazy(() => import("./pages/Utility"));
function Loading() {
  return <div className="loading">Loading MDMS…</div>;
}
export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<Forgot />} />
        <Route path="/reset-password/:token" element={<Reset />} />
        <Route
          path="/dev/mailbox"
          element={
            <div className="panel">
              <Mailbox />
            </div>
          }
        />
        <Route
          path="/maintenance"
          element={
            <Utility
              title="Under maintenance"
              description="This service is temporarily unavailable."
            />
          }
        />
        <Route
          path="/access-denied"
          element={
            <Utility
              title="Access denied"
              description="You do not have permission to view this page."
            />
          }
        />
        <Route element={<SessionLayout />}>
          <Route path="/user/dashboard" element={<Dashboard role="user" />} />
          <Route path="/zone/dashboard" element={<Dashboard role="zone" />} />
          <Route
            path="/enterprise/dashboard"
            element={<Dashboard role="enterprise" />}
          />
          <Route path="/profile" element={<Profile />} />
          <Route
            path="/user/bills/:billId"
            element={<DetailPage kind="bill" />}
          />
          <Route
            path="/zone/meters/:meterId"
            element={<DetailPage kind="meter" />}
          />
          <Route
            path="/enterprise/zones/:zoneId"
            element={<DetailPage kind="zone" />}
          />
          {["zone", "enterprise"].map((role) =>
            [
              "meters",
              "users",
              "alerts",
              ...(role === "enterprise" ? ["zones", "audit-logs"] : []),
            ].map((section) => (
              <Route
                key={role + section}
                path={role + "/" + section}
                element={
                  <Records
                    key={role + section}
                    collection={
                      section === "audit-logs" ? "auditLogs" : section
                    }
                  />
                }
              />
            )),
          )}
          <Route path="/zone/users/:id" element={<CustomerDetails />} />
          <Route
            path="/user/bills"
            element={<Records key="bills" collection="bills" />}
          />
          <Route
            path="/user/alerts"
            element={<Records key="alerts" collection="alerts" />}
          />
          <Route
            path="/user/meter-data"
            element={<Analytics title="Meter data" />}
          />
          {["zone", "enterprise"].map((role) => (
            <Route
              key={role}
              path={role + "/settings"}
              element={<Settings />}
            />
          ))}
          {["zone", "enterprise"].map((role) => (
            <Route key={role} path={role + "/reports"} element={<Reports />} />
          ))}
        </Route>
        <Route
          path="*"
          element={
            <Utility
              title="404 — Page not found"
              description="The page you are looking for does not exist."
            />
          }
        />
      </Routes>
    </Suspense>
  );
}
