import { LivestreamType } from '@/utils/livestream'
import { useState, useCallback } from 'react'
import useSWRImmutable from 'swr/immutable'
import axios from '@/api/axios'
import { useEvent } from '../useEvent'

/**
 * 直播 / Story 记录
 * type: 1 = live, 2 = story
 */
export interface LivestreamRecord {
  id: number
  token: string
  wallet: string
  platform: Exclude<LivestreamType, null>
  url: string
  ext?: string
  status: number
  type: number // 1 = live, 2 = story
  create_time: number
  created_at: string
  updated_at: string
}

/**
 * 创建直播响应
 */
interface CreateLivestreamResponse {
  message: string
  code: number
  data?: { id: number }
}

/**
 * 删除直播响应
 */
interface DeleteLivestreamResponse {
  message: string
  code: number
}

/**
 * 查询列表响应：live + story 都在 data 里
 */
interface LiveListResponse {
  message: string
  code: number
  data: {
    live: LivestreamRecord[]
    story: LivestreamRecord[]
  }
}

interface UseLivestreamOptions {
  wallet?: string
  mint?: string // token
}

export default function useLivestream(options?: UseLivestreamOptions) {
  const { wallet, mint } = options || {}

  const [isCreating, setIsCreating] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const liveHost = 'https://api.geng.one/act/api/live'

  const fetcher = useCallback(
    (url: string): Promise<LiveListResponse> => axios.get(url, { skipError: true }),
    []
  )

  const shouldFetch = !!mint

  const { data, isLoading, error, mutate } = useSWRImmutable<LiveListResponse>(
    shouldFetch ? `${liveHost}/list/${mint}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60 * 1000
    }
  )

  // live 列表（type=1）
  const livestreams: LivestreamRecord[] = data?.data?.live || []
  // story 列表（type=2），从同一个接口的字段里取
  const stories: LivestreamRecord[] = data?.data?.story || []

  /**
   * 创建直播 / Story
   * type:
   *   1 = live（直播）
   *   2 = story（视频/短片）
   */
  const createLivestream = useEvent(
    async (params: {
      platform: Exclude<LivestreamType, null>
      url: string
      title?: string
      status?: number
      type?: number // 不传默认 1
    }) => {
      if (!wallet || !mint) throw new Error('wallet and mint required')

      setIsCreating(true)
      try {
        const payload = {
          token: mint,
          wallet,
          platform: params.platform,
          url: params.url,
          status: params.status ?? 1,
          type: params.type ?? 1,
          ext: params.title ? JSON.stringify({ title: params.title }) : '{}'
        }

        const response: CreateLivestreamResponse = await axios.post(
          `${liveHost}/create`,
          payload
        )

        if (response.code === 0) {
          await mutate()
          return response.data?.id
        } else {
          throw new Error(response.message)
        }
      } finally {
        setIsCreating(false)
      }
    }
  )

  /**
   * 删除直播 / Story
   * id 是全局唯一的记录 id
   */
  const deleteLivestream = useEvent(async (id: number) => {
    if (!wallet) throw new Error('wallet required')

    setIsDeleting(true)
    try {
      const response: DeleteLivestreamResponse = await axios.post(
        `${liveHost}/delete`,
        { wallet, id }
      )

      if (response.code === 0) {
        await mutate()
        return true
      } else {
        throw new Error(response.message)
      }
    } finally {
      setIsDeleting(false)
    }
  })

  return {
    // 数据
    livestreams,  // 直播
    stories,      // Story 列表（从同一个接口来的）
    isLoading,
    error,

    // 操作
    createLivestream,
    deleteLivestream,
    mutate,       // 手动刷新用

    // 状态
    isCreating,
    isDeleting
  }
}
