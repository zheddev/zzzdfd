// backend/src/store.js
const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "..", "data", "store.json");

function ensureDataDir() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function load() {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    return { wallets: {}, subscribers: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch (err) {
    console.error("Error reading store.json, resetting:", err.message);
    return { wallets: {}, subscribers: [] };
  }
}

function save(data) {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// --- Subscriber Management (Required by bot.js) ---

function getSubscribers() {
  const data = load();
  return (data.subscribers || []).map(String); // Ensure all are strings
}

function addSubscriber(chatId) {
  const data = load();
  if (!data.subscribers) data.subscribers = [];
  const chatIdStr = String(chatId);
  if (!data.subscribers.includes(chatIdStr)) {
    data.subscribers.push(chatIdStr);
    save(data);
    console.log(`✅ Added Telegram subscriber: ${chatIdStr}`);
  }
}

function removeSubscriber(chatId) {
  const data = load();
  if (!data.subscribers) return;
  const chatIdStr = String(chatId);
  const index = data.subscribers.indexOf(chatIdStr);
  if (index !== -1) {
    data.subscribers.splice(index, 1);
    save(data);
    console.log(`🗑️ Removed unreachable Telegram subscriber: ${chatIdStr}`);
  }
}

// --- Wallet Management ---

function getAllWallets() {
  const data = load();
  return Object.values(data.wallets || {});
}

function getWallet(address) {
  const data = load();
  return data.wallets?.[address] || null;
}

function upsertWallet(address, patch) {
  const data = load();
  if (!data.wallets) data.wallets = {};
  
  const existing = data.wallets[address] || {};
  // Preserve firstConnectedAt if it exists
  if (!existing.firstConnectedAt && patch.status === "connected") {
    existing.firstConnectedAt = Date.now();
  }
  
  data.wallets[address] = { 
    ...existing, 
    address,
    ...patch,
    updatedAt: Date.now() 
  };
  save(data);
  return data.wallets[address];
}

function markDisconnected(address) {
  return upsertWallet(address, { status: "disconnected" });
}

module.exports = {
  getSubscribers,
  addSubscriber,
  removeSubscriber,
  getAllWallets,
  getWallet,
  upsertWallet,
  markDisconnected,
};