import { describe, expect, it } from 'vitest'

import { motifFor, relativeDay, todayView } from '../plan/today'
import { buildWeeks } from '../plan/weeks'
import type { PlannedWorkout, TrainingPlan } from '../types/plan'

const today = '2026-12-10' // Donnerstag

function planned(id: number, date: string, extra: Partial<PlannedWorkout> = {}) {
  return {
    id,
    date,
    phase: 'BUILD',
    completed: false,
    workout: { title: `Workout ${id}`, durationInMinutes: 60, tss: 50, steps: [] },
    ...extra,
  } as unknown as PlannedWorkout
}

function viewOf(workouts: PlannedWorkout[], extra: Partial<TrainingPlan> = {}) {
  const plan = { startDate: '2026-12-07', eventDate: '2027-01-17', workouts, ...extra }
  return todayView(buildWeeks(plan as TrainingPlan), today)
}

describe('motifFor', () => {
  it('wählt das Motiv nach der Art des Trainings', () => {
    const motifOf = (type: string) =>
      motifFor(viewOf([planned(1, today, { workout: { type } } as Partial<PlannedWorkout>)]))
    expect(motifOf('ENDURANCE')).toBe('disc')
    expect(motifOf('THRESHOLD')).toBe('halves')
    expect(motifOf('VO2MAX')).toBe('rings')
  })

  it('kennt Ruhetag und Event', () => {
    expect(motifFor(viewOf([]))).toBe('sunset')
    expect(motifFor(viewOf([], { eventDate: today, eventName: 'Ötztaler' }))).toBe('rings')
  })
})

describe('todayView', () => {
  it('zeigt die offene Einheit zuerst und die übrigen dahinter', () => {
    const view = viewOf([planned(1, today, { completed: true }), planned(2, today)])
    expect(view).toMatchObject({ kind: 'workout', planned: { id: 2 }, more: [{ id: 1 }] })
  })

  it('zeigt am Event-Tag das Event, auch wenn ein Workout eingetragen ist', () => {
    expect(viewOf([planned(1, today)], { eventDate: today, eventName: 'Ötztaler' })).toEqual({
      kind: 'event',
      title: 'Ötztaler',
    })
  })

  it('nennt am Ruhetag die nächste Einheit, die wirklich ansteht', () => {
    const view = viewOf([
      planned(1, '2026-12-09'),
      planned(2, '2026-12-11', { skipReason: 'NO_TIME' }),
      planned(3, '2026-12-12'),
    ])
    expect(view).toMatchObject({ kind: 'rest', title: 'Ruhetag', next: { id: 3 } })
  })

  it.each([
    ['PAUSE', 'Pause'],
    ['SICK', 'Gute Besserung'],
    ['NO_TIME', 'Heute nicht'],
  ] as const)('ersetzt bei %s die ausgefallene Einheit', (skipReason, title) => {
    expect(viewOf([planned(1, today, { skipReason })])).toEqual({ kind: 'rest', title, next: null })
  })

  it('kennt vor dem Planstart die erste Einheit', () => {
    const view = viewOf([planned(1, '2026-12-22')], { startDate: '2026-12-21' })
    expect(view).toMatchObject({ kind: 'rest', title: 'Heute frei', next: { id: 1 } })
  })
})

describe('relativeDay', () => {
  it('sagt morgen, dann den Wochentag, ab einer Woche mit Datum', () => {
    expect(relativeDay('2026-12-11', today)).toBe('Morgen')
    expect(relativeDay('2026-12-12', today)).toBe('Samstag')
    expect(relativeDay('2026-12-17', today)).toBe('Donnerstag, 17. Dezember')
  })
})
