import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import SeasonRoute from '../components/SeasonRoute.vue'
import { ROUTE_WIDTH, routePath, routePoints, routeStops } from '../plan/route'
import { addDays, type PlanWeek } from '../plan/weeks'
import type { Phase } from '../types/plan'

function week(monday: string, phase: Phase | null, eventName?: string): PlanWeek {
  const days = eventName
    ? [{ date: monday, workouts: [], extraRides: [], isEvent: true, eventName }]
    : []
  return { monday, days, phase, totalMinutes: 0, totalTss: 0, completedCount: 0 }
}

function weeksOf(phases: (Phase | null)[]) {
  return phases.map((phase, index) => week(addDays('2026-10-05', index * 7), phase))
}

// 4 Wochen ab Mo 05.10.2026, heute Mi 21.10. (Woche 3)
const weeks = weeksOf(['BASE', 'BUILD', 'PEAK', null])
const countdown = {
  week: 3,
  totalWeeks: 4,
  completed: 7,
  due: 9,
  daysToEvent: 18,
  eventName: 'Ötztaler',
}

function mountRoute(props = {}) {
  return mount(SeasonRoute, {
    props: { weeks, today: '2026-10-21', selectedWeek: 2, countdown, ...props },
  })
}

describe('SeasonRoute', () => {
  it('zeigt die Tage bis zum Event und das Datum am Ziel', () => {
    const wrapper = mountRoute({
      weeks: [...weeks.slice(0, 3), week('2026-10-26', null, 'Ötztaler')],
    })

    expect(wrapper.find('h2').text().replace(/\s+/g, ' ')).toBe('Noch 18 Tage bis Ötztaler')
    expect(wrapper.find('.finish').text()).toContain('26. Okt')
  })

  it('nennt bei einem Ziel ohne Event den Zyklus', () => {
    const wrapper = mountRoute({ countdown: { ...countdown, cycle: 2 } })

    expect(wrapper.text()).toContain('Zyklus 2, Woche 3 von 4')
    expect(wrapper.find('.finish').text()).toContain('Ziel')
  })

  it('hat einen Etappenort pro Woche; die letzte Woche ohne Workouts ist Tapering', () => {
    const stops = mountRoute().findAll('.stop')

    expect(stops.map((stop) => stop.classes()[1])).toEqual(['base', 'build', 'peak', 'taper'])
    expect(stops.map((stop) => stop.classes().includes('past'))).toEqual([true, true, true, false])
    expect(stops[2]!.attributes('aria-current')).toBe('step')
    expect(stops[2]!.attributes('aria-label')).toBe('Woche 3: Spitze, diese Woche')
  })

  it('öffnet per Klick die Woche', async () => {
    const wrapper = mountRoute()
    await wrapper.findAll('.stop')[1]!.trigger('click')
    expect(wrapper.emitted('select-week')).toEqual([[1]])
  })

  it('markiert vor dem Planstart und nach dem Ende keine Woche als aktuell', () => {
    const before = mountRoute({ today: '2026-09-20' })
    expect(before.find('[aria-current]').exists()).toBe(false)
    expect(before.findAll('.past')).toHaveLength(0)

    const after = mountRoute({ today: '2026-12-20' })
    expect(after.find('[aria-current]').exists()).toBe(false)
    expect(after.findAll('.past')).toHaveLength(4)
  })

  it('zeigt Events unterwegs als Flagge, das letzte ist das Ziel', () => {
    const wrapper = mountRoute({
      weeks: [week('2026-10-05', 'BASE', 'Testrennen'), week('2026-10-12', 'PEAK', 'Ötztaler')],
    })
    expect(wrapper.findAll('[data-test="event-flag"]')).toHaveLength(1)
    expect(wrapper.find('.stop').attributes('aria-label')).toContain('Testrennen')
  })
})

describe('Strecke', () => {
  it.each([1, 4, 9, 13, 24, 52])('passt mit %i Wochen ins Bild', (count) => {
    const { points, height } = routePoints(count)

    expect(points).toHaveLength(count + 1) // dazu das Ziel
    for (const { x, y } of points) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(ROUTE_WIDTH)
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(height)
    }
    // Etappenorte überdecken sich nicht
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!]
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(40)
    }
  })

  it('beschriftet eine Phase nur beim Wechsel', () => {
    const stops = routeStops(weeksOf(['BASE', 'BASE', 'RECOVERY', 'BASE', 'BUILD']))
    expect(stops.map((stop) => stop.showPhase)).toEqual([true, false, true, true, true])
  })

  it('lässt in langen Plänen die Erholungswochen unbeschriftet', () => {
    const phases: Phase[] = Array.from({ length: 16 }, (_, i) =>
      i % 4 === 3 ? 'RECOVERY' : 'BASE',
    )
    expect(routeStops(weeksOf(phases)).filter((stop) => stop.showPhase)).toHaveLength(1)
  })

  it('zeichnet ohne gefahrenes Stück keine Linie', () => {
    expect(routePath(routePoints(4).points, 0, 0)).toBe('')
    expect(routePath(routePoints(4).points, 0, -1)).toBe('')
  })
})
