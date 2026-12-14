import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Recorrencia } from '../regras/recorrencia';
import { textoDaRecorrencia } from '../regras/tarefas';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { Chip } from './Chip';
import { FolhaInferior } from './FolhaInferior';
import { IconePixel } from './IconePixel';

const DIAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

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

  const alternarDia = (d: number) => {
    const novos = dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d].sort((a, b) => a - b);
    setR(novos.length ? { frequencia: 'semanal', dias: novos } : null);
  };
  const passo = (diaDoMes: number, delta: number, rotulo: string, icone: 'mais' | 'menos') => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={() => setR({ frequencia: 'mensal', diaDoMes: ((diaDoMes - 1 + delta + 31) % 31) + 1 })}
      style={estilos.passo}
    >
      <IconePixel nome={icone} cor={cores.creme} ponto={2} />
    </Pressable>
  );

  return (
    <FolhaInferior rotulo="REPETIÇÃO" aoCancelar={aoCancelar} aoConfirmar={() => aoConfirmar(r)}>
        <Text style={estilos.titulo}>{r ? textoDaRecorrencia(r) : 'NÃO REPETE'}</Text>
        <View style={estilos.chips}>
          <Chip rotulo="NÃO" selecionado={r === null} aoPressionar={() => setR(null)} />
          <Chip
            rotulo="SEMANAL"
            selecionado={r?.frequencia === 'semanal'}
            aoPressionar={() => {
              if (r?.frequencia !== 'semanal') setR({ frequencia: 'semanal', dias: [diaSugerido.daSemana] });
            }}
          />
          <Chip
            rotulo="MENSAL"
            selecionado={r?.frequencia === 'mensal'}
            aoPressionar={() => {
              if (r?.frequencia !== 'mensal') setR({ frequencia: 'mensal', diaDoMes: diaSugerido.doMes });
            }}
          />
        </View>
        {r?.frequencia === 'semanal' && (
          <View style={estilos.chips}>
            {DIAS.map((nome, d) => (
              <Chip key={nome} rotulo={nome} selecionado={dias.includes(d)} aoPressionar={() => alternarDia(d)} />
            ))}
          </View>
        )}
        {r?.frequencia === 'mensal' && (
          <View style={estilos.linha}>
            {passo(r.diaDoMes, -1, 'Dia anterior', 'menos')}
            <Text style={estilos.numero} accessibilityLabel={`Dia ${r.diaDoMes} do mês`}>{r.diaDoMes}</Text>
            {passo(r.diaDoMes, 1, 'Próximo dia', 'mais')}
          </View>
        )}
    </FolhaInferior>
  );
}

const estilos = StyleSheet.create({
  titulo: { fontFamily: fontes.texto, fontSize: 18, color: cores.creme },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  linha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  passo: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: cores.bordaForte, alignItems: 'center', justifyContent: 'center' },
  numero: { fontFamily: fontes.numero, fontSize: 26, color: cores.creme },
});
