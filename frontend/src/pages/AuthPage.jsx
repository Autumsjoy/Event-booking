import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/** One screen for both flows; `mode` is "login" or "register". */
export default function AuthPage({ mode }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const isLogin = mode === 'login';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  if (user) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isLogin) await login({ email: form.email, password: form.password });
      else await register(form);
      navigate('/');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-4 py-10 md:grid-cols-2">
      <section>
        <h1 className="text-5xl font-extrabold leading-[1.05] md:text-6xl">Your seat is waiting.</h1>
        <p className="mt-4 max-w-md text-lg text-ink-soft">Browse concerts, conferences, matches and plays. Pick your tickets, and change your mind until the doors open.</p>
      </section>

      <form onSubmit={submit} className="rounded-2xl bg-white p-6 shadow-[0_14px_28px_-18px_rgba(21,26,51,.45)]" aria-label={isLogin ? 'Log in' : 'Create account'}>
        <h2 className="text-2xl font-extrabold">{isLogin ? 'Log in' : 'Create your account'}</h2>
        {!isLogin && (
          <div className="mt-4"><label className="label" htmlFor="name">Name</label><input id="name" className="field" required autoComplete="name" value={form.name} onChange={change('name')} /></div>
        )}
        <div className="mt-4"><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" required autoComplete="email" value={form.email} onChange={change('email')} /></div>
        <div className="mt-4">
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" className="field" required minLength={isLogin ? 1 : 8} autoComplete={isLogin ? 'current-password' : 'new-password'} value={form.password} onChange={change('password')} />
          {!isLogin && <p className="mt-1 text-xs text-ink-faint">At least 8 characters.</p>}
        </div>
        {error && <p role="alert" className="mt-4 text-sm font-semibold text-danger">{error}</p>}
        <button className="btn-primary mt-6 w-full" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
        <p className="mt-4 text-center text-sm text-ink-soft">
          {isLogin ? 'New here? ' : 'Already registered? '}
          <Link className="font-semibold text-stub underline" to={isLogin ? '/register' : '/login'}>{isLogin ? 'Create an account' : 'Log in'}</Link>
        </p>
      </form>
    </main>
  );
}
