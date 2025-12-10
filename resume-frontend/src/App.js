import React from 'react';
import ClientPage from './components/ClientPage';
import AdminPage from './components/AdminPage';


export default function App(){
const [route, setRoute] = React.useState('client');


return (
<div className="app">
<header className="header">
<h1>Resume Management System</h1>
<nav>
<button onClick={()=>setRoute('client')} className={route==='client'? 'active':''}>Client</button>
<button onClick={()=>setRoute('admin')} className={route==='admin'? 'active':''}>Admin</button>
</nav>
</header>


<main className="main">
{route==='client' ? <ClientPage /> : <AdminPage />}
</main>


<footer className="footer">Built with React • Frontend only</footer>
</div>
)
}