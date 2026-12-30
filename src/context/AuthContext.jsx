'use client';

import React, { createContext, useContext, useState, useEffect, useSyncExternalStore } from 'react';

const AuthContext = createContext();

// External store event subscription for local storage
function subscribeAuthStore(callback) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener('pi-auth-update', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('pi-auth-update', callback);
  };
}

let lastRawAuth = null;
let cachedAuthSnapshot = { isLoggedIn: false, user: null };

function getClientAuthSnapshot() {
  if (typeof window === 'undefined') return { isLoggedIn: false, user: null };
  try {
    const raw = localStorage.getItem('pi-auth-state');
    if (raw !== lastRawAuth) {
      lastRawAuth = raw;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.user?.email !== 'iamharriswalter@gmail.com' && parsed?.isLoggedIn && parsed?.user) {
          cachedAuthSnapshot = { isLoggedIn: true, user: parsed.user };
        } else {
          cachedAuthSnapshot = { isLoggedIn: false, user: null };
        }
      } else {
        cachedAuthSnapshot = { isLoggedIn: false, user: null };
      }
    }
  } catch (_) {
    cachedAuthSnapshot = { isLoggedIn: false, user: null };
  }
  return cachedAuthSnapshot;
}

const SERVER_AUTH_SNAPSHOT = { isLoggedIn: false, user: null };
function getServerAuthSnapshot() {
  return SERVER_AUTH_SNAPSHOT;
}

export function AuthProvider({ children }) {
  // useSyncExternalStore guarantees SSR and client hydration output match exactly
  const authState = useSyncExternalStore(subscribeAuthStore, getClientAuthSnapshot, getServerAuthSnapshot);
  const user = authState.user;
  const isLoggedIn = authState.isLoggedIn;

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('signin'); // 'signin' | 'create' | 'verify' | 'signout'
  const [pendingEmail, setPendingEmail] = useState('');

  const saveState = (loggedIn, userData) => {
    try {
      if (loggedIn && userData) {
        localStorage.setItem('pi-auth-state', JSON.stringify({
          isLoggedIn: loggedIn,
          user: userData
        }));
      } else {
        localStorage.removeItem('pi-auth-state');
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('pi-auth-update'));
      }
    } catch (_) {}
  };

  /**
   * Sign In via backend API (triggers security login email notification)
   */
  const signIn = async (email, password, role) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const isDakoreAdmin = cleanEmail === 'ekpendudakore@gmail.com';

    // Validate admin credentials upfront if admin email
    if (isDakoreAdmin && password !== 'ladydakore@artellium90') {
      return { success: false, error: 'Invalid admin credentials. Please enter the correct password.' };
    }

    try {
      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password, role })
      });
      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Invalid credentials.' };
      }

      saveState(true, data.user);
      setIsAuthModalOpen(false);
      return { 
        success: true, 
        user: data.user, 
        isAdmin: data.isAdmin || data.user?.role === 'admin', 
        redirectTo: data.redirectTo || '/dashboard' 
      };
    } catch (err) {
      // Local fallback for super admin in isolated dev environments
      if (isDakoreAdmin && password === 'ladydakore@artellium90') {
        const adminUser = {
          displayName: 'Dakore Ekpendu',
          fullName: 'Dakore Ekpendu',
          email: 'Ekpendudakore@gmail.com',
          role: 'admin',
          joinedDate: 'September 2026',
          bio: 'Executive Director & Chief Editor',
          avatarInitial: 'D'
        };
        saveState(true, adminUser);
        setIsAuthModalOpen(false);
        return { success: true, user: adminUser, isAdmin: true, redirectTo: '/admin' };
      }
      return { success: false, error: err.message || 'Network error during sign-in.' };
    }
  };

  const loginAsAdmin = (email, password) => {
    return signIn(email, password, 'admin');
  };

  /**
   * Create Account via backend API (triggers 6-digit OTP verification email via Resend)
   * DOES NOT log the user in automatically.
   */
  const createAccount = async ({ displayName, fullName, email, password }) => {
    const cleanEmail = (email || '').trim().toLowerCase();

    if (cleanEmail === 'ekpendudakore@gmail.com') {
      return signIn(email, password, 'admin');
    }

    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          fullName: fullName || displayName, 
          email: cleanEmail, 
          password 
        })
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to create account.' };
      }

      setPendingEmail(cleanEmail);
      setAuthModalMode('verify');
      return { 
        success: true, 
        pendingVerification: true, 
        email: cleanEmail, 
        message: data.message 
      };
    } catch (err) {
      return { success: false, error: err.message || 'Network error creating account.' };
    }
  };

  /**
   * Verify 6-digit OTP code (Activates account and logs user in)
   */
  const verifyCode = async (email, code) => {
    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email || pendingEmail, code })
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Verification failed.' };
      }

      // Account verified: Activate session and log user in
      saveState(true, data.user);
      setIsAuthModalOpen(false);
      return { 
        success: true, 
        user: data.user, 
        redirectTo: '/dashboard',
        message: data.message
      };
    } catch (err) {
      return { success: false, error: err.message || 'Network error verifying code.' };
    }
  };

  /**
   * Resend 6-digit verification code
   */
  const resendVerificationCode = async (email) => {
    try {
      const targetEmail = email || pendingEmail;
      const response = await fetch('/api/auth/resend-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail })
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to resend code.' };
      }

      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, error: err.message || 'Network error resending code.' };
    }
  };

  const signOut = () => {
    saveState(false, null);
    setIsAuthModalOpen(false);
  };

  const updateUserProfile = async (updates) => {
    if (!user?.email) return { success: false, error: 'Not signed in.' };
    const optimistic = {
      ...user,
      ...updates,
      avatarInitial: (updates.displayName || updates.fullName || user.displayName || user.email).charAt(0).toUpperCase()
    };

    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: user.email,
          displayName: optimistic.displayName,
          fullName: optimistic.fullName,
          bio: optimistic.bio,
          avatar: optimistic.avatar
        })
      });
      const data = await response.json();
      if (!response.ok || !data?.user) {
        return { success: false, error: data?.error || 'Failed to save profile to server.' };
      }

      saveState(true, data.user);
      try {
        localStorage.setItem(`pi_profile_${user.email.toLowerCase()}`, JSON.stringify({
          displayName: data.user.displayName || data.user.fullName,
          fullName: data.user.fullName || data.user.displayName,
          bio: data.user.bio || '',
          avatar: data.user.avatar || ''
        }));
        // Trigger article list refresh across all open tabs so updated bylines show immediately
        window.dispatchEvent(new CustomEvent('pisa_articles_updated', { detail: { profileUpdated: true } }));
        if ('BroadcastChannel' in window) {
          const bc = new BroadcastChannel('pisa_articles_channel');
          bc.postMessage({ profileUpdated: true });
          bc.close();
        }
      } catch (_) {}

      return { success: true, user: data.user };
    } catch (err) {
      return { success: false, error: err?.message || 'Network error updating profile.' };
    }
  };

  const refreshUserProfile = async () => {
    if (!user?.email) return null;
    try {
      const res = await fetch(`/api/profile?email=${encodeURIComponent(user.email)}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data?.user) {
        saveState(true, data.user);
        try {
          localStorage.setItem(`pi_profile_${user.email.toLowerCase()}`, JSON.stringify({
            displayName: data.user.displayName || data.user.fullName,
            fullName: data.user.fullName || data.user.displayName,
            bio: data.user.bio || '',
            avatar: data.user.avatar || ''
          }));
        } catch (_) {}
        return data.user;
      }
    } catch (_) {}
    return user;
  };

  // Automatically hydrate latest persisted profile from server on app load / login
  useEffect(() => {
    if (!isLoggedIn || !user?.email) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/profile?email=${encodeURIComponent(user.email)}`, { cache: 'no-store' });
        const data = await res.json();
        if (active && res.ok && data?.user) {
          const changed =
            data.user.displayName !== user.displayName ||
            data.user.fullName !== user.fullName ||
            data.user.bio !== user.bio ||
            (data.user.avatar || '') !== (user.avatar || '') ||
            data.user.role !== user.role;
          if (changed) {
            saveState(true, data.user);
          }
        }
      } catch (_) {}
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn, user?.email]);

  const openAuthModal = (mode = 'signin') => {
    if (isLoggedIn && mode !== 'create' && mode !== 'signin' && mode !== 'verify') {
      setAuthModalMode('signout');
    } else {
      setAuthModalMode(mode);
    }
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn,
        isAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        pendingEmail,
        setPendingEmail,
        openAuthModal,
        closeAuthModal,
        signIn,
        loginAsAdmin,
        createAccount,
        verifyCode,
        resendVerificationCode,
        updateUserProfile,
        refreshUserProfile,
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
