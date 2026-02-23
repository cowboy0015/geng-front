import { useCallback, useEffect, ChangeEvent, forwardRef, Ref } from 'react'
import { Input, InputGroup, InputLeftElement, useColorMode } from '@chakra-ui/react'
import SearchIcon from '@/icons/misc/SearchIcon'
import { MintInfo } from '../type'
import { useStateWithUrl } from '@/hooks/useStateWithUrl'

export interface OnSearchChangeData {
  searchTerm?: string
  data: MintInfo[]
  hasMore: boolean
  onLoadMore: () => void
  isLoading: boolean
}
// interface Props {
//   includeNsfw?: boolean
//   onSearchResultChange?: (props: OnSearchChangeData) => void
// }
interface Props {
  onSearchChange?: (search: string) => void
}

export const SearchInput = forwardRef<HTMLInputElement, Props>(
  ({ onSearchChange }, ref) => {
    const [searchTerm, setSearchTerm] = useStateWithUrl('', 'search', {
      fromUrl: (v) => v,
      toUrl: (v) => String(v)
    })

    const { colorMode } = useColorMode()
    const isLight = colorMode === 'light'

    const handleInputChange = useCallback(
      (e: ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value
        setSearchTerm(value)
        onSearchChange?.(value)
      },
      [setSearchTerm, onSearchChange]
    )

    return (
      <InputGroup width="100%" maxWidth={['100%', '11.5625rem', '16.25rem']}>
        <InputLeftElement pointerEvents="none">
          <SearchIcon color={isLight ? '#474ABB' : '#00FFA0'} />
        </InputLeftElement>
        <Input
          ref={ref}
          type="search"
          value={searchTerm}
          onChange={handleInputChange}
          placeholder="search all"
          background="#ABC4FF1F"
          borderRadius="26px"
        />
      </InputGroup>
    )
  }
)

