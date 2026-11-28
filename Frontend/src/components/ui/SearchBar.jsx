import { useEffect, useId, useRef, useState } from 'react';
import { HiSearch, HiX } from 'react-icons/hi';

// Búsqueda mientras se escribe: espera 250 ms y solo entonces avisa.
// `value` permite iniciarla desde la URL (?q=…).
export default function SearchBar({ value = '', onSearch, placeholder = 'Buscar…', label = 'Buscar', className = '', busy = false }) {
  const [text, setText] = useState(value);
  const timer = useRef(null);
  const id = useId();

  useEffect(() => { setText(value); }, [value]);

  const emit = (v) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onSearch(v.trim()), 250);
  };

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <form role="search" className={`relative ${className}`} onSubmit={(e) => { e.preventDefault(); clearTimeout(timer.current); onSearch(text.trim()); }}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <HiSearch className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        id={id}
        type="search"
        value={text}
        onChange={(e) => { setText(e.target.value); emit(e.target.value); }}
        placeholder={placeholder}
        enterKeyHint="search"
        autoComplete="off"
        className={`field pl-11 pr-11 [&::-webkit-search-cancel-button]:hidden ${busy ? 'border-field' : ''}`}
      />
      {text && (
        <button
          type="button"
          onClick={() => { setText(''); clearTimeout(timer.current); onSearch(''); }}
          className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors duration-short hover:bg-paper-2 hover:text-fg"
          aria-label="Borrar búsqueda"
        >
          <HiX className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}
