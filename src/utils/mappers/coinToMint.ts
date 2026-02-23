import type { coinInfo } from '@/utils/types'
import type { MintInfo } from '@/features/Launchpad/type'
import { curveLimit } from '../constants'

export function mapCoinToMintInfo(coin: coinInfo, solPrice: number): MintInfo {
  const progressMcapSol = Number((coin as any).progressMcap ?? 0)
  const marketCapUsd = progressMcapSol * (solPrice || 0)

  const _progress = Math.floor((coin as any).lamportReserves / 10 ** 6 / curveLimit) / 10

  const migrateAmmId = (coin as any).migrateAmmId
  const isGraduated = Boolean(migrateAmmId)

  return {
    
    mint: (coin as any).token,                 
    symbol: (coin as any).ticker ?? (coin as any).name ?? '',
    name: (coin as any).name ?? '',
    description: (coin as any).description ?? '',
    imgUrl: (coin as any).url ?? '',           
    createAt: (coin as any).createdAt ?? (coin as any).date ?? '',
    marketCap: Number.isFinite(marketCapUsd) ? marketCapUsd : 0,
    finishingRate: _progress > 100 ? 100 : _progress,
    twitter: (coin as any).twitter ?? '',
    website: (coin as any).website ?? '',
    telegram: (coin as any).telegram ?? '',
    migrateAmmId,
    isGraduated,
    platformInfo: undefined as any
  } as MintInfo
}
