import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import OutdoorDistance from '../components/OutdoorDistance.vue'
import type { Athlete } from '../types/athlete'
import type { Workout } from '../types/workout'

const workout: Workout = {
  id: 1,
  title: 'Grundlage 2 h',
  type: 'ENDURANCE',
  description: '',
  durationInMinutes: 120,
  tss: 85,
  steps: [{ kind: 'STEADY', durationSeconds: 7200, powerStartPercent: 65, powerEndPercent: 65 }],
}

const athlete = { ftp: 250, weightKg: 75, level: 'HOBBY' } as Athlete

beforeEach(() => {
  // ohne Backend: nur Kilometer, Höhenmeter und Planer
  vi.stubGlobal(
    'fetch',
    vi.fn<() => Promise<unknown>>(async () => ({ ok: false, status: 404, json: async () => null })),
  )
})

describe('OutdoorDistance', () => {
  it('zeigt eine Spanne für Straße und Gravel', () => {
    const wrapper = mount(OutdoorDistance, {
      props: { workout, athlete },
      global: { stubs: ['RouterLink'] },
    })
    expect(wrapper.get('[data-test="road"]').text()).toMatch(/^\d+–\d+ km$/)
    expect(wrapper.get('[data-test="gravel"]').text()).toMatch(/^\d+–\d+ km$/)
    expect(wrapper.text()).toContain('mit deiner FTP')
    expect(wrapper.text()).toContain('flache bis wellige Runde')
    expect(wrapper.get('[data-test="elevation"]').text()).toMatch(
      /Höhenmeter: Höchstens etwa \d+ hm/,
    )
  })

  it('sagt dazu, wenn ohne eigene FTP gerechnet wird', () => {
    const wrapper = mount(OutdoorDistance, {
      props: { workout, athlete: { ...athlete, ftp: null } },
    })
    expect(wrapper.text()).toContain('typischen FTP für dein Niveau')
  })

  it('zeigt nichts ohne Abschnitte', () => {
    const wrapper = mount(OutdoorDistance, {
      props: { workout: { ...workout, steps: [] }, athlete },
    })
    expect(wrapper.find('[data-test="outdoor-distance"]').exists()).toBe(false)
  })
})
