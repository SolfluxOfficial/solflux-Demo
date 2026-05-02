const canvas = document.getElementById("solfluxParticleLogo");
const ctx = canvas.getContext("2d");

const logo = new Image();
logo.src = "images/logo.png"; // yaha apna transparent Solflux logo path rakho

let particles = [];
let frame = 0;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  buildParticles();
}

function buildParticles() {
  if (!logo.complete) return;

  particles = [];

  const w = canvas.clientWidth;
  const h = canvas.clientHeight;

  const temp = document.createElement("canvas");
  const tctx = temp.getContext("2d");

  temp.width = w;
  temp.height = h;

  const scale = Math.min(w * 0.8 / logo.width, h * 0.8 / logo.height);
  const logoW = logo.width * scale;
  const logoH = logo.height * scale;
  const x = (w - logoW) / 2;
  const y = (h - logoH) / 2;

  tctx.drawImage(logo, x, y, logoW, logoH);

  const data = tctx.getImageData(0, 0, w, h).data;
  const gap = 4;

  for (let py = 0; py < h; py += gap) {
    for (let px = 0; px < w; px += gap) {
      const index = (py * w + px) * 4;
      const alpha = data[index + 3];

      if (alpha > 80) {
        particles.push({
          x: Math.random() * w,
          y: -Math.random() * h - 80,
          tx: px,
          ty: py,
          size: Math.random() * 1.8 + 1,
          delay: Math.random() * 80,
          color: `rgba(${data[index]}, ${data[index + 1]}, ${data[index + 2]}, 0.95)`,
          speed: Math.random() * 0.035 + 0.025,
          wave: Math.random() * 80
        });
      }
    }
  }
}

function animate() {
  frame++;
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);

  particles.forEach((p) => {
    if (frame > p.delay) {
      p.x += (p.tx - p.x) * p.speed;
      p.y += (p.ty - p.y) * p.speed;
      p.x += Math.sin((frame + p.wave) * 0.15) * 0.20;
    }

    ctx.beginPath();
    ctx.fillStyle = p.color;
    ctx.shadowBlur = 10;
    ctx.shadowColor = "rgba(10, 189, 221, 0.69)";
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });

  requestAnimationFrame(animate);
}

logo.onload = () => {
  resizeCanvas();
  animate();
};

window.addEventListener("resize", resizeCanvas);
