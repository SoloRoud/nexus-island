import type { QualityPreset, PhysicsSelfTestResult } from "@nexus-island/game-types";
import { GAME_CONFIG } from "@nexus-island/game-config";

export interface HudApi {
  setEngineStatus(status: string): void;
  setPhysicsResult(result: PhysicsSelfTestResult | null): void;
  setFps(fps: number): void;
  setQuality(quality: QualityPreset): void;
}

export function createHud(
  host: HTMLElement,
  initialQuality: QualityPreset,
  onQualityChange: (quality: QualityPreset) => void
): HudApi {
  host.innerHTML = `
    <header class="brand-lockup">
      <div class="brand-mark"><span></span><span></span><span></span></div>
      <div><p class="eyebrow">PROJECT / 001</p><div class="brand-title">NEXUS <b>ISLAND</b></div></div>
    </header>

    <section class="intro-panel">
      <p class="eyebrow">A NEW WORLD IS FORMING</p>
      <h1>THE ISLAND<br><em>AWAKENS.</em></h1>
      <p class="intro-copy">A first look at the world of NEXUS. Explore the preview and watch the foundation come online.</p>
      <div class="phase-chip"><span class="live-dot"></span> FOUNDATION BUILD <b>0.1.0</b></div>
    </section>

    <section class="control-panel">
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
      <div class="diagnostic-row"><span>SCENE</span><b>ISLAND / PREVIEW</b></div>
    </aside>

    <div class="right-rail">
      <div class="coordinates-card"><span>WORLD SECTOR</span><strong>NX · 001</strong><small>ISLAND CORE</small></div>
      <div class="compass">N <i></i> E</div>
    </div>

    <footer class="bottom-bar">
      <div><span class="bottom-kicker">INTERACTION</span><b>DRAG TO ORBIT</b><small>SCROLL TO ZOOM · RESET VIEW TO RECENTER</small></div>
      <div class="bottom-center"><span class="status-pulse"></span> ALL SYSTEMS&nbsp; <b id="footer-status">STARTING</b></div>
      <div class="build-label">NEXUS ISLAND <span>© 2026</span></div>
    </footer>
  `;

  const qualitySelect = host.querySelector<HTMLSelectElement>("#quality-select");
  const resetButton = host.querySelector<HTMLButtonElement>("#reset-camera");
  const diagnosticsToggle = host.querySelector<HTMLButtonElement>("#diagnostics-toggle");
  const diagnosticsPanel = host.querySelector<HTMLElement>("#diagnostics-panel");

  if (qualitySelect) {
    qualitySelect.value = initialQuality;
    qualitySelect.addEventListener("change", () => {
      const value = qualitySelect.value;
      if (value === "low" || value === "medium" || value === "high") {
        onQualityChange(value);
      }
    });
  }

  diagnosticsToggle?.addEventListener("click", () => {
    if (!diagnosticsPanel) return;
    diagnosticsPanel.hidden = !diagnosticsPanel.hidden;
    diagnosticsToggle.querySelector("span")!.textContent = diagnosticsPanel.hidden ? "+" : "−";
  });

  resetButton?.addEventListener("click", () => {
    window.dispatchEvent(new CustomEvent("nexus-reset-camera"));
  });

  const statusElement = host.querySelector<HTMLElement>("#engine-status");
  const physicsElement = host.querySelector<HTMLElement>("#physics-status");
  const fpsElement = host.querySelector<HTMLElement>("#fps-value");
  const footerElement = host.querySelector<HTMLElement>("#footer-status");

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
      if (qualitySelect) qualitySelect.value = quality;
    }
  };
}
