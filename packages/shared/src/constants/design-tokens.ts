export const SINAPSE_TOKENS = {
  dark: {
    bgPrimary: '#09090B',
    bgSecondary: '#111113',
    bgSurface: '#18181B',
    textPrimary: '#F5F5F7',
    textSecondary: '#A1A1AA',
    accent: '#B8A6FF',
    success: '#86EFAC',
    borderSubtle: 'rgba(255, 255, 255, 0.08)',
  },
  light: {
    bgPrimary: '#F6F6F9',
    bgSecondary: '#EFEFF4',
    bgSurface: '#FFFFFF',
    textPrimary: '#0F0F12',
    textSecondary: '#52525B',
    accent: '#6D54E8',
    success: '#16A34A',
    borderSubtle: 'rgba(15, 15, 18, 0.09)',
  },
} as const;

export const DEFAULT_TIMEZONE = 'America/Sao_Paulo';

export const DEFAULT_REVIEW_INTERVALS_DAYS = [1, 7, 15, 30, 60] as const;

export const SUBJECT_COLOR_PALETTE = [
  '#B8A6FF',
  '#86EFAC',
  '#7DD3FC',
  '#FCD34D',
  '#FDA4AF',
  '#C4B5FD',
  '#5EEAD4',
  '#FDBA74',
] as const;

export const SUBJECT_ICON_OPTIONS = [
  { id: 'scale', label: 'Direito / Normas' },
  { id: 'book', label: 'Leitura / Teoria' },
  { id: 'brain', label: 'Raciocínio / Lógica' },
  { id: 'cpu', label: 'Tecnologia / Dados' },
  { id: 'calculator', label: 'Exatas / Cálculo' },
  { id: 'flask', label: 'Ciências' },
  { id: 'globe', label: 'Atualidades / Idiomas' },
  { id: 'compass', label: 'Estratégia / Geral' },
] as const;

export const WEEKDAY_LABELS_PT = [
  { value: 0, short: 'Dom', full: 'Domingo' },
  { value: 1, short: 'Seg', full: 'Segunda-feira' },
  { value: 2, short: 'Ter', full: 'Terça-feira' },
  { value: 3, short: 'Qua', full: 'Quarta-feira' },
  { value: 4, short: 'Qui', full: 'Quinta-feira' },
  { value: 5, short: 'Sex', full: 'Sexta-feira' },
  { value: 6, short: 'Sáb', full: 'Sábado' },
] as const;
