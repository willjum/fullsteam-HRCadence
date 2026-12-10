import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { auth, db } from "./firebase";
import { isAllowedEmail } from "./constants";
import type { AppUser } from "../types/models";

interface AuthContextValue {
  user: FirebaseUser | null;
  /** The users/{email} doc — role + territories. null = signed in but not provisioned. */
  appUser: AppUser | null;
  loading: boolean; // true until BOTH firebase auth AND the users doc have resolved
  error: string | null;
  signIn: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  appUser: null,
  loading: true,
  error: null,
  signIn: async () => {},
  signOutUser: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [docLoading, setDocLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (u && !isAllowedEmail(u.email)) {
        await signOut(auth);
        setUser(null);
        setError("Please sign in with your Full Steam work account.");
      } else {
        setUser(u);
        if (u) setError(null);
      }
      setAuthLoading(false);
    });
  }, []);

  // Live-subscribe to my users doc (role changes apply without re-login).
  useEffect(() => {
    if (!user?.email) {
      setAppUser(null);
      return;
    }
    setDocLoading(true);
    const unsub = onSnapshot(
      doc(db, "users", user.email.toLowerCase()),
      (snap) => {
        // Deactivated users are treated as not provisioned (rules deny them too).
        const ok = snap.exists() && snap.data().active !== false;
        setAppUser(ok ? ({ ...snap.data(), email: snap.id } as AppUser) : null);
        setDocLoading(false);
      },
      () => {
        setAppUser(null);
        setDocLoading(false);
      }
    );
    return unsub;
  }, [user?.email]);

  const signIn = async () => {
    setError(null);
    const provider = new GoogleAuthProvider();
    // All Full Steam entity domains live under ONE Workspace — hd:"*" shows
    // them all; isAllowedEmail is the client-side gate, firestore.rules the real one.
    provider.setCustomParameters({ prompt: "select_account", hd: "*" });
    try {
      await signInWithPopup(auth, provider);
    } catch (e: any) {
      if (e?.code !== "auth/popup-closed-by-user") {
        setError(e?.message ?? "Sign-in failed. Try again.");
      }
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        appUser,
        loading: authLoading || docLoading,
        error,
        signIn,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
