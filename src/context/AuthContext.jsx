import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileFor, setProfileFor] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    // Hand the new session to React on the next tick. Running work inside this
    // callback can stall Supabase's auth lock and leave the page waiting.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setTimeout(() => setSession(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Load the profile row (name, phone, role) whenever the user changes
  const userId = session?.user?.id ?? null
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    // Never leave the page waiting forever if the profile request hangs
    const giveUp = setTimeout(() => {
      if (!cancelled) setProfileFor(userId)
    }, 8000)
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        clearTimeout(giveUp)
        if (cancelled) return
        if (error) console.warn('Could not load profile:', error.message)
        setProfile(data)
        setProfileFor(userId)
      })
    return () => {
      cancelled = true
      clearTimeout(giveUp)
    }
  }, [userId])

  const currentProfile = userId && profileFor === userId ? profile : null
  // ready = we know who the visitor is, and their role if signed in
  const ready = !loading && (!userId || profileFor === userId)

  const value = {
    session,
    user: session?.user ?? null,
    profile: currentProfile,
    isAdmin: currentProfile?.role === 'admin',
    loading,
    ready,
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password, fullName) =>
      supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin + '/account' },
      }),
    signOut: () => supabase.auth.signOut(),
    resetPassword: (email) =>
      supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/account' }),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
