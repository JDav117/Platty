import { useState } from 'react';
import { Link } from 'react-router-dom';
import Avatar from '../ui/Avatar';
import CommentForm from './CommentForm';
import { formatDateRelative, fullName } from '../../utils/formatters';

export default function CommentItem({ comment, currentUser, canModerate, onReply, onDelete, onUpdate, isReply = false }) {
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const isOwner = currentUser?.id === comment.usuario?.id;
  const action = 'rounded-control px-2 py-1 text-sm font-bold text-muted transition-colors duration-short hover:bg-paper-2 hover:text-fg';

  return (
    <li className="flex gap-3">
      <Link to={`/perfil/${comment.usuario?.id}`} className="shrink-0 rounded-full">
        <Avatar {...comment.usuario} size={isReply ? 'sm' : 'md'} alt={fullName(comment.usuario)} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <Link to={`/perfil/${comment.usuario?.id}`} className="font-bold hover:text-primary-text">{fullName(comment.usuario)}</Link>
          <time dateTime={comment.created_at} className="text-sm text-muted">{formatDateRelative(comment.created_at)}</time>
          {comment.editado && <span className="text-sm text-muted">(editado)</span>}
        </p>

        {editing ? (
          <div className="mt-2">
            <CommentForm
              initial={comment.contenido}
              label="Editar comentario"
              submitLabel="Guardar"
              autoFocus
              onCancel={() => setEditing(false)}
              onSubmit={async (c) => { const ok = await onUpdate(comment.id, c); if (ok !== false) setEditing(false); return ok; }}
            />
          </div>
        ) : (
          <p className="mt-1 whitespace-pre-line break-words">{comment.contenido}</p>
        )}

        {!editing && currentUser && (
          <div className="-ml-2 mt-1 flex flex-wrap gap-1">
            {!isReply && <button type="button" className={action} onClick={() => setReplying((r) => !r)} aria-expanded={replying}>Responder</button>}
            {isOwner && <button type="button" className={action} onClick={() => setEditing(true)}>Editar</button>}
            {(isOwner || canModerate) && <button type="button" className={`${action} hover:bg-danger-soft hover:text-danger`} onClick={() => onDelete(comment.id)}>Eliminar</button>}
          </div>
        )}

        {replying && (
          <div className="mt-3">
            <CommentForm
              placeholder={`Responde a ${comment.usuario?.nombre1 || 'este comentario'}`}
              label="Respuesta"
              submitLabel="Responder"
              autoFocus
              onCancel={() => setReplying(false)}
              onSubmit={async (c) => { const ok = await onReply(c); if (ok !== false) setReplying(false); return ok; }}
            />
          </div>
        )}

        {comment.respuestas?.length > 0 && (
          <ul className="mt-4 space-y-4 border-l-2 border-line pl-4">
            {comment.respuestas.map((r) => (
              <CommentItem key={r.id} comment={r} currentUser={currentUser} canModerate={canModerate} onDelete={onDelete} onUpdate={onUpdate} isReply />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
