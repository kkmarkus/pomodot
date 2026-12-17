# Pomodot

[![CI](https://github.com/kkmarkus/pomodot/actions/workflows/ci.yml/badge.svg)](https://github.com/kkmarkus/pomodot/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/kkmarkus/pomodot)](https://github.com/kkmarkus/pomodot/releases/latest)

Pomodoro com lista de tarefas para Android, feito em React Native (Expo). Tudo fica no aparelho:
não há conta, servidor nem internet. A interface é toda desenhada em pontos, como um mostrador de LEDs.

## Recursos

- **Tarefas escritas do seu jeito.** Digite "revisar slides quinta às 15h" e o app entende o título, o
  prazo, a hora e a repetição. Uma linha por tarefa cria várias de uma vez.
- **Repetição.** Todo dia, semanal (nos dias escolhidos), mensal (inclusive no último dia do mês) e o
  n-ésimo dia da semana do mês (por exemplo, "toda última sexta do mês").
- **Foco com dial de pontos.** Foco, pausa curta e pausa longa, com a duração, a quantidade de ciclos
  e a pausa automática configuráveis. O tempo vem dos horários gravados, então continua certo com o app fechado.
- **Modo Standby.** Deite o celular com um pomodoro ativo e a tela vira um relógio de mesa, com brilho reduzido.
- **Som ao terminar.** Um aviso toca no segundo exato do fim da fase, com o app aberto.
- **Notificações com o app fechado.** Aviso de fim de foco e de pausa na hora certa, com vibração e na tela
  bloqueada, e botões para iniciar a pausa, iniciar o foco ou encerrar sem procurar o app.
- **Acompanhamento do foco.** Uma notificação fixa com a contagem regressiva do foco ou da pausa.
- **Lembrete na hora da tarefa.** Tarefas na mesma hora chegam juntas, numa notificação só.
- **Estatísticas.** Foco da semana e do mês, mapa dos últimos 6 meses, tempo por atividade e acerto das estimativas.
- **Resumo da sessão** ao encerrar um pomodoro, com o tempo focado e o total já feito na tarefa.
- **Backup e restauração** dos dados em um arquivo, validado antes de qualquer escrita.
- **Seis cores de destaque** e abertura animada.

O que ainda não existe: o tema claro, previsto para a próxima versão.

## Instalar

Baixe o `.apk` mais recente em [Releases](https://github.com/kkmarkus/pomodot/releases/latest), permita a
instalação de apps de fora da loja e abra o arquivo. Requer Android 7 ou mais novo.

## Rodar em desenvolvimento

Requisitos: Node 22 e o app [Expo Go](https://expo.dev/go) no celular (ou um emulador Android).

```bash
npm install
npx expo start
```

Escaneie o QR code com o Expo Go. Se o celular e o computador não estiverem na mesma rede, use
`npx expo start --tunnel`.

### Scripts

| Comando | O que faz |
|---|---|
| `npm start` | Inicia o servidor de desenvolvimento |
| `npm run typecheck` | Confere os tipos (TypeScript) |
| `npm run lint` | Confere o estilo e erros comuns |
| `npm test` | Roda os testes (Jest) |

A cada push, o [CI](.github/workflows/ci.yml) roda os três últimos.

## Estrutura

```
pomodot/
├── .github/workflows/
│   └── ci.yml                  # tipos, lint e testes a cada push
├── assets/
│   ├── sons/                   # som de fim de fase
│   ├── licencas/               # licenças (OFL) das fontes
│   └── *.png                   # ícone, ícone adaptativo e tela de abertura
├── modules/
│   └── pomodot-contagem/       # módulo nativo (Kotlin): notificação com cronômetro regressivo do Android
├── scripts/                    # geradores de ícones e sons (Node, sem dependências)
├── src/
│   └── app/                    # TELAS: rotas do Expo Router (ele exige a pasta src/app)
│       ├── (abas)/             #   Início, Tarefas, Estatísticas e Ajustes
│       ├── foco.tsx            #   o pomodoro em andamento (e o Standby)
│       ├── nova-tarefa.tsx     #   criar e editar tarefa
│       ├── resumo.tsx          #   resumo ao encerrar um pomodoro
│       └── licencas.tsx
├── frontend/                   # INTERFACE: tudo o que usa React
│   ├── componentes/            #   peças visuais reutilizáveis (dial, cards, folhas, relógio...)
│   ├── contexto/               #   banco e ajustes, disponíveis para o app todo
│   ├── hooks/                  #   ligam as telas aos dados (useInicio, useSessaoDeFoco...) e ao aparelho (standby/)
│   ├── gatilhos/               #   GatilhoDoSom e GatilhoDoStandby, montados na raiz, sem interface
│   ├── tema/                   #   cores, paletas, tipografia e espaçamentos
│   ├── licencas/               #   textos de licença exibidos no app
│   ├── provisorio/             #   galeria de componentes e dados de exemplo (só em desenvolvimento)
│   └── testes/                 #   testes da interface (componentes/, tema/)
├── backend/                    # LÓGICA: sem React e sem conhecer o frontend (o lint garante)
│   ├── regras/                 #   REGRAS PURAS, sem React nem banco
│   │   ├── parser/             #     o texto da tarefa vira título, prazo, hora e repetição
│   │   ├── pomodoro.ts         #     o motor do timer
│   │   ├── recorrencia.ts      #     próxima data de uma tarefa repetida
│   │   ├── estatisticas.ts     #     as contas das Estatísticas
│   │   └── ...                 #     dial, relógio, som, standby, backup, ajustes
│   ├── dados/                  #   DADOS: SQLite, repositórios e migrações
│   ├── servicos/               #   ciclo do pomodoro e backup
│   ├── utils/                  #   datas
│   └── testes/                 #   os testes, espelhando as pastas acima (regras/, dados/, servicos/, utils/)
├── app.json                    # configuração do Expo
├── eas.json                    # perfis de build do EAS
└── package.json
```

### Camadas

A lógica fica separada da interface, e a dependência vai num sentido só:

```
src/app e frontend/  ->  backend/servicos  ->  backend/regras  e  backend/dados
   (o que se vê)                               (puras)            (SQLite)
```

- O `backend/` não importa do `frontend/` nem de `react`: uma regra do ESLint (`eslint.config.js`) falha o
  lint se isso acontecer. Por isso as regras e os dados têm testes unitários rápidos (`*.test.ts`, em
  `backend/testes/`, com as mesmas subpastas do código). A interface chama as regras e os repositórios; nunca o contrário.
- Em `backend/servicos/`, o ciclo do pomodoro e o backup são lógica sem tela. O som e o Standby têm a parte
  com React no frontend (`gatilhos/` e `hooks/`).
- Cada tela pede ao banco só o que precisa, por um repositório (`tarefasRepositorio`, `sessoesRepositorio`...).
- O banco tem migrações numeradas, e o backup acompanha a versão do esquema.

## Tecnologias

React Native 0.88 e React 19, [Expo](https://expo.dev) SDK 58, Expo Router, TypeScript, `expo-sqlite`,
`react-native-svg`, `expo-audio`, `expo-sensors`, `expo-notifications` e Jest. O texto usa a fonte
[Space Mono](https://github.com/googlefonts/spacemono). Os números são desenhados ponto a ponto, e as grades de
1 a 9 foram lidas dos contornos da fonte [Doto](https://github.com/oliverlalan/Doto), que não vai mais no app.
As duas fontes são SIL OFL, e os dois textos de licença continuam na tela Licenças.

## Gerar o APK

O build é feito na nuvem, pelo [EAS Build](https://docs.expo.dev/build/introduction/), com o perfil
`preview` (`eas.json`), que produz um `.apk` instalável. O número da versão sobe sozinho a cada build.

```bash
EAS_NO_VCS=1 npx eas-cli@latest build --platform android --profile preview
```

O `EAS_NO_VCS=1` é necessário porque este repositório usa hashes SHA-256 e o EAS exige hashes SHA-1
de 40 caracteres. Com ele, o EAS envia a pasta do projeto sem usar o git.

## Licença

Ainda não definida. Enquanto isso, valem os direitos autorais padrão: o código pode ser lido, mas não
reutilizado sem permissão.
