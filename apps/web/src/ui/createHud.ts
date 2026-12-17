import type { QualityPreset, PhysicsSelfTestResult } from "@nexus-island/game-types";
import { InputManager, type ControlAction } from "../player/InputManager";

export interface HudApi {
  setEngineStatus(status: string): void;
  setPhysicsResult(result: PhysicsSelfTestResult | null): void;
  setFps(fps: number): void;
  setQuality(quality: QualityPreset): void;
  setPlayerReady(ready: boolean): void;
  setMultiplayerStatus(status: string): void;
  setPlaying(playing: boolean): void;
  setGrounded(grounded: boolean): void;
  setPosition(x: number, y: number, z: number, speed: number): void;
  setMatchStatus(phase: string, detail: string, eventMessage?: string): void;
  setInventory(items: string[], health: number, shield: number): void;
  setLootPrompt(message: string): void;
  setMaterials(wood:number,stone:number,metal:number):void;
  setBuildStatus(active:boolean,type:string,rotation:number,level?:number,message?:string):void;
}

const ACTIONS: { id: ControlAction; label: string }[] = [
  { id: "forward", label: "MOVE FORWARD" },
  { id: "backward", label: "MOVE BACKWARD" },
  { id: "left", label: "MOVE LEFT" },
  { id: "right", label: "MOVE RIGHT" },
  { id: "jump", label: "JUMP" },
  { id: "sprint", label: "SPRINT" },
  { id: "interact", label: "COLLECT / INTERACT" },
  { id: "useItem", label: "USE ITEM" }
];

function formatKey(code: string): string {
  if (code === "Space") return "SPACE";
  if (code === "ShiftLeft") return "L-SHIFT";
  if (code === "ShiftRight") return "R-SHIFT";
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Arrow")) return code.slice(5).toUpperCase();
  return code.toUpperCase();
}

export function createHud(
  host: HTMLElement,
  initialQuality: QualityPreset,
  onQualityChange: (quality: QualityPreset) => void,
  input: InputManager,
  onStart: () => void,
  onSensitivityChange: (value: number) => void
): HudApi {
  host.innerHTML = `
    <header class="brand-lockup">
      <div class="brand-mark"><span></span><span></span><span></span></div>
      <div><p class="eyebrow">PROJECT / 001</p><div class="brand-title">NEXUS <b>ISLAND</b></div></div>
    </header>

    <button id="settings-toggle" class="settings-toggle" type="button" aria-label="Open controls and settings">SETTINGS <span>⚙</span></button>

    <section id="intro-panel" class="intro-panel">
      <p class="eyebrow">PHASE 3 / BATTLE ROYALE</p>
      <h1>THE ISLAND<br><em>IS YOURS.</em></h1>
      <p class="intro-copy">Drop from the transport, explore the island, collect supplies and stay inside the shrinking safe zone.</p>
      <div class="phase-chip"><span class="live-dot"></span> BATTLE ROYALE BUILD <b>0.4.0</b></div>
      <button id="enter-island" class="primary-button" type="button" disabled>INITIALISING PHYSICS...</button>
      <p class="start-hint">WASD MOVE · SPACE JUMP / DROP · E COLLECT · Q USE ITEM · ESC PAUSE</p>
    </section>

    <section id="control-panel" class="control-panel">
      <label for="quality-select">GRAPHICS PROFILE</label>
      <select id="quality-select" aria-label="Graphics quality">
        <option value="low">LOW · Performance</option>
        <option value="medium">MEDIUM · Balanced</option>
        <option value="high">HIGH · Visual</option>
      </select>
      <button id="reset-camera" class="secondary-button" type="button">↺ &nbsp; RESET VIEW</button>
      <button id="diagnostics-toggle" class="text-button" type="button">ENGINE DIAGNOSTICS <span>+</span></button>
    </section>

    <aside id="diagnostics-panel" class="diagnostics-panel" hidden>
      <div class="diagnostic-heading">SYSTEM STATUS <span class="live-dot"></span></div>
      <div class="diagnostic-row"><span>RENDERER</span><b id="engine-status">INITIALISING</b></div>
      <div class="diagnostic-row"><span>PHYSICS</span><b id="physics-status">INITIALISING</b></div>
      <div class="diagnostic-row"><span>FRAME RATE</span><b id="fps-value">-- FPS</b></div>
      <div class="diagnostic-row"><span>PLAYER</span><b id="player-status">LOADING</b></div>
      <div class="diagnostic-row"><span>MULTIPLAYER</span><b id="multiplayer-status">SOLO MODE</b></div>
    </aside>

    <section id="game-hud" class="game-hud" hidden>
      <div class="game-state"><span class="live-dot"></span><span id="ground-state">CHECKING GROUND</span></div>
      <div class="crosshair"><span></span><i></i></div>
      <section id="match-banner" class="match-banner">
        <span id="match-phase-label">LOBBY</span>
        <strong id="match-phase-detail">WAITING FOR PLAYERS</strong>
        <small id="match-event-message">READY UP TO START</small>
      </section>
      <section id="inventory-panel" class="inventory-panel">
        <div class="vitals-row"><span>HEALTH</span><b id="health-value">100</b></div>
        <div class="vital-track"><i id="health-bar"></i></div>
        <div class="vitals-row"><span>SHIELD</span><b id="shield-value">0</b></div>
        <div class="vital-track shield-track"><i id="shield-bar"></i></div>
        <div class="inventory-heading">INVENTORY <small>Q · USE FIRST</small></div>
        <div id="inventory-items" class="inventory-items">EMPTY</div>
        <div id="material-counts" class="material-counts">WOOD 0 · STONE 0 · METAL 0</div>
      </section>
      <div id="loot-prompt" class="loot-prompt" hidden></div>
      <section id="build-status" class="build-status">BUILD OFF · B TO TOGGLE · 1 WALL · 2 FLOOR · 3 RAMP · R ROTATE</section>
      <div class="coordinates">
        <span>PLAYER POSITION</span>
        <strong id="player-position">X 0 · Y 0 · Z 0</strong>
        <small id="player-speed">0.0 M/S</small>
      </div>
    </section>

    <section id="settings-panel" class="settings-panel" hidden>
      <div class="settings-heading">
        <div><p class="eyebrow">NEXUS CONFIGURATION</p><h2>CONTROLS & SETTINGS</h2></div>
        <button id="settings-close" class="close-button" type="button" aria-label="Close settings">×</button>
      </div>
      <div class="settings-group">
        <label for="settings-quality">GRAPHICS PROFILE</label>
        <select id="settings-quality">
          <option value="low">LOW · Performance</option>
          <option value="medium">MEDIUM · Balanced</option>
          <option value="high">HIGH · Visual</option>
        </select>
      </div>
      <div class="settings-group">
        <label for="mouse-sensitivity">MOUSE SENSITIVITY <b id="sensitivity-value">1.0×</b></label>
        <input id="mouse-sensitivity" type="range" min="0.5" max="2.5" step="0.1" value="1" />
      </div>
      <div class="settings-group">
        <label>KEY BINDINGS <span>CLICK A KEY TO REASSIGN</span></label>
        <div class="binding-grid">
          ${ACTIONS.map(({ id, label }) => `
            <div class="binding-row">
              <span>${label}</span>
              <button type="button" class="binding-button" data-rebind="${id}">—</button>
            </div>
          `).join("")}
        </div>
        <p id="rebind-feedback" class="rebind-feedback">Your key bindings are saved in this browser.</p>
      </div>
      <button id="reset-bindings" class="text-button reset-bindings" type="button">RESTORE DEFAULT KEY BINDINGS</button>
    </section>

    <div class="right-rail">
      <div class="coordinates-card"><span>WORLD SECTOR</span><strong>NX · 001</strong><small>ISLAND CORE</small></div>
      <div class="compass">N <i></i> E</div>
    </div>

    <footer class="bottom-bar">
      <div><span class="bottom-kicker">CONTROLS</span><b id="bottom-primary">WASD TO MOVE</b><small id="bottom-secondary">A/D STRAFE · MOUSE LOOK · SPACE JUMP · SHIFT SPRINT</small></div>
      <div class="bottom-center"><span class="status-pulse"></span> ENGINE&nbsp; <b id="footer-status">STARTING</b></div>
      <div class="build-label">NEXUS ISLAND <span>PHASE 3 · 0.4.0</span></div>
    </footer>
  `;

  const qualitySelects = [
    host.querySelector<HTMLSelectElement>("#quality-select"),
    host.querySelector<HTMLSelectElement>("#settings-quality")
  ].filter((element): element is HTMLSelectElement => element !== null);

  for (const select of qualitySelects) {
    select.value = initialQuality;
    select.addEventListener("change", () => {
      const value = select.value;
      if (value === "low" || value === "medium" || value === "high") {
        qualitySelects.forEach((element) => { element.value = value; });
        onQualityChange(value);
      }
    });
  }

  const introPanel = host.querySelector<HTMLElement>("#intro-panel");
  const controlPanel = host.querySelector<HTMLElement>("#control-panel");
  const gameHud = host.querySelector<HTMLElement>("#game-hud");
  const settingsPanel = host.querySelector<HTMLElement>("#settings-panel");
  const enterButton = host.querySelector<HTMLButtonElement>("#enter-island");
  const settingsToggle = host.querySelector<HTMLButtonElement>("#settings-toggle");
  const settingsClose = host.querySelector<HTMLButtonElement>("#settings-close");
  const diagnosticsToggle = host.querySelector<HTMLButtonElement>("#diagnostics-toggle");
  const diagnosticsPanel = host.querySelector<HTMLElement>("#diagnostics-panel");
  const sensitivityInput = host.querySelector<HTMLInputElement>("#mouse-sensitivity");
  const sensitivityValue = host.querySelector<HTMLElement>("#sensitivity-value");
  const feedback = host.querySelector<HTMLElement>("#rebind-feedback");

  enterButton?.addEventListener("click", onStart);

  const setSettingsOpen = (open: boolean): void => {
    if (settingsPanel) settingsPanel.hidden = !open;
    if (settingsToggle) settingsToggle.hidden = open;
  };
  settingsToggle?.addEventListener("click", () => setSettingsOpen(true));
  settingsClose?.addEventListener("click", () => setSettingsOpen(false));

  diagnosticsToggle?.addEventListener("click", () => {
    if (!diagnosticsPanel) return;
    diagnosticsPanel.hidden = !diagnosticsPanel.hidden;
    diagnosticsToggle.querySelector("span")!.textContent = diagnosticsPanel.hidden ? "+" : "−";
  });

  host.querySelector<HTMLButtonElement>("#reset-camera")?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("nexus-reset-camera"));
  });

  sensitivityInput?.addEventListener("input", () => {
    const value = Number(sensitivityInput.value);
    if (sensitivityValue) sensitivityValue.textContent = `${value.toFixed(1)}×`;
    onSensitivityChange(value);
  });

  const refreshBindings = (): void => {
    const bindings = input.getBindings();
    for (const { id } of ACTIONS) {
      const button = host.querySelector<HTMLButtonElement>(`[data-rebind="${id}"]`);
      if (button) button.textContent = formatKey(bindings[id]);
    }
  };
  input.onBindingsChanged = refreshBindings;
  input.onRebindFeedback = (message, success) => {
    if (!feedback) return;
    feedback.textContent = message;
    feedback.classList.toggle("feedback-error", !success);
  };

  host.querySelectorAll<HTMLButtonElement>("[data-rebind]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.rebind as ControlAction | undefined;
      if (!action) return;
      button.textContent = "PRESS KEY";
      input.beginRebind(action);
    });
  });

  host.querySelector<HTMLButtonElement>("#reset-bindings")?.addEventListener("click", () => {
    input.resetBindings();
    input.onRebindFeedback?.("Default key bindings restored.", true);
  });

  refreshBindings();

  const statusElement = host.querySelector<HTMLElement>("#engine-status");
  const physicsElement = host.querySelector<HTMLElement>("#physics-status");
  const playerStatus = host.querySelector<HTMLElement>("#player-status");
  const multiplayerStatus = host.querySelector<HTMLElement>("#multiplayer-status");
  const fpsElement = host.querySelector<HTMLElement>("#fps-value");
  const footerElement = host.querySelector<HTMLElement>("#footer-status");
  const groundState = host.querySelector<HTMLElement>("#ground-state");
  const positionElement = host.querySelector<HTMLElement>("#player-position");
  const speedElement = host.querySelector<HTMLElement>("#player-speed");
  const matchPhaseLabel = host.querySelector<HTMLElement>("#match-phase-label");
  const matchPhaseDetail = host.querySelector<HTMLElement>("#match-phase-detail");
  const matchEventMessage = host.querySelector<HTMLElement>("#match-event-message");
  const inventoryItems = host.querySelector<HTMLElement>("#inventory-items");
  const healthValue = host.querySelector<HTMLElement>("#health-value");
  const shieldValue = host.querySelector<HTMLElement>("#shield-value");
  const healthBar = host.querySelector<HTMLElement>("#health-bar");
  const shieldBar = host.querySelector<HTMLElement>("#shield-bar");
  const lootPrompt = host.querySelector<HTMLElement>("#loot-prompt");
  const materialCounts = host.querySelector<HTMLElement>("#material-counts");
  const buildStatus = host.querySelector<HTMLElement>("#build-status");
  const bottomPrimary = host.querySelector<HTMLElement>("#bottom-primary");
  const bottomSecondary = host.querySelector<HTMLElement>("#bottom-secondary");

  return {
    setEngineStatus(status) {
      if (statusElement) statusElement.textContent = status.toUpperCase();
      if (footerElement) footerElement.textContent = status === "ready" ? "ONLINE" : status.toUpperCase();
    },
    setPhysicsResult(result) {
      if (physicsElement) {
        physicsElement.textContent = result ? (result.passed ? "PASS" : "CHECK") : "RUNNING";
        physicsElement.className = result?.passed ? "state-good" : "state-pending";
      }
    },
    setFps(fps) {
      if (fpsElement) fpsElement.textContent = `${fps || "--"} FPS`;
    },
    setQuality(quality) {
      qualitySelects.forEach((element) => { element.value = quality; });
    },
    setPlayerReady(ready) {
      if (enterButton) {
        enterButton.disabled = !ready;
        enterButton.textContent = ready ? "ENTER THE ISLAND  →" : "INITIALISING PHYSICS...";
      }
      if (playerStatus) playerStatus.textContent = ready ? "READY" : "LOADING";
    },
    setMultiplayerStatus(status) {
      if (multiplayerStatus) multiplayerStatus.textContent = status.toUpperCase();
    },
    setPlaying(playing) {
      if (introPanel) introPanel.hidden = playing;
      if (controlPanel) controlPanel.hidden = playing;
      if (gameHud) gameHud.hidden = !playing;
      if (settingsToggle) settingsToggle.hidden = playing;
      if (settingsPanel) settingsPanel.hidden = true;
      if (enterButton && !playing) enterButton.textContent = "RESUME EXPLORING  →";
      if (bottomPrimary) bottomPrimary.textContent = playing ? "WASD TO MOVE" : "WASD TO MOVE";
      if (bottomSecondary) bottomSecondary.textContent = playing
        ? "A/D STRAFE · MOUSE LOOK · SPACE JUMP · SHIFT SPRINT · ESC PAUSE"
        : "SPACE TO JUMP · SHIFT TO SPRINT";
      if (footerElement && playing) footerElement.textContent = "EXPLORING";
    },
    setGrounded(grounded) {
      if (!groundState) return;
      groundState.textContent = grounded ? "ON SOLID GROUND" : "AIRBORNE";
      groundState.classList.toggle("airborne", !grounded);
    },
    setPosition(x, y, z, speed) {
      if (positionElement) {
        positionElement.textContent = `X ${x.toFixed(1)} · Y ${y.toFixed(1)} · Z ${z.toFixed(1)}`;
      }
      if (speedElement) speedElement.textContent = `${speed.toFixed(1)} M/S`;
    },
    setMatchStatus(phase, detail, eventMessage = "") {
      if (matchPhaseLabel) matchPhaseLabel.textContent = phase.toUpperCase();
      if (matchPhaseDetail) matchPhaseDetail.textContent = detail.toUpperCase();
      if (matchEventMessage && eventMessage) matchEventMessage.textContent = eventMessage.toUpperCase();
    },
    setInventory(items, health, shield) {
      const safeHealth = Math.max(0, Math.min(100, health));
      const safeShield = Math.max(0, Math.min(100, shield));
      if (healthValue) healthValue.textContent = String(Math.round(safeHealth));
      if (shieldValue) shieldValue.textContent = String(Math.round(safeShield));
      if (healthBar) healthBar.style.width = safeHealth + "%";
      if (shieldBar) shieldBar.style.width = safeShield + "%";
      if (inventoryItems) {
        const labels = items.map((item) => item === "medkit" ? "FIELD MEDKIT" : "SHIELD CELL");
        inventoryItems.textContent = labels.length ? labels.join("  ·  ") : "EMPTY";
      }
    },
    setLootPrompt(message) {
      if (!lootPrompt) return;
      lootPrompt.textContent = message;
      lootPrompt.hidden = !message;
    },
    setMaterials(wood,stone,metal) {
      if(materialCounts)materialCounts.textContent=`WOOD ${wood} · STONE ${stone} · METAL ${metal}`;
    },
    setBuildStatus(active,type,rotation,level=0,message="") {
      if(!buildStatus)return;
      const cost=type==="wall"?"10 WOOD":type==="floor"?"6 WOOD + 2 STONE":"8 WOOD + 2 STONE";
      buildStatus.textContent=active
        ? `BUILD ${type.toUpperCase()} · LEVEL ${level} · ${cost} · ${message||"READY TO PLACE"} · R / WHEEL ROTATE · PGUP / PGDN HEIGHT · CLICK PLACE · B EXIT`
        : "BUILD OFF · B TO TOGGLE · 1 WALL · 2 FLOOR · 3 RAMP · R / WHEEL ROTATE";
      buildStatus.classList.toggle("build-active",active);
      buildStatus.classList.toggle("build-blocked",active&&message.length>0);
    }
  };
}
