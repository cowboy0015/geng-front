import { MintInfo } from '@/features/Launchpad/type'
import { coinInfo } from '@/utils/types'

/**
 * 使用 coin API 数据 patch 现有 MintInfo
 * - 只覆盖 coin 能确定的字段
 * - 不破坏 UI / Raydium 依赖的字段
 */
export function patchMintInfoWithCoin(
  mint: MintInfo,
  coin?: coinInfo
): MintInfo {
  if (!coin) return mint

  const mcap =
    coin.progressMcap != null
      ? Number(coin.progressMcap)
      : NaN

  return {
    ...mint,

    // ===== 可安全覆盖的展示字段 =====
    symbol: coin.ticker ?? mint.symbol,
    name: coin.name ?? mint.name,
    imgUrl: coin.url ?? mint.imgUrl,
    description: coin.description ?? mint.description,

    twitter: coin.twitter ?? mint.twitter,
    website: coin.website ?? mint.website,
    telegram: coin.telegram ?? mint.telegram,

    // ===== 时间 & 数值 =====
    createAt: coin.date
      ? new Date(coin.date).getTime()
      : mint.createAt,

    marketCap: !Number.isNaN(mcap)
      ? mcap
      : mint.marketCap,

    finishingRate: !Number.isNaN(mcap)
      ? calcFinishingRate(mcap)
      : mint.finishingRate,
  }
}

function calcFinishingRate(mcap: number): number {
  if (mcap <= 0) return 0
  return Math.min(100, (mcap / 100_000) * 100)
}
