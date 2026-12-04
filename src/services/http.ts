import axios from "axios";
const http = axios.create({ baseURL: "/api", timeout: 10000 });
http.interceptors.request.use((config) => {
  const token =
    sessionStorage.getItem("mdms.token") || localStorage.getItem("mdms.token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
export default http;
