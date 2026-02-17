const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// UI
const circlesSlider = document.getElementById("circlesSlider");
const circlesValue = document.getElementById("circlesValue");
const collisionTableBody = document.getElementById("collisionTableBody");

// =================== TAMAÑO CANVAS (como código 1: /2) ===================
let window_height = window.innerHeight / 2;
let window_width  = window.innerWidth  / 2;

canvas.height = window_height;
canvas.width  = window_width;
canvas.style.background = "#eaf6ff"; // azul claro
// ========================================================================

// =================== CONFIG ===================
let N = Number(circlesSlider?.value ?? 12); // controlado por slider
const CONNECT_DISTANCE = 220;
const RESTITUTION = 1;
// =============================================

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

class Circle {
  constructor(id, x, y, radius, color, text, speed) {
    this.id = id;           // id numérico
    this.hits = 0;          // contador de choques

    this.posX = x;
    this.posY = y;
    this.radius = radius;

    this.baseColor = color;
    this.color = color;

    this.text = text;

    const angle = Math.random() * Math.PI * 2;
    this.dx = Math.cos(angle) * speed;
    this.dy = Math.sin(angle) * speed;

    this.mass = radius * radius;
    this.isColliding = false;
  }

  draw(context) {
    context.beginPath();

    context.strokeStyle = this.color;
    context.lineWidth = 2;
    context.arc(this.posX, this.posY, this.radius, 0, Math.PI * 2);
    context.stroke();

    context.fillStyle = "#111";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "18px Arial";
    context.fillText(this.text, this.posX, this.posY);

    context.closePath();
  }

  update() {
    this.posX += this.dx;
    this.posY += this.dy;

    if (this.posX + this.radius > window_width) {
      this.posX = window_width - this.radius;
      this.dx *= -1;
    }
    if (this.posX - this.radius < 0) {
      this.posX = this.radius;
      this.dx *= -1;
    }
    if (this.posY + this.radius > window_height) {
      this.posY = window_height - this.radius;
      this.dy *= -1;
    }
    if (this.posY - this.radius < 0) {
      this.posY = this.radius;
      this.dy *= -1;
    }
  }
}

function distance(a, b) {
  const dx = a.posX - b.posX;
  const dy = a.posY - b.posY;
  return Math.sqrt(dx * dx + dy * dy);
}

function resolveCollision(a, b) {
  let dx = b.posX - a.posX;
  let dy = b.posY - a.posY;
  let dist = Math.sqrt(dx * dx + dy * dy);

  if (dist === 0) dist = 0.0001;

  const minDist = a.radius + b.radius;

  const nx = dx / dist;
  const ny = dy / dist;

  if (dist < minDist) {
    const overlap = minDist - dist;
    const totalMass = a.mass + b.mass;

    const moveA = overlap * (b.mass / totalMass);
    const moveB = overlap * (a.mass / totalMass);

    a.posX -= nx * moveA;
    a.posY -= ny * moveA;
    b.posX += nx * moveB;
    b.posY += ny * moveB;
  }

  const rvx = b.dx - a.dx;
  const rvy = b.dy - a.dy;
  const velAlongNormal = rvx * nx + rvy * ny;

  if (velAlongNormal > 0) return;

  const e = RESTITUTION;
  const j = -(1 + e) * velAlongNormal / (1 / a.mass + 1 / b.mass);

  const impulseX = j * nx;
  const impulseY = j * ny;

  a.dx -= impulseX / a.mass;
  a.dy -= impulseY / a.mass;
  b.dx += impulseX / b.mass;
  b.dy += impulseY / b.mass;
}

function drawConnections(circles) {
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const d = distance(circles[i], circles[j]);
      if (d <= CONNECT_DISTANCE) {
        const alpha = 1 - d / CONNECT_DISTANCE;

        ctx.beginPath();
        ctx.strokeStyle = `rgba(0,0,0,${alpha * 0.35})`;
        ctx.lineWidth = 1;
        ctx.moveTo(circles[i].posX, circles[i].posY);
        ctx.lineTo(circles[j].posX, circles[j].posY);
        ctx.stroke();
        ctx.closePath();
      }
    }
  }
}

// =================== CÍRCULOS + UI TABLA ===================
let circles = [];
let lastFrameUpdatedTable = 0;

function buildCollisionTable() {
  collisionTableBody.innerHTML = "";
  for (const c of circles) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="mono">#${c.text}</td>
      <td class="mono" id="hit-${c.id}">${c.hits}</td>
    `;
    collisionTableBody.appendChild(tr);
  }
}

function updateCollisionTableFast() {
  // actualiza solo el número para no re-renderizar toda la tabla
  for (const c of circles) {
    const cell = document.getElementById(`hit-${c.id}`);
    if (cell) cell.textContent = c.hits;
  }
}

function createCircles(count) {
  circles = [];
  for (let i = 0; i < count; i++) {
    const r = rand(20, 60);
    const x = rand(r, window_width - r);
    const y = rand(r, window_height - r);
    const speed = rand(1.5, 4);

    circles.push(new Circle(i, x, y, r, "blue", String(i + 1), speed));
  }
  buildCollisionTable();
}
// ============================================================

// Inicial
circlesValue.textContent = N;
createCircles(N);

// Slider -> regenerar
circlesSlider.addEventListener("input", () => {
  N = Number(circlesSlider.value);
  circlesValue.textContent = N;
  createCircles(N);
});

function animate(timestamp = 0) {
  requestAnimationFrame(animate);
  ctx.clearRect(0, 0, window_width, window_height);

  for (const c of circles) {
    c.isColliding = false;
    c.color = c.baseColor;
  }

  // colisiones + contador
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const a = circles[i];
      const b = circles[j];

      const d = distance(a, b);
      const minDist = a.radius + b.radius;

      if (d <= minDist) {
        // marca colisión
        a.isColliding = true;
        b.isColliding = true;

        // ✅ contar choque (uno por círculo por evento)
        a.hits += 1;
        b.hits += 1;

        resolveCollision(a, b);
      }
    }
  }

  for (const c of circles) {
    if (c.isColliding) c.color = "red";
  }

  drawConnections(circles);

  for (const c of circles) {
    c.update();
    c.draw(ctx);
  }

  // Actualizar tabla ~10 veces por segundo (más ligero)
  if (timestamp - lastFrameUpdatedTable > 100) {
    updateCollisionTableFast();
    lastFrameUpdatedTable = timestamp;
  }
}

animate();

// Resize (manteniendo /2)
window.addEventListener("resize", () => {
  window_height = window.innerHeight / 2;
  window_width = window.innerWidth / 2;
  canvas.height = window_height;
  canvas.width = window_width;
});
