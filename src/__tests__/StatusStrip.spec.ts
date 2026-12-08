import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import StatusStrip from '../components/StatusStrip.vue'
import type { AiAssessment, Progress } from '../api'
import type { StatusTile } from '../plan/status'

const progress: Progress = {
  xp: 4210,
  level: { number: 7, name: 'Bergziegen-Punk', fromXp: 3800 },
  nextLevel: { number: 8, name: 'Laktat-Rebell', fromXp: 5200 },
  streakWeeks: 4,
  plan: { week: 3, totalWeeks: 4, completed: 7, due: 9, daysToEvent: 18, eventName: 'Ötztaler' },
  load: { plannedTss: 340, actualTss: 310, chronicTss: 320, status: 'ON_TRACK' },
}
const tooMuch: Progress['load'] = {
  plannedTss: 201,
  actualTss: 232,
  chronicTss: 150,
  status: 'TOO_MUCH',
}
const ftp: StatusTile = { key: 'ftp', label: 'FTP', value: '265 W', sub: '3,7 W/kg', tone: null }

function mountStrip(props: Partial<InstanceType<typeof StatusStrip>['$props']> = {}) {
  return mount(StatusStrip, { props: { progress, ...props } })
}

describe('StatusStrip', () => {
  it('zeigt alle Werte in einer Zeile, Vergleichswerte erst in den Details', () => {
    const wrapper = mountStrip({ tiles: [ftp] })
    const line = wrapper.find('summary').text()

    expect(line).toContain('FTP 265 W')
    expect(line).toContain('Auf Kurs')
    expect(line).toContain('4 Wo.')
    expect(line).not.toContain('310 / 340')
    expect(wrapper.find('[data-test="tile-ftp"]').text()).toContain('3,7 W/kg')
    expect(wrapper.find('[data-test="tile-load"]').text()).toContain('310 / 340 TSS geplant')
    expect(wrapper.text()).not.toContain('Bergziegen-Punk')
  })

  it('lässt Auffälliges auch auf dem Handy in der Zeile', () => {
    const wrapper = mountStrip({ tiles: [ftp], progress: { ...progress, load: tooMuch } })
    const main = wrapper.findAll('summary .item:not(.minor)').map((item) => item.text())

    expect(main).toHaveLength(2)
    expect(main.join(' ')).toContain('Zu viel')
    expect(main.join(' ')).toContain('FTP')
  })

  it('zeigt bei "zu viel" den Schnitt als Vergleich und den Hinweis ohne Aufklappen', () => {
    const wrapper = mountStrip({ progress: { ...progress, load: tooMuch } })

    expect(wrapper.find('summary .bad').text()).toContain('Zu viel')
    expect(wrapper.find('[data-test="tile-load"]').text()).toContain('232 / 150 TSS Schnitt')
    expect(wrapper.find('.load-hint').text()).toContain('Deutlich mehr als sonst')
    expect(wrapper.find('details .load-hint').exists()).toBe(false)
  })

  it('braucht keinen Hinweis, wenn alles passt', () => {
    expect(mountStrip().find('.load-hint').exists()).toBe(false)
  })

  it('zeigt den Hinweis auf fehlende Schlafdaten ohne Aufklappen', () => {
    const wrapper = mountStrip({ sleepNote: 'Seit 3 Tagen keine neuen Schlafdaten.' })

    expect(wrapper.find('[data-test="sleep-gap"]').text()).toContain('Seit 3 Tagen')
    expect(wrapper.find('details [data-test="sleep-gap"]').exists()).toBe(false)
    expect(mountStrip().find('[data-test="sleep-gap"]').exists()).toBe(false)
  })

  describe('im KI-Modus', () => {
    const fresh: AiAssessment = {
      status: null,
      note: 'Zwei harte Tage, morgen locker.',
      updatedAt: '2026-10-21T05:12:00Z',
      fresh: true,
    }

    it('zeigt unter den Werten die kurze Einschätzung der KI', () => {
      const wrapper = mountStrip({ aiMode: true, aiAssessment: fresh })

      expect(wrapper.find('summary').text()).toContain('Auf Kurs')
      expect(wrapper.find('[data-test="ai-assessment"]').text()).toContain(
        'Zwei harte Tage, morgen locker.',
      )
    })

    it('zeigt eine alte Einschätzung nicht, sondern sagt, seit wann die KI schweigt', () => {
      const wrapper = mountStrip({ aiMode: true, aiAssessment: { ...fresh, fresh: false } })

      expect(wrapper.find('[data-test="ai-assessment"]').exists()).toBe(false)
      expect(wrapper.find('[data-test="ai-stale"]').text()).toContain(
        'nicht zu deiner Form gemeldet',
      )
    })

    it('verspricht keine automatische Anpassung', () => {
      const wrapper = mountStrip({ aiMode: true, progress: { ...progress, load: tooMuch } })

      expect(wrapper.text()).not.toContain('quaelmich macht')
      expect(wrapper.text()).toContain('deine KI')
    })
  })
})
