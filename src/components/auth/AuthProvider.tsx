'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';

// ── Types ───────────────────────────────────────────────────────────────
interface AuthUser {
  userId: string;
  email?: string;
  isGuest: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isGuest: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  confirmSignUp: (email: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ── Demo guest data ─────────────────────────────────────────────────────
const GUEST_USER: AuthUser = {
  userId: 'guest-demo-user',
  email: undefined,
  isGuest: true,
};

const GUEST_STORAGE_KEY = 'vayu-guest-mode';

// ── Provider ────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    async function checkAuth() {
      try {
        // Check guest mode first
        if (typeof window !== 'undefined' && sessionStorage.getItem(GUEST_STORAGE_KEY)) {
          setUser(GUEST_USER);
          setIsLoading(false);
          return;
        }

        // Try Amplify auth
        const { getCurrentUser } = await import('aws-amplify/auth');
        const amplifyUser = await getCurrentUser();
        setUser({
          userId: amplifyUser.userId,
          email: amplifyUser.signInDetails?.loginId,
          isGuest: false,
        });
      } catch {
        // Not authenticated
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }
    checkAuth();
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { signIn: amplifySignIn } = await import('aws-amplify/auth');
    const result = await amplifySignIn({ username: email, password });
    if (result.isSignedIn) {
      const { getCurrentUser } = await import('aws-amplify/auth');
      const amplifyUser = await getCurrentUser();
      setUser({
        userId: amplifyUser.userId,
        email: amplifyUser.signInDetails?.loginId ?? email,
        isGuest: false,
      });
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { signUp: amplifySignUp } = await import('aws-amplify/auth');
    const result = await amplifySignUp({ username: email, password });
    return { needsConfirmation: !result.isSignUpComplete };
  }, []);

  const confirmSignUp = useCallback(async (email: string, code: string) => {
    const { confirmSignUp: amplifyConfirm } = await import('aws-amplify/auth');
    await amplifyConfirm({ username: email, confirmationCode: code });
  }, []);

  const signOut = useCallback(async () => {
    if (user?.isGuest) {
      sessionStorage.removeItem(GUEST_STORAGE_KEY);
      setUser(null);
      return;
    }
    const { signOut: amplifySignOut } = await import('aws-amplify/auth');
    await amplifySignOut();
    setUser(null);
  }, [user]);

  const continueAsGuest = useCallback(() => {
    sessionStorage.setItem(GUEST_STORAGE_KEY, 'true');
    setUser(GUEST_USER);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isGuest: user?.isGuest ?? false,
      isAuthenticated: user !== null,
      isLoading,
      signIn,
      signUp,
      confirmSignUp,
      signOut,
      continueAsGuest,
    }),
    [user, isLoading, signIn, signUp, confirmSignUp, signOut, continueAsGuest],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ── Hook ────────────────────────────────────────────────────────────────
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
