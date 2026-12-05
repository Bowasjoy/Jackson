import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AdminAuthContextValue {
  isConfigured: boolean;
  isLoading: boolean;
  session: Session | null;
  user: User | null;
  isAdmin: boolean;
  adminName: string | null;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  refreshAdminStatus: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminName, setAdminName] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifySeqRef = useRef(0);
  const isAdminRef = useRef(false);

  const verifyAdminForSession = useCallback(async (activeSession: Session | null) => {
    const seq = ++verifySeqRef.current;

    if (!supabase || !activeSession) {
      setSession(null);
      setIsAdmin(false);
      isAdminRef.current = false;
      setAdminName(null);
      setIsLoading(false);
      return;
    }

    setSession(activeSession);

    try {
      const { data: adminAllowed, error: rpcError } = await supabase.rpc('is_wedding_admin');
      if (seq !== verifySeqRef.current) return;

      if (rpcError) {
        setIsAdmin(false);
        isAdminRef.current = false;
        setAdminName(null);
        setAuthError(rpcError.message || 'Unable to verify administrator permissions.');
        setIsLoading(false);
        return;
      }

      const verified = Boolean(adminAllowed);
      setIsAdmin(verified);
      isAdminRef.current = verified;

      if (!verified) {
        setAdminName(null);
        setAuthError('This account is not authorised as a wedding administrator.');
        setIsLoading(false);
        return;
      }

      setAuthError(null);

      // Load optional admin full name from admin_users
      const { data: profile } = await supabase
        .from('admin_users')
        .select('full_name')
        .eq('user_id', activeSession.user.id)
        .maybeSingle();

      if (seq !== verifySeqRef.current) return;
      setAdminName(profile?.full_name ?? activeSession.user.email ?? 'Wedding Admin');
    } catch (err) {
      if (seq !== verifySeqRef.current) return;
      setIsAdmin(false);
      isAdminRef.current = false;
      setAdminName(null);
      setAuthError(err instanceof Error ? err.message : 'Failed to verify admin session.');
    } finally {
      if (seq === verifySeqRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setAuthError(error.message);
        setIsLoading(false);
        return;
      }
      void verifyAdminForSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      if (!nextSession) {
        verifySeqRef.current += 1;
        setSession(null);
        setIsAdmin(false);
        isAdminRef.current = false;
        setAdminName(null);
        setIsLoading(false);
        return;
      }
      // Keep active admin routes mounted during silent token refreshes
      if (!isAdminRef.current) {
        setIsLoading(true);
      }
      void verifyAdminForSession(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [verifyAdminForSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Supabase is not configured. Please enter VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      };
    }

    setAuthError(null);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (!data.session) {
      return { ok: false, error: 'Sign-in did not establish an active session.' };
    }

    const { data: adminAllowed, error: rpcError } = await supabase.rpc('is_wedding_admin');
    if (rpcError) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: rpcError.message || 'Unable to verify administrator permission.',
      };
    }

    if (!adminAllowed) {
      await supabase.auth.signOut();
      setSession(null);
      setIsAdmin(false);
      isAdminRef.current = false;
      setAdminName(null);
      return {
        ok: false,
        error: 'Access denied. This account is not listed in the wedding admin registry.',
      };
    }

    await verifyAdminForSession(data.session);
    return { ok: true };
  }, [verifyAdminForSession]);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setIsAdmin(false);
    setAdminName(null);
    setAuthError(null);
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    if (!supabase) return;
    setIsLoading(true);
    const { data } = await supabase.auth.getSession();
    await verifyAdminForSession(data.session);
  }, [verifyAdminForSession]);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      isLoading,
      session,
      user: session?.user ?? null,
      isAdmin,
      adminName,
      authError,
      signIn,
      signOut,
      refreshAdminStatus,
    }),
    [isLoading, session, isAdmin, adminName, authError, signIn, signOut, refreshAdminStatus]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
}
