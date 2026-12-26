
import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

const isPublicTunnel =
  window.location.hostname === "jp4bmfcf-5173.inc1.devtunnels.ms";

const API_BASE_URL = isPublicTunnel
  ? "https://jp4bmfcf-8000.inc1.devtunnels.ms/api/"
  : "http://127.0.0.1:8000/api/";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

const refreshApi = axios.create({
  baseURL: API_BASE_URL,
});

interface RefreshResponse {
  access: string;
}

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const getAccessToken = () =>
  localStorage.getItem("invora_access") ||
  sessionStorage.getItem("invora_access");

const getRefreshToken = () =>
  localStorage.getItem("invora_refresh") ||
  sessionStorage.getItem("invora_refresh");

const saveAccessToken = (access: string) => {
  if (localStorage.getItem("invora_refresh")) {
    localStorage.setItem("invora_access", access);
  } else {
    sessionStorage.setItem("invora_access", access);
  }
};

api.interceptors.request.use((config) => {
  const accessToken = getAccessToken();

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("auth/login/") ||
      originalRequest.url?.includes("auth/refresh/")
    ) {
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const response = await refreshApi.post<RefreshResponse>(
        "auth/refresh/",
        { refresh: refreshToken },
      );

      const newAccessToken = response.data.access;

      saveAccessToken(newAccessToken);

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      localStorage.removeItem("invora_user");
      localStorage.removeItem("invora_access");
      localStorage.removeItem("invora_refresh");

      sessionStorage.removeItem("invora_user");
      sessionStorage.removeItem("invora_access");
      sessionStorage.removeItem("invora_refresh");

      window.location.href = "/login";

      return Promise.reject(refreshError);
    }
  },
);

export default api;
