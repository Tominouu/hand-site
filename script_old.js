// ================= ELEMENTS =================
const video = document.getElementById("video");
const drawCanvas = document.getElementById("drawCanvas");
const uiCanvas = document.getElementById("uiCanvas");

const drawCtx = drawCanvas.getContext("2d");
const uiCtx = uiCanvas.getContext("2d");


// ================= RESPONSIVE =================
let WIDTH, HEIGHT;

function resize() {
  WIDTH = window.innerWidth;
  HEIGHT = window.innerHeight;
  [video, drawCanvas, uiCanvas].forEach(el => {
    el.width = WIDTH;
    el.height = HEIGHT;
  });
}
window.addEventListener("resize", resize);
resize();

// ================= CONFIG =================
const MODES = ["Hand Skeleton"];
let activeMode = 0;

// Connexions des os de la main
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17]
];

// Palette élégante
const COLORS = {
  primary: '#ffffff',
  accent: '#00ff88',
  accentGlow: 'rgba(0, 255, 136, 0.3)',
  secondary: '#5b7fff',
  secondaryGlow: 'rgba(91, 127, 255, 0.3)',
  background: 'rgba(15, 15, 25, 0.6)',
  subtle: 'rgba(255, 255, 255, 0.08)',
  glass: 'rgba(255, 255, 255, 0.03)'
};

// perf
const FPS_LIMIT = 30;
let lastTime = 0;

// ================= DRAWING =================
let isDrawing = false;
let lastPoint = null;
let drawTrail = [];
const MAX_TRAIL = 50;

// Variables globales pour tracking
let lastHandPos = null;

// ================= WAVE =================
let wavePoints = [];
let wavePhase = 0;

// ================= PARTICULES AVANCEES =================
let particles = [];
class Particle {
  constructor(x, y, vx, vy, life = 100, color = 'rgba(0,255,136,1)') {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.color = color;
    this.size = Math.random() * 3 + 1;
    this.angle = Math.random() * Math.PI * 2;
    this.angularVel = (Math.random() - 0.5) * 0.1;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.1;
    this.vx *= 0.98;
    this.angle += this.angularVel;
    this.life--;
  }
  
  draw(ctx) {
    const alpha = Math.pow(this.life / this.maxLife, 1.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    
    ctx.beginPath();
    ctx.arc(0, 0, this.size, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 12 * alpha;
    ctx.shadowColor = this.color;
    ctx.fill();
    ctx.restore();
  }
}

// ================= UTILS =================
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fingerUp = (lm, t, p) => lm[t].y < lm[p].y;

// ================= MENU MINIMALISTE =================
const menuItems = MODES.map((name, i) => ({
  name,
  x: 100,
  y: 100 + i * 60,
  w: 120,
  h: 44
}));

function drawMenu(cursorX, cursorY, pinch) {
  const containerX = WIDTH - 260;
  const containerY = 80;
  const containerW = 240;
  const containerH = menuItems.length * 60 + 20;
  
  // Conteneur glassmorphism
  uiCtx.fillStyle = COLORS.background;
  uiCtx.shadowBlur = 30;
  uiCtx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  roundRect(uiCtx, containerX, containerY, containerW, containerH, 20);
  uiCtx.fill();
  uiCtx.shadowBlur = 0;
  
  // Bordure brillante
  uiCtx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  uiCtx.lineWidth = 1;
  roundRect(uiCtx, containerX, containerY, containerW, containerH, 20);
  uiCtx.stroke();
  
  menuItems.forEach((item, i) => {
    const menuX = containerX + 10;
    const menuY = containerY + 10 + i * 60;
    const menuW = containerW - 20;
    const menuH = 50;
    
    const isHover = cursorX > menuX && cursorX < menuX + menuW &&
                    cursorY > menuY && cursorY < menuY + menuH;
    const isActive = i === activeMode;
    
    // Animation d'échelle
    const scale = isHover ? 1.02 : 1;
    const offsetX = (menuW - menuW * scale) / 2;
    const offsetY = (menuH - menuH * scale) / 2;
    
    uiCtx.save();
    uiCtx.translate(menuX + offsetX, menuY + offsetY);
    
    // Fond item
    if (isActive) {
      const gradient = uiCtx.createLinearGradient(0, 0, menuW * scale, 0);
      gradient.addColorStop(0, 'rgba(0, 255, 136, 0.15)');
      gradient.addColorStop(1, 'rgba(91, 127, 255, 0.15)');
      uiCtx.fillStyle = gradient;
    } else if (isHover) {
      uiCtx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    } else {
      uiCtx.fillStyle = 'rgba(255, 255, 255, 0.02)';
    }
    
    roundRect(uiCtx, 0, 0, menuW * scale, menuH * scale, 12);
    uiCtx.fill();
    
    // Bordure item
    if (isActive) {
      uiCtx.strokeStyle = COLORS.accent;
      uiCtx.lineWidth = 2;
      uiCtx.shadowBlur = 10;
      uiCtx.shadowColor = COLORS.accent;
    } else {
      uiCtx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      uiCtx.lineWidth = 1;
      uiCtx.shadowBlur = 0;
    }
    roundRect(uiCtx, 0, 0, menuW * scale, menuH * scale, 12);
    uiCtx.stroke();
    uiCtx.shadowBlur = 0;
    
    // Indicateur actif
    if (isActive) {
      const gradient = uiCtx.createLinearGradient(0, 0, 0, menuH * scale);
      gradient.addColorStop(0, COLORS.accent);
      gradient.addColorStop(1, COLORS.secondary);
      uiCtx.fillStyle = gradient;
      roundRect(uiCtx, 0, 0, 4, menuH * scale, 2);
      uiCtx.fill();
    }
    
    // Texte
    uiCtx.fillStyle = isActive ? COLORS.accent : 
                      isHover ? COLORS.primary : 'rgba(255, 255, 255, 0.6)';
    uiCtx.font = 'bold 14px -apple-system, BlinkMacSystemFont, sans-serif';
    uiCtx.textAlign = 'left';
    uiCtx.textBaseline = 'middle';
    
    if (isActive) {
      uiCtx.shadowBlur = 8;
      uiCtx.shadowColor = COLORS.accent;
    }
    
    uiCtx.save();
    uiCtx.scale(-1, 1);
    uiCtx.fillText(item.name, -(menuW * scale - 20), menuH * scale / 2);
    uiCtx.restore();
    uiCtx.shadowBlur = 0;
    
    uiCtx.restore();
    
    if (isHover && pinch) {
      activeMode = i;
      if (i === 5) { // Clear
        drawCtx.clearRect(0, 0, WIDTH, HEIGHT);
        sculptPoints = [];
        wavePoints = [];
      }
    }
  });
}

// Helper pour rounded rectangles
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ================= MEDIAPIPE =================
const hands = new Hands({
  locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4/${f}`
});

hands.setOptions({
  maxNumHands: 2,
  modelComplexity: 0,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

// ================= MAIN LOOP =================
hands.onResults(results => {
  const now = performance.now();
  if (now - lastTime < 1000 / FPS_LIMIT) return;
  lastTime = now;

  uiCtx.clearRect(0, 0, WIDTH, HEIGHT);

  if (!results.multiHandLandmarks || !results.multiHandedness) return;

  let leftHand, rightHand;

  results.multiHandedness.forEach((hand, i) => {
  // ⚠️ inversion logique à cause du miroir
  if (hand.label === "Left") rightHand = results.multiHandLandmarks[i];
  else leftHand = results.multiHandLandmarks[i];
    });


  // ================= LEFT HAND → MENU =================
  if (leftHand) {
    const index = leftHand[8];
    const thumb = leftHand[4];

    const x = index.x * WIDTH;
    const y = index.y * HEIGHT;
    const pinch = dist(index, thumb) < 0.045;

    // Curseur menu élégant
    const menuCursorSize = pinch ? 8 : 12;
    
    // Glow externe
    const gradient = uiCtx.createRadialGradient(x, y, 0, x, y, menuCursorSize * 2);
    gradient.addColorStop(0, COLORS.secondaryGlow);
    gradient.addColorStop(1, 'rgba(91, 127, 255, 0)');
    uiCtx.fillStyle = gradient;
    uiCtx.beginPath();
    uiCtx.arc(x, y, menuCursorSize * 2, 0, Math.PI * 2);
    uiCtx.fill();
    
    // Cercle principal
    uiCtx.beginPath();
    uiCtx.arc(x, y, menuCursorSize, 0, Math.PI * 2);
    const cursorGradient = uiCtx.createRadialGradient(x, y, 0, x, y, menuCursorSize);
    cursorGradient.addColorStop(0, 'rgba(91, 127, 255, 0.9)');
    cursorGradient.addColorStop(1, 'rgba(91, 127, 255, 0.6)');
    uiCtx.fillStyle = cursorGradient;
    uiCtx.fill();
    
    // Bordure brillante
    uiCtx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    uiCtx.lineWidth = 1.5;
    uiCtx.stroke();
    
    // Point central
    uiCtx.beginPath();
    uiCtx.arc(x, y, pinch ? 2 : 3, 0, Math.PI * 2);
    uiCtx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    uiCtx.fill();

    drawMenu(x, y, pinch);
  }

  // Update hand count
  const handCount = document.getElementById('handCount');
  if (handCount) {
    const count = (leftHand ? 1 : 0) + (rightHand ? 1 : 0);
    handCount.textContent = `${count} HAND${count !== 1 ? 'S' : ''}`;
  }

  // ================= RIGHT HAND → ACTION =================
  if (!rightHand) return;

  const index = rightHand[8];
  const thumb = rightHand[4];
  const x = index.x * WIDTH;
  const y = index.y * HEIGHT;
  const pinch = dist(index, thumb) < 0.045;

  // Curseur d'action élégant
  const actionCursorSize = pinch ? 10 : 14;
  
  // Glow externe animé
  const glowSize = actionCursorSize * (2 + Math.sin(Date.now() / 300) * 0.3);
  const gradient = uiCtx.createRadialGradient(x, y, 0, x, y, glowSize);
  gradient.addColorStop(0, COLORS.accentGlow);
  gradient.addColorStop(1, 'rgba(0, 255, 136, 0)');
  uiCtx.fillStyle = gradient;
  uiCtx.beginPath();
  uiCtx.arc(x, y, glowSize, 0, Math.PI * 2);
  uiCtx.fill();
  
  // Cercle principal
  uiCtx.beginPath();
  uiCtx.arc(x, y, actionCursorSize, 0, Math.PI * 2);
  const cursorGradient = uiCtx.createRadialGradient(x, y, 0, x, y, actionCursorSize);
  cursorGradient.addColorStop(0, 'rgba(0, 255, 136, 0.95)');
  cursorGradient.addColorStop(1, 'rgba(0, 212, 170, 0.7)');
  uiCtx.fillStyle = cursorGradient;
  uiCtx.shadowBlur = 15;
  uiCtx.shadowColor = COLORS.accent;
  uiCtx.fill();
  uiCtx.shadowBlur = 0;
  
  // Bordure brillante
  uiCtx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  uiCtx.lineWidth = 2;
  uiCtx.stroke();
  
  // Point central
  uiCtx.beginPath();
  uiCtx.arc(x, y, pinch ? 3 : 4, 0, Math.PI * 2);
  uiCtx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  uiCtx.fill();
  
  // Anneau de pincement
  if (pinch) {
    uiCtx.beginPath();
    uiCtx.arc(x, y, actionCursorSize + 4, 0, Math.PI * 2);
    uiCtx.strokeStyle = COLORS.accent;
    uiCtx.lineWidth = 2;
    uiCtx.stroke();
  }

  // ================= MODES SPECTACULAIRES =================

  // VORTEX NOIR - Absorbe tout l'écran en spirale folle
  if (activeMode === 0) {
    const time = Date.now() * 0.003;
    
    // Grille de particules qui spiralent
    for (let layer = 0; layer < 15; layer++) {
      const radius = (layer * 30 + time * 100) % 300;
      const opacity = Math.max(0, (300 - radius) / 300);
      
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2 + time + layer * 0.3;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        
        uiCtx.save();
        uiCtx.globalAlpha = opacity * 0.8;
        uiCtx.fillStyle = `hsla(${(time * 100 + angle * 180 / Math.PI) % 360}, 100%, 50%, 1)`;
        uiCtx.shadowBlur = 30;
        uiCtx.shadowColor = uiCtx.fillStyle;
        uiCtx.beginPath();
        uiCtx.arc(px, py, 4 + Math.sin(time * 5 + layer) * 3, 0, Math.PI * 2);
        uiCtx.fill();
        uiCtx.restore();
      }
    }
    
    // Traînées massives quand on bouge
    if (lastPoint) {
      for (let i = 0; i < 30; i++) {
        const angle = Math.atan2(y - lastPoint.y, x - lastPoint.x) + (Math.random() - 0.5) * 1;
        const speed = Math.random() * 10 + 5;
        particles.push(new Particle(
          x, y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          200,
          `hsla(${Math.random() * 360}, 100%, 60%, 0.9}`
        ));
      }
    }
    lastPoint = { x, y };
  }

  // FAKE_PAINT - Peinture fluide avec pinceaux magiques (OLD REMOVED)
  if (false && activeMode === 0 && pinch) {
    if (lastPoint) {
      // Trait principal coloré
      drawCtx.strokeStyle = `hsla(${(Date.now() / 40) % 360}, 100%, 50%, 0.8)`;
      drawCtx.lineWidth = 8;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      drawCtx.globalCompositeOperation = 'lighter';
      drawCtx.beginPath();
      drawCtx.moveTo(lastPoint.x, lastPoint.y);
      drawCtx.lineTo(x, y);
      drawCtx.stroke();
      
      // Traînée de particules de peinture
      for (let i = 0; i < 3; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 2 + 1;
        const hue = (Date.now() / 40 + i * 120) % 360;
        particles.push(new Particle(
          (lastPoint.x + x) / 2,
          (lastPoint.y + y) / 2,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          60,
          `hsla(${hue}, 100%, 50%, 0.6)`
        ));
      }
    }
    lastPoint = { x, y };
    drawCtx.globalCompositeOperation = 'source-over';
  } else {
    lastPoint = null;
  }

  // PLASMA INFERNAL - Déformations aveugles et folles
  if (activeMode === 1) {
    const time = Date.now() * 0.001;
    const noise = Math.sin(time) + Math.cos(time * 0.7) + Math.sin(time * 1.3);
    
    // Canvas entier en glitch
    const intensity = Math.abs(Math.sin(time * 2)) * 40 + 20;
    
    for (let i = 0; i < 60; i++) {
      const offset = (i / 60) * 2 * Math.PI + time * 3;
      const radius = 100 + Math.sin(time + i * 0.1) * 80 + intensity;
      
      const px = x + Math.cos(offset) * radius;
      const py = y + Math.sin(offset) * radius;
      
      drawCtx.globalCompositeOperation = 'lighten';
      drawCtx.fillStyle = `hsla(${(time * 200 + i * 6) % 360}, 100%, 50%, 0.4)`;
      drawCtx.shadowBlur = 40;
      drawCtx.shadowColor = drawCtx.fillStyle;
      
      drawCtx.beginPath();
      drawCtx.arc(px, py, 8 + Math.sin(time * 5 + i) * 5, 0, Math.PI * 2);
      drawCtx.fill();
    }
    drawCtx.globalCompositeOperation = 'source-over';
    
    // Particules dingues
    for (let i = 0; i < 50; i++) {
      const angle = (i / 50) * Math.PI * 2 + Math.sin(time * 2) * 0.5;
      const speed = (Math.sin(time * 3 + i) + 1) * 8;
      const hue = (time * 200 + i * 7.2) % 360;
      particles.push(new Particle(
        x, y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        150,
        `hsla(${hue}, 100%, 60%, 0.95)`
      ));
    }
  }

  // GESTURE DRAW - Reconnaître des formes
  if (false && activeMode === 1) {
    gesturePoints.push({ x, y, t: Date.now() });
    if (gesturePoints.length > 100) gesturePoints.shift();
    
    // Dessiner le tracé
    gesturePoints.forEach((p, i) => {
      if (i > 0) {
        const prev = gesturePoints[i - 1];
        const alpha = i / gesturePoints.length;
        drawCtx.strokeStyle = `rgba(0, 255, 136, ${alpha * 0.7})`;
        drawCtx.lineWidth = 3;
        drawCtx.lineCap = 'round';
        drawCtx.beginPath();
        drawCtx.moveTo(prev.x, prev.y);
        drawCtx.lineTo(p.x, p.y);
        drawCtx.stroke();
      }
    });
    
    // Détecter forme tous les 20 frames
    if (gesturePoints.length > 20 && Math.random() < 0.05) {
      const shape = detectShapeFromPoints(gesturePoints);
      if (shape) {
        detectedShape = shape;
        shapeTimer = 120;
        gesturePoints = []; // Reset
      }
    }
    
    // Afficher le geste détecté
    if (shapeTimer > 0) {
      shapeTimer--;
      const size = 60 + Math.sin(shapeTimer / 20) * 15;
      uiCtx.font = `${size}px Arial`;
      uiCtx.fillStyle = `rgba(0, 255, 136, ${shapeTimer / 120})`;
      uiCtx.shadowBlur = 20;
      uiCtx.shadowColor = 'rgba(0, 255, 136, 0.8)';
      uiCtx.textAlign = 'center';
      uiCtx.save();
      uiCtx.scale(-1, 1);
      uiCtx.fillText(detectedShape, -(WIDTH / 2), HEIGHT / 2);
      uiCtx.restore();
    }
  }

  // FRACTAL TEMPOREL - Copies multiples de toi en décalé
  if (activeMode === 2) {
    const time = Date.now() * 0.001;
    
    // 8 copies décalées dans le temps + espace
    for (let echo = 0; echo < 8; echo++) {
      const decay = 1 - echo / 8;
      const offsetTime = echo * 50;
      
      // Chercher position passée
      const lookback = Math.max(0, drawTrail.length - offsetTime / 16);
      const echoPos = drawTrail[drawTrail.length - Math.floor(lookback)] || { x, y };
      
      uiCtx.save();
      uiCtx.globalAlpha = decay * 0.7;
      
      // Cercle du temps
      const hue = (time * 100 + echo * 45) % 360;
      uiCtx.strokeStyle = `hsla(${hue}, 100%, 50%, 1)`;
      uiCtx.lineWidth = 3;
      uiCtx.shadowBlur = 30;
      uiCtx.shadowColor = uiCtx.strokeStyle;
      
      uiCtx.beginPath();
      uiCtx.arc(echoPos.x, echoPos.y, 30 + Math.sin(time + echo) * 20, 0, Math.PI * 2);
      uiCtx.stroke();
      
      // Ligne reliant les échos
      if (echo > 0) {
        const prevPos = drawTrail[Math.max(0, drawTrail.length - Math.floor(lookback + 1))] || { x, y };
        uiCtx.beginPath();
        uiCtx.moveTo(prevPos.x, prevPos.y);
        uiCtx.lineTo(echoPos.x, echoPos.y);
        uiCtx.strokeStyle = `hsla(${hue}, 100%, 50%, ${decay * 0.4})`;
        uiCtx.stroke();
      }
      
      uiCtx.restore();
    }
    
    // Enregistrer la traînée
    drawTrail.push({ x, y, t: Date.now() });
    if (drawTrail.length > 200) drawTrail.shift();
  }

  // MAGIC MIRROR - Miroir interactif avec distortions
  if (false && activeMode === 2) {
    const time = Date.now() * 0.001;
    
    // Effet de distortion autour de la main
    for (let i = 0; i < 360; i += 20) {
      const angle = (i * Math.PI) / 180;
      const distance = 80 + Math.sin(time + i * 0.1) * 30;
      
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance;
      
      uiCtx.beginPath();
      uiCtx.arc(px, py, 4, 0, Math.PI * 2);
      const hue = (i + time * 100) % 360;
      uiCtx.fillStyle = `hsla(${hue}, 100%, 50%, 0.6)`;
      uiCtx.shadowBlur = 15;
      uiCtx.shadowColor = `hsla(${hue}, 100%, 50%, 0.8)`;
      uiCtx.fill();
    }
    
    // Cercles concentriques
    for (let r = 20; r < 150; r += 25) {
      uiCtx.beginPath();
      uiCtx.arc(x, y, r, 0, Math.PI * 2);
      const opacity = (1 - r / 150) * 0.5;
      uiCtx.strokeStyle = `rgba(0, 255, 136, ${opacity})`;
      uiCtx.lineWidth = 2;
      uiCtx.stroke();
    }
  }

  // SINGULARITÉ - Trou noir qui crée du chaos
  if (activeMode === 3) {
    const time = Date.now() * 0.001;
    
    // Événement d'horizon - anneau d'accrétion
    for (let ring = 1; ring <= 5; ring++) {
      const radius = ring * 40 + Math.sin(time + ring) * 15;
      const rotation = time * (6 - ring);
      
      uiCtx.save();
      uiCtx.translate(x, y);
      uiCtx.rotate(rotation);
      
      for (let i = 0; i < 32; i++) {
        const angle = (i / 32) * Math.PI * 2;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        
        const hue = (time * 150 + ring * 72 + i * 11.25) % 360;
        uiCtx.fillStyle = `hsla(${hue}, 100%, 50%, 0.9)`;
        uiCtx.shadowBlur = 40;
        uiCtx.shadowColor = uiCtx.fillStyle;
        
        uiCtx.beginPath();
        uiCtx.arc(px, py, 3 + Math.sin(time * 4 + i) * 2, 0, Math.PI * 2);
        uiCtx.fill();
      }
      uiCtx.restore();
    }
    
    // Cœur noir au centre
    const coreGradient = uiCtx.createRadialGradient(x, y, 0, x, y, 80);
    coreGradient.addColorStop(0, 'rgba(255, 50, 200, 0.9)');
    coreGradient.addColorStop(0.5, 'rgba(100, 20, 150, 0.5)');
    coreGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    
    uiCtx.fillStyle = coreGradient;
    uiCtx.beginPath();
    uiCtx.arc(x, y, 80, 0, Math.PI * 2);
    uiCtx.fill();
    
    // Canon à particules extrême
    for (let i = 0; i < 80; i++) {
      const angle = (i / 80) * Math.PI * 2 + Math.sin(time * 3) * 0.3;
      const speed = (Math.sin(time * 2 + i * 0.08) + 1.5) * 12;
      const hue = (time * 250 + i * 4.5) % 360;
      particles.push(new Particle(
        x, y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        180,
        `hsla(${hue}, 100%, 55%, 0.95)`
      ));
    }
  }

  // PARTICLE GUN - Canon à particules
  if (false && activeMode === 3) {
    if (pinch) {
      for (let i = 0; i < 20; i++) {
        const angle = Math.atan2(
          rightHand[0].y * HEIGHT - y,
          rightHand[0].x * WIDTH - x
        ) + (Math.random() - 0.5) * 0.5;
        const speed = Math.random() * 6 + 3;
        const hue = Math.random() * 360;
        
        particles.push(new Particle(
          x, y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          100,
          `hsla(${hue}, 100%, 60%, 0.9)`
        ));
      }
    }
    
    // Viseur
    uiCtx.strokeStyle = 'rgba(0, 255, 136, 0.5)';
    uiCtx.lineWidth = 2;
    uiCtx.beginPath();
    uiCtx.moveTo(x - 30, y);
    uiCtx.lineTo(x + 30, y);
    uiCtx.stroke();
    uiCtx.beginPath();
    uiCtx.moveTo(x, y - 30);
    uiCtx.lineTo(x, y + 30);
    uiCtx.stroke();
  }

  // GLITCH APOCALYPSE - Scanlines aveugles + DCT crash
  if (activeMode === 4) {
    const time = Date.now() * 0.001;
    const glitchAmount = Math.abs(Math.sin(time * 4)) * 100;
    
    // Scanlines massives
    for (let y_line = 0; y_line < HEIGHT; y_line += 8) {
      const offset = Math.sin(time * 10 + y_line * 0.05) * glitchAmount;
      drawCtx.globalCompositeOperation = 'lighten';
      drawCtx.fillStyle = `rgba(0, 255, 200, ${0.1 + Math.random() * 0.3})`;
      drawCtx.fillRect(offset, y_line, WIDTH, 6);
    }
    drawCtx.globalCompositeOperation = 'source-over';
    
    // Blocs de distortion qui tournent
    for (let block = 0; block < 12; block++) {
      const angle = (block / 12) * Math.PI * 2 + time * 2;
      const distance = 150 + Math.sin(time + block) * 80;
      
      const bx = x + Math.cos(angle) * distance;
      const by = y + Math.sin(angle) * distance;
      
      drawCtx.save();
      drawCtx.translate(bx, by);
      drawCtx.rotate(time * 5 + block);
      drawCtx.globalCompositeOperation = 'screen';
      
      const hue = (time * 180 + block * 30) % 360;
      const gradient = drawCtx.createLinearGradient(-40, -40, 40, 40);
      gradient.addColorStop(0, `hsla(${hue}, 100%, 50%, 0.8)`);
      gradient.addColorStop(1, `hsla(${hue + 180}, 100%, 50%, 0.2)`);
      
      drawCtx.fillStyle = gradient;
      drawCtx.fillRect(-40, -40, 80, 80);
      drawCtx.restore();
    }
    
    // Explosion de particules glitch
    for (let i = 0; i < 100; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 15 + 8;
      const hue = Math.random() * 360;
      particles.push(new Particle(
        x + (Math.random() - 0.5) * 100,
        y + (Math.random() - 0.5) * 100,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        120,
        `hsla(${hue}, 100%, ${50 + Math.random() * 40}, 0.95)`
      ));
    }
  }

  // SIGNATURE - Signer avec validation
  if (false && activeMode === 4) {
    if (pinch) {
      drawCtx.strokeStyle = '#ffffff';
      drawCtx.lineWidth = 4;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      
      if (lastPoint) {
        drawCtx.beginPath();
        drawCtx.moveTo(lastPoint.x, lastPoint.y);
        drawCtx.lineTo(x, y);
        drawCtx.stroke();
      }
      lastPoint = { x, y };
    } else {
      lastPoint = null;
    }
    
    // Zone de signature
    uiCtx.strokeStyle = 'rgba(0, 255, 136, 0.3)';
    uiCtx.lineWidth = 2;
    uiCtx.setLineDash([10, 10]);
    uiCtx.strokeRect(100, HEIGHT - 150, WIDTH - 200, 130);
    uiCtx.setLineDash([]);
    
    uiCtx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    uiCtx.font = '16px Arial';
    uiCtx.save();
    uiCtx.scale(-1, 1);
    uiCtx.fillText('SIGN HERE / SIGNER ICI', -(WIDTH / 2), HEIGHT - 80);
    uiCtx.restore();
  }

  // Détecte les gestes de la main
  function detectHandGesture(hand) {
    if (!hand || hand.length < 21) return null;
    
    const thumb = hand[4];
    const index = hand[8];
    const middle = hand[12];
    const ring = hand[16];
    const pinky = hand[20];
    const wrist = hand[0];
    
    // Calcul des extensions de doigts
    const thumbUp = thumb.y < index.y - 0.1;
    const indexUp = index.y < hand[6].y - 0.05;
    const middleUp = middle.y < hand[10].y - 0.05;
    const ringUp = ring.y < hand[14].y - 0.05;
    const pinkyUp = pinky.y < hand[18].y - 0.05;
    
    // ✌️ Peace / Victory
    if (indexUp && middleUp && !ringUp && !pinkyUp && !thumbUp) {
      return '✌️ PEACE';
    }
    
    // 🤘 Rock / Metal
    if (indexUp && pinkyUp && !middleUp && !ringUp) {
      return '🤘 ROCK';
    }
    
    // 👍 Thumbs up
    if (thumbUp && !indexUp && !middleUp && !ringUp && !pinkyUp) {
      return '👍 THUMBS UP';
    }
    
    // 👌 OK sign
    const thumbIndexDist = Math.sqrt(
      Math.pow(thumb.x - index.x, 2) + 
      Math.pow(thumb.y - index.y, 2)
    );
    if (thumbIndexDist < 0.05 && middleUp && ringUp && pinkyUp) {
      return '👌 OK';
    }
    
    // ✋ Open hand
    if (indexUp && middleUp && ringUp && pinkyUp && thumbUp) {
      return '✋ OPEN HAND';
    }
    
    // ✊ Fist
    if (!indexUp && !middleUp && !ringUp && !pinkyUp && !thumbUp) {
      return '✊ FIST';
    }
    
    // 🤙 Shaka / Call me
    if (thumbUp && pinkyUp && !indexUp && !middleUp && !ringUp) {
      return '🤙 SHAKA';
    }
    
    // 👆 Pointing up
    if (indexUp && !middleUp && !ringUp && !pinkyUp && !thumbUp) {
      return '☝️ POINT UP';
    }
    
    return null;
  }

  // INFINITÉ - Portal 3D tournoyant
  if (activeMode === 5) {
    const time = Date.now() * 0.0015;
    const depth = 20;
    
    // Portal en perspective
    for (let layer = depth; layer >= 0; layer--) {
      const scale = 1 - layer / depth;
      const rotation = time + layer * 0.2;
      
      uiCtx.save();
      uiCtx.translate(x, y);
      uiCtx.rotate(rotation);
      uiCtx.scale(scale, scale);
      
      const sides = 6 + Math.floor(layer / 4);
      const hue = (time * 100 + layer * 15) % 360;
      
      uiCtx.strokeStyle = `hsla(${hue}, 100%, 50%, ${(1 - layer / depth) * 0.8})`;
      uiCtx.lineWidth = 2;
      uiCtx.shadowBlur = 25;
      uiCtx.shadowColor = uiCtx.strokeStyle;
      
      uiCtx.beginPath();
      for (let i = 0; i < sides; i++) {
        const angle = (i / sides) * Math.PI * 2;
        const radius = 80 * Math.pow(1 - layer / depth, 1.5);
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        
        if (i === 0) uiCtx.moveTo(px, py);
        else uiCtx.lineTo(px, py);
      }
      uiCtx.closePath();
      uiCtx.stroke();
      
      uiCtx.restore();
    }
    
    // Emission de particules du centre
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2;
      const speed = (Math.sin(time * 4 + i * 0.1) + 1.5) * 10;
      const hue = (time * 180 + i * 6) % 360;
      particles.push(new Particle(
        x, y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        200,
        `hsla(${hue}, 100%, 50%, 0.9)`
      ));
    }
  }

  // CLEAR - Effacer le canvas en agitant la main
  if (false && activeMode === 5) {
    // Calculer la vélocité de la main
    if (lastHandPos) {
      const velocity = Math.sqrt(
        Math.pow(x - lastHandPos.x, 2) + Math.pow(y - lastHandPos.y, 2)
      );
      
      // Si mouvement rapide, effacer
      if (velocity > 10) {
        // Effacer avec un dégradé cool
        const gradient = drawCtx.createLinearGradient(0, 0, WIDTH, HEIGHT);
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0.05)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.1)');
        drawCtx.fillStyle = gradient;
        drawCtx.fillRect(0, 0, WIDTH, HEIGHT);
        
        // Effets visuels
        for (let i = 0; i < 15; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = velocity / 10;
          particles.push(new Particle(
            x, y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            50,
            'rgba(0, 255, 136, 0.3)'
          ));
        }
      }
    }
    lastHandPos = { x, y };
    
    // Afficher l'état
    uiCtx.fillStyle = 'rgba(0, 255, 136, 0.5)';
    uiCtx.font = 'bold 24px Arial';
    uiCtx.save();
    uiCtx.scale(-1, 1);
    uiCtx.fillText('SHAKE TO CLEAR', -(WIDTH / 2), 50);
    uiCtx.restore();
  }

  // Update et draw des particules
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.update();
    p.draw(uiCtx);
  });

  // Update HUD
  const modeText = document.getElementById('modeText');
  if (modeText) modeText.textContent = MODES[activeMode].toUpperCase();
});

// ================= CAMERA =================
new Camera(video, {
  width: WIDTH,
  height: HEIGHT,
  onFrame: async () => {
    await hands.send({ image: video });
  }
}).start();
