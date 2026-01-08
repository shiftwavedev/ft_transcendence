/**
 * @brief Handles all user inputs (keyboard, mouse, touch)
 * @since 0.1.0
 */
export class InputHandler {
  private canvas: HTMLCanvasElement;
  private inputState = {
    up1: false, // W key or Up arrow for player 1
    down1: false, // S key or Down arrow for player 1
    up2: false, // Up arrow for player 2
    down2: false, // Down arrow for player 2
  };

  private keyDownHandler: (e: KeyboardEvent) => void;
  private keyUpHandler: (e: KeyboardEvent) => void;

  /**
   * @brief Initialize input handler
   * @param canvas Canvas element to attach listeners
   */
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    this.keyDownHandler = this.handleKeyDown.bind(this);
    this.keyUpHandler = this.handleKeyUp.bind(this);

    this.setupEventListeners();
  }

  /**
   * @brief Setup keyboard event listeners
   */
  private setupEventListeners(): void {
    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);

    // Prevent default arrow key behavior (page scroll)
    this.canvas.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
      }
    });
  }

  /**
   * @brief Handle keydown event
   * @param e Keyboard event
   * @security Input validation: only allow expected keys
   */
  private handleKeyDown(e: KeyboardEvent): void {
    switch (e.key) {
      case 'w':
      case 'W':
        this.inputState.up1 = true;
        break;
      case 's':
      case 'S':
        this.inputState.down1 = true;
        break;
      case 'ArrowUp':
        this.inputState.up2 = true;
        e.preventDefault();
        break;
      case 'ArrowDown':
        this.inputState.down2 = true;
        e.preventDefault();
        break;
    }
  }

  /**
   * @brief Handle keyup event
   * @param e Keyboard event
   */
  private handleKeyUp(e: KeyboardEvent): void {
    switch (e.key) {
      case 'w':
      case 'W':
        this.inputState.up1 = false;
        break;
      case 's':
      case 'S':
        this.inputState.down1 = false;
        break;
      case 'ArrowUp':
        this.inputState.up2 = false;
        break;
      case 'ArrowDown':
        this.inputState.down2 = false;
        break;
    }
  }

  /**
   * @brief Get current input state (read-only)
   * @returns Current input state
   */
  getInputState(): Readonly<typeof this.inputState> {
    return { ...this.inputState };
  }

  /**
   * @brief Reset all inputs (useful for pause/menu)
   */
  reset(): void {
    this.inputState = {
      up1: false,
      down1: false,
      up2: false,
      down2: false,
    };
  }

  /**
   * @brief Cleanup event listeners
   */
  destroy(): void {
    window.removeEventListener('keydown', this.keyDownHandler);
    window.removeEventListener('keyup', this.keyUpHandler);
  }
}
