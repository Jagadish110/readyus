/**
 * Colours and type copied from the website's globals.css and docs/mobile-wireframes.html:
 * leaf green for structure, vermillion only for prices and the main order action, warm cream and ink neutrals.
 */
export const color = {
  page: '#fbf8f6',
  paper: '#fdfcf8',
  surface: '#ffffff',
  surfaceSubtle: '#faf8f7',
  tile: '#f7f4ec',
  line: '#ede6e1',
  text: '#1c1614',
  muted: '#7a6e68',
  faint: '#b5a79f',
  leaf: '#246540',
  leafInk: '#1d5134',
  leafSoft: '#eff7f1',
  brand: '#ff4d1c',
  brandDark: '#e63a0b',
  brandSoft: '#fff1ec',
  success: '#13a463',
  danger: '#e11d48',
  warning: '#d97706',
  warningSoft: '#fff6e2',
  saffron: '#f59300',
  white: '#ffffff',
} as const;

export const font = {
  display: 'PlusJakartaSans_800ExtraBold',
  displayBold: 'PlusJakartaSans_700Bold',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  heavy: 'PlusJakartaSans_800ExtraBold',
  script: 'DancingScript_700Bold',
} as const;

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const;

export const shadow = {
  card: {
    shadowColor: '#1c1614',
    shadowOpacity: 0.08,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
} as const;
