const { Telegraf } = require("telegraf");

// Replace these with YOUR ACTUAL VALUES
const TELEGRAM_BOT_TOKEN = "8846795160:AAFfmcuK7tmwkPnao04AunusAXuO9vKb-G8"; // Get from @BotFather
const TELEGRAM_CHAT_ID = "7447636964";   // Get from https://api.telegram.org/bot<token>/getUpdates

async function testTelegram() {
  try {
    const bot = new Telegraf(TELEGRAM_BOT_TOKEN);
    
    console.log("🔄 Testing Telegram connection...");
    await bot.telegram.getMe();
    console.log("✅ Telegram API is reachable");
    
    console.log("📤 Sending test message...");
    await bot.telegram.sendMessage(
      TELEGRAM_CHAT_ID, 
      "✅ *Telegram Test* — This is a test message. If you see this, Telegram is working correctly!", 
      { parse_mode: "Markdown" }
    );
    console.log("✅ Test message sent successfully!");
  } catch (err) {
    console.error("❌ Telegram test failed:", err.message);
    
    if (err.message.includes("401")) {
      console.error("💡 FIX: Your bot token is invalid. Get a new one from @BotFather");
    }
    if (err.message.includes("403")) {
      console.error("💡 FIX: Your chat ID is invalid or the bot is blocked. Make sure you've sent /start to the bot in Telegram.");
    }
    if (err.message.includes("ECONNREFUSED") || err.message.includes("ECONNRESET")) {
      console.error("💡 FIX: Network issue - check your firewall or proxy settings");
    }
  }
}

testTelegram();
