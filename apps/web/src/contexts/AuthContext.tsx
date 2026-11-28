import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuthUser, LoginInput, RegisterInput } from '@sinapse/shared';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '@/services/auth.service';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  login: (input: LoginInput) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser?: AuthUser | null;
}) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(() => initialUser ?? null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(() => initialUser === undefined);

  const refreshUser = useCallback(async () => {
    const me = await fetchCurrentUser();
    setUser(me);
    return me;
  }, []);

  useEffect(() => {
    if (initialUser !== undefined) {
      return;
    }
    let active = true;
    void fetchCurrentUser().then((me) => {
      if (!active) return;
      setUser(me);
      setIsLoadingAuth(false);
    });
    return () => {
      active = false;
    };
  }, [initialUser]);

  const login = useCallback(
    async (input: LoginInput) => {
      const logged = await loginUser(input);
      setUser(logged);
      await queryClient.invalidateQueries();
      return logged;
    },
    [queryClient],
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const created = await registerUser(input);
      setUser(created);
      await queryClient.invalidateQueries();
      return created;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoadingAuth,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
