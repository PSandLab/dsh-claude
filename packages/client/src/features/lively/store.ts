/** Small per-viewer conveniences; a browser that refuses storage just forgets them. */
export function recall<T>(key: string, fallback: T): T {
  try {
    const held = localStorage.getItem(`dsh-claude-lively.${key}`)
    return held === null ? fallback : JSON.parse(held) as T
  } catch {
    return fallback
  }
}

export function remember(key: string, value: unknown) {
  try {
    localStorage.setItem(`dsh-claude-lively.${key}`, JSON.stringify(value))
  } catch {
    // Nothing depends on this being kept.
  }
}
