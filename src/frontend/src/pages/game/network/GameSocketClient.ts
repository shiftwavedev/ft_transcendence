import { GameEvent } from '@ft-transcendence/shared';

export class GameCanvas {
  private ws: WebSocket | null = null;

  connectToServer() {
    // Connexion au WebSocket backend
    this.ws = new WebSocket('ws://localhost:8000/game');

    this.ws.onopen = () => {
      console.log('Connected to game server');

      // Envoyer un événement "player ready"
      this.ws?.send(
        JSON.stringify({
          event: GameEvent.PLAYER_READY,
          payload: {},
        })
      );
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      switch (data.event) {
        case GameEvent.GAME_STATE:
          // Mettre à jour le canvas avec le nouvel état
          this.updateGameState(data.payload);
          break;
        case GameEvent.GAME_OVER:
          this.handleGameOver(data.payload);
          break;
      }
    };
  }

  movePaddle(paddleId: number, direction: -1 | 0 | 1) {
    this.ws?.send(
      JSON.stringify({
        event: GameEvent.PLAYER_MOVE,
        payload: { paddleId, direction },
      })
    );
  }
}
