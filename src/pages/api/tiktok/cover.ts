import type { NextApiRequest, NextApiResponse } from 'next'
import axios from 'axios'

/**
 * ---- 简单内存缓存（进程级，pm2 重启会清空）----
 * key: TikTok 原始 url
 * value: { buffer, contentType, expire }
 */
const cache = new Map<
  string,
  { buffer: Buffer; contentType: string; expire: number }
>()

const CACHE_TTL = 1000 * 60 * 60 * 6 // 6 小时

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { url } = req.query

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ code: 1, message: 'Missing url' })
  }

  const now = Date.now()

  // ---- 缓存命中 ----
  const cached = cache.get(url)
  if (cached && cached.expire > now) {
    console.log('[TikTok cover] cache hit')

    res.setHeader('Content-Type', cached.contentType)
    res.setHeader(
      'Cache-Control',
      'public, max-age=21600, stale-while-revalidate=86400'
    )
    return res.status(200).send(cached.buffer)
  }

  try {
    // ---- 调 TikWM，获取 cover URL ----
    const tikwmApi = `https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`
    const infoResp = await axios.get(tikwmApi, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 10000
    })

    const coverUrl = infoResp.data?.data?.cover
    if (!coverUrl) {
      console.error('[TikTok cover] No cover in TikWM response')
      return res.status(502).json({
        code: 1,
        message: 'Failed to get TikTok cover'
      })
    }

    // ---- 拉取真实图片（二进制）----
    const imgResp = await axios.get(coverUrl, {
      responseType: 'arraybuffer',
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Referer: 'https://www.tiktok.com/'
      }
    })

    const buffer = Buffer.from(imgResp.data)
    const contentType =
      imgResp.headers['content-type'] || 'image/jpeg'

    // ---- 写入缓存 ----
    cache.set(url, {
      buffer,
      contentType,
      expire: now + CACHE_TTL
    })

    console.log('[TikTok cover] fetched & cached')

    // ---- 返回图片给浏览器 ----
    res.setHeader('Content-Type', contentType)
    res.setHeader(
      'Cache-Control',
      'public, max-age=21600, stale-while-revalidate=86400'
    )

    return res.status(200).send(buffer)
  } catch (err: any) {
    console.error('[TikTok cover] error:', err?.message)

    return res.status(502).json({
      code: 1,
      message: 'TikTok cover fetch failed'
    })
  }
}
