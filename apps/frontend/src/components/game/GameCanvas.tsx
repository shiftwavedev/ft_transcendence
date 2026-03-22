import type { GameState } from '@ft-transcendence/shared-types';
import { useEffect, useRef, useMemo, useState, useCallback } from 'react';

import { useTheme } from '../../hooks/useTheme';
import { useTranslation } from '../../hooks/useTranslation';

interface GameCanvasProps {
  roomId?: string;
  mode?: '1v1' | '1v1v1' | null;
  gameState?: GameState | null;
  onCellClick?: (row: number, col: number) => void;
  playerIndex?: number;
}

export function GameCanvas({ mode, gameState, onCellClick }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const { t } = useTranslation();

  // Roving tabindex: track which cell owns tabIndex={0}
  const [focusedCell, setFocusedCell] = useState<[number, number]>([0, 0]);

  const handleCellKeyDown = useCallback(
    (e: React.KeyboardEvent, r: number, c: number) => {
      const size = gameState?.board.length ?? 3;
      let nextR = r;
      let nextC = c;

      switch (e.key) {
        case 'ArrowRight':
          nextC = Math.min(c + 1, size - 1);
          break;
        case 'ArrowLeft':
          nextC = Math.max(c - 1, 0);
          break;
        case 'ArrowDown':
          nextR = Math.min(r + 1, size - 1);
          break;
        case 'ArrowUp':
          nextR = Math.max(r - 1, 0);
          break;
        case 'Home':
          nextC = 0;
          break;
        case 'End':
          nextC = size - 1;
          break;
        default:
          return;
      }

      e.preventDefault();
      setFocusedCell([nextR, nextC]);
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-cell="${nextR}-${nextC}"]`)?.focus();
    },
    [gameState]
  );

  // Determine grid size based on game mode or game state
  const gridSize = useMemo(() => {
    if (gameState) {
      return gameState.board.length;
    }
    return mode === '1v1v1' ? 4 : 3;
  }, [mode, gameState]);

  // Calculate cell size to maximize board usage within the 800x800 canvas
  const padding = 40; // Total padding (20px each side)
  const canvasSize = 800;
  const cellSize = (canvasSize - padding) / gridSize;

  const totalSize = cellSize * gridSize;
  const startX = (canvasSize - totalSize) / 2;
  const startY = (canvasSize - totalSize) / 2;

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

    // Read theme-aware colors from CSS variables
    const style = getComputedStyle(document.documentElement);
    const colorBorder = style.getPropertyValue('--color-border').trim() || '#3a3260';
    const colorX = style.getPropertyValue('--color-accent-primary').trim() || '#B389F7';
    const colorO = style.getPropertyValue('--color-accent-secondary').trim() || '#F9ED59';
    const colorY = style.getPropertyValue('--color-success').trim() || '#86efac';
    const colorWin = style.getPropertyValue('--color-accent-gold').trim() || '#CAC572';

    // Draw Grid
    ctx.strokeStyle = colorBorder;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const x = startX + col * cellSize;
        const y = startY + row * cellSize;
        ctx.strokeRect(x, y, cellSize, cellSize);
      }
    }

    // Draw game state (symbols)
    if (gameState?.board) {
      const fontSize = Math.floor(cellSize * 0.4);
      ctx.font = `bold ${fontSize}px Arial`;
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
              ctx.fillStyle = colorX;
            } else if (symbol === 'O') {
              ctx.fillStyle = colorO;
            } else if (symbol === 'Y') {
              ctx.fillStyle = colorY;
            }

            ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
            ctx.shadowBlur = 4;
            ctx.fillText(symbol, centerX, centerY);
            ctx.shadowColor = 'transparent';
          }
        }
      }

      // Draw winning line if exists
      if (gameState.winningLine && gameState.winningLine.length > 0) {
        ctx.strokeStyle = colorWin;
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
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
  }, [gridSize, cellSize, startX, startY, gameState, theme]);

  // Percentages used to align the overlay grid with the canvas board area
  const overlayOffset = (startX / canvasSize) * 100;
  const overlaySize = (totalSize / canvasSize) * 100;

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        aria-hidden="true"
        className="max-w-full h-auto bg-game-surface border-2 border-game-border rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)]"
      />
      {/* Transparent interactive overlay — APG Grid pattern (roving tabindex + arrow keys) */}
      {gameState?.board && (
        <div
          ref={gridRef}
          role="grid"
          aria-label={t('pages.game.boardLabel') as string}
          className="absolute"
          style={{
            left: `${overlayOffset}%`,
            top: `${overlayOffset}%`,
            width: `${overlaySize}%`,
            height: `${overlaySize}%`,
            display: 'grid',
            gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
            gridTemplateRows: `repeat(${gridSize}, 1fr)`,
          }}
        >
          {gameState.board.map((row, r) => (
            <div key={r} role="row" style={{ display: 'contents' }}>
              {row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  data-cell={`${r}-${c}`}
                  role="gridcell"
                  type="button"
                  tabIndex={focusedCell[0] === r && focusedCell[1] === c ? 0 : -1}
                  onClick={onCellClick && !cell ? () => onCellClick(r, c) : undefined}
                  onFocus={() => setFocusedCell([r, c])}
                  onKeyDown={(e) => handleCellKeyDown(e, r, c)}
                  disabled={!!cell || !onCellClick}
                  aria-rowindex={r + 1}
                  aria-colindex={c + 1}
                  aria-label={
                    cell
                      ? (t('pages.game.cellOccupied', {
                          symbol: cell,
                          row: String(r + 1),
                          col: String(c + 1),
                        }) as string)
                      : (t('pages.game.emptyCell', {
                          row: String(r + 1),
                          col: String(c + 1),
                        }) as string)
                  }
                  className="bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-game-accent focus-visible:ring-inset disabled:cursor-default"
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
