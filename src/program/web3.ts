import { ComputeBudgetProgram, Connection, Keypair, PublicKey, Transaction, clusterApiUrl } from '@solana/web3.js';
import { Pumpfun } from './pumpfun'
import idl from "./pumpfun.json"
import * as anchor from '@coral-xyz/anchor';
import { WalletContextState } from '@solana/wallet-adapter-react';
import { Program } from '@coral-xyz/anchor';
import { SEED_CONFIG } from './seed';
import { launchDataInfo } from '@/utils/types';
import { PoolKeys } from './getPoolKeys';
import { rayBuyTx, raySellTx } from './raydiumSwap';
import { bs58 } from '@coral-xyz/anchor/dist/cjs/utils/bytes';
import { toastSubject } from '@/hooks/toast/useGlobalToast';
import { NATIVE_MINT } from '@solana/spl-token';
import { parseSwapFromLogs } from '../utils/tx/parseLogs';

export const commitmentLevel = "processed";

export const endpoint =
  process.env.NEXT_PUBLIC_SOLANA_RPC || clusterApiUrl("devnet");

export const connection = new Connection(endpoint, commitmentLevel);
export const pumpProgramId = new PublicKey(process.env.NEXT_PUBLIC_PROGRAM_ID || "PuMpFun1111111111111111111111111111111111111");
idl.address = pumpProgramId.toString();
export const pumpProgramInterface = JSON.parse(JSON.stringify(idl));

export const curveLimit = 34

// Send Fee to the Fee destination
export const createToken = async (wallet: WalletContextState, coinData: launchDataInfo, pr?: string) => {

  const provider = new anchor.AnchorProvider(
    connection,
    wallet as unknown as anchor.Wallet,
    { preflightCommitment: "confirmed" }
  )
  anchor.setProvider(provider);
  const program = new Program(
    pumpProgramInterface,
    provider
  ) as Program<Pumpfun>;
  console.log(wallet, connection)
  // check the connection
  if (!wallet.publicKey || !connection) {
    toastSubject.next({
      status: 'error',
      title: 'Wallet Not Connected',
      description: 'Please try again.'
    })
    return "WalletError";
  }

  try {
    const [configPda] = PublicKey.findProgramAddressSync(
      [Buffer.from(SEED_CONFIG)],
      program.programId
    );
    const configAccount = await program.account.config.fetch(configPda);

    const mintKp = pr ? Keypair.fromSecretKey(bs58.decode(pr)) : Keypair.generate();
    console.log("mintKp-->", mintKp.publicKey.toBase58())
    const transaction = new Transaction()
    const updateCpIx = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000_000 });
    const updateCuIx = ComputeBudgetProgram.setComputeUnitLimit({ units: 1000_000 });
    const createIx = await program.methods
      .launch(
        coinData.name,
        coinData.symbol,
        coinData.uri
      )
      .accounts({
        creator: wallet.publicKey,
        token: mintKp.publicKey,
      })
      .instruction();

    transaction.add(updateCpIx, updateCuIx, createIx);
    if (coinData.initialBuy !== 0 && coinData.initialBuy !== undefined) {
      console.log("initialBuy", coinData.initialBuy)
      const swapIx = await program.methods.swap(
        new anchor.BN(coinData.initialBuy * Math.pow(10, 9)),
        0,
        new anchor.BN(0))
        .accounts({
          // @ts-ignore
          feeWallet: configAccount.authority,
          user: wallet.publicKey,
          tokenMint: mintKp.publicKey,
        })
        .instruction()
      transaction.add(swapIx)
      console.log("swapIx added", swapIx)
    }
    transaction.feePayer = wallet.publicKey;
    const blockhash = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash.blockhash;

    // transaction.sign(mintKp);
    // transaction.partialSign(mintKp);
    // @ts-ignore
    if (wallet.sendTransaction) {
      // @ts-ignore
      const signedTx = await wallet.signTransaction(transaction);
      signedTx.partialSign(mintKp);
      // const signature = await wallet.sendTransaction(signedTx, connection);
      const signature = await connection.sendRawTransaction(signedTx.serialize(), {
        skipPreflight: false,
      });
      const res = await connection.confirmTransaction(
        {
          signature,
          blockhash: blockhash.blockhash,
          lastValidBlockHeight: blockhash.lastValidBlockHeight,
        },
        "confirmed"
      );
      console.log("res-->", res)
      console.log("signature-->", signature)
      return {
        txId: signature,
        mintAddress: mintKp.publicKey.toBase58()
      };
    }
  } catch (error) {
    console.log(error)
    return false;
  }
};

// Swap transaction
export const swapTx = async (mint: PublicKey, wallet: WalletContextState, amount: number, type: number, slippage: number, simulate?: boolean): Promise<any> => {
  // check the connection
  if (!wallet.publicKey || !connection) {
    return;
  }
  // @ts-ignore
  const provider = new anchor.AnchorProvider(connection, wallet, { preflightCommitment: "confirmed" })
  anchor.setProvider(provider);
  const program = new Program(
    pumpProgramInterface,
    // @ts-ignore
    provider
    // @ts-ignore
  ) as Program<Pumpfun>;
  const [configPda] = PublicKey.findProgramAddressSync(
    [Buffer.from(SEED_CONFIG)],
    program.programId
  );

  const configAccount = await program.account.config.fetch(configPda);
  console.log("configAccoun-->", configAccount)
  try {
    const decimals = type == 1 ? 6 : 9;
    console.log("SwapTx-->", mint.toBase58(), amount, type, new anchor.BN(amount * Math.pow(10, decimals)).toString())
    const transaction = new Transaction()
    const cpIx = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000_000 });
    const cuIx = ComputeBudgetProgram.setComputeUnitLimit({ units: 200_000 });
    const swapIx = await program.methods.swap(
      new anchor.BN(amount * Math.pow(10, decimals)),
      type,
      new anchor.BN(0),)
      .accounts({
        // @ts-ignore
        feeWallet: configAccount.authority,
        user: wallet.publicKey,
        tokenMint: mint,
      })
      .instruction()
    transaction.add(cpIx, cuIx)
    transaction.add(swapIx)
    transaction.feePayer = wallet.publicKey;
    transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
    
    if (simulate) {
      const simResult = await connection.simulateTransaction(transaction, undefined, false);

      console.log("simResult-->", simResult)
      const result = parseSwapFromLogs(simResult.value.logs!);
      // { fee: 0n, amountOut: 3n }
      return result;
    }
    if (wallet.signTransaction) {
      const signedTx = await wallet.signTransaction(transaction);
      const sTx = signedTx.serialize();
      const signature = await connection.sendRawTransaction(sTx, {
        preflightCommitment: "confirmed",
        skipPreflight: false,
      });
      const blockhash = await connection.getLatestBlockhash();

      const res = await connection.confirmTransaction(
        {
          signature,
          blockhash: blockhash.blockhash,
          lastValidBlockHeight: blockhash.lastValidBlockHeight,
        },
        "confirmed"
      );
      return {
        txId: signature,
        signedTx,
        ...res
      };
    }
  } catch (error) {
    console.log(error)
  }
};

//Raydium Swap transaction
export const raydiumSwapTx = async (
  mint: PublicKey,
  wallet: WalletContextState,
  amount: string,
  type: number,
  slippage: number) => {
  console.log("RyadiumSwap-->", type)
  // check the connection
  if (!wallet.publicKey || !connection) {
    return;
  }
  try {
    const poolKeys = await PoolKeys.fetchPoolKeyInfo(connection, mint, NATIVE_MINT)
    const poolId = poolKeys.id

    let swapTx: any;
    if (type == 0) {
      swapTx = await rayBuyTx(connection, mint, parseFloat(amount), wallet, poolId, slippage)
    } else {
      swapTx = await raySellTx(connection, mint, amount, wallet, poolId, slippage)
    }
    if (swapTx == null) {
      console.log("SwapTx null");
      return null;
    }

    if (wallet.signTransaction) {
      const signedTx = await wallet.signTransaction(swapTx);
      const sTx = signedTx.serialize();
      const signature = await connection.sendRawTransaction(sTx, {
        preflightCommitment: "confirmed",
        skipPreflight: false,
      });
      const blockhash = await connection.getLatestBlockhash();
      const res = await connection.confirmTransaction(
        {
          signature,
          blockhash: blockhash.blockhash,
          lastValidBlockHeight: blockhash.lastValidBlockHeight,
        },
        "confirmed"
      );
      return res;
    }
  } catch (error) {
    console.log(error)
  }
}

export const getTokenBalance = async (walletAddress: string, tokenMintAddress: string) => {
  const wallet = new PublicKey(walletAddress);
  const tokenMint = new PublicKey(tokenMintAddress);

  console.log('getTokenBalance', walletAddress, tokenMintAddress)
  // Fetch the token account details
  const response = await connection.getTokenAccountsByOwner(wallet, {
    mint: tokenMint
  });

  if (response.value.length == 0) {
    return;
  }

  // Get the balance
  const tokenAccountInfo = await connection.getTokenAccountBalance(response.value[0].pubkey);

  // Convert the balance from integer to decimal format

  return tokenAccountInfo.value.uiAmount;
};
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export const getTeamWallet = async (wallet: WalletContextState) => {
  // @ts-ignore
  const provider = new anchor.AnchorProvider(connection, wallet, { preflightCommitment: "confirmed" })
  anchor.setProvider(provider);
  const program = new Program(
    pumpProgramInterface,
    // @ts-ignore
    provider
    // @ts-ignore
  ) as Program<Pumpfun>;
  const configPda = PublicKey.findProgramAddressSync(
    [Buffer.from("config")],
    program.programId
  )[0];
  const configAccount = await program.account.config.fetch(configPda);
  // @ts-ignore
  return configAccount.teamWallet.toBase58();
}