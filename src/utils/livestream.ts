export type LivestreamType = 'youtube' | 'twitch' | 'tiktok' | null
export type MediaType = 'live' | 'story'

export interface LivestreamInfo {
  type: LivestreamType
  videoId: string
  embedUrl: string
  originalUrl: string
  mediaType?: MediaType
}

/**
 * 解析 YouTube 直播链接
 */
function parseYouTubeUrl(url: string): Omit<LivestreamInfo, 'mediaType'> | null {
  try {
    const urlObj = new URL(url)
    let videoId: string | null = null

    // youtube.com/watch?v=VIDEO_ID
    if (urlObj.hostname.includes('youtube.com') && urlObj.pathname === '/watch') {
      videoId = urlObj.searchParams.get('v')
    }
    // youtu.be/VIDEO_ID
    else if (urlObj.hostname === 'youtu.be') {
      videoId = urlObj.pathname.slice(1)
    }
    // youtube.com/embed/VIDEO_ID
    else if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.startsWith('/embed/')) {
      videoId = urlObj.pathname.slice(7)
    }
    // youtube.com/live/VIDEO_ID
    else if (urlObj.hostname.includes('youtube.com') && urlObj.pathname.startsWith('/live/')) {
      videoId = urlObj.pathname.slice(6)
    }

    if (videoId) {
      return {
        type: 'youtube',
        videoId,
        embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1`,
        originalUrl: url
      }
    }
  } catch {
    // Invalid URL
  }

  return null
}

/**
 * 解析 Twitch 直播链接
 */
function parseTwitchUrl(url: string): Omit<LivestreamInfo, 'mediaType'> | null {
  try {
    const urlObj = new URL(url)
    let channelName: string | null = null

    // twitch.tv/CHANNEL_NAME
    if (urlObj.hostname.includes('twitch.tv')) {
      const pathParts = urlObj.pathname.split('/').filter(Boolean)
      if (pathParts.length > 0) {
        channelName = pathParts[0]
      }
    }
    // player.twitch.tv/?channel=CHANNEL_NAME
    else if (urlObj.hostname === 'player.twitch.tv') {
      channelName = urlObj.searchParams.get('channel')
    }

    if (channelName) {
      const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost'
      return {
        type: 'twitch',
        videoId: channelName,
        embedUrl: `https://player.twitch.tv/?channel=${channelName}&parent=${hostname}&muted=false`,
        originalUrl: url
      }
    }
  } catch {
    // Invalid URL
  }

  return null
}

/**
 * 解析 TikTok 视频链接（主要用于 story，站内不嵌播，点击跳转）
 */
function parseTikTokUrl(url: string): Omit<LivestreamInfo, 'mediaType'> | null {
  try {
    const urlObj = new URL(url)

    if (!urlObj.hostname.includes('tiktok.com')) return null

    const pathParts = urlObj.pathname.split('/').filter(Boolean)
    let videoId = ''

    // 典型结构：/ @user / video / VIDEO_ID
    const videoIndex = pathParts.indexOf('video')
    if (videoIndex >= 0 && pathParts[videoIndex + 1]) {
      videoId = pathParts[videoIndex + 1]
    } else {
      // 兜底：用路径当成一个“ID”，至少满足类型约束
      videoId = pathParts[pathParts.length - 1] || url
    }

    return {
      type: 'tiktok',
      videoId,
      // 对 story 来说我们不在站内嵌播，点击时直接用 originalUrl 打开
      // embedUrl 随便给一个合法的 URL 即可，这里就用原地址
      embedUrl: url,
      originalUrl: url
    }
  } catch {
    return null
  }
}


/**
 * 解析直播/视频链接，返回平台类型和视频ID
 */
export function parseLivestreamUrl(url: string, mediaType: MediaType = 'live'): LivestreamInfo | null {
  if (!url || typeof url !== 'string') return null

  let info: Omit<LivestreamInfo, 'mediaType'> | null = null

  // 尝试解析 YouTube
  const youtubeInfo = parseYouTubeUrl(url)
  if (youtubeInfo) {
    info = youtubeInfo
  } else {
    // 尝试解析 Twitch
    const twitchInfo = parseTwitchUrl(url)
    if (twitchInfo) {
      info = twitchInfo
    }
  }
  // 3）如果还没解析出来，并且是 story，就再尝试 TikTok
  if (!info && mediaType === 'story') {
    const tiktokInfo = parseTikTokUrl(url)
    if (tiktokInfo) {
      info = tiktokInfo
    }
  }
  if (info) {
    return {
      ...info,
      mediaType
    }
  }

  return null
}
