import { useEffect, useRef } from "react";

interface Props {
  active: boolean;
  width?: number;
  height?: number;
}

export default function FHEVisual({ active, width = 320, height = 80 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    canvas.width = width * 2;
    canvas.height = height * 2;
    ctx.scale(2, 2);

    const cols = Math.floor(width / 10);
    const drops: number[] = Array(cols).fill(0).map(() => Math.random() * -20);
    const chars = "01FHEENCRYPT{}[]αβγδ⊕⊗∧∨¬∀∃⟨⟩".split("");
    let animId: number;

    function draw() {
      ctx.fillStyle = "rgba(10, 12, 16, 0.15)";
      ctx.fillRect(0, 0, width, height);

      ctx.font = "9px JetBrains Mono, monospace";

      for (let i = 0; i < cols; i++) {
        if (drops[i] > 0) {
          const char = chars[Math.floor(Math.random() * chars.length)];
          const y = drops[i] * 10;

          ctx.fillStyle = `rgba(61, 155, 143, ${0.7 + Math.random() * 0.3})`;
          ctx.fillText(char, i * 10, y);

          if (y > 10) {
            ctx.fillStyle = `rgba(61, 155, 143, 0.2)`;
            ctx.fillText(chars[Math.floor(Math.random() * chars.length)], i * 10, y - 10);
          }
        }

        drops[i] += 0.4 + Math.random() * 0.3;
        if (drops[i] * 10 > height && Math.random() > 0.97) {
          drops[i] = 0;
        }
      }

      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(animId);
  }, [active, width, height]);

  if (!active) return null;

  return (
    <div className="fhe-visual" style={{ width, height }}>
      <canvas ref={canvasRef} style={{ width, height }} />
    </div>
  );
}
