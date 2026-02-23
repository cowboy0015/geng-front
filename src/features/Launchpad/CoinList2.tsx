import React, {
  RefObject,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react'
import TokenListCard from './components/TokenListCard'
import useMintList, { MintSortField } from '@/hooks/launchpad/useMintList'
import useMintInfo from '@/hooks/launchpad/useMintInfo'
import { getMintWatchList } from './utils'
import { MintInfo } from './type'

/* =======================
 * Types
 * ======================= */

export interface SearchProps {
  isSearch: boolean
  isLoading: boolean
  data: MintInfo[]
  hasMore: boolean
  onLoadMore: () => void
}

export interface CoinListActionRef {
  onSearchChange: (props: SearchProps) => void
  refresh: () => void
}

interface Props {
  sort?: MintSortField
  meta: string
  platformId?: string
  showAnimations?: boolean
  includeNsfw?: boolean
  actionRef?: RefObject<CoinListActionRef>

  externalData?: MintInfo[]
  externalLoading?: boolean
  onLoadMore?: () => void
  hasMore?: boolean
}

/* =======================
 * Component
 * ======================= */

export const CoinList = ({
  sort,
  meta,
  platformId,
  showAnimations,
  includeNsfw,
  actionRef,
  externalData,
  externalLoading,
  onLoadMore,
  hasMore: externalHasMore
}: Props) => {
  const [searchResult, setSearchResult] = useState<{
    isSearch: boolean
    isLoading: boolean
    data: MintInfo[]
    hasMore: boolean
    onLoadMore: () => void
  }>({
    isSearch: false,
    isLoading: false,
    data: [],
    hasMore: false,
    onLoadMore: () => {}
  })

  const timeRef = useRef(Date.now())
  const isWatchList = meta === 'watch_list'

  // 使用 state 追踪 watch list，以便响应 localStorage 变化
  const [watchMints, setWatchMints] = useState<string[]>(() => 
    isWatchList ? getMintWatchList().reverse() : []
  )

  // 定期检查 localStorage 的变化（仅在 watch_list 模式下）
  React.useEffect(() => {
    if (!isWatchList) return

    const checkWatchList = () => {
      const currentList = getMintWatchList().reverse()
      const currentListStr = currentList.join(',')
      const watchMintsStr = watchMints.join(',')
      
      if (currentListStr !== watchMintsStr) {
        setWatchMints(currentList)
      }
    }

    // 立即检查一次
    checkWatchList()

    // 每 500ms 检查一次
    const timer = setInterval(checkWatchList, 500)

    return () => clearInterval(timer)
  }, [isWatchList, watchMints])

  /* =======================
   * Internal mint list
   * ======================= */

  const {
    data: internalData,
    isLoading: internalLoading,
    loadMore,
    hasMore,
    mutate
  } = useMintList({
    sort,
    notRefresh: !showAnimations,
    includeNsfw,
    platformId,
    mintType: isWatchList ? 'default' : (meta as 'heating' | 'graduated'),
    timeTag: timeRef.current
  })

  /* =======================
   * Watch list
   * ======================= */

  const {
    data: allWatchMintData,
    isLoading: isWatchLoading
  } = useMintInfo({
    mints: watchMints
  })

  // 当 watchMints 为空时返回空数组，否则返回接口数据
  const watchMintData = watchMints.length > 0 ? allWatchMintData : []

  /* =======================
   * Expose actions to parent
   * ======================= */

  useImperativeHandle(
    actionRef,
    () => ({
      refresh: () => {
        if (!externalData) {
          mutate()
        }
      },
      onSearchChange: ({
        isSearch,
        isLoading,
        data,
        hasMore,
        onLoadMore
      }) => {
        setSearchResult({
          isSearch,
          isLoading,
          data,
          hasMore,
          onLoadMore
        })
      }
    }),
    [mutate, externalData]
  )

  /* =======================
   * Resolve final data source
   * ======================= */

  const baseTokens: MintInfo[] = searchResult.isSearch
    ? searchResult.data
    : isWatchList
      ? watchMintData
      : externalData ?? internalData

  const resolvedTokens: MintInfo[] = useMemo(() => {
    if (!baseTokens) return []

    if (meta === 'graduated') {
      return baseTokens.filter(t => t.isGraduated)
    }

    return baseTokens
  }, [baseTokens, meta])

  const resolvedLoading: boolean = searchResult.isSearch
    ? searchResult.isLoading
    : isWatchList
      ? isWatchLoading
      : externalLoading ?? internalLoading

  const resolvedHasMore =
    searchResult.isSearch
      ? searchResult.hasMore
      : externalData
        ? (externalHasMore ?? false)
        : isWatchList
          ? false
          : hasMore ?? false

  const resolvedLoadMore =
    searchResult.isSearch
      ? searchResult.onLoadMore
      : externalData
        ? onLoadMore
        : isWatchList
          ? undefined
          : loadMore

  return (
    <TokenListCard
      tokens={resolvedTokens}
      isLoading={resolvedLoading}
      hasMore={resolvedHasMore}
      onLoadMore={resolvedLoadMore}
    />
  )
}
