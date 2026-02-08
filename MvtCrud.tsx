import React, { useState } from 'react';
import { Mvt } from './models';

const initialMvts: Mvt[] = [
  {
    id: 1,
    label: 'Bonjour',
    description: 'Salutation',
    handShape: 'flat',
    motionPath: 'outward',
    intensity: 1,
    duration: 1.5,
    dateCreated: new Date().toISOString(),
  },
];

export default function MvtCrud() {
  const [mvts, setMvts] = useState<Mvt[]>(initialMvts);
  const [form, setForm] = useState<Partial<Mvt>>({});
  const [editId, setEditId] = useState<number | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label || !form.handShape || !form.motionPath || !form.intensity || !form.duration) return;
    if (editId !== null) {
      setMvts(mvts.map(m => m.id === editId ? { ...m, ...form, id: editId } as Mvt : m));
      setEditId(null);
    } else {
      setMvts([
        ...mvts,
        {
          ...(form as Mvt),
          id: Date.now(),
          dateCreated: new Date().toISOString(),
        },
      ]);
    }
    setForm({});
  };

  const handleEdit = (id: number) => {
    const mvt = mvts.find(m => m.id === id);
    if (mvt) {
      setForm(mvt);
      setEditId(id);
    }
  };

  const handleDelete = (id: number) => {
    setMvts(mvts.filter(m => m.id !== id));
    if (editId === id) {
      setEditId(null);
      setForm({});
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '2rem auto', background: '#18181b', color: '#fff', padding: 24, borderRadius: 16 }}>
      <h2 style={{ textAlign: 'center', marginBottom: 16 }}>Gestion des Mouvements</h2>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <input name="label" placeholder="Label" value={form.label || ''} onChange={handleChange} required />
        <input name="description" placeholder="Description" value={form.description || ''} onChange={handleChange} />
        <select name="handShape" value={form.handShape || ''} onChange={handleChange} required>
          <option value="">Forme de main</option>
          <option value="flat">Plat</option>
          <option value="fist">Poing</option>
          <option value="point">Doigt</option>
          <option value="open">Ouvert</option>
          <option value="ok">OK</option>
        </select>
        <select name="motionPath" value={form.motionPath || ''} onChange={handleChange} required>
          <option value="">Trajectoire</option>
          <option value="outward">Vers l'extérieur</option>
          <option value="circular">Circulaire</option>
          <option value="up-down">Haut-Bas</option>
          <option value="side-to-side">Côté à Côté</option>
          <option value="static">Statique</option>
        </select>
        <input name="intensity" type="number" step="0.1" min="0.5" max="2" placeholder="Intensité" value={form.intensity || ''} onChange={handleChange} required />
        <input name="duration" type="number" step="0.1" min="0.5" max="5" placeholder="Durée (s)" value={form.duration || ''} onChange={handleChange} required />
        <button type="submit" style={{ background: '#6366f1', color: '#fff', border: 'none', borderRadius: 8, padding: 8, fontWeight: 700 }}>
          {editId !== null ? 'Modifier' : 'Ajouter'}
        </button>
      </form>
      <ul style={{ marginTop: 24, listStyle: 'none', padding: 0 }}>
        {mvts.map(mvt => (
          <li key={mvt.id} style={{ background: '#23232b', marginBottom: 8, borderRadius: 8, padding: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div><b>{mvt.label}</b> <span style={{ fontSize: 12, color: '#a3a3a3' }}>({mvt.handShape}, {mvt.motionPath})</span></div>
            <div style={{ fontSize: 12 }}>{mvt.description}</div>
            <div style={{ fontSize: 11, color: '#a3a3a3' }}>Intensité: {mvt.intensity} | Durée: {mvt.duration}s</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <button onClick={() => handleEdit(mvt.id)} style={{ background: '#fbbf24', color: '#18181b', border: 'none', borderRadius: 6, padding: '2px 8px', fontWeight: 700 }}>Éditer</button>
              <button onClick={() => handleDelete(mvt.id)} style={{ background: '#ef4444', color: '#fff', border: 'none', borderRadius: 6, padding: '2px 8px', fontWeight: 700 }}>Supprimer</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
