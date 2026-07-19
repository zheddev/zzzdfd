import { cookieStorage, createStorage } from "@wagmi/core";
import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";
import { arbitrum, base, mainnet, polygon } from "@reown/appkit/networks";
import type { AppKitNetwork } from "@reown/appkit/networks";

// Get projectId from https://dashboard.reown.com
export const projectId = process.env.NEXT_PUBLIC_PROJECT_ID;

if (!projectId) {
  throw new Error("NEXT_PUBLIC_PROJECT_ID is not defined. Add it to frontend/.env.local");
}

// Keep this list short and deliberate. AppKit ships 700+ EVM chains total,
// but requesting approval for all of them in one WalletConnect session
// proposal is oversized enough that some wallets (Trust Wallet in
// particular) show the approval screen fine and then fail right after you
// approve. Match the chains the backend actually knows about - see
// backend/src/chains.js and WalletStatusCard's CHAIN_NAMES - and extend
// this list (plus those two) together when adding a chain.
export const networks: [AppKitNetwork, ...AppKitNetwork[]] = [mainnet, arbitrum, base, polygon];

// Set up the Wagmi Adapter (Config)
export const wagmiAdapter = new WagmiAdapter({
  storage: createStorage({
    storage: cookieStorage,
  }),
  ssr: true,
  projectId,
  networks,
});

export const config = wagmiAdapter.wagmiConfig;