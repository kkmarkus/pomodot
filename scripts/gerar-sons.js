// Gera os candidatos de som de fim de fase em WAV (mono, 16 bits, 44,1 kHz), sem dependências.
// Uso: node scripts/gerar-sons.js   -> docs/sons/*.wav
// Os sons são sintetizados aqui (sem amostras de terceiros), então não há licença a citar.
const fs = require('fs');
const path = require('path');

const TAXA = 44100;

// Um "sino": parciais inarmônicas com decaimento exponencial, como um sininho metálico.
function sino(freq, dur, { parciais = [[1, 1], [2.0, 0.45], [2.76, 0.3], [5.4, 0.12]], queda = 4.5 } = {}) {
  const n = Math.round(dur * TAXA);
  const saida = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / TAXA;
    let v = 0;
    for (const [mult, amp] of parciais) v += amp * Math.sin(2 * Math.PI * freq * mult * t) * Math.exp(-queda * mult ** 0.5 * t);
    const ataque = Math.min(1, t / 0.004); // 4 ms de entrada para não estalar
    saida[i] = v * ataque;
  }
  return saida;
}

// Nota suave (senoidal com um harmônico) com envelope de ataque e queda.
function nota(freq, dur) {
  const n = Math.round(dur * TAXA);
  const saida = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / TAXA;
    const env = Math.min(1, t / 0.01) * Math.exp(-6 * t / dur) * Math.min(1, (dur - t) / 0.03);
    saida[i] = env * (Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * freq * 2 * t));
  }
  return saida;
}

// Como `nota`, mas com a queda e o brilho (2º e 3º harmônicos) ajustáveis: notas mais longas e macias.
function notaLonga(freq, dur, { queda = 3, h2 = 0.25, h3 = 0 } = {}) {
  const n = Math.round(dur * TAXA);
  const saida = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / TAXA;
    const env = Math.min(1, t / 0.01) * Math.exp(-queda * t) * Math.min(1, (dur - t) / 0.05);
    saida[i] = env * (Math.sin(2 * Math.PI * freq * t) + h2 * Math.sin(2 * Math.PI * freq * 2 * t) + h3 * Math.sin(2 * Math.PI * freq * 3 * t));
  }
  return saida;
}

// Arpejo ascendente: as notas entram uma a uma, `passo` segundos entre elas, e a última soa mais.
function arpejo(freqs, passo, dur, opcoes, inicio = 0) {
  return freqs.map((f, i) => [inicio + i * passo, notaLonga(f, i === freqs.length - 1 ? dur * 1.6 : dur, opcoes)]);
}

function juntar(pecas) {
  const fim = Math.max(...pecas.map(([inicio, dados]) => Math.round(inicio * TAXA) + dados.length));
  const saida = new Float32Array(fim);
  for (const [inicio, dados] of pecas) {
    const o = Math.round(inicio * TAXA);
    for (let i = 0; i < dados.length; i++) saida[o + i] += dados[i];
  }
  return saida;
}

function normalizar(dados, pico = 0.8) {
  let max = 0; // laço, e não Math.max(...), que estoura a pilha em sons longos
  for (const v of dados) max = Math.max(max, Math.abs(v));
  max = max || 1;
  const fatorFinal = pico / max;
  const fim = Math.round(0.02 * TAXA); // 20 ms de saída para zerar sem estalo
  return dados.map((v, i) => v * fatorFinal * (i > dados.length - fim ? (dados.length - i) / fim : 1));
}

function wav(dados) {
  const pcm = Buffer.alloc(dados.length * 2);
  dados.forEach((v, i) => pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), i * 2));
  const cab = Buffer.alloc(44);
  cab.write('RIFF', 0); cab.writeUInt32LE(36 + pcm.length, 4); cab.write('WAVE', 8);
  cab.write('fmt ', 12); cab.writeUInt32LE(16, 16); cab.writeUInt16LE(1, 20); cab.writeUInt16LE(1, 22);
  cab.writeUInt32LE(TAXA, 24); cab.writeUInt32LE(TAXA * 2, 28); cab.writeUInt16LE(2, 32); cab.writeUInt16LE(16, 34);
  cab.write('data', 36); cab.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([cab, pcm]);
}

const SONS = {
  'som-a-sino-suave': () => juntar([[0, sino(880, 1.4)]]),
  'som-b-dois-toques': () => juntar([[0, sino(740, 0.5, { queda: 9 })], [0.28, sino(988, 0.7, { queda: 7 })]]),
  'som-c-tom-ascendente': () => juntar([[0, nota(523.25, 0.32)], [0.2, nota(659.25, 0.32)], [0.4, nota(783.99, 0.6)]]),
  // Variações do C (todas ascendentes, notas do acorde de Dó maior ou parecido):
  // D: mais devagar (0,35 s entre notas) e com 4 notas, soando uns 2,5 s.
  'som-d-ascendente-lento': () => juntar(arpejo([523.25, 659.25, 783.99, 1046.5], 0.35, 0.9, { queda: 2.5 })),
  // E: o arpejo do C três vezes seguidas, com ~1,7 s entre elas, para chamar atenção por uns 5 s.
  'som-e-ascendente-repetido': () =>
    juntar([0, 1.7, 3.4].flatMap((t) => arpejo([523.25, 659.25, 783.99], 0.2, 0.5, { queda: 4 }, t))),
  // F: mais grave e macio (Sol-Si-Ré-Sol, sem brilho), para quem acha o C agudo demais.
  'som-f-ascendente-grave': () => juntar(arpejo([392, 493.88, 587.33, 783.99], 0.3, 0.9, { queda: 2.2, h2: 0.12 })),
  // G: o C com timbre de sininho (3º harmônico), notas rápidas que ficam ecoando ~2 s.
  'som-g-ascendente-sino': () => juntar(arpejo([523.25, 659.25, 783.99, 1046.5], 0.16, 1.2, { queda: 2.8, h2: 0.4, h3: 0.15 })),
};

const pasta = path.join(__dirname, '..', 'docs', 'sons');
fs.mkdirSync(pasta, { recursive: true });
for (const [nome, gerar] of Object.entries(SONS)) {
  const dados = normalizar(gerar());
  fs.writeFileSync(path.join(pasta, `${nome}.wav`), wav(dados));
  console.log(nome, (dados.length / TAXA).toFixed(2) + ' s');
}
