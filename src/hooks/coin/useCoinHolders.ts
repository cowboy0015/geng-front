// src/hooks/coin/useCoinHolders.ts
import { useEffect, useState } from 'react'
import { getCoinTrade } from '@/utils/util'

export function useCoinHolders(mint?: string) {
  const [data, setData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!mint) return

    let cancelled = false
    setIsLoading(true)

    getCoinTrade(mint)
      .then((res) => {
        if (cancelled) return

        const records = res?.record || []

        const map = new Map<string, number>()

        for (const r of records) {
          const wallet = r.holder?.wallet
          if (!wallet) continue

          const amount = Number(r.tokenAmount || 0)
          if (!amount) continue

          const delta =
            r.swapDirection === 0 ? amount : -amount

          map.set(wallet, (map.get(wallet) || 0) + delta)
        }

        const validEntries = Array.from(map.entries()).filter(
          ([, amount]) => amount > 0
        )

        const total = validEntries.reduce(
          (sum, [, amount]) => sum + amount,
          0
        )

        const holders = validEntries
          .map(([address, amount]) => ({
            address,
            amount,
            percentage:
              total > 0
                ? ((amount / total) * 100).toFixed(2)
                : '0'
          }))
          .sort((a, b) => b.amount - a.amount)

        setData(holders)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [mint])

  return { data, isLoading }
}
