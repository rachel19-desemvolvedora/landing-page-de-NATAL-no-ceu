(function () { // [OK] IIFE para isolar o escopo do jogo
  'use strict'; // [OK] Ativa modo estrito do JavaScript

  const GOAL_GIFTS = 20; // [OK] Meta de presentes para vencer
  const MAX_ERRORS = 5; // [OK] Limite de erros antes de perder
  const LOSE_MESSAGE = 'voce perdeu reinicie o jogo novamente'; // [OK] Mensagem exibida na derrota

  const canvas = document.getElementById('gameCanvas'); // [OK] Busca o elemento canvas
  const ctx = canvas ? canvas.getContext('2d') : null; // [OK] Obtém o contexto 2D
  if (!canvas || !ctx) return; // [OK] Encerra se o canvas não existir

  function drawRoundedRectPath(x, y, w, h, r) { // [ALT] Helper compatível para retângulos arredondados
    if (typeof ctx.roundRect === 'function') { // [ALT] Usa roundRect nativo quando disponível
      ctx.beginPath(); // [ALT] Inicia caminho
      ctx.roundRect(x, y, w, h, r); // [ALT] Traça retângulo arredondado
      return; // [ALT] Encerra helper
    } // [ALT] Fim do branch nativo
    const radius = Math.min(r, w / 2, h / 2); // [ALT] Limita raio ao tamanho do retângulo
    ctx.beginPath(); // [ALT] Inicia caminho manual
    ctx.moveTo(x + radius, y); // [ALT] Canto superior esquerdo
    ctx.arcTo(x + w, y, x + w, y + h, radius); // [ALT] Canto superior direito
    ctx.arcTo(x + w, y + h, x, y + h, radius); // [ALT] Canto inferior direito
    ctx.arcTo(x, y + h, x, y, radius); // [ALT] Canto inferior esquerdo
    ctx.arcTo(x, y, x + w, y, radius); // [ALT] Fecha canto superior esquerdo
    ctx.closePath(); // [ALT] Fecha caminho
  } // [ALT] Fim drawRoundedRectPath

  const scoreDisplay = document.getElementById('scoreDisplay'); // [OK] Elemento de acertos
  const errorsDisplay = document.getElementById('errorsDisplay'); // [OK] Elemento de erros
  const statusDisplay = document.getElementById('statusDisplay'); // [OK] Elemento de status
  const progressBarFill = document.getElementById('progressBarFill'); // [OK] Barra de progresso
  const progressPercentText = document.getElementById('progressPercentText'); // [OK] Texto de %

  const gameOverlay = document.getElementById('gameOverlay'); // [OK] Modal de fim de jogo
  const overlayIcon = document.getElementById('overlayIcon'); // [OK] Ícone do modal
  const overlayTitle = document.getElementById('overlayTitle'); // [OK] Título do modal
  const overlaySubtitle = document.getElementById('overlaySubtitle'); // [OK] Subtítulo do modal
  const overlayActionBtn = document.getElementById('overlayActionBtn'); // [OK] Botão do modal

  const headerRestartBtn = document.getElementById('headerRestartBtn'); // [OK] Reset no topo
  const resetArenaBtn = document.getElementById('resetArenaBtn'); // [OK] Reset na arena
  const btnMoveLeft = document.getElementById('btnMoveLeft'); // [OK] Botão mover esquerda
  const btnMoveRight = document.getElementById('btnMoveRight'); // [OK] Botão mover direita

  const toggleLightsBtn = document.getElementById('toggleLightsBtn'); // [OK] Botão pisca-pisca
  const lightsLabel = document.getElementById('lightsLabel'); // [OK] Rótulo pisca-pisca
  const toggleSnowBtn = document.getElementById('toggleSnowBtn'); // [OK] Botão neve
  const snowLabel = document.getElementById('snowLabel'); // [OK] Rótulo neve

  let lightsMode = 0; // [OK] 0: festivo, 1: intenso, 2: suave
  let snowMode = 0; // [OK] 0: suave, 1: intensa, 2: pausada

  let viewWidth = 960; // [OK] Largura lógica do canvas
  let viewHeight = 540; // [OK] Altura lógica do canvas
  let groundY = 445; // [OK] Coordenada Y do chão
  let isTabHidden = false; // [ALT] Controla pausa quando a aba perde visibilidade

  const gameState = { // [OK] Estado central da partida
    score: 0, // [OK] Presentes coletados
    errors: 0, // [OK] Presentes perdidos
    gameOver: false, // [OK] Indica se a partida terminou
    won: false, // [OK] Indica vitória
    time: 0, // [OK] Tempo acumulado em segundos
    dropTimer: 0.45, // [OK] Contagem para próximo presente
    dropInterval: 1.15, // [OK] Intervalo base de queda
    shakeTimer: 0 // [OK] Duração do tremor de tela
  }; // [OK] Fim gameState

  const pele = { // [OK] Dados do personagem Pelé
    x: 480, // [OK] Posição horizontal
    y: 445, // [OK] Posição vertical (pés)
    width: 58, // [OK] Largura aproximada
    height: 92, // [OK] Altura aproximada
    speed: 440, // [OK] Velocidade horizontal (px/s)
    vx: 0, // [OK] Velocidade atual X
    facing: 1, // [OK] Direção do olhar (1 direita, -1 esquerda)
    runCycle: 0, // [OK] Fase da animação de corrida
    targetX: null // [OK] Alvo opcional por clique/toque
  }; // [OK] Fim pele

  const santa = { // [OK] Dados do trenó do Papai Noel
    x: -140, // [OK] Posição horizontal inicial
    y: 82, // [OK] Altura atual
    baseY: 82, // [OK] Altura base de voo
    speed: 135, // [OK] Velocidade horizontal
    direction: 1, // [OK] Sentido do voo
    bobPhase: 0 // [OK] Fase da flutuação vertical
  }; // [OK] Fim santa

  let gifts = []; // [OK] Lista de presentes caindo
  let particles = []; // [OK] Lista de partículas visuais
  let floatingTexts = []; // [OK] Lista de textos flutuantes
  let snowflakes = []; // [OK] Lista de flocos de neve
  let stars = []; // [OK] Lista de estrelas do céu

  const keys = { // [OK] Estado das teclas direcionais
    left: false, // [OK] Seta esquerda / A
    right: false // [OK] Seta direita / D
  }; // [OK] Fim keys
  let pointerActive = false; // [OK] Indica arraste ativo no canvas

  const giftPalettes = [ // [OK] Cores das caixas e fitas
    { box: '#ef4444', ribbon: '#facc15' }, // [OK] Vermelho e ouro
    { box: '#16a34a', ribbon: '#fde047' }, // [OK] Verde e amarelo
    { box: '#2563eb', ribbon: '#f8fafc' }, // [OK] Azul e branco
    { box: '#f97316', ribbon: '#fef08a' }, // [OK] Laranja e amarelo
    { box: '#a855f7', ribbon: '#fde047' } // [OK] Roxo e amarelo
  ]; // [OK] Fim giftPalettes

  function createStarsAndSnow() { // [OK] Recria estrelas e neve conforme o tamanho
    stars = []; // [OK] Limpa estrelas anteriores
    const starCount = Math.max(35, Math.floor((viewWidth * viewHeight) / 14000)); // [OK] Quantidade proporcional
    for (let i = 0; i < starCount; i++) { // [OK] Loop de criação das estrelas
      stars.push({ // [OK] Adiciona estrela
        x: Math.random() * viewWidth, // [OK] Posição X
        y: Math.random() * (groundY * 0.58), // [OK] Posição Y no céu
        r: Math.random() * 1.8 + 0.6, // [OK] Raio
        twinkleOffset: Math.random() * Math.PI * 2, // [OK] Defasagem do brilho
        speed: Math.random() * 2.2 + 1.2 // [OK] Velocidade de cintilação
      }); // [OK] Fim push
    } // [OK] Fim for

    snowflakes = []; // [OK] Limpa flocos anteriores
    const snowCount = Math.max(45, Math.floor(viewWidth / 16)); // [OK] Quantidade proporcional
    for (let i = 0; i < snowCount; i++) { // [OK] Loop de criação da neve
      snowflakes.push({ // [OK] Adiciona floco
        x: Math.random() * viewWidth, // [OK] Posição X
        y: Math.random() * viewHeight, // [OK] Posição Y
        r: Math.random() * 2.8 + 1.2, // [OK] Raio
        vy: Math.random() * 35 + 25, // [OK] Velocidade vertical
        vx: (Math.random() - 0.5) * 20, // [OK] Deriva horizontal
        swayPhase: Math.random() * Math.PI * 2 // [OK] Fase de balanço
      }); // [OK] Fim push
    } // [OK] Fim for
  } // [OK] Fim createStarsAndSnow

  function resizeCanvas() { // [OK] Ajusta resolução lógica e DPR do canvas
    const container = canvas.parentElement; // [OK] Contêiner pai
    if (!container) return; // [OK] Sai se não houver pai

    const rect = container.getBoundingClientRect(); // [OK] Mede tamanho real
    const dpr = Math.min(window.devicePixelRatio || 1, 2); // [OK] Limita DPR a 2

    viewWidth = Math.max(320, rect.width); // [OK] Garante largura mínima
    viewHeight = Math.max(360, rect.height); // [OK] Garante altura mínima
    groundY = Math.round(viewHeight * 0.81); // [OK] Calcula linha do chão

    canvas.width = Math.round(viewWidth * dpr); // [OK] Largura física em pixels
    canvas.height = Math.round(viewHeight * dpr); // [OK] Altura física em pixels

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // [OK] Escala o contexto para DPR

    pele.y = groundY; // [OK] Alinha Pelé ao chão
    pele.x = Math.min(Math.max(pele.x, pele.width * 0.6), viewWidth - pele.width * 0.6); // [OK] Mantém dentro da arena

    santa.baseY = Math.max(58, Math.min(108, viewHeight * 0.15)); // [OK] Ajusta altura do trenó
    santa.y = santa.baseY; // [OK] Atualiza Y do trenó

    createStarsAndSnow(); // [OK] Recalcula estrelas e neve
  } // [OK] Fim resizeCanvas

  function updateHUD() { // [OK] Atualiza placar e barra de progresso
    if (scoreDisplay) scoreDisplay.textContent = `${gameState.score} / ${GOAL_GIFTS}`; // [OK] Atualiza acertos
    if (errorsDisplay) errorsDisplay.textContent = `${gameState.errors} / ${MAX_ERRORS}`; // [OK] Atualiza erros

    const pct = Math.min(100, Math.round((gameState.score / GOAL_GIFTS) * 100)); // [OK] Calcula %
    if (progressBarFill) progressBarFill.style.width = `${pct}%`; // [OK] Atualiza largura da barra
    if (progressPercentText) progressPercentText.textContent = `${pct}%`; // [OK] Atualiza texto %

    if (!statusDisplay) return; // [OK] Sai se não houver status

    if (gameState.won) { // [OK] Estado de vitória
      statusDisplay.textContent = 'Vitória!'; // [OK] Texto
      statusDisplay.className = 'text-xs sm:text-sm font-extrabold text-emerald-300 leading-tight block mt-1'; // [OK] Estilo verde
    } else if (gameState.gameOver) { // [OK] Estado de derrota
      statusDisplay.textContent = 'Derrota'; // [OK] Texto
      statusDisplay.className = 'text-xs sm:text-sm font-extrabold text-rose-400 leading-tight block mt-1'; // [OK] Estilo vermelho
    } else { // [OK] Estado em andamento
      statusDisplay.textContent = 'Em Jogo'; // [OK] Texto
      statusDisplay.className = 'text-xs sm:text-sm font-extrabold text-amber-300 leading-tight block mt-1'; // [OK] Estilo dourado
    } // [OK] Fim if
  } // [OK] Fim updateHUD

  function showEndOverlay(isVictory) { // [OK] Exibe o modal final
    if (!gameOverlay) return; // [OK] Sai se não existir
    gameOverlay.classList.remove('hidden'); // [OK] Mostra overlay

    if (isVictory) { // [OK] Se venceu
      if (overlayIcon) { // [OK] Ícone de troféu
        overlayIcon.textContent = '🏆'; // [OK] Emoji
        overlayIcon.className = 'w-16 h-16 mx-auto mb-3 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-3xl'; // [OK] Estilo
      } // [OK] Fim ícone
      if (overlayTitle) overlayTitle.textContent = 'Parabéns! Meta de 20 presentes alcançada!'; // [OK] Título
      if (overlaySubtitle) { // [OK] Subtítulo
        overlaySubtitle.textContent = `O Pelé ergueu a taça dourada no CEU Rei Pelé coletando ${gameState.score} presentes com apenas ${gameState.errors} erro(s).`; // [OK] Resumo
      } // [OK] Fim subtítulo
      if (overlayActionBtn) overlayActionBtn.textContent = 'Jogar Novamente'; // [OK] Botão
    } else { // [OK] Se perdeu
      if (overlayIcon) { // [OK] Ícone de erro
        overlayIcon.textContent = '❌'; // [OK] Emoji
        overlayIcon.className = 'w-16 h-16 mx-auto mb-3 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-3xl'; // [OK] Estilo
      } // [OK] Fim ícone
      if (overlayTitle) overlayTitle.textContent = LOSE_MESSAGE; // [OK] Mensagem obrigatória
      if (overlaySubtitle) { // [OK] Subtítulo
        overlaySubtitle.textContent = `Acertos: ${gameState.score} de ${GOAL_GIFTS} • Erros: ${gameState.errors} de ${MAX_ERRORS}. Reinicie a partida para tentar novamente!`; // [OK] Resumo
      } // [OK] Fim subtítulo
      if (overlayActionBtn) overlayActionBtn.textContent = 'Reiniciar Jogo Novamente'; // [OK] Botão
    } // [OK] Fim if
  } // [OK] Fim showEndOverlay

  function hideOverlay() { // [OK] Esconde o modal final
    if (gameOverlay) gameOverlay.classList.add('hidden'); // [OK] Adiciona classe hidden
  } // [OK] Fim hideOverlay

  function resetGame() { // [OK] Reinicia toda a partida
    gameState.score = 0; // [OK] Zera acertos
    gameState.errors = 0; // [OK] Zera erros
    gameState.gameOver = false; // [OK] Libera jogo
    gameState.won = false; // [OK] Reseta vitória
    gameState.dropTimer = 0.45; // [OK] Primeiro presente rápido
    gameState.dropInterval = 1.12; // [OK] Intervalo inicial
    gameState.shakeTimer = 0; // [OK] Zera tremor

    keys.left = false; // [ALT] Garante limpeza de tecla esquerda no reset
    keys.right = false; // [ALT] Garante limpeza de tecla direita no reset
    pointerActive = false; // [ALT] Reseta estado de arraste no reset

    pele.x = viewWidth * 0.5; // [OK] Centraliza Pelé
    pele.y = groundY; // [OK] Apoia no chão
    pele.vx = 0; // [OK] Zera velocidade
    pele.facing = 1; // [OK] Olha para direita
    pele.targetX = null; // [OK] Limpa alvo de clique

    santa.x = -120; // [OK] Posiciona trenó fora à esquerda
    santa.y = santa.baseY; // [OK] Altura base
    santa.direction = 1; // [OK] Direção direita

    gifts = []; // [OK] Limpa presentes
    particles = []; // [OK] Limpa partículas
    floatingTexts = []; // [OK] Limpa textos flutuantes

    hideOverlay(); // [OK] Fecha modal
    updateHUD(); // [OK] Atualiza placar
  } // [OK] Fim resetGame

  function registerWin() { // [OK] Processa vitória
    gameState.won = true; // [OK] Marca vitória
    gameState.gameOver = true; // [OK] Encerra partida
    updateHUD(); // [OK] Atualiza HUD
    spawnBurst(pele.x, pele.y - 55, ['#facc15', '#22c55e', '#38bdf8', '#f97316'], 36); // [OK] Explosão festiva
    showEndOverlay(true); // [OK] Abre modal de vitória
  } // [OK] Fim registerWin

  function registerLoss() { // [OK] Processa derrota
    gameState.won = false; // [OK] Marca não vitória
    gameState.gameOver = true; // [OK] Encerra partida
    gameState.shakeTimer = 0.35; // [OK] Tremor final
    updateHUD(); // [OK] Atualiza HUD
    showEndOverlay(false); // [OK] Abre modal de derrota
  } // [OK] Fim registerLoss

  function spawnBurst(x, y, colors, count = 14) { // [OK] Gera partículas
    for (let i = 0; i < count; i++) { // [OK] Loop de partículas
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4; // [OK] Ângulo radial
      const speed = Math.random() * 130 + 45; // [OK] Velocidade inicial
      particles.push({ // [OK] Cria partícula
        x, // [OK] Origem X
        y, // [OK] Origem Y
        vx: Math.cos(angle) * speed, // [OK] Componente X
        vy: Math.sin(angle) * speed - 40, // [OK] Componente Y
        size: Math.random() * 4.5 + 2.5, // [OK] Tamanho
        color: colors[i % colors.length], // [OK] Cor
        life: 0.65 + Math.random() * 0.3, // [OK] Tempo de vida
        maxLife: 0.95 // [OK] Duração máxima
      }); // [OK] Fim push
    } // [OK] Fim for
  } // [OK] Fim spawnBurst

  function addFloatingText(x, y, text, color) { // [OK] Cria texto flutuante
    floatingTexts.push({ // [OK] Adiciona texto
      x, // [OK] Posição X
      y, // [OK] Posição Y
      text, // [OK] Conteúdo
      color, // [OK] Cor
      vy: -48, // [OK] Subida
      life: 0.95 // [OK] Duração
    }); // [OK] Fim push
  } // [OK] Fim addFloatingText

  function dropGiftFromSanta() { // [OK] Lança presente do trenó
    if (gameState.gameOver) return; // [OK] Não lança após o fim

    const palette = giftPalettes[Math.floor(Math.random() * giftPalettes.length)]; // [OK] Escolhe cor
    const startX = Math.max(45, Math.min(viewWidth - 45, santa.x + santa.direction * 18)); // [OK] X inicial
    const startY = santa.y + 24; // [OK] Y inicial

    const driftX = santa.direction * (Math.random() * 38 + 12); // [OK] Deriva horizontal
    const fallSpeed = Math.min(260, 145 + gameState.score * 4.2 + Math.random() * 32); // [OK] Velocidade de queda

    gifts.push({ // [OK] Cria presente
      x: startX, // [OK] Posição X
      y: startY, // [OK] Posição Y
      vx: driftX, // [OK] Velocidade X
      vy: fallSpeed, // [OK] Velocidade Y
      size: 28, // [OK] Tamanho da caixa
      angle: 0, // [OK] Rotação inicial
      spin: (Math.random() - 0.5) * 3.2, // [OK] Velocidade de giro
      palette // [OK] Cores
    }); // [OK] Fim push
  } // [OK] Fim dropGiftFromSanta

  function drawNightSkyAndStars() { // [OK] Desenha céu, lua e estrelas
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY); // [OK] Gradiente noturno
    skyGrad.addColorStop(0, '#050c1d'); // [OK] Topo escuro
    skyGrad.addColorStop(0.55, '#0d1e42'); // [OK] Meio azul
    skyGrad.addColorStop(1, '#162d59'); // [OK] Horizonte
    ctx.fillStyle = skyGrad; // [OK] Aplica gradiente
    ctx.fillRect(0, 0, viewWidth, groundY); // [OK] Preenche céu

    const moonX = viewWidth * 0.84; // [OK] X da lua
    const moonY = Math.max(66, viewHeight * 0.14); // [OK] Y da lua
    ctx.save(); // [OK] Salva contexto
    ctx.fillStyle = 'rgba(254, 240, 138, 0.14)'; // [OK] Halo da lua
    ctx.beginPath(); // [OK] Inicia círculo
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2); // [OK] Raio externo
    ctx.fill(); // [OK] Desenha halo

    ctx.fillStyle = '#fef08a'; // [OK] Cor da lua
    ctx.beginPath(); // [OK] Inicia círculo
    ctx.arc(moonX, moonY, 21, 0, Math.PI * 2); // [OK] Raio interno
    ctx.fill(); // [OK] Desenha lua
    ctx.restore(); // [OK] Restaura contexto

    for (const st of stars) { // [OK] Desenha estrelas
      const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(gameState.time * st.speed + st.twinkleOffset)); // [OK] Cintilação
      ctx.fillStyle = `rgba(255, 250, 220, ${alpha.toFixed(2)})`; // [OK] Cor
      ctx.beginPath(); // [OK] Inicia ponto
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); // [OK] Círculo
      ctx.fill(); // [OK] Preenche
    } // [OK] Fim for
  } // [OK] Fim drawNightSkyAndStars

  function drawCeuReiPeleBuildings() { // [OK] Desenha blocos arquitetônicos do CEU
    const baseY = groundY; // [OK] Base no chão
    const scale = Math.max(0.72, Math.min(1.15, viewWidth / 960)); // [OK] Escala responsiva

    const leftW = 135 * scale; // [OK] Largura bloco esquerdo
    const leftH = 128 * scale; // [OK] Altura bloco esquerdo
    const leftX = viewWidth * 0.08; // [OK] X bloco esquerdo
    const leftY = baseY - leftH; // [OK] Y bloco esquerdo

    ctx.fillStyle = '#334155'; // [OK] Estrutura
    ctx.fillRect(leftX, leftY, leftW, leftH); // [OK] Desenha bloco

    ctx.fillStyle = '#eab308'; // [OK] Faixa amarela 1
    ctx.fillRect(leftX + 12 * scale, leftY + 28 * scale, leftW - 24 * scale, 14 * scale); // [OK] Desenha
    ctx.fillRect(leftX + 12 * scale, leftY + 58 * scale, leftW - 24 * scale, 14 * scale); // [OK] Faixa amarela 2
    ctx.fillStyle = '#0284c7'; // [OK] Faixa azul
    ctx.fillRect(leftX + 12 * scale, leftY + 88 * scale, leftW - 24 * scale, 14 * scale); // [OK] Desenha

    ctx.fillStyle = '#1e3a8a'; // [OK] Cobertura esquerda
    ctx.fillRect(leftX + 14 * scale, leftY - 8 * scale, leftW - 28 * scale, 8 * scale); // [OK] Desenha

    const mainW = 225 * scale; // [OK] Largura bloco principal
    const mainH = 165 * scale; // [OK] Altura bloco principal
    const mainX = viewWidth * 0.52; // [OK] X bloco principal
    const mainY = baseY - mainH; // [OK] Y bloco principal

    ctx.fillStyle = '#0f172a'; // [OK] Fundo do bloco
    ctx.fillRect(mainX, mainY, mainW, mainH); // [OK] Desenha

    const cols = 4; // [OK] Colunas de fachada
    const colW = mainW / cols; // [OK] Largura da coluna
    for (let c = 0; c < cols; c++) { // [OK] Loop de colunas
      const cx = mainX + c * colW; // [OK] X da coluna
      ctx.fillStyle = c % 2 === 0 ? '#0284c7' : '#eab308'; // [OK] Alterna azul/amarelo
      ctx.fillRect(cx + 3, mainY + 8, colW - 6, mainH - 12); // [OK] Desenha coluna

      for (let r = 0; r < 4; r++) { // [OK] Loop de janelas
        ctx.fillStyle = (r + c) % 3 === 0 ? '#fef08a' : 'rgba(15, 23, 42, 0.55)'; // [OK] Janela acesa/apagada
        ctx.fillRect(cx + 9 * scale, mainY + (20 + r * 32) * scale, colW - 18 * scale, 14 * scale); // [OK] Desenha janela
      } // [OK] Fim for janelas
    } // [OK] Fim for colunas

    ctx.fillStyle = '#1d4ed8'; // [OK] Cobertura principal
    ctx.fillRect(mainX + 16 * scale, mainY - 10 * scale, mainW - 32 * scale, 10 * scale); // [OK] Desenha

    const bulbColors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f97316']; // [OK] Cores do pisca-pisca
    const blinkSpeed = lightsMode === 1 ? 8.5 : lightsMode === 2 ? 2.2 : 4.8; // [OK] Velocidade por modo
    const glowRadius = lightsMode === 1 ? 8 : lightsMode === 2 ? 3.5 : 5.5; // [OK] Brilho por modo

    for (let i = 0; i < 14; i++) { // [OK] Desenha lâmpadas
      const bx = mainX + 12 + i * ((mainW - 24) / 13); // [OK] X da lâmpada
      const by = mainY + 4; // [OK] Y da lâmpada
      const pulse = 0.45 + 0.55 * Math.sin(gameState.time * blinkSpeed + i * 0.7); // [OK] Oscilação
      const color = bulbColors[i % bulbColors.length]; // [OK] Cor

      ctx.save(); // [OK] Salva contexto
      ctx.globalAlpha = Math.max(0.25, pulse); // [OK] Transparência
      ctx.fillStyle = color; // [OK] Cor
      ctx.beginPath(); // [OK] Inicia círculo
      ctx.arc(bx, by, 3.5, 0, Math.PI * 2); // [OK] Desenha lâmpada
      ctx.fill(); // [OK] Preenche

      ctx.shadowColor = color; // [OK] Cor do glow
      ctx.shadowBlur = glowRadius * pulse; // [OK] Intensidade do glow
      ctx.beginPath(); // [OK] Núcleo
      ctx.arc(bx, by, 2.2, 0, Math.PI * 2); // [OK] Círculo
      ctx.fill(); // [OK] Preenche
      ctx.restore(); // [OK] Restaura
    } // [OK] Fim for
  } // [OK] Fim drawCeuReiPeleBuildings

  function drawChristmasTree(x, y, height, seedIndex) { // [OK] Desenha árvore natalina
    const trunkW = Math.max(12, height * 0.14); // [OK] Largura do tronco
    const trunkH = Math.max(14, height * 0.16); // [OK] Altura do tronco
    ctx.fillStyle = '#5c3419'; // [OK] Cor marrom
    ctx.fillRect(x - trunkW / 2, y - trunkH, trunkW, trunkH); // [OK] Desenha tronco

    const tiers = 3; // [OK] Camadas da copa
    const foliageTop = y - height; // [OK] Topo da árvore
    const foliageHeight = height - trunkH; // [OK] Altura da copa

    for (let t = 0; t < tiers; t++) { // [OK] Loop das camadas
      const progressStart = t / tiers; // [OK] Início
      const progressEnd = (t + 1.15) / tiers; // [OK] Fim
      const topY = foliageTop + foliageHeight * progressStart * 0.85; // [OK] Y superior
      const botY = foliageTop + foliageHeight * Math.min(1, progressEnd); // [OK] Y inferior
      const halfSpan = (height * 0.44) * ((t + 1) / tiers); // [OK] Metade da base

      const treeGrad = ctx.createLinearGradient(x, topY, x, botY); // [OK] Gradiente verde
      treeGrad.addColorStop(0, '#16a34a'); // [OK] Verde claro
      treeGrad.addColorStop(1, '#14532d'); // [OK] Verde escuro

      ctx.fillStyle = treeGrad; // [OK] Aplica gradiente
      ctx.beginPath(); // [OK] Triângulo da copa
      ctx.moveTo(x, topY); // [OK] Ponta
      ctx.lineTo(x - halfSpan, botY); // [OK] Base esquerda
      ctx.lineTo(x + halfSpan, botY); // [OK] Base direita
      ctx.closePath(); // [OK] Fecha
      ctx.fill(); // [OK] Preenche

      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)'; // [OK] Contorno suave
      ctx.lineWidth = 1.5; // [OK] Espessura
      ctx.stroke(); // [OK] Traça
    } // [OK] Fim for

    const bulbColors = ['#facc15', '#ef4444', '#38bdf8', '#f472b6', '#4ade80', '#fb923c']; // [OK] Cores das luzes
    const blinkSpeed = lightsMode === 1 ? 9.0 : lightsMode === 2 ? 2.4 : 5.0; // [OK] Velocidade
    const bulbCount = 14; // [OK] Quantidade de luzes

    for (let i = 0; i < bulbCount; i++) { // [OK] Loop das luzes
      const ratio = (i + 0.8) / (bulbCount + 0.5); // [OK] Posição vertical
      const by = foliageTop + ratio * (foliageHeight * 0.92); // [OK] Y
      const maxSpread = (height * 0.36) * ratio; // [OK] Limite lateral
      const waveOffset = Math.sin(ratio * Math.PI * 3 + seedIndex) * maxSpread * 0.78; // [OK] Onda
      const bx = x + waveOffset; // [OK] X

      const lit = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(gameState.time * blinkSpeed + i * 0.85 + seedIndex)); // [OK] Brilho
      const color = bulbColors[(i + seedIndex) % bulbColors.length]; // [OK] Cor

      ctx.save(); // [OK] Salva
      ctx.fillStyle = color; // [OK] Cor
      ctx.globalAlpha = lightsMode === 2 ? Math.min(0.65, lit) : lit; // [OK] Opacidade
      ctx.beginPath(); // [OK] Círculo
      ctx.arc(bx, by, 3.6, 0, Math.PI * 2); // [OK] Raio
      ctx.fill(); // [OK] Preenche

      if (lightsMode !== 2) { // [OK] Glow se não for suave
        ctx.shadowColor = color; // [OK] Cor
        ctx.shadowBlur = lightsMode === 1 ? 12 : 7; // [OK] Raio
        ctx.beginPath(); // [OK] Núcleo
        ctx.arc(bx, by, 2.4, 0, Math.PI * 2); // [OK] Círculo
        ctx.fill(); // [OK] Preenche
      } // [OK] Fim if
      ctx.restore(); // [OK] Restaura
    } // [OK] Fim for

    const starY = foliageTop - 4; // [OK] Y da estrela
    const starPulse = 1 + 0.12 * Math.sin(gameState.time * 4 + seedIndex); // [OK] Pulsação
    drawStarShape(x, starY, 5, 10 * starPulse, 4.5 * starPulse, '#fde047'); // [OK] Desenha estrela
  } // [OK] Fim drawChristmasTree

  function drawStarShape(cx, cy, spikes, outerR, innerR, fill) { // [OK] Desenha estrela de 5 pontas
    let rot = (Math.PI / 2) * 3; // [OK] Ângulo inicial
    const step = Math.PI / spikes; // [OK] Passo angular

    ctx.save(); // [OK] Salva
    ctx.beginPath(); // [OK] Inicia polígono
    ctx.moveTo(cx, cy - outerR); // [OK] Topo
    for (let i = 0; i < spikes; i++) { // [OK] Pontas
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR); // [OK] Externa
      rot += step; // [OK] Avança
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR); // [OK] Interna
      rot += step; // [OK] Avança
    } // [OK] Fim for
    ctx.closePath(); // [OK] Fecha
    ctx.fillStyle = fill; // [OK] Cor
    ctx.shadowColor = '#facc15'; // [OK] Sombra dourada
    ctx.shadowBlur = 10; // [OK] Desfoque
    ctx.fill(); // [OK] Preenche
    ctx.restore(); // [OK] Restaura
  } // [OK] Fim drawStarShape

  function drawGroundAndCourtyard() { // [OK] Desenha chão, quadra e árvores
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, viewHeight); // [OK] Gradiente do chão
    groundGrad.addColorStop(0, '#1e3a8a'); // [OK] Topo
    groundGrad.addColorStop(0.22, '#1d4ed8'); // [OK] Meio
    groundGrad.addColorStop(1, '#0b1528'); // [OK] Base
    ctx.fillStyle = groundGrad; // [OK] Aplica
    ctx.fillRect(0, groundY, viewWidth, viewHeight - groundY); // [OK] Desenha chão

    const courtW = Math.min(260, viewWidth * 0.28); // [OK] Largura da quadra
    const courtH = 26; // [OK] Altura da quadra
    const courtX = viewWidth * 0.34; // [OK] X da quadra
    const courtY = groundY + 6; // [OK] Y da quadra
    ctx.fillStyle = '#ea580c'; // [OK] Cor laranja
    ctx.fillRect(courtX, courtY, courtW, courtH); // [OK] Desenha quadra
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; // [OK] Linhas brancas
    ctx.lineWidth = 2; // [OK] Espessura
    ctx.strokeRect(courtX + 4, courtY + 3, courtW - 8, courtH - 6); // [OK] Contorno interno

    ctx.strokeStyle = '#fbbf24'; // [OK] Linha dourada do chão
    ctx.lineWidth = 3; // [OK] Espessura
    ctx.beginPath(); // [OK] Inicia linha
    ctx.moveTo(0, groundY); // [OK] Esquerda
    ctx.lineTo(viewWidth, groundY); // [OK] Direita
    ctx.stroke(); // [OK] Traça

    const treePositions = [ // [OK] Posições das árvores
      { x: viewWidth * 0.06, h: 118, seed: 1 }, // [OK] Árvore 1
      { x: viewWidth * 0.22, h: 92, seed: 2 }, // [OK] Árvore 2
      { x: viewWidth * 0.78, h: 96, seed: 3 }, // [OK] Árvore 3
      { x: viewWidth * 0.94, h: 122, seed: 4 } // [OK] Árvore 4
    ]; // [OK] Fim treePositions

    for (const tp of treePositions) { // [OK] Renderiza cada árvore
      drawChristmasTree(tp.x, groundY + 4, tp.h, tp.seed); // [OK] Desenha
    } // [OK] Fim for
  } // [OK] Fim drawGroundAndCourtyard

  function drawSantaSleigh() { // [OK] Desenha trenó, Papai Noel e rena
    ctx.save(); // [OK] Salva
    ctx.translate(santa.x, santa.y); // [OK] Move para posição do trenó
    if (santa.direction === -1) { // [OK] Espelha se indo para esquerda
      ctx.scale(-1, 1); // [OK] Inverte X
    } // [OK] Fim if

    const legSwing = Math.sin(gameState.time * 12) * 5; // [OK] Movimento das patas
    const reindeerX = 64; // [OK] X da rena
    const reindeerY = 6; // [OK] Y da rena

    ctx.strokeStyle = '#78350f'; // [OK] Cor das patas
    ctx.lineWidth = 3; // [OK] Espessura
    ctx.beginPath(); // [OK] Pata traseira
    ctx.moveTo(reindeerX - 6, reindeerY + 8); // [OK] Origem
    ctx.lineTo(reindeerX - 8 + legSwing, reindeerY + 18); // [OK] Ponta
    ctx.moveTo(reindeerX + 6, reindeerY + 8); // [OK] Pata dianteira
    ctx.lineTo(reindeerX + 8 - legSwing, reindeerY + 18); // [OK] Ponta
    ctx.stroke(); // [OK] Desenha patas

    ctx.fillStyle = '#92400e'; // [OK] Corpo da rena
    ctx.beginPath(); // [OK] Elipse
    ctx.ellipse(reindeerX, reindeerY + 4, 13, 7, 0, 0, Math.PI * 2); // [OK] Dimensões
    ctx.fill(); // [OK] Preenche

    ctx.beginPath(); // [OK] Cabeça da rena
    ctx.arc(reindeerX + 13, reindeerY - 2, 5.5, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#ef4444'; // [OK] Nariz vermelho
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(reindeerX + 18, reindeerY - 2, 2.3, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.strokeStyle = '#fde68a'; // [OK] Chifres
    ctx.lineWidth = 2; // [OK] Espessura
    ctx.beginPath(); // [OK] Galho 1
    ctx.moveTo(reindeerX + 12, reindeerY - 7); // [OK] Base
    ctx.lineTo(reindeerX + 9, reindeerY - 14); // [OK] Ponta
    ctx.moveTo(reindeerX + 14, reindeerY - 7); // [OK] Galho 2
    ctx.lineTo(reindeerX + 17, reindeerY - 14); // [OK] Ponta
    ctx.stroke(); // [OK] Desenha

    ctx.strokeStyle = '#fde047'; // [OK] Rédea
    ctx.lineWidth = 1.5; // [OK] Espessura
    ctx.beginPath(); // [OK] Linha
    ctx.moveTo(26, 2); // [OK] Trenó
    ctx.lineTo(reindeerX + 11, reindeerY - 2); // [OK] Rena
    ctx.stroke(); // [OK] Desenha

    ctx.strokeStyle = '#facc15'; // [OK] Patins do trenó
    ctx.lineWidth = 3; // [OK] Espessura
    ctx.beginPath(); // [OK] Curva
    ctx.moveTo(-24, 15); // [OK] Trás
    ctx.lineTo(28, 15); // [OK] Frente
    ctx.quadraticCurveTo(36, 15, 38, 7); // [OK] Curva frontal
    ctx.stroke(); // [OK] Desenha

    ctx.fillStyle = '#dc2626'; // [OK] Carroceria vermelha
    ctx.beginPath(); // [OK] Polígono
    ctx.moveTo(-22, 0); // [OK] Topo trás
    ctx.lineTo(24, 0); // [OK] Topo frente
    ctx.lineTo(18, 12); // [OK] Base frente
    ctx.lineTo(-16, 12); // [OK] Base trás
    ctx.closePath(); // [OK] Fecha
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#eab308'; // [OK] Saco dourado
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(-10, -3, 9, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#ef4444'; // [OK] Corpo do Papai Noel
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(4, -5, 7.5, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#ffffff'; // [OK] Barba branca
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(6, -2, 5, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#dc2626'; // [OK] Gorro vermelho
    ctx.beginPath(); // [OK] Triângulo
    ctx.moveTo(-2, -9); // [OK] Esquerda
    ctx.lineTo(10, -9); // [OK] Direita
    ctx.lineTo(2, -19); // [OK] Ponta
    ctx.closePath(); // [OK] Fecha
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#ffffff'; // [OK] Pompom branco
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(2, -19, 2.8, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.restore(); // [OK] Restaura
  } // [OK] Fim drawSantaSleigh

  function drawWorldCupTrophy(x, y) { // [OK] Desenha taça dourada
    ctx.save(); // [OK] Salva
    ctx.translate(x, y); // [OK] Move para mão do Pelé

    const glow = ctx.createRadialGradient(0, -10, 2, 0, -10, 18); // [OK] Brilho radial
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.55)'); // [OK] Centro
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)'); // [OK] Borda
    ctx.fillStyle = glow; // [OK] Aplica
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(0, -10, 18, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#eab308'; // [OK] Base da taça
    ctx.fillRect(-7, -2, 14, 4); // [OK] Pedestal
    ctx.fillRect(-5, -6, 10, 4); // [OK] Haste

    const goldGrad = ctx.createLinearGradient(-8, -22, 8, -6); // [OK] Gradiente metálico
    goldGrad.addColorStop(0, '#fef08a'); // [OK] Luz
    goldGrad.addColorStop(0.5, '#facc15'); // [OK] Ouro
    goldGrad.addColorStop(1, '#ca8a04'); // [OK] Sombra
    ctx.fillStyle = goldGrad; // [OK] Aplica

    ctx.beginPath(); // [OK] Bojo da taça
    ctx.moveTo(-5, -6); // [OK] Base esq
    ctx.quadraticCurveTo(-11, -14, -6, -21); // [OK] Curva esq
    ctx.lineTo(6, -21); // [OK] Topo
    ctx.quadraticCurveTo(11, -14, 5, -6); // [OK] Curva dir
    ctx.closePath(); // [OK] Fecha
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#fde047'; // [OK] Globo superior
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(0, -24, 5.5, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.restore(); // [OK] Restaura
  } // [OK] Fim drawWorldCupTrophy

  function drawPele2D() { // [OK] Desenha personagem Pelé
    ctx.save(); // [OK] Salva
    ctx.translate(pele.x, pele.y); // [OK] Move para posição do Pelé

    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)'; // [OK] Sombra no chão
    ctx.beginPath(); // [OK] Elipse
    ctx.ellipse(0, 3, 24, 6, 0, 0, Math.PI * 2); // [OK] Dimensões
    ctx.fill(); // [OK] Preenche

    const speedRatio = Math.min(1, Math.abs(pele.vx) / pele.speed); // [OK] Fator de velocidade
    const stride = Math.sin(pele.runCycle) * 11 * speedRatio; // [OK] Passada
    const bounce = Math.abs(Math.cos(pele.runCycle)) * 3.5 * speedRatio; // [OK] Pulo leve

    ctx.translate(0, -bounce); // [OK] Aplica salto

    ctx.strokeStyle = '#3b2314'; // [OK] Cor das pernas
    ctx.lineWidth = 6; // [OK] Espessura
    ctx.lineCap = 'round'; // [OK] Pontas arredondadas

    ctx.beginPath(); // [OK] Perna esquerda
    ctx.moveTo(-4, -28); // [OK] Quadril
    ctx.lineTo(-4 - stride, -10); // [OK] Tornozelo
    ctx.stroke(); // [OK] Desenha

    ctx.fillStyle = '#111827'; // [OK] Chuteira esquerda
    ctx.fillRect(-8 - stride, -11, 9, 5); // [OK] Desenha

    ctx.beginPath(); // [OK] Perna direita
    ctx.moveTo(4, -28); // [OK] Quadril
    ctx.lineTo(4 + stride, -10); // [OK] Tornozelo
    ctx.stroke(); // [OK] Desenha

    ctx.fillStyle = '#111827'; // [OK] Chuteira direita
    ctx.fillRect(0 + stride, -11, 9, 5); // [OK] Desenha

    ctx.fillStyle = '#1d4ed8'; // [OK] Calção azul
    drawRoundedRectPath(-13, -38, 26, 13, 4); // [ALT] Usa helper compatível para o calção
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#facc15'; // [OK] Camisa amarela
    drawRoundedRectPath(-14, -64, 28, 28, 5); // [ALT] Usa helper compatível para a camisa
    ctx.fill(); // [OK] Preenche

    ctx.strokeStyle = '#15803d'; // [OK] Gola verde
    ctx.lineWidth = 2.5; // [OK] Espessura
    ctx.beginPath(); // [OK] V da gola
    ctx.moveTo(-6, -64); // [OK] Esq
    ctx.lineTo(0, -59); // [OK] Centro
    ctx.lineTo(6, -64); // [OK] Dir
    ctx.stroke(); // [OK] Desenha

    ctx.fillStyle = '#15803d'; // [OK] Número 10
    ctx.font = '900 10px Inter, sans-serif'; // [OK] Fonte
    ctx.textAlign = 'center'; // [OK] Centraliza
    ctx.fillText('10', 0, -47); // [OK] Desenha número

    ctx.fillStyle = '#5c3419'; // [OK] Cabeça
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(0, -76, 12.5, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#18181b'; // [OK] Cabelo
    ctx.beginPath(); // [OK] Arco superior
    ctx.arc(0, -79, 12.5, Math.PI * 0.95, Math.PI * 2.05); // [OK] Ângulos
    ctx.fill(); // [OK] Preenche

    const eyeOffsetX = pele.facing * 4.5; // [OK] Deslocamento do olho
    ctx.fillStyle = '#ffffff'; // [OK] Esclera
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(eyeOffsetX + 1.5, -76, 2.5, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    ctx.fillStyle = '#09090b'; // [OK] Pupila
    ctx.beginPath(); // [OK] Círculo
    ctx.arc(eyeOffsetX + 2.2, -76, 1.3, 0, Math.PI * 2); // [OK] Raio
    ctx.fill(); // [OK] Preenche

    const handX = pele.facing * 18; // [OK] X da mão erguida
    const handY = -66 + Math.sin(gameState.time * 6) * 2; // [OK] Y animado

    ctx.strokeStyle = '#5c3419'; // [OK] Braço
    ctx.lineWidth = 5.5; // [OK] Espessura
    ctx.beginPath(); // [OK] Linha
    ctx.moveTo(pele.facing * 10, -56); // [OK] Ombro
    ctx.lineTo(handX, handY); // [OK] Mão
    ctx.stroke(); // [OK] Desenha

    drawWorldCupTrophy(handX, handY - 2); // [OK] Desenha taça na mão

    ctx.restore(); // [OK] Restaura
  } // [OK] Fim drawPele2D

  function drawGifts() { // [OK] Desenha caixas de presente
    for (const g of gifts) { // [OK] Loop dos presentes
      ctx.save(); // [OK] Salva
      ctx.translate(g.x, g.y); // [OK] Move para centro
      ctx.rotate(g.angle); // [OK] Gira

      const half = g.size / 2; // [OK] Metade do lado

      ctx.fillStyle = g.palette.box; // [OK] Cor da caixa
      drawRoundedRectPath(-half, -half, g.size, g.size, 4); // [ALT] Usa helper compatível para a caixa
      ctx.fill(); // [OK] Preenche

      ctx.fillStyle = g.palette.ribbon; // [OK] Cor da fita
      ctx.fillRect(-3.5, -half, 7, g.size); // [OK] Faixa vertical
      ctx.fillRect(-half, -3.5, g.size, 7); // [OK] Faixa horizontal

      ctx.strokeStyle = g.palette.ribbon; // [OK] Cor do laço
      ctx.lineWidth = 2.5; // [OK] Espessura
      ctx.beginPath(); // [OK] Laços superiores
      ctx.ellipse(-4.5, -half - 3, 4.5, 2.5, -0.3, 0, Math.PI * 2); // [OK] Esq
      ctx.ellipse(4.5, -half - 3, 4.5, 2.5, 0.3, 0, Math.PI * 2); // [OK] Dir
      ctx.stroke(); // [OK] Desenha

      ctx.restore(); // [OK] Restaura
    } // [OK] Fim for
  } // [OK] Fim drawGifts

  function drawSnowflakes() { // [OK] Desenha neve
    if (snowMode === 2) return; // [OK] Sai se pausada
    ctx.save(); // [OK] Salva
    ctx.fillStyle = 'rgba(248, 250, 252, 0.8)'; // [OK] Cor branca
    for (const flake of snowflakes) { // [OK] Loop de flocos
      ctx.beginPath(); // [OK] Círculo
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2); // [OK] Raio
      ctx.fill(); // [OK] Preenche
    } // [OK] Fim for
    ctx.restore(); // [OK] Restaura
  } // [OK] Fim drawSnowflakes

  function drawParticlesAndTexts() { // [OK] Desenha efeitos e textos
    for (const p of particles) { // [OK] Loop de partículas
      const alpha = Math.max(0, p.life / p.maxLife); // [OK] Opacidade
      ctx.save(); // [OK] Salva
      ctx.globalAlpha = alpha; // [OK] Aplica opacidade
      ctx.fillStyle = p.color; // [OK] Cor
      ctx.beginPath(); // [OK] Círculo
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); // [OK] Raio
      ctx.fill(); // [OK] Preenche
      ctx.restore(); // [OK] Restaura
    } // [OK] Fim for

    for (const ft of floatingTexts) { // [OK] Loop de textos
      const alpha = Math.max(0, ft.life / 0.95); // [OK] Opacidade
      ctx.save(); // [OK] Salva
      ctx.globalAlpha = alpha; // [OK] Aplica opacidade
      ctx.font = '800 14px Inter, sans-serif'; // [OK] Fonte
      ctx.textAlign = 'center'; // [OK] Centraliza
      ctx.fillStyle = ft.color; // [OK] Cor
      ctx.fillText(ft.text, ft.x, ft.y); // [OK] Desenha texto
      ctx.restore(); // [OK] Restaura
    } // [OK] Fim for
  } // [OK] Fim drawParticlesAndTexts

  function updateSnow(dt) { // [OK] Atualiza movimento da neve
    if (snowMode === 2) return; // [OK] Sai se pausada
    const speedMult = snowMode === 1 ? 2.1 : 1.0; // [OK] Multiplicador de velocidade

    for (const flake of snowflakes) { // [OK] Loop de flocos
      flake.swayPhase += dt * 2.2; // [OK] Avança balanço
      flake.x += (flake.vx + Math.sin(flake.swayPhase) * 14) * dt * speedMult; // [OK] Move X
      flake.y += flake.vy * dt * speedMult; // [OK] Move Y

      if (flake.y > viewHeight + 8) { // [OK] Reposiciona no topo
        flake.y = -8; // [OK] Topo
        flake.x = Math.random() * viewWidth; // [OK] Novo X
      } //