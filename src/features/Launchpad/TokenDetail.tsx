import React, { memo, useState, useMemo, useCallback, ReactNode, useRef, useEffect } from 'react'
import { useRouter } from 'next/router'
import { Box, Grid, GridItem, Flex, Text, Button, Avatar, Link, useColorMode, useToast, Image } from '@chakra-ui/react'
import { Trans, useTranslation } from 'react-i18next'
import { colors } from '@/theme/cssVariables/colors'
import TVChart from '@/components/TradingView/TVChart'
import ChevronLeftIcon from '@/icons/misc/ChevronLeftIcon'
import CommentIcon from '@/icons/misc/CommentIcon'
import Tabs from '@/components/Tabs'
import { launchpadShareRate, useAppStore, useDialogsStore } from '@/store'
import { DialogTypes } from '@/constants/dialogs'
import TradeBox from './components/TradeBox'
import Info from './components/Info'
import Comments, { CommentAction } from './components/Comments'
import Transactions from './components/Transactions'
import Holders from './components/Holders'
import ConnectedButton from '@/components/ConnectedButton'
import useCheckToken from '@/hooks/launchpad/useCheckToken'
import { getATAAddress, getPdaLaunchpadVaultId, LaunchpadPoolInfo, Curve, PlatformConfig } from '@raydium-io/raydium-sdk-v2'
import { PublicKey } from '@solana/web3.js'
import { TOKEN_PROGRAM_ID } from '@solana/spl-token'
import usePoolRpcInfo from '@/hooks/launchpad/usePoolRpcInfo'
import ToPublicKey from '@/utils/publicKey'
import { X, Info as InfoIcon, Tv } from 'react-feather'
import useMintInfo from '@/hooks/launchpad/useMintInfo'
import { formatCurrency } from '@/utils/numberish/formatter'
import useTokenPrice from '@/hooks/token/useTokenPrice'
import Decimal from 'decimal.js'
import { createTimeDiff, useReferrerQuery } from './utils'
import { addPoolListener, removePoolListener } from '@/components/TradingView/streaming'
import NextLink from 'next/link'
import { wsolToSolToken } from '@/utils/token'
import { ToLaunchPadConfig } from '@/hooks/launchpad/utils'
import { CopyButton } from '@/components/CopyButton'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { LocalStorageKey } from '@/constants/localStorage'
import { toastSubject } from '@/hooks/toast/useGlobalToast'
import { getImgProxyUrl } from '@/utils/url'
import { isMobile } from 'react-device-detect'
import useFetchRpcPoolData from '@/hooks/pool/amm/useFetchRpcPoolData'
import useFetchCpmmRpcPoolData from '@/hooks/pool/amm/useFetchCpmmRpcPoolData'
import useMeta from '@/hooks/launchpad/useMeta'
import Loader from '@/components/Loader'
import LivestreamPlayer from '@/components/LivestreamPlayer'
import { LivestreamInfo, parseLivestreamUrl } from '@/utils/livestream'
import { useEvent } from '@/hooks/useEvent'
import useLivestream from '@/hooks/launchpad/useLivestream'
import useWalletSign from '@/hooks/launchpad/useWalletSign'
import StorySection from './components/StorySection'
import { getCoinInfo } from '@/utils/util'
import { coinInfo } from '@/utils/types'
import { getSolPriceInUSD } from '@/utils/util'

enum Tab {
  Comments = 'Comments',
  Transactions = 'Transactions',
  Holders = 'Holders',
  Info = 'Info'
}

type TabItem<T = Tab> = {
  content: ReactNode
  label: string
  value: T
  slotToolbar?: React.ReactNode
}

const TokenDetail = () => {

  const { checkToken } = useCheckToken()
  const router = useRouter()
  const { t } = useTranslation()
  const openDialog = useDialogsStore((s) => s.openDialog)
  const programId = useAppStore((s) => s.programIdConfig.LAUNCHPAD_PROGRAM)
  const publicKey = useAppStore((s) => s.publicKey)
  const connected = useAppStore((s) => s.connected)
  const { mint: id, fromCreate } = router.query
  const referrerQuery = useReferrerQuery('?')

  const [coin, setCoin] = useState<coinInfo | null>(null)
  const [coinLoading, setCoinLoading] = useState(true)
  const [coinPending, setCoinPending] = useState(false)
  const [marketCapUSD, setMarketCapUSD] = useState<number | undefined>()
  const commentActionRef = useRef<CommentAction>(null)

  const toast = useToast()
  const referralRef = useRef(0)
  const referralUrl = useMemo(() => {
    if (!publicKey) return ''
    const url = new URL(window.location.href)
    if (!url.searchParams.has('lreferrer')) url.searchParams.append('lreferrer', publicKey.toBase58())
    else url.searchParams.set('lreferrer', publicKey.toBase58())
    return url.toString()
  }, [publicKey])

  const [hiddenMintsMap, setHiddenMintsMap] = useLocalStorage<Record<string, boolean>>({
    key: LocalStorageKey.MintGraduatedBannerHidden,
    defaultValue: {}
  })

  const [poolState, setPoolState] = useState(0) // 0:normal, 1: migrating, 2: migrated
  const isMigrating = poolState === 1
  const isLanded = poolState === 2
  const [livestreamInfo, setLivestreamInfo] = useState<LivestreamInfo | null>(null)
  const forceOpenDialog = useDialogsStore((s) => s.forceOpenDialog)

  const mint = useMemo(() => {
    const key = Array.isArray(id) ? id[0] : id || ''
    try {
      new PublicKey(key)
      return key
    } catch (e: any) {
      return
    }
  }, [id])

  useEffect(() => {
    if (!mint) return

    let stopped = false

    const fetchCoin = async () => {
      setCoinLoading(true)
      try {
        const data = await getCoinInfo(mint)

        if (!data || !data.token) {
          setCoinPending(true)
          setCoin({
            token: mint
          } as any)
          return
        }

        if (!stopped) {
          setCoin(data)
          setCoinPending(false)
        }
      } catch (e) {
        console.error('getCoinInfo error', e)
        setCoinPending(true)
      } finally {
        setCoinLoading(false)
      }
    }

    fetchCoin()

    return () => {
      stopped = true
    }
  }, [mint])



useEffect(() => {
  if (!coin?.progressMcap) {
    setMarketCapUSD(undefined)
    return
  }

  let cancelled = false

  ;(async () => {
    const solPrice = await getSolPriceInUSD()
    if (!cancelled) {
      setMarketCapUSD(
        Number(coin.progressMcap) * Number(solPrice)
      )
    }
  })()

  return () => {
    cancelled = true
  }
}, [coin?.progressMcap])


  const { data: mintData, mutate, isEmptyResult } = useMintInfo({ mints: [mint] })
  console.log('mintData', mintData, mint)
  const mintInfo = mintData.find((m: any) => m.mint === mint)
  const poolId = mintInfo?.poolId

  const meta = useMeta({ shouldFetch: mintInfo && !mintInfo?.description, url: mintInfo?.metadataUrl })
  if (mintInfo && meta) {
    mintInfo.description = mintInfo.description || meta.description
  }

  const { colorMode } = useColorMode()
  const isLight = colorMode === 'light'

  const [isFeeDistributionBannerShown, setIsFeeDistributionBannerShown] = useLocalStorage({
    key: LocalStorageKey.IsFeeDistributionBannerShown,
    defaultValue: false
  })

  const needCheckMint = fromCreate === 'true' && isEmptyResult

  useEffect(() => {
    if (!needCheckMint) return
    let count = 0
    const interval = window.setInterval(() => {
      mutate()
      if (count++ >= 15) window.clearInterval(interval)
    }, 2000)
    return () => window.clearInterval(interval)
  }, [needCheckMint, mutate, isEmptyResult])

  useEffect(() => {
    if (!isEmptyResult) return
    const id = window.setTimeout(() => {
      mutate()
    }, 2000)
    return () => window.clearTimeout(id)
  }, [isEmptyResult, mutate])

  const {
    data: poolInfo,
    configInfo: rpcConfigInfo,
    onChain
  } = usePoolRpcInfo({
    poolId,
    // @ts-ignore
    mintInfo,
    refreshInterval: isMigrating ? 5 * 1000 : undefined,
    notRefresh: isLanded
  })

  const raydium = useAppStore(s => s.raydium)
  const [platformInfo, setPlatformInfo] = useState<any>()
  const [epochInfo, setEpochInfo] = useState<any>()
  const [slot, setSlot] = useState<number>(0)
  useEffect(() => {
    const getAccountInfo = async () => {
      if (raydium && raydium.connection) {
        const _epochInfo = await raydium.connection.getEpochInfo()
        setEpochInfo(_epochInfo)

        const _slot = await raydium?.connection.getSlot() || 0
        setSlot(_slot)
      }
    }
    getAccountInfo()
  }, [poolInfo, raydium])

  const { poolKeys: ammPoolData } = useFetchRpcPoolData({
    shouldFetch: isLanded && poolInfo?.migrateType === 0,
    poolId: mintInfo?.migrateAmmId
  })

  const { data: cpmmPoolData } = useFetchCpmmRpcPoolData({
    shouldFetch: isLanded && poolInfo?.migrateType === 1,
    poolId: mintInfo?.migrateAmmId
  })

  const poolVault = ammPoolData?.vault.A?.toString() || cpmmPoolData?.vaultA?.toString()

  const configInfo = useMemo(
    () => (mintInfo?.configInfo ? ToLaunchPadConfig(mintInfo.configInfo) : rpcConfigInfo),
    [mintInfo?.configInfo.pubKey, rpcConfigInfo]
  )

  const mintBInfo = mintInfo ? wsolToSolToken(mintInfo.mintB) : undefined
  const mintB = mintBInfo?.address



  // mint B check
  const { data } = useTokenPrice({ mintList: [mintB] })

  // const marketCap =
  //   poolInfo && mintInfo && mintB && data[mintB]
  //     ? getMarketCapData({
  //         poolInfo,
  //         mintInfo,
  //         mintBPrice: new Decimal(data[mintB].value)
  //       })
  //     : undefined
// @ts-ignore
const creator = coin?.creator?.wallet ?? mintInfo?.creator
  const [mintVault, ownerAta] = useMemo(() => {
    if (!mint || !creator || !poolId) return []
    return [
      getPdaLaunchpadVaultId(programId, ToPublicKey(poolId), ToPublicKey(mint)).publicKey.toBase58(),
      getATAAddress(ToPublicKey(creator), ToPublicKey(mint), TOKEN_PROGRAM_ID).publicKey.toBase58()
    ]
  }, [mint, poolId, creator, programId])

  // 直播功能
  const { signVerifyMessage, getTokenFromStorage } = useWalletSign()
  const { livestreams, stories, isLoading: isLivestreamLoading, createLivestream, deleteLivestream } = useLivestream({
    wallet: publicKey?.toBase58(),
    mint
  })
  const currentLivestreamRecord = useMemo(() => {
    if (!livestreamInfo) return null
    return livestreams.find(r => r.url === livestreamInfo.originalUrl)
  }, [livestreams, livestreamInfo])

  const isCreator = useMemo(() => {
    if (!publicKey || !creator) return false
    return publicKey.toBase58() === creator
  }, [publicKey, creator])

  const hasExistingLive = useMemo(
    () => (livestreams ?? []).some((s) => s.type === 1),
    [livestreams]
  )

  const defaultTab = useMemo(() => (isMobile ? Tab.Info : Tab.Comments), [])
  const [value, setValue] = useState(defaultTab)
  // const commentRef = useRef<CommentAction>({ loadNewComments: () => {} })

  const panelItems = useMemo(() => {
    const baseItems = [
      {
        content: <Comments actionRef={commentActionRef} mint={mint} mintInfo={mintInfo} />,
        label: 'Comments',
        value: Tab.Comments
      },
      {
        content: <Transactions mint={mint} mintBInfo={mintBInfo} />,
        label: 'Transactions',
        value: Tab.Transactions
      },
      {
        content: <Holders mint={mint} mintVault={mintVault} ownerAta={ownerAta} poolVault={poolVault} />,
        label: 'Holders',
        value: Tab.Holders
      }
    ]

    if (isMobile) {

      baseItems.unshift({
        content: (
          <>
            <Info
              mintInfo={mintInfo}
              poolInfo={poolInfo}
              // @ts-ignore
              marketCap={marketCapUSD}
              isLanded={isLanded}
              refreshMintInfo={mutate}
              mintBPrice={mintB && data[mintB] ? new Decimal(data[mintB].value).toNumber() : undefined}
            />
            <Flex
              justifyContent="space-between"
              alignItems="center"
              position="fixed"
              bottom="16px"
              left="20px"
              right="20px"
              bg={colors.backgroundLight}
              borderRadius="20px"
              border="1px solid #ABC4FF1F"
              boxShadow="0px 8px 48px 0px #4F53F31A"
              p={3}
              gap={3}
              zIndex={1000}
            >
              <Button
                variant="outline"
                width="3.75rem"
                minWidth="3.75rem"
                height="2.625rem"
                borderRadius="8px"
                onClick={async () => {
                  const r = await checkToken({ checkTime: true })
                  if (!r) return
                  openDialog(DialogTypes.AddComment({ poolId: poolId!, mint: mint!, onUploadSuccess: commentActionRef.current?.loadNewComments }))
                }}
              >
                <CommentIcon />
              </Button>
              <Button
                minWidth="15rem"
                maxWidth="100%"
                height="2.625rem"
                borderRadius="8px"
                onClick={() => {
                  console.log('trade click')
                  console.log({  mintInfo, mintBInfo, configInfo, onChain, isMigrating, isLanded, platformInfo, epochInfo, slot })
                  if (mintBInfo && configInfo && epochInfo && slot) {
                    openDialog(DialogTypes.TradeBox({ poolInfo, mintInfo, mintBInfo, configInfo, onChain, isMigrating, isLanded, platformInfo, epochInfo, slot }))
                  }
                }}
              >
                {
                  slot ? null : <Loader />
                }
                
                Trade
              </Button>
            </Flex>
          </>
        ),
        label: 'Info',
        value: Tab.Info
      })
    }

    return baseItems
  }, [
    mintVault,
    ownerAta,
    isMobile,
    mintInfo,
    mintBInfo?.address,
    onChain,
    configInfo,
    mutate,
    poolInfo?.mintA,
    data[mintB ?? ''],
    poolVault,
    meta,
    platformInfo,
    epochInfo,
    slot
  ])
  
  useEffect(() => {
    // 切换到新代币时清空播放器
    setLivestreamInfo(null)
  }, [mint])

  useEffect(() => {
    if (!poolInfo && !mintInfo) return
    setPoolState(mintInfo?.migrateAmmId ? 2 : poolInfo?.status ?? 0)
  }, [poolInfo?.status, mintInfo?.migrateAmmId])

  useEffect(() => {
    if (!poolId) return
    const cbk = (data: LaunchpadPoolInfo) => setPoolState(data.status)
    addPoolListener(poolId, cbk)
    return () => removePoolListener(poolId, cbk)
  }, [poolId])

  const handleHideGraduatedBanner = useCallback(
    (mint?: string) => {
      if (!mint) return

      setHiddenMintsMap({
        ...hiddenMintsMap,
        [mint]: true
      })
    },
    [hiddenMintsMap, setHiddenMintsMap]
  )

  const handleOpenAddLivestreamDialog = useEvent(async () => {
    const ok = await checkToken({ checkTime: true })
    if (!ok) return
    forceOpenDialog(
      DialogTypes.AddLivestream({
        hasExistingLivestream: hasExistingLive,
        onAddLivestream: async (info: LivestreamInfo) => {
          if (info.type) {
            // type 1: Live, type 2: Story
            const isLive = info.mediaType === 'live'
            await createLivestream({
              platform: info.type,
              url: info.originalUrl,
              type: isLive ? 1 : 2
            })
            
            // Only set player if it's a livestream
            if (isLive) {
              setLivestreamInfo(info)
            }
          }
        }
      })
    )
  })

  const handleRemoveLivestream = useEvent(async () => {
    if (!currentLivestreamRecord) {
      setLivestreamInfo(null)
      return
    }

    try {
      const ok = await checkToken({ checkTime: true })
      if (!ok) return
      await deleteLivestream(currentLivestreamRecord.id)
      setLivestreamInfo(null) // 删除成功后隐藏播放器
    } catch (err) {
      console.error('Failed to delete livestream:', err)
    }
  })

  const handleRemoveStory = useEvent(async (id: number) => {
    const ok = await checkToken({ checkTime: true })
    if (!ok) return

    try {
      await deleteLivestream(id)
    } catch (err) {
      console.error('Failed to delete story:', err)
    }
  })

  useEffect(() => {
    if (livestreamInfo) return
    if (!livestreams || livestreams.length === 0) return

    const latestLive = livestreams.find(s => s.type === 1)
    if (latestLive) {
      const info = parseLivestreamUrl(latestLive.url, 'live')
      if (info) {
        setLivestreamInfo(info)
      }
    }
  }, [livestreams, livestreamInfo])



  const storyList = useMemo(() => {
    if (!stories) return []
    // Only show type 2 (Story) in the bottom list
    return stories.filter(s => s.type === 2)
  }, [stories])

  const handlePlayStory = useCallback((url: string) => {
    if (!url) return
    window.open(url, '_blank')   // 直接跳转到原 URL
  }, [])


  return (
    <Grid
      gridTemplate={[
        `
        'header' auto
        'livestream' auto
        'chart' minmax(30rem, 1fr)
        'story' auto
        'tabs' minmax(auto, 35rem)
        / 1fr
        `,
        `
        'back back' auto
        'header header' auto
        'livestream side' auto
        'chart side' 40rem
        'story side' auto
        'tabs side' 1fr
        / 1fr  minmax(0, 22.5rem)
        `,
        `
        'back back' auto
        'header side' auto
        'livestream side' auto
        'chart side' 40rem
        'story side' auto
        'tabs side' 1fr
        / 1fr minmax(0, 22.5rem)
        `
      ]}
      width="0"
      minWidth="100%"
      height="100%"
      minHeight={['100%', '800px', '1000px']}
      rowGap={[1, 4, 4]}
      columnGap={4}
    >
      <GridItem gridArea="back" display={['none', 'initial', 'initial']}>
        <Flex alignItems="center" gap={1}>
          <Link as={NextLink} href={`/${referrerQuery}`} display="contents" shallow color={colors.lightPurple}>
            <ChevronLeftIcon />
            <Text fontWeight="500" fontSize="xl">
              {t('common.back')}
            </Text>
          </Link>
          {/* {!isFeeDistributionBannerShown ? (
            <Flex borderRadius="8px" background="#8C6EEF33" width="100%" px={3} py={2} ml={4} justifyContent="space-between">
              <Flex alignItems="center" lineHeight="18px">
                <Text>🤑</Text>
                <Text
                  fontSize="sm"
                  bgGradient={
                    isLight
                      ? 'linear-gradient(245.22deg, #DA2EEF 7.97%, #2B6AFF 49.17%, #39D0D8 92.1%)'
                      : 'linear-gradient(245.22deg, #FF2FC8 7.97%, #FFB12B 49.17%, #D3D839 92.1%)'
                  }
                  bgClip="text"
                >
                  Rewards are LIVE for traders AND creators! Check ‘Rewards’ tab and X account for updates!
                </Text>
              </Flex>
              <X width="22px" height="22px" color="#4F53F3" cursor="pointer" onClick={() => setIsFeeDistributionBannerShown(true)} />
            </Flex>
          ) : null} */}
        </Flex>
      </GridItem>
      <GridItem gridArea="header">
        {mintInfo && (isMigrating || isLanded) && !hiddenMintsMap[mintInfo.mint] ? (
          <Flex justifyContent="space-between" alignItems="center" background="#22D1F833" borderRadius="8px" px={3} py={2} mb={3}>
            <Flex alignItems="center" gap={2}>
              <Box>
                <InfoIcon width="16px" height="16px" color={colors.textLaunchpadLink} />
              </Box>
              <Text fontSize="sm" color={colors.textLaunchpadLink}>
                <Trans i18nKey={`launchpad.${isLanded ? 'pool_graduated' : 'pool_migrating'}`} values={{ token: mintInfo.symbol }}>
                  <Text as="span" fontWeight="bold"></Text>
                </Trans>
              </Text>
            </Flex>
            <Box flex={0}>
              <X
                width="22px"
                height="22px"
                color={colors.textLaunchpadLink}
                cursor="pointer"
                onClick={() => handleHideGraduatedBanner(mintInfo.mint)}
              />
            </Box>
          </Flex>
        ) : null}
        {isMobile ? (
          <Flex direction="column" gap={1}>
            <Flex
              justifyContent="space-between"
              alignItems="center"
              background={isLight ? '#F5F8FF' : '#ABC4FF0A'}
              borderRadius="4px"
              px={3}
              py={2}
            >
              <Flex alignItems="center" gap={1}>
                {/* <Image
                  src={mintInfo ? getImgProxyUrl(mintInfo.imgUrl, 20) : undefined}
                  fallbackSrc={mintInfo?.imgUrl}
                  borderRadius="50%"
                  width="20px"
                  height="20px"
                />
                <Text ml={1} color={colors.lightPurple} lineHeight="20px" fontWeight="medium">
                  {mintInfo?.symbol ?? '--'}
                  <Text as="span" ml={1} opacity={0.6}>
                    {mintInfo ? `(${mintInfo.name})` : null}
                  </Text>
                </Text> */}
                  <Image
                    width="20px"
                    height="20px"
                    src={
                      coin?.url
                        ? getImgProxyUrl(coin.url, 20)
                        : mintInfo
                        ? getImgProxyUrl(mintInfo.imgUrl, 20)
                        : undefined
                    }
                    fallbackSrc={coin?.url ?? mintInfo?.imgUrl}
                  />

                  {coin?.ticker ?? mintInfo?.symbol ?? '--'}
                  <Text as="span" ml={1} opacity={0.6}>
                    {coin?.name ?? mintInfo?.name}
                  </Text>
              </Flex>
              <Flex alignItems="center" gap={1}>
                <Link as={NextLink} href={`/launchpad${referrerQuery}`} display="contents" shallow color={colors.lightPurple}>
                  <ChevronLeftIcon width="12px" height="12px" />
                  <Text fontWeight="500" fontSize="xs">
                    {t('common.back')}
                  </Text>
                </Link>
              </Flex>
            </Flex>
            <Flex
              justifyContent="space-between"
              alignItems="center"
              background={isLight ? '#F5F8FF' : '#ABC4FF0A'}
              borderRadius="4px"
              px={3}
              py={2}
            >
              <Text fontSize="sm" color={colors.textLaunchpadLink} lineHeight="15px">
                Market cap:{' '}
                {marketCapUSD
                  ? formatCurrency(marketCapUSD, {
                      symbol: '$',
                      abbreviated: true,
                      decimalPlaces: 3
                    })
                  : '--'}

              </Text>
              <Flex alignItems="center" gap={2}>
                {isCreator && (
                  <AddLivestreamButton
                  isMobile
                  onClick={handleOpenAddLivestreamDialog} />
                )}
                <Text color={colors.lightPurple} fontSize="sm" opacity={0.6} lineHeight="15px">
                  {mintInfo ? `created ${createTimeDiff(mintInfo.createAt)} ago` : null}
                </Text>
              </Flex>
            </Flex>
          </Flex>
        ) : (
          <Flex
            justifyContent="space-between"
            alignItems="center"
            background={isLight ? '#F5F8FF' : '#ABC4FF0A'}
            borderRadius="4px"
            px={3}
            py={2}
            sx={
              isLight
                ? {
                    border: '1px solid #BFD2FF80'
                  }
                : {}
            }
          >
            <Flex alignItems="center" gap={1}>
              {/* <Image
                src={mintInfo ? getImgProxyUrl(mintInfo.imgUrl, 28) : undefined}
                fallbackSrc={mintInfo?.imgUrl}
                width="28px"
                height="28px"
                borderRadius="50%"
              />
              <Text ml={1} color={isLight ? '#000248' : colors.lightPurple} fontWeight="medium">
                {mintInfo?.symbol ?? '--'}
                <Text as="span" ml={1} opacity={0.6} color={colors.lightPurple}>
                  {mintInfo ? `(${mintInfo.name})` : null}
                </Text>
              </Text> */}
              <Image
                
                style={{
                  width: '28px',
                  height: '28px'
                }}
                src={
                  coin?.url
                    ? getImgProxyUrl(coin.url, 28)
                    : mintInfo
                    ? getImgProxyUrl(mintInfo.imgUrl, 28)
                    : undefined
                }
                fallbackSrc={coin?.url ?? mintInfo?.imgUrl}
              />

              {coin?.ticker ?? mintInfo?.symbol ?? '--'}
              <Text as="span" ml={1} opacity={0.6} color={colors.lightPurple}>
                {coin?.name ?? mintInfo?.name}
              </Text>
              <Text ml={4} fontSize="sm" color={colors.textLaunchpadLink}>
                Market cap:{' '}
                {marketCapUSD
                  ? formatCurrency(marketCapUSD, {
                      symbol: '$',
                      abbreviated: true,
                      decimalPlaces: 3
                    })
                  : '--'}

              </Text>
            </Flex>
            <Flex alignItems="center" gap={2}>
              {isCreator && (
                <AddLivestreamButton onClick={handleOpenAddLivestreamDialog} />
              )}
              <Text color={colors.lightPurple} fontSize="sm" opacity={0.6}>
                {mintInfo ? `created ${createTimeDiff(mintInfo.createAt)} ago` : null}
              </Text>
            </Flex>
          </Flex>
        )}
      </GridItem>
      <GridItem gridArea="livestream" display={['block', 'block', 'block']} id="livestream-player">
        {livestreamInfo ? (
          <LivestreamPlayer livestreamInfo={livestreamInfo} onRemove={isCreator ? handleRemoveLivestream : undefined} />
        ) : null}
      </GridItem>
      <GridItem gridArea="chart">
        <TVChart
          poolId={mintInfo?.mint}
          birdeye={mintInfo && isLanded}
          mintInfo={mintInfo}
          mintBInfo={mintBInfo}
          curveType={configInfo?.curveType}
          needRefresh={needCheckMint}
        />
      </GridItem>
      <GridItem gridArea="story" minWidth={0}>
        <StorySection 
            livestreams={storyList} 
            onPlay={handlePlayStory}
            onDelete={isCreator ? handleRemoveStory : undefined}
            isCreator={isCreator}
            currentWallet={publicKey?.toBase58()} 
        />
      </GridItem>
      <GridItem
        gridArea="tabs"
        background={isMobile ? 'transparent' : isLight ? '#F5F8FF' : '#ABC4FF0A'}
        borderRadius="4px"
        px={[0, 4, 4]}
        pt={[2, 4, 4]}
        mb={isMobile ? 0 : 4}
        sx={
          isMobile
            ? {
                '.chakra-tabs ': {
                  borderRadius: '4px'
                },
                button: {
                  px: 3
                }
              }
            : isLight
            ? {
                border: '1px solid #BFD2FF80'
              }
            : {}
        }
      >
        {/* {isMobile ? (
          <Flex px={4} mb="2" py="10px" borderRadius="8px" background="#8C6EEF33" alignItems="center" gap={8}>
            <Text
              fontSize="sm"
              bgGradient={
                isLight
                  ? 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                  : 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
              }
              bgClip="text"
            >
              Share and earn a referral from all volume using your link
            </Text>
            {connected ? (
              <CopyButton
                value={referralUrl}
                width="76px"
                minWidth="76px"
                height="28px"
                minHeight="28px"
                borderRadius="8px"
                onCopy={() => {
                  toast.close(referralRef.current)
                  referralRef.current = Date.now()
                  toastSubject.next({
                    status: 'success',
                    id: referralRef.current,
                    title: 'Copy referral url success!',
                    duration: 1500
                  })
                }}
                background={
                  isLight
                    ? 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                    : 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                }
                _hover={{
                  background: isLight
                    ? 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                    : 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                }}
              >
                Share
              </CopyButton>
            ) : (
              <ConnectedButton width="fit-content" height="28px" minHeight="28px" mx="auto" fontSize="sm" />
            )}
          </Flex>
        ) : null} */}
        <TabContent
          value={panelItems.some((item) => item.value === value) ? value : Tab.Comments}
          onValueChange={setValue}
          items={panelItems}
          slotTabRight={
            !isMobile && value === Tab.Comments ? (
              <Button
                variant="outline"
                isDisabled={!poolId}
                onClick={async () => {
                  const r = await checkToken({ checkTime: true })
                  if (!r) return
                  openDialog(DialogTypes.AddComment({ poolId: poolId!, mint: mint!, onUploadSuccess: commentActionRef.current?.loadNewComments }))
                }}
              >
                {t('launchpad.add_comment')}
              </Button>
            ) : null
          }
          slotToolbar={
            isMobile && value === Tab.Comments ? (
              <Button
                variant="outline"
                isDisabled={!poolId}
                onClick={async () => {
                  const r = await checkToken({ checkTime: true })
                  if (!r) return
                  openDialog(DialogTypes.AddComment({ poolId: poolId!, mint: mint!, onUploadSuccess: commentActionRef.current?.loadNewComments }))
                }}
              >
                {t('launchpad.add_comment')}
              </Button>
            ) : null
          }
        />
      </GridItem>
      <GridItem gridArea="side" display={['none', 'initial', 'initial']}>
        <Grid gap={4}>
          <TradeBox
            poolInfo={poolInfo}
            mintInfo={mintInfo}
            mintBInfo={mintBInfo}
            configInfo={configInfo}
            onChain={onChain}
            isMigrating={isMigrating}
            isLanded={isLanded}
            platformInfo={platformInfo}
            epochInfo={epochInfo}
            slot={slot}

          />
          {/* <Flex px={4} py="10px" borderRadius="8px" background="#8C6EEF33" alignItems="center" gap={8}>
            <Text
              fontSize="sm"
              bgGradient={
                isLight
                  ? 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                  : 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
              }
              bgClip="text"
            >
              Share and earn a referral from all volume using your link
            </Text>
            {connected ? (
              <CopyButton
                value={referralUrl}
                width="76px"
                minWidth="76px"
                height="28px"
                minHeight="28px"
                borderRadius="8px"
                onCopy={() => {
                  toast.close(referralRef.current)
                  referralRef.current = Date.now()
                  toastSubject.next({
                    status: 'success',
                    id: referralRef.current,
                    title: 'Copy referral url success!',
                    duration: 1500
                  })
                }}
                background={
                  isLight
                    ? 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                    : 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                }
                _hover={{
                  background: isLight
                    ? 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                    : 'linear-gradient(245.22deg, #00FFA0 7.97%, #99E265 92.1%)'
                }}
              >
                Share
              </CopyButton>
            ) : (
              <ConnectedButton width="fit-content" height="28px" minHeight="28px" mx="auto" fontSize="sm" />
            )}
          </Flex> */}
          <Info
            poolInfo={poolInfo}
            mintInfo={mintInfo}
            // @ts-ignore
            marketCap={marketCapUSD}
            mintBPrice={mintB && data[mintB] ? new Decimal(data[mintB].value).toNumber() : undefined}
            isLanded={isLanded}
            refreshMintInfo={mutate}
          />
        </Grid>
      </GridItem>
    </Grid>
  )
}

const TabContent = memo(
  ({
    value = Tab.Comments,
    onValueChange,
    items = [],
    slotTabRight,
    slotToolbar
  }: {
    value: Tab
    onValueChange?: ((value: Tab) => void) | undefined
    items: TabItem<Tab>[]
    slotTabRight?: ReactNode
    slotToolbar?: React.ReactNode
  }) => {
    const currentItem = items.find((item) => item.value === value)
    const tabItems = useMemo(
      () =>
        items.map((item) => ({
          label: item.label,
          value: item.value
        })),
      [items]
    )

    const onTabChange = (tabId: Tab) => {
      if (onValueChange) {
        onValueChange(tabId)
      }
    }

    return (
      <Grid templateRows="auto 1fr" height="100%">
        <Box overflow="auto" mb={isMobile ? 2 : 4} minH="40px">
          <Flex justifyContent="space-between">
            <Tabs size="md" variant="rounded" items={tabItems} value={value} onChange={onTabChange} />
            {slotTabRight}
          </Flex>
          {(currentItem?.slotToolbar ?? slotToolbar) && (
            <Flex alignItems="center" mt={2}>
              {currentItem?.slotToolbar ?? slotToolbar}
            </Flex>
          )}
        </Box>
        <Grid
          templateAreas="'stack'"
          sx={{
            '& > *': {
              gridArea: 'stack'
            }
          }}
        >
          {currentItem?.content}
        </Grid>
      </Grid>
    )
  }
)

const AddLivestreamButton: React.FC<{
  isMobile?: boolean
  onClick: () => void
}> = ({ isMobile, onClick }) => {
  const neon = '#3DFF5C'
  if (isMobile) {
    return (
      <Flex
        alignItems="center"
        gap="4px"
        px="6px"
        height="22px"
        borderRadius="4px"
        border="1px solid #3DFF5C88"
        color="#3DFF5C"
        fontSize="11px"
        whiteSpace="nowrap"
        onClick={onClick}
      >
        <Image
          src="/images/tv_live.png"
          alt="Add livestream"
          boxSize="14px"
        />
        Live
      </Flex>
    )
  }
  return (
    <Button
      size={isMobile ? 'xs' : 'sm'}
      variant="outline"
      leftIcon={
        <Image
          src="/images/tv_live.png"
          alt="Add livestream"
          boxSize='26px'
        />
      }
      borderRadius="4px"
      px={isMobile ? 3 : 4}
      height={isMobile ? '28px' : '32px'}
      fontSize={isMobile ? 'xs' : 'sm'}
      borderColor={neon}
      color={neon}
      background="transparent"
      onClick={onClick}
      _hover={{
        background: 'rgba(61, 255, 92, 0.06)',
        boxShadow: '0 0 8px rgba(61, 255, 92, 0.6)'
      }}
      _active={{
        background: 'rgba(61, 255, 92, 0.12)'
      }}
    >
      Add livestream/video
    </Button>
  )
}


export default TokenDetail
