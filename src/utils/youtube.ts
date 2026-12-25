/**
 * Extracts a bare YouTube video ID from any of these formats:
 *   xbnmuBPHofU
 *   https://www.youtube.com/watch?v=xbnmuBPHofU
 *   https://youtu.be/xbnmuBPHofU
 *   https://www.youtube.com/embed/xbnmuBPHofU
 *   https://www.youtube.com/shorts/xbnmuBPHofU
 *
 * Returns null for empty / unrecognised input.
 */
export function getYouTubeId(input: string | null | undefined): string | null {
  if (!input) return null
  const s = input.trim()
  if (!s) return null

  // Already a bare 11-char ID (letters, digits, hyphen, underscore)
  if (/^[\w-]{11}$/.test(s)) return s

  try {
    const url = new URL(s)
    // youtu.be/<id>
    if (url.hostname === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0]
      return id || null
    }
    // youtube.com/watch?v=<id>
    const v = url.searchParams.get('v')
    if (v) return v
    // youtube.com/embed/<id>  or  youtube.com/shorts/<id>
    const parts = url.pathname.split('/')
    const idx = parts.findIndex(p => p === 'embed' || p === 'shorts' || p === 'v')
    if (idx !== -1 && parts[idx + 1]) return parts[idx + 1]
  } catch {
    // not a valid URL — maybe a partial string; return as-is if 11 chars
    if (/^[\w-]{11}$/.test(s)) return s
  }

  return null
}

export function youtubeThumbnail(input: string | null | undefined, quality: 'mq' | 'hq' | 'max' = 'mq'): string | null {
  const id = getYouTubeId(input)
  if (!id) return null
  const q = quality === 'max' ? 'maxresdefault' : quality === 'hq' ? 'hqdefault' : 'mqdefault'
  return `https://i.ytimg.com/vi/${id}/${q}.jpg`
}

export function youtubeEmbedUrl(input: string | null | undefined): string | null {
  const id = getYouTubeId(input)
  if (!id) return null
  return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`
}
