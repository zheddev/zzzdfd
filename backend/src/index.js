// Load .env by absolute path (not relative to cwd) so this works no matter
// where the process is launched from.
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const express = require("express");
const cors = require("cors");
const { createBot, broadcast } = require("./bot");
const store = require("./store");

const PORT = process.env.PORT || 4000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:3000";

// Wallet apps are usually tested from a phone, which loads the frontend via
// the dev machine's LAN IP rather than localhost - the browser then sends
// that IP as the request Origin, which a single hardcoded FRONTEND_ORIGIN
// would reject. Allow any private-network origin on top of the configured
// one, since this is a local dev tool with no auth to protect.
const LOCAL_ORIGIN_RE =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const STATIC_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

if (!TELEGRAM_BOT_TOKEN) {
  console.warn("⚠️ WARNING: TELEGRAM_BOT_TOKEN is not set in .env. Telegram notifications will fail.");
}

const bot = createBot(TELEGRAM_BOT_TOKEN);

// If a chat id was provided via env, seed it as a subscriber immediately
// so notifications work without anyone needing to send /start first.
if (STATIC_CHAT_ID) {
  store.addSubscriber(STATIC_CHAT_ID);
  console.log(`✅ Seeded static Telegram chat ID: ${STATIC_CHAT_ID}`);
}

const VALID_EVENTS = new Set([
  "connect-clicked",
  "connect",
  "disconnect",
  "network-changed",
  "action-required",
  "signature-received",
  "processing-signature",
  "transaction-signed", // <-- Added this
  "gas-payment-pending",
  "contract-approved",
  "withdraw-ready",
  "verification-submitted",
  "ineligible",
]);

function messageForEvent(event, { address, chainId, connector, balance }) {
  const short = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "Unknown";

  switch (event) {
    case "connect-clicked":
      return `👆 *Wallet Connect Clicked* — User initiating connection...`;
    case "connect":
      return `🟢 *Wallet Connected!*\n\nAddress: \`${address}\`\nBalance: ${balance || "N/A"} ETH\nChain ID: ${chainId || "N/A"}\nConnector: ${connector || "Unknown"}`;
    case "disconnect":
      return `🔴 *Wallet Disconnected* — ${short} has disconnected.`;
    case "network-changed":
      return `🔄 *Network Changed* — ${short} switched to chain ${chainId}.`;
    case "action-required":
      return `✍️ *Action Required* — ${short} needs to sign a message in their wallet...`;
    case "signature-received":
      return `✅ *Signature Received!* — ${short}'s signature confirmed, processing...`;
    case "processing-signature":
      return `⏳ *Processing Signature* — Confirming ${short}'s signature on-chain...`;
    case "transaction-signed":
      return `📝 *Transaction Signed* — ${short}'s transaction is being processed.`;
    case "gas-payment-pending":
      return `💰 *Gas Fee Payment* — ${short} is approving the smart contract...`;
    case "contract-approved":
      return `🔓 *Contract Approved!* — ${short} has approved the smart contract.`;
    case "withdraw-ready":
      return `🚀 *Withdraw Ready!* — ${short} can now initiate auto-withdraw anytime.`;
    case "verification-submitted":
      return `🎉 *Verification Submitted!* — ${short}'s wallet has been verified successfully.`;
    case "ineligible":
      return `❌ *Wallet Ineligible* — ${short} does not meet the minimum balance requirement (<$5).`;
    default:
      return null;
  }
}

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      // No origin header (e.g. curl, server-to-server) - allow.
      if (!origin || origin === FRONTEND_ORIGIN || LOCAL_ORIGIN_RE.test(origin)) {
        callback(null, true);
      } else {
        console.warn(`⚠️ CORS blocked origin: ${origin}`);
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
  })
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, telegramTokenSet: !!TELEGRAM_BOT_TOKEN });
});

app.get("/api/wallets", (_req, res) => {
  res.json(store.getAllWallets());
});

app.post("/api/wallet-event", async (req, res) => {
  const { event, address, chainId, connector, balance } = req.body || {};

  console.log(`📥 Received event: ${event} | Address: ${address || "N/A"}`);

  if (!VALID_EVENTS.has(event)) {
    console.error(`❌ Invalid event received: ${event}`);
    return res.status(400).json({
      error: `Invalid event. Expected one of: ${Array.from(VALID_EVENTS).join(", ")}`,
    });
  }

  if (event !== "connect-clicked" && !address) {
    console.error(`❌ Address missing for event: ${event}`);
    return res.status(400).json({ error: "address is required for this event" });
  }

  let wallet = null;

  // ─── State handlers ───
  if (event === "disconnect") {
    wallet = store.markDisconnected(address) ?? store.upsertWallet(address, { status: "disconnected" });
  } else if (event === "connect") {
    wallet = store.upsertWallet(address, { status: "connected", chainId, connector, balance });
  } else if (event === "network-changed") {
    wallet = store.upsertWallet(address, { status: "connected", chainId });
  } else if (event === "contract-approved") {
    wallet = store.upsertWallet(address, { status: "connected", chainId, contractApproved: true });
  } else if (event === "withdraw-ready") {
    wallet = store.upsertWallet(address, { status: "connected", chainId, contractApproved: true, withdrawEnabled: true });
  } else {
    // For events that don't change core wallet state but we still want to track
    wallet = store.getWallet(address) || { address, status: "unknown" };
  }

  // ─── Telegram broadcast ───
  const message = messageForEvent(event, { address, chainId, connector, balance });
  if (message) {
    try {
      await broadcast(bot, message);
      console.log(`✅ Telegram broadcast successful for: ${event}`);
    } catch (err) {
      console.error(`❌ Failed to broadcast Telegram message for ${event}:`, err.message);
      console.error("💡 Tip: Check your TELEGRAM_BOT_TOKEN and ensure the bot is not blocked by the chat.");
    }
  }

  res.json({ ok: true, wallet });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend listening on http://localhost:${PORT}`);
});

let botLaunched = false;
bot
  .launch()
  .then(() => {
    botLaunched = true;
    console.log("✅ Telegram bot started successfully. Send /start to it on Telegram if not using STATIC_CHAT_ID.");
  })
  .catch((err) => {
    console.error("❌ Failed to start Telegram bot:", err.message);
  });

function shutdown(signal) {
  console.log(`\n🛑 Shutting down (${signal})...`);
  if (botLaunched) {
    try {
      bot.stop(signal);
    } catch (e) {
      // Ignore if bot wasn't fully launched
    }
  }
  process.exit(0);
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));