/** Hält den Bildschirm an, solange das Training läuft (Wake Lock); ohne Unterstützung geht es auch ohne */
export class ScreenLock {
  private wakeLock: WakeLockSentinel | null = null

  async keepOn() {
    try {
      this.wakeLock = (await navigator.wakeLock?.request('screen')) ?? null
    } catch {
      this.wakeLock = null // z. B. Akku-Sparmodus – dann eben ohne
    }
  }

  release() {
    void this.wakeLock?.release().catch(() => undefined)
    this.wakeLock = null
  }
}
