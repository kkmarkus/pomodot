import { useState } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { opcoesDePrazo } from '../../backend/regras/novaTarefa';
import type { Recorrencia } from '../../backend/regras/recorrencia';
import { descricaoDoPrazo, textoDaRecorrencia } from '../../backend/regras/tarefas';
import type { Mudanca } from '../../backend/regras/textoDaTarefa';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';
import { deIso, diaDaSemana, hojeDe, horaDe } from '../../backend/utils/datas';
import { CardDeCampo } from './CardDeCampo';
import { Chip } from './Chip';
import { FolhaDeCalendario } from './FolhaDeCalendario';
import { FolhaDeRelogio } from './FolhaDeRelogio';
import { FolhaDeRepeticao } from './FolhaDeRepeticao';

interface Props {
  prazoData: string | null;
  prazoHora: string | null;
  recorrencia: Recorrencia | null;
  agora: Date;
  mostrarChips: boolean; // sem prazo e sem problema a resolver: oferece os atalhos
  notaDaHora?: string;
  aoMudar: (m: Mudanca) => void;
}

// Prazo, hora e repetição, com os seletores. Quem usa decide o que a mudança faz: na criação
// ela é escrita no texto; na edição vai direto para os campos.
export function CamposDaTarefa({ prazoData, prazoHora, recorrencia, agora, mostrarChips, notaDaHora, aoMudar }: Props) {
  const [seletor, setSeletor] = useState<'data' | 'hora' | 'repeticao' | null>(null);
  const hoje = hojeDe(agora);
  const referencia = prazoData ? deIso(prazoData) : hoje;

  const abrir = (qual: 'data' | 'hora' | 'repeticao') => {
    Keyboard.dismiss();
    setSeletor(qual);
  };
  const escolher = (m: Mudanca) => {
    setSeletor(null);
    aoMudar(m);
  };

  return (
    <>
      {mostrarChips ? (
        <CardDeCampo rotulo="QUANDO QUER TERMINAR? · OPCIONAL" largo vazio>
          <View style={estilos.chips}>
            {opcoesDePrazo(hoje).map((o) => (
              <Chip key={o.rotulo} rotulo={o.rotulo} aoPressionar={() => aoMudar({ data: o.data })} />
            ))}
            <Chip rotulo="OUTRA DATA" aoPressionar={() => abrir('data')} />
          </View>
          <Text style={estilos.dica}>Sem escolher, fica SEM PRAZO.</Text>
        </CardDeCampo>
      ) : (
        <CardDeCampo
          rotulo="PRAZO"
          largo
          vazio={!prazoData}
          aoPressionar={() => abrir('data')}
          aoTirar={prazoData ? () => aoMudar({ data: null }) : undefined}
        >
          <Text style={estilos.valor}>{descricaoDoPrazo({ prazoData, prazoHora: null, recorrencia: null }, hoje).texto}</Text>
        </CardDeCampo>
      )}

      <CardDeCampo
        rotulo="AVISAR ÀS"
        vazio={!prazoHora}
        aoPressionar={() => abrir('hora')}
        aoTirar={prazoHora ? () => aoMudar({ hora: null }) : undefined}
      >
        <Text style={estilos.valor}>{prazoHora ?? 'SEM AVISO'}</Text>
        {notaDaHora && <Text style={estilos.dica}>{notaDaHora}</Text>}
      </CardDeCampo>
      <CardDeCampo rotulo="REPETIÇÃO" vazio={!recorrencia} aoPressionar={() => abrir('repeticao')}>
        <Text style={estilos.valor}>{recorrencia ? textoDaRecorrencia(recorrencia) : 'NÃO'}</Text>
      </CardDeCampo>

      {seletor === 'data' && (
        <FolhaDeCalendario atual={prazoData} hoje={hoje} aoCancelar={() => setSeletor(null)} aoEscolher={(data) => escolher({ data })} />
      )}
      {seletor === 'hora' && (
        <FolhaDeRelogio inicial={prazoHora ?? horaDe(agora)} aoCancelar={() => setSeletor(null)} aoConfirmar={(hora) => escolher({ hora })} />
      )}
      {seletor === 'repeticao' && (
        <FolhaDeRepeticao
          atual={recorrencia}
          diaSugerido={{ daSemana: diaDaSemana(referencia), doMes: referencia.dia }}
          aoCancelar={() => setSeletor(null)}
          aoConfirmar={(nova) => {
            setSeletor(null);
            if (JSON.stringify(nova) !== JSON.stringify(recorrencia)) aoMudar({ recorrencia: nova });
          }}
        />
      )}
    </>
  );
}

const estilos = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingVertical: 4 },
  valor: { fontFamily: fontes.texto, fontSize: 16, color: cores.creme },
  dica: { fontFamily: fontes.texto, fontSize: 12, lineHeight: 18, color: cores.textoSecundario },
});
