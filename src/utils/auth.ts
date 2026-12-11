import { useEffect, useState } from 'react';

const API_BASE = (import.meta.env.VITE_AI_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export interface Session {
  authRequired: boolean;
  loggedIn: boolean;
  username: string | null;
}

/** The login state from the server. Null while loading, or when there is no server (static hosting). */
export function useSession(): Session | null {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`${API_BASE}/api/session`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((s: Session | null) => {
        if (alive && s && typeof s.authRequired === 'boolean') setSession(s);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return session;
}

/** Change the login password (and optionally the username). Returns the username to use from now on. */
export async function changePassword(currentPassword: string, newPassword: string, newUsername: string) {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ currentPassword, newPassword, newUsername }),
    });
  } catch {
    throw new Error('Could not reach the server. Check your internet connection.');
  }
  const data = (await res.json().catch(() => null)) as { ok?: boolean; username?: string; error?: string } | null;
  if (!res.ok || !data?.ok) throw new Error(data?.error || 'Could not change the password. Please try again.');
  return data.username ?? newUsername;
}

export async function logout() {
  try {
    await fetch(`${API_BASE}/api/logout`, { method: 'POST', credentials: 'same-origin' });
  } finally {
    // The server now answers with the login page.
    window.location.replace('/');
  }
}
