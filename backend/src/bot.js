const { Telegraf } = require("telegraf");
const { chainName } = require("./chains");
const store = require("./store");

const MAX_WALLETS_SHOWN = 40;

function shortAddress(address) {
  if (!address) return "—";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function formatWalletLine(w) {
  const statusIcon = w.status === "connected" ? "🟢" : "⚪";
  const when = w.status === "connected" ? w.firstConnectedAt : w.updatedAt;
  const whenLabel = w.status === "connected" ? "Connected" : "Disconnected";
  return [
    `${statusIcon} \`${w.address}\``,
    `   Network: ${chainName(w.chainId)}${w.connector ? ` · ${w.connector}` : ""}`,
    w.status === "connected" && w.balance ? `   Balance: ${w.balance}` : null,
    `   ${whenLabel}: ${new Date(when).toLocaleString()}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function formatWalletsMessage() {
  const wallets = store.getAllWallets();
  if (wallets.length === 0) {
    return "No wallets have connected yet.";
  }

  const shown = wallets.slice(0, MAX_WALLETS_SHOWN);
  const connectedCount = wallets.filter((w) => w.status === "connected").length;

  const header = `📋 *${connectedCount} connected, ${wallets.length - connectedCount} disconnected* (${wallets.length} total)`;
  const lines = shown.map(formatWalletLine).join("\n\n");
  const footer =
    wallets.length > MAX_WALLETS_SHOWN
      ? `\n\n…and ${wallets.length - MAX_WALLETS_SHOWN} more.`
      : "";

  return `${header}\n\n${lines}${footer}`;
}

function formatConnectedWalletsMessage() {
  const connected = store.getAllWallets().filter((w) => w.status === "connected");

  if (connected.length === 0) {
    return "No wallets connected right now.";
  }

  const shown = connected.slice(0, MAX_WALLETS_SHOWN);
  const lines = shown
    .map((w) =>
      [
        `🟢 \`${w.address}\``,
        `   Network: ${chainName(w.chainId)}${w.connector ? ` · ${w.connector}` : ""}`,
        `   Balance: ${w.balance || "unknown"}`,
      ].join("\n")
    )
    .join("\n\n");
  const footer =
    connected.length > MAX_WALLETS_SHOWN
      ? `\n\n…and ${connected.length - MAX_WALLETS_SHOWN} more.`
      : "";

  return `📋 *${connected.length} wallet(s) connected*\n\n${lines}${footer}`;
}

function formatStatusMessage() {
  const wallets = store.getAllWallets();
  const connected = wallets.filter((w) => w.status === "connected");

  if (connected.length === 0) {
    return "🔴 No wallet connected right now.";
  }
  if (connected.length === 1) {
    const w = connected[0];
    return [
      "🟢 Wallet connected",
      `Address: \`${w.address}\``,
      `Network: ${chainName(w.chainId)}`,
      w.connector ? `Wallet app: ${w.connector}` : null,
      w.balance ? `Balance: ${w.balance}` : null,
      `Last update: ${new Date(w.updatedAt).toLocaleString()}`,
    ]
      .filter(Boolean)
      .join("\n");
  }
  return [
    `🟢 ${connected.length} wallets connected right now:`,
    ...connected.map(
      (w) =>
        `  • \`${shortAddress(w.address)}\` on ${chainName(w.chainId)}${w.balance ? ` · ${w.balance}` : ""}`
    ),
    "",
    "Send /wallets for full details.",
  ].join("\n");
}

function createBot(token) {
  if (!token) {
    throw new Error(
      "TELEGRAM_BOT_TOKEN is not set. Create a bot with @BotFather and add the token to backend/.env"
    );
  }

  const bot = new Telegraf(token);

  bot.start((ctx) => {
    store.addSubscriber(ctx.chat.id);
    ctx.reply(
      "👋 You're subscribed. I'll message you here whenever a wallet connects, disconnects, or switches networks.\n\nSend /status for a quick summary, /connected to see every connected wallet with its balance and chain, /wallets to see every wallet that's ever connected (past and present), /getid to show this chat's id, or /stop to unsubscribe."
    );
  });

  // Run this in a group after adding the bot to it: shows the group's chat
  // id and registers that chat as a broadcast destination, so notifications
  // go to the group instead of relying on a hardcoded TELEGRAM_CHAT_ID.
  bot.command("getid", (ctx) => {
    store.addSubscriber(ctx.chat.id);
    ctx.reply(
      `🆔 Chat id: \`${ctx.chat.id}\`\n\n✅ Saved — wallet notifications will be sent here from now on.`,
      { parse_mode: "Markdown" }
    );
  });

  bot.command("status", (ctx) => {
    ctx.replyWithMarkdown(formatStatusMessage());
  });

  bot.command("connected", (ctx) => {
    ctx.replyWithMarkdown(formatConnectedWalletsMessage());
  });

  bot.command("wallets", (ctx) => {
    ctx.replyWithMarkdown(formatWalletsMessage());
  });

  bot.command("stop", (ctx) => {
    store.removeSubscriber(ctx.chat.id);
    ctx.reply("🔕 Unsubscribed. Send /start to re-subscribe any time.");
  });

  bot.catch((err) => {
    console.error("Telegram bot error:", err);
  });

  return bot;
}

// Telegram 403s mean the chat is permanently gone (deleted group, bot
// kicked/blocked) - retrying forever would just spam the log on every
// future broadcast, so drop the subscriber. Other errors (network blips,
// rate limits) are transient and left alone.
function isPermanentFailure(err) {
  return err?.code === 403;
}

async function broadcast(bot, message) {
  const chatIds = store.getSubscribers();
  const results = await Promise.allSettled(
    chatIds.map((chatId) => bot.telegram.sendMessage(chatId, message, { parse_mode: "Markdown" }))
  );
  results.forEach((result, i) => {
    if (result.status === "rejected") {
      const chatId = chatIds[i];
      console.error(
        `Failed to send Telegram message to chat ${chatId}:`,
        result.reason?.message || result.reason
      );
      if (isPermanentFailure(result.reason)) {
        console.error(`Removing unreachable chat ${chatId} from subscribers.`);
        store.removeSubscriber(chatId);
      }
    }
  });
}

module.exports = {
  createBot,
  broadcast,
  formatStatusMessage,
  formatWalletsMessage,
  formatConnectedWalletsMessage,
  shortAddress,
};
