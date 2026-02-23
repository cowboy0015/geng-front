import { getStorageItem, setStorageItem } from '@/utils/localStorage'
import { useRouteQuery } from '@/utils/routeTools'
import { PublicKey } from '@solana/web3.js'
import dayjs from 'dayjs'
import BN from 'bn.js'
import { defaultShareFeeRate } from '@/store/useLaunchpadStore'

export function createTimeDiff(created: number) {
  const createDayjs = dayjs(created)
  const now = dayjs()
  const [day, hour, minutes] = [now.diff(createDayjs, 'day'), now.diff(createDayjs, 'hour'), now.diff(createDayjs, 'minute')]

  return (day || hour || minutes) + (day ? 'd' : hour ? 'h' : 'm')
}

const MINT_WATCH_KEY = '_r_m_watch_'

export function getMintWatchList(): string[] {
  try {
    const stored = getStorageItem(MINT_WATCH_KEY);
    if (!stored) return [];
    
    // 分割并过滤空值
    return stored.split(',').filter((item: string) => {
      const trimmed = item.trim();
      return trimmed.length > 0 && trimmed.length >= 32; // 确保是有效的地址长度
    });
  } catch (error) {
    console.error('Error reading watch list:', error);
    return [];
  }
}

export function setMintWatchList(mintList: string[]): void {
  console.log('setMintWatchList', mintList);
  
  // 去重并过滤无效地址
  const validList = Array.from(new Set(mintList.filter(mint => {
    const trimmed = mint.trim();
    return trimmed.length > 0 && trimmed.length >= 32; // 基础验证
  })));
  
  setStorageItem(MINT_WATCH_KEY, validList.join(','));
}

export function useReferrerQuery(prefix?: string) {
  const query = useRouteQuery()
  return query['lreferrer'] ? `${prefix ?? ''}lreferrer=${query['lreferrer']}` : ''
}

const BN_ZERO = new BN(0)
export function useLaunchPadShareInfo(): {
  wallet: PublicKey | undefined
  shareFeeRate: BN
} {
  const query = useRouteQuery()
  const shareWallet = query['lreferrer']
  if (!shareWallet)
    return {
      wallet: undefined,
      shareFeeRate: BN_ZERO
    }
  try {
    return {
      wallet: new PublicKey(shareWallet),
      shareFeeRate: defaultShareFeeRate
    }
  } catch {
    return {
      wallet: undefined,
      shareFeeRate: BN_ZERO
    }
  }
}
