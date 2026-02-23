import { Flex, Text, LinkBox, LinkOverlay, Image } from '@chakra-ui/react'
import { colors } from '@/theme/cssVariables/colors'
import { MintInfo } from '../type'
import { createTimeDiff, useReferrerQuery } from '../utils'
import { formatCurrency } from '@/utils/numberish/formatter'
import NextLink from 'next/link'
import { getImgProxyUrl } from '@/utils/url'

export const TopListCard = ({
  mintInfo
}: {
  mintInfo: MintInfo
}) => {
  const query = useReferrerQuery('&')

  return (
    <LinkBox as="article" width="100%">
      <Flex justifyContent="space-between" alignItems="center">
        <Flex alignItems="center" gap={2}>
          <Image
            src={getImgProxyUrl(mintInfo.imgUrl, 40)}
            fallbackSrc={mintInfo.imgUrl}
            width="40px"
            height="40px"
            objectFit="cover"
          />

          <LinkOverlay as={NextLink} href={`/launchpad/token?mint=${mintInfo.mint}${query}`}>
            <Flex flexDirection="column">
              <Text fontSize="xs" color={colors.lightPurple} noOfLines={1}>
                New Token Created
              </Text>
              <Text fontWeight="medium" noOfLines={1}>
                {mintInfo.symbol}{' '}
                <Text as="span" color={colors.lightPurple}>
                  ({mintInfo.name})
                </Text>
              </Text>
            </Flex>
          </LinkOverlay>
        </Flex>

        <Flex flexDirection="column" alignItems="flex-end">
          <Text color={colors.textLaunchpadLink} fontSize="xs">
            MC:{' '}
            {formatCurrency(mintInfo.marketCap, {
              symbol: '$',
              abbreviated: true,
              decimalPlaces: 2
            })}
          </Text>
          <Text color={colors.lightPurple} fontSize="xs">
            {createTimeDiff(mintInfo.createAt)}
          </Text>
        </Flex>
      </Flex>
    </LinkBox>
  )
}
