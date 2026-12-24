import * as React from 'react'
import { currentSessionId, hostSessions, hostUiWorkspace, hostWorkspaces } from '@dsh-claude-style/engine/host'
import type { HostContext } from '@dsh-claude-style/engine/host'
import { sessionSource } from '../../shared/session-source'
import { formatCompactTokens } from '../../shared/format'
import type { HomePanel } from './data'
import { copy } from './copy'

const h = React.createElement

export function recentConversations(ctx: HostContext) {
  const sessions = sessionSource(ctx)
  return function Recent() {
    const [, update] = React.useState(0)
    React.useEffect(() => {
      const refresh = () => update(value => value + 1)
      const unlist = hostSessions(ctx)?.list.subscribe(refresh)
      const ungroup = hostWorkspaces(ctx)?.list.subscribe(refresh)
      return () => { unlist?.(); ungroup?.() }
    }, [])
    const actions = hostUiWorkspace(ctx)
    if (!actions) return null
    const active = currentSessionId(ctx)
    const entries = sessions().filter(entry => entry.summary.id !== active).slice(0, 3)
    if (!entries.length) return null
    const dates = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
    return h('div', { className: 'dsh-claude-home-recent' },
      h('strong', null, copy('homeContinue')),
      entries.map(({ summary, workspace }) => h('button', {
        type: 'button', key: summary.id, onClick: () => actions.openSession(summary.id),
        title: [workspace, summary.displayTitle].filter(Boolean).join(' / '),
      }, h('span', null, summary.displayTitle), h('small', null, workspace),
      h('time', null, dates.format(summary.updatedAt)))),
    )
  }
}

export function activityButton(data: HomePanel, expanded: boolean, change: (open: boolean) => void) {
  const days = data.grid.cells.slice(-14)
  const peak = Math.max(1, ...days.map(day => day.tokens))
  const sum = (start: number) => days.slice(start, start + 7).reduce((total, day) => total + day.tokens, 0)
  const current = sum(7)
  const previous = sum(0)
  const label = current || previous ? copy('homeWeek') + ' · ' + formatCompactTokens(current) : copy('homeQuiet')
  return h('button', {
    type: 'button', className: 'dsh-claude-home-summary',
    'aria-expanded': expanded, onClick: () => change(!expanded),
    title: data.known ? copy('homePrevious') + ' · ' + formatCompactTokens(previous) : undefined,
  }, h('strong', null, copy('homeActivity')),
  h('span', { className: 'dsh-claude-home-spark', 'aria-hidden': true },
    days.map(day => h('i', { key: day.date, style: { height: Math.round(3 + 17 * day.tokens / peak) + 'px' } }))),
  h('small', null, data.known ? label : '…'),
  current && previous ? h('b', null, new Intl.NumberFormat(undefined, { style: 'percent', signDisplay: 'exceptZero' }).format(current / previous - 1)) : null)
}
