import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api/endpoints';
import { pick } from '@/api/normalize';

const AdminSessionContext = createContext(null);
const PREVIEW_KEY = 'sesams.previewSession';

/** Roles the backend may return that are allowed into the admin shell.
 *  Adjust to match your FastAPI user model. */
const ADMIN_ROLES = ['admin', 'administrator', 'superadmin', 'super_admin', 'exam_admin', 'exam-admin', 'examcell', 'exam_cell'];

export function AdminSessionProvider({ children }) {

  const [session, setSession] = useState(() => {
    try {
      const token = sessionStorage.getItem('sesams.accessToken');

      if (token) {
        return {
          status: 'authenticated',
          user: {
            name: 'Administrator',
            email: '',
            role: 'admin',
          },
        };
      }

      if (sessionStorage.getItem(PREVIEW_KEY) === '1') {
        return {
          status: 'preview',
          user: {
            name: 'Preview administrator',
            email: '',
            role: 'preview',
          },
        };
      }
    } catch {
      /* storage unavailable */
    }

    return { status: 'signed_out', user: null };
  });

  const [activity, setActivity] = useState([]);
  const tokenRef = useRef(null);

  const pushActivity = useCallback((label) => {
    setActivity((prev) => [{ id: `${Date.now()}-${Math.random()}`, label, at: new Date().toISOString() }, ...prev].slice(0, 8));
  }, []);

  const signIn = useCallback(
    async (email, password) => {
      const data = await api.login(email, password);
      const record = data && typeof data === 'object' ? data : {};
      const user = record.user && typeof record.user === 'object' ? record.user : record;
      const role = String(pick(user, ['role', 'user_role', 'user_type'], '')).toLowerCase();
      if (role && !ADMIN_ROLES.includes(role)) {
        throw new Error(`This account has the role "${role}", which is not an examination administrator role.`);
      }
      const token = pick(record, ['access_token', 'token', 'accessToken', 'jwt'], null);

      if (!token) {
        throw new Error('Login succeeded but the backend did not return an access token.');
      }

      tokenRef.current = token;
      sessionStorage.setItem('sesams.accessToken', token);
      const next = {
        status: 'authenticated',
        user: {
          name: pick(user, ['full_name', 'name', 'username', 'user_name'], email),
          email: pick(user, ['email', 'username'], email),
          role: role || 'admin',
        },
      };
      setSession(next);
      return next.user;
    },
    [],
  );

  const signOut = useCallback(() => {
    tokenRef.current = null;
    try {
      sessionStorage.removeItem(PREVIEW_KEY);
    } catch {
      /* storage unavailable */
    }
    setSession({ status: 'signed_out', user: null });
  }, []);

  const enterPreview = useCallback(() => {
    try {
      sessionStorage.setItem(PREVIEW_KEY, '1');
    } catch {
      /* storage unavailable */
    }
    setSession({ status: 'preview', user: { name: 'Preview administrator', email: '', role: 'preview' } });
  }, []);

  const value = useMemo(
    () => ({
      status: session.status,
      user: session.user,
      isSignedIn: session.status !== 'signed_out',
      isPreview: session.status === 'preview',
      activity,
      pushActivity,
      signIn,
      signOut,
      enterPreview,
    }),
    [session, activity, pushActivity, signIn, signOut, enterPreview],
  );

  return <AdminSessionContext.Provider value={value}>{children}</AdminSessionContext.Provider>;
}

export function useAdminSession() {
  const context = useContext(AdminSessionContext);
  if (!context) throw new Error('useAdminSession must be used inside AdminSessionProvider');
  return context;
}