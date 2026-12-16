import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { comparar, deIso, diaDaSemana, gradeDoMes, paraIso, somarMeses, type Data } from '../../backend/utils/datas';
import { FolhaInferior } from './FolhaInferior';
import { IconePixel } from './IconePixel';
import { useDestaque } from '../contexto/AjustesContexto';

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NOMES_DOS_DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

interface Props {
  atual: string | null;
  hoje: Data; // dias antes dele não podem ser escolhidos
  aoCancelar: () => void;
  aoEscolher: (data: string) => void;
}

export function FolhaDeCalendario({ atual, hoje, aoCancelar, aoEscolher }: Props) {
  const destaque = useDestaque();
  const escolhido = atual ? deIso(atual) : null;
  const primeiroMes = { ...hoje, dia: 1 };
  const [mes, setMes] = useState(() =>
    escolhido && comparar(escolhido, hoje) >= 0 ? { ...escolhido, dia: 1 } : primeiroMes,
  );
  const naPrimeira = comparar(mes, primeiroMes) <= 0;

  const seta = (delta: number, rotulo: string, icone: 'anterior' | 'proximo', desabilitada = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desabilitada }}
      disabled={desabilitada}
      onPress={() => setMes((m) => somarMeses(m, delta))}
      style={[estilos.seta, desabilitada && estilos.apagado]}
    >
      <IconePixel nome={icone} cor={cores.creme} />
    </Pressable>
  );

  return (
    <FolhaInferior rotulo="PRAZO" aoCancelar={aoCancelar}>
      <View style={estilos.topo}>
        {seta(-1, 'Mês anterior', 'anterior', naPrimeira)}
        <Text style={estilos.mes} accessibilityLiveRegion="polite">
          {MESES[mes.mes - 1].toUpperCase()} {mes.ano}
        </Text>
        {seta(1, 'Próximo mês', 'proximo')}
      </View>
      <View>
        <View style={estilos.semana}>
          {SEMANA.map((letra, i) => (
            <Text key={i} style={[estilos.casa, estilos.letra]}>{letra}</Text>
          ))}
        </View>
        {gradeDoMes(mes.ano, mes.mes).map((semana, i) => (
          <View key={i} style={estilos.semana}>
            {semana.map((d, j) => {
              if (!d) return <View key={j} style={estilos.casa} />;
              const passado = comparar(d, hoje) < 0;
              const marcado = !!escolhido && comparar(d, escolhido) === 0;
              return (
                <Pressable
                  key={j}
                  accessibilityRole="button"
                  accessibilityLabel={`${NOMES_DOS_DIAS[diaDaSemana(d)]}, ${d.dia} de ${MESES[d.mes - 1]}`}
                  accessibilityState={{ disabled: passado, selected: marcado }}
                  disabled={passado}
                  onPress={() => aoEscolher(paraIso(d))}
                  style={estilos.casa}
                >
                  <View style={[estilos.dia, comparar(d, hoje) === 0 && estilos.hoje, marcado && { backgroundColor: destaque, borderColor: destaque }]}>
                    <Text style={[estilos.numero, passado && estilos.apagado]}>{d.dia}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </FolhaInferior>
  );
}

const estilos = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mes: { fontFamily: fontes.textoNegrito, fontSize: 14, letterSpacing: 1.5, color: cores.creme },
  seta: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: cores.bordaForte, alignItems: 'center', justifyContent: 'center' },
  semana: { flexDirection: 'row' },
  casa: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  letra: { height: 24, textAlign: 'center', fontFamily: fontes.texto, fontSize: 11, color: cores.textoSecundario },
  dia: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  hoje: { borderColor: cores.creme },
  numero: { fontFamily: fontes.texto, fontSize: 14, color: cores.creme },
  apagado: { opacity: 0.3 },
});
