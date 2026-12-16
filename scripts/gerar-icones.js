// Gera as imagens do app (ícone, ícone adaptativo, tela de abertura) a partir de desenhos em pontos,
// sem dependências: só o `zlib` do Node escreve os PNGs. Para redesenhar, mude `DESENHOS` e rode:
//
//   node scripts/gerar-icones.js opcoes          -> docs/icone-opcoes.png (e um PNG por opção)
//   node scripts/gerar-icones.js aplicar <a|b|c> -> assets/*.png com a opção escolhida
//
// Coordenadas dos pontos: 0 a 1 no quadrado da imagem. Todo desenho é reduzido para caber num
// círculo de raio RAIO_SEGURO, a zona que nenhuma máscara de launcher corta (66 dp de 108 dp, 61%).

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RAIO_SEGURO = 0.3;
const COR = { fundo: [0, 0, 0], creme: [241, 240, 225], destaque: [126, 149, 190], apagado: [58, 58, 64] };

// ---------- desenhos: listas de { x, y, r, cor } com x e y em unidades de grade, centradas em 0 ----------

function anelDeTracos() {
  // Anel de pontos como o dial do pomodoro: parte acesa em azul, o resto apagado, ponto creme no meio.
  const total = 28;
  const acesos = 20;
  const pontos = [];
  for (let i = 0; i < total; i++) {
    const ang = -Math.PI / 2 + (i / total) * Math.PI * 2;
    pontos.push({ x: Math.cos(ang) * 10, y: Math.sin(ang) * 10, r: 1.15, cor: i < acesos ? 'destaque' : 'apagado' });
  }
  pontos.push({ x: 0, y: 0, r: 2.2, cor: 'creme' });
  return pontos;
}

function tomate() {
  // Um tomate (o pomodoro) numa grade de pontos: corpo azul, mais largo que alto, folhas cremes em cima.
  const pontos = [];
  for (let j = -6; j <= 6; j++) {
    for (let i = -7; i <= 7; i++) {
      if ((i / 7.4) ** 2 + (j / 6.4) ** 2 <= 1) pontos.push({ x: i, y: j + 1, r: 0.44, cor: 'destaque' });
    }
  }
  const folhas = [[-3, -5], [-2, -6], [-1, -5], [0, -6], [1, -5], [2, -6], [3, -5], [0, -7], [-1, -8], [0, -8], [1, -8]];
  for (const [x, y] of folhas) pontos.push({ x, y, r: 0.44, cor: 'creme' });
  return pontos;
}

function pEPonto() {
  // "P" na grade 5x7 da fonte dos números, com o ponto final em azul: Pomodot.
  const P = ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'];
  const pontos = [];
  P.forEach((linha, j) => [...linha].forEach((c, i) => c === '#' && pontos.push({ x: i, y: j, r: 0.42, cor: 'creme' })));
  pontos.push({ x: 6.2, y: 6, r: 0.55, cor: 'destaque' });
  return pontos;
}

const DESENHOS = { a: anelDeTracos, b: tomate, c: pEPonto };

// Centraliza e reduz o desenho para caber no círculo seguro; devolve pontos em coordenadas 0-1.
function normalizar(pontos) {
  const xs = pontos.flatMap((p) => [p.x - p.r, p.x + p.r]);
  const ys = pontos.flatMap((p) => [p.y - p.r, p.y + p.r]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const alcance = Math.max(...pontos.map((p) => Math.hypot(p.x - cx, p.y - cy) + p.r));
  const k = RAIO_SEGURO / alcance;
  return pontos.map((p) => ({ x: 0.5 + (p.x - cx) * k, y: 0.5 + (p.y - cy) * k, r: p.r * k, cor: p.cor }));
}

// ---------- rasterização: RGBA com cobertura por supersampling ----------

// opcoes.fundo: cor de fundo ou null (transparente). opcoes.mono: tudo branco, apagados com 35% de alfa.
function desenhar(pontos, tamanho, { fundo = COR.fundo, mono = false, escala = 1 } = {}) {
  const px = Buffer.alloc(tamanho * tamanho * 4);
  const SS = 3;
  const dots = pontos.map((p) => ({
    x: (0.5 + (p.x - 0.5) * escala) * tamanho,
    y: (0.5 + (p.y - 0.5) * escala) * tamanho,
    r: p.r * escala * tamanho,
    cor: p.cor,
  }));
  for (let y = 0; y < tamanho; y++) {
    for (let x = 0; x < tamanho; x++) {
      // Quais pontos podem tocar este pixel (rápido o bastante para 1024x1024 com ~80 pontos).
      let cobre = null;
      for (const d of dots) {
        if (Math.abs(x + 0.5 - d.x) > d.r + 1 || Math.abs(y + 0.5 - d.y) > d.r + 1) continue;
        (cobre ??= []).push(d);
      }
      let r = 0, g = 0, b = 0, a = 0;
      if (fundo) [r, g, b, a] = [...fundo, 1];
      if (cobre) {
        for (const d of cobre) {
          let dentro = 0;
          for (let sy = 0; sy < SS; sy++) {
            for (let sx = 0; sx < SS; sx++) {
              const dx = x + (sx + 0.5) / SS - d.x;
              const dy = y + (sy + 0.5) / SS - d.y;
              if (dx * dx + dy * dy <= d.r * d.r) dentro++;
            }
          }
          const cob = dentro / (SS * SS);
          if (!cob) continue;
          const cor = mono ? [255, 255, 255] : COR[d.cor];
          const alfaDoPonto = mono && d.cor === 'apagado' ? 0.35 : 1;
          const ca = cob * alfaDoPonto;
          // composição "por cima" sobre o que já está no pixel
          const aSaida = ca + a * (1 - ca);
          r = (cor[0] * ca + r * a * (1 - ca)) / aSaida;
          g = (cor[1] * ca + g * a * (1 - ca)) / aSaida;
          b = (cor[2] * ca + b * a * (1 - ca)) / aSaida;
          a = aSaida;
        }
      }
      const o = (y * tamanho + x) * 4;
      px[o] = Math.round(r); px[o + 1] = Math.round(g); px[o + 2] = Math.round(b); px[o + 3] = Math.round(a * 255);
    }
  }
  return { largura: tamanho, altura: tamanho, px };
}

// ---------- PNG ----------

function crc32(buf) {
  let c, crc = ~0;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return ~crc >>> 0;
}

function bloco(tipo, dados) {
  const t = Buffer.from(tipo, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(dados.length);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, dados])));
  return Buffer.concat([len, t, dados, crc]);
}

function png({ largura, altura, px }) {
  const cab = Buffer.alloc(13);
  cab.writeUInt32BE(largura, 0); cab.writeUInt32BE(altura, 4);
  cab[8] = 8; cab[9] = 6; // 8 bits por canal, RGBA
  const linhas = Buffer.alloc((largura * 4 + 1) * altura);
  for (let y = 0; y < altura; y++) {
    linhas[y * (largura * 4 + 1)] = 0;
    px.copy(linhas, y * (largura * 4 + 1) + 1, y * largura * 4, (y + 1) * largura * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloco('IHDR', cab),
    bloco('IDAT', zlib.deflateSync(linhas, { level: 9 })),
    bloco('IEND', Buffer.alloc(0)),
  ]);
}

function gravar(arquivo, imagem) {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, png(imagem));
  console.log('gravado', path.relative(process.cwd(), arquivo));
}

// Folha de comparação: cada opção como ícone arredondado e como círculo, em tamanho de launcher.
function folha(opcoes) {
  const T = 420, M = 40, C = 200;
  const largura = M + opcoes.length * (T + M);
  const altura = M + T + M + C + M;
  const px = Buffer.alloc(largura * altura * 4);
  for (let i = 0; i < px.length; i += 4) { px[i] = 28; px[i + 1] = 28; px[i + 2] = 34; px[i + 3] = 255; }
  const colar = (img, ox, oy, mascara) => {
    for (let y = 0; y < img.altura; y++) {
      for (let x = 0; x < img.largura; x++) {
        if (!mascara(x, y, img.largura)) continue;
        const o = (y * img.largura + x) * 4;
        const d = ((oy + y) * largura + ox + x) * 4;
        for (let k = 0; k < 4; k++) px[d + k] = img.px[o + k];
      }
    }
  };
  const arredondado = (x, y, n) => {
    const r = n * 0.22;
    const cx = Math.min(Math.max(x, r), n - r), cy = Math.min(Math.max(y, r), n - r);
    return Math.hypot(x - cx, y - cy) <= r;
  };
  const circulo = (x, y, n) => Math.hypot(x - n / 2, y - n / 2) <= n / 2;
  opcoes.forEach((pontos, i) => {
    const ox = M + i * (T + M);
    colar(desenhar(pontos, T), ox, M, arredondado);
    colar(desenhar(pontos, C), ox, M + T + M, circulo);
    colar(desenhar(pontos, 96, { }), ox + C + 24, M + T + M + 52, arredondado);
  });
  return { largura, altura, px };
}

// ---------- comandos ----------

const [, , comando, escolha] = process.argv;
const raiz = path.join(__dirname, '..');

if (comando === 'opcoes') {
  const nomes = Object.keys(DESENHOS);
  const todas = nomes.map((n) => normalizar(DESENHOS[n]()));
  nomes.forEach((n, i) => gravar(path.join(raiz, 'docs', `icone-${n}.png`), desenhar(todas[i], 1024)));
  gravar(path.join(raiz, 'docs', 'icone-opcoes.png'), folha(todas));
} else if (comando === 'aplicar' && DESENHOS[escolha]) {
  const pontos = normalizar(DESENHOS[escolha]());
  const assets = path.join(raiz, 'assets');
  gravar(path.join(assets, 'icon.png'), desenhar(pontos, 1024)); // preenche o quadrado, sem transparência
  gravar(path.join(assets, 'android-icon-foreground.png'), desenhar(pontos, 1024, { fundo: null }));
  gravar(path.join(assets, 'android-icon-monochrome.png'), desenhar(pontos, 1024, { fundo: null, mono: true }));
  // A tela de abertura nativa fica só preta (imagem transparente): o anel girando é desenhado pelo
  // app (src/componentes/Abertura.tsx), porque a abertura nativa do Android não anima.
  gravar(path.join(assets, 'splash-icon.png'), desenhar([], 1024, { fundo: null }));
  gravar(path.join(assets, 'favicon.png'), desenhar(pontos, 48));
} else if (comando === 'notificacao') {
  // O ícone pequeno das notificações (barra de status): 12 pontos em anel e um ponto no centro, brancos sobre
  // transparente, ocupando o quadro todo (96 x 96). Os 3 últimos do anel ficam apagados, como o progresso do ícone
  // do app. 12 pontos em vez de 24: com 24 dp na barra de status, mais que isso vira borrão.
  const pontos = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * 2 * Math.PI - Math.PI / 2;
    return { x: 0.5 + 0.415 * Math.cos(a), y: 0.5 + 0.415 * Math.sin(a), r: 0.085, cor: i >= 9 ? 'apagado' : 'aceso' };
  });
  pontos.push({ x: 0.5, y: 0.5, r: 0.14, cor: 'aceso' });
  gravar(path.join(raiz, 'assets', 'notification-icon.png'), desenhar(pontos, 96, { fundo: null, mono: true }));
} else {
  console.log('uso: node scripts/gerar-icones.js opcoes | aplicar <a|b|c> | notificacao');
  process.exit(1);
}
