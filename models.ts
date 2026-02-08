// Modèle TypeScript pour un mouvement (Mvt)
export interface Mvt {
  id: number;
  label: string;
  description?: string;
  handShape: 'flat' | 'fist' | 'point' | 'open' | 'ok';
  motionPath: 'outward' | 'circular' | 'up-down' | 'side-to-side' | 'static';
  intensity: number;
  duration: number;
  dateCreated: string; // ISO date
}