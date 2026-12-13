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
