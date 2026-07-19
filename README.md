# Web3 Wallet Connect + Telegram Status Bot

A wallet-connect dApp (Reown AppKit / Web3Modal + wagmi, EVM chains) paired with
a small backend that pushes live connection status to a Telegram bot.

```
web3-wallet-telegram-bot/
  frontend/   Next.js app with the wallet connect modal
  backend/    Express API + Telegraf Telegram bot
```

## How it works

1. User opens the frontend and clicks **Connect Wallet** (Reown AppKit modal —
   supports MetaMask, Coinbase Wallet, WalletConnect-compatible wallets, etc.
   across Ethereum, Arbitrum, Base, and Polygon). The chain list is
   deliberately kept to these 4 - requesting WalletConnect approval across
   AppKit's full 700+ chain list is oversized enough that some wallets
   (Trust Wallet in particular) approve and then fail right after.
2. The moment a specific wallet is picked from the modal, a `ConnectionOverlay`
   shows a themed "Connecting…" spinner (AppKit's own modal handles the
   actual QR code / deep link), then swaps to a "Wallet connected" checkmark
   once the connection completes.
3. A hidden `WalletStatusReporter` component watches wagmi's connection state
   and AppKit's event stream, and `POST`s an event (`connect-clicked` /
   `connect` / `disconnect` / `network-changed`) to the backend whenever
   something happens. `connect-clicked` fires with the specific wallet name
   as soon as it's picked from the modal; `connect` includes the chain and
   the wallet's native-asset balance (ETH, MATIC, etc., read via a public
   RPC call - informational only, no signature or spending access involved).
4. The backend persists the latest status to disk and immediately pushes a
   formatted message to every Telegram chat that has subscribed via
   `/start` or `/getid`.
5. Anyone can message the bot `/status`, `/connected`, or `/wallets` at any
   time to pull the current state on demand.

## 1. Create a Reown (WalletConnect) project

1. Go to https://dashboard.reown.com and sign in.
2. Create a new project, copy the **Project ID**.

## 2. Create a Telegram bot

1. Open Telegram, message **@BotFather**.
2. Send `/newbot` and follow the prompts. Copy the **bot token** it gives you.
3. After the backend is running, open a chat with your new bot and send
   `/start` — this subscribes that chat to status updates.

## 3. Configure environment variables

```bash
cp frontend/.env.local.example frontend/.env.local
cp backend/.env.example backend/.env
```

Fill in:
- `frontend/.env.local` → `NEXT_PUBLIC_PROJECT_ID` (from step 1)
- `backend/.env` → `TELEGRAM_BOT_TOKEN` (from step 2)

## 4. Install and run

```bash
# backend
cd backend
npm install
npm start          # http://localhost:4000

# frontend (separate terminal)
cd frontend
npm install
npm run dev         # http://localhost:3000
```

Open http://localhost:3000, connect a wallet, then check Telegram — you
should see a message immediately. Switching networks or disconnecting sends
follow-up messages automatically.

### Testing with a real wallet app on your phone

Most mobile wallets (Trust Wallet, etc.) need to be tested from an actual
phone, which means loading the frontend via your dev machine's LAN IP
(e.g. `http://192.168.1.x:3000`) instead of `localhost`. This already works
out of the box:

- The frontend resolves the backend URL from whatever host loaded the page,
  so leave `NEXT_PUBLIC_BACKEND_URL` unset in `frontend/.env.local` unless
  the backend runs somewhere other than port 4000 on that same host.
- The backend's CORS accepts any private-network origin
  (`192.168.x.x`, `10.x.x.x`, `172.16-31.x.x`) in addition to
  `FRONTEND_ORIGIN`, so requests from a phone on the same WiFi aren't
  rejected.

## Bot commands

| Command      | Effect                                                        |
|---------------|----------------------------------------------------------------|
| `/start`      | Subscribe this chat to automatic status pushes                 |
| `/getid`      | Show this chat's id and subscribe it - the way to point notifications at a group: create the group, add the bot, run this |
| `/status`     | Show the current wallet connection status on demand             |
| `/connected`  | List every currently-connected wallet with its balance and chain |
| `/wallets`    | List every wallet ever seen (connected and disconnected)        |
| `/stop`       | Unsubscribe from automatic pushes                                |

## Notes & next steps

- Status is persisted to `backend/data/state.json` — it survives backend
  restarts. Swap `backend/src/store.js` for a real database (SQLite, Redis,
  etc.) if you outgrow a flat file.
- Broadcasting is self-healing: if Telegram returns a permanent error for a
  chat (e.g. a deleted group, or the bot got kicked/blocked), that chat is
  automatically dropped from the subscriber list instead of failing silently
  forever.
- This is wired for a single dApp session broadcasting to one or more
  Telegram chats. For multi-user support, tag each wallet event with a
  session/user id and store per-user subscriptions.
- Add more chains by editing the `networks` array in
  `frontend/config/index.tsx` and the `CHAIN_NAMES` map in
  `frontend/components/WalletStatusCard.tsx` and `backend/src/chains.js` -
  keep the list short and deliberate (see the WalletConnect note above).
- For production, deploy the backend somewhere reachable (Railway, Fly.io,
  Render, etc.) and point `NEXT_PUBLIC_BACKEND_URL` / `FRONTEND_ORIGIN` at
  the real URLs.
# zzzdfd
# zzzdfd
