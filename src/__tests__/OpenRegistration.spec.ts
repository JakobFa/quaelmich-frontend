import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { Component } from 'vue'

import { auth, endSession, startSession } from '../auth'
import router from '../router'
import { takeExpectedState } from '../strava/oauth'
import ConfirmRegistrationView from '../views/ConfirmRegistrationView.vue'
import LoginView from '../views/LoginView.vue'
import StravaCallbackView from '../views/StravaCallbackView.vue'

vi.mock('../strava/oauth', async (original) => ({
  ...(await original<typeof import('../strava/oauth')>()),
  takeExpectedState: vi.fn<() => string | null>(),
}))

/** info: Antworten auf die Frage nach dem Code der Reihe nach; status: Antwort auf alles andere */
function backend(status: number, info: object[] = [{ inviteRequired: false, full: false }]) {
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<unknown>>((url) => {
    const isInfo = url.endsWith('/auth/registration')
    const body = isInfo
      ? info.length > 1
        ? info.shift()
        : info[0]
      : { token: 'abc.def.ghi', email: 'lina@example.com' }
    return Promise.resolve({
      ok: isInfo || status < 400,
      status: isInfo ? 200 : status,
      json: () =>
        !isInfo && status === 202 ? Promise.reject(new Error('leer')) : Promise.resolve(body),
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function mountAt(path: string, component: Component) {
  await router.push(path)
  const wrapper = mount(component, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

async function register(wrapper: Awaited<ReturnType<typeof mountAt>>) {
  for (const field of wrapper.findAll('input[type=email]')) await field.setValue('lina@example.com')
  for (const field of wrapper.findAll('input[type=password]')) await field.setValue('geheim1234')
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

beforeEach(() => endSession())
afterEach(() => {
  vi.unstubAllGlobals()
  endSession()
})

describe('Offene Registrierung', () => {
  it('verweist nach dem Absenden auf die Mail und meldet noch nicht an', async () => {
    backend(202)
    const wrapper = await mountAt('/login?mode=register', LoginView)
    await register(wrapper)

    expect(wrapper.text()).toContain('Schau in dein Postfach')
    expect(wrapper.text()).toContain('lina@example.com')
    expect(auth.isLoggedIn.value).toBe(false)
  })

  it('sagt, wenn alle Plätze vergeben sind, und fragt nach einem Code', async () => {
    backend(201, [{ inviteRequired: true, full: true }])
    const wrapper = await mountAt('/login?mode=register', LoginView)

    expect(wrapper.text()).toContain('Alle freien Plätze sind vergeben')
    expect(wrapper.text()).toContain('Einladungscode')
  })

  it('erklärt es auch, wenn der letzte Platz erst beim Absenden weg ist', async () => {
    backend(403, [
      { inviteRequired: false, full: false },
      { inviteRequired: true, full: true },
    ])
    const wrapper = await mountAt('/login?mode=register', LoginView)
    await register(wrapper)

    expect(wrapper.find('.error').text()).toContain('Inzwischen sind alle freien Plätze vergeben')
    expect(wrapper.find('input[autocomplete=off][type=text]').exists()).toBe(true)
  })
})

describe('E-Mail bestätigen', () => {
  it('legt das Konto erst auf Knopfdruck an und geht dann zum Einrichten', async () => {
    const fetchMock = backend(201)
    const wrapper = await mountAt('/registrierung-bestaetigen?token=abc', ConfirmRegistrationView)
    expect(fetchMock).not.toHaveBeenCalled()

    await wrapper.find('button').trigger('click')
    await flushPromises()

    expect(JSON.parse(String(fetchMock.mock.calls[0]![1]!.body))).toEqual({ token: 'abc' })
    expect(auth.isLoggedIn.value).toBe(true)
    expect(router.currentRoute.value.name).toBe('onboarding')
  })

  it.each([
    [400, 'Link ungültig'],
    [409, 'Konto gibt es schon'],
    [403, 'Alle Plätze vergeben'],
    [500, 'Das hat nicht geklappt'],
  ])('erklärt die Antwort %i', async (status, text) => {
    backend(status)
    const wrapper = await mountAt('/registrierung-bestaetigen?token=abc', ConfirmRegistrationView)
    await wrapper.find('button').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain(text)
    expect(auth.isLoggedIn.value).toBe(false)
  })
})

describe('Rücksprung von Strava', () => {
  it('meldet das erreichte Limit', async () => {
    startSession('abc.def.ghi', 'lina@example.com')
    vi.mocked(takeExpectedState).mockReturnValue('s1')
    backend(409)
    const wrapper = await mountAt(
      '/strava/callback?state=s1&code=c&scope=read,activity:read_all',
      StravaCallbackView,
    )

    expect(wrapper.text()).toContain('Das Strava-Limit ist erreicht')
  })
})
