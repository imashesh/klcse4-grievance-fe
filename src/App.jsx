import { useState, useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { login as loginAPI, logout as logoutAPI } from "./api";
import useHashRouter from "./hooks/useHashRouter";
import LoginScreen from "./components/LoginScreen";
import Shell from "./components/Shell";

const STORAGE_KEY = "kl_grievance_user";

function getSavedUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) { const user = JSON.parse(raw); return user?.accessToken ? user : null; }
  } catch { /* ignore corrupt data */ }
  return null;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(getSavedUser);
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getSavedUser()));
  const [loginError, setLoginError] = useState("");
  const [toast, setToast] = useState(null);

  // Determine default path based on whether user is logged in
  const defaultPath = currentUser ? "/dashboard" : "/login";
  const { path, navigate, replace } = useHashRouter(defaultPath);

  useEffect(() => {
    const saved = getSavedUser();
    if (!saved) return;
    let active = true;
    fetch("https://klgreviancebackend-production.up.railway.app/api/auth/me", {headers:{Authorization:`Bearer ${saved.accessToken}`},cache:"no-store"})
      .then(async response => { if (!response.ok) throw new Error("Session verification failed"); return response.json(); })
      .then(profile => {if(active){localStorage.setItem(STORAGE_KEY,JSON.stringify(profile));setCurrentUser(profile);}})
      .catch(() => {if(active){localStorage.removeItem(STORAGE_KEY);setCurrentUser(null);setLoginError("Please sign in again to refresh your session and role permissions.");}})
      .finally(() => {if(active)setCheckingSession(false);});
    return () => {active=false;};
  }, []);

  // Keep localStorage in sync with currentUser
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [currentUser]);

  // When user logs in or out, sync the hash path
  useEffect(() => {
    if (currentUser && (path === "/welcome" || path === "/login")) {
      replace("/dashboard");
    }
    if (!currentUser && path.startsWith("/dashboard")) {
      replace("/login");
    }
  }, [currentUser, path, replace]);

  function showToast(msg, kind = "success") {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 3200);
  }

  async function handleLogin(id, password) {
    try {
      const user = await loginAPI(id, password);
      setLoginError("");
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      setCurrentUser(user);
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.error || "Login failed. Please try again.";
      setLoginError(msg);
    }
  }

  function handleLogout() {
    void logoutAPI().catch(() => {});
    setCurrentUser(null);
    navigate("/login");
  }

  if (checkingSession) return <main style={{padding:32,textAlign:"center"}}>Verifying your session and workspace permissions…</main>;

  // --- Routing logic ---
  // Not logged in: always show the sign-in page directly.
  // Old #/welcome links are redirected to #/login.
  if (!currentUser) {
    if (path !== "/login") {
      replace("/login");
    }

    return (
      <LoginScreen
        onLogin={handleLogin}
        error={loginError}
        clearError={() => setLoginError("")}
      />
    );
  }

  // Logged in: show dashboard
  return (
    <>
      <Shell
        currentUser={currentUser}
        onLogout={handleLogout}
        showToast={showToast}
        navigate={navigate}
        currentPath={path}
      />
      {toast && <div className={`toast toast-${toast.kind}`}>{toast.msg}</div>}
    </>
  );
}
