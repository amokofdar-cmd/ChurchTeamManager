import { supabase } from './supabase';

// Lazy-load OAuth modules — they require native modules (ExpoCryptoAES)
// that crash in Expo Go at import time
let makeRedirectUri: typeof import('expo-auth-session').makeRedirectUri | null = null;
let WebBrowser: typeof import('expo-web-browser') | null = null;
let QueryParams: { getQueryParams: (url: string) => { params: Record<string, string>; errorCode: string | null } } | null = null;

try {
  makeRedirectUri = require('expo-auth-session').makeRedirectUri;
  WebBrowser = require('expo-web-browser');
  QueryParams = require('expo-auth-session/build/QueryParams');
  WebBrowser?.maybeCompleteAuthSession();
} catch {
  // OAuth modules unavailable (Expo Go / missing native modules)
}

export async function signUp(email: string, password: string, fullName: string) {
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
    },
  });

  if (authError) throw authError;
  if (!authData.user) throw new Error('Registration failed');

  return authData;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: 'churchteam://reset-password',
  });

  if (error) throw error;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data.user;
}

export async function signInWithGoogle() {
  if (!makeRedirectUri || !WebBrowser || !QueryParams) {
    throw new Error('Google Sign-In is not available in Expo Go. Please use a development build.');
  }

  const redirectTo = makeRedirectUri();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) throw error;
  if (!data.url) throw new Error('No OAuth URL returned');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  if (result.type !== 'success' || !('url' in result)) {
    throw new Error('Google sign-in was cancelled');
  }

  const { params, errorCode } = QueryParams.getQueryParams(result.url);

  if (errorCode) throw new Error(errorCode);

  const { access_token, refresh_token } = params;
  if (!access_token) throw new Error('No access token returned');

  const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
    access_token,
    refresh_token: refresh_token ?? '',
  });

  if (sessionError) throw sessionError;
  return sessionData;
}
