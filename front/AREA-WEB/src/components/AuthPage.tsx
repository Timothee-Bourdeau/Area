import { useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api';
import './AuthPage.css';

type AuthPageProps = {
  onAuthenticated: (token: string) => void;
};

function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    let accountCreated = false;

    try {
      if (mode === 'register') {
        await api.register({ email, username, password });
        accountCreated = true;
      }

      const token = await api.login({ email, password });
      onAuthenticated(token);
    } catch (reason) {
      if (accountCreated) {
        setMode('login');
        setPassword('');
        setError('Compte créé. Connectez-vous avec vos identifiants.');
      } else {
        const message = reason instanceof Error ? reason.message : 'Une erreur est survenue.';
        setError(
          message === 'Invalid credentials.'
            ? 'Adresse e-mail ou mot de passe incorrect.'
            : message,
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function changeMode() {
    setMode((current) => (current === 'login' ? 'register' : 'login'));
    setError('');
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <p className="auth-card__eyebrow">AREA</p>
        <h1>{mode === 'login' ? 'Connexion' : 'Créer un compte'}</h1>
        <p className="auth-card__description">
          {mode === 'login'
            ? 'Connectez-vous pour continuer.'
            : 'Créez un compte pour commencer.'}
        </p>

        {mode === 'register' && (
          <label>
            Nom d'utilisateur
            <input
              autoComplete="username"
              maxLength={150}
              minLength={1}
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
        )}

        <label>
          Adresse e-mail
          <input
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label>
          Mot de passe
          <input
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={mode === 'register' ? 8 : 1}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error && <p className="auth-card__error" role="alert">{error}</p>}

        <button className="auth-card__submit" type="submit" disabled={busy}>
          {busy ? 'Patientez…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
        </button>
        <button className="auth-card__switch" type="button" onClick={changeMode}>
          {mode === 'login' ? 'Créer un compte' : 'J\'ai déjà un compte'}
        </button>
      </form>
    </main>
  );
}

export default AuthPage;
