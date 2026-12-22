import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

import StoryOverlayButton from '../components/StoryOverlayButton.vue'
import * as overlay from '../plan/storyOverlay'

const data = { title: 'Zusatzfahrt', date: '', stats: [{ label: 'Distanz', value: '36 km' }] }
const route: [number, number][] = [
  [52.5, 13.4],
  [52.6, 13.5],
]

describe('StoryOverlayButton', () => {
  const fetchMock = vi.fn<(url: string) => Promise<unknown>>(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ riddenKm: 187, goalKm: 500 }),
  }))
  let render: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    URL.createObjectURL = () => 'blob:x'
    URL.revokeObjectURL = () => undefined
    render = vi.spyOn(overlay, 'renderOverlayBlob').mockResolvedValue(new Blob())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    fetchMock.mockClear()
  })

  it('holt Strecke und Festive-Stand beim Öffnen und zeichnet sie', async () => {
    const loadRoute = vi.fn<() => Promise<[number, number][] | null>>(async () => route)
    const wrapper = mount(StoryOverlayButton, {
      props: { data, rideDay: '2026-12-26', loadRoute },
    })
    expect(loadRoute).not.toHaveBeenCalled()

    await wrapper.get('.open').trigger('click')
    await flushPromises()

    expect(fetchMock.mock.calls[0]![0]).toContain('/me/festive-500?day=2026-12-26')
    expect(render.mock.lastCall![0]).toMatchObject({
      route,
      festive500: { riddenKm: 187, goalKm: 500 },
    })
    expect(wrapper.get('.primary').attributes('disabled')).toBeUndefined()
  })

  it('fragt außerhalb der Festive 500 nicht nach dem Stand', async () => {
    const wrapper = mount(StoryOverlayButton, { props: { data, rideDay: '2026-12-23' } })
    await wrapper.get('.open').trigger('click')
    await flushPromises()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(render).toHaveBeenCalledTimes(1)
  })
})
