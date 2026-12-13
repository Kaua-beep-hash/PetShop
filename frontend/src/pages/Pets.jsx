import { useCallback, useState } from 'react';
import { api } from '../api.js';
import { useLoad } from '../useLoad.js';
import { Badge, Button, DateInput, Empty, Field, Modal, PetAvatar, useToast } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';
import { SPECIES } from '../format.js';

export default function Pets({ isAdmin }) {
  const toast = useToast();
  const fetchAll = useCallback(() => Promise.all([api.pets(), api.tutors()]), []);
  const { data, error, loading, reload } = useLoad(fetchAll);
  const [petForm, setPetForm] = useState(null); // null | {} (novo) | pet (editar)
  const [tutorForm, setTutorForm] = useState(false);
  const [filter, setFilter] = useState('');

  if (loading) return <p>Carregando…</p>;
  if (error) return <p className="error" role="alert">{error}</p>;
  const [pets, tutors] = data;
  const shown = pets.filter((p) => `${p.name} ${p.tutorName ?? ''}`.toLowerCase().includes(filter.toLowerCase()));

  const remove = async (p) => {
    if (!window.confirm(`Excluir ${p.name}? Isso não pode ser desfeito.`)) return;
    try { await api.deletePet(p.id); toast('Pet excluído.'); reload(); } catch (e) { toast(e.message, 'err'); }
  };

  return (
    <>
      <div className="toolbar">
        <label className="search glass" style={{ marginLeft: 0 }}>
          <Icon name="search" size={18} />
          <input placeholder="Buscar por pet ou tutor" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Buscar por pet ou tutor" />
        </label>
        <span className="grow" />
        <Button variant="ghost" icon="user" onClick={() => setTutorForm(true)}>Novo tutor</Button>
        <Button icon="plus" onClick={() => setPetForm({})} disabled={tutors.length === 0} title={tutors.length === 0 ? 'Cadastre um tutor primeiro' : undefined}>Novo pet</Button>
      </div>

      {pets.length === 0 ? (
        <section className="card glass">
          <Empty title="Nenhum pet cadastrado">{tutors.length === 0 ? 'Comece cadastrando o tutor (o responsável pelo pet).' : 'Cadastre o primeiro pet.'}</Empty>
        </section>
      ) : (
        <div className="grid grid-cards">
          {shown.map((p) => (
            <article className="card glass pet-card" key={p.id}>
              <div className="top">
                <PetAvatar />
                <div><h3>{p.name}</h3><Badge>{SPECIES[p.species]}</Badge></div>
              </div>
              <p>{p.breed || 'Sem raça informada'}<br />Tutor: {p.tutorName || '—'}</p>
              <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
                <Button variant="ghost" className="btn-sm" icon="edit" onClick={() => setPetForm(p)}>Editar</Button>
                {isAdmin && <Button variant="danger" icon="trash" onClick={() => remove(p)}>Excluir</Button>}
              </div>
            </article>
          ))}
        </div>
      )}

      {petForm && <PetModal pet={petForm} tutors={tutors} onClose={() => setPetForm(null)} onSaved={() => { setPetForm(null); reload(); }} />}
      {tutorForm && <TutorModal onClose={() => setTutorForm(false)} onSaved={() => { setTutorForm(false); reload(); }} />}
    </>
  );
}

function PetModal({ pet, tutors, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(pet.id);
  const [f, setF] = useState({
    name: pet.name ?? '', species: pet.species ?? 'Dog', breed: pet.breed ?? '',
    birthDate: pet.birthDate ?? '', tutorId: pet.tutorId ?? tutors[0]?.id ?? '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { name: f.name, species: f.species, breed: f.breed || null, birthDate: f.birthDate || null, tutorId: f.tutorId };
    try {
      await (editing ? api.updatePet(pet.id, body) : api.createPet(body));
      toast(editing ? 'Pet atualizado.' : 'Pet cadastrado.');
      onSaved();
    } catch (err) { toast(err.message, 'err'); setBusy(false); }
  };

  return (
    <Modal title={editing ? 'Editar pet' : 'Novo pet'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Nome"><input value={f.name} onChange={set('name')} required maxLength={100} /></Field>
        <div className="cols-2">
          <Field label="Espécie">
            <select value={f.species} onChange={set('species')}>{Object.entries(SPECIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          <Field label="Nascimento"><DateInput value={f.birthDate} onChange={(v) => setF((cur) => ({ ...cur, birthDate: v }))} /></Field>
        </div>
        <Field label="Raça"><input value={f.breed} onChange={set('breed')} maxLength={80} /></Field>
        <Field label="Tutor">
          <select value={f.tutorId} onChange={set('tutorId')} required>{tutors.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        </Field>
        <div className="form-actions">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button disabled={busy}>Salvar pet</Button>
        </div>
      </form>
    </Modal>
  );
}

function TutorModal({ onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ name: '', phone: '', email: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createTutor({ name: f.name, phone: f.phone, email: f.email || null });
      toast('Tutor cadastrado.');
      onSaved();
    } catch (err) { toast(err.message, 'err'); setBusy(false); }
  };

  return (
    <Modal title="Novo tutor" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Nome"><input value={f.name} onChange={set('name')} required minLength={2} maxLength={100} /></Field>
        <Field label="Telefone" hint="Ex.: (11) 91234-5678"><input value={f.phone} onChange={set('phone')} required minLength={8} maxLength={30} inputMode="tel" /></Field>
        <Field label="E-mail (opcional)"><input type="email" value={f.email} onChange={set('email')} maxLength={160} /></Field>
        <div className="form-actions">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button disabled={busy}>Salvar tutor</Button>
        </div>
      </form>
    </Modal>
  );
}
