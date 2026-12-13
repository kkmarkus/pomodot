// Opções de cor de destaque. Fundo, cards e creme não mudam; só o destaque troca,
// por isso cada opção precisa manter o texto creme legível por cima (teste em contraste.test.ts).
export const paletas = [
  { id: 'azul', nome: 'Azul', destaque: '#506385' },
  { id: 'musgo', nome: 'Musgo', destaque: '#4F6B4E' },
  { id: 'terracota', nome: 'Terracota', destaque: '#9A5338' },
  { id: 'ameixa', nome: 'Ameixa', destaque: '#6A4F7D' },
  { id: 'vermelho', nome: 'Vermelho', destaque: '#B3261E' },
  { id: 'petroleo', nome: 'Petróleo', destaque: '#2F6B6B' },
] as const;

export type IdPaleta = (typeof paletas)[number]['id'];

export const paletaPadrao: IdPaleta = 'azul';
