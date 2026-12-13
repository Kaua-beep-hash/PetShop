import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Icon from './icons.jsx';

// ---------- Aviso (toast) ----------
const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef();
  const show = useCallback((message, kind = 'ok') => {
    clearTimeout(timer.current);
    setToast({ message, kind });
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* aria-live: leitores de tela anunciam o aviso quando ele aparece */}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && <div className={`toast glass toast-${toast.kind}`}>{toast.message}</div>}
      </div>
    </ToastContext.Provider>
  );
}

// ---------- Janela (modal) ----------
export function Modal({ title, onClose, children }) {
  const ref = useRef();
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector('input, select, textarea, button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal glass solid" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <header>
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar">
            <Icon name="x" />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

// ---------- Campo de formulário ----------
export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

// ---------- Campo de data (dd/mm/aaaa) ----------
// Texto com máscara em vez de <input type="date">: no campo nativo o Backspace só apaga o trecho
// (dia, mês ou ano) em foco e não atravessa as barras. Aqui o Backspace apaga um caractere por vez.
const isoToBr = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : '');
const maskBr = (raw) => {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('/');
};
// Devolve o ISO (aaaa-mm-dd) se o texto for uma data real, do passado e a partir de 1900; senão ''.
function brToIso(txt) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(txt);
  if (!m) return '';
  const [, dd, mm, yyyy] = m; const d = +dd, mo = +mm, y = +yyyy;
  const dt = new Date(y, mo - 1, d);
  if (y < 1900 || dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || dt > new Date()) return '';
  return `${yyyy}-${mm}-${dd}`;
}

// Data e hora: dd/mm/aaaa hh:mm. Entrega/recebe o formato do datetime-local (aaaa-mm-ddThh:mm), horário local.
const dtIsoToBr = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v || ''); return m ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : ''; };
const maskDateTime = (raw) => {
  const d = raw.replace(/\D/g, '').slice(0, 12);
  const date = [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('/');
  const time = [d.slice(8, 10), d.slice(10, 12)].filter(Boolean).join(':');
  return time ? `${date} ${time}` : date;
};
function dtBrToIso(txt, { future }) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(txt);
  if (!m) return '';
  const [, dd, mm, yyyy, hh, mi] = m; const y = +yyyy, mo = +mm, d = +dd, h = +hh, n = +mi;
  const dt = new Date(y, mo - 1, d, h, n);
  if (y < 1900 || h > 23 || n > 59 || dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return '';
  if (future && dt <= new Date()) return '';
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export function DateTimeInput({ value, onChange, future = false, required, ...rest }) {
  const [text, setText] = useState(dtIsoToBr(value));
  const ref = useRef(null);
  const invalid = text !== '' && dtBrToIso(text, { future }) === '';
  useEffect(() => {
    ref.current?.setCustomValidity(invalid
      ? `Informe data e hora válidas no formato dd/mm/aaaa hh:mm${future ? ' (no futuro)' : ''}.` : '');
  }, [invalid, future]);
  return (
    <input ref={ref} type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/aaaa hh:mm" maxLength={16}
      required={required} value={text} aria-invalid={invalid || undefined} {...rest}
      onChange={(e) => { const t = maskDateTime(e.target.value); setText(t); onChange(dtBrToIso(t, { future })); }} />
  );
}

export function DateInput({ value, onChange, ...rest }) {
  const [text, setText] = useState(isoToBr(value));
  const ref = useRef(null);
  const invalid = text !== '' && brToIso(text) === '';
  useEffect(() => {
    ref.current?.setCustomValidity(invalid ? 'Informe uma data válida no formato dd/mm/aaaa (não pode ser futura).' : '');
  }, [invalid]);
  return (
    <input ref={ref} type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/aaaa" maxLength={10}
      value={text} aria-invalid={invalid || undefined} {...rest}
      onChange={(e) => { const t = maskBr(e.target.value); setText(t); onChange(brToIso(t)); }} />
  );
}

export const Button = ({ variant = 'primary', icon, className = '', children, ...props }) => (
  <button className={`btn btn-${variant} ${className}`} {...props}>
    {icon && <Icon name={icon} size={18} />}
    {children}
  </button>
);

export const Badge = ({ kind = 'info', children }) => <span className={`badge badge-${kind}`}>{children}</span>;

export const Empty = ({ icon = 'paw', title, children }) => (
  <div className="empty">
    <Icon name={icon} size={36} />
    <strong>{title}</strong>
    <p>{children}</p>
  </div>
);

// Placeholder no lugar da foto do pet: silhueta de pata dentro de um halo.
export const PetAvatar = ({ size = 56 }) => (
  <div className="pet-avatar" style={{ width: size, height: size }}>
    <Icon name="paw" size={size * 0.52} />
  </div>
);
