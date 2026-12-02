export type PitchId = 'potrero' | 'nocturno' | 'playa' | 'urbano';

export interface PitchConfig {
  id: PitchId;
  name: string;
  subtitle: string;
  turfA: string;
  turfB: string;
  apronColor: string;
  lineColor: string;
  /** Carteles LED alrededor de la cancha: un solo tono que combina con la cancha. */
  board: { bg: string; stripe: string; text: string };
  postColor: string;
  netColor: string;
  isNight?: boolean;
  isSand?: boolean;
  isUrban?: boolean;
}

export const PITCHES: Record<PitchId, PitchConfig> = {
  potrero: {
    id: 'potrero',
    name: 'Potrero Clásico',
    subtitle: 'Césped sintético al atardecer',
    turfA: '#2FA34A',
    turfB: '#278E3E',
    apronColor: '#23262E',
    lineColor: 'rgba(255, 255, 255, 0.9)',
    board: { bg: '#1B4D2C', stripe: '#226036', text: '#F4EFE6' },
    postColor: '#FFFFFF',
    netColor: 'rgba(255, 255, 255, 0.5)',
  },
  nocturno: {
    id: 'nocturno',
    name: 'Estadio Nocturno',
    subtitle: 'Reflectores y césped profesional',
    turfA: '#15803D',
    turfB: '#166534',
    apronColor: '#111318',
    lineColor: 'rgba(248, 250, 252, 0.95)',
    board: { bg: '#0F1A2A', stripe: '#16263B', text: '#F5D04A' },
    postColor: '#F8FAFC',
    netColor: 'rgba(248, 250, 252, 0.45)',
    isNight: true,
  },
  playa: {
    id: 'playa',
    name: 'Arena de Playa',
    subtitle: 'Fútbol 5 sobre arena dorada',
    turfA: '#F2C97D',
    turfB: '#E7BC6D',
    apronColor: '#0E7490',
    lineColor: 'rgba(255, 255, 255, 0.85)',
    board: { bg: '#0A5566', stripe: '#0D6577', text: '#FFF4DC' },
    postColor: '#FFFBEB',
    netColor: 'rgba(255, 255, 255, 0.58)',
    isSand: true,
  },
  urbano: {
    id: 'urbano',
    name: 'Cancha Urbana',
    subtitle: 'Piso callejero de alto grip',
    turfA: '#3A3D45',
    turfB: '#32353C',
    apronColor: '#1C1D22',
    lineColor: '#FACC15',
    board: { bg: '#24262C', stripe: '#2E3038', text: '#FACC15' },
    postColor: '#FACC15',
    netColor: 'rgba(250, 204, 21, 0.45)',
    isUrban: true,
  },
};

export const PITCH_LIST: PitchConfig[] = Object.values(PITCHES);
