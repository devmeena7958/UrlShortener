import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:8080"
});

// Request Interceptor: Automatically attach the JWT token if present in localStorage
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers["Authorization"] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response Interceptor: Handle 401/403 unauthorized globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && (error.response.status === 401 || error.response.status === 403)) {
            localStorage.removeItem("token");
            localStorage.removeItem("username");
            // Dispatch custom event to notify App.jsx to reset auth state
            window.dispatchEvent(new Event("unauthorized"));
        }
        return Promise.reject(error);
    }
);

export default api;