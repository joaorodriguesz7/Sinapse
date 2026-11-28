import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'motion/react';
import { ArrowRight, Info, Lock, Mail, User } from 'lucide-react';
import { registerInputSchema, type RegisterInput } from '@sinapse/shared';
import { Badge, LiquidGlassSurface, MagneticButton, SinapseLogo } from '@sinapse/ui';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/contexts/AuthContext';
import { ApiClientError, HAS_CONFIGURED_API } from '@/services/api-client';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register: registerAccount } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerInputSchema),
  });

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    try {
      await registerAccount(values);
      navigate('/onboarding');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError('Não foi possível criar sua conta agora.');
      }
    }
  };

  return (
    <div className="sinapse-ambient-backdrop flex min-h-screen flex-col justify-between bg-[var(--sinapse-bg-canvas)] px-4 py-6 text-[var(--sinapse-text-primary)] sm:px-6">
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link to="/" className="focus-visible:outline-none">
          <SinapseLogo size={24} showWordmark />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle compact />
          <Link
            to="/app"
            className="text-xs font-medium text-[var(--sinapse-text-secondary)] hover:text-[var(--sinapse-text-primary)]"
          >
            Explorar sem conta
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto my-8 w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <LiquidGlassSurface variant="modal" className="p-6 sm:p-8">
            <Badge tone="accent" className="mb-3">
              Domine sua rotina, supere seus limites.
            </Badge>
            <h1 className="text-2xl font-semibold tracking-[-0.03em]">Criar conta no Sinapse</h1>
            <p className="mt-1.5 text-sm text-[var(--sinapse-text-secondary)]">
              Configure seu objetivo, metas e disciplinas em menos de um minuto.
            </p>

            {!HAS_CONFIGURED_API ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--sinapse-accent)]/30 bg-[var(--sinapse-accent-soft)] p-3 text-xs text-[var(--sinapse-text-secondary)]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sinapse-accent)]" />
                <span>
                  Este deploy está operando em modo demonstração estático.{' '}
                  <Link
                    to="/onboarding"
                    className="font-semibold text-[var(--sinapse-accent)] underline"
                  >
                    Configurar workspace sem cadastro
                  </Link>
                  .
                </span>
              </div>
            ) : null}

            <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="register-name"
                  className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]"
                >
                  Nome completo
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--sinapse-text-muted)]" />
                  <input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Seu nome"
                    {...register('name')}
                    className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                  />
                </div>
                {errors.name ? (
                  <p className="mt-1 text-xs text-rose-400">{errors.name.message}</p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]"
                >
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--sinapse-text-muted)]" />
                  <input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="voce@exemplo.com"
                    {...register('email')}
                    className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                  />
                </div>
                {errors.email ? (
                  <p className="mt-1 text-xs text-rose-400">{errors.email.message}</p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="register-password"
                  className="mb-1.5 block text-xs font-medium text-[var(--sinapse-text-secondary)]"
                >
                  Senha (mínimo 8 caracteres)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--sinapse-text-muted)]" />
                  <input
                    id="register-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    {...register('password')}
                    className="w-full rounded-xl border border-[var(--sinapse-border)] bg-[var(--sinapse-bg-secondary)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--sinapse-text-primary)] focus:border-[var(--sinapse-accent)] focus:outline-none"
                  />
                </div>
                {errors.password ? (
                  <p className="mt-1 text-xs text-rose-400">{errors.password.message}</p>
                ) : null}
              </div>

              {serverError ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {serverError}
                </div>
              ) : null}

              <MagneticButton
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Criando workspace...' : 'Criar conta e configurar'}
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
            </form>

            <div className="mt-6 border-t border-[var(--sinapse-border)] pt-4 text-center text-xs text-[var(--sinapse-text-secondary)]">
              Já possui conta?{' '}
              <Link
                to="/entrar"
                className="font-semibold text-[var(--sinapse-accent)] hover:underline"
              >
                Fazer login
              </Link>
            </div>
          </LiquidGlassSurface>
        </motion.div>
      </main>

      <footer className="relative z-10 text-center text-[11px] text-[var(--sinapse-text-muted)]">
        Sinapse · Personal Study Workspace
      </footer>
    </div>
  );
}
