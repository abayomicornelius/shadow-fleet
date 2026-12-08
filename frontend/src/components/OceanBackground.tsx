import { useEffect, useRef } from "react";

export default function OceanBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let animId: number;
    let time = 0;

    function resize() {
      canvas!.width = window.innerWidth;
      canvas!.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const particles: { x: number; y: number; vx: number; vy: number; size: number; alpha: number }[] = [];
    for (let i = 0; i < 60; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.15 - 0.1,
        size: Math.random() * 2 + 0.5,
        alpha: Math.random() * 0.3 + 0.05,
      });
    }

    function draw() {
      const w = canvas!.width;
      const h = canvas!.height;
      time += 0.008;

      ctx.fillStyle = "#0a0c10";
      ctx.fillRect(0, 0, w, h);

      // Deep ocean gradient
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.6, 0, w * 0.5, h * 0.6, Math.max(w, h) * 0.8);
      grad.addColorStop(0, "rgba(15, 25, 35, 0.4)");
      grad.addColorStop(0.5, "rgba(10, 15, 22, 0.3)");
      grad.addColorStop(1, "rgba(10, 12, 16, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Underwater light rays
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const x = w * (0.2 + i * 0.15) + Math.sin(time + i) * 30;
        const rayGrad = ctx.createLinearGradient(x, 0, x + 60, h);
        rayGrad.addColorStop(0, `rgba(201, 168, 76, ${0.01 + Math.sin(time * 0.5 + i) * 0.005})`);
        rayGrad.addColorStop(1, "transparent");
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(x - 20, 0);
        ctx.lineTo(x + 80, h);
        ctx.lineTo(x + 20, h);
        ctx.lineTo(x - 80, 0);
        ctx.fill();
      }
      ctx.restore();

      // Floating particles (plankton/debris)
      for (const p of particles) {
        p.x += p.vx + Math.sin(time * 2 + p.y * 0.01) * 0.15;
        p.y += p.vy;
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(61, 155, 143, ${p.alpha + Math.sin(time * 3 + p.x) * 0.04})`;
        ctx.fill();
      }

      // Caustic wave pattern at top
      ctx.save();
      ctx.globalAlpha = 0.03;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let x = 0; x <= w; x += 10) {
          const y = 40 + Math.sin(x * 0.005 + time * (1 + i * 0.3)) * 15
            + Math.sin(x * 0.008 + time * 0.7) * 10;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, 0);
        ctx.closePath();
        ctx.fillStyle = `rgba(61, 155, 143, ${0.4 + i * 0.1})`;
        ctx.fill();
      }
      ctx.restore();

      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="ocean-bg">
      <canvas ref={canvasRef} />
    </div>
  );
}
