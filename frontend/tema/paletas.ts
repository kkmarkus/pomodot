import { type IdPaleta } from '../../backend/regras/ajustes';
import { cores } from './cores';

export { paletaPadrao, type IdPaleta } from '../../backend/regras/ajustes';

// Opções de cor de destaque. Fundo, cards e creme não mudam; só o destaque troca,
// por isso cada opção precisa manter o texto creme legível por cima (teste em frontend/testes/tema/contraste.test.ts).
export const paletas: readonly { id: IdPaleta; nome: string; destaque: string }[] = [
  { id: 'azul', nome: 'Azul', destaque: '#506385' },
  { id: 'musgo', nome: 'Musgo', destaque: '#4F6B4E' },
  { id: 'terracota', nome: 'Terracota', destaque: '#9A5338' },
  { id: 'ameixa', nome: 'Ameixa', destaque: '#6A4F7D' },
  { id: 'vermelho', nome: 'Vermelho', destaque: '#B3261E' },
  { id: 'petroleo', nome: 'Petróleo', destaque: '#2F6B6B' },
];

export const corDaPaleta = (id: IdPaleta): string => paletas.find((p) => p.id === id)!.destaque;

// Cores das atividades nas estatísticas, na ordem de quem teve mais foco.
export const coresDasAtividades: readonly string[] = [cores.atividade1, cores.atividade2, cores.atividade3, cores.atividade4, cores.atividade5];
