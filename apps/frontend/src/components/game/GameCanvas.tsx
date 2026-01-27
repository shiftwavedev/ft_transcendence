import type { GameState } from '@ft-transcendence/shared-types';
import { useEffect, useRef, useMemo } from 'react';

interface GameCanvasProps {
  roomId?: string;
  mode?: '1v1' | '1v1v1' | null;
  gameState?: GameState | null;
  onCellClick?: (row: number, col: number) => void;
  playerIndex?: number;
}

export function GameCanvas({ roomId, mode, gameState, onCellClick, playerIndex }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Determine grid size based on game mode or game state
  const gridSize = useMemo(() => {
    if (gameState) {
      return gameState.board.length;
    }
    return mode === '1v1v1' ? 4 : 3;
  }, [mode, gameState]);

  const cellSize = 150; // Adjusted cell size for better fit
  const totalSize = cellSize * gridSize;
  const startX = (800 - totalSize) / 2;
  const startY = (800 - totalSize) / 2;

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !onCellClick) return;

    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const xCSS = e.clientX - rect.left;
    const yCSS = e.clientY - rect.top;

    const x = xCSS * scaleX;
    const y = yCSS * scaleY;

    const col = Math.floor((x - startX) / cellSize);
    const row = Math.floor((y - startY) / cellSize);

    if (col < 0 || col > gridSize - 1 || row < 0 || row > gridSize - 1) {
      return;
    }

    console.log('Clicked cell:', { row, col }, roomId, playerIndex);
    onCellClick(row, col);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 800;
    canvas.height = 800;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Grid
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2;

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const x = startX + col * cellSize;
        const y = startY + row * cellSize;
        ctx.strokeRect(x, y, cellSize, cellSize);
      }
    }

    // Draw game state (symbols)
    if (gameState?.board) {
      ctx.font = 'bold 60px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let row = 0; row < gameState.board.length; row++) {
        for (let col = 0; col < gameState.board[row].length; col++) {
          const symbol = gameState.board[row][col];
          if (symbol) {
            const centerX = startX + col * cellSize + cellSize / 2;
            const centerY = startY + row * cellSize + cellSize / 2;

            // Color based on symbol
            if (symbol === 'X') {
              ctx.fillStyle = '#3b82f6'; // blue
            } else if (symbol === 'O') {
              ctx.fillStyle = '#ef4444'; // red
            } else if (symbol === 'Y') {
              ctx.fillStyle = '#10b981'; // green
            }

            ctx.fillText(symbol, centerX, centerY);
          }
        }
      }

      // Draw winning line if exists
      if (gameState.winningLine && gameState.winningLine.length > 0) {
        ctx.strokeStyle = '#fbbf24'; // yellow
        ctx.lineWidth = 4;
        ctx.beginPath();

        const firstCell = gameState.winningLine[0];
        const lastCell = gameState.winningLine[gameState.winningLine.length - 1];

        const startCenterX = startX + firstCell[1] * cellSize + cellSize / 2;
        const startCenterY = startY + firstCell[0] * cellSize + cellSize / 2;
        const endCenterX = startX + lastCell[1] * cellSize + cellSize / 2;
        const endCenterY = startY + lastCell[0] * cellSize + cellSize / 2;

        ctx.moveTo(startCenterX, startCenterY);
        ctx.lineTo(endCenterX, endCenterY);
        ctx.stroke();
      }
    }
  }, [gridSize, cellSize, startX, startY, gameState]);

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      className="max-w-full h-auto border border-gray-300 rounded shadow-md"
    />
  );
}
