import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Recorrencia } from '../../backend/regras/recorrencia';
import { textoDaRecorrencia } from '../../backend/regras/tarefas';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { useDestaque } from '../contexto/AjustesContexto';
import { Alternador } from './Alternador';
import { FolhaInferior } from './FolhaInferior';
import { IconePixel } from './IconePixel';
import { NumeroPixel } from './NumeroPixel';

const DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const DIAS_POR_EXTENSO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

type Tipo = 'nao' | 'semanal' | 'mensal';
const TIPOS: { valor: Tipo; rotulo: string }[] = [
  { valor: 'nao', rotulo: 'NÃO' },
  { valor: 'semanal', rotulo: 'SEMANAL' },
  { valor: 'mensal', rotulo: 'MENSAL' },
];

interface Props {
  atual: Recorrencia | null;
  diaSugerido: { daSemana: number; doMes: number }; // ponto de partida, tirado do prazo
  aoCancelar: () => void;
  aoConfirmar: (r: Recorrencia | null) => void;
}

// Montada só enquanto aberta, então o rascunho sempre começa no valor atual.
export function FolhaDeRepeticao({ atual, diaSugerido, aoCancelar, aoConfirmar }: Props) {
  const [r, setR] = useState<Recorrencia | null>(atual);
  const dias = r?.frequencia === 'semanal' ? r.dias : [];
  const destaque = useDestaque();
  // "Toda última sexta do mês" (só vem do texto) é mensal: fica nessa aba, o título já a descreve.
  const tipo: Tipo = r === null ? 'nao' : r.frequencia === 'semanal' ? 'semanal' : 'mensal';

  const escolherTipo = (t: Tipo) => {
    if (t === tipo) return;
    if (t === 'nao') setR(null);
    else if (t === 'semanal') setR({ frequencia: 'semanal', dias: [diaSugerido.daSemana] });
    else setR({ frequencia: 'mensal', diaDoMes: diaSugerido.doMes });
  };

  const alternarDia = (d: number) => {
    // O último dia marcado não sai: para não repetir, é a aba NÃO.
    if (dias.includes(d) && dias.length === 1) return;
    const novos = dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d].sort((a, b) => a - b);
    setR({ frequencia: 'semanal', dias: novos });
  };
  const passo = (diaDoMes: number, delta: number, rotulo: string, icone: 'mais' | 'menos') => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={() => setR({ frequencia: 'mensal', diaDoMes: ((diaDoMes - 1 + delta + 31) % 31) + 1 })}
      style={estilos.passo}
    >
      <IconePixel nome={icone} cor={cores.creme} />
    </Pressable>
  );

  return (
    <FolhaInferior rotulo="REPETIÇÃO" aoCancelar={aoCancelar} aoConfirmar={() => aoConfirmar(r)}>
        <Text style={estilos.titulo}>{r ? textoDaRecorrencia(r) : 'NÃO REPETE'}</Text>
        <Alternador rotulo="Repetição" opcoes={TIPOS} valor={tipo} aoMudar={escolherTipo} cheio />
        <View style={estilos.detalhe}>
          {r?.frequencia === 'semanal' && (
            <View style={estilos.dias}>
              {DIAS.map((nome, d) => {
                const marcado = dias.includes(d);
                return (
                  <Pressable
                    key={nome}
                    accessibilityRole="button"
                    accessibilityLabel={DIAS_POR_EXTENSO[d]}
                    accessibilityState={{ selected: marcado }}
                    onPress={() => alternarDia(d)}
                    style={[estilos.dia, marcado && { backgroundColor: destaque, borderColor: destaque }]}
                  >
                    <Text style={[estilos.diaRotulo, marcado && estilos.diaMarcado]}>{nome}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
          {r?.frequencia === 'mensal' && (
            <View style={estilos.linha}>
              {passo(r.diaDoMes, -1, 'Dia anterior', 'menos')}
              <NumeroPixel valor={String(r.diaDoMes)} tamanho={26} cor={cores.creme} centrado rotulo={`Dia ${r.diaDoMes} do mês`} />
              {passo(r.diaDoMes, 1, 'Próximo dia', 'mais')}
            </View>
          )}
        </View>
    </FolhaInferior>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: fontes.texto, fontSize: 18, color: cores.creme },
  // Altura fixa: a folha não pula ao trocar entre NÃO, SEMANAL e MENSAL.
  detalhe: { minHeight: 44, justifyContent: 'center' },
  dias: { flexDirection: 'row', gap: 6 },
  dia: { flex: 1, height: 44, borderRadius: 22, borderWidth: 1, borderColor: cores.bordaForte, alignItems: 'center', justifyContent: 'center' },
  diaRotulo: { fontFamily: fontes.textoNegrito, fontSize: 10, letterSpacing: 0.5, color: cores.textoSecundario },
  diaMarcado: { color: cores.creme },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  passo: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: cores.bordaForte, alignItems: 'center', justifyContent: 'center' },
});
