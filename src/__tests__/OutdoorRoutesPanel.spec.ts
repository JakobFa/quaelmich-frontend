import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'

import OutdoorRoutesPanel from '../components/OutdoorRoutesPanel.vue'
import type { OutdoorRoutes } from '../plan/outdoorRoutes'
import type { RouteDistance } from '../plan/routeDistance'

const distance: RouteDistance = {
  road: { low: 50, high: 60 },
  gravel: { low: 40, high: 50 },
  fromOwnFtp: true,
}

const routes: OutdoorRoutes = {
  stravaConnected: true,
  stravaPrivateRoutes: false,
  stravaFailed: false,
  routes: [
    {
      id: 'strava-1',
      source: 'STRAVA',
      name: 'Rennradrunde',
      distanceKm: 56.2,
      elevationGainMeters: 380,
      surface: 'ROAD',
      url: 'https://www.strava.com/routes/1',
      starred: true,
    },
    {
      id: 'gpx-7',
      source: 'GPX',
      name: 'Komoot-Schleife',
      distanceKm: 90,
      elevationGainMeters: 900,
      surface: 'GRAVEL',
      url: null,
      starred: false,
    },
  ],
}

function stubFetch(handler: (url: string, init?: RequestInit) => unknown) {
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<unknown>>(
    async (url, init) => {
      const body = handler(url, init)
      return {
        ok: body !== undefined,
        status: body === undefined ? 404 : 200,
        json: async () => body,
      }
    },
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function mountPanel() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:path(.*)*', component: { template: '<div />' } }],
  })
  const wrapper = mount(OutdoorRoutesPanel, {
    props: { distance, advice: { maxElevation: 550, climb: null, text: '' } },
    global: { plugins: [router] },
  })
  await flushPromises()
  return wrapper
}

afterEach(() => vi.unstubAllGlobals())

describe('OutdoorRoutesPanel', () => {
  it('zeigt die passenden Runden mit Link zu Strava', async () => {
    stubFetch((url) => (url.endsWith('/me/routes') ? routes : undefined))
    const wrapper = await mountPanel()
    const matches = wrapper.findAll('[data-test="route-match"]')
    expect(matches).toHaveLength(1)
    expect(matches[0]!.text()).toContain('Rennradrunde')
    expect(matches[0]!.text()).toContain('56,2 km · 380 hm · Straße')
    expect(matches[0]!.get('a').attributes('href')).toBe('https://www.strava.com/routes/1')
    expect(wrapper.text()).toContain('Private Strava-Routen')
    expect(wrapper.text()).toContain('Deine GPX-Runden (1)')
  })

  it('bietet immer die Planer an', async () => {
    stubFetch(() => undefined)
    const wrapper = await mountPanel()
    const links = wrapper.findAll('.planner').map((a) => a.attributes('href'))
    expect(links).toEqual([
      'https://www.komoot.com/de-de/plan',
      'https://www.strava.com/maps/create',
      'https://ridewithgps.com/routes/new',
    ])
    // Backend kennt die Runden nicht: keine Liste, kein Upload
    expect(wrapper.find('[data-test="add-gpx"]').exists()).toBe(false)
  })

  it('schickt aus der GPX-Datei nur Name, Länge, Höhenmeter und Untergrund', async () => {
    const fetchMock = stubFetch((url, init) => {
      if (url.endsWith('/me/routes') && init?.method === 'POST') {
        return { ...routes.routes[1], id: 'gpx-8', name: 'Neue Runde', distanceKm: 3.3 }
      }
      if (url.endsWith('/me/routes')) return { ...routes, routes: [] }
      return undefined
    })
    const wrapper = await mountPanel()
    await wrapper.get('[data-test="add-gpx"]').trigger('click')

    const points = [0, 1, 2, 3]
      .map((i) => `<trkpt lat="${52 + i * 0.01}" lon="13.4"><ele>${100 + i * 10}</ele></trkpt>`)
      .join('')
    const file = new File(
      [`<gpx><trk><name>Neue Runde</name><trkseg>${points}</trkseg></trk></gpx>`],
      'runde.gpx',
    )
    const input = wrapper.get('input[type="file"]')
    Object.defineProperty(input.element, 'files', { value: [file] })
    await input.trigger('change')
    await flushPromises()
    expect(wrapper.get('[data-test="gpx-summary"]').text()).toBe('3,3 km · 30 hm')

    await wrapper.get('input[value="GRAVEL"]').setValue(true)
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Runde speichern')!
      .trigger('click')
    await flushPromises()

    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(post[1]!.body as string)).toEqual({
      name: 'Neue Runde',
      distanceMeters: 3336,
      elevationGainMeters: 30,
      surface: 'GRAVEL',
    })
    expect(wrapper.text()).toContain('Deine GPX-Runden (1)')
  })
})
