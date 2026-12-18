import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

export function useFindMyPartAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useFindMyPartAuth must be used inside AuthProvider.');
  }
  return ctx;
}
