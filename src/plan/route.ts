import type { PlanWeek } from './weeks'
import type { Phase } from '../types/plan'

/**
 * Die Saison als Strecke wie auf einer Tourkarte: jede Woche ein Etappenort, am Ende das Ziel.
 * Die Strecke läuft in Serpentinen von unten nach oben, damit auch lange Pläne aufs Handy passen.
 */
export type RoutePoint = { x: number; y: number }

export const ROUTE_WIDTH = 390
const ROW_HEIGHT = 74
const MARGIN_X = 34
const MARGIN_TOP = 44
const MARGIN_BOTTOM = 40

/** Ab so vielen Wochen bekommen Erholungswochen keine Beschriftung mehr, sonst wird es zu voll */
export const LONG_PLAN_WEEKS = 13

function stopsPerRow(stops: number) {
  if (stops <= LONG_PLAN_WEEKS) return 4
  return stops <= 30 ? 6 : 8
}

/** Punkte für alle Wochen und dahinter das Ziel */
export function routePoints(weekCount: number): { points: RoutePoint[]; height: number } {
  const stops = weekCount + 1
  const perRow = stopsPerRow(stops)
  const rows = Math.ceil(stops / perRow)
  const height = MARGIN_TOP + (rows - 1) * ROW_HEIGHT + MARGIN_BOTTOM
  const step = (ROUTE_WIDTH - 2 * MARGIN_X) / (perRow - 1)
  const points = Array.from({ length: stops }, (_, index) => {
    const row = Math.floor(index / perRow)
    const column = index % perRow
    return {
      x: MARGIN_X + step * (row % 2 === 0 ? column : perRow - 1 - column),
      // leichtes Auf und Ab, damit es nach Straße aussieht und nicht nach Tabelle
      y: height - MARGIN_BOTTOM - row * ROW_HEIGHT - Math.sin(index * 2.1) * 9,
    }
  })
  return { points, height }
}

/** Weiche Linie durch die Punkte von Index from bis to */
export function routePath(points: RoutePoint[], from: number, to: number): string {
  const start = points[from]
  if (!start || to <= from) return ''
  const n = (value: number) => value.toFixed(1)
  let path = `M${n(start.x)} ${n(start.y)}`
  for (let i = from; i < to; i++) {
    const a = points[i]!
    const b = points[i + 1]!
    const before = points[i - 1] ?? a
    const after = points[i + 2] ?? b
    const bend = 0.18
    path += `C${n(a.x + (b.x - before.x) * bend)} ${n(a.y + (b.y - before.y) * bend)} ${n(b.x - (after.x - a.x) * bend)} ${n(b.y - (after.y - a.y) * bend)} ${n(b.x)} ${n(b.y)}`
  }
  return path
}

export type RouteStop = {
  index: number
  monday: string
  phase: Phase
  /** Phase nur dort beschriften, wo sie wechselt */
  showPhase: boolean
  /** Event unterwegs, nicht das Ziel am Ende */
  eventName: string | null
}

/** Wochen ohne Workouts (z. B. ganz am Ende) bekommen die Phase der Woche davor */
export function routeStops(weeks: PlanWeek[]): RouteStop[] {
  const isLong = weeks.length >= LONG_PLAN_WEEKS
  let phase: Phase = 'BASE'
  let labelled: Phase | null = null
  return weeks.map((week, index) => {
    const isLast = index === weeks.length - 1
    phase = week.phase ?? (isLast ? 'TAPER' : phase)
    const showPhase = phase !== labelled && !(isLong && phase === 'RECOVERY')
    if (showPhase) labelled = phase
    return {
      index,
      monday: week.monday,
      phase,
      showPhase,
      eventName: isLast ? null : (week.days.find((day) => day.isEvent)?.eventName ?? null),
    }
  })
}
