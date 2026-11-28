import { cloneElement, forwardRef, isValidElement, useId, useState } from 'react';
import { HiCheckCircle, HiChevronDown, HiEye, HiEyeOff, HiOutlineCheckCircle } from 'react-icons/hi';

// Etiqueta arriba (nunca flotante), ayuda y error en la misma línea reservada,
// y los aria-* conectados al control.
export function Field({ label, hint, error, children, className = '', optional = false }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const describedBy = [hint && !error ? hintId : null, error ? errId : null].filter(Boolean).join(' ') || undefined;

  const control = isValidElement(children)
    ? cloneElement(children, {
      id: children.props.id || id,
      'aria-invalid': error ? 'true' : undefined,
      'aria-describedby': describedBy,
    })
    : children;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={children?.props?.id || id} className="label">
          {label}
          {optional && <span className="ml-1 font-medium text-muted">(opcional)</span>}
        </label>
      )}
      {control}
      {error ? (
        <p id={errId} className="error-text" role="alert">{error}</p>
      ) : hint ? (
        <p id={hintId} className="hint">{hint}</p>
      ) : null}
    </div>
  );
}

export const Select = forwardRef(function Select({ className = '', children, ...props }, ref) {
  return (
    <div className={`relative ${className}`}>
      <select ref={ref} className="field" {...props}>{children}</select>
      <HiChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
    </div>
  );
});

export const PasswordInput = forwardRef(function PasswordInput({ className = '', ...props }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`relative ${className}`}>
      <input ref={ref} type={visible ? 'text' : 'password'} className="field pr-12" {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-control text-muted transition-colors duration-short hover:bg-paper-2 hover:text-fg"
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
      >
        {visible ? <HiEyeOff className="h-5 w-5" aria-hidden="true" /> : <HiEye className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
});

// Medidor simple y honesto: longitud y variedad, sin prometer "segura".
export function PasswordMeter({ value }) {
  const checks = [
    { ok: value.length >= 8, label: '8 caracteres o más' },
    { ok: /[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(value) && /\d/.test(value), label: 'letras y números' },
  ];
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Requisitos de la contraseña">
      {checks.map((c) => (
        <li key={c.label} className={`flex items-center gap-1.5 ${c.ok ? 'text-success' : 'text-muted'}`}>
          {c.ok
            ? <HiCheckCircle className="h-4 w-4" aria-hidden="true" />
            : <HiOutlineCheckCircle className="h-4 w-4" aria-hidden="true" />}
          {c.label}
          <span className="sr-only">{c.ok ? '(cumplido)' : '(pendiente)'}</span>
        </li>
      ))}
    </ul>
  );
}
