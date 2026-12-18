import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [teacher, setTeacher] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadTeacher = async () => {
      try {
        const token = sessionStorage.getItem("token");

        if (token) {
          const response = await api.get("/auth/me");

          if (active) {
            setTeacher(response.data);
          }
        }
      } catch {
        if (active) {
          setTeacher(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const handleExpiry = () => {
      setTeacher(null);
    };

    window.addEventListener("auth-expired", handleExpiry);

    loadTeacher();

    return () => {
      active = false;
      window.removeEventListener("auth-expired", handleExpiry);
    };
  }, []);

  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    sessionStorage.setItem(
      "token",
      response.data.access_token
    );

    setTeacher(response.data.teacher);
  };

  const logout = () => {
    sessionStorage.removeItem("token");
    setTeacher(null);
  };

  return (
    <AuthContext.Provider
      value={{
        teacher,
        login,
        logout,
        loading,
        isAuthenticated: Boolean(teacher),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}