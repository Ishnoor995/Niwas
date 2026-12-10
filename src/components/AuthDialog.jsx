import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, X, Lock, Mail, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  isFirebaseClientConfigured,
  missingFirebaseClientSettings,
} from '../config/firebase';

export default function AuthDialog() {
  const { authDialogOpen, authDialogMode, closeAuthDialog, login, register, signInWithGoogle } = useApp();
  if (!authDialogOpen) return null;

  return (
    <AuthDialogContent
      key={authDialogMode || 'login'}
      initialMode={authDialogMode === 'signup' ? 'signup' : 'login'}
      closeAuthDialog={closeAuthDialog}
      login={login}
      register={register}
      signInWithGoogle={signInWithGoogle}
    />
  );
}

function AuthDialogContent({ initialMode, closeAuthDialog, login, register, signInWithGoogle }) {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      if (mode === 'signup') {
        if (name.trim().length < 2) throw new Error('Please enter your name (at least 2 characters).');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        await register(name.trim(), email.trim(), password);
        closeAuthDialog();
      } else {
        if (!email.trim() || !password) throw new Error('Please enter both email and password.');
        await login(email.trim(), password);
        closeAuthDialog();
      }
    } catch (error) {
      setErrorMessage(error.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isFirebaseClientConfigured) {
      setErrorMessage(
        `Google Sign-In is almost ready: add ${missingFirebaseClientSettings.join(' & ')} from Firebase Console (project niwas-a7681 -> Project Settings -> Your Web App) to .env and restart the dev server.`
      );
      return;
    }
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
      closeAuthDialog();
    } catch (error) {
      const code = error?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMessage('Google sign-in popup was closed before completing authentication.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMessage('Browser blocked the Google sign-in popup. Allow popups for localhost and try again.');
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMessage('Add "localhost" to Firebase Console -> Authentication -> Settings -> Authorized domains.');
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMessage('Enable the Google sign-in provider in Firebase Console -> Authentication -> Sign-in method.');
      } else {
        setErrorMessage(error.message || 'Google sign-in failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeAuthDialog();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeAuthDialog]);

  const inputClass =
    'w-full rounded-xl border border-white/12 bg-[#0B0E0D] pl-10 pr-3 py-2.5 text-sm text-[#F4F5F3] placeholder:text-[#6E7872] focus:border-white/35 focus:outline-none focus:ring-4 focus:ring-white/10 transition-colors';

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-md"
      onClick={closeAuthDialog}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sign-in-title"
        className="animate-fade-in my-auto max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-[#121715] p-6 text-[#F4F5F3] shadow-[0_32px_90px_-15px_rgba(0,0,0,0.9),0_0_45px_-12px_rgba(52,211,153,0.2)] sm:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-500/15 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={closeAuthDialog}
            aria-label="Close sign in"
            className="rounded-full p-2 text-[#6E7872] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h2 id="sign-in-title" className="font-display mt-5 text-2xl font-medium tracking-tight text-white">
          {mode === 'signup' ? 'Create your Niwas account' : 'Sign in to Niwas'}
        </h2>
        <p className="mt-1.5 text-sm text-[#A1ABA5]">
          {mode === 'signup'
            ? 'Join India’s transparent, verified property marketplace.'
            : 'Access saved homes, verification history, and your listings.'}
        </p>

        {errorMessage && (
          <div role="alert" className="mt-5 rounded-xl border border-red-500/25 bg-red-500/15 p-3 text-xs leading-relaxed text-red-300">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-[#6E7872]" />
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder="e.g. Rajesh Kumar"
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#6E7872]" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6E7872]" />
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                placeholder="••••••••"
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-confirm-password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A1ABA5]">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#6E7872]" />
                <input
                  id="auth-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="••••••••"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full bg-[#F4F5F3] px-4 py-3 text-sm font-semibold text-[#0B0E0D] shadow-sm transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Please wait…' : mode === 'signup' ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[11px] font-medium tracking-widest text-[#6E7872]">
          <span className="h-px flex-1 bg-white/10" />
          OR
          <span className="h-px flex-1 bg-white/10" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm font-semibold text-[#F4F5F3] transition-colors hover:bg-white/10"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
          </svg>
          Continue with Google
        </button>

        <p className="mt-5 text-center text-sm text-[#A1ABA5]">
          {mode === 'signup' ? 'Already have an account?' : 'New to Niwas?'}{' '}
          <button
            type="button"
            onClick={() => {
              setErrorMessage('');
              setPassword('');
              setConfirmPassword('');
              setMode(mode === 'signup' ? 'login' : 'signup');
            }}
            className="font-semibold text-white underline-offset-4 hover:underline"
          >
            {mode === 'signup' ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </section>
    </div>,
    document.body
  );
}
