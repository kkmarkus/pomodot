// Só em desenvolvimento: mostra os componentes base no aparelho. A rota (src/app/galeria.tsx) só a carrega com __DEV__.
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Abertura } from '../componentes/Abertura';
import { BotaoPrincipal } from '../componentes/BotaoPrincipal';
import { Card, corDoTextoNoCard } from '../componentes/Card';
import { Chip } from '../componentes/Chip';
import { DialDePontos } from '../componentes/DialDePontos';
import { useDestaque } from '../contexto/AjustesContexto';
import { cores } from '../tema/cores';
import { fontes } from '../tema/tipografia';

const FILTROS = ['TODAS', 'HOJE', 'PRÓXIMAS', 'SEM PRAZO', 'ATRASADAS'];

export default function Galeria() {
  const insets = useSafeAreaInsets();
  const destaque = useDestaque();
  const [filtro, setFiltro] = useState(0);
  const [fracao, setFracao] = useState(0.7);
  const [duracaoMin, setDuracaoMin] = useState(25);
  const [apagado, setApagado] = useState(false);
  const [simulando, setSimulando] = useState(false);
  const [vendoAbertura, setVendoAbertura] = useState(false);

  // Contagem regressiva acelerada (25 s para esvaziar) para ver se o dial aguenta atualizar várias vezes por segundo.
  useEffect(() => {
    if (!simulando) return;
    const id = setInterval(() => {
      setFracao((f) => {
        if (f <= 0.01) {
          setSimulando(false);
          return 0;
        }
        return f - 0.01;
      });
    }, 250);
    return () => clearInterval(id);
  }, [simulando]);

  return (
    <View style={estilos.tela}>
      <ScrollView style={estilos.tela} contentContainerStyle={[estilos.conteudo, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
        <Text style={estilos.titulo}>GALERIA · COMPONENTES</Text>

        <Text style={estilos.titulo}>CARDS</Text>
        <Card><Text style={[estilos.texto, { color: corDoTextoNoCard.padrao }]}>Card padrão</Text></Card>
        <Card variante="destaque"><Text style={[estilos.texto, { color: corDoTextoNoCard.destaque }]}>Card de destaque</Text></Card>
        <Card variante="creme" aoPressionar={() => {}} rotulo="Card creme tocável">
          <Text style={[estilos.texto, { color: corDoTextoNoCard.creme }]}>Card creme (toque)</Text>
        </Card>

        <Text style={estilos.titulo}>CHIPS (toque para selecionar)</Text>
        <View style={estilos.linha}>
          {FILTROS.map((rotulo, i) => (
            <Chip key={rotulo} rotulo={rotulo} selecionado={filtro === i} aoPressionar={() => setFiltro(i)} />
          ))}
        </View>

        <Text style={estilos.titulo}>BOTÕES</Text>
        <BotaoPrincipal rotulo="INICIAR" aoPressionar={() => {}} />
        <BotaoPrincipal rotulo="CANCELAR" variante="secundario" aoPressionar={() => {}} />
        <BotaoPrincipal rotulo="CRIAR TAREFA" variante="destaque" aoPressionar={() => {}} />
        <BotaoPrincipal rotulo="DESABILITADO" desabilitado aoPressionar={() => {}} />

        <Text style={estilos.titulo}>DIAL · {Math.round(fracao * 100)}% · {duracaoMin} MIN</Text>
        <View style={estilos.centro}>
          <DialDePontos tamanho={300} fracao={fracao} duracaoSeg={duracaoMin * 60} apagado={apagado} />
        </View>
        <View style={estilos.linha}>
          <Chip rotulo="−10%" aoPressionar={() => setFracao((f) => Math.max(0, f - 0.1))} />
          <Chip rotulo="+10%" aoPressionar={() => setFracao((f) => Math.min(1, f + 0.1))} />
          <Chip rotulo="CHEIO" aoPressionar={() => setFracao(1)} />
          <Chip rotulo="ZERO" aoPressionar={() => setFracao(0)} />
        </View>
        <View style={estilos.linha}>
          <Chip rotulo="5 MIN" selecionado={duracaoMin === 5} aoPressionar={() => setDuracaoMin(5)} />
          <Chip rotulo="25 MIN" selecionado={duracaoMin === 25} aoPressionar={() => setDuracaoMin(25)} />
          <Chip rotulo="45 MIN" selecionado={duracaoMin === 45} aoPressionar={() => setDuracaoMin(45)} />
          <Chip rotulo="90 MIN" selecionado={duracaoMin === 90} aoPressionar={() => setDuracaoMin(90)} />
        </View>
        <View style={estilos.linha}>
          <Chip rotulo="ESMAECIDO" selecionado={apagado} aoPressionar={() => setApagado((v) => !v)} />
          <Chip rotulo={simulando ? 'PARAR' : 'SIMULAR 25 S'} selecionado={simulando} aoPressionar={() => { if (!simulando) setFracao(1); setSimulando((v) => !v); }} />
        </View>

        <Text style={estilos.titulo}>ABERTURA DO APP</Text>
        <BotaoPrincipal rotulo="VER ABERTURA" variante="secundario" aoPressionar={() => setVendoAbertura(true)} />

        <BotaoPrincipal rotulo="VOLTAR" variante="secundario" aoPressionar={() => router.back()} />
      </ScrollView>
      {vendoAbertura && <Abertura cor={destaque} pronto aoTerminar={() => setVendoAbertura(false)} />}
    </View>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 16, gap: 12 },
  titulo: { fontFamily: fontes.texto, fontSize: 11, letterSpacing: 1.5, color: cores.textoSecundario },
  texto: { fontFamily: fontes.texto, fontSize: 14 },
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  centro: { alignItems: 'center' },
});
