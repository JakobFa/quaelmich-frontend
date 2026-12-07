import type { PlanWeek } from './weeks'
import type { Phase } from '../types/plan'

/**
 * Die Saison als Steigungsprofil: Die Höhe ist die geplante Belastung der Woche. Harte Wochen sind Anstiege,
 * Erholungswochen Abfahrten. Alle Werte in Prozent der Breite bzw. Höhe, x = 0 ist der Planstart.
 */
export type ProfilePoint = { x: number; y: number }

const DAY_MS = 24 * 60 * 60 * 1000
/** Auch eine Woche ohne Belastung liegt ein Stück über dem unteren Rand */
const GROUND = 12

/** Ein Punkt in der Mitte jeder Woche, dazu Anfang und Ende auf der Höhe der Randwochen */
export function profilePoints(weeks: PlanWeek[]): ProfilePoint[] {
  if (weeks.length === 0) return []
  const max = Math.max(1, ...weeks.map((week) => week.totalTss))
  const points = weeks.map((week, index) => ({
    x: ((index + 0.5) / weeks.length) * 100,
    y: GROUND + (week.totalTss / max) * (100 - GROUND),
  }))
  return [{ x: 0, y: points[0]!.y }, ...points, { x: 100, y: points[points.length - 1]!.y }]
}

/** Höhe des Profils an der Stelle x */
export function heightAt(points: ProfilePoint[], x: number): number {
  const next = points.findIndex((point) => point.x >= x)
  if (next <= 0) return points[Math.max(0, next)]?.y ?? 0
  const a = points[next - 1]!
  const b = points[next]!
  const t = (x - a.x) / (b.x - a.x)
  return a.y + (b.y - a.y) * t * t * (3 - 2 * t)
}

/**
 * Das Profil als runde Hügel (SVG-Pfad, y nach unten): In jeder Woche läuft die Linie waagerecht.
 * Die Stützpunkte liegen auf Drittel, dadurch passt die Kurve genau zu {@link heightAt}.
 */
export function ridgePath(points: ProfilePoint[]): string {
  const at = (x: number, y: number) => `${x.toFixed(2)} ${(100 - y).toFixed(2)}`
  return points
    .map((b, index) => {
      const a = points[index - 1]
      if (!a) return `M${at(b.x, b.y)}`
      const third = (b.x - a.x) / 3
      return `C${at(a.x + third, a.y)} ${at(b.x - third, b.y)} ${at(b.x, b.y)}`
    })
    .join('')
}

/** Mitte des Tages auf der Strecke, vor dem Start 0, nach dem Ende 100 */
export function dayPosition(weeks: PlanWeek[], iso: string): number {
  if (weeks.length === 0) return 0
  const days = Math.round((Date.parse(iso) - Date.parse(weeks[0]!.monday)) / DAY_MS) + 0.5
  return Math.min(100, Math.max(0, (days / (weeks.length * 7)) * 100))
}

/** Phase jeder Woche; Wochen ohne Workouts (z. B. ganz am Ende) bekommen die der Woche davor */
export function weekPhases(weeks: PlanWeek[]): Phase[] {
  let phase: Phase = 'BASE'
  return weeks.map((week, index) => {
    phase = week.phase ?? (index === weeks.length - 1 ? 'TAPER' : phase)
    return phase
  })
}

export type PhaseLabel = { phase: Phase; text: string; start: number; width: number; row: number }

/** Schmalste Breite des Profils (Handy) und ungefähre Breite eines Buchstabens, beides in Pixeln */
const NARROW_WIDTH = 288
const LETTER_WIDTH = 6.2

/**
 * Beschriftung unter dem Profil, je Phase an ihrem Anfang. Erholungswochen sieht man als Tal, sie brauchen keine.
 * Kurze Phasen am Ende weichen in die zweite Zeile aus, damit sich nichts überdeckt.
 */
export function phaseLabelsFor(phases: Phase[], names: Record<Phase, string>): PhaseLabel[] {
  const labels: PhaseLabel[] = []
  const rowEnds = [0, 0]
  let last: Phase | null = null
  phases.forEach((phase, index) => {
    if (phase === 'RECOVERY' || phase === last) return
    last = phase
    const text = names[phase]
    const width = text.length * LETTER_WIDTH
    const share = (width / NARROW_WIDTH) * 100
    const start = (index / phases.length) * 100
    const left = Math.max(0, Math.min(start, 100 - share))
    const row = rowEnds.findIndex((end) => end <= left)
    if (row < 0) return
    rowEnds[row] = left + share
    labels.push({ phase, text, start, width, row })
  })
  return labels
}
