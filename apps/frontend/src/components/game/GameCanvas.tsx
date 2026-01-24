import { useEffect, useRef } from 'react';

// Grid Configuration
const CELL_SIZE = 200;
const GRID_SIZE = 3;
const TOTAL_SIZE = CELL_SIZE * GRID_SIZE; // 600px
const START_X = (800 - TOTAL_SIZE) / 2; // (800 - 600) / 2 = 100
const START_Y = (800 - TOTAL_SIZE) / 2; // 100

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const xCSS = e.clientX - rect.left;
    const yCSS = e.clientY - rect.top;

    const x = xCSS * scaleX;
    const y = yCSS * scaleY;

    const indexX = Math.floor((x - START_X) / CELL_SIZE);
    const indexY = Math.floor((y - START_Y) / CELL_SIZE);

    if (indexX < 0 || indexX > 2 || indexY < 0 || indexY > 2) {
      return;
    }

    console.log('Case:', indexX, indexY);

    const ctx = canvas.getContext('2d');
    if (ctx) {
      const centerX = START_X + indexX * CELL_SIZE + CELL_SIZE / 2;
      const centerY = START_Y + indexY * CELL_SIZE + CELL_SIZE / 2;

      ctx.beginPath();
      ctx.arc(centerX, centerY, 50, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 800;
    canvas.height = 800;

    // Draw Grid using loops
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;

    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const x = START_X + col * CELL_SIZE;
        const y = START_Y + row * CELL_SIZE;
        ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
      }
    }
  }, []);

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      className="max-w-full h-auto border border-gray-300 rounded shadow-md"
    />
  );
}
