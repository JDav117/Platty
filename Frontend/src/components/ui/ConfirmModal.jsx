import { useEffect, useId, useState } from 'react';
import Modal from './Modal';
import Button from './Button';

export default function ConfirmModal({
  isOpen, onClose, onConfirm, title, message, confirmText = 'Confirmar', cancelText = 'Cancelar',
  variant = 'danger', requireText = '', loading,
}) {
  const [v, setV] = useState('');
  const inputId = useId();
  useEffect(() => { if (!isOpen) setV(''); }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} description={message} size="sm">
      <form
        onSubmit={(e) => { e.preventDefault(); if (!requireText || v === requireText) onConfirm(); }}
        className="space-y-5"
      >
        {requireText && (
          <div>
            <label htmlFor={inputId} className="label">Escribe {requireText} para confirmar</label>
            <input id={inputId} type="text" value={v} onChange={(e) => setV(e.target.value)} className="field" autoComplete="off" data-autofocus="" />
          </div>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {/* En una acción destructiva el foco empieza en la opción segura. */}
          <Button variant="ghost" onClick={onClose} data-autofocus={variant === 'danger' && !requireText ? '' : undefined}>{cancelText}</Button>
          <Button type="submit" variant={variant} loading={loading} disabled={requireText ? v !== requireText : false}>
            {confirmText}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
