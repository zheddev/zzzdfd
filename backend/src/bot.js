// backend/src/bot.js
const { Telegraf } = require("telegraf");
const store = require("./store");

function createBot() {
  return {
    sendMessage: async (chatId, message) => {
      const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
      await bot.telegram.sendMessage(chatId, message, { parse_mode: "Markdown" });
    }
  };
}

async function broadcast(message) {
  const chatIds = store.getSubscribers();
  
  if (chatIds.length === 0) {
    console.warn("⚠️ No Telegram subscribers found! Did you set TELEGRAM_CHAT_ID in .env or send /start to the bot?");
    return;
  }

  const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);
  
  for (const chatId of chatIds) {
    try {
      await bot.telegram.sendMessage(chatId, message, { parse_mode: "Markdown" });
      console.log(`✅ Successfully sent to ${chatId}`);
    } catch (err) {
      console.error(`❌ Failed to send to ${chatId}:`, err.message);
      if (err.message.includes("403")) {
        store.removeSubscriber(chatId);
        console.log(`🗑️ Removed unreachable chat ${chatId}`);
      }
    }
  }
}

module.exports = { createBot, broadcast };