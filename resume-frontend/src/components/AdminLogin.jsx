import React from 'react';

export default function AdminLogin({ onLogin }) {
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');

  // hardcoded credentials
  const ADMIN_USER = '123';
  const ADMIN_PASS = '123@';

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (username === ADMIN_USER && password === ADMIN_PASS) {
      onLogin(true);
      localStorage.setItem('adminLoggedIn', 'true');
    } else {
      setError('Invalid credentials — try again.');
    }
  }

  return (
    <div className="card" style={{ maxWidth: 420, margin: '20px auto' }}>
      <h2>Admin Login</h2>
      <form onSubmit={handleSubmit} className="form">
        <label>
          User ID
          <input name="username" value={username} onChange={e => setUsername(e.target.value)} required />
        </label>

        <label>
          Password
          <input name="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
        </label>

        <div style={{ marginTop: 12 }}>
          <button type="submit">Sign in</button>
        </div>

        {error && <p style={{ color: '#b00020', marginTop: 10 }}>{error}</p>}

        <p style={{ marginTop: 12, color: '#555', fontSize: 13 }}>
          Note: this is a local, client-only login for development. Credentials: <strong>123 / 123@</strong>
        </p>
      </form>
    </div>
  );
}
