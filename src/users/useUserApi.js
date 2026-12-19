import { useMemo } from 'react';
import { useAuth } from '../auth/AuthContext.js';
import { createUserApi } from './userApi.js';

export function useUserApi() {
  const { getToken } = useAuth();
  return useMemo(() => createUserApi(getToken), [getToken]);
}
