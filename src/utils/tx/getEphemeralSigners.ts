import { Wallet } from '@solana/wallet-adapter-react'

export default async function getEphemeralSigners(wallet: Wallet) {
  const { adapter } = wallet
  return (
    adapter &&
    'standard' in adapter &&
    typeof adapter.wallet.features === 'object' &&
    adapter.wallet.features !== null &&
    'fuse:getEphemeralSigners' in adapter.wallet.features &&
    (adapter.wallet.features as Record<string, any>)['fuse:getEphemeralSigners'].getEphemeralSigners
  )
}
