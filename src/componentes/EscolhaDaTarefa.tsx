import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useBanco } from '../contexto/BancoContexto';
import { criarSessoesRepositorio } from '../dados/sessoesRepositorio';
import { criarTarefasRepositorio, type Tarefa } from '../dados/tarefasRepositorio';
import { AJUSTES_EM_USO } from '../provisorio/ajustesEmUso';
import { agruparTarefas, contarSessoesPorTarefa, ehLembrete } from '../regras/tarefas';
import { cores } from '../tema/cores';
import { destaquePadrao } from '../tema/paletas';
import { fontes } from '../tema/tipografia';
import { BotaoPrincipal } from './BotaoPrincipal';

interface Props {
  aoEscolher: (tarefaId: number) => void;
  aoCancelar: () => void;
}

// Começar um foco sem ter partido de uma tarefa. Lembretes ficam de fora.
export function EscolhaDaTarefa({ aoEscolher, aoCancelar }: Props) {
  const banco = useBanco();
  const tarefasRepo = useMemo(() => criarTarefasRepositorio(banco), [banco]);
  const sessoesRepo = useMemo(() => criarSessoesRepositorio(banco), [banco]);
  const [lista, setLista] = useState<{ tarefas: Tarefa[]; feitas: Map<number, number> } | null>(null);
  const [escolhida, setEscolhida] = useState<number | null>(null);

  useEffect(() => {
    let vivo = true;
    void (async () => {
      const grupos = agruparTarefas(await tarefasRepo.listar(), new Date());
      const tarefas = [...grupos.hoje, ...grupos.proximos, ...grupos.semPrazo].filter((t) => !ehLembrete(t));
      const feitas = contarSessoesPorTarefa(await sessoesRepo.listarPorTarefas(tarefas.map((t) => t.id)));
      if (!vivo) return;
      setLista({ tarefas, feitas });
      setEscolhida(tarefas[0]?.id ?? null);
    })();
    return () => {
      vivo = false;
    };
  }, [tarefasRepo, sessoesRepo]);

  return (
    <View style={estilos.tela}>
      <Text style={estilos.rotulo}>INICIAR FOCO · {AJUSTES_EM_USO.focoMin} MIN</Text>
      <Text style={estilos.pergunta}>O que você vai fazer?</Text>
      <ScrollView style={estilos.rolagem} contentContainerStyle={estilos.opcoes} accessibilityRole="radiogroup">
        {lista?.tarefas.length === 0 && <Text style={estilos.detalhe}>Nenhuma tarefa pendente. Crie uma primeiro.</Text>}
        {lista?.tarefas.map((t) => {
          const marcada = t.id === escolhida;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: marcada }}
              onPress={() => setEscolhida(t.id)}
              style={[estilos.opcao, marcada && estilos.marcada]}
            >
              <View style={[estilos.circulo, marcada && estilos.circuloMarcado]} />
              <View style={estilos.textos}>
                <Text style={estilos.titulo}>{t.titulo}</Text>
                <Text style={estilos.detalhe}>{lista.feitas.get(t.id) ?? 0} de {t.estimativa} sessões</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={estilos.botoes}>
        <View style={estilos.botao}>
          <BotaoPrincipal rotulo="CANCELAR" variante="secundario" aoPressionar={aoCancelar} />
        </View>
        <View style={estilos.botao}>
          <BotaoPrincipal rotulo="INICIAR FOCO" desabilitado={escolhida === null} aoPressionar={() => aoEscolher(escolhida!)} />
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, gap: 14 },
  rotulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  pergunta: { fontFamily: fontes.textoNegrito, fontSize: 20, color: cores.creme },
  rolagem: { flex: 1 },
  opcoes: { gap: 8 },
  opcao: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.card },
  marcada: { borderColor: destaquePadrao },
  circulo: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: cores.anel },
  circuloMarcado: { borderWidth: 6, borderColor: destaquePadrao },
  textos: { flex: 1, gap: 2 },
  titulo: { fontFamily: fontes.texto, fontSize: 14, color: cores.creme },
  detalhe: { fontFamily: fontes.texto, fontSize: 11, color: cores.textoSecundario },
  botoes: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  botao: { flex: 1 },
});
