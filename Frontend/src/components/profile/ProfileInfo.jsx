import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { usersAPI } from '../../api';
import { errorMessage } from '../../api/axios';
import { useAuthStore } from '../../store/authStore';
import Button from '../ui/Button';
import { Field } from '../ui/Field';

const desde = (u) => ({
  nombre1: u?.nombre1 || '', nombre2: u?.nombre2 || '', apellido1: u?.apellido1 || '', apellido2: u?.apellido2 || '',
  email: u?.email || '', bio: u?.bio || '',
});

export default function ProfileInfo({ user, onSaved }) {
  const updateUser = useAuthStore((s) => s.updateUser);
  const navigate = useNavigate();
  const [form, setForm] = useState(() => desde(user));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const cambiado = JSON.stringify(form) !== JSON.stringify(desde(user));

  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.nombre1.trim().length < 2) errs.nombre1 = 'Al menos 2 caracteres.';
    if (form.apellido1.trim().length < 2) errs.apellido1 = 'Al menos 2 caracteres.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Escribe un correo válido.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const { data } = await usersAPI.updateProfile(form);
      updateUser(data.data);
      onSaved?.(data.data);
      if (data.emailVerificationRequired) {
        toast.success('Te enviamos un código a tu nuevo correo.');
        navigate(`/verify-email?email=${encodeURIComponent(data.data.email)}`);
      } else {
        toast.success('Perfil actualizado');
      }
    } catch (err) {
      toast.error(errorMessage(err, 'No pudimos guardar tu perfil.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="max-w-2xl space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" error={errors.nombre1}>
          <input value={form.nombre1} onChange={(e) => set('nombre1', e.target.value)} className="field" autoComplete="given-name" maxLength={100} />
        </Field>
        <Field label="Apellido" error={errors.apellido1}>
          <input value={form.apellido1} onChange={(e) => set('apellido1', e.target.value)} className="field" autoComplete="family-name" maxLength={100} />
        </Field>
        <Field label="Segundo nombre" optional>
          <input value={form.nombre2} onChange={(e) => set('nombre2', e.target.value)} className="field" autoComplete="additional-name" maxLength={100} />
        </Field>
        <Field label="Segundo apellido" optional>
          <input value={form.apellido2} onChange={(e) => set('apellido2', e.target.value)} className="field" maxLength={100} />
        </Field>
      </div>
      <Field label="Correo" error={errors.email} hint="Si lo cambias, te enviaremos un código para confirmarlo.">
        <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className="field" autoComplete="email" spellCheck={false} />
      </Field>
      <Field label="Biografía" optional hint={`${form.bio.length}/500. Qué cocinas, de dónde eres, tu plato estrella.`}>
        <textarea value={form.bio} onChange={(e) => set('bio', e.target.value.slice(0, 500))} className="field min-h-24 [field-sizing:content]" rows={3} />
      </Field>
      <div className="flex gap-3">
        <Button type="submit" loading={saving} disabled={!cambiado}>Guardar cambios</Button>
        {cambiado && <Button variant="ghost" onClick={() => setForm(desde(user))}>Descartar</Button>}
      </div>
    </form>
  );
}
