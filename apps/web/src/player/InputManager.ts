export type ControlAction =
  | "forward"
  | "backward"
  | "left"
  | "right"
  | "jump"
  | "sprint";

export type ControlBindings = Record<ControlAction, string>;

const DEFAULT_BINDINGS: ControlBindings = {
  forward: "KeyW",
  backward: "KeyS",
  left: "KeyA",
  right: "KeyD",
  jump: "Space",
  sprint: "ShiftLeft"
};

const STORAGE_KEY = "nexus-island.controls.v1";
const RESERVED_CODES = new Set(["Escape", "Tab", "F1", "F5", "F11", "F12"]);

export class InputManager {
  private bindings: ControlBindings = { ...DEFAULT_BINDINGS };
  private readonly pressed = new Set<string>();
  private jumpQueued = false;
  private pendingRebind: ControlAction | null = null;

  onBindingsChanged?: (bindings: ControlBindings) => void;
  onRebindFeedback?: (message: string, success: boolean) => void;

  constructor() {
    this.loadBindings();
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.clear);
  }

  getBindings(): ControlBindings {
    return { ...this.bindings };
  }

  isDown(action: ControlAction): boolean {
    return this.pressed.has(this.bindings[action]);
  }

  getMovementAxes(): { strafe: number; forward: number } {
    return {
      // A/D are lateral movement only. They never alter the camera yaw.
      strafe: Number(this.isDown("right")) - Number(this.isDown("left")),
      forward: Number(this.isDown("forward")) - Number(this.isDown("backward"))
    };
  }

  consumeJumpRequest(): boolean {
    const queued = this.jumpQueued;
    this.jumpQueued = false;
    return queued;
  }

  isSprinting(): boolean {
    return this.isDown("sprint");
  }

  beginRebind(action: ControlAction): void {
    this.pendingRebind = action;
    this.onRebindFeedback?.("Pulsa una tecla para asignarla. Escape cancela.", true);
  }

  resetBindings(): void {
    this.bindings = { ...DEFAULT_BINDINGS };
    this.pendingRebind = null;
    this.clear();
    this.saveBindings();
    this.onBindingsChanged?.(this.getBindings());
  }

  clear = (): void => {
    this.pressed.clear();
    this.jumpQueued = false;
  };

  dispose(): void {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.clear);
    this.clear();
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (this.pendingRebind) {
      event.preventDefault();

      if (event.code === "Escape") {
        this.pendingRebind = null;
        this.onRebindFeedback?.("Asignación cancelada.", false);
        return;
      }

      if (RESERVED_CODES.has(event.code)) {
        this.onRebindFeedback?.("Esa tecla está reservada por el navegador.", false);
        return;
      }

      const duplicate = (Object.entries(this.bindings) as [ControlAction, string][])
        .find(([action, code]) => action !== this.pendingRebind && code === event.code);

      if (duplicate) {
        this.onRebindFeedback?.("Esa tecla ya está asignada a otra acción.", false);
        return;
      }

      this.bindings[this.pendingRebind] = event.code;
      this.pendingRebind = null;
      this.saveBindings();
      this.onBindingsChanged?.(this.getBindings());
      this.onRebindFeedback?.("Control actualizado.", true);
      return;
    }

    const target = event.target;
    if (target instanceof HTMLElement && target.matches("input, select, textarea")) {
      return;
    }

    const action = (Object.entries(this.bindings) as [ControlAction, string][])
      .find(([, code]) => code === event.code)?.[0];

    if (!action) return;
    event.preventDefault();

    if (action === "jump" && !event.repeat) this.jumpQueued = true;
    this.pressed.add(event.code);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.code);
  };

  private loadBindings(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<ControlBindings>;
      const candidate = { ...DEFAULT_BINDINGS, ...parsed };
      const values = Object.values(candidate);
      if (values.every((value) => typeof value === "string") &&
          new Set(values).size === values.length) {
        this.bindings = candidate;
      }
    } catch {
      this.bindings = { ...DEFAULT_BINDINGS };
    }
  }

  private saveBindings(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.bindings));
    } catch {
      this.onRebindFeedback?.("El control funciona, pero no se pudo guardar en este navegador.", false);
    }
  }
}
