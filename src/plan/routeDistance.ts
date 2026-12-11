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
  return climbSpeed(watts, totalKg, surface, 0)
}

/** Wie flatSpeed, aber bergauf mit dieser Steigung (0.06 = 6 %) */
export function climbSpeed(
  watts: number,
  totalKg: number,
  surface: Surface,
  grade: number,
): number {
  if (watts <= 0) return 0
  const { cda, crr } = SURFACES[surface]
  const air = 0.5 * AIR_DENSITY * cda
  const rolling = (crr + grade) * totalKg * GRAVITY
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

function rangeFor(
  steps: WorkoutStep[],
  ftp: number,
  totalKg: number,
  surface: Surface,
): DistanceRange {
  const meters = steps.reduce((sum, step) => {
    const percent = (step.powerStartPercent + step.powerEndPercent) / 2
    return sum + flatSpeed((percent / 100) * ftp, totalKg, surface) * step.durationSeconds
  }, 0)
  const [low, high] = SURFACES[surface].share
  return roundRange((meters * low) / 1000, (meters * high) / 1000)
}

/** FTP und Gesamtgewicht, mit denen gerechnet wird */
function riderOf({ ftp, weightKg, level }: Omit<RouteDistanceInput, 'steps'>) {
  const ownFtp = ftp != null && ftp > 0
  const usedFtp = ownFtp ? ftp : level ? LEVEL_FTP[level] : DEFAULT_FTP
  const riderKg =
    weightKg != null && weightKg >= 30 && weightKg <= 200 ? weightKg : DEFAULT_RIDER_KG
  return { ownFtp, ftp: usedFtp, totalKg: riderKg + BIKE_KG }
}

export type RouteDistanceInput = {
  steps: WorkoutStep[]
  ftp?: number | null
  weightKg?: number | null
  level?: Level | null
}

/** Kilometer-Spanne für Straße und Gravel; null, wenn das Workout keine Abschnitte hat */
export function routeDistance({
  steps,
  ftp,
  weightKg,
  level,
}: RouteDistanceInput): RouteDistance | null {
  const seconds = steps.reduce((sum, step) => sum + step.durationSeconds, 0)
  if (seconds <= 0) return null
  const rider = riderOf({ ftp, weightKg, level })
  return {
    road: rangeFor(steps, rider.ftp, rider.totalKg, 'ROAD'),
    gravel: rangeFor(steps, rider.ftp, rider.totalKg, 'GRAVEL'),
    fromOwnFtp: rider.ownFtp,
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

// ---------- Höhenmeter ----------

/**
 * Wie viele Höhenmeter passen zur Einheit? Lockeres Fahren verträgt nur wenig, denn am Anstieg steigt die Leistung
 * schnell über die Zone. Bei Intervallen ist ein Anstieg dagegen praktisch: Er hält die Leistung konstant. Dann
 * rechnen wir aus, wie lang ein Anstieg mit typischer Steigung für das längste Intervall sein muss.
 */
export type Climb = {
  /** Länge des längsten Intervalls */
  minutes: number
  /** Steigung in % */
  gradePercent: number
  /** so lang ist der Anstieg bei der Zielleistung (km, eine Nachkommastelle) */
  lengthKm: number
  /** so viele Höhenmeter hat er (auf 5 gerundet) */
  elevation: number
  /** wie oft man ihn fährt */
  repeats: number
}

export type ElevationAdvice = {
  /** höchstens so viele Höhenmeter für die ganze Runde; null = egal bzw. ergibt sich aus den Anstiegen */
  maxElevation: number | null
  /** passender Anstieg für die Intervalle */
  climb: Climb | null
  /** kurze Erklärung */
  text: string
}

/** höchstens so viele Höhenmeter je Kilometer, damit die Zone hält */
const ELEVATION_PER_KM: Partial<Record<WorkoutType, number>> = {
  RECOVERY: 5,
  SPRINT: 5,
  ENDURANCE: 10,
  LONG_RIDE: 10,
  TEMPO: 12,
  SWEET_SPOT: 12,
  THRESHOLD: 12,
  OVER_UNDER: 12,
}

/** Steigung des Anstiegs für die Intervalle */
const CLIMB_GRADE: Partial<Record<WorkoutType, number>> = {
  TEMPO: 0.04,
  SWEET_SPOT: 0.04,
  THRESHOLD: 0.05,
  OVER_UNDER: 0.05,
  VO2MAX: 0.06,
  ANAEROBIC: 0.07,
}

function roundTo(value: number, step: number) {
  return Math.max(step, Math.round(value / step) * step)
}

/** Der Anstieg für das längste Intervall – null ohne Intervalle oder bei sehr kurzen (unter 1 min) */
function climbFor(steps: WorkoutStep[], grade: number, ftp: number, totalKg: number): Climb | null {
  const intervals = steps.filter((step) => step.kind === 'INTERVAL')
  if (intervals.length === 0) return null
  const longest = intervals.reduce((a, b) => (b.durationSeconds > a.durationSeconds ? b : a))
  if (longest.durationSeconds < 60) return null
  const percent = (longest.powerStartPercent + longest.powerEndPercent) / 2
  const meters = climbSpeed((percent / 100) * ftp, totalKg, 'ROAD', grade) * longest.durationSeconds
  return {
    minutes: Math.round(longest.durationSeconds / 60),
    gradePercent: Math.round(grade * 100),
    lengthKm: Math.round(meters / 100) / 10,
    elevation: roundTo(meters * grade, 5),
    repeats: intervals.filter((step) => step.durationSeconds >= longest.durationSeconds * 0.8)
      .length,
  }
}

export function elevationAdvice(
  type: WorkoutType,
  input: RouteDistanceInput,
): ElevationAdvice | null {
  const distance = routeDistance(input)
  if (!distance || type === 'FTP_TEST') return null
  const rider = riderOf(input)
  const middleKm = (distance.road.low + distance.road.high) / 2
  const perKm = ELEVATION_PER_KM[type]
  const grade = CLIMB_GRADE[type]
  const climb = grade ? climbFor(input.steps, grade, rider.ftp, rider.totalKg) : null
  const maxElevation = perKm ? roundTo(middleKm * perKm, 50) : null

  let text: string
  if (type === 'RECOVERY' || type === 'SPRINT') {
    text = `Möglichst flach: höchstens etwa ${maxElevation} hm.`
  } else if (type === 'ENDURANCE' || type === 'LONG_RIDE') {
    text = `Höchstens etwa ${maxElevation} hm. An Anstiegen kleiner Gang, damit du in Zone 2 bleibst.`
  } else if (climb && maxElevation) {
    text = `Insgesamt höchstens etwa ${maxElevation} hm, oder ein gleichmäßiger Anstieg für die Blöcke.`
  } else if (climb) {
    const total = roundTo(climb.elevation * climb.repeats, 50)
    text = `Ein Anstieg zum Wiederholen, zusammen etwa ${total} hm. Die Runde wird dadurch kürzer.`
  } else {
    text = maxElevation
      ? `Höchstens etwa ${maxElevation} hm.`
      : 'Die Höhenmeter sind hier nicht so wichtig.'
  }
  return { maxElevation, climb, text }
}

export function formatClimb(climb: Climb): string {
  const km = climb.lengthKm.toLocaleString('de-DE')
  return `${climb.minutes} min bergauf: etwa ${km} km mit ${climb.gradePercent} % (${climb.elevation} hm)`
}

// ---------- Routenplaner ----------

/** Planer zum Selbstbauen der Runde – öffnen nur den Planer, eine Länge lässt sich per Link nicht übergeben */
export const ROUTE_PLANNERS = [
  { name: 'Komoot', url: 'https://www.komoot.com/de-de/plan' },
  { name: 'Strava', url: 'https://www.strava.com/maps/create' },
  { name: 'RideWithGPS', url: 'https://ridewithgps.com/routes/new' },
] as const
