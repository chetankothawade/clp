import http from "../utils/http";

const authService = {
  login: (payload) => http.post("login", payload),

  register: (payload) => http.post("register", payload),

  logout: (role) => http.post("logout", { role }),

  forgotPassword: (payload) => http.post("forgot-password", payload),

  resetPassword: (payload, token = "") => {
    const cleanToken = String(token || payload?.token || "").trim();
    const endpoint = cleanToken ? `reset-password/${encodeURIComponent(cleanToken)}` : "reset-password";
    return http.put(endpoint, payload);
  },
};

export default authService;
