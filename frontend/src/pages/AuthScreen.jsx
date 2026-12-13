import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Button, Field } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';


const PAW = 'M12 13c-2.5 0-5 2.2-5 4.6 0 1.7 1.3 2.4 2.7 2.4 1 0 1.5-.4 2.3-.4s1.3.4 2.3.4c1.4 0 2.7-.7 2.7-2.4C17 15.2 14.5 13 12 13ZM6.5 11.2a1.9 2.5 0 1 0 0-5 1.9 2.5 0 0 0 0 5Zm11 0a1.9 2.5 0 1 0 0-5 1.9 2.5 0 0 0 0 5ZM9.6 8.8a1.9 2.6 0 1 0 0-5.2 1.9 2.6 0 0 0 0 5.2Zm4.8 0a1.9 2.6 0 1 0 0-5.2 1.9 2.6 0 0 0 0 5.2Z';

// Ilustração feita só com formas SVG; as cores vêm das classes em styles.css (variáveis do tema).
// Os bichos ficam à frente da colina clara, para a silhueta escura aparecer contra o céu.
function Scene() {
  return (
    <svg className="scene" viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle className="sun-glow" cx="450" cy="140" r="98" />
      <circle className="sun" cx="450" cy="140" r="60" />
      <g className="cloud">
        <ellipse cx="150" cy="120" rx="54" ry="16" /><ellipse cx="124" cy="108" rx="28" ry="16" /><ellipse cx="174" cy="106" rx="24" ry="14" />
        <ellipse cx="330" cy="70" rx="42" ry="12" /><ellipse cx="312" cy="62" rx="20" ry="11" />
      </g>
      <path className="hill-back" d="M0 360C120 290 260 300 380 340S560 330 600 300V520H0Z" />

      {/* Cachorro sentado, de perfil */}
      <g className="pet" transform="translate(120 210)">
        <ellipse cx="50" cy="92" rx="30" ry="38" />
        <ellipse cx="34" cy="124" rx="22" ry="12" />
        <rect x="60" y="90" width="15" height="45" rx="7" />
        <rect x="58" y="52" width="26" height="46" rx="10" />
        <circle cx="72" cy="46" r="21" />
        <rect x="84" y="44" width="26" height="16" rx="8" />
        <ellipse cx="56" cy="42" rx="8" ry="17" transform="rotate(14 56 42)" />
        <path className="tail" strokeWidth="9" d="M24 112C8 100 6 82 14 66" />
      </g>

      {/* Gato sentado, de costas para o cachorro */}
      <g className="pet" transform="translate(300 216)">
        <ellipse cx="40" cy="96" rx="25" ry="33" />
        <rect x="26" y="100" width="12" height="30" rx="6" />
        <circle cx="40" cy="48" r="19" />
        <polygon points="24,40 27,14 42,32" />
        <polygon points="56,40 53,14 38,32" />
        <path className="tail" strokeWidth="8" d="M62 124C94 124 100 90 84 76" />
      </g>

      <path className="hill-front" d="M0 430C150 380 300 400 420 420S560 410 600 395V520H0Z" />
      {[[70, 468, -18], [150, 484, 12], [236, 462, -10], [322, 478, 16], [410, 456, -14], [500, 470, 10]].map(([x, y, r], i) => (
        <path key={i} className="paw" d={PAW} transform={`translate(${x} ${y}) rotate(${r} 12 12) scale(1.15)`} />
      ))}
    </svg>
  );
}

// Mostra o cadastro do primeiro Admin só enquanto o sistema está vazio; depois, apenas o login.
export default function AuthScreen({ onSignedIn }) {
  const [open, setOpen] = useState(null); // null = ainda consultando
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.registrationStatus().then((s) => setOpen(s.registrationOpen)).catch((e) => { setOpen(false); setError(e.message); });
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (open) {
        await api.register(form);
        // Depois de criar o Admin, entra direto com as mesmas credenciais.
      }
      onSignedIn(await api.login({ email: form.email, password: form.password }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <section className="auth-art" aria-hidden="true">
        <div className="brand"><span className="brand-mark"><Icon name="paw" /></span> PetCare</div>
        <Scene />
        <div className="art-foot"><h2>Cuidando de quem você <em>ama</em></h2></div>
      </section>
      <form className="auth-card glass form" onSubmit={submit}>
        <div className="brand">
          <span className="brand-mark"><Icon name="paw" /></span> PetCare
        </div>
        {open === null ? (
          <p>Conectando à API…</p>
        ) : (
          <>
            <div>
              <h1>{open ? 'Crie o primeiro Admin' : 'Bem-vindo de volta'}</h1>
              <p>{open ? 'O sistema está vazio. Quem se cadastra agora vira Admin e depois cria os atendentes.' : 'Entre para ver a agenda do dia.'}</p>
            </div>
            {open && (
              <Field label="Nome">
                <span className="input-icon"><Icon name="user" size={18} />
                  <input value={form.name} onChange={set('name')} required minLength={2} maxLength={100} autoComplete="name" />
                </span>
              </Field>
            )}
            <Field label="E-mail">
              <span className="input-icon"><Icon name="mail" size={18} />
                <input type="email" value={form.email} onChange={set('email')} required autoComplete="username" />
              </span>
            </Field>
            <Field label="Senha" hint={open ? 'De 8 a 128 caracteres, com ao menos uma letra e um número.' : undefined}>
              <span className="input-icon"><Icon name="lock" size={18} />
                <input type="password" value={form.password} onChange={set('password')} required maxLength={128} autoComplete={open ? 'new-password' : 'current-password'} />
              </span>
            </Field>
            {error && <p className="error error-box" role="alert">{error}</p>}
            <Button disabled={busy}>{open ? 'Criar Admin e entrar' : 'Entrar'}</Button>
          </>
        )}
      </form>
    </main>
  );
}
