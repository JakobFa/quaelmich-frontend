import { addDays, type PlanWeek } from './weeks'
import type { PlannedWorkout } from '../types/plan'

/** Was heute oben auf dem Plakat steht */
export type TodayView =
  | { kind: 'event'; title: string }
  | { kind: 'workout'; planned: PlannedWorkout; more: PlannedWorkout[] }
  /** nichts zu fahren: Ruhetag, Pause oder vor dem Planstart */
  | { kind: 'rest'; title: string; next: PlannedWorkout | null }

/** Offene Einheit zuerst, dann die erledigte; ausgefallene stehen nicht auf dem Plakat */
export function todayView(weeks: PlanWeek[], today: string): TodayView {
  const days = weeks.flatMap((week) => week.days)
  const day = days.find(({ date }) => date === today)
  if (day?.isEvent) return { kind: 'event', title: day.eventName ?? 'Event' }

  const workouts = (day?.workouts ?? []).filter((planned) => !planned.skipReason)
  const planned = workouts.find(({ completed }) => !completed) ?? workouts[0]
  if (planned) {
    return { kind: 'workout', planned, more: workouts.filter((other) => other !== planned) }
  }

  const next =
    days
      .filter(({ date }) => date > today)
      .flatMap((later) => later.workouts)
      .find((later) => !later.skipReason && !later.completed) ?? null
  return { kind: 'rest', title: restTitle(day?.workouts ?? [], !!day), next }
}

function restTitle(skipped: PlannedWorkout[], inPlan: boolean) {
  if (skipped.some(({ skipReason }) => skipReason === 'PAUSE')) return 'Pause'
  if (skipped.some(({ skipReason }) => skipReason === 'SICK')) return 'Gute Besserung'
  if (skipped.length > 0) return 'Heute nicht'
  return inPlan ? 'Ruhetag' : 'Heute frei'
}

/** "Morgen" oder der Wochentag, ab einer Woche mit Datum */
export function relativeDay(iso: string, today: string): string {
  if (iso === addDays(today, 1)) return 'Morgen'
  const date = new Date(`${iso}T12:00:00`)
  return iso < addDays(today, 7)
    ? date.toLocaleDateString('de-DE', { weekday: 'long' })
    : date.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
}
