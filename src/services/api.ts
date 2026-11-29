import http from "./http";
export const api = {
  zones: () => http.get("/zones").then(r => r.data),
  users: () => http.get("/users").then(r => r.data),
  meters: () => http.get("/meters").then(r => r.data),
  bills: () => http.get("/bills").then(r => r.data),
  billDays: () => http.get("/billDays").then(r => r.data),
  alerts: () => http.get("/alerts").then(r => r.data),
  notifications: () => http.get("/notifications").then(r => r.data),
  auditLogs: () => http.get("/auditLogs").then(r => r.data),
  chartSeries: () => http.get("/chartSeries").then(r => r.data),
  settings: () => http.get("/settings").then(r => r.data)
};
