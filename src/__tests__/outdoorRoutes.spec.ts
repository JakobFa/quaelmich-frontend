import { describe, expect, it } from 'vitest'

import {
  GpxError,
  elevationGain,
  haversine,
  matchingRoutes,
  parseGpx,
  type OutdoorRoute,
} from '../plan/outdoorRoutes'
import type { RouteDistance } from '../plan/routeDistance'

/** Punkte nach Norden: 0,01° Breite ≈ 1,11 km */
function gpx(elevations: number[], tag: 'trkpt' | 'rtept' = 'trkpt', name = 'Hausrunde') {
  const points = elevations
    .map((ele, i) => `<${tag} lat="${52 + i * 0.01}" lon="13.4"><ele>${ele}</ele></${tag}>`)
    .join('')
  const body =
    tag === 'trkpt'
      ? `<trk><name>${name}</name><trkseg>${points}</trkseg></trk>`
      : `<rte>${points}</rte>`
  return `<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1">${body}</gpx>`
}

describe('GPX auslesen', () => {
  it('misst Länge und Höhenmeter', () => {
    const summary = parseGpx(gpx([100, 120, 110, 160, 150, 100]))
    expect(summary.name).toBe('Hausrunde')
    expect(summary.distanceMeters).toBeGreaterThan(5500)
    expect(summary.distanceMeters).toBeLessThan(5600)
    // 100→120 (+20), 110→160 (+50)
    expect(summary.elevationGainMeters).toBe(70)
  })

  it('liest auch Routen (rtept) ohne Namen', () => {
    const summary = parseGpx(gpx([0, 0, 0], 'rtept'))
    expect(summary.name).toBeNull()
    expect(summary.distanceMeters).toBeGreaterThan(2000)
  })

  it('meldet kaputte oder leere Dateien', () => {
    expect(() => parseGpx('kein xml <')).toThrow(GpxError)
    expect(() => parseGpx('<gpx></gpx>')).toThrow(GpxError)
  })

  it('ignoriert Rauschen in der Höhe', () => {
    expect(elevationGain([100, 101, 100, 102, 100, 101])).toBe(0)
    expect(elevationGain([100, 105, 103, 108])).toBe(10)
  })

  it('rechnet Abstände wie auf der Erde', () => {
    expect(haversine(52, 13.4, 53, 13.4)).toBeGreaterThan(111_000)
    expect(haversine(52, 13.4, 53, 13.4)).toBeLessThan(111_400)
  })
})

describe('passende Runden', () => {
  const distance: RouteDistance = {
    road: { low: 50, high: 60 },
    gravel: { low: 40, high: 50 },
    fromOwnFtp: true,
  }
  const route = (
    id: string,
    km: number,
    hm: number,
    surface: OutdoorRoute['surface'],
    starred = false,
  ) =>
    ({
      id,
      source: 'STRAVA',
      name: id,
      distanceKm: km,
      elevationGainMeters: hm,
      surface,
      url: null,
      starred,
    }) as OutdoorRoute

  it('nimmt Länge je Untergrund und begrenzt die Höhenmeter', () => {
    const routes = [
      route('passt', 55, 300, 'ROAD'),
      route('zu-kurz', 30, 100, 'ROAD'),
      route('zu-steil', 56, 1500, 'ROAD'),
      route('gravel', 45, 200, 'GRAVEL'),
      route('gravel-zu-lang', 58, 200, 'GRAVEL'),
    ]
    const ids = matchingRoutes(routes, distance, { maxElevation: 550, climb: null, text: '' }).map(
      (m) => m.route.id,
    )
    expect(ids).toEqual(['passt', 'gravel'])
  })

  it('lässt etwas Spielraum und sortiert nach der Mitte, Stern bei Gleichstand vorne', () => {
    const routes = [
      route('rand', 63, 0, 'ROAD'),
      route('mitte', 55, 0, 'ROAD'),
      route('stern', 55, 0, 'ROAD', true),
    ]
    const ids = matchingRoutes(routes, distance, null).map((m) => m.route.id)
    expect(ids).toEqual(['stern', 'mitte', 'rand'])
  })

  it('zeigt höchstens drei', () => {
    const routes = Array.from({ length: 6 }, (_, i) => route(`r${i}`, 55, 0, 'ROAD'))
    expect(matchingRoutes(routes, distance, null)).toHaveLength(3)
  })
})
