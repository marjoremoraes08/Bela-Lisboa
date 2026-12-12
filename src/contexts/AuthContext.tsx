import React, { createContext, useContext, useEffect, useState } from 'react';
import { neon } from '../lib/neon';

interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (nome: string, email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      try {
        const { data } = await neon.auth.getSession();
        if (mounted && data?.user) {
          setUser({
            id: data.user.id,
            email: data.user.email,
            name: data.user.name,
          });
        }
      } catch {
        // Sessão ausente ou expirada
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadSession();
    return () => {
      mounted = false;
    };
  }, []);

  async function signIn(email: string, password: string): Promise<{ error: string | null }> {
    try {
      const { data, error } = await neon.auth.signIn.email({
        email,
        password,
      });

      if (error || !data?.user) {
        return { error: error?.message || 'E-mail ou senha inválidos.' };
      }

      setUser({
        id: data.user.id,
        email: data.user.email,
        name: data.user.name,
      });

      return { error: null };
    } catch {
      return { error: 'Não foi possível realizar o login. Tente novamente.' };
    }
  }

  async function signUp(
    nome: string,
    email: string,
    password: string
  ): Promise<{ error: string | null }> {
    try {
      const { data, error } = await neon.auth.signUp.email({
        email,
        password,
        name: nome,
      });

      if (error || !data?.user) {
        return { error: error?.message || 'Não foi possível criar a conta.' };
      }

      // Salva o registro da profissional na tabela profissionais do Neon
      const { error: dbError } = await neon.from('profissionais').insert({
        auth_user_id: data.user.id,
        nome,
        email,
        nome_salao: 'Bela Lisboa',
      });

      if (dbError) {
        return {
          error:
            'Conta criada, mas houve um erro ao salvar seu perfil. Tente fazer login.',
        };
      }

      setUser({
        id: data.user.id,
        email: data.user.email,
        name: data.user.name ?? nome,
      });

      return { error: null };
    } catch {
      return { error: 'Ocorreu um erro inesperado ao criar sua conta.' };
    }
  }

  async function signOut() {
    try {
      await neon.auth.signOut();
    } finally {
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}

