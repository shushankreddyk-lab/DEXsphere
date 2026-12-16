import { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { encryptContact } from '../lib/crypto';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [studentId, setStudentId] = useState(null);
  const [loading, setLoading] = useState(Boolean(isSupabaseConfigured && supabase));
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [pendingOpportunity, setPendingOpportunity] = useState(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref')?.trim().toUpperCase();
      if (ref && /^DEX[A-Z0-9]{8}$/.test(ref)) {
        localStorage.setItem('dexsphere_ref', ref);
      }
    } catch {
      // Ignore storage restrictions
    }

    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserData(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserData(session.user.id);
      } else {
        setProfile(null);
        setStudentId(null);
        setLoading(false);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function fetchUserData(userId) {
    setLoading(true);
    const [{ data: prof }, { data: sid }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('student_ids').select('*').eq('user_id', userId).single(),
    ]);
    setProfile(prof ?? null);
    setStudentId(sid ?? null);
    setLoading(false);
  }

  function openAuthModal(opportunity = null) {
    setPendingOpportunity(opportunity);
    setAuthModalOpen(true);
  }

  function closeAuthModal() {
    setAuthModalOpen(false);
  }

  function openOnboarding() {
    setOnboardingOpen(true);
  }

  function closeOnboarding() {
    setOnboardingOpen(false);
  }

  async function signIn(email, password) {
    if (lockedUntil && Date.now() < lockedUntil) {
      const secs = Math.ceil((lockedUntil - Date.now()) / 1000);
      throw new Error(`Account temporarily locked. Try again in ${secs}s.`);
    }

    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.');
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const next = failedAttempts + 1;
      setFailedAttempts(next);
      if (next >= 5) {
        setLockedUntil(Date.now() + 60_000);
        throw new Error('5 consecutive failed attempts. Account locked for 60 seconds.');
      }
      throw error;
    }

    setFailedAttempts(0);
    setLockedUntil(null);
    await fetchUserData(data.user.id);
    setAuthModalOpen(false);
    return data;
  }

  async function signUpStudent({ email, password, fullName, college, yearOfStudy, skillTrack, privateContact }) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.');
    }

    // Encrypt private contact client-side with AES-GCM 256 before transmission
    const { iv, ciphertext } = await encryptContact(privateContact, password, email);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          college,
          year_of_study: yearOfStudy,
          skill_track: skillTrack,
        },
      },
    });

    if (error) throw error;

    if (data.user) {
      let savedRef = null;
      try {
        savedRef = localStorage.getItem('dexsphere_ref');
      } catch {
        savedRef = null;
      }
      const { error: profileError } = await supabase.from('profiles').insert({
        id: data.user.id,
        email,
        full_name: fullName,
        college,
        year_of_study: Number(yearOfStudy),
        skill_track: skillTrack,
        role: 'student',
        encrypted_contact_iv: iv,
        encrypted_contact_cipher: ciphertext,
        ...(savedRef ? { referred_by_dex_id: savedRef } : {}),
      });
      if (profileError) throw profileError;
      await fetchUserData(data.user.id);
    }

    setAuthModalOpen(false);
    return data;
  }

  async function signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    setStudentId(null);
    setPendingOpportunity(null);
  }

  async function signInWithOAuth(provider) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.');
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) throw error;
  }

  async function signInWithMagicLink(email) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.');
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) throw error;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        studentId,
        loading,
        authModalOpen,
        onboardingOpen,
        pendingOpportunity,
        openAuthModal,
        closeAuthModal,
        openOnboarding,
        closeOnboarding,
        setPendingOpportunity,
        signIn,
        signUpStudent,
        signInWithOAuth,
        signInWithMagicLink,
        signOut,
        refreshProfile: () => user && fetchUserData(user.id),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
