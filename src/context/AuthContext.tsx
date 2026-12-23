
import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";

interface User {
  name: string;
  email: string;
  role: "admin";
}

interface LoginSuccess {
  success: true;
}

interface LoginFailure {
  success: false;
  message: string;
}

type LoginResult = LoginSuccess | LoginFailure;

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

  const [loading, setLoading] = useState<boolean>(false);

  const login = async (
    email: string,
    password: string,
    rememberMe: boolean,
  ): Promise<LoginResult> => {
    setLoading(true);

    try {
      if (
        email.trim().toLowerCase() === "shakirashaki436@gmail.com" &&
        password === "11111111"
      ) {
        const userData: User = {
          name: "Admin",
          email: "admin@invora.com",
          role: "admin",
        };

        localStorage.removeItem("invora_user");
        sessionStorage.removeItem("invora_user");

        if (rememberMe) {
          localStorage.setItem("invora_user", JSON.stringify(userData));
        } else {
          sessionStorage.setItem("invora_user", JSON.stringify(userData));
        }

        setUser(userData);

        return { success: true };
      }

      return {
        success: false,
        message: "Invalid email or password.",
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = (): void => {
    localStorage.removeItem("invora_user");
    sessionStorage.removeItem("invora_user");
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
