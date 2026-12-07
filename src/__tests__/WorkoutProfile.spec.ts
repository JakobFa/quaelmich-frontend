import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import WorkoutProfile from '../components/WorkoutProfile.vue'
import type { WorkoutStep } from '../types/workout'

const step = (powerStartPercent: number, powerEndPercent: number) =>
  ({ durationSeconds: 600, powerStartPercent, powerEndPercent }) as WorkoutStep

describe('WorkoutProfile', () => {
  it('färbt jeden Abschnitt einfarbig nach seiner Zone, Rampen nach der Zielzone', () => {
    const wrapper = mount(WorkoutProfile, {
      props: { steps: [step(45, 70), step(70, 70), step(110, 110)] },
    })
    const [ramp, endurance, vo2max] = wrapper
      .findAll<HTMLElement>('.bar')
      .map((bar) => bar.element.style.background)
    expect(ramp).toBeTruthy()
    expect(ramp).toBe(endurance)
    expect(vo2max).not.toBe(endurance)
  })
})
