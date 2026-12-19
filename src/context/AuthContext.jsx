import { createContext, useContext, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("invora_user")) || null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);

  const login = async (email, password, rememberMe) => {
    setLoading(true);

    try {
      if (
        email.trim().toLowerCase() === "shakirashaki436@gmail.com" &&
        password === "11111111"
      ) {
        const userData = {
          name: "Admin",
          email: "admin@invora.com",
          role: "admin",
        };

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

  const logout = () => {
    localStorage.removeItem("invora_user");
    sessionStorage.removeItem("invora_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
