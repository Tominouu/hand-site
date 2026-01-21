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
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],         // Pouce
  [0, 5], [5, 6], [6, 7], [7, 8],         // Index
  [0, 9], [9, 10], [10, 11], [11, 12],    // Majeur
  [0, 13], [13, 14], [14, 15], [15, 16],  // Annulaire
  [0, 17], [17, 18], [18, 19], [19, 20],  // Auriculaire
  [5, 9], [9, 13], [13, 17]                // Paume
];

const BODY_CONNECTIONS = [
  // Tête
  [0, 1], [0, 2], [1, 3], [2, 4],
  // Torse
  [5, 6], [5, 7], [7, 9], [6, 8], [8, 10],
  // Bras droit
  [5, 11], [11, 13], [13, 15], [15, 17], [15, 19], [15, 21],
  // Bras gauche
  [6, 12], [12, 14], [14, 16], [16, 18], [16, 20], [16, 22],
  // Hanches et jambes
  [11, 23], [12, 24], [23, 25], [25, 27], [27, 29], [27, 31],
  [24, 26], [26, 28], [28, 30], [28, 32]
];

// ================= DÉTECTION DE GESTES =================
function detectHandGesture(hand) {
  if (!hand || hand.length < 21) return null;
  
  const thumb = hand[4];
  const thumbTip = hand[4];
  const thumbIP = hand[3];
  const thumbMCP = hand[2];
  
  const index = hand[8];
  const indexDIP = hand[7];
  const indexPIP = hand[6];
  const indexMCP = hand[5];
  
  const middle = hand[12];
  const middleDIP = hand[11];
  const middlePIP = hand[10];
  const middleMCP = hand[9];
  
  const ring = hand[16];
  const ringDIP = hand[15];
  const ringPIP = hand[14];
  const ringMCP = hand[13];
  
  const pinky = hand[20];
  const pinkyDIP = hand[19];
  const pinkyPIP = hand[18];
  const pinkyMCP = hand[17];
  
  const wrist = hand[0];
  
  // Calcul des extensions de doigts (plus précis)
  const thumbUp = thumbTip.y < thumbIP.y && thumbIP.y < thumbMCP.y;
  const indexUp = index.y < indexPIP.y - 0.05;
  const middleUp = middle.y < middlePIP.y - 0.05;
  const ringUp = ring.y < ringPIP.y - 0.05;
  const pinkyUp = pinky.y < pinkyPIP.y - 0.05;
  
  // Distances pour gestes précis
  const thumbIndexDist = Math.sqrt(
    Math.pow(thumbTip.x - index.x, 2) + 
    Math.pow(thumbTip.y - index.y, 2)
  );
  
  const thumbMiddleDist = Math.sqrt(
    Math.pow(thumbTip.x - middle.x, 2) + 
    Math.pow(thumbTip.y - middle.y, 2)
  );
  
  // 👍 Thumbs up
  if (thumbUp && !indexUp && !middleUp && !ringUp && !pinkyUp) {
    return '👍 THUMBS UP';
  }
  
  // 👎 Thumbs down
  if (!thumbUp && thumbTip.y > thumbMCP.y && !indexUp && !middleUp && !ringUp && !pinkyUp) {
    return '👎 THUMBS DOWN';
  }
  
  // ✌️ Peace / Victory
  if (indexUp && middleUp && !ringUp && !pinkyUp) {
    return '✌️ PEACE';
  }
  
  // 🤘 Rock / Metal / Devil horns
  if (indexUp && pinkyUp && !middleUp && !ringUp) {
    return '🤘 ROCK';
  }
  
  // 👌 OK sign
  if (thumbIndexDist < 0.05 && middleUp && ringUp && pinkyUp) {
    return '👌 OK';
  }
  
  // 🤌 Pinched fingers (Italian gesture)
  if (thumbIndexDist < 0.06 && thumbMiddleDist < 0.06 && !ringUp && !pinkyUp) {
    return '🤌 PINCHED';
  }
  
  // ✋ Open hand / Stop
  if (indexUp && middleUp && ringUp && pinkyUp && thumbUp) {
    return '✋ STOP';
  }
  
  // ✊ Fist / Power
  if (!indexUp && !middleUp && !ringUp && !pinkyUp && !thumbUp) {
    return '✊ FIST';
  }
  
  // 🤙 Shaka / Call me / Hang loose
  if (thumbUp && pinkyUp && !indexUp && !middleUp && !ringUp) {
    return '🤙 SHAKA';
  }
  
  // ☝️ Pointing up / Number 1
  if (indexUp && !middleUp && !ringUp && !pinkyUp && !thumbUp) {
    return '☝️ ONE';
  }
  
  // ✌️ Two fingers
  if (indexUp && middleUp && !ringUp && !pinkyUp && !thumbUp) {
    return '✌️ TWO';
  }
  
  // 🤟 I Love You (ASL)
  if (thumbUp && indexUp && pinkyUp && !middleUp && !ringUp) {
    return '🤟 I LOVE YOU';
  }
  
  // 🖖 Vulcan salute (Spock)
  if (indexUp && middleUp && ringUp && pinkyUp) {
    const indexMiddleGap = Math.abs(index.x - middle.x);
    const ringPinkyGap = Math.abs(ring.x - pinky.x);
    if (indexMiddleGap < 0.03 && ringPinkyGap < 0.03) {
      return '🖖 VULCAN';
    }
  }
  
  // 🤞 Fingers crossed
  if (indexUp && middleUp && !ringUp && !pinkyUp) {
    const crossDist = Math.abs(index.x - middle.x);
    if (crossDist < 0.04) {
      return '🤞 CROSSED';
    }
  }
  
  // 🖐️ Hand with fingers splayed (5)
  if (indexUp && middleUp && ringUp && pinkyUp && thumbUp) {
    const spread = Math.abs(index.x - pinky.x);
    if (spread > 0.15) {
      return '🖐️ FIVE';
    }
  }
  
  // 👊 Fist bump
  if (!indexUp && !middleUp && !ringUp && !pinkyUp && !thumbUp) {
    const fistZ = hand[9].z; // Check if facing forward
    if (fistZ && fistZ < -0.05) {
      return '👊 FIST BUMP';
    }
  }
  
  // 🫰 Hand with index finger and thumb crossed (snap)
  if (thumbIndexDist < 0.04 && !middleUp && !ringUp && !pinkyUp) {
    return '🫰 SNAP';
  }
  
  // 🤏 Pinching hand
  if (thumbIndexDist < 0.03 && !middleUp && !ringUp && !pinkyUp) {
    return '🤏 PINCH';
  }
  
  // 🫱 Rightwards hand
  if (indexUp && middleUp && ringUp && pinkyUp) {
    const palmAngle = Math.atan2(middle.y - wrist.y, middle.x - wrist.x);
    if (Math.abs(palmAngle) < 0.5) {
      return '🫱 RIGHT HAND';
    }
  }
  
  // 🫲 Leftwards hand
  if (indexUp && middleUp && ringUp && pinkyUp) {
    const palmAngle = Math.atan2(middle.y - wrist.y, middle.x - wrist.x);
    if (Math.abs(palmAngle - Math.PI) < 0.5) {
      return '🫲 LEFT HAND';
    }
  }
  
  // 👋 Waving hand
  if (indexUp && middleUp && ringUp && pinkyUp && thumbUp) {
    return '👋 WAVE';
  }
  
  // 🫴 Palm up hand
  if (indexUp && middleUp && ringUp && pinkyUp) {
    if (middle.y > wrist.y + 0.1) {
      return '🫴 PALM UP';
    }
  }
  
  // 🫳 Palm down hand  
  if (indexUp && middleUp && ringUp && pinkyUp) {
    if (middle.y < wrist.y - 0.1) {
      return '🫳 PALM DOWN';
    }
  }
  
  // 3️⃣ Three fingers
  if (indexUp && middleUp && ringUp && !pinkyUp && !thumbUp) {
    return '3️⃣ THREE';
  }
  
  // 4️⃣ Four fingers
  if (indexUp && middleUp && ringUp && pinkyUp && !thumbUp) {
    return '4️⃣ FOUR';
  }
  
  return null;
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

const pose = new Pose({
  locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/pose@0.5/${f}`
});

pose.setOptions({
  modelComplexity: 1,
  smoothLandmarks: true,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7
});

console.log('Pose initialisée');

// ================= STATE =================
let bodyLandmarks = null;
let handResults = null;
let poseReady = false;

pose.onResults(results => {
  if (results && results.poseLandmarks) {
    bodyLandmarks = results.poseLandmarks;
    console.log('✓ Pose détectée :', bodyLandmarks.length, 'landmarks');
    drawFrame();
  } else {
    console.log('Pose résultats vides');
  }
});

hands.onResults(results => {
  if (results && results.multiHandLandmarks) {
    handResults = results;
    console.log('✓ Mains détectées :', results.multiHandLandmarks.length, 'mains');
    drawFrame();
  }
});

// ================= RENDER LOOP =================
function drawFrame() {
  // Clear canvas complètement
  uiCtx.fillStyle = 'rgba(0, 0, 0, 0)';
  uiCtx.clearRect(0, 0, WIDTH, HEIGHT);
  
  // ================= DESSINER L'ARMURE (CORPS) =================
  if (bodyLandmarks && bodyLandmarks.length > 0) {
    console.log('Rendu armure avec', bodyLandmarks.length, 'landmarks');
    const body = bodyLandmarks;
    
    // Dessiner les os du corps (ARMURE STYLE)
    BODY_CONNECTIONS.forEach(([start, end]) => {
      if (!body[start] || !body[end]) return;
      
      const p1 = body[start];
      const p2 = body[end];
      
      // Pas de mirroring ici - le canvas le fait
      const x1 = p1.x * WIDTH;
      const y1 = p1.y * HEIGHT;
      const x2 = p2.x * WIDTH;
      const y2 = p2.y * HEIGHT;
      
      console.log(`Trait de (${x1}, ${y1}) à (${x2}, ${y2})`);
      
      // Trait blanc brillant
      uiCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      uiCtx.lineWidth = 12;
      uiCtx.lineCap = 'round';
      uiCtx.lineJoin = 'round';
      uiCtx.shadowBlur = 20;
      uiCtx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      
      uiCtx.beginPath();
      uiCtx.moveTo(x1, y1);
      uiCtx.lineTo(x2, y2);
      uiCtx.stroke();
    });
    
    // Dessiner les articulations du corps (ÉPAULETTES ET ARTICULATIONS)
    body.forEach((landmark, i) => {
      const x = landmark.x * WIDTH;
      const y = landmark.y * HEIGHT;
      
      // Épaules et hanches plus grosses (armure importante)
      const size = (i === 11 || i === 12 || i === 23 || i === 24) ? 18 : 12;
      
      // Cercle blanc intérieur
      uiCtx.fillStyle = 'rgba(255, 255, 255, 1)';
      uiCtx.shadowBlur = 15;
      uiCtx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      
      uiCtx.beginPath();
      uiCtx.arc(x, y, size, 0, Math.PI * 2);
      uiCtx.fill();
      
      // Bordure noire épaisse pour effet blindé
      uiCtx.strokeStyle = 'rgba(0, 0, 0, 0.95)';
      uiCtx.lineWidth = 3;
      uiCtx.shadowBlur = 0;
      uiCtx.stroke();
      
      // Mini cercle gris au centre pour profondeur
      uiCtx.fillStyle = 'rgba(100, 100, 100, 0.8)';
      uiCtx.beginPath();
      uiCtx.arc(x, y, size * 0.3, 0, Math.PI * 2);
      uiCtx.fill();
    });
  } else {
    console.log('Pas de bodyLandmarks');}
  
  // ================= DESSINER LES MAINS =================
  if (handResults && handResults.multiHandLandmarks && handResults.multiHandLandmarks.length > 0) {
    console.log('Rendu mains avec', handResults.multiHandLandmarks.length, 'mains');
    document.getElementById('handCount').textContent = handResults.multiHandLandmarks.length;
    
    handResults.multiHandLandmarks.forEach((hand, handIndex) => {
      // ================= DESSINER LES OS DES MAINS =================
      HAND_CONNECTIONS.forEach(([start, end]) => {
        const p1 = hand[start];
        const p2 = hand[end];
        
        const x1 = p1.x * WIDTH;
        const y1 = p1.y * HEIGHT;
        const x2 = p2.x * WIDTH;
        const y2 = p2.y * HEIGHT;
        
        uiCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        uiCtx.lineWidth = 8;
        uiCtx.lineCap = 'round';
        uiCtx.lineJoin = 'round';
        uiCtx.shadowBlur = 12;
        uiCtx.shadowColor = 'rgba(0, 0, 0, 0.7)';
        
        uiCtx.beginPath();
        uiCtx.moveTo(x1, y1);
        uiCtx.lineTo(x2, y2);
        uiCtx.stroke();
      });
      uiCtx.shadowBlur = 0;
      
      // ================= DESSINER LES ARTICULATIONS DES MAINS =================
      hand.forEach((landmark, i) => {
        const lx = landmark.x * WIDTH;
        const ly = landmark.y * HEIGHT;
        
        const size = (i === 0) ? 14 : 8;
        
        uiCtx.fillStyle = 'rgba(255, 255, 255, 1)';
        uiCtx.shadowBlur = 10;
        uiCtx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        uiCtx.beginPath();
        uiCtx.arc(lx, ly, size, 0, Math.PI * 2);
        uiCtx.fill();
        
        uiCtx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
        uiCtx.lineWidth = 2;
        uiCtx.shadowBlur = 0;
        uiCtx.stroke();
      });
      
      // ================= DÉTECTION ET AFFICHAGE DE GESTES =================
      const gesture = detectHandGesture(hand);
      if (gesture) {
        const size = 70;
        uiCtx.font = `bold ${size}px Arial`;
        uiCtx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        uiCtx.shadowBlur = 10;
        uiCtx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        uiCtx.textAlign = 'center';
        uiCtx.save();
        uiCtx.scale(-1, 1);
        uiCtx.fillText(gesture, -(WIDTH / 2), HEIGHT / 2 + handIndex * 100);
        uiCtx.restore();
        uiCtx.shadowBlur = 0;
      }
    });
  } else {
    document.getElementById('handCount').textContent = '0';
  }
  
  // Update HUD
  const modeText = document.getElementById('modeText');
  if (modeText) modeText.textContent = 'ARMURE ACTIVÉE';
}

// Lance la caméra
console.log('Démarrage de la caméra...');
new Camera(video, {
  width: WIDTH,
  height: HEIGHT,
  onFrame: async () => {
    try {
      await hands.send({ image: video });
      await pose.send({ image: video });
    } catch (e) {
      console.error('Erreur MediaPipe :', e);
    }
  }
}).start();

console.log('Caméra lancée');
