
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import api from "../lib/axios";

interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "user";
}

interface LoginSuccess {
  success: true;
}

interface LoginFailure {
  success: false;
  message: string;
}

type LoginResult = LoginSuccess | LoginFailure;

interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (
    email: string,
    password: string,
    rememberMe: boolean,
  ) => Promise<LoginResult>;
  logout: () => void;
}

interface AuthProviderProps {
  children: ReactNode;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const savedUser =
        localStorage.getItem("invora_user") ||
        sessionStorage.getItem("invora_user");

      return savedUser ? (JSON.parse(savedUser) as User) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const restoreSession = async () => {
      const refreshToken =
        localStorage.getItem("invora_refresh") ||
        sessionStorage.getItem("invora_refresh");

      if (!refreshToken) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const response = await api.get<User>("auth/me/");

        setUser(response.data);

        const storage = localStorage.getItem("invora_refresh")
          ? localStorage
          : sessionStorage;

        storage.setItem("invora_user", JSON.stringify(response.data));
      } catch {
        setUser(null);

        localStorage.removeItem("invora_user");
        sessionStorage.removeItem("invora_user");
      } finally {
        setLoading(false);
      }
    };

    void restoreSession();
  }, []);

  const login = async (
    email: string,
    password: string,
    rememberMe: boolean,
  ): Promise<LoginResult> => {
    setLoading(true);

    try {
      const response = await api.post<LoginResponse>("auth/login/", {
        email: email.trim().toLowerCase(),
        password,
      });

      const { access, refresh, user: userData } = response.data;

      localStorage.removeItem("invora_user");
      localStorage.removeItem("invora_access");
      localStorage.removeItem("invora_refresh");

      sessionStorage.removeItem("invora_user");
      sessionStorage.removeItem("invora_access");
      sessionStorage.removeItem("invora_refresh");

      const storage = rememberMe ? localStorage : sessionStorage;

      storage.setItem("invora_user", JSON.stringify(userData));
      storage.setItem("invora_access", access);
      storage.setItem("invora_refresh", refresh);

      setUser(userData);

      return { success: true };
    } catch (error: unknown) {
      if (typeof error === "object" && error !== null && "response" in error) {
        const apiError = error as {
          response?: {
            status?: number;
            data?: {
              detail?: string;
            };
          };
        };

        if (apiError.response?.status === 401) {
          return {
            success: false,
            message: "Invalid email or password.",
          };
        }

        return {
          success: false,
          message:
            apiError.response?.data?.detail ||
            "Unable to connect to the server. Please try again.",
        };
      }

      return {
        success: false,
        message: "Unable to connect to the server. Please try again.",
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = (): void => {
    localStorage.removeItem("invora_user");
    localStorage.removeItem("invora_access");
    localStorage.removeItem("invora_refresh");

    sessionStorage.removeItem("invora_user");
    sessionStorage.removeItem("invora_access");
    sessionStorage.removeItem("invora_refresh");

    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};
