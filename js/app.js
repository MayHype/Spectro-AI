/* ═══════════════════════════════════════════════════════
   PARTICLE SYSTEM — Google Antigravity style
═══════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

// -- Particles
(function () {
  const canvas = document.getElementById('particleCanvas');
  if(!canvas) return;
  const ctx    = canvas.getContext('2d');

  const PALETTE = [
    '#4285F4','#4285F4','#4285F4','#4285F4','#4285F4','#4285F4',
    '#5A9CF5','#2C6FD9',
    '#EA4335','#EA4335',
    '#FBBC04','#F29900',
    '#34A853',
  ];

  const TOTAL  = 220;
  const RANGE  = 380;
  let W, H;

  const cursor  = { x: -9999, y: -9999 };
  const curVel  = { x: 0, y: 0 };
  let   prevPos = { x: 0, y: 0 };

  class Dot {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * (W || window.innerWidth);
      this.y = Math.random() * (H || window.innerHeight);
      this.baseVx = (Math.random() - 0.5) * 0.18;
      this.baseVy = (Math.random() - 0.5) * 0.18;
      this.vx = this.baseVx;
      this.vy = this.baseVy;
      this.color      = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      this.size       = 1.4 + Math.random() * 1.8;
      this.opacity    = 0.38 + Math.random() * 0.52;
      this.sensitivity = 0.3 + Math.random() * 0.7;
      this.friction    = 0.90 + Math.random() * 0.06;
    }
    update() {
      const dx   = cursor.x - this.x;
      const dy   = cursor.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      if (dist < RANGE && cursor.x > 0) {
        const falloff  = (RANGE - dist) / RANGE;
        const strength = falloff * this.sensitivity;
        this.vx += curVel.x * strength * 0.10;
        this.vy += curVel.y * strength * 0.10;
        this.vx += (dx / dist) * strength * 0.03;
        this.vy += (dy / dist) * strength * 0.03;
      }
      this.vx = this.vx * this.friction + this.baseVx * (1 - this.friction);
      this.vy = this.vy * this.friction + this.baseVy * (1 - this.friction);

      const spd = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
      const MAX = 5.5;
      if (spd > MAX) { this.vx = (this.vx / spd) * MAX; this.vy = (this.vy / spd) * MAX; }

      this.x += this.vx;
      this.y += this.vy;

      const pad = 20;
      if (this.x < -pad) this.x = W + pad;
      if (this.x > W+pad) this.x = -pad;
      if (this.y < -pad) this.y = H + pad;
      if (this.y > H+pad) this.y = -pad;
    }
    draw() {
      const spd = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
      const len   = 2 + Math.min(spd * 2.8, 12);
      const angle = Math.atan2(this.vy, this.vx);
      const x1 = this.x - Math.cos(angle) * len * 0.5;
      const y1 = this.y - Math.sin(angle) * len * 0.5;
      const x2 = this.x + Math.cos(angle) * len * 0.5;
      const y2 = this.y + Math.sin(angle) * len * 0.5;

      ctx.save();
      ctx.globalAlpha  = this.opacity;
      ctx.strokeStyle  = this.color;
      ctx.lineWidth    = this.size;
      ctx.lineCap      = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  let dots = [];
  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  function init() {
    resize();
    dots = Array.from({ length: TOTAL }, () => new Dot());
    prevPos.x = W / 2;
    prevPos.y = H / 2;
  }
  function loop() {
    ctx.clearRect(0, 0, W, H);
    dots.forEach(d => { d.update(); d.draw(); });
    curVel.x *= 0.82;
    curVel.y *= 0.82;
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', e => {
    curVel.x = e.clientX - prevPos.x;
    curVel.y = e.clientY - prevPos.y;
    prevPos.x = e.clientX;
    prevPos.y = e.clientY;
    cursor.x  = e.clientX;
    cursor.y  = e.clientY;
  });
  window.addEventListener('mouseleave', () => {
    cursor.x = -9999;
    cursor.y = -9999;
    curVel.x = 0;
    curVel.y = 0;
  });

  init();
  loop();
})();


/* ═══════════════════════════════════════════════════════
   APP LOGIC
═══════════════════════════════════════════════════════ */
const STYLE_OPTIONS  = ["Photorealistic","Illustration","Oil Painting","Cinematic","Minimal"];
const CARD_GRADIENTS = [
  "linear-gradient(135deg,#c5d5e8,#d8e8f0)",
  "linear-gradient(135deg,#e8d5c5,#f0e8d8)",
  "linear-gradient(135deg,#d5e8c5,#e8f0d8)",
  "linear-gradient(135deg,#e8c5d5,#f0d8e8)",
];
const PHASES = ["Interpreting prompt…","Composing scene…","Rendering details…","Finalizing…"];

let selectedStyle = "Photorealistic";
let status = "idle";
let history = [
  { id:1, prompt:"Foggy forest at dawn, soft diffused light" },
  { id:2, prompt:"Abstract geometric shapes, warm palette" },
  { id:3, prompt:"Coastal cliffside cottage, illustration style" },
  { id:4, prompt:"Portrait of a traveler, cinematic grain" },
];

buildPills();
renderHistory();

// EVENT LISTENERS — Separation of Concerns (no inline JS in HTML)
document.getElementById("promptInput").addEventListener('input', onPromptInput);
document.getElementById("generateBtn").addEventListener('click', handleGenerate);
document.getElementById("clearBtn").addEventListener('click', handleClear);
document.getElementById("clearHistoryBtn").addEventListener('click', clearHistory);


function buildPills() {
  const c = document.getElementById("pillsContainer");
  c.innerHTML = "";
  STYLE_OPTIONS.forEach(s => {
    const b = document.createElement("button");
    b.className = "pill" + (s === selectedStyle ? " active" : "");
    b.textContent = s;
    b.onclick = () => { selectedStyle = s; buildPills(); };
    c.appendChild(b);
  });
}

function onPromptInput() {
  const v = document.getElementById("promptInput").value;
  document.getElementById("charCount").textContent = v.length + " / 400";
  document.getElementById("generateBtn").disabled = !v.trim() || status === "loading";
}

function handleGenerate() {
  const prompt = document.getElementById("promptInput").value.trim();
  if (!prompt || status === "loading") return;
  status = "loading"; updateUI();
  let pct = 0;
  document.getElementById("loadingLabel").textContent = PHASES[0];
  document.getElementById("loadingPct").textContent   = "0%";
  document.getElementById("progressFill").style.width = "0%";
  const iv = setInterval(() => {
    pct += Math.floor(Math.random() * 12) + 5;
    if (pct >= 100) {
      pct = 100; clearInterval(iv);
      setTimeout(() => {
        status = "done"; updateUI();
        history = [{ id: Date.now(), prompt }, ...history.filter(h => h.prompt !== prompt)].slice(0, 8);
        renderHistory();
      }, 300);
    }
    document.getElementById("loadingPct").textContent   = pct + "%";
    document.getElementById("progressFill").style.width = pct + "%";
    document.getElementById("loadingLabel").textContent = PHASES[Math.min(Math.floor(pct / 26), 3)];
  }, 180);
}

function updateUI() {
  // Use classList and our .hidden utility instead of inline styles
  document.getElementById("emptyState").classList.toggle("hidden",   status !== "idle");
  document.getElementById("loadingState").classList.toggle("visible", status === "loading");
  document.getElementById("resultState").classList.toggle("visible",  status === "done");
  document.getElementById("imgActions").classList.toggle("visible",   status === "done");
  
  // Style extraction
  document.getElementById("clearBtn").classList.toggle("hidden", status === "idle");
  
  document.getElementById("generateBtn").disabled =
    status === "loading" || !document.getElementById("promptInput").value.trim();
  document.getElementById("generateLabel").textContent =
    status === "loading" ? "Generating…" : "Generate image";
}

function handleClear() { status = "idle"; updateUI(); }

function renderHistory() {
  const grid = document.getElementById("historyGrid");
  const sec  = document.getElementById("historySection");
  
  if (!history.length) { 
    sec.classList.add("hidden"); 
    return; 
  }
  
  sec.classList.remove("hidden"); 
  grid.innerHTML = "";
  
  history.forEach((item, i) => {
    const card = document.createElement("button");
    card.className = "history-card";
    card.onclick = () => {
      document.getElementById("promptInput").value = item.prompt;
      onPromptInput(); status = "idle"; updateUI();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    
    const thumb = document.createElement("div");
    thumb.className = "history-thumb";
    // We can conditionally add classes, but for unique dynamic backgrounds, inline is OK (standard DOM rendering)
    thumb.style.background = CARD_GRADIENTS[i % 4];
    
    const lbl = document.createElement("p");
    lbl.className = "history-prompt"; 
    lbl.textContent = item.prompt;
    
    card.appendChild(thumb); 
    card.appendChild(lbl);
    grid.appendChild(card);
  });
}

function clearHistory() { history = []; renderHistory(); }

}); // End of DOMContentLoaded
