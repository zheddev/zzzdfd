// Load .env by absolute path (not relative to cwd) so this works no matter
// where the process is launched from.
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const express = require("express");
const cors = require("cors");
const { createBot, broadcast } = require("./bot");
const { chainName } = require("./chains");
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

const bot = createBot(TELEGRAM_BOT_TOKEN);

// If a chat id was provided via env, seed it as a subscriber immediately
// so notifications work without anyone needing to send /start first.
if (STATIC_CHAT_ID) {
  store.addSubscriber(STATIC_CHAT_ID);
}

const VALID_EVENTS = new Set([
  "connect-clicked",
  "connect",
  "disconnect",
  "network-changed",
]);

function messageForEvent(event, { address, chainId, connector, balance }) {
  const short = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : null;

  switch (event) {
    case "connect-clicked":
      return connector
        ? `👆 *${connector}* selected — waiting for approval…`
        : "👆 *Connect button clicked* — waiting for wallet approval…";
    case "connect":
      return [
        "🟢 *Wallet connected*",
        `Address: \`${address}\``,
        `Network: ${chainName(chainId)}`,
        connector ? `Wallet app: ${connector}` : null,
        balance ? `Balance: ${balance}` : null,
      ]
        .filter(Boolean)
        .join("\n");
    case "disconnect":
      return ["🔴 *Wallet disconnected*", short ? `Address: \`${short}\`` : null]
        .filter(Boolean)
        .join("\n");
    case "network-changed":
      return [
        "🔄 *Network switched*",
        short ? `Address: \`${short}\`` : null,
        `New network: ${chainName(chainId)}`,
      ]
        .filter(Boolean)
        .join("\n");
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
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
  })
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/wallets", (_req, res) => {
  res.json(store.getAllWallets());
});

app.post("/api/wallet-event", async (req, res) => {
  const { event, address, chainId, connector, balance } = req.body || {};

  if (!VALID_EVENTS.has(event)) {
    return res.status(400).json({
      error: `Invalid event. Expected one of: ${Array.from(VALID_EVENTS).join(", ")}`,
    });
  }

  if (event !== "connect-clicked" && !address) {
    return res.status(400).json({ error: "address is required for this event" });
  }

  let wallet = null;
  if (event === "disconnect") {
    wallet = store.markDisconnected(address) ?? store.upsertWallet(address, { status: "disconnected" });
  } else if (event === "connect") {
    wallet = store.upsertWallet(address, { status: "connected", chainId, connector, balance });
  } else if (event === "network-changed") {
    wallet = store.upsertWallet(address, { status: "connected", chainId });
  }

  const message = messageForEvent(event, { address, chainId, connector, balance });
  if (message) {
    try {
      await broadcast(bot, message);
    } catch (err) {
      console.error("Failed to broadcast Telegram message:", err);
    }
  }

  res.json({ ok: true, wallet });
});

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});

let botLaunched = false;
bot
  .launch()
  .then(() => {
    botLaunched = true;
    console.log("Telegram bot started. Send /start to it on Telegram.");
  })
  .catch((err) => {
    console.error("Failed to start Telegram bot:", err.message);
  });

// bot.stop() throws if launch() never finished (e.g. Telegram was
// unreachable), which would otherwise crash the process on shutdown.
function shutdown(signal) {
  if (botLaunched) bot.stop(signal);
  process.exit(0);
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));
