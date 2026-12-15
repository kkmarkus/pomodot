// Medidas de espaçamento do app, em dp. Telas e componentes usam estes valores em vez de números
// soltos, para margens, gaps e cabeçalhos ficarem iguais de uma tela para outra.
export const espaco = {
  tela: 16, // margem lateral padrão
  telaDeFoco: 24, // só o Foco, como na demo
  entreCards: 12, // vertical entre cards
  entreColunas: 10, // horizontal em grades de 2 colunas
  entreLinhas: 8, // linhas de lista; rótulo -> card
  entreSecoes: 16, // seção -> seção (Ajustes, Tarefas)
  linhaDoCabecalho: 52, // altura do Alternador, a maior peça que mora na linha do título
  baixoDoCabecalho: 8, // espaço entre a linha do título e o que vem depois
  rodape: 12, // somado a insets.bottom em botões presos ao pé da tela
} as const;
