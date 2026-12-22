import type { ExtraRide, IntervalAccuracy, PlannedWorkout, SteadyHold } from '../types/plan'
import { sportLabels } from '../types/plan'
import type { WorkoutStep } from '../types/workout'
import { smoothTrace, targetSegments, TRACE_SECONDS } from './rideTargets'
import { powerZoneFor } from './zones'
import { formatDuration } from './weeks'

/** Ein Zielbereich auf der Zeitachse der Fahrt (Sekunden, Watt bzw. Puls); highStart null = nach oben offen */
export type RideBand = {
  start: number
  end: number
  lowStart: number
  lowEnd: number
  highStart: number | null
  highEnd: number | null
  /** % FTP für die Zonenfarbe; null = ohne (Puls) */
  percent: number | null
}

/** Soll gegen Ist: die gefahrene Kurve (ein Wert je 10 s, null = Stillstand) über den Zielbereichen */
export type RideChart = {
  unit: 'W' | 'bpm'
  trace: (number | null)[]
  bands: RideBand[]
  /** Schnitt der gefahrenen Werte ohne Stillstand (Watt bzw. Puls), gerundet */
  average?: number
}

/** Variante des Overlays: Profil des Trainings (Plan) oder Soll gegen Ist (Plan und gefahrene Kurve) */
export type OverlayVariant = 'profile' | 'actual'

/** Was auf dem Overlay steht: Titel, Datum und bis zu vier Kennzahlen */
export type OverlayData = {
  title: string
  date: string
  stats: { label: string; value: string }[]
  /** z. B. "37 Tage bis Rund um Sachsen" */
  footer?: string
  /** Abschnitte des Trainings: werden als Profil (Intervallblöcke) über den Zahlen gezeichnet */
  steps?: WorkoutStep[]
  /** Soll gegen Ist, wenn die Fahrt ausgewertet ist: als zweite Variante statt des Profils */
  ride?: RideChart
  /** Gefahrene Route draußen als [Breite, Länge]: wird als Linie neben die Zahlen gezeichnet */
  route?: [number, number][]
  /** Gemessene Werte der Fahrt (Puls, Kalorien …): kleine Zeile unter den Zahlen, bis zu drei */
  measured?: { label: string; value: string }[]
  /** Stand der Festive 500 am Tag der Fahrt: Zeile mit Balken unter den Zahlen */
  festive500?: { riddenKm: number; goalKm: number }
}

/** Gehört der Tag ("YYYY-MM-DD") zur Festive 500, also 24. bis 31. Dezember? */
export function isFestive500Day(day: string): boolean {
  return day.slice(5) >= '12-24'
}

/** Puls, Leistung und Kalorien der gefahrenen Einheit (aus Strava bzw. intervals.icu); jeder Wert kann fehlen */
export type RideDetails = {
  averageHeartRate?: number | null
  maxHeartRate?: number | null
  averageWatts?: number | null
  calories?: number | null
}

/** So viele gemessene Werte passen nebeneinander */
const MAX_MEASURED = 3

/** Gemessene Werte in dieser Reihenfolge, fehlende fallen weg; undefined, wenn keiner da ist */
export function measuredStats(details: RideDetails | null | undefined): OverlayData['measured'] {
  if (!details) return undefined
  const stats: { label: string; value: string }[] = []
  if (details.averageHeartRate)
    stats.push({ label: 'Ø Puls', value: `${details.averageHeartRate} bpm` })
  if (details.calories) {
    stats.push({ label: 'Kalorien', value: `${details.calories.toLocaleString('de-DE')} kcal` })
  }
  if (details.averageWatts) stats.push({ label: 'Ø Leistung', value: `${details.averageWatts} W` })
  if (details.maxHeartRate) stats.push({ label: 'Max. Puls', value: `${details.maxHeartRate} bpm` })
  return stats.length ? stats : undefined
}

export const OVERLAY_WIDTH = 1080
export const OVERLAY_HEIGHT = 1920

const MONTHS = ['JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ']

/** 03.11.2026 → "3. NOV 2026" */
export function overlayDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return `${day}. ${MONTHS[(month ?? 1) - 1]} ${year}`
}

/** "37 Tage bis <Event>" – leer, wenn das Event vorbei ist oder fehlt */
export function eventFooter(
  name: string | undefined,
  eventDate: string | undefined,
  today: string,
): string | undefined {
  if (!name || !eventDate) return undefined
  const days = Math.round((Date.parse(eventDate) - Date.parse(today)) / 86_400_000)
  if (days < 0) return undefined
  return days === 0 ? `Heute: ${name}` : `${days} ${days === 1 ? 'Tag' : 'Tage'} bis ${name}`
}

function tssText(tss: number, estimated: boolean | undefined): string {
  return `${estimated ? '≈' : ''}${tss}`
}

/** Gefahrene Einheit aus dem Plan; ohne gefahrene Werte gibt es kein Overlay */
export function plannedOverlay(planned: PlannedWorkout, footer?: string): OverlayData | null {
  const actual = planned.actual
  if (!actual) return null
  const stats: OverlayData['stats'] = []
  if (actual.durationMinutes)
    stats.push({ label: 'Dauer', value: formatDuration(actual.durationMinutes) })
  if (actual.distanceKm) {
    stats.push({ label: 'Distanz', value: `${actual.distanceKm.toLocaleString('de-DE')} km` })
  }
  if (actual.tss) stats.push({ label: 'TSS', value: tssText(actual.tss, actual.tssFromHeartRate) })
  if (stats.length === 0) return null
  const steps = planned.workout.steps?.length ? planned.workout.steps : undefined
  return { title: planned.workout.title, date: overlayDate(planned.date), stats, footer, steps }
}

/**
 * Soll gegen Ist aus der Auswertung: bei Intervallen alle Abschnitte an ihrem Platz in der Fahrt (nach Puls nur die
 * Intervalle), bei lockeren Fahrten der Zielbereich über die ganze Fahrt. undefined ohne Kurve.
 */
export function rideChart(
  steps: WorkoutStep[],
  analysis: { accuracy: IntervalAccuracy } | { hold: SteadyHold },
): RideChart | undefined {
  if ('accuracy' in analysis) {
    const { accuracy } = analysis
    const trace = accuracy.trace ?? []
    if (trace.length === 0) return undefined
    const segments = targetSegments(steps, accuracy, trace.length * TRACE_SECONDS)
    const bands: RideBand[] = segments.length
      ? segments.map(({ kind: _kind, ...band }) => band)
      : accuracy.blocks.map((block) => ({
          start: block.startSecond,
          end: block.startSecond + block.durationSeconds,
          lowStart: block.targetLow,
          lowEnd: block.targetLow,
          highStart: block.targetHigh,
          highEnd: block.targetHigh,
          percent: null,
        }))
    return {
      unit: accuracy.basis === 'HEART_RATE' ? 'bpm' : 'W',
      trace,
      bands,
      average: movingAverage(trace),
    }
  }
  const { hold } = analysis
  const trace = hold.trace ?? []
  if (trace.length === 0) return undefined
  const main = steps
    .filter((step) => step.kind === 'STEADY')
    .sort((a, b) => b.durationSeconds - a.durationSeconds)[0]
  return {
    unit: hold.basis === 'HEART_RATE' ? 'bpm' : 'W',
    trace,
    average: Math.round(hold.average) || movingAverage(trace),
    bands: [
      {
        start: 0,
        end: trace.length * TRACE_SECONDS,
        lowStart: hold.targetLow,
        lowEnd: hold.targetLow,
        highStart: hold.targetHigh,
        highEnd: hold.targetHigh,
        percent: hold.basis === 'POWER' && main ? main.powerStartPercent : null,
      },
    ],
  }
}

/** Schnitt ohne Stillstand; undefined, wenn nichts gefahren wurde */
function movingAverage(trace: (number | null)[]): number | undefined {
  const values = trace.filter((value): value is number => value !== null && value > 0)
  if (values.length === 0) return undefined
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
}

/** Kennzahlen der Variante: bei Soll & Ist kommt die gefahrene Leistung (bzw. der Puls) als Schnitt dazu */
export function overlayStats(data: OverlayData, variant: OverlayVariant): OverlayData['stats'] {
  const ride = variant === 'actual' ? data.ride : undefined
  if (!ride?.average) return data.stats
  const label = ride.unit === 'W' ? 'Ø Leistung' : 'Ø Puls'
  return [...data.stats, { label, value: `${ride.average} ${ride.unit}` }].slice(0, 4)
}

/** Gemessene Werte der Variante: ohne die, die schon groß dastehen (z. B. Ø Puls bei Soll & Ist nach Puls) */
export function overlayMeasured(
  data: OverlayData,
  variant: OverlayVariant,
): { label: string; value: string }[] {
  const shown = new Set(overlayStats(data, variant).map((stat) => stat.label))
  return (data.measured ?? []).filter((stat) => !shown.has(stat.label)).slice(0, MAX_MEASURED)
}

/** Zusatzfahrt oder andere Sportart ohne geplantes Workout */
export function extraRideOverlay(ride: ExtraRide, footer?: string): OverlayData | null {
  const stats: OverlayData['stats'] = []
  if (ride.durationMinutes)
    stats.push({ label: 'Dauer', value: formatDuration(ride.durationMinutes) })
  if (ride.distanceKm)
    stats.push({ label: 'Distanz', value: `${ride.distanceKm.toLocaleString('de-DE')} km` })
  if (ride.tss) {
    stats.push({
      label: 'TSS',
      value: tssText(ride.tss, ride.tssFromHeartRate || ride.tssFromDuration),
    })
  }
  if (stats.length === 0) return null
  const label = sportLabels[ride.sport ?? 'RIDE'].replace(/^\S+\s/, '') // Emoji vorne weg
  return { title: label, date: overlayDate(ride.date), stats, footer }
}

const FONTS = ['400 64px "Bowlby One"', '500 40px "Space Mono"', '800 120px "Sofia Sans Condensed"']

async function loadFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return
  await Promise.all(FONTS.map((font) => document.fonts.load(font).catch(() => [])))
}

/** Abgeschrägte Ecke oben links und unten rechts wie in der App */
function cutCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  cut: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + cut, y)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w, y + h - cut)
  ctx.lineTo(x + w - cut, y + h)
  ctx.lineTo(x, y + h)
  ctx.lineTo(x, y + cut)
  ctx.closePath()
}

/**
 * Zeichnet das Overlay (1080 × 1920, transparent) auf die Leinwand: halbtransparente Karte im unteren Drittel,
 * weiße Zahlen mit Schatten. Die Karte liegt tief, damit sie in der Instagram-Story nicht unter den Bedienelementen sitzt.
 */
export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  data: OverlayData,
  variant: OverlayVariant = 'profile',
): void {
  const left = 90
  const width = OVERLAY_WIDTH - 2 * left
  const rowHeight = 170
  const header = 230
  const ride = variant === 'actual' ? data.ride : undefined
  const profile = ride || (data.steps && data.steps.length > 0) ? PROFILE_HEIGHT + 20 : 0
  const stats = overlayStats(data, variant)
  const measured = overlayMeasured(data, variant)
  const measuredHeight = measured.length ? MEASURED_HEIGHT : 0
  const footer = data.footer ? 90 : 40
  const festiveHeight = data.festive500 ? FESTIVE_HEIGHT : 0
  const height =
    header + profile + stats.length * rowHeight + measuredHeight + festiveHeight + footer
  const top = OVERLAY_HEIGHT - 300 - height

  ctx.clearRect(0, 0, OVERLAY_WIDTH, OVERLAY_HEIGHT)

  cutCard(ctx, left, top, width, height, 48)
  ctx.fillStyle = 'rgba(20, 22, 21, 0.68)'
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = 'rgba(231, 176, 222, 0.85)'
  ctx.stroke()

  // pinker Streifen links, wie ein Startnummer-Band
  ctx.fillStyle = '#ff5a1f'
  ctx.fillRect(left, top + 48, 14, height - 96)

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 14
  ctx.shadowOffsetY = 4
  ctx.textBaseline = 'alphabetic'

  const inner = left + 60
  ctx.fillStyle = '#e7b0de'
  ctx.font = '500 34px "Space Mono", monospace'
  ctx.fillText(data.date, inner, top + 80)
  drawDoneBadge(ctx, inner + ctx.measureText(data.date).width + 26, top + 80)

  ctx.fillStyle = '#ffffff'
  ctx.font = '400 66px "Bowlby One", "Sofia Sans Condensed", sans-serif'
  ctx.fillText(fit(ctx, data.title, width - 120), inner, top + 175)

  if (ride) {
    drawRide(ctx, ride, inner, top + header - 25, width - 120)
  } else if (profile > 0 && data.steps) {
    drawProfile(ctx, data.steps, inner, top + header - 25, width - 120)
  }

  if (data.route && data.route.length >= 2 && stats.length > 0) {
    // rechts neben den Zahlen, so hoch wie die Zahlen; beginnt erst hinter der breitesten Zahl
    ctx.font = STAT_FONT
    const widest = Math.max(...stats.map((stat) => ctx.measureText(stat.value).width))
    const x = Math.max(inner + widest + 50, left + width * 0.5)
    const box = {
      x,
      y: top + header + profile + 10,
      width: left + width - 60 - x,
      height: stats.length * rowHeight - 20,
    }
    if (box.width >= 160) drawRoute(ctx, data.route, box)
  }

  stats.forEach((stat, index) => {
    const y = top + header + profile + index * rowHeight
    ctx.fillStyle = '#e7b0de'
    ctx.font = '500 32px "Space Mono", monospace'
    ctx.fillText(stat.label.toUpperCase(), inner, y + 30)
    ctx.fillStyle = '#ffffff'
    ctx.font = STAT_FONT
    ctx.fillText(stat.value, inner, y + 135)
  })

  if (measured.length) {
    drawMeasured(
      ctx,
      measured,
      inner,
      top + header + profile + stats.length * rowHeight,
      width - 120,
    )
  }

  if (data.festive500) {
    const y = top + header + profile + stats.length * rowHeight + measuredHeight
    drawFestive500(ctx, data.festive500, inner, y, width - 120)
  }

  const base = top + height
  if (data.footer) {
    ctx.fillStyle = '#ff5a1f'
    ctx.font = '500 32px "Space Mono", monospace'
    ctx.fillText(fit(ctx, data.footer.toUpperCase(), width - 120), inner, base - 36)
  }
  // Wortmarke oben rechts auf der Höhe des Datums
  ctx.fillStyle = '#ffffff'
  ctx.font = '400 38px "Bowlby One", sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText('Quäl mich', left + width - 50, top + 80)
  ctx.restore()
}

/** Höhe der Zeile zur Festive 500 */
const FESTIVE_HEIGHT = 120

/** "FESTIVE 500" links, "187 von 500 km" rechts, darunter der Balken */
function drawFestive500(
  ctx: CanvasRenderingContext2D,
  { riddenKm, goalKm }: { riddenKm: number; goalKm: number },
  x: number,
  y: number,
  width: number,
) {
  ctx.save()
  ctx.fillStyle = '#e7b0de'
  ctx.font = '500 32px "Space Mono", monospace'
  ctx.fillText('FESTIVE 500', x, y + 58)
  ctx.fillStyle = '#ffffff'
  ctx.font = '800 60px "Sofia Sans Condensed", sans-serif'
  ctx.textAlign = 'right'
  ctx.fillText(`${riddenKm} von ${goalKm} km`, x + width, y + 60)
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)'
  ctx.fillRect(x, y + 82, width, 16)
  ctx.fillStyle = '#ff5a1f'
  ctx.fillRect(x, y + 82, width * Math.min(1, riddenKm / goalKm), 16)
  ctx.restore()
}

/** Höhe der Zeile mit den gemessenen Werten */
const MEASURED_HEIGHT = 150

/**
 * Abzeichen "GEFAHREN" mit Haken hinter dem Datum: zeigt, dass die Einheit gemacht und nicht nur geplant ist.
 * Der Haken ist gezeichnet, weil nicht jede Schrift das Zeichen hat.
 */
function drawDoneBadge(ctx: CanvasRenderingContext2D, x: number, baseline: number) {
  const text = 'GEFAHREN'
  ctx.save()
  ctx.shadowColor = 'transparent'
  ctx.font = '500 26px "Space Mono", monospace'
  const height = 44
  const y = baseline - 34
  const width = 44 + ctx.measureText(text).width + 18
  cutCard(ctx, x, y, width, height, 12)
  ctx.fillStyle = '#ff5a1f'
  ctx.fill()
  ctx.strokeStyle = '#141615'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(x + 15, y + 23)
  ctx.lineTo(x + 23, y + 31)
  ctx.lineTo(x + 36, y + 14)
  ctx.stroke()
  ctx.fillStyle = '#141615'
  ctx.fillText(text, x + 44, y + 31)
  ctx.restore()
}

/** Gemessene Werte klein nebeneinander unter einer feinen Linie */
function drawMeasured(
  ctx: CanvasRenderingContext2D,
  measured: { label: string; value: string }[],
  x: number,
  y: number,
  width: number,
) {
  ctx.save()
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = 'rgba(231, 176, 222, 0.45)'
  ctx.fillRect(x, y + 4, width, 2)
  ctx.restore()
  const column = width / MAX_MEASURED
  measured.forEach((stat, index) => {
    const left = x + index * column
    ctx.fillStyle = '#e7b0de'
    ctx.font = '500 26px "Space Mono", monospace'
    ctx.fillText(fit(ctx, stat.label.toUpperCase(), column - 20), left, y + 50)
    ctx.fillStyle = '#ffffff'
    ctx.font = MEASURED_FONT
    ctx.fillText(fit(ctx, stat.value, column - 20), left, y + 122)
  })
}

const MEASURED_FONT = '800 68px "Sofia Sans Condensed", sans-serif'

/** Schrift der großen Zahlen */
const STAT_FONT = '800 118px "Sofia Sans Condensed", sans-serif'

/** Höhe des Profils (Intervallblöcke) auf dem Overlay */
const PROFILE_HEIGHT = 190
/** 170 % FTP füllen die volle Höhe, wie im Plan */
const MAX_PERCENT = 170

/** Zeichnet die Abschnitte als farbige Balken in den Farben der Zonen, Rampen als Trapez */
function drawProfile(
  ctx: CanvasRenderingContext2D,
  steps: WorkoutStep[],
  x: number,
  y: number,
  width: number,
) {
  const total = steps.reduce((sum, step) => sum + step.durationSeconds, 0)
  if (total <= 0) return
  const gap = 3
  const base = y + PROFILE_HEIGHT
  const level = (percent: number) =>
    base - (Math.min(percent, MAX_PERCENT) / MAX_PERCENT) * PROFILE_HEIGHT
  let left = x
  steps.forEach((step, index) => {
    const right =
      index === steps.length - 1 ? x + width : left + (step.durationSeconds / total) * width
    const barRight = Math.max(left + 2, right - gap)
    ctx.beginPath()
    ctx.moveTo(left, base)
    ctx.lineTo(left, level(step.powerStartPercent))
    ctx.lineTo(barRight, level(step.powerEndPercent))
    ctx.lineTo(barRight, base)
    ctx.closePath()
    ctx.fillStyle = powerZoneFor((step.powerStartPercent + step.powerEndPercent) / 2).color
    ctx.fill()
    left = right
  })
  // Grundlinie
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  ctx.fillRect(x, base + 3, width, 3)
}

/**
 * Soll gegen Ist: Zielbereiche als halbdurchsichtige Flächen in den Farben der Zonen, darüber die gefahrene Kurve
 * (30-s-Schnitt) als weiße Linie; Stillstand unterbricht sie.
 */
function drawRide(
  ctx: CanvasRenderingContext2D,
  ride: RideChart,
  x: number,
  y: number,
  width: number,
) {
  const total = ride.trace.length * TRACE_SECONDS
  if (total <= 0) return
  const smoothed = smoothTrace(ride.trace)
  const values = smoothed.filter((v): v is number => v !== null).sort((a, b) => a - b)
  const p98 = values[Math.floor(values.length * 0.98)] ?? 0
  const highs = ride.bands.map((band) =>
    Math.max(band.highStart ?? band.lowStart * 1.2, band.highEnd ?? 0),
  )
  const max = Math.max(p98, ...highs) * 1.1
  // unten nur so viel Platz wie nötig: Auf der kleinen Fläche sollen Bänder und Kurve gut zu sehen sein
  const p2 = values[Math.floor(values.length * 0.02)] ?? 0
  const lows = ride.bands.map((band) => Math.min(band.lowStart, band.lowEnd))
  const min = Math.max(0, Math.min(p2, ...lows) * 0.8)
  const base = y + PROFILE_HEIGHT
  const level = (value: number) =>
    base - ((Math.min(Math.max(value, min), max) - min) / Math.max(1, max - min)) * PROFILE_HEIGHT
  const at = (second: number) => x + (second / total) * width

  ctx.save()
  ctx.shadowColor = 'transparent'
  for (const band of ride.bands) {
    const from = at(band.start)
    const to = Math.max(from + 2, at(band.end))
    ctx.beginPath()
    ctx.moveTo(from, level(band.highStart ?? max))
    ctx.lineTo(to, level(band.highEnd ?? max))
    ctx.lineTo(to, level(band.lowEnd))
    ctx.lineTo(from, level(band.lowStart))
    ctx.closePath()
    ctx.globalAlpha = 0.55
    ctx.fillStyle = band.percent === null ? '#e7b0de' : powerZoneFor(band.percent).color
    ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 5
  ctx.lineJoin = 'round'
  ctx.beginPath()
  let drawing = false
  smoothed.forEach((value, index) => {
    if (value === null) {
      drawing = false
      return
    }
    const px = at(index * TRACE_SECONDS + TRACE_SECONDS / 2)
    if (drawing) ctx.lineTo(px, level(value))
    else ctx.moveTo(px, level(value))
    drawing = true
  })
  ctx.stroke()
  ctx.restore()

  // Grundlinie
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  ctx.fillRect(x, base + 3, width, 3)
}

type Box = { x: number; y: number; width: number; height: number }

/**
 * Bildpunkte der Route in der Box: nur die Form, ohne Karte, Norden oben, rechtsbündig und senkrecht mittig. Die Länge wird mit dem Kosinus der
 * Breite gestaucht, damit die Form nicht verzerrt ist.
 */
export function routePath(route: [number, number][], box: Box): [number, number][] {
  const lats = route.map(([lat]) => lat)
  const lngs = route.map(([, lng]) => lng)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  const cos = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180)
  const spanX = Math.max((maxLng - minLng) * cos, 1e-9)
  const spanY = Math.max(maxLat - minLat, 1e-9)
  const scale = Math.min(box.width / spanX, box.height / spanY)
  const offsetX = box.x + box.width - spanX * scale
  const offsetY = box.y + (box.height - spanY * scale) / 2
  return route.map(([lat, lng]) => [
    offsetX + (lng - minLng) * cos * scale,
    offsetY + (maxLat - lat) * scale,
  ])
}

/** Route als orange Linie mit dunklem Rand (auf jedem Foto zu sehen), ein weißer Punkt markiert den Start */
function drawRoute(ctx: CanvasRenderingContext2D, route: [number, number][], box: Box) {
  const path = routePath(route, box)
  ctx.save()
  ctx.shadowColor = 'transparent'
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  path.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)))
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)'
  ctx.lineWidth = 14
  ctx.stroke()
  ctx.strokeStyle = '#ff5a1f'
  ctx.lineWidth = 7
  ctx.stroke()
  const [startX, startY] = path[0]!
  ctx.beginPath()
  ctx.arc(startX, startY, 11, 0, 2 * Math.PI)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.restore()
}

/** Kürzt den Text mit "…", bis er in die Breite passt */
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let shorter = text
  while (shorter.length > 1 && ctx.measureText(`${shorter}…`).width > maxWidth) {
    shorter = shorter.slice(0, -1)
  }
  return `${shorter.trimEnd()}…`
}

/** Rendert das Overlay als PNG mit durchsichtigem Hintergrund */
export async function renderOverlayBlob(
  data: OverlayData,
  variant: OverlayVariant = 'profile',
): Promise<Blob> {
  await loadFonts()
  const canvas = document.createElement('canvas')
  canvas.width = OVERLAY_WIDTH
  canvas.height = OVERLAY_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Leinwand nicht verfügbar')
  drawOverlay(ctx, data, variant)
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('PNG konnte nicht erzeugt werden'))),
      'image/png',
    ),
  )
}

/** Teilen-Dialog (Handy: direkt in Instagram), sonst Download; gibt zurück, was passiert ist */
export async function shareOverlay(blob: Blob, filename: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], filename, { type: 'image/png' })
  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if ((error as DOMException).name === 'AbortError') return 'shared' // abgebrochen: nichts herunterladen
    }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}

export function overlayFilename(data: OverlayData): string {
  const slug = data.title
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/g, '-')
    .replace(/^-|-$/g, '')
  return `quaelmich-${slug || 'fahrt'}.png`
}
