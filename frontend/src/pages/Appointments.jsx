import { useCallback, useState } from 'react';
import { api } from '../api.js';
import { useLoad } from '../useLoad.js';
import { Badge, Button, DateInput, Empty, Field, Modal, TimeInput, useToast } from '../components/ui.jsx';
import { formatDateTime, localInputToUtc, money, parseUtc, STATUS, toLocalInput } from '../format.js';

export default function Appointments({ isAdmin }) {
  const toast = useToast();
  const fetchAll = useCallback(() => Promise.all([api.appointments(), api.pets(), api.services()]), []);
  const { data, error, loading, reload } = useLoad(fetchAll);
  const [form, setForm] = useState(null); // null | {} (novo) | agendamento (remarcar)
  const [status, setStatus] = useState('all');

  if (loading) return <p>Carregando…</p>;
  if (error) return <p className="error" role="alert">{error}</p>;
  const [appointments, pets, services] = data;
  const activeServices = services.filter((s) => s.active);
  const shown = appointments
    .filter((a) => status === 'all' || a.status === status)
    .sort((a, b) => parseUtc(b.scheduledAtUtc) - parseUtc(a.scheduledAtUtc));

  // Executa uma ação e mostra o resultado; 409/422 chegam aqui com a mensagem da API.
  const act = (fn, okMsg) => async () => {
    try { await fn(); toast(okMsg); reload(); } catch (e) { toast(e.message, 'err'); }
  };

  return (
    <>
      <div className="toolbar">
        <Field label="Situação">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Todos</option>
            {Object.entries(STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}
          </select>
        </Field>
        <span className="grow" />
        <Button icon="plus" onClick={() => setForm({})} disabled={pets.length === 0 || activeServices.length === 0}
          title={pets.length === 0 ? 'Cadastre um pet primeiro' : undefined}>Novo agendamento</Button>
      </div>

      <section className="card glass">
        {shown.length === 0 ? (
          <Empty icon="calendar" title="Nenhum agendamento">{pets.length === 0 ? 'Cadastre um pet para poder agendar.' : 'Crie o primeiro agendamento.'}</Empty>
        ) : (
          <ul className="list">
            {shown.map((a) => {
              const future = parseUtc(a.scheduledAtUtc) > new Date();
              const open = a.status === 'Scheduled';
              return (
                <li className="row" key={a.id}>
                  <div className="row-main">
                    <b>{a.petName}, {a.serviceName}</b>
                    <span>{formatDateTime(a.scheduledAtUtc)}{a.notes ? ` · ${a.notes}` : ''}</span>
                  </div>
                  <Badge kind={STATUS[a.status].kind}>{STATUS[a.status].label}</Badge>
                  <div className="row-actions">
                    {open && <Button variant="ghost" className="btn-sm" icon="edit" onClick={() => setForm(a)}>Remarcar</Button>}
                    {/* A API recusa concluir atendimento futuro; o botão só aparece quando é possível. */}
                    {open && !future && <Button className="btn-sm" icon="check" onClick={act(() => api.completeAppointment(a.id), 'Atendimento concluído.')}>Concluir</Button>}
                    {open && <Button variant="danger" className="btn-sm" icon="x" onClick={act(() => api.cancelAppointment(a.id), 'Agendamento cancelado.')}>Cancelar</Button>}
                    {isAdmin && <Button variant="danger" className="btn-sm" icon="trash" aria-label="Excluir agendamento"
                      onClick={() => window.confirm('Excluir este agendamento?') && act(() => api.deleteAppointment(a.id), 'Agendamento excluído.')()} />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {form && <AppointmentModal item={form} pets={pets} services={activeServices} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
    </>
  );
}

function AppointmentModal({ item, pets, services, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(item.id);
  const [f, setF] = useState({
    petId: item.petId ?? pets[0]?.id ?? '',
    serviceItemId: item.serviceItemId ?? services[0]?.id ?? '',
    date: item.scheduledAtUtc ? toLocalInput(item.scheduledAtUtc).slice(0, 10) : '',
    time: item.scheduledAtUtc ? toLocalInput(item.scheduledAtUtc).slice(11, 16) : '',
    notes: item.notes ?? '',
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const when = f.date && f.time ? `${f.date}T${f.time}` : '';
  // Data e hora são campos separados; juntos precisam estar no futuro (a API também valida).
  const timeError = when && new Date(when) <= new Date() ? 'O horário precisa estar no futuro.' : '';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { petId: f.petId, serviceItemId: f.serviceItemId, scheduledAtUtc: localInputToUtc(when), notes: f.notes || null };
    try {
      await (editing ? api.updateAppointment(item.id, body) : api.createAppointment(body));
      toast(editing ? 'Agendamento remarcado.' : 'Agendamento criado.');
      onSaved();
    } catch (err) { toast(err.message, 'err'); setBusy(false); } // 409: horário ocupado para o pet
  };

  return (
    <Modal title={editing ? 'Remarcar agendamento' : 'Novo agendamento'} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Pet">
          <select value={f.petId} onChange={set('petId')} required>{pets.map((p) => <option key={p.id} value={p.id}>{p.name}{p.tutorName ? ` (${p.tutorName})` : ''}</option>)}</select>
        </Field>
        <Field label="Serviço">
          <select value={f.serviceItemId} onChange={set('serviceItemId')} required>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {money(s.price)} · {s.durationMinutes} min</option>)}
          </select>
        </Field>
        <div className="field-row">
          <Field label="Data" hint="Horário local; a data precisa ser futura.">
            <DateInput value={f.date} future required onChange={(v) => setF((cur) => ({ ...cur, date: v }))} />
          </Field>
          <Field label="Hora">
            <TimeInput value={f.time} required error={timeError} onChange={(v) => setF((cur) => ({ ...cur, time: v }))} />
          </Field>
        </div>
        <Field label="Observações (opcional)"><textarea rows={2} value={f.notes} onChange={set('notes')} maxLength={500} /></Field>
        <div className="form-actions">
          <Button type="button" variant="ghost" onClick={onClose}>Voltar</Button>
          <Button disabled={busy}>{editing ? 'Salvar' : 'Agendar'}</Button>
        </div>
      </form>
    </Modal>
  );
}
