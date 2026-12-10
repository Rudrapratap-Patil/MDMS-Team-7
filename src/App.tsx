import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import SessionLayout from "./features/auth/SessionLayout";
import { Settings } from "./features/workspace/Account";
const Login = lazy(() => import("./pages/Login"));
const Forgot = lazy(() => import("./pages/Forgot"));
const Reset = lazy(() => import("./pages/Reset"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const DetailPage = lazy(() => import("./pages/DetailPage"));
const Utility = lazy(() => import("./pages/Utility"));
const Records = lazy(() => import("./features/workspace/Records"));
const Analytics = lazy(() => import("./features/workspace/Analytics"));
const CustomerDetails = lazy(
  () => import("./features/workspace/CustomerDetails"),
);
const Reports = lazy(() => import("./features/workspace/Reports"));
const Profile = lazy(() => import("./pages/Profile"));
function Loading() {
  return <div className="loading">Loading MDMS…</div>;
}
export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<Forgot />} />
        <Route path="/reset-password" element={<Reset />} />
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
