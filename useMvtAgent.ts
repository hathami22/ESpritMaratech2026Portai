import { useState } from 'react';
import { Mvt } from './models';

// Hook simple pour gérer un mouvement courant (Mvt)
export function useMvtAgent(initial?: Partial<Mvt>) {
  const [mvt, setMvt] = useState<Mvt>({
    id: Date.now(),
    label: '',
    handShape: 'flat',
    motionPath: 'static',
    intensity: 1,
    duration: 1,
    dateCreated: new Date().toISOString(),
    ...initial,
  });
  return { mvt, setMvt };
}