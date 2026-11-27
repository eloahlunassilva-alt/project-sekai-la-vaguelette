// ============================================================
// PALCO DE CRISTAL: EPICLESE - Lógica do Jogo Rítmico
// ============================================================

// Elementos principais da tela
const corpoPagina = document.body;
const telaInicial = document.getElementById("tela-inicial");
const telaFinal = document.getElementById("tela-final");
const botaoIniciar = document.getElementById("botao-iniciar");
const botaoReiniciar = document.getElementById("botao-reiniciar");
const botaoTema = document.getElementById("botao-tema");

const indicadorAto = document.getElementById("indicador-ato");
const barraEnergia = document.getElementById("barra-energia-preenchimento");
const valorPontos = document.getElementById("valor-pontos");
const feedbackRitmo = document.getElementById("feedback-ritmo");
const caixaCombo = document.getElementById("caixa-combo");
const numeroCombo = document.getElementById("numero-combo");

const pistasElementos = Array.from(document.querySelectorAll(".pista"));
const botoesPistas = Array.from(document.querySelectorAll(".botao-pista"));
const pistasContainer = document.getElementById("pistas-container");

// Mapeamento das teclas do computador (D, F, J, K) para as 4 pistas
const MAPA_TECLAS = {
  d: 0,
  f: 1,
  j: 2,
  k: 3
};

// Notas musicais em Hertz (escala dramática de valsa em Lá Menor / Fá Maior)
const NOTAS_PIANO = {
  A3: 220.0,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0
};

// Os 6 Atos da apresentação: começam calmos e aceleram com acordes duplos
const ATOS_MUSICA = [
  {
    numero: 1,
    nome: "Ato 1/6: Abertura Suave",
    intervaloMs: 950,
    tempoQuedaMs: 2400,
    acordesDuplos: false,
    melodia: [
      ["A4"], ["C5"], ["E5"], ["A4"], ["F4"], ["A4"], ["C5"], ["E4"]
    ]
  },
  {
    numero: 2,
    nome: "Ato 2/6: Dança das Águas",
    intervaloMs: 800,
    tempoQuedaMs: 2150,
    acordesDuplos: false,
    melodia: [
      ["D4"], ["F4"], ["A4"], ["D5"], ["C5"], ["B4"], ["A4"], ["G4"], ["E4"]
    ]
  },
  {
    numero: 3,
    nome: "Ato 3/6: Crescendo no Palco",
    intervaloMs: 680,
    tempoQuedaMs: 1950,
    acordesDuplos: true,
    melodia: [
      ["A4"], ["E5"], ["D5", "F4"], ["C5"], ["B4"], ["C5", "E4"], ["A4"], ["G4"], ["E5"]
    ]
  },
  {
    numero: 4,
    nome: "Ato 4/6: Clímax da Ópera",
    intervaloMs: 540,
    tempoQuedaMs: 1700,
    acordesDuplos: true,
    melodia: [
      ["A4", "C5"], ["E5"], ["F5"], ["E5", "G4"], ["D5"], ["C5"], ["B4", "D4"], ["C5"], ["E5"], ["A5"]
    ]
  },
  {
    numero: 5,
    nome: "Ato 5/6: Tempestade de Cristal",
    intervaloMs: 460,
    tempoQuedaMs: 1550,
    acordesDuplos: true,
    melodia: [
      ["F5", "A4"], ["E5"], ["D5", "F4"], ["C5"], ["B4", "E4"], ["C5"], ["D5"], ["E5", "A4"], ["A5"], ["G5"]
    ]
  },
  {
    numero: 6,
    nome: "Ato 6/6: Gran Finale",
    intervaloMs: 620,
    tempoQuedaMs: 1850,
    acordesDuplos: true,
    melodia: [
      ["A4", "C5"], ["E5"], ["A5"], ["E5"], ["C5", "E4"], ["A4"], ["A4", "E5"]
    ]
  }
];

// Estado atual da partida
let jogoAtivo = false;
let pontos = 0;
let pontuacaoMaximaPossivel = 0;
let energia = 100;
let combo = 0;
let comboMaximo = 0;
let totalPerfeitos = 0;
let totalBons = 0;
let tempoInicioPartida = 0;

let notasNaTela = [];
let sequenciaPartitura = [];
let indiceProximaNota = 0;
let idAnimacao = null;
let contextoAudio = null;

// ============================================================
// SINTETIZADOR DE PIANO SIMPLES (100% OFFLINE)
// ============================================================

function iniciarAudio() {
  if (!contextoAudio) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      contextoAudio = new AudioCtx();
    }
  }
  if (contextoAudio && contextoAudio.state === "suspended") {
    contextoAudio.resume();
  }
}

function tocarNotaPiano(frequencias, duracaoSegundos = 0.45) {
  if (!contextoAudio) return;

  const agora = contextoAudio.currentTime;
  const listaFreq = Array.isArray(frequencias) ? frequencias : [frequencias];

  listaFreq.forEach((nomeNota) => {
    const freq = NOTAS_PIANO[nomeNota] || 440;
    const oscilador = contextoAudio.createOscillator();
    const ganho = contextoAudio.createGain();

    // Onda triangular suave lembra um piano elétrico / caixa de música
    oscilador.type = "triangle";
    oscilador.frequency.setValueAtTime(freq, agora);

    ganho.gain.setValueAtTime(0.001, agora);
    ganho.gain.exponentialRampToValueAtTime(0.16, agora + 0.02);
    ganho.gain.exponentialRampToValueAtTime(0.0008, agora + duracaoSegundos);

    oscilador.connect(ganho);
    ganho.connect(contextoAudio.destination);

    oscilador.start(agora);
    oscilador.stop(agora + duracaoSegundos + 0.05);
  });
}

function tocarSomErro() {
  if (!contextoAudio) return;
  const agora = contextoAudio.currentTime;
  const oscilador = contextoAudio.createOscillator();
  const ganho = contextoAudio.createGain();

  oscilador.type = "sawtooth";
  oscilador.frequency.setValueAtTime(115, agora);
  oscilador.frequency.linearRampToValueAtTime(85, agora + 0.16);

  ganho.gain.setValueAtTime(0.08, agora);
  ganho.gain.exponentialRampToValueAtTime(0.001, agora + 0.18);

  oscilador.connect(ganho);
  ganho.connect(contextoAudio.destination);

  oscilador.start(agora);
  oscilador.stop(agora + 0.2);
}

// ============================================================
// MONTAGEM DA PARTITURA DOS 6 ATOS
// ============================================================

function montarPartituraCompleta() {
  const listaEventos = [];
  let tempoAcumulado = 1200; // Pequena pausa inicial para o jogador se preparar
  let pistaAnterior = -1;

  ATOS_MUSICA.forEach((ato) => {
    ato.melodia.forEach((acorde) => {
      // Escolhe a primeira pista sem repetir a mesma toda hora
      let pista1 = Math.floor(Math.random() * 4);
      if (pista1 === pistaAnterior) {
        pista1 = (pista1 + 1) % 4;
      }
      pistaAnterior = pista1;

      const ehDupla = ato.acordesDuplos && acorde.length > 1;

      listaEventos.push({
        tempoAlvo: tempoAcumulado,
        tempoQueda: ato.tempoQuedaMs,
        pista: pista1,
        notasSom: acorde,
        ehDupla: ehDupla,
        atoNumero: ato.numero,
        atoNome: ato.nome,
        criada: false
      });

      // Se for acorde duplo nas partes mais rápidas, cria uma segunda nota simultânea
      if (ehDupla) {
        const pista2 = (pista1 + 2) % 4;
        listaEventos.push({
          tempoAlvo: tempoAcumulado,
          tempoQueda: ato.tempoQuedaMs,
          pista: pista2,
          notasSom: [], // O som já sai na primeira nota do acorde
          ehDupla: true,
          atoNumero: ato.numero,
          atoNome: ato.nome,
          criada: false
        });
      }

      tempoAcumulado += ato.intervaloMs;
    });

    // Pausa dramática curta entre os atos
    tempoAcumulado += 750;
  });

  return listaEventos;
}

// ============================================================
// CONTROLE DO JOGO E PONTUAÇÃO
// ============================================================

function iniciarPartida() {
  iniciarAudio();

  pontos = 0;
  energia = 100;
  combo = 0;
  comboMaximo = 0;
  totalPerfeitos = 0;
  totalBons = 0;
  indiceProximaNota = 0;

  // Limpa notas antigas se houver
  notasNaTela.forEach((nota) => nota.elemento.remove());
  notasNaTela = [];

  sequenciaPartitura = montarPartituraCompleta();
  pontuacaoMaximaPossivel = sequenciaPartitura.length * 100;

  atualizarPlacarVisual();
  mostrarFeedback("Acompanhe o ritmo do piano!", "");

  telaInicial.classList.remove("ativo");
  telaFinal.classList.remove("ativo");

  jogoAtivo = true;
  tempoInicioPartida = performance.now();
  notificarAlturaPortal();

  idAnimacao = requestAnimationFrame(loopPrincipal);
}

function criarElementoNota(evento) {
  const divNota = document.createElement("div");
  divNota.className = "nota-musical";
  if (evento.ehDupla) {
    divNota.classList.add("acorde-duplo");
  }
  pistasElementos[evento.pista].appendChild(divNota);

  notasNaTela.push({
    ...evento,
    elemento: divNota,
    acertada: false
  });
}

function loopPrincipal(agora) {
  if (!jogoAtivo) return;

  const tempoDecorrido = agora - tempoInicioPartida;
  const alturaPista = pistasContainer.clientHeight;
  const posicaoLinhaAlvo = alturaPista - 30; // Posição da linha dourada

  // 1. Cria as notas no momento certo para chegarem na linha no tempoAlvo
  while (indiceProximaNota < sequenciaPartitura.length) {
    const proximo = sequenciaPartitura[indiceProximaNota];
    const momentoNascer = proximo.tempoAlvo - proximo.tempoQueda;

    if (tempoDecorrido >= momentoNascer) {
      indicadorAto.textContent = proximo.atoNome;
      criarElementoNota(proximo);
      indiceProximaNota++;
    } else {
      break;
    }
  }

  // 2. Atualiza a posição de cada nota caindo
  for (let i = notasNaTela.length - 1; i >= 0; i--) {
    const nota = notasNaTela[i];
    const tempoRestante = nota.tempoAlvo - tempoDecorrido;
    const progresso = 1 - tempoRestante / nota.tempoQueda;
    const posicaoY = progresso * posicaoLinhaAlvo;

    nota.elemento.style.transform = `translateY(${posicaoY}px)`;

    // Se passou demais da linha sem o jogador apertar, conta como erro
    if (tempoDecorrido > nota.tempoAlvo + 210) {
      nota.elemento.remove();
      notasNaTela.splice(i, 1);
      registrarErro("Passou do tempo! Fique atento à linha dourada.");
      if (!jogoAtivo) return;
    }
  }

  // 3. Verifica se todas as notas acabaram com sucesso
  if (indiceProximaNota >= sequenciaPartitura.length && notasNaTela.length === 0) {
    finalizarPartida(true);
    return;
  }

  idAnimacao = requestAnimationFrame(loopPrincipal);
}

function acionarPista(indicePista) {
  // Efeito visual na pista e no botão
  const pistaEl = pistasElementos[indicePista];
  const botaoEl = botoesPistas[indicePista];

  if (pistaEl) {
    pistaEl.classList.add("ativa");
    setTimeout(() => pistaEl.classList.remove("ativa"), 120);
  }
  if (botaoEl) {
    botaoEl.classList.add("pressionado");
    setTimeout(() => botaoEl.classList.remove("pressionado"), 120);
  }

  if (!jogoAtivo) return;
  iniciarAudio();

  const tempoAtual = performance.now() - tempoInicioPartida;

  // Procura a nota mais próxima da linha naquela pista
  let melhorIndice = -1;
  let menorDiferenca = Infinity;

  for (let i = 0; i < notasNaTela.length; i++) {
    const nota = notasNaTela[i];
    if (nota.pista === indicePista) {
      const diferenca = Math.abs(tempoAtual - nota.tempoAlvo);
      if (diferenca < menorDiferenca) {
        menorDiferenca = diferenca;
        melhorIndice = i;
      }
    }
  }

  // Janelas de precisão (em milissegundos)
  if (melhorIndice !== -1 && menorDiferenca <= 210) {
    const notaAcertada = notasNaTela[melhorIndice];
    notaAcertada.elemento.remove();
    notasNaTela.splice(melhorIndice, 1);

    if (notaAcertada.notasSom && notaAcertada.notasSom.length > 0) {
      tocarNotaPiano(notaAcertada.notasSom);
    }

    if (menorDiferenca <= 95) {
      registrarAcerto(true);
    } else {
      registrarAcerto(false);
    }
  } else {
    // Apertou quando não havia nenhuma nota perto da linha
    registrarErro("Toque vazio! Espere a nota chegar na linha.");
  }
}

function registrarAcerto(ehPerfeito) {
  combo++;
  if (combo > comboMaximo) {
    comboMaximo = combo;
  }

  const bonusCombo = Math.min(combo * 2, 40);

  if (ehPerfeito) {
    totalPerfeitos++;
    pontos += 100 + bonusCombo;
    energia = Math.min(100, energia + 2);
    mostrarFeedback("PERFEITO! No tempo exato da batida.", "perfeito");
  } else {
    totalBons++;
    pontos += 60 + bonusCombo;
    energia = Math.min(100, energia + 1);
    mostrarFeedback("BOM! Quase no centro da linha dourada.", "bom");
  }

  atualizarPlacarVisual();
}

function registrarErro(mensagemExplicativa) {
  combo = 0;
  energia = Math.max(0, energia - 12);
  tocarSomErro();
  mostrarFeedback(mensagemExplicativa, "erro");
  atualizarPlacarVisual();

  if (energia <= 0) {
    finalizarPartida(false);
  }
}

function mostrarFeedback(texto, classeTipo) {
  feedbackRitmo.textContent = texto;
  feedbackRitmo.className = "feedback-ritmo";
  if (classeTipo) {
    feedbackRitmo.classList.add(classeTipo);
  }
}

function atualizarPlacarVisual() {
  valorPontos.textContent = pontos;
  barraEnergia.style.width = `${energia}%`;

  const barraFundo = barraEnergia.parentElement;
  if (barraFundo) {
    barraFundo.setAttribute("aria-valuenow", String(energia));
  }

  if (energia > 50) {
    barraEnergia.style.background = "linear-gradient(90deg, var(--cor-cristal), var(--cor-sucesso))";
  } else if (energia > 25) {
    barraEnergia.style.background = "var(--cor-aviso)";
  } else {
    barraEnergia.style.background = "var(--cor-erro)";
  }

  if (combo >= 2) {
    caixaCombo.classList.remove("escondido");
    numeroCombo.textContent = combo;
  } else {
    caixaCombo.classList.add("escondido");
  }
}

function finalizarPartida(completouMusica) {
  jogoAtivo = false;
  if (idAnimacao) {
    cancelAnimationFrame(idAnimacao);
  }

  notasNaTela.forEach((nota) => nota.elemento.remove());
  notasNaTela = [];

  const tempoTotalMs = Math.round(performance.now() - tempoInicioPartida);

  const subtituloFinal = document.getElementById("status-final-subtitulo");
  const tituloFinal = document.getElementById("titulo-final");
  const mensagemFinal = document.getElementById("mensagem-final");

  if (completouMusica) {
    subtituloFinal.textContent = "APRESENTAÇÃO COMPLETA";
    tituloFinal.textContent = "Bravo! Espetáculo Concluído!";
    mensagemFinal.textContent = "Você acompanhou os 6 atos do teatro até o último acorde!";
  } else {
    subtituloFinal.textContent = "ENERGIA ESGOTADA";
    tituloFinal.textContent = "Cortinas Fechadas!";
    mensagemFinal.textContent = "A energia do palco zerou. Tente acompanhar o ritmo com calma!";
  }

  document.getElementById("final-pontos").textContent = pontos;
  document.getElementById("final-combo").textContent = comboMaximo;
  document.getElementById("final-acertos").textContent = `${totalPerfeitos} / ${totalBons}`;

  telaFinal.classList.add("ativo");
  notificarAlturaPortal();

  // Envia o resultado final para o portal da escola
  window.parent.postMessage(
    {
      type: "vrgame:finish",
      score: pontos,
      maxScore: pontuacaoMaximaPossivel || 1000,
      timeMs: tempoTotalMs,
      detail: { jogo: "palco-de-cristal-epiclese" }
    },
    "*"
  );
}

// ============================================================
// EVENTOS DE TECLADO, TOQUE E TEMA
// ============================================================

window.addEventListener("keydown", (evento) => {
  if (evento.repeat) return;
  const tecla = evento.key.toLowerCase();
  if (tecla in MAPA_TECLAS) {
    evento.preventDefault();
    acionarPista(MAPA_TECLAS[tecla]);
  }
});

botoesPistas.forEach((botao) => {
  const indice = Number(botao.dataset.pista);

  botao.addEventListener("pointerdown", (evento) => {
    evento.preventDefault();
    acionarPista(indice);
  });
});

function aplicarTema(tema) {
  if (tema === "light" || tema === "claro") {
    corpoPagina.classList.add("tema-claro");
    botaoTema.textContent = "🌙";
  } else {
    corpoPagina.classList.remove("tema-claro");
    botaoTema.textContent = "☀️";
  }
}

botaoTema.addEventListener("click", () => {
  const estaClaro = corpoPagina.classList.contains("tema-claro");
  aplicarTema(estaClaro ? "escuro" : "claro");
});

botaoIniciar.addEventListener("click", iniciarPartida);
botaoReiniciar.addEventListener("click", iniciarPartida);

// ============================================================
// CONTRATO DE COMUNICAÇÃO COM O PORTAL (vrgame)
// ============================================================

function notificarAlturaPortal() {
  const altura = document.documentElement.scrollHeight || window.innerHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}

window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;

  if (dados.type === "vrgame:theme" && dados.theme) {
    aplicarTema(dados.theme);
  }

  if (dados.type === "vrgame:fullscreen") {
    const palco = document.getElementById("aplicativo");
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (palco && palco.requestFullscreen) {
      palco.requestFullscreen().catch(() => {});
    }
  }
});

window.addEventListener("resize", notificarAlturaPortal);

window.addEventListener("load", () => {
  window.parent.postMessage({ type: "vrgame:ready" }, "*");
  notificarAlturaPortal();
});