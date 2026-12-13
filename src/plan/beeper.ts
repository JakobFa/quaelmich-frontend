/**
 * Töne im Player (3-2-1 vor jedem Wechsel, Wechsel, Ende). Browser erlauben Ton erst nach einem Klick – deshalb
 * unlock() beim Start.
 */
export class Beeper {
  private audio: AudioContext | null = null

  unlock() {
    try {
      this.audio ??= new AudioContext()
      void this.audio.resume()
    } catch {
      this.audio = null
    }
  }

  beep(frequency: number, seconds: number) {
    const audio = this.audio
    if (!audio) return
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.25, audio.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds)
    oscillator.connect(gain).connect(audio.destination)
    oscillator.start()
    oscillator.stop(audio.currentTime + seconds)
  }

  close() {
    void this.audio?.close().catch(() => undefined)
  }
}
