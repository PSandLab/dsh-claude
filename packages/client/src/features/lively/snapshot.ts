import { buildElement } from '@dsh-claude-style/engine/dom'

const WIDTH = 900
const PAD = 48
const LINE = 26
/** A picture longer than this is not one anybody pastes. */
const MAX_LINES = 220

function wrap(paint: CanvasRenderingContext2D, text: string) {
  const lines: string[] = []
  for (const source of text.split('\n')) {
    let line = ''
    for (const word of source.split(/(?<=\s)/)) {
      if (paint.measureText(line + word).width > WIDTH - PAD * 2 && line !== '') {
        lines.push(line)
        line = ''
      }
      line += word
    }
    lines.push(line)
  }
  return lines.slice(0, MAX_LINES)
}

/** Draw `text` on a card in the page's own colours and type, as a PNG. */
export function snapshot(text: string) {
  const style = getComputedStyle(document.body)
  const canvas = buildElement('canvas')
  const paint = canvas.getContext('2d')
  if (paint === null) return Promise.resolve(null)
  const font = `16px ${style.fontFamily}`
  paint.font = font
  const lines = wrap(paint, text)
  const height = lines.length * LINE + PAD * 2
  canvas.width = WIDTH * 2
  canvas.height = height * 2
  paint.scale(2, 2)
  paint.fillStyle = style.getPropertyValue('--dsw-alias-bg-layer-3').trim() || style.backgroundColor
  paint.fillRect(0, 0, WIDTH, height)
  paint.fillStyle = style.getPropertyValue('--dsw-alias-brand-primary').trim()
  paint.fillRect(0, 0, WIDTH, 6)
  paint.fillStyle = style.color
  paint.font = font
  paint.textBaseline = 'top'
  lines.forEach((line, index) => paint.fillText(line, PAD, PAD + index * LINE))
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
}

export function download(name: string, blob: Blob) {
  const link = buildElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}
