import { useEffect, useState } from 'react'
import { getCoinTrade } from '@/utils/util'

export function useCoinTrades(mint?: string) {
  const [data, setData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!mint) return

    let cancelled = false
    setIsLoading(true)

    getCoinTrade(mint)
      .then((res) => {
        if (cancelled) return

        const records = res?.record ?? []

        const mapped = records.reverse().map((r: any) => ({
          owner: r.holder?.wallet,
          side: r.swapDirection === 0 ? 'buy' : 'sell',
          amountA: Number(r.tokenAmount),
          amountB: Number(r.lamportAmount) / 1e9, // lamports → SOL
          blockTime: Math.floor(new Date(r.time).getTime() / 1000),
          txid: r.tx
        }))

        setData(mapped)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [mint])

  return {
    data,
    isLoading
  }
}
