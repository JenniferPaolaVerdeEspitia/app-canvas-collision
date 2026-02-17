const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Pantalla completa
let window_height = window.innerHeight;
let window_width = window.innerWidth;

canvas.height = window_height;
canvas.width = window_width;

canvas.style.background = "#ff8";

// =================== CONFIG ===================
const N = 12;
const CONNECT_DISTANCE = 220;
const RESTITUTION = 1; // 1 = rebote “perfecto”, 0.9/0.8 = más suave
// =============================================

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

class Circle {
  constructor(x, y, radius, color, text, speed) {
    this.posX = x;
    this.posY = y;
    this.radius = radius;

    this.baseColor = color;
    this.color = color;

    this.text = text;

    // velocidad inicial aleatoria
    const angle = Math.random() * Math.PI * 2;
    this.dx = Math.cos(angle) * speed;
    this.dy = Math.sin(angle) * speed;

    // masa (proporcional al área aprox)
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
    // Mover
    this.posX += this.dx;
    this.posY += this.dy;

    // Rebote con paredes (después de mover)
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

// ✅ Rebote elástico + separación (borde con borde)
function resolveCollision(a, b) {
  let dx = b.posX - a.posX;
  let dy = b.posY - a.posY;
  let dist = Math.sqrt(dx * dx + dy * dy);

  if (dist === 0) dist = 0.0001;

  const minDist = a.radius + b.radius;

  // Normal de colisión
  const nx = dx / dist;
  const ny = dy / dist;

  // 1) Separar si están encimados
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

  // 2) Impulso de rebote
  // ✅ IMPORTANTE: velocidad relativa correcta: vB - vA
  const rvx = b.dx - a.dx;
  const rvy = b.dy - a.dy;

  const velAlongNormal = rvx * nx + rvy * ny;

  // Si ya se están separando, no aplicar rebote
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

// Crear N círculos
const circles = [];
for (let i = 0; i < N; i++) {
  const r = rand(20, 60);
  const x = rand(r, window_width - r);
  const y = rand(r, window_height - r);
  const speed = rand(1.5, 4);

  circles.push(new Circle(x, y, r, "blue", String(i + 1), speed));
}

function animate() {
  requestAnimationFrame(animate);
  ctx.clearRect(0, 0, window_width, window_height);

  // Reset color
  for (const c of circles) {
    c.isColliding = false;
    c.color = c.baseColor;
  }

  // 1) Resolver colisiones (ANTES de dibujar)
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const a = circles[i];
      const b = circles[j];

      const d = distance(a, b);
      const minDist = a.radius + b.radius;

      if (d <= minDist) {
        a.isColliding = true;
        b.isColliding = true;
        resolveCollision(a, b);
      }
    }
  }

  // Color si colisiona
  for (const c of circles) {
    if (c.isColliding) c.color = "red";
  }

  // Conexiones
  drawConnections(circles);

  // 2) Actualizar movimiento + dibujar
  for (const c of circles) {
    c.update();
    c.draw(ctx);
  }
}

animate();

// Resize
window.addEventListener("resize", () => {
  window_height = window.innerHeight;
  window_width = window.innerWidth;
  canvas.height = window_height;
  canvas.width = window_width;
});
