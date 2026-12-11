import type { Level } from '../types/athlete'
import type { WorkoutStep, WorkoutType } from '../types/workout'

/**
 * Kilometer-Empfehlung für draußen: Wie lang sollte eine Runde sein, damit die geplante Einheit hineinpasst?
 *
 * So wird gerechnet:
 * 1. Für jeden Abschnitt des Workouts die Leistung in Watt: % FTP × FTP. Ohne FTP (z. B. im Puls-Modus) eine
 *    typische FTP für das Niveau des Fahrers.
 * 2. Aus der Leistung die Geschwindigkeit auf flacher Strecke ohne Wind, mit der üblichen Formel aus Luft- und
 *    Rollwiderstand: P = ½ · ρ · CdA · v³ + Crr · m · g · v. Straße und Gravel unterscheiden sich im Rollwiderstand
 *    (Crr) und in der Sitzposition (CdA).
 * 3. Diese Geschwindigkeit gilt nur im Idealfall. Kurven, Kreuzungen, Wellen, Wind und Untergrund kosten Tempo. Darum
 *    eine Spanne: das untere Ende für hügelige oder windige Runden, das obere für flache und freie Strecken.
 * 4. Strecke = Summe aus Geschwindigkeit × Dauer aller Abschnitte, auf glatte Werte gerundet (2 oder 5 km).
 *
 * Grenzen: Die Spanne gilt für Fahrzeit, Pausen an der Ampel oder im Café kommen dazu. Echte Berge (viele Höhenmeter
 * pro Kilometer) machen die Runde deutlich kürzer als das untere Ende. Allein gefahren; in der Gruppe im Windschatten
 * wird es länger. Die Werte sind eine Planungshilfe, keine Vorhersage.
 */

export type Surface = 'ROAD' | 'GRAVEL'

export type DistanceRange = { low: number; high: number }

export type RouteDistance = {
  road: DistanceRange
  gravel: DistanceRange
  /** true = mit der FTP des Fahrers gerechnet, false = mit einer typischen FTP für sein Niveau */
  fromOwnFtp: boolean
}

/** Luftdichte in kg/m³ (etwa 15 °C auf 300 m Höhe) */
const AIR_DENSITY = 1.2
const GRAVITY = 9.81
/** Gewicht Fahrrad plus Kleidung, Flaschen und Werkzeug */
const BIKE_KG = 10
/** ohne Angabe: durchschnittliches Körpergewicht */
const DEFAULT_RIDER_KG = 75

type SurfaceModel = {
  /** Luftwiderstandsfläche in m² (Hände am Oberlenker) */
  cda: number
  /** Rollwiderstand */
  crr: number
  /** Anteil der Ideal-Geschwindigkeit, der im Schnitt übrig bleibt: [hügelig/windig, flach/frei] */
  share: [number, number]
}

const SURFACES: Record<Surface, SurfaceModel> = {
  // Rennrad mit 28-mm-Reifen auf gutem Asphalt
  ROAD: { cda: 0.32, crr: 0.005, share: [0.8, 0.95] },
  // Gravelbike mit 40-mm-Reifen auf gemischten Wegen (Schotter, Waldweg, Stücke Asphalt), aufrechter
  GRAVEL: { cda: 0.36, crr: 0.012, share: [0.75, 0.92] },
}

/** Typische FTP je Niveau, wenn keine eigene bekannt ist */
const LEVEL_FTP: Record<Level, number> = {
  BEGINNER: 160,
  HOBBY: 210,
  AMBITIOUS: 260,
  PERFORMANCE: 310,
}
const DEFAULT_FTP = 210

/** Geschwindigkeit in m/s bei dieser Leistung auf flacher Strecke ohne Wind (Newton-Verfahren) */
export function flatSpeed(watts: number, totalKg: number, surface: Surface): number {
  if (watts <= 0) return 0
  const { cda, crr } = SURFACES[surface]
  const air = 0.5 * AIR_DENSITY * cda
  const rolling = crr * totalKg * GRAVITY
  let v = 8
  for (let i = 0; i < 30; i++) {
    const f = air * v ** 3 + rolling * v - watts
    const slope = 3 * air * v ** 2 + rolling
    const next = v - f / slope
    if (Math.abs(next - v) < 1e-6) return next
    v = next
  }
  return v
}

/** Auf glatte Werte runden: unter 30 km auf ganze 2 km, darüber auf 5 km – immer mit echter Spanne */
function roundRange(low: number, high: number): DistanceRange {
  const step = high < 30 ? 2 : 5
  const roundedLow = Math.max(step, Math.round(low / step) * step)
  return { low: roundedLow, high: Math.max(roundedLow + step, Math.round(high / step) * step) }
}

function rangeFor(steps: WorkoutStep[], ftp: number, totalKg: number, surface: Surface): DistanceRange {
  const meters = steps.reduce((sum, step) => {
    const percent = (step.powerStartPercent + step.powerEndPercent) / 2
    return sum + flatSpeed((percent / 100) * ftp, totalKg, surface) * step.durationSeconds
  }, 0)
  const [low, high] = SURFACES[surface].share
  return roundRange((meters * low) / 1000, (meters * high) / 1000)
}

export type RouteDistanceInput = {
  steps: WorkoutStep[]
  ftp?: number | null
  weightKg?: number | null
  level?: Level | null
}

/** Kilometer-Spanne für Straße und Gravel; null, wenn das Workout keine Abschnitte hat */
export function routeDistance({ steps, ftp, weightKg, level }: RouteDistanceInput): RouteDistance | null {
  const seconds = steps.reduce((sum, step) => sum + step.durationSeconds, 0)
  if (seconds <= 0) return null
  const ownFtp = ftp != null && ftp > 0
  const usedFtp = ownFtp ? ftp : level ? LEVEL_FTP[level] : DEFAULT_FTP
  const riderKg = weightKg != null && weightKg >= 30 && weightKg <= 200 ? weightKg : DEFAULT_RIDER_KG
  const totalKg = riderKg + BIKE_KG
  return {
    road: rangeFor(steps, usedFtp, totalKg, 'ROAD'),
    gravel: rangeFor(steps, usedFtp, totalKg, 'GRAVEL'),
    fromOwnFtp: ownFtp,
  }
}

export function formatRange(range: DistanceRange): string {
  return `${range.low}–${range.high} km`
}

/** Kurzer Tipp, wie man die Einheit draußen fährt – je nach Trainingsart */
export function outdoorTip(type: WorkoutType): string {
  switch (type) {
    case 'RECOVERY':
    case 'ENDURANCE':
    case 'LONG_RIDE':
      return 'Am besten eine flache bis wellige Runde, damit du an Anstiegen nicht über die Zone kommst.'
    case 'TEMPO':
    case 'SWEET_SPOT':
    case 'THRESHOLD':
    case 'OVER_UNDER':
      return 'Für die Blöcke hilft ein langes Stück ohne Ampeln und Kreuzungen – oder ein gleichmäßiger Anstieg.'
    case 'VO2MAX':
    case 'ANAEROBIC':
      return 'Die Intervalle gehen gut an einem Anstieg, den du mehrmals fährst. Dann wird die Runde kürzer.'
    case 'SPRINT':
      return 'Für die Sprints ein ruhiges, gerades Stück mit freier Sicht und ohne Verkehr suchen.'
    case 'FTP_TEST':
      return 'Den Rampentest besser auf der Rolle fahren: Draußen lässt sich die Leistung kaum so genau steigern.'
  }
}
