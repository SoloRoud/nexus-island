export const GAME_CONFIG = {
  title: "NEXUS ISLAND",
  version: "0.1.0",
  server: { defaultPort: 2567, healthPath: "/health" },
  rendering: { targetFrameRate: 60, maxDeltaSeconds: 0.05 }
} as const;

export const QUALITY_PROFILES = {
  low: { pixelRatioCap: 1, shadows: false, shadowMapSize: 512 },
  medium: { pixelRatioCap: 1.35, shadows: true, shadowMapSize: 1024 },
  high: { pixelRatioCap: 1.75, shadows: true, shadowMapSize: 2048 }
} as const;
