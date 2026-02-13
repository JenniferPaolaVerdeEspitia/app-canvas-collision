const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

// Pantalla completa
const window_height = window.innerHeight;
const window_width = window.innerWidth;

canvas.height = window_height;
canvas.width = window_width;
canvas.style.background = "#ff8"; // (si quieres lo cambiamos por azul claro)

// =================== CONFIG ===================
const N = 12; // 👈 número de círculos
const CONNECT_DISTANCE = 220; // 👈 distancia máxima para conectar con línea
// ==============================================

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
    this.speed = speed;

    // Dirección aleatoria para que no todos vayan igual
    this.dx = (Math.random() < 0.5 ? -1 : 1) * this.speed;
    this.dy = (Math.random() < 0.5 ? -1 : 1) * this.speed;

    this.isColliding = false; // bandera colisión
  }

  draw(context) {
    context.beginPath();

    context.strokeStyle = this.color;
    context.lineWidth = 2;
    context.arc(this.posX, this.posY, this.radius, 0, Math.PI * 2, false);
    context.stroke();

    // Texto al centro
    context.fillStyle = "#111";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "18px Arial";
    context.fillText(this.text, this.posX, this.posY);

    context.closePath();
  }

  update() {
    // Rebote con paredes
    if (this.posX + this.radius > window_width) this.dx = -Math.abs(this.dx);
    if (this.posX - this.radius < 0) this.dx = Math.abs(this.dx);
    if (this.posY + this.radius > window_height) this.dy = -Math.abs(this.dy);
    if (this.posY - this.radius < 0) this.dy = Math.abs(this.dy);

    this.posX += this.dx;
    this.posY += this.dy;
  }
}

// Detecta colisión círculo-círculo
function circlesCollide(c1, c2) {
  const dx = c1.posX - c2.posX;
  const dy = c1.posY - c2.posY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  return distance <= (c1.radius + c2.radius);
}

// Distancia entre centros
function dist(c1, c2) {
  const dx = c1.posX - c2.posX;
  const dy = c1.posY - c2.posY;
  return Math.sqrt(dx * dx + dy * dy);
}

// Crear N círculos (sin preocuparse tanto por superposición inicial)
const circles = [];
for (let i = 0; i < N; i++) {
  const radius = rand(20, 60);
  const x = rand(radius, window_width - radius);
  const y = rand(radius, window_height - radius);
  const speed = rand(1.5, 4);

  circles.push(new Circle(x, y, radius, "blue", String(i + 1), speed));
}

function drawConnections() {
  // Líneas entre círculos cercanos
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const d = dist(circles[i], circles[j]);
      if (d <= CONNECT_DISTANCE) {
        // Opacidad según cercanía (más cerca = más visible)
        const alpha = 1 - d / CONNECT_DISTANCE;

        ctx.beginPath();
        ctx.strokeStyle = `rgba(0, 0, 0, ${alpha * 0.35})`;
        ctx.lineWidth = 1;
        ctx.moveTo(circles[i].posX, circles[i].posY);
        ctx.lineTo(circles[j].posX, circles[j].posY);
        ctx.stroke();
        ctx.closePath();
      }
    }
  }
}

function updateFrame() {
  requestAnimationFrame(updateFrame);
  ctx.clearRect(0, 0, window_width, window_height);

  // 1) Reset colisiones y color
  for (const c of circles) {
    c.isColliding = false;
    c.color = c.baseColor; // vuelve a azul por defecto
  }

  // 2) Detectar colisiones (marca ambos)
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      if (circlesCollide(circles[i], circles[j])) {
        circles[i].isColliding = true;
        circles[j].isColliding = true;
      }
    }
  }

  // 3) Aplicar color por colisión
  for (const c of circles) {
    if (c.isColliding) c.color = "red";
  }

  // 4) Dibujar conexiones (antes o después, como prefieras)
  drawConnections();

  // 5) Mover y dibujar círculos
  for (const c of circles) {
    c.update();
    c.draw(ctx);
  }
}

updateFrame();
