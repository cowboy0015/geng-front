import { PublicKey } from "@solana/web3.js"
import BN from "bn.js";

export type ChartTable = {
  table: {
    open: number;
    high: number;
    low: number;
    close: number;
    time: number;
  }[];
};

export type Chart = {
  time: number;
  opens: number[];
  highs: number[];
  lows: number[];
  closes: number[];
};

export interface userInfo {
  _id?: string;
  name: string;
  wallet: string;
  avatar?: string;
  isLedger?: boolean;
  signature?: string;
  following?: string[];
  followers?: string[];
}

export interface metadataInfo {
  name: string,
  symbol: string,
  image: string,
  description: string,
  createdOn: string,
  twitter?: string,
  website?: string,
  telegram?: string,
}

export interface coinInfo {
  commit: any;
  _id?: string,
  name: string,
  creator: string | userInfo,
  ticker: string,
  url: string,
  tokenReserves?: number,
  lamportReserves?: number,
  token: string,
  tokenSupply?: number,
  marketcap?: number,
  initialBuy?: number,
  progressMcap?: number,
  description?: string,
  twitter?: string,
  website?: string,
  telegram?: string,
  date?: Date,
  bondingCurve?: boolean,
  reply?: number,
  updatedAt?: Date,
  progress?: number
}
export interface createCoinInfo {
  name: string,
  ticker: string,
  url: string,
  description: string,
  initialBuy: number,
  tokenSupply: number,
  virtualReserves: number,
  twitter?: string,
  website?: string,
  telegram?: string,
}

export interface launchDataInfo {
  name: string,
  symbol: string,
  uri: string,
  initialBuy: number,
  decimals: number
}
export interface msgInfo {
  coinId: string | coinInfo;
  sender: string | userInfo;
  time: Date;
  img?: string;
  msg: string;
}

export interface tradeInfo {
  creator: string | coinInfo;
  record: recordInfo[];
}

export interface holderInfo {
  slice: string;
  owner: string;
  amount: number
}

export interface recordInfo {
  holder: userInfo;
  swapDirection: number;
  time: Date;
  tokenAmount: number;
  lamportAmount: number;
  price: number;
  tx: string;
}
export interface CharTable {
  table: {
    time: number;
    low: number;
    high: number;
    open: number;
    close: number;
    volume: number;
  }[];
}
export interface Bar {
  time: number;
  low: number;
  high: number;
  open: number;
  close: number;
  volume: number;
}
export interface replyInfo {
  coinId: string;
  sender: string;
  msg: string;
  img?: string;
}
export interface PeriodParamsInfo {
  from: number;
  to: number;
  countBack: number;
  firstDataRequest: boolean;
}

export interface LatestCreatedToken {
  creator: string;
  token: string;
  name: string;
  ticker: string;
  avatar: string;
  date: Date;
}

export interface WinningInfo {
  wallet: string;
  x_url: string;
}

export interface EnterEventInfo {
  wallet: string;
  coin_id: string;
  x_url: string;
  x_account: string;
}

export type SwapInfo = {
  userId: string;
  coinId:string;
  user: string;
  direction: number;
  action: string;
  mint: string;
  reserveLamport: number;
  reserveToken: number;
  progressMcap: number;
  name: string;
  ticker: string;
  url: string;
  date?: Date;
};

export type hooldingToken = {
  mint: string,
  amount: number,
  tokenName: string,
  tokenImage: string,
  tokenSymbol: string,
  tokenCreatedOn: string
}
