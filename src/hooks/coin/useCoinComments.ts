import { useEffect, useState, useCallback } from 'react'
import { Comment } from '@/hooks/launchpad/type'
import { getMessageByCoin } from '@/utils/util'

export default function useCoinComments(mint?: string) {
  const [comments, setComments] = useState<Comment[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const fetchComments = useCallback(async () => {
    if (!mint) return
    setIsLoading(true)

    try {
      const data = await getMessageByCoin(mint)
      // @ts-ignore
      const mapped: Comment[] = data.map((item: any) => ({
        id: item._id,
        wallet: item.sender?.wallet,
        text: item.msg,
        imgUrl: item.img || undefined,
        createAt: item.time
      }))
console.log('[coin comments raw]', data)
console.log('[coin comments mapped]', mapped)

      setComments(mapped)
    } catch (e) {
      console.error('[useCoinComments] error', e)
      setComments([])
    } finally {
      setIsLoading(false)
    }
  }, [mint])

  useEffect(() => {
    fetchComments()
  }, [fetchComments])

  return {
    mergedComments: comments,
    isLoading,
    isEmptyPrevComments: true, 
    prevCommentsLoading: false,
    loadNewComments: fetchComments,
    loadMorePrev: () => {}
  }
}
