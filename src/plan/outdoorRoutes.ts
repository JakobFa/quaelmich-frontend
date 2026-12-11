import type { DistanceRange, ElevationAdvice, RouteDistance } from './routeDistance'

/**
 * Eigene Runden für draußen: Strava-Routen (vom Backend gelesen) und Runden aus GPX-Dateien. Aus einer GPX-Datei
 * liest schon der Browser Länge und Höhenmeter; ans Backend gehen nur diese Zahlen, nie die GPS-Punkte.
 */

export type RouteSurface = 'ROAD' | 'GRAVEL' | 'MIXED' | 'MTB'

export const routeSurfaceLabels: Record<RouteSurface, string> = {
  ROAD: 'Straße',
  GRAVEL: 'Gravel',
  MIXED: 'Gemischt',
  MTB: 'MTB',
}

export type OutdoorRoute = {
  /** "strava-123" oder "gpx-5" */
  id: string
  source: 'STRAVA' | 'GPX'
  name: string
  distanceKm: number
  elevationGainMeters: number
  surface: RouteSurface
  /** Link zu Strava, bei GPX-Runden null */
  url: string | null
  starred: boolean
}

export type OutdoorRoutes = {
  stravaConnected: boolean
  /** private Strava-Routen nur mit der Erlaubnis read_all */
  stravaPrivateRoutes: boolean
  /** Strava hat gerade nicht geantwortet */
  stravaFailed: boolean
  routes: OutdoorRoute[]
}

// ---------- GPX auslesen ----------

export type GpxSummary = {
  name: string | null
  distanceMeters: number
  elevationGainMeters: number
}

const EARTH_RADIUS = 6_371_000

/** Abstand zweier Punkte auf der Erde in Metern (Haversine) */
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLon = (lon2 - lon1) * rad
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(a)))
}

/**
 * Höhenmeter bergauf. Höhendaten rauschen; darum zählt ein Anstieg erst, wenn es mindestens 3 m höher geht als am
 * letzten tiefsten Punkt (so rechnen auch die meisten Radcomputer ungefähr).
 */
export function elevationGain(elevations: number[], threshold = 3): number {
  if (elevations.length < 2) return 0
  let gain = 0
  let reference = elevations[0]!
  for (const value of elevations.slice(1)) {
    if (value >= reference + threshold) {
      gain += value - reference
      reference = value
    } else if (value < reference) {
      reference = value
    }
  }
  return gain
}

export class GpxError extends Error {}

/** Liest eine GPX-Datei (Track oder Route); wirft GpxError, wenn es keine brauchbare Strecke ist */
export function parseGpx(text: string): GpxSummary {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length > 0)
    throw new GpxError('Keine gültige GPX-Datei.')
  let points = Array.from(doc.getElementsByTagName('trkpt'))
  if (points.length < 2) points = Array.from(doc.getElementsByTagName('rtept'))
  if (points.length < 2) throw new GpxError('In der Datei ist keine Strecke.')

  let distance = 0
  const elevations: number[] = []
  let previous: [number, number] | null = null
  for (const point of points) {
    const lat = Number(point.getAttribute('lat'))
    const lon = Number(point.getAttribute('lon'))
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue
    if (previous) distance += haversine(previous[0], previous[1], lat, lon)
    previous = [lat, lon]
    const ele = point.getElementsByTagName('ele')[0]?.textContent
    if (ele != null && ele.trim() !== '' && Number.isFinite(Number(ele)))
      elevations.push(Number(ele))
  }
  if (distance < 500) throw new GpxError('Die Strecke ist kürzer als 500 m.')

  const nameElement =
    doc.querySelector('metadata > name') ??
    doc.querySelector('trk > name') ??
    doc.querySelector('rte > name')
  const name = nameElement?.textContent?.trim() || null
  return {
    name,
    distanceMeters: Math.round(distance),
    elevationGainMeters: Math.round(elevationGain(elevations)),
  }
}

// ---------- passende Runden ----------

/** etwas Spielraum um die Spanne, damit eine 62-km-Runde bei 50–60 km nicht herausfällt */
const DISTANCE_SLACK = 0.1
const ELEVATION_SLACK = 1.25

export type RouteMatch = { route: OutdoorRoute; range: DistanceRange }

function rangeOf(route: OutdoorRoute, distance: RouteDistance): DistanceRange {
  return route.surface === 'ROAD' ? distance.road : distance.gravel
}

/**
 * Runden, die zur Einheit passen: Länge in der Spanne des passenden Untergrunds (±10 %), Höhenmeter nicht deutlich
 * über der Empfehlung. Die besten zuerst: nah an der Mitte der Spanne, mit Stern bei Strava vorne bei Gleichstand.
 */
export function matchingRoutes(
  routes: OutdoorRoute[],
  distance: RouteDistance,
  advice: ElevationAdvice | null,
  limit = 3,
): RouteMatch[] {
  return routes
    .map((route) => ({ route, range: rangeOf(route, distance) }))
    .filter(({ route, range }) => {
      const fitsDistance =
        route.distanceKm >= range.low * (1 - DISTANCE_SLACK) &&
        route.distanceKm <= range.high * (1 + DISTANCE_SLACK)
      const maxElevation = advice?.maxElevation
      const fitsElevation =
        maxElevation == null || route.elevationGainMeters <= maxElevation * ELEVATION_SLACK
      return fitsDistance && fitsElevation
    })
    .sort((a, b) => {
      const offset = (m: RouteMatch) =>
        Math.abs(m.route.distanceKm - (m.range.low + m.range.high) / 2) /
        (m.range.high - m.range.low)
      const diff = offset(a) - offset(b)
      if (Math.abs(diff) > 0.05) return diff
      return Number(b.route.starred) - Number(a.route.starred)
    })
    .slice(0, limit)
}

export function describeRoute(route: OutdoorRoute): string {
  return `${route.distanceKm.toLocaleString('de-DE')} km · ${route.elevationGainMeters} hm · ${routeSurfaceLabels[route.surface]}`
}
