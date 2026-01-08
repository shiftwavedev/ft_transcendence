import type { GameState, Ball, Paddle, Score } from '@ft-transcendence/shared';

export class GameEngine {
  paddles: Paddle[];
  ball: Ball | undefined;
  score: Score | undefined;
  gameState: GameState | undefined;

  constructor() {
    this.paddles = [];
    this.ball = undefined;
    this.score = undefined;
    this.gameState = undefined;
  }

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

  initGame(sizeScreen: number): void {
    // Dimensions du terrain de jeu
    const fieldWidth = sizeScreen;
    const fieldHeight = sizeScreen; // * 0.6; // Ratio 5:3 typique pour Pong

    // Dimensions des paddles
    const paddleWidth = 10;
    const paddleHeight = 80;
    const paddleOffsetX = 20;

    // Initialisation des deux paddles (gauche et droite)
    const paddle1 = this.initPaddle(
      1,
      paddleOffsetX,
      fieldHeight / 2 - paddleHeight / 2,
      paddleWidth,
      paddleHeight
    );

    const paddle2 = this.initPaddle(
      2,
      fieldWidth - paddleOffsetX - paddleWidth,
      fieldHeight / 2 - paddleHeight / 2,
      paddleWidth,
      paddleHeight
    );

    this.paddles = [paddle1, paddle2];

    // Initialisation de la balle au centre
    this.ball = {
      x: fieldWidth / 2,
      y: fieldHeight / 2,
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
      status: 'waiting', // Status initial en attente des joueurs
    };
  }

  isFinished(): boolean {
    if (!this.score) {
      return false;
    }
    return this.score.paddle1 >= 5 || this.score.paddle2 >= 5;
  }

  getState(): GameState | undefined {
    return this.gameState;
  }

  instanceOf() {
    return this;
  }

  clean() {
    return new GameEngine();
  }

  // TODO: À implémenter
  // applyInput(playerId: number, input: unknown): void {}
  // update(): void {}
}
