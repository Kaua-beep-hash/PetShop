import { useEffect, useState } from 'react';
import Icon from './icons.jsx';
import logoMark from '../assets/logo-mark.png';
import { initials } from '../format.js';
import Dashboard from '../pages/Dashboard.jsx';
import Pets from '../pages/Pets.jsx';
import Appointments from '../pages/Appointments.jsx';
import Attendants from '../pages/Attendants.jsx';

// Menu por perfil: "Atendentes" só existe para Admin (a API também recusa os demais).
const ALL_ROUTES = [
  { id: 'inicio', label: 'Painel', icon: 'home', title: 'Painel', Page: Dashboard },
  { id: 'pets', label: 'Pets e tutores', icon: 'paw', title: 'Pets e tutores', Page: Pets },
  { id: 'agenda', label: 'Agendamentos', icon: 'calendar', title: 'Agendamentos', Page: Appointments },
  { id: 'atendentes', label: 'Atendentes', icon: 'shield', title: 'Atendentes', Page: Attendants, adminOnly: true },
];

const currentId = () => window.location.hash.replace('#/', '') || 'inicio';

export default function Shell({ user, onLogout }) {
  const isAdmin = user.role === 'Admin';
  const routes = ALL_ROUTES.filter((r) => !r.adminOnly || isAdmin);
  const [id, setId] = useState(currentId);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => { setId(currentId()); setMenuOpen(false); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const route = routes.find((r) => r.id === id) || routes[0];
  const { Page } = route;

  return (
    <div className="shell">
      <aside className={`sidebar glass ${menuOpen ? 'open' : ''}`}>
        <div className="brand"><img className="brand-logo" src={logoMark} alt="" /> PetCare</div>
        <nav className="nav" aria-label="Principal">
          {routes.map((r) => (
            <a key={r.id} href={`#/${r.id}`} aria-current={r.id === route.id ? 'page' : undefined}>
              <Icon name={r.icon} /> {r.label}
            </a>
          ))}
        </nav>
        <div className="profile">
          <div className="profile-who">
            <span className="avatar">{initials(user.name)}</span>
            <div><b>{user.name}</b><small>{isAdmin ? 'Admin' : 'Atendente'}</small></div>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onLogout}><Icon name="logout" size={16} /> Sair</button>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Abrir menu" aria-expanded={menuOpen}>
            <Icon name="menu" />
          </button>
          <div>
            <h1>{route.title}</h1>
            <p>Olá, {user.name.split(' ')[0]}</p>
          </div>
        </header>
        <Page user={user} isAdmin={isAdmin} />
      </div>
    </div>
  );
}
