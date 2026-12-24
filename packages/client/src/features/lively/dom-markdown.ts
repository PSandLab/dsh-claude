import { CODE_BLOCK_CONTENT_SELECTOR, CODE_BLOCK_SELECTOR } from '@dsh-claude-style/contracts/dom'

const BLOCKS = 'p, h1, h2, h3, h4, h5, h6, ul, ol, pre, table, blockquote, hr'

function inline(node: Node): string {
  if (node instanceof Text) return node.data
  if (!(node instanceof HTMLElement) || node instanceof HTMLButtonElement) return ''
  const inner = [...node.childNodes].map(inline).join('')
  if (node.tagName === 'STRONG') return `**${inner}**`
  if (node.tagName === 'EM') return `*${inner}*`
  if (node.tagName === 'CODE') return `\`${inner}\``
  if (node.tagName === 'BR') return '\n'
  if (node instanceof HTMLAnchorElement) return `[${inner}](${node.href})`
  return inner
}

export function tableMarkdown(table: HTMLTableElement) {
  const rows = [...table.rows].map((row) => `| ${[...row.cells].map((cell) => inline(cell).trim().replaceAll('|', '\\|')).join(' | ')} |`)
  if (rows.length > 0) rows.splice(1, 0, `|${' --- |'.repeat(table.rows[0].cells.length)}`)
  return rows.join('\n')
}

function list(element: Element, depth: number): string {
  return [...element.children].map((item, index) => {
    const own = [...item.childNodes].filter((node) => !(node instanceof HTMLUListElement || node instanceof HTMLOListElement)).map(inline).join('').trim()
    const nested = [...item.children].filter((child) => child.matches('ul, ol')).map((child) => list(child, depth + 1))
    const mark = element.tagName === 'OL' ? `${index + 1}.` : '-'
    return [`${'  '.repeat(depth)}${mark} ${own}`, ...nested].join('\n')
  }).join('\n')
}

function block(element: Element): string {
  if (element.matches(CODE_BLOCK_SELECTOR)) {
    const code = element.querySelector(CODE_BLOCK_CONTENT_SELECTOR)?.textContent ?? ''
    return `\`\`\`\n${code.replace(/\n$/, '')}\n\`\`\``
  }
  if (element instanceof HTMLTableElement) return tableMarkdown(element)
  if (element.matches('ul, ol')) return list(element, 0)
  if (element.tagName === 'HR') return '---'
  if (element.tagName === 'BLOCKQUOTE') return toMarkdown(element).split('\n').map((line) => `> ${line}`).join('\n')
  if (element.tagName === 'PRE') return `\`\`\`\n${element.textContent ?? ''}\n\`\`\``
  const level = /^H([1-6])$/.exec(element.tagName)?.[1]
  const text = inline(element).trim()
  return level === undefined ? text : `${'#'.repeat(Number(level))} ${text}`
}

/** The rendered answer back as Markdown, block by block. */
export function toMarkdown(root: Element): string {
  const selector = `${CODE_BLOCK_SELECTOR}, ${BLOCKS}`
  const found = [...root.querySelectorAll(selector)].filter((element) => {
    const outer = element.parentElement?.closest(selector)
    return outer === null || outer === undefined || !root.contains(outer) || outer === root
  })
  return found.length === 0 ? inline(root).trim() : found.map(block).join('\n\n')
}
