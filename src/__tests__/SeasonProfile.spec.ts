import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import SeasonProfile from '../components/SeasonProfile.vue'
import {
  dayPosition,
  heightAt,
  phaseLabelsFor,
  profilePoints,
  ridgePath,
  weekPhases,
} from '../plan/seasonProfile'
import { addDays, type PlanWeek } from '../plan/weeks'
import { phaseLabels, type Phase } from '../types/plan'

function week(index: number, phase: Phase | null, totalTss = 0, eventName?: string): PlanWeek {
  const monday = addDays('2026-10-05', index * 7)
  const date = addDays(monday, 6)
  const days = eventName ? [{ date, workouts: [], extraRides: [], isEvent: true, eventName }] : []
  return { monday, days, phase, totalMinutes: 0, totalTss, completedCount: 0 }
}

// 4 Wochen ab Mo 05.10.2026, heute Mi 21.10. (Woche 3)
const weeks = [
  week(0, 'BASE', 200),
  week(1, 'RECOVERY', 100),
  week(2, 'PEAK', 400),
  week(3, null, 0, 'Ötztaler'),
]
const countdown = {
  week: 3,
  totalWeeks: 4,
  completed: 7,
  due: 9,
  daysToEvent: 11,
  eventName: 'Ötztaler',
}

function mountProfile(props = {}) {
  return mount(SeasonProfile, {
    props: { weeks, today: '2026-10-21', selectedWeek: 2, countdown, ...props },
  })
}

describe('SeasonProfile', () => {
  it('zeigt die Tage bis zum Event und das Datum des Ziels', () => {
    const wrapper = mountProfile()

    expect(wrapper.find('h2').text().replace(/\s+/g, ' ')).toBe('Noch 11 Tage bis Ötztaler')
    expect(wrapper.text()).toContain('Ziel am 1. November')
  })

  it('nennt bei einem Ziel ohne Event den Zyklus und kein Datum', () => {
    const wrapper = mountProfile({
      weeks: weeks.slice(0, 3),
      countdown: { ...countdown, cycle: 2 },
    })

    expect(wrapper.text()).toContain('Zyklus 2, Woche 3 von 4')
    expect(wrapper.text()).not.toContain('Ziel am')
  })

  it('beschreibt jede Woche mit Phase und Belastung und öffnet sie per Klick', async () => {
    const wrapper = mountProfile()
    const buttons = wrapper.findAll('.week')

    expect(buttons.map((button) => button.attributes('aria-label'))).toEqual([
      'Woche 1: Grundlage, 200 TSS',
      'Woche 2: Erholung, 100 TSS',
      'Woche 3: Spitze, 400 TSS, diese Woche',
      'Woche 4: Tapering, 0 TSS, Ötztaler',
    ])
    expect(buttons[2]!.attributes('aria-current')).toBe('step')

    await buttons[1]!.trigger('click')
    expect(wrapper.emitted('select-week')).toEqual([[1]])
  })

  it('füllt das Profil bis heute', () => {
    // 16,5 von 28 Tagen
    const ridden = mountProfile().find('[data-test="ridden"]')
    expect(Number(ridden.attributes('width'))).toBeCloseTo(58.9, 1)
  })

  it('zeigt vor dem Start und nach dem Ende keinen Standort', () => {
    const before = mountProfile({ today: '2026-09-20' })
    expect(before.find('[data-test="now"]').exists()).toBe(false)
    expect(before.find('[data-test="ridden"]').attributes('width')).toBe('0')

    const after = mountProfile({ today: '2026-12-20' })
    expect(after.find('[data-test="now"]').exists()).toBe(false)
    expect(after.find('[data-test="ridden"]').attributes('width')).toBe('100')
  })

  it('zeigt Events unterwegs als kleine Flagge, das letzte ist das Ziel', () => {
    const wrapper = mountProfile({
      weeks: [week(0, 'BASE', 200, 'Testrennen'), ...weeks.slice(1)],
    })
    expect(wrapper.findAll('[data-test="event-flag"]')).toHaveLength(1)
  })
})

describe('Steigungsprofil', () => {
  it('macht die härteste Woche zum höchsten Punkt und Erholung zum Tal', () => {
    const [, base, recovery, peak] = profilePoints(weeks)

    expect(peak!.y).toBe(100)
    expect(recovery!.y).toBeLessThan(base!.y)
    expect(recovery!.y).toBeGreaterThan(0)
  })

  it('kommt mit einem Plan ohne Wochen oder ohne Belastung zurecht', () => {
    expect(profilePoints([])).toEqual([])
    expect(heightAt([], 50)).toBe(0)
    expect(dayPosition([], '2026-10-21')).toBe(0)
    expect(profilePoints([week(0, 'BASE')]).every(({ y }) => y > 0 && y <= 100)).toBe(true)
  })

  it('berechnet die Höhe zwischen zwei Wochen', () => {
    const points = [
      { x: 0, y: 20 },
      { x: 50, y: 40 },
      { x: 100, y: 0 },
    ]
    expect(heightAt(points, 0)).toBe(20)
    expect(heightAt(points, 25)).toBe(30)
    expect(heightAt(points, 10)).toBeLessThan(24) // runder Hügel: am Fuß flacher als eine gerade Linie
    expect(heightAt(points, 100)).toBe(0)
  })

  it('zeichnet runde Hügel durch alle Wochen', () => {
    expect(ridgePath([])).toBe('')
    expect(
      ridgePath([
        { x: 0, y: 20 },
        { x: 30, y: 80 },
      ]),
    ).toBe('M0.00 80.00C10.00 80.00 20.00 20.00 30.00 20.00')
  })

  it('beschriftet jede Phase an ihrem Anfang, Erholung nicht', () => {
    const phases: Phase[] = ['BASE', 'BASE', 'RECOVERY', 'BASE', 'BUILD', 'BUILD']
    expect(phaseLabelsFor(phases, phaseLabels).map((label) => label.text)).toEqual([
      'Grundlage',
      'Aufbau',
    ])
  })

  it('weicht mit kurzen Phasen am Ende in die zweite Zeile aus', () => {
    const phases = weekPhases([
      ...Array.from({ length: 26 }, (_, i) => week(i, i < 14 ? 'BASE' : 'BUILD')),
      week(26, 'PEAK'),
      week(27, 'PEAK'),
      week(28, 'TAPER'),
      week(29, null),
    ])
    const labels = phaseLabelsFor(phases, phaseLabels)

    expect(labels.map((label) => [label.text, label.row])).toEqual([
      ['Grundlage', 0],
      ['Aufbau', 0],
      ['Spitze', 0],
      ['Tapering', 1],
    ])
    expect(labels.every((label) => label.start < 100)).toBe(true)
  })
})
