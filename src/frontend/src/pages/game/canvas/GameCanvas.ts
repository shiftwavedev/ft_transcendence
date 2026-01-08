import { InputHandler } from '../input/InputHandler';
import { GameSocketClient } from '../network/GameSocketClient';

import { Renderer } from './Renderer';
import type { GameState } from './types';

/**
 * @brief Main game canvas controller - manages game loop, state, and subsystems
 * @since 0.1.0
 */
export class GameCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: Renderer;
  private inputHandler: InputHandler;
  private socketClient: GameSocketClient | null = null;
  private animationFrameId: number | null = null;
  private lastTime = 0;
  private gameState: GameState;
  private gameMode: 'solo' | 'local' | 'multiplayer' = 'local';

  /**
   * @brief Initialize the game canvas and all subsystems
   * @param container Parent HTMLElement to append the canvas
   * @param mode Game mode: 'solo' (vs AI), 'local' (2 players), 'multiplayer' (WebSocket)
   * @throws Error if canvas 2D context is not supported
   */
  constructor(container: HTMLElement, mode: 'solo' | 'local' | 'multiplayer' = 'local') {
    this.gameMode = mode;

    // Create canvas
    this.canvas = document.createElement('canvas');
    this.canvas.width = 800;
    this.canvas.height = 600;
    this.canvas.style.display = 'block';
    this.canvas.style.backgroundColor = '#000';
    this.canvas.tabIndex = 1; // Allow keyboard focus

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not supported');
    this.ctx = ctx;

    container.appendChild(this.canvas);

    // Initialize subsystems
    this.renderer = new Renderer(this.ctx);
    this.inputHandler = new InputHandler(this.canvas);
    this.gameState = this.initializeGameState();

    // Setup WebSocket for multiplayer
    if (mode === 'multiplayer') {
      this.socketClient = new GameSocketClient();
      this.setupNetworkHandlers();
    }

    this.setupResizeHandler();
  }

  /**
   * @brief Initialize game state with default values
   * @returns Initial game state
   */
  private initializeGameState(): GameState {
    return {
      ball: { x: 400, y: 300, radius: 10, vx: 200, vy: 150 },
      paddle1: { x: 20, y: 250, width: 10, height: 100 },
      paddle2: { x: 770, y: 250, width: 10, height: 100 },
      score: { player1: 0, player2: 0 },
      status: 'waiting',
    };
  }

  /**
   * @brief Setup WebSocket event handlers for multiplayer
   */
  private setupNetworkHandlers(): void {
    if (!this.socketClient) return;

    this.socketClient.onGameStateUpdate((state: GameState) => {
      this.gameState = state;
    });

    this.socketClient.onGameStart(() => {
      this.gameState.status = 'running';
    });

    this.socketClient.onGameEnd((finalState: GameState) => {
      this.gameState = finalState;
      this.gameState.status = 'finished';
    });
  }

  /**
   * @brief Start the game loop
   */
  start(): void {
    if (this.gameMode === 'multiplayer' && this.socketClient) {
      this.socketClient.connect();
    }
    this.lastTime = performance.now();
    this.gameState.status = 'running';
    this.loop(this.lastTime);
  }

  /**
   * @brief Stop the game loop
   */
  stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.socketClient) {
      this.socketClient.disconnect();
    }
    this.gameState.status = 'finished';
  }

  /**
   * @brief Main game loop (updates and renders)
   * @param currentTime Current timestamp from requestAnimationFrame
   */
  private loop(currentTime: number): void {
    const deltaTime = (currentTime - this.lastTime) / 1000; // Convert to seconds
    this.lastTime = currentTime;

    // Update phase
    this.update(deltaTime);

    // Render phase
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.renderer.render(this.gameState);

    this.animationFrameId = requestAnimationFrame((time) => this.loop(time));
  }

  /**
   * @brief Update game state based on mode (local/solo/multiplayer)
   * @param deltaTime Time elapsed since last frame (in seconds)
   */
  private update(deltaTime: number): void {
    if (this.gameState.status !== 'running') return;

    const inputState = this.inputHandler.getInputState();

    if (this.gameMode === 'multiplayer' && this.socketClient) {
      // Send local input to server, server will send updated state
      this.socketClient.sendInput(inputState);
    } else {
      // Local mode: update paddles based on input
      this.updateLocalPaddles(inputState, deltaTime);

      // TODO: Update ball physics (in GameLogic.ts)
      // TODO: Check collisions
      // TODO: Update score if needed
    }
  }

  /**
   * @brief Update paddles position based on input (local/solo mode)
   * @param inputState Current input state from InputHandler
   * @param deltaTime Time delta
   */
  private updateLocalPaddles(
    inputState: { up1: boolean; down1: boolean; up2: boolean; down2: boolean },
    deltaTime: number
  ): void {
    const paddleSpeed = 300; // pixels per second

    // Player 1 (left paddle)
    if (inputState.up1 && this.gameState.paddle1.y > 0) {
      this.gameState.paddle1.y -= paddleSpeed * deltaTime;
    }
    if (
      inputState.down1 &&
      this.gameState.paddle1.y + this.gameState.paddle1.height < this.canvas.height
    ) {
      this.gameState.paddle1.y += paddleSpeed * deltaTime;
    }

    // Player 2 (right paddle) - or AI in solo mode
    if (this.gameMode === 'solo') {
      this.updateAI(deltaTime);
    } else {
      if (inputState.up2 && this.gameState.paddle2.y > 0) {
        this.gameState.paddle2.y -= paddleSpeed * deltaTime;
      }
      if (
        inputState.down2 &&
        this.gameState.paddle2.y + this.gameState.paddle2.height < this.canvas.height
      ) {
        this.gameState.paddle2.y += paddleSpeed * deltaTime;
      }
    }
  }

  /**
   * @brief Simple AI for solo mode (follows ball Y position)
   * @param deltaTime Time delta
   */
  private updateAI(deltaTime: number): void {
    const aiSpeed = 250; // Slightly slower than player
    const paddle2CenterY = this.gameState.paddle2.y + this.gameState.paddle2.height / 2;
    const ballY = this.gameState.ball.y;

    if (ballY < paddle2CenterY - 10) {
      this.gameState.paddle2.y = Math.max(0, this.gameState.paddle2.y - aiSpeed * deltaTime);
    } else if (ballY > paddle2CenterY + 10) {
      this.gameState.paddle2.y = Math.min(
        this.canvas.height - this.gameState.paddle2.height,
        this.gameState.paddle2.y + aiSpeed * deltaTime
      );
    }
  }

  /**
   * @brief Handle canvas resize
   */
  private setupResizeHandler(): void {
    window.addEventListener('resize', () => {
      const parent = this.canvas.parentElement;
      if (parent) {
        const maxWidth = 800;
        const maxHeight = 600;
        const aspectRatio = maxWidth / maxHeight;

        let width = parent.clientWidth;
        let height = width / aspectRatio;

        if (height > parent.clientHeight) {
          height = parent.clientHeight;
          width = height * aspectRatio;
        }

        this.canvas.width = Math.min(width, maxWidth);
        this.canvas.height = Math.min(height, maxHeight);
      }
    });
  }

  /**
   * @brief Get canvas element
   * @returns Canvas HTML element
   */
  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * @brief Cleanup resources
   */
  destroy(): void {
    this.stop();
    this.inputHandler.destroy();
    if (this.socketClient) {
      this.socketClient.disconnect();
    }
    this.canvas.remove();
  }
}
