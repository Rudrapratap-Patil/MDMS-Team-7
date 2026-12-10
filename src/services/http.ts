import axios from "axios";
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || "/api";
const http = axios.create({ baseURL: apiBaseUrl, timeout: 10000 });
http.interceptors.request.use((config) => {
  const isPublicAuthRequest =
    config.url === "/auth/login" ||
    config.url === "/auth/forgot-password" ||
    config.url === "/auth/reset-password";
  const token =
    sessionStorage.getItem("mdms.token") || localStorage.getItem("mdms.token");
  if (token && !isPublicAuthRequest)
    config.headers.Authorization = "Bearer " + token;
  return config;
});
export default http;
