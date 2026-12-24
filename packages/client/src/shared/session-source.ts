import { hostSessions, hostWorkspaces } from '@dsh-claude-style/engine/host'
import type { HostContext } from '@dsh-claude-style/engine/host'
import { isNonPrimarySessionOrigin } from '@dsh-claude-style/contracts/services'
import type { HostSessionSummary, HostWorkspaceListSnapshot } from '@dsh-claude-style/contracts/services'
import { createIdentityMemo } from './identity-memo'

export function sessionSource(ctx: HostContext, memo = createIdentityMemo<{ summary: HostSessionSummary, workspace: string }[]>()) {
  /** Workspace title by session id, from the workspace list's own accounting. */
  function workspaceTitles(snapshot: HostWorkspaceListSnapshot) {
    const titles: Record<string, string> = {}
    for (let i = 0; i < snapshot.items.length; i++) {
      const workspace = snapshot.items[i]
      for (let s = 0; s < workspace.sessionIds.length; s++) {
        if (titles[workspace.sessionIds[s]] === undefined) titles[workspace.sessionIds[s]] = workspace.title
      }
    }
    return titles
  }

  /**
   * The sessions a person can open, newest first: the host's list minus
   * archived ones, subagent children and blank placeholders — the host
   * tree's own visibility rule with the archived filter off.
   */
  function openableSessions() {
    const sessions = hostSessions(ctx)
    const workspaces = hostWorkspaces(ctx)
    if (!sessions || !workspaces) return []
    const list = sessions.list.getSnapshot()
    const archive = workspaces.list.getSnapshot()
    return memo.get([list, archive], () => {
      const archived = new Set(archive.archivedSessionIds)
      const titles = workspaceTitles(archive)
      const rows: { summary: HostSessionSummary, workspace: string }[] = []
      for (let i = 0; i < list.ids.length; i++) {
        const summary = list.byId[list.ids[i]]
        if (summary === undefined || summary.blank || isNonPrimarySessionOrigin(summary.origin) || archived.has(summary.id)) continue
        rows.push({ summary, workspace: titles[summary.id] || '' })
      }
      rows.sort((a, b) => b.summary.updatedAt - a.summary.updatedAt)
      return rows
    })
  }

  return openableSessions
}
