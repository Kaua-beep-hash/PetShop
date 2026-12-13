import { useCallback } from 'react';
import { api } from '../api.js';
import { useLoad } from '../useLoad.js';
import { Badge, Button, Empty } from '../components/ui.jsx';
import { formatDateTime, parseUtc, STATUS } from '../format.js';

const sameDay = (a, b) => a.toDateString() === b.toDateString();

export default function Dashboard({ user }) {
  const fetchAll = useCallback(() => Promise.all([api.appointments(), api.pets()]), []);
  const { data, error, loading } = useLoad(fetchAll);
  if (loading) return <p>Carregando…</p>;
  if (error) return <p className="error" role="alert">{error}</p>;

  const [appointments, pets] = data;
  const now = new Date();
  const scheduled = appointments.filter((a) => a.status === 'Scheduled');
  const upcoming = scheduled.filter((a) => parseUtc(a.scheduledAtUtc) >= now).sort((a, b) => parseUtc(a.scheduledAtUtc) - parseUtc(b.scheduledAtUtc));
  const today = appointments.filter((a) => a.status !== 'Cancelled' && sameDay(parseUtc(a.scheduledAtUtc), now));
  const doneToday = today.filter((a) => a.status === 'Completed').length;
  const pct = today.length ? Math.round((doneToday / today.length) * 100) : 0;
  const next = upcoming[0];

  return (
    <div className="grid grid-dash">
      <div className="grid">
        <section className="card glass hero">
          <div>
            <h2>Olá, {user.name.split(' ')[0]}!</h2>
            {next ? (
              <>
                <p>Próximo atendimento: <b>{next.petName}</b>, {next.serviceName}, em {formatDateTime(next.scheduledAtUtc)}.</p>
                <Button variant="primary" onClick={() => (window.location.hash = '#/agenda')}>Ver agenda</Button>
              </>
            ) : (
              <>
                <p>Nenhum atendimento futuro agendado. Que tal marcar o próximo?</p>
                <Button onClick={() => (window.location.hash = '#/agenda')} icon="plus">Novo agendamento</Button>
              </>
            )}
          </div>
          {/* Placeholder no lugar da foto do pet (sem imagens de banco de imagem) */}
          <div className="halo" aria-hidden="true">
            <svg width="86" height="86" viewBox="0 0 24 24" fill="currentColor"><path d="M12 13c-2.5 0-5 2.2-5 4.6 0 1.7 1.3 2.4 2.7 2.4 1 0 1.5-.4 2.3-.4s1.3.4 2.3.4c1.4 0 2.7-.7 2.7-2.4C17 15.2 14.5 13 12 13ZM6.5 11.2a1.9 2.5 0 1 0 0-5 1.9 2.5 0 0 0 0 5Zm11 0a1.9 2.5 0 1 0 0-5 1.9 2.5 0 0 0 0 5ZM9.6 8.8a1.9 2.6 0 1 0 0-5.2 1.9 2.6 0 0 0 0 5.2Zm4.8 0a1.9 2.6 0 1 0 0-5.2 1.9 2.6 0 0 0 0 5.2Z" /></svg>
          </div>
        </section>

        <section className="card glass">
          <header><h2>Próximos agendamentos</h2><a href="#/agenda">Ver todos</a></header>
          {upcoming.length === 0 ? (
            <Empty icon="calendar" title="Agenda livre">Os próximos atendimentos aparecem aqui.</Empty>
          ) : (
            <ul className="list">
              {upcoming.slice(0, 5).map((a) => (
                <li className="row" key={a.id}>
                  <div className="row-main"><b>{a.petName}, {a.serviceName}</b><span>{formatDateTime(a.scheduledAtUtc)}</span></div>
                  <Badge kind={STATUS[a.status].kind}>{STATUS[a.status].label}</Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid">
        <section className="card glass">
          <header><h2>Hoje</h2></header>
          <div className="ring" style={{ '--pct': pct }} role="img" aria-label={`${pct}% dos atendimentos de hoje concluídos`}>
            <div>{pct}%<small>concluído</small></div>
          </div>
          <p style={{ textAlign: 'center', margin: 0 }}>
            {today.length ? `${doneToday} de ${today.length} atendimentos de hoje` : 'Sem atendimentos hoje'}
          </p>
        </section>
        <section className="card glass">
          <header><h2>Resumo</h2></header>
          <div className="stats" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="stat"><b>{pets.length}</b><span>pets</span></div>
            <div className="stat"><b>{scheduled.length}</b><span>agendados</span></div>
          </div>
        </section>
      </div>
    </div>
  );
}
