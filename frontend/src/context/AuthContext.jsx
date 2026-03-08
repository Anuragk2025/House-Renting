import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { apiClient, parseApiError } from "@/api/client";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem("househunt_token"));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("househunt_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoading, setIsLoading] = useState(Boolean(token));

  useEffect(() => {
    const initializeUser = async () => {
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const response = await apiClient.get("/auth/me");
        setUser(response.data);
        localStorage.setItem("househunt_user", JSON.stringify(response.data));
      } catch {
        localStorage.removeItem("househunt_token");
        localStorage.removeItem("househunt_user");
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    initializeUser();
  }, [token]);

  const login = async (credentials) => {
    try {
      const response = await apiClient.post("/auth/login", credentials);
      localStorage.setItem("househunt_token", response.data.access_token);
      localStorage.setItem("househunt_user", JSON.stringify(response.data.user));
      setToken(response.data.access_token);
      setUser(response.data.user);
      return { success: true, user: response.data.user };
    } catch (error) {
      return { success: false, message: parseApiError(error) };
    }
  };

  const register = async (payload) => {
    try {
      const response = await apiClient.post("/auth/register", payload);
      localStorage.setItem("househunt_token", response.data.access_token);
      localStorage.setItem("househunt_user", JSON.stringify(response.data.user));
      setToken(response.data.access_token);
      setUser(response.data.user);
      return { success: true, user: response.data.user };
    } catch (error) {
      return { success: false, message: parseApiError(error) };
    }
  };

  const logout = () => {
    localStorage.removeItem("househunt_token");
    localStorage.removeItem("househunt_user");
    setToken(null);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      token,
      user,
      isLoading,
      isAuthenticated: Boolean(token && user),
      login,
      register,
      logout,
    }),
    [token, user, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
};
