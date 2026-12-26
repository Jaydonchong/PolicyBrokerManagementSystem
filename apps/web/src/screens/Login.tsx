import { useState, type FormEvent } from 'react';
import { mockLoginUserId } from '../data/currentUser';

export function Login({ onLogin }: { onLogin: (userId: string) => void }) {
  const [error, setError] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get('username') ?? '')
      .trim()
      .replace(/^@/, '');
    const userId = mockLoginUserId(username, String(form.get('password') ?? ''));
    if (!userId) {
      setError('Incorrect username or password.');
      return;
    }
    onLogin(userId);
  }

  return (
    <main className="login-page">
      <section className="q-surface login-panel" aria-labelledby="login-title">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            Q
          </span>
          <strong>QBE Insurance</strong>
        </div>
        <h1 id="login-title">Log in</h1>
        <form className="login-form" onSubmit={handleSubmit}>
          <label className="q-field">
            <span>Username</span>
            <input name="username" autoComplete="username" required />
          </label>
          <label className="q-field">
            <span>Password</span>
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <button className="q-button q-primary" type="submit">
            Log in
          </button>
        </form>
      </section>
    </main>
  );
}
