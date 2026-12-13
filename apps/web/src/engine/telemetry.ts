export class FrameTelemetry {
  private frames = 0;
  private elapsed = 0;
  private currentFps = 0;

  update(deltaSeconds: number): number {
    this.frames += 1;
    this.elapsed += deltaSeconds;

    if (this.elapsed >= 0.5) {
      this.currentFps = Math.round(this.frames / this.elapsed);
      this.frames = 0;
      this.elapsed = 0;
    }

    return this.currentFps;
  }
}
