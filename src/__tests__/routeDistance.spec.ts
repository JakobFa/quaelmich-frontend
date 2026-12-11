import { describe, expect, it } from 'vitest'

import { flatSpeed, formatRange, outdoorTip, routeDistance } from '../plan/routeDistance'
import type { WorkoutStep } from '../types/workout'

const step = (kind: WorkoutStep['kind'], minutes: number, start: number, end = start): WorkoutStep => ({
  kind,
  durationSeconds: minutes * 60,
  powerStartPercent: start,
  powerEndPercent: end,
})

const kmh = (metersPerSecond: number) => metersPerSecond * 3.6

/** 2 Stunden Grundlage bei 65 % FTP */
const endurance = [step('WARMUP', 10, 50, 65), step('STEADY', 100, 65), step('COOLDOWN', 10, 50)]

/** 1 Stunde VO2max: 5 × 4 min bei 115 %, dazwischen 4 min locker */
const vo2max = [
  step('WARMUP', 15, 50, 70),
  ...Array.from({ length: 5 }, () => [step('INTERVAL', 4, 115), step('RECOVERY', 4, 50)]).flat(),
  step('COOLDOWN', 5, 50),
]

describe('flatSpeed', () => {
  it('liefert übliche Geschwindigkeiten auf der Straße', () => {
    // 150 W, 85 kg: ein lockerer Hobbyfahrer im Flachen fährt um die 30 km/h
    expect(kmh(flatSpeed(150, 85, 'ROAD'))).toBeGreaterThan(28)
    expect(kmh(flatSpeed(150, 85, 'ROAD'))).toBeLessThan(32)
    // 300 W: knapp 40 km/h
    expect(kmh(flatSpeed(300, 85, 'ROAD'))).toBeGreaterThan(36)
    expect(kmh(flatSpeed(300, 85, 'ROAD'))).toBeLessThan(41)
  })

  it('ist auf Gravel bei gleicher Leistung langsamer', () => {
    expect(flatSpeed(180, 85, 'GRAVEL')).toBeLessThan(flatSpeed(180, 85, 'ROAD'))
  })

  it('steigt mit der Leistung, aber nicht im selben Maß', () => {
    const slow = flatSpeed(100, 85, 'ROAD')
    const fast = flatSpeed(200, 85, 'ROAD')
    expect(fast).toBeGreaterThan(slow)
    expect(fast / slow).toBeLessThan(1.5)
  })

  it('ist 0 ohne Leistung', () => {
    expect(flatSpeed(0, 85, 'ROAD')).toBe(0)
  })
})

describe('routeDistance', () => {
  it('empfiehlt für 2 h Grundlage eine plausible Spanne für Straße und Gravel', () => {
    const result = routeDistance({ steps: endurance, ftp: 250, weightKg: 75 })!
    expect(result.fromOwnFtp).toBe(true)
    // im Schnitt etwa 25–29 km/h auf der Straße
    expect(result.road.low).toBeGreaterThanOrEqual(45)
    expect(result.road.high).toBeLessThanOrEqual(65)
    // Gravel kürzer
    expect(result.gravel.high).toBeLessThan(result.road.high)
    expect(result.gravel.low).toBeLessThan(result.road.low)
  })

  it('gibt eine echte Spanne und runde Werte', () => {
    const { road, gravel } = routeDistance({ steps: endurance, ftp: 250, weightKg: 75 })!
    for (const range of [road, gravel]) {
      expect(range.high).toBeGreaterThan(range.low)
      expect(range.low % 5).toBe(0)
      expect(range.high % 5).toBe(0)
    }
  })

  it('rundet kurze Einheiten feiner', () => {
    const { road } = routeDistance({ steps: [step('STEADY', 30, 50)], ftp: 250, weightKg: 75 })!
    expect(road.high).toBeLessThan(30)
    expect(road.low % 2).toBe(0)
    expect(road.high % 2).toBe(0)
  })

  it('wird mit mehr Dauer länger', () => {
    const short = routeDistance({ steps: [step('STEADY', 60, 65)], ftp: 250 })!
    const long = routeDistance({ steps: [step('STEADY', 180, 65)], ftp: 250 })!
    expect(long.road.low).toBeGreaterThan(short.road.high)
  })

  it('wird bei gleicher Dauer mit mehr Intensität länger', () => {
    const easy = routeDistance({ steps: [step('STEADY', 60, 55)], ftp: 250 })!
    const hard = routeDistance({ steps: [step('STEADY', 60, 95)], ftp: 250 })!
    expect(hard.road.low).toBeGreaterThan(easy.road.low)
  })

  it('rechnet mit der eigenen FTP: stärkere Fahrer kommen weiter', () => {
    const weaker = routeDistance({ steps: endurance, ftp: 160, weightKg: 70 })!
    const stronger = routeDistance({ steps: endurance, ftp: 340, weightKg: 70 })!
    expect(stronger.road.low).toBeGreaterThan(weaker.road.low)
  })

  it('nutzt ohne FTP eine typische FTP für das Niveau (z. B. im Puls-Modus)', () => {
    const beginner = routeDistance({ steps: vo2max, ftp: null, level: 'BEGINNER' })!
    const performance = routeDistance({ steps: vo2max, ftp: null, level: 'PERFORMANCE' })!
    const unknown = routeDistance({ steps: vo2max })!
    expect(beginner.fromOwnFtp).toBe(false)
    expect(performance.road.low).toBeGreaterThan(beginner.road.low)
    expect(unknown.road.low).toBeGreaterThanOrEqual(beginner.road.low)
    expect(unknown.road.low).toBeLessThanOrEqual(performance.road.low)
  })

  it('ignoriert unsinnige Gewichte', () => {
    const normal = routeDistance({ steps: endurance, ftp: 250 })!
    const broken = routeDistance({ steps: endurance, ftp: 250, weightKg: 0 })!
    expect(broken).toEqual(normal)
  })

  it('ist null ohne Abschnitte', () => {
    expect(routeDistance({ steps: [], ftp: 250 })).toBeNull()
  })
})

describe('Anzeige', () => {
  it('formatiert die Spanne', () => {
    expect(formatRange({ low: 50, high: 60 })).toBe('50–60 km')
  })

  it('hat für jede Trainingsart einen Tipp', () => {
    expect(outdoorTip('ENDURANCE')).toContain('flach')
    expect(outdoorTip('FTP_TEST')).toContain('Rolle')
  })
})
