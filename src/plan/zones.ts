import { ref } from 'vue'

/**
 * Leistungszonen (in % FTP) in den Farben von quaelmich, je härter desto
 * auffälliger: Violett und Flieder für lockeres Fahren, Orange für hartes, Weiß für Sprints. Standard sind die Grenzen nach Coggan;
 * ambitionierte Fahrer können eigene eintragen (Beginn von Zone 2–7).
 */
export type PowerZone = { zone: number; name: string; color: string; from: number; upTo: number }

export const DEFAULT_POWER_ZONE_STARTS = [56, 76, 91, 106, 121, 151]

const ZONE_LOOK = [
  { name: 'Regeneration', color: '#74407a' },
  { name: 'Grundlage', color: '#a8789f' },
  { name: 'Tempo', color: '#e7b0de' },
  { name: 'Schwelle', color: '#ffa27c' },
  { name: 'VO2max', color: '#ff5a1f' },
  { name: 'Anaerob', color: '#d43a08' },
  { name: 'Sprint', color: '#f2edf6' },
]

/** Eigene Zonen des angemeldeten Fahrers (gesetzt beim Laden des Profils), sonst null = Standard */
const ownStarts = ref<number[] | null>(null)

export function setPowerZoneStarts(starts: number[] | null | undefined) {
  ownStarts.value = starts?.length === 6 ? [...starts] : null
}

export function hasOwnPowerZones() {
  return ownStarts.value !== null
}

/** Alle sieben Zonen; ohne Angabe die eigenen (falls gesetzt) oder die Standardzonen */
export function powerZones(starts: number[] | null = ownStarts.value): PowerZone[] {
  const begins = [0, ...(starts ?? DEFAULT_POWER_ZONE_STARTS)]
  return ZONE_LOOK.map((look, index) => ({
    zone: index + 1,
    ...look,
    from: begins[index]!,
    upTo: index < 6 ? begins[index + 1]! - 1 : Infinity,
  }))
}

export function powerZoneFor(percent: number): PowerZone {
  const zones = powerZones()
  return zones.find((zone) => percent <= zone.upTo) ?? zones[zones.length - 1]!
}
