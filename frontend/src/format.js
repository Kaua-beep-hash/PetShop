// A API devolve datas em UTC; aqui elas viram horário local para exibir e editar.
export const parseUtc = (s) => new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`);

export const formatDateTime = (s) =>
  parseUtc(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// <input type="datetime-local"> trabalha em horário local, sem fuso: convertemos de/para UTC.
export const toLocalInput = (s) => {
  const d = parseUtc(s);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
export const localInputToUtc = (v) => new Date(v).toISOString();

export const SPECIES = { Dog: 'Cachorro', Cat: 'Gato', Bird: 'Ave', Rodent: 'Roedor', Other: 'Outro' };
export const STATUS = {
  Scheduled: { label: 'Agendado', kind: 'info' },
  Completed: { label: 'Concluído', kind: 'ok' },
  Cancelled: { label: 'Cancelado', kind: 'bad' },
};
export const money = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const initials = (name) => name.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
