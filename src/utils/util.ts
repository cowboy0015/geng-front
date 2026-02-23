import axios, { AxiosRequestConfig } from 'axios';
import { coinInfo, holderInfo } from '@/utils/types'
import { MintSortField } from '@/hooks/launchpad/useMintList';

export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

const headers: Record<string, string> = {
  'ngrok-skip-browser-warning': 'true'
};

const config: AxiosRequestConfig = {
  headers
};

export const getSolKey = async (): Promise<any> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/solKey/getKey`, config);
    return response.data;
  } catch (err) {
    return { error: 'error setting up the request' };
  }
};

/**
 * 将token数据直接通过token插入数据库
 * @param publicKey - 用户公钥，用于获取存储的token
 * @param referralCode - 邀请码（可选）
 */

export const postCoinData = async (txId: string, publicKey: string, referralCode?: string) => {
  console.log('referralCode', txId, publicKey, referralCode);
  try {
    if (!publicKey) {
      console.error('Missing publicKey');
      return null;
    }

    // 从 localStorage 获取 token 数据
    const tokenStorageKey = `_geng_one_token_${publicKey}`;
    const tokenDataStr = localStorage.getItem(tokenStorageKey);

    if (!tokenDataStr) {
      console.error('Token data not found in localStorage');
      return null;
    }

    // 解析 token 数据
    let tokenData: { checkTime: number; token: string };
    try {
      tokenData = JSON.parse(tokenDataStr);
    } catch (error) {
      console.error('Failed to parse token data:', error);
      return null;
    }

    const { checkTime, token } = tokenData;

    if (!token) {
      console.error('Token missing in token data');
      return null;
    }

    // 检查 checkTime 是否过期（必须大于当前时间）
    const now = Date.now();

    if (checkTime <= now) {
      console.error('Token has expired');
      return null;
    }

    const response = await axios.post(
      `${BACKEND_URL}/v2/coin/check-launch`,
      { 
        txId,
        token, 
        referralCode: referralCode || null 
      },
      config
    )
    return response.data
  } catch (err) {
    console.error('Error posting coin data:', err);
    return null
  }
}

/**
 * 
 * @param search 
 * @param sortBy 
 * @param sortOrder 
 * @param page 
 * @param limit 
 * @param mintWatchList 
 * @returns 
 */

export const getCoinsList = async (search: string, sortBy: MintSortField, sortOrder: string, page: number, limit: number, mintWatchList: string[] = []): Promise<coinInfo[]> => {
  config.params = {
    search,
    sortBy,
    sortOrder,
    page,
    limit,
    mintWatchList: mintWatchList.join(',')
  }

  const res = await axios.get(`${BACKEND_URL}/coin/list`, config);
  return res.data;
};

// 定义缓存接口
interface SolPriceCache {
  price: number;
  timestamp: number; // 存储时间戳（毫秒）
}

// 缓存键名
const SOL_PRICE_CACHE_KEY = 'solPriceCache';

/**
 * 获取 SOL 的 USD 价格（带缓存机制）
 * @returns SOL 的 USD 价格
 */
export const getSolPriceInUSD = async (): Promise<number> => {
  try {
    // 1. 尝试从缓存获取
    const cachedData = getCachedSolPrice();
    
    // 2. 如果缓存有效（在一分钟内），直接返回缓存价格
    if (cachedData && isCacheValid(cachedData.timestamp, 60 * 1000)) { // 60秒 = 1分钟
      console.log('Using cached SOL price');
      return cachedData.price;
    }
    
    console.log('Fetching fresh SOL price from API');
    
    // 3. 缓存无效或不存在，从 API 获取
    const response = await axios.get(
      'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd',
      {
        timeout: 5000, // 5秒超时
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      }
    );
    
    // 4. 验证响应数据
    const solPriceInUSD = validateSolPrice(response.data);
    
    // 5. 保存到缓存
    saveSolPriceToCache(solPriceInUSD);
    
    return solPriceInUSD;
    
  } catch (error) {
    console.error('Error fetching SOL price:', error);
    
    // 6. 发生错误时尝试使用缓存或默认值
    return getFallbackSolPrice();
  }
};

/**
 * 从缓存获取 SOL 价格
 */
const getCachedSolPrice = (): SolPriceCache | null => {
  try {
    const cached = localStorage.getItem(SOL_PRICE_CACHE_KEY);
    if (cached) {
      const parsedCache: SolPriceCache = JSON.parse(cached);
      // 验证缓存结构
      if (parsedCache.price && parsedCache.timestamp) {
        return parsedCache;
      }
    }
  } catch (error) {
    console.warn('Error reading SOL price cache:', error);
    // 清除可能的损坏数据
    localStorage.removeItem(SOL_PRICE_CACHE_KEY);
  }
  return null;
};

/**
 * 检查缓存是否有效
 * @param cacheTimestamp 缓存时间戳
 * @param maxAge 最大有效期（毫秒）
 */
const isCacheValid = (cacheTimestamp: number, maxAge: number): boolean => {
  const now = Date.now();
  return (now - cacheTimestamp) < maxAge;
};

/**
 * 验证 SOL 价格数据
 */
const validateSolPrice = (data: any): number => {
  // 验证数据结构
  if (!data || !data.solana || typeof data.solana.usd !== 'number') {
    throw new Error('Invalid API response structure');
  }
  
  const price = data.solana.usd;
  
  // 验证价格合理性
  if (price <= 0 || price > 10000) { // 假设 SOL 价格不会超过 $10,000
    throw new Error(`Unreasonable SOL price: $${price}`);
  }
  
  return price;
};

/**
 * 保存 SOL 价格到缓存
 */
const saveSolPriceToCache = (price: number): void => {
  try {
    const cache: SolPriceCache = {
      price: price,
      timestamp: Date.now()
    };
    localStorage.setItem(SOL_PRICE_CACHE_KEY, JSON.stringify(cache));
    console.log(`SOL price cached: $${price} at ${new Date(cache.timestamp).toISOString()}`);
  } catch (error) {
    console.warn('Error saving SOL price cache:', error);
  }
};

/**
 * 获取备用的 SOL 价格（缓存或默认值）
 */
const getFallbackSolPrice = (): number => {
  try {
    // 尝试获取缓存
    const cachedData = getCachedSolPrice();
    if (cachedData) {
      console.warn('Using cached SOL price as fallback');
      return cachedData.price;
    }
    
    // 尝试旧格式的本地存储
    const oldPrice = localStorage.getItem('solPriceInUSD');
    if (oldPrice) {
      const price = parseFloat(oldPrice);
      if (!isNaN(price) && price > 0) {
        console.warn('Using old format SOL price as fallback');
        // 转换为新格式缓存
        saveSolPriceToCache(price);
        return price;
      }
    }
  } catch (error) {
    console.warn('Error getting fallback SOL price:', error);
  }
  
  // 返回默认值
  console.warn('Using default SOL price: $1');
  return 1;
};

/**
 * 清空 SOL 价格缓存（可用于测试或手动刷新）
 */
export const clearSolPriceCache = (): void => {
  try {
    localStorage.removeItem(SOL_PRICE_CACHE_KEY);
    console.log('SOL price cache cleared');
  } catch (error) {
    console.error('Error clearing SOL price cache:', error);
  }
};

/**
 * 手动强制刷新 SOL 价格（忽略缓存）
 */
export const refreshSolPrice = async (): Promise<number> => {
  clearSolPriceCache();
  return await getSolPriceInUSD();
};

/**
 * 获取缓存信息（用于调试）
 */
export const getCacheInfo = (): {
  price: number | null;
  timestamp: Date | null;
  ageInSeconds: number | null;
  isValid: boolean | null;
} => {
  const cachedData = getCachedSolPrice();
  
  if (!cachedData) {
    return {
      price: null,
      timestamp: null,
      ageInSeconds: null,
      isValid: null
    };
  }
  
  const now = Date.now();
  const ageInSeconds = Math.floor((now - cachedData.timestamp) / 1000);
  
  return {
    price: cachedData.price,
    timestamp: new Date(cachedData.timestamp),
    ageInSeconds: ageInSeconds,
    isValid: isCacheValid(cachedData.timestamp, 60 * 1000)
  };
};

export function calcMarketCapUSD(progressMcap: any, solPrice: any): number {
  const mcap = Number(progressMcap)
  const price = Number(solPrice)

  if (!Number.isFinite(mcap) || !Number.isFinite(price)) return 0
  return mcap * price
}

export const getCoinInfo = async (mint: string): Promise<any> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/coin/${mint}`, config);
    return response.data;
  } catch (err) {
    return { error: 'error setting up the request' };
  }
};

// @ts-ignore
export const getMessageByCoin = async (mint: string): Promise<msgInfo[]> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/feedback/coin/${mint}`, config);
    return response.data;
  } catch (err) {
    return [];
  }
};

export const getCoinTrade = async (mint: string): Promise<any> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/cointrade/${mint}`, config);
    return response.data;
  } catch (err) {
    return { error: 'error setting up the request' };
  }
};

export const getUser = async ({ wallet }: { wallet: string }): Promise<any> => {
  try {
    const response = await axios.get(`${BACKEND_URL}/user/${wallet}`, config);
    return response.data;
  } catch (err) {
    return { error: 'error setting up the request' };
  }
};

export const postReply = async (data: {
  coinId: string;
  sender: string;
  msg: string;
  img?: string;
}) => {
  try {
    const response = await axios.post(
      `${BACKEND_URL}/feedback/`,
      data,
      config
    )
    return response.data
  } catch (err) {
    return { error: 'error setting up the request' }
  }
}


// ================== Get Holders ===========================
export const findHolders = async (mint: string) => {
  // Pagination logic
  let page = 1;
  // allOwners will store all the addresses that hold the token
  let allOwners: holderInfo[] = [];
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const response = await fetch(process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://devnet.helius-rpc.com/?api-key=44b7171f-7de7-4e68-9d08-eff1ef7529bd', {
      //   const response = await fetch("https://white-aged-glitter.solana-mainnet.quiknode.pro/743d4e1e3949c3127beb7f7815cf2ca9743b43a6/", {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'getTokenAccounts',
        id: 'helius-test',
        params: {
          page: page,
          limit: 1000,
          displayOptions: {},
          //mint address for the token we are interested in
          mint: mint
        }
      })
    });
    const data = await response.json();
    // Pagination logic.
    if (!data.result || data.result.token_accounts.length === 0) {
      break;
    }
    // Adding unique owners to a list of token owners.
    // @ts-ignore
    data.result.token_accounts.forEach((account) => {
      allOwners.push({ slice: account.owner.slice(0, 3) + `...` + account.owner.slice(-4), owner: account.owner, amount: account.amount });
    });
    page++;
  }

  return allOwners;
};
