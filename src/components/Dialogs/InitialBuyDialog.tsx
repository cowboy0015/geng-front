import { useEffect, useMemo, useState, useRef } from 'react'
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  Button,
  Grid,
  Text,
  Flex,
  useColorMode
} from '@chakra-ui/react'
import { NumericFormat } from 'react-number-format'
import { DialogProps, InitialBuyDialogProps } from '@/constants/dialogs'
import { colors } from '@/theme/cssVariables'
import { detectedSeparator, trimTrailZero } from '@/utils/numberish/formatter'
import { useDisclosure } from '@/hooks/useDelayDisclosure'
import { useAppStore, useLaunchpadStore } from '@/store'
import shallow from 'zustand/shallow'
import { LaunchpadPoolInfo, Curve, LaunchpadPoolInitParam, PlatformConfig } from '@raydium-io/raydium-sdk-v2'
import { Keypair, PublicKey } from '@solana/web3.js'
import BN from 'bn.js'
import Decimal from 'decimal.js'
import { useEvent } from '@/hooks/useEvent'
import { toastSubject } from '@/hooks/toast/useGlobalToast'
import { useRouter } from 'next/router'
import useCheckToken from '@/hooks/launchpad/useCheckToken'
import Turnstile, { ActionRef } from '@/components/Turnstile'
import { useSwapStore } from '@/features/Swap/useSwapStore'
import { useLaunchPadShareInfo, useReferrerQuery } from '@/features/Launchpad/utils'
import { ToLaunchPadConfig } from '@/hooks/launchpad/utils'
import { usePlatformInfo } from '@/hooks/launchpad/usePlatformInfo'
import { getTxMeta, PLATFORMID } from '@/store/configs/lauchpad'
import { uploadImage, uploadMetadata } from '@/utils/fileUpload'
import { launchDataInfo, metadataInfo } from '@/utils/types'
import { truncateByBytes } from '@/utils'
import { getSolKey, postCoinData } from '@/utils/util'
import { decrypt } from '@/utils/crypto'
import { createToken } from '@/program/web3'
import { useWallet } from '@solana/wallet-adapter-react'
import { txStatusSubject } from '@/hooks/toast/useTxStatus'
import { encodeStr } from '@/utils/common'
import { wSolToSolString } from '@/utils/token'

const UNIT = new Decimal(1000); // 1K
const PRICE_PER_K = new Decimal('0.0000301708'); // SOL / 1000 Tokens
const PRICE_PER_TOKEN = PRICE_PER_K.div(UNIT); // => 0.00000003 SOL / Token
const toFixedDown = (num: Decimal.Value, decimals: number) => {
  try {
    const value = new Decimal(num);
    if (!value.isFinite()) return '';
    const fixed = value.toDecimalPlaces(decimals, Decimal.ROUND_HALF_UP).toFixed(decimals);
    return trimTrailZero(fixed);
  } catch {
    return '';
  }
};

export const InitialBuyDialog = ({ setIsOpen, configInfo, ...mintData }: DialogProps<InitialBuyDialogProps>) => {
  const { colorMode } = useColorMode()
  const isLight = colorMode === 'light'
  const { isOpen: isLoading, onOpen: onLoading, onClose: offLoading } = useDisclosure()
  const { isOpen: isCreateLoading, onOpen: onCreateLoading, onClose: offCreateLoading } = useDisclosure()
  const [createMintAct, createRandomMintAct, createAndBuyAct] = useLaunchpadStore(
    (s) => [s.createMintAct, s.createRandomMintAct, s.createAndBuyAct],
    shallow
  )
  const router = useRouter()
  const { checkToken } = useCheckToken()
  const [poolInfo, setPoolInfo] = useState<LaunchpadPoolInfo>()
  const referrerQuery = useReferrerQuery('&')
  const { shareFeeRate } = useLaunchPadShareInfo()
  const platformInfo = usePlatformInfo({ platformId: new PublicKey(PLATFORMID)})
  const wallet = useWallet();
  const [amount, setAmount] = useState('')
  const amountRef = useRef<string | undefined>('')
  const amountARef = useRef<string | undefined>('')
  const [outAmount, setOutAmount] = useState('')
  const [outAmountA, setOutAmountA] = useState('')
  const [showTurstile, setShowTurnStile] = useState(false)
  const thousandSeparator = useMemo(() => (detectedSeparator === ',' ? '.' : ','), [])
  const turnstileRef = useRef<ActionRef>(null)
  const [isSol, setIsSol] = useState(true)

  const raydium = useAppStore(s => s.raydium)
  const [slot, setSlot] = useState<number>(0)
  useEffect(() => {
    const getAccountInfo = async () => {
      if (raydium ) {
        const _slot = await raydium?.connection.getSlot() || 0
        setSlot(_slot)
      }
    }
      
    getAccountInfo()
  }, [])

  const handleAmountChange = useEvent((val: string) => {
    console.log('handleAmountChange:', val, poolInfo, platformInfo, slot)
    if (!poolInfo || !val || !platformInfo || !slot) return ''

    const result = Curve.buyExactIn({
      poolInfo,
      amountB: new BN(new Decimal(val).mul(10 ** (poolInfo.mintDecimalsB ?? 9)).toFixed(0)),
      protocolFeeRate: new BN(configInfo.key.tradeFeeRate),
      platformFeeRate: platformInfo?.feeRate ?? new BN(1000),
      curveType: configInfo.key.curveType,
      shareFeeRate,
      // @ts-ignore
      creatorFeeRate: platformInfo.creatorFeeRate,
      transferFeeConfigA: undefined,
      slot: slot,
    })
    amountRef.current = trimTrailZero(
      new Decimal(
        result?.amountA.amount.toString()
      )
        .div(10 ** poolInfo.mintDecimalsA)
        .toFixed(poolInfo.mintDecimalsA)
    )
    return amountRef.current
  })
  const handleAmountChangeMintA = useEvent((val: string) => {
    if (!poolInfo || !val || !platformInfo || !slot) return ''

    const result = Curve.buyExactOut({
      poolInfo,
      amountA: new BN(new Decimal(val).mul(10 ** 6).toFixed(0)),
      protocolFeeRate: new BN(configInfo.key.tradeFeeRate),
      platformFeeRate: platformInfo.feeRate,
      curveType: configInfo.key.curveType,
      shareFeeRate,
      creatorFeeRate: platformInfo.creatorFeeRate,
      transferFeeConfigA: undefined,
      
      slot: slot,
    })
    amountARef.current = trimTrailZero(
      new Decimal(
        result?.amountB.toString()
      )
        .div(10 ** 9)
        .toFixed(9)
    )
    return amountARef.current
  })

  useEffect(() => {
    
  }, [mintData.name, mintData.tag])

  const handleClickBuy = async () => {
    // 在这里创建之前 ，也要判断下token是否过期，如果过期则重新拉起签名，
    const tokenValid = await checkToken({ checkTime: true })
    if (!tokenValid) {
      return
    }
    // const initialBuyBase0 = new Decimal(amount || '0');
    // const initialBuySol0 = isSol
    //   ? initialBuyBase0
    //   : initialBuyBase0.mul(PRICE_PER_TOKEN);
    // const initialBuy0 = initialBuySol0.isFinite()
    //   ? Math.max(0, Number(initialBuySol0.toString()) || 0)
    //   : 0;
    // console.log('initialBuy0', initialBuy0, amount, isSol)
    // let amountA0 = new Decimal(initialBuy0.toString())
    //         .div(10 ** 9)
    //         .toDecimalPlaces(9)
    //         .toString()
    // let amountB0 = initialBuy0.toString()
    // if (isSol) {
    //   const tokens = new Decimal(amountRef.current || '0').div(PRICE_PER_TOKEN);
    //   amountA0 = toFixedDown(tokens, 6) || '0'; // 代币最多 6 位小数
      
    // } else {
    //   const sol = new Decimal(amountRef.current || '0').mul(PRICE_PER_TOKEN);
    //   const solStr = toFixedDown(sol, 6); // SOL 显示 6 位
    //   amountB0 = solStr || '0';
    //   amountA0 = amountRef.current || '0';

    // }
    
    // let meta1 = getTxMeta({
    //     action: 'buy',
    //     values: {
    //       amountA: amountA0,
    //       symbolA: 'AAAAAA',
    //       amountB: amountB0,
    //       symbolB: wSolToSolString('WERWER')
    //     }
    //   })
    // txStatusSubject.next({
    //   txId: '',
    //   ...meta1,
    //   // signedTx: signedTxs[0],
    //   onConfirmed: () => {
    //   }
    // })

    // return
    console.log('handleClickBuy amount', amount, isSol, outAmount)
    onLoading()
    const uploadedImageUrl = await uploadImage(mintData.file ? URL.createObjectURL(mintData.file) : '');
    if (!uploadedImageUrl) {
      toastSubject.next({
        status: 'error',
        title: 'Image upload failed.',
        description: 'Please try again.'
      })
      offLoading()
      return;
    }
    console.log('uploadedImageUrl', uploadedImageUrl);
    const jsonData: metadataInfo = {
      name: mintData.name,
      symbol: mintData.ticker,
      image: uploadedImageUrl,
      description: mintData.description || '',
      createdOn: "https://geng.one",
      twitter: mintData.twitter || undefined,   // Only assign if it exists
      website: mintData.website || undefined,   // Only assign if it exists
      telegram: mintData.telegram || undefined   // Only assign if it exists
    }

    console.log('metadata jsonData', jsonData);
    const uploadMetadataUrl = await uploadMetadata(jsonData);
    if (!uploadMetadataUrl) {
      toastSubject.next({
        status: 'error',
        title: 'Metadata upload failed.',
        description: 'Please try again.'
      })
      offLoading()
      return;
    }
    const initialBuyBase = new Decimal(amount || '0');
    const initialBuySol = isSol
      ? initialBuyBase
      : initialBuyBase.mul(PRICE_PER_TOKEN);
    const initialBuy = initialBuySol.isFinite()
      ? Math.max(0, Number(initialBuySol.toString()) || 0)
      : 0;
    const coinData: launchDataInfo = {
      name: truncateByBytes(mintData.name, 30),
      symbol: truncateByBytes(mintData.ticker, 10),
      uri: uploadMetadataUrl,
      initialBuy,
      decimals: 6,
    }
    console.log("coinData-->", coinData)

    let res: any
    let _pr = ''
    res = await getSolKey();
    _pr = decrypt(res?.data?.key)
    // @ts-ignore
    const address = await createToken(wallet, coinData, res?.data?.key ? _pr : '');
      
    if (address === "WalletError" || !address) {
      toastSubject.next({
        status: 'error',
        title: 'Payment failed or was rejected.',
        description: 'Please try again.'
      })
      offLoading()
      return;
    }
    console.log("Token Mint Address-->", address)

    // const initialBuyBase0 = new Decimal(amount || '0');
    // const initialBuySol0 = isSol
    //   ? initialBuyBase0
    //   : initialBuyBase0.mul(PRICE_PER_TOKEN);
    // const initialBuy0 = initialBuySol0.isFinite()
    //   ? Math.max(0, Number(initialBuySol0.toString()) || 0)
    //   : 0;
    // console.log('initialBuy0', initialBuy0, amount, isSol)
    // let amountA = new Decimal(initialBuy0.toString())
    //         .div(10 ** 9)
    //         .toDecimalPlaces(9)
    //         .toString()
    // let amountB = initialBuy0.toString()
    // if (isSol) {
    //   const tokens = new Decimal(amountRef.current || '0').div(PRICE_PER_TOKEN);
    //   amountA = toFixedDown(tokens, 6) || '0'; // 代币最多 6 位小数
      
    // } else {
    //   const sol = new Decimal(amountRef.current || '0').mul(PRICE_PER_TOKEN);
    //   const solStr = toFixedDown(sol, 6); // SOL 显示 6 位
    //   amountB = solStr || '0';
    //   amountA = amountRef.current || '0';

    // }

    // 将数据直接插入到数据库，
    // postCoinData(address.txId, wallet.publicKey?.toBase58() || '', router.query.referrer as string | undefined);

    // if (!postRes || (!postRes?.mint && !postRes?.token)) {
    //   toastSubject.next({
    //     status: 'error',
    //     title: 'Server error',
    //     description: postRes?.message || 'Please contact support.'
    //   })
    //   offLoading()
    //   return;
    // }
    let amountA = new Decimal(coinData.initialBuy.toString())
            .div(10 ** coinData.decimals)
            .toDecimalPlaces(coinData.decimals)
            .toString()
    let amountB = initialBuy.toString()
    if (isSol) {
      const tokens = new Decimal(amountRef.current || '0').div(PRICE_PER_TOKEN);
      amountA = toFixedDown(tokens, 6) || '0'; // 代币最多 6 位小数
      
    } else {
      const sol = new Decimal(amountRef.current || '0').mul(PRICE_PER_TOKEN);
      const solStr = toFixedDown(sol, 6); // SOL 显示 6 位
      amountB = solStr || '0';
      amountA = amountRef.current || '0';

    }

    let meta = getTxMeta({
        action: 'buy',
        values: {
          amountA: amountA,
          symbolA: coinData.symbol || encodeStr(_pr, 5),
          amountB: amountB,
          symbolB: 'SOL'
        }
      })
    txStatusSubject.next({
      txId: address.txId,
      ...meta,
      // signedTx: signedTxs[0],
      onConfirmed: () => {
        router.push(`/launchpad/token?mint=${address.mintAddress}&fromCreate=true${referrerQuery}`)
      }
    })
    offLoading()
    setIsOpen(false)  
    
    return new Promise<void>(async (resolve) => {
      setTimeout(() => resolve(), 1000);
    })
  }

  const handleClickInitOnly = async () => {
    onCreateLoading()
    const result = await checkToken({ checkTime: true })
    if (!result) {
      offCreateLoading()
      return
    }
    if (!showTurstile) {
      toastSubject.next({
        status: 'warning',
        title: 'Human Validation required',
        description: 'Please complete validation'
      })
      setShowTurnStile(true)
      offCreateLoading()
      return
    }
    const turnstile = turnstileRef.current?.validate()
    if (!turnstile) {
      toastSubject.next({
        status: 'warning',
        title: 'Human Validation required',
        description: 'Please complete validation'
      })
      offCreateLoading()
      return
    }
    try {
      // mint B check
      const mint = await createMintAct({
        ...mintData,
        configId: configInfo.key.pubKey,
        symbol: mintData.ticker,
        cfToken: turnstile
      })

      toastSubject.next({
        status: 'success',
        title: 'Token Initialized',
        description: 'Token init successfully'
      })
      router.push(`/launchpad/token?mint=${mint}${referrerQuery}`)

      setIsOpen(false)
    } catch (e: any) {
      toastSubject.next({
        status: 'error',
        title: 'Init Token Error',
        description: e.message
      })
    }
    offCreateLoading()
  }

  useEffect(() => {
    // 保持输入框与当前引用一致，避免切换时被空值覆盖
    setAmount(amountRef.current || '')
  }, [isSol])

  return (
    <Modal isOpen onClose={() => setIsOpen(false)} isCentered={true}>
      <ModalOverlay />
      <ModalContent
        background={colors.backgroundLight}
        p={4}
        borderRadius="20px"
        width="500px"
        maxWidth="500px"
        sx={
          isLight
            ? {}
            : {
                border: '1px solid #0B1022',
                boxShadow: ' 0px 8px 48px 0px #4F53F31A;'
              }
        }
      >
        <Flex justifyContent="space-between" alignItems="center">
          <Text fontSize="xl" fontWeight="medium">
            Initial Buy
          </Text>
          <ModalCloseButton position="static" />
        </Flex>
        <ModalBody mt={8}>
          <Text color={colors.lightPurple}>Buying a small amount of tokens helps protect your token from snipers. </Text>
          <Flex justifyContent={'end'} mt={2}>
            <Text cursor={'pointer'} color={colors.lightPurple} fontSize="sm" onClick={() => {
              const nextIsSol = !isSol
              if (amountRef.current === undefined || amountRef.current === '') {
                setIsSol(nextIsSol)
                return;
              }
              if (isSol) {
                const tokens = new Decimal(amountRef.current || '0').div(PRICE_PER_TOKEN);
                const tokensStr = toFixedDown(tokens, 6); // 代币最多 6 位小数
                amountRef.current = tokensStr;
                setAmount(tokensStr??'');
              } else {
                const sol = new Decimal(amountRef.current || '0').mul(PRICE_PER_TOKEN);
                const solStr = toFixedDown(sol, 6); // SOL 显示 6 位
                console.log('solStr', solStr, sol.toString());
                amountRef.current = solStr;
                setAmount(solStr??'');
              }
              setIsSol(nextIsSol)
            }}>Switch to {isSol ? mintData.ticker : 'SOL'}</Text>
          </Flex>
          <Grid rowGap={3} mt={7} mb={4}>
            <Flex
              justifyContent="space-between"
              alignItems="center"
              borderRadius="12px"
              background={colors.backgroundDark}
              width="100%"
              minHeight="100%"
              height="3.75rem"
              overflow="hidden"
              gap={2}
              px={4}
            >
              <NumericFormat
                inputMode="decimal"
                value={amount}
                autoComplete="off"
                min={0}
                // onChange={(e: React.ChangeEvent<HTMLInputElement>) => {}}
                onValueChange={(data: { value: string; formattedValue: string }) => {
                  setAmount(data.value)
                  amountRef.current = data.value
                  // if (isSol) {
                  //   setOutAmount(handleAmountChange?.(data.value) ?? '')
                  // } else {
                  //   setOutAmount(handleAmountChangeMintA?.(data.value) ?? '')
                  // }
                  
                }}
                decimalSeparator={detectedSeparator}
                thousandSeparator={thousandSeparator}
                allowedDecimalSeparators={['.', ',']}
                decimalScale={9}
                allowLeadingZeros={false}
                allowNegative={false}
                autoFocus={true}
                valueIsNumericString
                placeholder=""
                style={{
                  fontWeight: '500',
                  fontSize: '20px',
                  lineHeight: '26px',
                  flex: 1,
                  width: '100%',
                  height: '100%',
                  overflow: 'hidden',
                  minWidth: 0,
                  border: 'none',
                  background: colors.backgroundDark
                }}
              />
              <Text color={colors.lightPurple} fontWeight="medium" fontSize="xl" lineHeight="26px" userSelect="none" whiteSpace="nowrap">
                { isSol ? 'SOL' : mintData.ticker }
              </Text>
            </Flex>
            {/* {
              isSol ? 
                <Text color={colors.lightPurple}>
                  You receive: {outAmount || '--'} { mintData.ticker}
                </Text> :
                <Text color={colors.lightPurple}>
                  Cost: {outAmount || '--'} SOL
                </Text>
            } */}
            
            <Turnstile actionRef={turnstileRef} show={showTurstile} sx={{ mx: 'auto' }} />
            <Text color={colors.semanticWarning} mt={5}>
              May take a few seconds to upload image data
            </Text>
          </Grid>
        </ModalBody>
        <ModalFooter gap={1} flexDirection="column">
          <Button
            width="100%"
            height="3rem"
            lineHeight="24px"
            isDisabled={isCreateLoading || !amount || new Decimal(amount || 0).lte(0)}
            isLoading={isLoading}
            loadingText="Buying..."
            onClick={handleClickBuy}
          >
            Buy
          </Button>
          {/* <Button
            width="100%"
            height="3rem"
            variant="ghost"
            lineHeight="24px"
            isDisabled={isLoading}
            isLoading={isCreateLoading}
            loadingText="Creating..."
            onClick={handleClickInitOnly}
          >
            Don&apos;t buy, just create token
          </Button> */}
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
