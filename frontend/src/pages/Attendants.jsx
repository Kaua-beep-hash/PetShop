import { useState } from 'react';
import { api } from '../api.js';
import { Button, Field, useToast } from '../components/ui.jsx';

// A API só permite criar atendentes (não há rota para listar ou remover usuários).
export default function Attendants() {
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState([]); // só os criados nesta sessão
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.register(f, { authenticated: true });
      setCreated([f.email, ...created]);
      toast(`Atendente ${f.name} criado.`);
      setF({ name: '', email: '', password: '' });
    } catch (err) { toast(err.message, 'err'); } // 409: e-mail já cadastrado
    finally { setBusy(false); }
  };

  return (
    <div className="grid grid-dash">
      <section className="card glass">
        <header><h2>Novo atendente</h2></header>
        <form className="form" onSubmit={submit}>
          <Field label="Nome"><input value={f.name} onChange={set('name')} required minLength={2} maxLength={100} /></Field>
          <Field label="E-mail"><input type="email" value={f.email} onChange={set('email')} required maxLength={160} /></Field>
          <Field label="Senha inicial" hint="De 8 a 128 caracteres, com ao menos uma letra e um número.">
            <input type="password" value={f.password} onChange={set('password')} required maxLength={128} autoComplete="new-password" />
          </Field>
          <div className="form-actions"><Button disabled={busy} icon="plus">Criar atendente</Button></div>
        </form>
      </section>
      <section className="card glass">
        <header><h2>Criados agora</h2></header>
        {created.length === 0
          ? <p>Os atendentes que você criar nesta sessão aparecem aqui. O atendente entra com o e-mail e a senha informados.</p>
          : <ul className="list">{created.map((m) => <li className="row" key={m}><div className="row-main"><b>{m}</b><span>Atendente</span></div></li>)}</ul>}
      </section>
    </div>
  );
}
