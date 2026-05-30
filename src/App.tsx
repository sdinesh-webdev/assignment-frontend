import { useState } from 'react';
import './App.css';
import { fetchWithAuth } from './api';
import { Dashboard } from './components/Dashboard';

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

    try {
      const body: Record<string, string> = { email, password };
      if (!isLogin && name.trim()) body.name = name.trim();

      const response = await fetchWithAuth(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });

      setMessage(response.message);
      
      // If the backend returned a session, we MUST sync it with the frontend Supabase client
      // so that future calls to fetchWithAuth() can attach the Bearer token!
      if (response.session) {
        const { supabase } = await import('./supabase');
        await supabase.auth.setSession({
          access_token: response.session.access_token,
          refresh_token: response.session.refresh_token,
        });
      }

      if (response.user) {
        setUser(response.user);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    // We can clear session using supabase client directly or just reset state here
    // For simplicity, we just reset state (supabase client session will persist unless signed out)
    import('./supabase').then(({ supabase }) => {
      supabase.auth.signOut().then(() => {
        setUser(null);
        setMessage(null);
      });
    });
  };

  if (user) {
    return <Dashboard user={user} onLogout={handleLogout} />;
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          </div>
          <div>
            <div className="auth-logo-text">TaskFlow</div>
            <div className="auth-logo-sub">Task Management System</div>
          </div>
        </div>

        <div className="auth-title">{isLogin ? 'Welcome back' : 'Create account'}</div>
        <div className="auth-subtitle">{isLogin ? 'Sign in to continue to your workspace.' : 'Get started for free — no credit card required.'}</div>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label htmlFor="name">Full name</label>
              <input
                id="name"
                type="text"
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {message && !user && <div className="alert alert-success">{message}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Please wait...' : isLogin ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <div className="auth-footer">
          {isLogin ? "Don't have an account? " : 'Already have an account? '}
          <button type="button" onClick={() => { setIsLogin(!isLogin); setError(null); setMessage(null); setName(''); }}>
            {isLogin ? 'Sign up' : 'Sign in'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
