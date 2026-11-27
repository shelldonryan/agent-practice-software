import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, errorMessage, getSession, login, logout, type Account } from '../services/adminClient';
import ProductAdmin from './ProductAdmin';
import './admin.css';

type SessionState =
  | { phase: 'loading' | 'guest' }
  | { phase: 'error'; message: string }
  | { phase: 'ready'; account: Account };

function LoginForm({ onSignIn }: { onSignIn: (account: Account) => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const credentials = new FormData(form);
    setPending(true);
    setError('');
    try {
      onSignIn(await login(String(credentials.get('email')), String(credentials.get('password'))));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="admin-form" aria-label="Entrar no painel" onSubmit={submit}>
      <label>E-mail<input name="email" type="email" autoComplete="username" required /></label>
      <label>Senha<input name="password" type="password" autoComplete="current-password" required /></label>
      {error && <p role="alert">{error}</p>}
      <div><button className="cta-link" type="submit" disabled={pending}>{pending ? 'Entrando…' : 'Entrar'}</button></div>
    </form>
  );
}

export default function AdminPanel() {
  const [session, setSession] = useState<SessionState>({ phase: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal).then((account) => {
      if (!controller.signal.aborted) setSession({ phase: 'ready', account });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401) setSession({ phase: 'guest' });
      else setSession({ phase: 'error', message: errorMessage(error) });
    });
    return () => controller.abort();
  }, [attempt]);

  const expire = useCallback(() => {
    setSession({ phase: 'guest' });
    setNotice('Sua sessão expirou. Entre novamente.');
  }, []);

  function signedIn(account: Account) {
    setNotice('');
    setSession({ phase: 'ready', account });
  }

  async function signOut() {
    setSigningOut(true);
    setNotice('');
    try {
      await logout();
      setSession({ phase: 'guest' });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) expire();
      else setNotice(errorMessage(error));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main className="admin shell">
      <header className="admin-header">
        <div><a href="/">Casa Aurora</a><h1>Painel administrativo</h1></div>
        {session.phase === 'ready' && <button className="cta-link" type="button" disabled={signingOut} onClick={signOut}>Sair</button>}
      </header>
      {notice && <p role="alert">{notice}</p>}
      {session.phase === 'loading' && <p role="status">Verificando sessão…</p>}
      {session.phase === 'error' && (
        <div className="admin-message">
          <p role="alert">{session.message}</p>
          <button className="cta-link" type="button" onClick={() => {
            setSession({ phase: 'loading' });
            setAttempt((value) => value + 1);
          }}>Tentar novamente</button>
        </div>
      )}
      {session.phase === 'guest' && <LoginForm onSignIn={signedIn} />}
      {session.phase === 'ready' && (
        session.account.role === 'admin'
          ? <ProductAdmin onUnauthorized={expire} />
          : <p role="alert">Sua conta não tem acesso administrativo.</p>
      )}
    </main>
  );
}
