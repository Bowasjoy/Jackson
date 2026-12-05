export type WeddingThemeId =
  | 'royal-emerald'
  | 'dusty-rose'
  | 'royal-peacock'
  | 'amethyst-purple';

export interface WeddingTheme {
  id: WeddingThemeId;
  name: string;
  shortName: string;
  swatchColor: string;
  primary: string;
  primaryMid: string;
  primaryDeep: string;
  primaryShadow: string;
  primaryHighlight: string;
  headingInk: string;
  tintSoft: string;
  gold: string;
  goldLight: string;
  goldHighlight: string;
  goldDark: string;
  ivory: string;
  ivorySoft: string;
  parchment: string;
  borderSubtle: string;
  bodyInk: string;
  mutedInk: string;
  onPrimaryText: string;
  botanicalLight: string;
  botanicalMid: string;
  botanicalDark: string;
  petalTints: readonly [string, string, string, string, string];
  shadowRgb: string;
  panelMidRgb: string;
  panelDarkRgb: string;
  skyVeilTop: string;
  skyVeilMid: string;
  skyVeilBottom: string;
}

export const DEFAULT_WEDDING_THEME_ID: WeddingThemeId = 'royal-emerald';

export const WEDDING_THEMES: Record<WeddingThemeId, WeddingTheme> = {
  'royal-emerald': {
    id: 'royal-emerald',
    name: 'Royal Emerald',
    shortName: 'Emerald',
    swatchColor: '#123D2D',
    primary: '#123D2D',
    primaryMid: '#184C38',
    primaryDeep: '#0B281D',
    primaryShadow: '#071B12',
    primaryHighlight: '#2B6D52',
    headingInk: '#1D4B37',
    tintSoft: '#E7F3EB',
    gold: '#C9AD68',
    goldLight: '#E6CE8C',
    goldHighlight: '#F6E6B4',
    goldDark: '#947430',
    ivory: '#FAF6E9',
    ivorySoft: '#FFFDF7',
    parchment: '#F2EAD7',
    borderSubtle: '#DFD2B8',
    bodyInk: '#3D352C',
    mutedInk: '#6C593F',
    onPrimaryText: '#FFF9EF',
    botanicalLight: '#A8B79B',
    botanicalMid: '#788B64',
    botanicalDark: '#4E6842',
    petalTints: ['#F2A9B2', '#F8C9CE', '#E58D99', '#F4B6BE', '#F7CED2'],
    shadowRgb: '12, 42, 29',
    panelMidRgb: '24, 76, 56',
    panelDarkRgb: '11, 40, 29',
    skyVeilTop: 'rgba(250, 246, 233, 0.72)',
    skyVeilMid: 'rgba(253, 238, 220, 0.24)',
    skyVeilBottom: 'rgba(242, 234, 215, 0.78)',
  },
  'dusty-rose': {
    id: 'dusty-rose',
    name: 'Dusty Rose',
    shortName: 'Rose',
    swatchColor: '#AC657D',
    primary: '#AC657D',
    primaryMid: '#8E4B62',
    primaryDeep: '#6E3449',
    primaryShadow: '#471E2E',
    primaryHighlight: '#C57D95',
    headingInk: '#7B3850',
    tintSoft: '#FCEAEF',
    gold: '#C9A06B',
    goldLight: '#E7C89E',
    goldHighlight: '#FAE8CB',
    goldDark: '#8D6636',
    ivory: '#FFF2F1',
    ivorySoft: '#FFFAFA',
    parchment: '#F7E1E0',
    borderSubtle: '#E8CACA',
    bodyInk: '#442E34',
    mutedInk: '#75535E',
    onPrimaryText: '#FFFDFB',
    botanicalLight: '#CFAEB7',
    botanicalMid: '#9B7480',
    botanicalDark: '#694550',
    petalTints: ['#E8A2B4', '#F4C6D0', '#D9829B', '#F0B3C2', '#F8D7DF'],
    shadowRgb: '110, 52, 73',
    panelMidRgb: '150, 82, 106',
    panelDarkRgb: '110, 52, 73',
    skyVeilTop: 'rgba(255, 242, 241, 0.76)',
    skyVeilMid: 'rgba(252, 224, 226, 0.26)',
    skyVeilBottom: 'rgba(247, 225, 224, 0.8)',
  },
  'royal-peacock': {
    id: 'royal-peacock',
    name: 'Royal Peacock',
    shortName: 'Peacock',
    swatchColor: '#006D77',
    primary: '#006D77',
    primaryMid: '#035A63',
    primaryDeep: '#023E45',
    primaryShadow: '#012529',
    primaryHighlight: '#158D99',
    headingInk: '#005A63',
    tintSoft: '#E2F3F1',
    gold: '#C5A35C',
    goldLight: '#E3CA8B',
    goldHighlight: '#F6E5B7',
    goldDark: '#8E6D2B',
    ivory: '#F3FAF7',
    ivorySoft: '#FBFEFD',
    parchment: '#E3F1EC',
    borderSubtle: '#C5DDD6',
    bodyInk: '#263B3B',
    mutedInk: '#4E6969',
    onPrimaryText: '#FAFDFC',
    botanicalLight: '#8EC2BA',
    botanicalMid: '#4E8E87',
    botanicalDark: '#255E58',
    petalTints: ['#BFE2DC', '#E6F4F0', '#F4C6CE', '#9CD0C8', '#FFF8EC'],
    shadowRgb: '0, 78, 86',
    panelMidRgb: '3, 90, 99',
    panelDarkRgb: '2, 62, 69',
    skyVeilTop: 'rgba(243, 250, 247, 0.74)',
    skyVeilMid: 'rgba(227, 241, 236, 0.24)',
    skyVeilBottom: 'rgba(227, 241, 236, 0.8)',
  },
  'amethyst-purple': {
    id: 'amethyst-purple',
    name: 'Amethyst Purple',
    shortName: 'Amethyst',
    swatchColor: '#70438C',
    primary: '#70438C',
    primaryMid: '#5A3373',
    primaryDeep: '#3F2054',
    primaryShadow: '#261134',
    primaryHighlight: '#8D5CA8',
    headingInk: '#593073',
    tintSoft: '#F1E6FA',
    gold: '#C5A36B',
    goldLight: '#E3CA98',
    goldHighlight: '#F6E6C4',
    goldDark: '#8B6A34',
    ivory: '#F9F1FF',
    ivorySoft: '#FDF9FF',
    parchment: '#EFE0FA',
    borderSubtle: '#DAC6EB',
    bodyInk: '#352840',
    mutedInk: '#654F77',
    onPrimaryText: '#FCF9FF',
    botanicalLight: '#BAA4CD',
    botanicalMid: '#836C99',
    botanicalDark: '#533D69',
    petalTints: ['#D8B9EE', '#EAD7FA', '#C79EE3', '#F3E8FD', '#E2C5F4'],
    shadowRgb: '80, 40, 108',
    panelMidRgb: '91, 52, 116',
    panelDarkRgb: '64, 33, 84',
    skyVeilTop: 'rgba(249, 241, 255, 0.74)',
    skyVeilMid: 'rgba(239, 224, 250, 0.24)',
    skyVeilBottom: 'rgba(239, 224, 250, 0.8)',
  },
};

export const WEDDING_THEME_LIST: WeddingTheme[] = [
  WEDDING_THEMES['royal-emerald'],
  WEDDING_THEMES['dusty-rose'],
  WEDDING_THEMES['royal-peacock'],
  WEDDING_THEMES['amethyst-purple'],
];

export function isValidWeddingThemeId(value: string | null | undefined): value is WeddingThemeId {
  return Boolean(value && value in WEDDING_THEMES);
}

export function getThemeCssVariables(theme: WeddingTheme): Record<string, string> {
  return {
    '--theme-primary': theme.primary,
    '--theme-primary-mid': theme.primaryMid,
    '--theme-primary-deep': theme.primaryDeep,
    '--theme-primary-shadow': theme.primaryShadow,
    '--theme-primary-highlight': theme.primaryHighlight,
    '--theme-heading-ink': theme.headingInk,
    '--theme-tint-soft': theme.tintSoft,
    '--theme-gold': theme.gold,
    '--theme-gold-light': theme.goldLight,
    '--theme-gold-highlight': theme.goldHighlight,
    '--theme-gold-dark': theme.goldDark,
    '--theme-ivory': theme.ivory,
    '--theme-ivory-soft': theme.ivorySoft,
    '--theme-parchment': theme.parchment,
    '--theme-border-subtle': theme.borderSubtle,
    '--theme-body-ink': theme.bodyInk,
    '--theme-muted-ink': theme.mutedInk,
    '--theme-on-primary-text': theme.onPrimaryText,
    '--theme-botanical-light': theme.botanicalLight,
    '--theme-botanical-mid': theme.botanicalMid,
    '--theme-botanical-dark': theme.botanicalDark,
    '--theme-shadow-rgb': theme.shadowRgb,
    '--theme-panel-mid-rgb': theme.panelMidRgb,
    '--theme-panel-dark-rgb': theme.panelDarkRgb,
  };
}
