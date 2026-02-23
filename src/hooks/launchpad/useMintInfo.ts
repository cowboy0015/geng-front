import { useAppStore, useLaunchpadStore } from '@/store'
import useSWR from 'swr'
import axios from '@/api/axios'
import { MintInfo } from '@/features/Launchpad/type'
import ToPublicKey from '@/utils/publicKey'
import { useEffect, useState } from 'react'
import { PublicKey } from '@solana/web3.js'
import { ApiV3Token } from '@raydium-io/raydium-sdk-v2'

const mockResponse = {
      "id": "0089b60a-c1dc-4ed9-a7f0-72fdfe878253",
      "success": true,
      "data": {
          "rows": [
              {
                  "mint": "6A66pd7QQCaL9jd8krem4S2EE4p5vPi629hPpFG6geng",
                  "poolId": "J3cnVN9Cy8PWgXAYeo86BkHbrsFFFxxgtkZCNQsFWH8e",
                  "configId": "7ZR4zD7PYfY2XxoG1Gxcy2EgEeGYrpxrwzPuwdUBssEt",
                  "creator": "816wM7YRwgo7GY6FEJXmA2FYWDL9MAt8AJpY7aeV8wSd",
                  "createAt": 1766590063000,
                  "name": "Test",
                  "symbol": "TST",
                  "description": "",
                  "metadataUrl": "https://raydium.io",
                  "platformInfo": {
                      "pubKey": "2Jx4KTDrVSdWNazuGpcA8n3ZLTRGGBDxAWhuKe2Xcj2a",
                      "platformClaimFeeWallet": "DRayXUQXQAtFX9yyZdm6m5gtGfoQYx9X2q9WHPQb7egW",
                      "platformLockNftWallet": "DRayPQ7B4cfzMKfX5aHRJmnHJHfLBodt942ttFXCvpJX",
                      "transferFeeExtensionAuth": "DRayoevNxnK3rM5eeFbJAS1T8F9BNNxAnnhav4c73AKv",
                      "cpConfigId": "5MxLgy9oPdTC3YgkiePHqr3EoCRD9uLVYRQS2ANAs7wy",
                      "platformScale": "0",
                      "creatorScale": "100000",
                      "burnScale": "900000",
                      "feeRate": "2500",
                      "creatorFeeRate": "2500",
                      "name": "Raydium",
                      "web": "https://raydium.io/",
                      "img": "https://img-v1.raydium.io/share/launch_icon.png",
                      "platformCurve": [],
                      "platformVestingWallet": "11111111111111111111111111111111",
                      "platformVestingScale": "0"
                  },
                  "configInfo": {
                      "name": "Constant Product Curve",
                      "pubKey": "7ZR4zD7PYfY2XxoG1Gxcy2EgEeGYrpxrwzPuwdUBssEt",
                      "epoch": 993,
                      "curveType": 0,
                      "index": 0,
                      "migrateFee": "0",
                      "tradeFeeRate": "2500",
                      "maxShareFeeRate": "10000",
                      "minSupplyA": "10000000",
                      "maxLockRate": "999999",
                      "minSellRateA": "1",
                      "minMigrateRateA": "1",
                      "minFundRaisingB": "1",
                      "protocolFeeOwner": "DRaySeEaQ4oFFFZNFfM8vZTZdj6ve6bqBByBg4DuLGdi",
                      "migrateFeeOwner": "DRays1SduYDUsRmtsRoEshsFMD1N93LW9GLjpUGu7TLW",
                      "migrateToAmmWallet": "DRay9TLEqeJsXr9je9yKopK137gRLXNhtNXgpAmGDTdh",
                      "migrateToCpmmWallet": "DRayP1Yav394wpS47WQJ5Qm6d95WTQFtGGh54cVQFmhF",
                      "mintB": "So11111111111111111111111111111111111111112"
                  },
                  "mintB": {
                      "chainId": 101,
                      "address": "So11111111111111111111111111111111111111112",
                      "programId": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
                      "logoURI": "https://img-v1.raydium.io/icon/So11111111111111111111111111111111111111112.png",
                      "symbol": "dwSOL",
                      "name": "dwSOL",
                      "decimals": 9,
                      "tags": [],
                      "extensions": {}
                  },
                  "decimals": 6,
                  "supply": 1000000000,
                  "marketCap": 4657.102253051848,
                  "volumeA": 0,
                  "volumeB": 0,
                  "volumeU": 0,
                  "finishingRate": 1.04,
                  "initPrice": "2.7959121193874663768e-8",
                  "endPrice": "4.1082648622522957951e-7",
                  "totalLockedAmount": 0,
                  "cliffPeriod": "0",
                  "unlockPeriod": "0",
                  "startTime": 0,
                  "totalAllocatedShare": 0,
                  "defaultCurve": true,
                  "totalSellA": "793100000000000",
                  "totalFundRaisingB": "85000000000",
                  "migrateType": "cpmm",
                  "mintProgramA": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
                  "cpmmCreatorFeeOn": 0
              }
          ]
      }
    }

export const mintInfoFetcher = (
  url: string
): Promise<{
  id: string
  success: boolean
  msg?: string
  data: {
    rows: MintInfo[]
  }
}> => axios.get(url, { skipError: true })

export default function useMintInfo({
  mints = [],
  refreshInterval = 30 * 1000
}: {
  mints: (string | undefined)[]
  refreshInterval?: number
}) {
  const mintHost = useLaunchpadStore((s) => s.v2Api)
  const mintQuery = mints
    .filter((m) => {
      if (!m) return false
      try {
        return ToPublicKey(m)
      } catch {
        return false
      }
    })
    .join(',')

  // TODO: 需替换接口
  const { data, ...rest } = useSWR(mintQuery ? `${mintHost}/coin/get/by/mints?ids=${mintQuery}` : null, mintInfoFetcher, {
    refreshInterval,
    dedupingInterval: refreshInterval,
    focusThrottleInterval: refreshInterval,
    keepPreviousData: true
  })
  // const mockFetcher = async () => {
  //  // 模拟请求延迟
  //   await new Promise(r => setTimeout(r, 300))
  //   return mockResponse
  // }

  // const { data, ...rest } = useSWR(
  //   mintQuery ? 'mock/mint-info' : null,
  //   mockFetcher,
  //   {
  //     fallbackData: mockResponse,
  //     revalidateOnFocus: false,
  //   }
  // )


  // const isEmptyResult = !!mintQuery && !rest.isLoading && !(data?.data.rows.length && !rest.error)
  const isEmptyResult = false
  return {
    // @ts-ignore
    data: (data?.data?.rows || []) as MintInfo[],
    isEmptyResult,
    ...rest
  }
}
