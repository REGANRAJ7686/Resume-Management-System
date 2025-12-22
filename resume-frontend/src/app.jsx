import React from 'react';
import ClientPage from './components/ClientPage';
import AdminPage from './components/AdminPage';
import AdminLogin from './components/AdminLogin';

export default function App() {
  const [route, setRoute] = React.useState('client');

  const [adminLoggedIn, setAdminLoggedIn] = React.useState(() => {
    try {
      return localStorage.getItem('adminLoggedIn') === 'true';
    } catch {
      return false;
    }
  });

  function handleLogin(flag) {
    setAdminLoggedIn(flag);
    if(flag) setRoute('admin');
  }

  function handleLogout() {
    setAdminLoggedIn(false);
    localStorage.removeItem('adminLoggedIn');
    setRoute('client');
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Resume Management System</h1>
        <nav>
          <button onClick={() => setRoute('client')} className={route === 'client' ? 'active' : ''}>Client</button>
          <button onClick={() => setRoute('admin')} className={route === 'admin' ? 'active' : ''}>Admin</button>

          {adminLoggedIn ? (
            <button onClick={handleLogout} style={{ marginLeft: 8 }}>Logout</button>
          ) : null}
        </nav>
      </header>

      <main className="main">
        {route === 'client' && <ClientPage />}

        {route === 'admin' && (
          adminLoggedIn ? (
            <AdminPage />
          ) : (
            <AdminLogin onLogin={handleLogin} />
          )
        )}
      </main>

     <footer className="footer" role="contentinfo" aria-label="site footer">
  <div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:12,flexWrap:'wrap'}}>
    <span>© {new Date().getFullYear()} Resume Management System</span>
    <span style={{color:'var(--muted)'}}>•</span>
    <span>Built with React • Node.js • MySQL</span>
    <span style={{color:'var(--muted)'}}>•</span>
    <a href="your-email@example.com" style={{color:'inherit',textDecoration:'underline'}}>Contact</a>
  </div>
</footer>

    </div>
  );
}
