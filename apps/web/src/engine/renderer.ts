import * as THREE from "three";
import { QUALITY_PROFILES } from "@nexus-island/game-config";
import type { QualityPreset } from "@nexus-island/game-types";

export function createRenderer(host: HTMLElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "game-canvas";
  renderer.domElement.setAttribute("aria-label", "Vista 3D interactiva de NEXUS ISLAND");
  host.appendChild(renderer.domElement);

  return renderer;
}

export function applyQualityProfile(
  renderer: THREE.WebGLRenderer,
  preset: QualityPreset
): void {
  const profile = QUALITY_PROFILES[preset];
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.pixelRatioCap));
  renderer.shadowMap.enabled = profile.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}
