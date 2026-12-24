import { useEffect, useRef } from "react";
import { Link } from "react-router";
import Logo from "../icons/Logo";

const LETTERS = "SERAPHIM01アイウエオカキクケコ";
const SIZE = 18;

export default function AccessDenied() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const background = getComputedStyle(canvas).backgroundColor;
    let gold = "#D97706";
    if (document.documentElement.dataset.theme === "dark") {
      gold = "#FBBF24";
    }

    // one falling letter per column, each starting at a random height
    const drops: number[] = [];
    for (let x = 0; x < canvas.width / SIZE; x++) {
      drops.push(Math.floor((Math.random() * canvas.height) / SIZE));
    }

    const timer = window.setInterval(() => {
      // a see-through layer of the background makes the old letters fade into a trail
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
      ctx.font = `${SIZE}px monospace`;

      drops.forEach((y, x) => {
        ctx.fillStyle = "#147888";
        if (x % 3 === 0) {
          ctx.fillStyle = gold;
        }
        const letter = LETTERS[Math.floor(Math.random() * LETTERS.length)];
        ctx.fillText(letter, x * SIZE, y * SIZE);

        drops[x] = y + 1;
        if (y * SIZE > canvas.height && Math.random() > 0.95) {
          drops[x] = 0;
        }
      });
    }, 60);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className="access-denied">
      <canvas ref={canvasRef} aria-hidden="true" />
      <Link
        to="/"
        className="access-denied-logo"
        aria-label="Admins only. Go back home"
      >
        <Logo />
      </Link>
    </main>
  );
}
