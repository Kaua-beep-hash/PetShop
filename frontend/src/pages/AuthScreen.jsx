import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Button, Field } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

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
      <form className="auth-card glass form" onSubmit={submit}>
        <div className="brand">
          <span className="brand-mark"><Icon name="paw" /></span> Pawfect Care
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
                <input value={form.name} onChange={set('name')} required minLength={2} maxLength={100} autoComplete="name" />
              </Field>
            )}
            <Field label="E-mail">
              <input type="email" value={form.email} onChange={set('email')} required autoComplete="username" />
            </Field>
            <Field label="Senha" hint={open ? 'De 8 a 128 caracteres, com ao menos uma letra e um número.' : undefined}>
              <input type="password" value={form.password} onChange={set('password')} required maxLength={128} autoComplete={open ? 'new-password' : 'current-password'} />
            </Field>
            {error && <p className="error" role="alert">{error}</p>}
            <Button disabled={busy}>{open ? 'Criar Admin e entrar' : 'Entrar'}</Button>
          </>
        )}
      </form>
    </main>
  );
}
