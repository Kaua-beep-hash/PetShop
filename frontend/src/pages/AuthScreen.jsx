import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Button, Field } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';
import logoMark from '../assets/logo-mark.png';
import loginHero from '../assets/login-hero.webp';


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
      {/* Foto de capa: ~70% da largura e altura inteira (object-fit: cover, ancorada à esquerda). Logo e título são texto real por cima dela. */}
      <section className="auth-art">
        <img className="art-photo" src={loginHero} alt="Uma mulher sorrindo com um cachorro e um gato em um parque verde, ao entardecer." />
        <div className="art-brand"><img className="brand-logo" src={logoMark} alt="" /> PetCare</div>
        <div className="art-foot"><h2>Cuidando de quem você <em>ama</em></h2></div>
      </section>
      <form className="auth-form form" onSubmit={submit}>
        <div className="brand">
          <img className="brand-logo" src={logoMark} alt="" /> PetCare
        </div>
        {open === null ? (
          <p>Conectando à API…</p>
        ) : (
          <>
            <div className="auth-head">
              <h1>{open ? 'Crie o primeiro Admin' : 'Bem-vindo de volta'}</h1>
              <p>{open ? 'O sistema está vazio. Quem se cadastra agora vira Admin e depois cria os atendentes.' : 'Entre para ver a agenda do dia.'}</p>
            </div>
            {open && (
              <Field label="Nome">
                <span className="input-icon"><Icon name="user" size={18} />
                  <input placeholder="Seu nome" value={form.name} onChange={set('name')} required minLength={2} maxLength={100} autoComplete="name" />
                </span>
              </Field>
            )}
            <Field label="E-mail">
              <span className="input-icon"><Icon name="mail" size={18} />
                <input type="email" placeholder="seunome@email.com" value={form.email} onChange={set('email')} required autoComplete="username" />
              </span>
            </Field>
            <Field label="Senha" hint={open ? 'De 8 a 128 caracteres, com ao menos uma letra e um número.' : undefined}>
              <span className="input-icon"><Icon name="lock" size={18} />
                <input type="password" placeholder="Sua senha" value={form.password} onChange={set('password')} required maxLength={128} autoComplete={open ? 'new-password' : 'current-password'} />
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
