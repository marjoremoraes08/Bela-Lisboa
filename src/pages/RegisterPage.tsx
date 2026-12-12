import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Lock, Mail, User, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!nome.trim()) {
      setError('Informe seu nome completo.');
      return;
    }

    if (password.length < 9) {
      setError('A senha deve ter no mínimo 9 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setSubmitting(true);
    const result = await signUp(nome.trim(), email.trim(), password);
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    navigate('/dashboard', { replace: true });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-gradient-to-br from-[#FED8A6]/40 via-[#FFF9F2] to-[#DFC49B]/30">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-[#DFC49B]/60 p-8">
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-[#684627] text-[#FED8A6] flex items-center justify-center mb-3 shadow-sm">
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#684627]">
            Bela Lisboa
          </h1>
          <p className="text-sm text-[#9B7D61] mt-1">
            Crie sua conta para gerenciar seu salão
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#DAA38F]/20 border border-[#DAA38F] text-[#684627] text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="nome"
              className="block text-sm font-medium text-[#684627] mb-1.5"
            >
              Nome completo
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#9B7D61] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="nome"
                type="text"
                autoComplete="name"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome completo"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DFC49B] bg-[#FFF9F2]/50 text-[#684627] placeholder-[#9B7D61]/60 focus:outline-none focus:ring-2 focus:ring-[#DAA38F] focus:border-[#684627]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-[#684627] mb-1.5"
            >
              E-mail
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9B7D61] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DFC49B] bg-[#FFF9F2]/50 text-[#684627] placeholder-[#9B7D61]/60 focus:outline-none focus:ring-2 focus:ring-[#DAA38F] focus:border-[#684627]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-[#684627] mb-1.5"
            >
              Senha (mínimo 9 caracteres)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9B7D61] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={9}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DFC49B] bg-[#FFF9F2]/50 text-[#684627] placeholder-[#9B7D61]/60 focus:outline-none focus:ring-2 focus:ring-[#DAA38F] focus:border-[#684627]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-[#684627] mb-1.5"
            >
              Confirmar senha
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9B7D61] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={9}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="•••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#DFC49B] bg-[#FFF9F2]/50 text-[#684627] placeholder-[#9B7D61]/60 focus:outline-none focus:ring-2 focus:ring-[#DAA38F] focus:border-[#684627]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-[#684627] hover:bg-[#684627]/90 text-[#FED8A6] font-semibold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Criando conta...
              </>
            ) : (
              'Criar conta'
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#9B7D61]">
          Já tem conta?{' '}
          <Link
            to="/login"
            className="font-semibold text-[#684627] hover:underline"
          >
            Faça login
          </Link>
        </p>
      </div>
    </div>
  );
}

