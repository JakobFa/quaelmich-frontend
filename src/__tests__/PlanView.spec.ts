import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'

import PlanView from '../views/PlanView.vue'

const steps = [
  { kind: 'STEADY', durationSeconds: 3600, powerStartPercent: 65, powerEndPercent: 65 },
]

function planned(id: number, date: string, title: string) {
  return {
    id,
    date,
    phase: 'BUILD',
    completed: false,
    rating: null,
    skipReason: null,
    actual: null,
    adjustment: null,
    workout: {
      id,
      title,
      type: 'ENDURANCE',
      description: '',
      durationInMinutes: 60,
      tss: 42,
      steps,
    },
  }
}

const plan = {
  id: 1,
  startDate: '2026-12-07',
  eventName: 'Testrennen',
  eventDate: '2026-12-20',
  workouts: [planned(1, '2026-12-10', 'VO2max 5 x 4'), planned(2, '2026-12-15', 'Grundlage 60')],
  extraRides: [],
}

async function mountPlan(responses: Record<string, unknown>) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string) => {
      const path = Object.keys(responses).find((key) => input.endsWith(key))
      const body = path && responses[path]
      return {
        ok: body !== undefined,
        status: body === undefined ? 404 : 200,
        json: async () => body,
      }
    }),
  )
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: { template: '<div />' } }],
  })
  const wrapper = mount(PlanView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

describe('PlanView', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T10:00:00') })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('zeigt die heutige Einheit groß und verlinkt sie', async () => {
    const poster = (await mountPlan({ '/me/plan': plan })).find('[data-test="today-poster"]')

    expect(poster.text()).toContain('Donnerstag, 10. Dezember')
    expect(poster.find('h2 a').text()).toBe('VO2max 5 x 4')
    expect(poster.find('h2 a').attributes('href')).toBe('/plan/1')
  })

  it('öffnet eine Woche aus dem Saison-Profil', async () => {
    const wrapper = await mountPlan({ '/me/plan': plan })
    expect(wrapper.find('.week-nav h2').text().replace(/\s+/g, ' ')).toBe('Woche 1 von 2')

    await wrapper.findAll('.season .week')[1]!.trigger('click')

    expect(wrapper.find('.week-nav h2').text().replace(/\s+/g, ' ')).toBe('Woche 2 von 2')
    expect(wrapper.find('.days').text()).toContain('Grundlage 60')
  })

  it('bietet ohne Profil und Plan das Anlegen an', async () => {
    const wrapper = await mountPlan({})

    expect(wrapper.text()).toContain('Noch kein Plan')
    expect(wrapper.find('[data-test="today-poster"]').exists()).toBe(false)
  })
})
