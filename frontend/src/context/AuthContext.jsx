import React, { createContext, useContext, useState } from "react";

import { loginUser, registerUser } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Keep JWT in memory only so browser storage never holds session credentials.
  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");

  async function signIn(email, password) {
    const response = await loginUser({ email, password });
    setToken(response.access_token);
    setUser(response.user);
    return response.user;
  }

  async function register(displayName, email, password) {
    await registerUser({
      display_name: displayName,
      email,
      password,
    });
    return signIn(email, password);
  }

  function signOut() {
    setUser(null);
    setToken("");
  }

  return (
    <AuthContext.Provider value={{ user, token, signIn, register, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
