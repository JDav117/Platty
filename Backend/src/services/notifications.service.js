const { getClient } = require('../config/db');

// Avisos que se reemplazan en lugar de acumularse: si alguien guarda,
// quita y vuelve a guardar tu receta, ves un solo aviso (el más reciente).
const UNICOS = ['favorito', 'calificacion', 'seguidor'];

// De mejor esfuerzo: un fallo al avisar nunca debe tumbar la acción que lo
// provocó (el comentario, la calificación o el favorito ya se guardaron).
const notificar = async ({ usuarioId, actorId, tipo, recetaId = null, comentarioId = null, puntaje = null }) => {
  if (!usuarioId || !actorId || Number(usuarioId) === Number(actorId)) return;
  try {
    const supabase = getClient();
    if (UNICOS.includes(tipo)) await retirar({ usuarioId, actorId, tipo, recetaId });
    const { error } = await supabase.from('notificaciones').insert({
      usuario_id: usuarioId,
      actor_id: actorId,
      tipo,
      receta_id: recetaId,
      comentario_id: comentarioId,
      puntaje,
    });
    if (error) throw error;
  } catch (err) {
    console.error('No se pudo crear la notificación', tipo, err.message);
  }
};

// Al quitar un favorito o dejar de seguir, el aviso deja de ser cierto.
const retirar = async ({ usuarioId, actorId, tipo, recetaId = null }) => {
  try {
    let query = getClient().from('notificaciones').delete()
      .eq('usuario_id', usuarioId).eq('actor_id', actorId).eq('tipo', tipo);
    query = recetaId ? query.eq('receta_id', recetaId) : query.is('receta_id', null);
    const { error } = await query;
    if (error) throw error;
  } catch (err) {
    console.error('No se pudo retirar la notificación', tipo, err.message);
  }
};

module.exports = { notificar, retirar, UNICOS };
