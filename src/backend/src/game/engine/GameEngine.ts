// import type { GameState, Ball, Paddle, Score } from '@ft-transcendence/shared';

// export class GameEngine {
//   paddles: Paddle[];
//   ball: Ball | undefined;
//   score: Score | undefined;
//   gameState: GameState | undefined;

//   constructor() {
//     this.paddles = [];
//     this.ball = undefined;
//     this.score = undefined;
//     this.gameState = undefined;
//   }

//   initPaddle(id: number, x: number, y: number, width: number, height: number): Paddle {
//     const paddle: Paddle = {
//       id: id,
//       x: x,
//       y: y,
//       width: width,
//       height: height,
//     };
//     return paddle;
//   }

//   initGame(sizeScreen: number): void {
//     // Dimensions du terrain de jeu
//     const fieldWidth = sizeScreen;
//     const fieldHeight = sizeScreen; // * 0.6; // Ratio 5:3 typique pour Pong

//     // Dimensions des paddles
//     const paddleWidth = 10;
//     const paddleHeight = 80;
//     const paddleOffsetX = 20;

//     // Initialisation des deux paddles (gauche et droite)
//     const paddle1 = this.initPaddle(
//       1,
//       paddleOffsetX,
//       fieldHeight / 2 - paddleHeight / 2,
//       paddleWidth,
//       paddleHeight
//     );

//     const paddle2 = this.initPaddle(
//       2,
//       fieldWidth - paddleOffsetX - paddleWidth,
//       fieldHeight / 2 - paddleHeight / 2,
//       paddleWidth,
//       paddleHeight
//     );

//     this.paddles = [paddle1, paddle2];

//     // Initialisation de la balle au centre
//     this.ball = {
//       x: fieldWidth / 2,
//       y: fieldHeight / 2,
//       radius: 5,
//       vx: 3,
//       vy: 3,
//     };

//     // Initialisation du score
//     this.score = {
//       paddle1: 0,
//       paddle2: 0,
//     };

//     // Initialisation de l'état du jeu
//     this.gameState = {
//       paddle1: paddle1,
//       paddle2: paddle2,
//       ball: this.ball,
//       score: this.score,
//       status: 'waiting', // Status initial en attente des joueurs
//     };
//   }

//   isFinished(): boolean {
//     if (!this.score) {
//       return false;
//     }
//     return this.score.paddle1 >= 5 || this.score.paddle2 >= 5;
//   }

//   getState(): GameState | undefined {
//     return this.gameState;
//   }

//   instanceOf() {
//     return this;
//   }

//   clean() {
//     return new GameEngine();
//   }

//   // TODO: À implémenter
//   // applyInput(playerId: number, input: unknown): void {}
//   // update(): void {}
// }

import type { GameState, Ball, Paddle, Score } from '@ft-transcendence/shared';

import { CollisionDetector } from './CollisionDetector.js';
import { PhysicsEngine } from './PhysicsEngine.js';

/**
 * @brief Main game engine managing game loop and state
 * @since 1.0.0
 */
export class GameEngine {
  paddles: Paddle[];
  ball: Ball | undefined;
  score: Score | undefined;
  gameState: GameState | undefined;

  // Moteurs de jeu
  private physicsEngine: PhysicsEngine;
  private collisionDetector: CollisionDetector;

  // Configuration du terrain
  private fieldWidth: number = 800;
  private fieldHeight: number = 600;

  constructor() {
    this.paddles = [];
    this.ball = undefined;
    this.score = undefined;
    this.gameState = undefined;

    // Initialisation des moteurs
    this.physicsEngine = new PhysicsEngine();
    this.collisionDetector = new CollisionDetector();
  }

  /**
   * @brief Initializes a paddle with given parameters
   * @param id Paddle identifier (1 or 2)
   * @param x X position
   * @param y Y position
   * @param width Paddle width
   * @param height Paddle height
   * @returns Initialized paddle object
   */
  initPaddle(id: number, x: number, y: number, width: number, height: number): Paddle {
    const paddle: Paddle = {
      id: id,
      x: x,
      y: y,
      width: width,
      height: height,
    };
    return paddle;
  }

  /**
   * @brief Initializes game state with default values
   * @param sizeScreen Size of the game screen (width)
   * @security Validate sizeScreen to prevent overflow
   */
  initGame(sizeScreen: number): void {
    // Dimensions du terrain de jeu
    this.fieldWidth = sizeScreen;
    this.fieldHeight = sizeScreen;

    // Dimensions des paddles
    const paddleWidth = 10;
    const paddleHeight = 80;
    const paddleOffsetX = 20;

    // Initialisation des deux paddles (gauche et droite)
    const paddle1 = this.initPaddle(
      1,
      paddleOffsetX,
      this.fieldHeight / 2 - paddleHeight / 2,
      paddleWidth,
      paddleHeight
    );

    const paddle2 = this.initPaddle(
      2,
      this.fieldWidth - paddleOffsetX - paddleWidth,
      this.fieldHeight / 2 - paddleHeight / 2,
      paddleWidth,
      paddleHeight
    );

    this.paddles = [paddle1, paddle2];

    // Initialisation de la balle au centre
    this.ball = {
      x: this.fieldWidth / 2,
      y: this.fieldHeight / 2,
      radius: 5,
      vx: 3,
      vy: 3,
    };

    // Initialisation du score
    this.score = {
      paddle1: 0,
      paddle2: 0,
    };

    // Initialisation de l'état du jeu
    this.gameState = {
      paddle1: paddle1,
      paddle2: paddle2,
      ball: this.ball,
      score: this.score,
      status: 'waiting',
    };
  }

  /**
   * @brief Checks if game is finished (one player reached 5 points)
   * @returns true if game is finished, false otherwise
   * @since 1.0.0
   */
  isFinished(): boolean {
    if (!this.score) {
      return false;
    }
    return this.score.paddle1 >= 5 || this.score.paddle2 >= 5;
  }

  /**
   * @brief Main game loop - updates game state
   * @param deltaTime Time elapsed since last frame (in seconds, typically 0.016 for 60fps)
   * @since 1.0.0
   * @throws Error if game is not initialized
   *
   * @description
   * Game loop order:
   * 1. Check collisions (CollisionDetector)
   * 2. Apply physics reactions (PhysicsEngine)
   * 3. Update positions (PhysicsEngine)
   * 4. Check scoring
   * 5. Update game state
   */
  update(deltaTime: number): void {
    if (!this.ball || !this.gameState || !this.score) {
      throw new Error('Game not initialized. Call initGame() first.');
    }

    // Ne pas mettre à jour si le jeu est terminé ou en attente
    if (this.gameState.status !== 'running') {
      return;
    }

    // ========================================
    // 1. DÉTECTION DES COLLISIONS
    // ========================================

    // Collision avec paddle 1 (gauche)
    const paddle1Collision = this.collisionDetector.checkBallPaddleCollision(
      this.ball,
      this.gameState.paddle1
    );

    // Collision avec paddle 2 (droite)
    const paddle2Collision = this.collisionDetector.checkBallPaddleCollision(
      this.ball,
      this.gameState.paddle2
    );

    // Collision avec murs (haut/bas)
    const wallCollision = this.collisionDetector.checkWallCollision(this.ball, this.fieldHeight);

    // ========================================
    // 2. RÉACTIONS PHYSIQUES
    // ========================================

    if (paddle1Collision) {
      // Rebond avec effet spin sur paddle 1
      this.physicsEngine.applyPaddleBounce(
        this.ball,
        this.gameState.paddle1.y,
        this.gameState.paddle1.height,
        paddle1Collision.normal
      );
    }

    if (paddle2Collision) {
      // Rebond avec effet spin sur paddle 2
      this.physicsEngine.applyPaddleBounce(
        this.ball,
        this.gameState.paddle2.y,
        this.gameState.paddle2.height,
        paddle2Collision.normal
      );
    }

    if (wallCollision) {
      // Rebond simple sur les murs (pas de spin)
      this.physicsEngine.applyWallBounce(this.ball);
    }

    // ========================================
    // 3. MISE À JOUR DES POSITIONS
    // ========================================

    this.physicsEngine.updateBallPosition(this.ball, deltaTime);

    // ========================================
    // 4. GESTION DU SCORING
    // ========================================

    // Balle sort à gauche → point pour paddle2
    if (this.ball.x - this.ball.radius <= 0) {
      this.score.paddle2++;
      this.resetBall();
    }

    // Balle sort à droite → point pour paddle1
    if (this.ball.x + this.ball.radius >= this.fieldWidth) {
      this.score.paddle1++;
      this.resetBall();
    }

    // ========================================
    // 5. VÉRIFICATION FIN DE PARTIE
    // ========================================

    if (this.isFinished()) {
      this.gameState.status = 'finished';
    }

    // Mise à jour de l'état global
    this.gameState.ball = this.ball;
    this.gameState.score = this.score;
  }

  /**
   * @brief Resets ball to center with random direction
   * @since 1.0.0
   * @security Uses Math.random() - consider using crypto.getRandomValues() for production
   */
  private resetBall(): void {
    if (!this.ball) return;

    // Recentre la balle
    this.ball.x = this.fieldWidth / 2;
    this.ball.y = this.fieldHeight / 2;

    // Direction aléatoire (gauche ou droite)
    const direction = Math.random() > 0.5 ? 1 : -1;
    this.ball.vx = 3 * direction;
    this.ball.vy = (Math.random() - 0.5) * 4; // Angle aléatoire
  }

  /**
   * @brief Moves paddle vertically
   * @param paddleId Paddle identifier (1 or 2)
   * @param direction Movement direction (-1 = up, 1 = down, 0 = stop)
   * @since 1.0.0
   * @security Validate paddleId to prevent unauthorized paddle control
   */
  movePaddle(paddleId: number, direction: -1 | 0 | 1): void {
    if (!this.gameState) return;

    const paddle = paddleId === 1 ? this.gameState.paddle1 : this.gameState.paddle2;
    const paddleSpeed = 5;

    // Calcul de la nouvelle position
    const newY = paddle.y + direction * paddleSpeed;

    // Limites du terrain (empêche le paddle de sortir)
    if (newY >= 0 && newY + paddle.height <= this.fieldHeight) {
      paddle.y = newY;
    }
  }

  /**
   * @brief Starts the game
   * @since 1.0.0
   */
  startGame(): void {
    if (this.gameState) {
      this.gameState.status = 'running';
    }
  }

  /**
   * @brief Gets current game state
   * @returns Current game state or undefined if not initialized
   * @since 1.0.0
   */
  getState(): GameState | undefined {
    return this.gameState;
  }

  /**
   * @brief Returns current instance (for singleton pattern)
   * @returns Current GameEngine instance
   * @since 1.0.0
   */
  instanceOf(): GameEngine {
    return this;
  }

  /**
   * @brief Creates a new clean GameEngine instance
   * @returns New GameEngine instance
   * @since 1.0.0
   */
  clean(): GameEngine {
    return new GameEngine();
  }
}
