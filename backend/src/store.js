// Tracks every wallet that has ever connected, keyed by address, plus the
// Telegram chats subscribed to push notifications. Persisted to a JSON file
// on disk so the list survives backend restarts. Good enough for a single
// small deployment - swap for a real database if you outgrow it.

const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "state.json");

const state = {
  // address (lowercased) -> wallet record
  wallets: new Map(),
  // chat ids that should receive push notifications
  subscribers: new Set(),
};

function load() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    state.wallets = new Map(Object.entries(parsed.wallets || {}));
    // Normalize to Number - old data may mix string ids (from env vars)
    // and number ids (from Telegraf), which the Set would otherwise treat
    // as distinct entries and double-send to the same chat.
    state.subscribers = new Set((parsed.subscribers || []).map(Number));
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.error("Failed to load persisted state, starting fresh:", err.message);
    }
  }
}

function persist() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const serializable = {
      wallets: Object.fromEntries(state.wallets),
      subscribers: Array.from(state.subscribers),
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(serializable, null, 2));
  } catch (err) {
    console.error("Failed to persist state to disk:", err.message);
  }
}

load();

function upsertWallet(address, patch) {
  const key = address.toLowerCase();
  const existing = state.wallets.get(key);
  const now = new Date().toISOString();

  const record = {
    address,
    chainId: null,
    connector: null,
    status: "connected",
    firstConnectedAt: now,
    ...existing,
    ...patch,
    updatedAt: now,
  };

  state.wallets.set(key, record);
  persist();
  return record;
}

function markDisconnected(address) {
  const key = address.toLowerCase();
  const existing = state.wallets.get(key);
  if (!existing) return null;

  const record = {
    ...existing,
    status: "disconnected",
    updatedAt: new Date().toISOString(),
  };
  state.wallets.set(key, record);
  persist();
  return record;
}

function getWallet(address) {
  return state.wallets.get(address.toLowerCase()) || null;
}

function getAllWallets() {
  return Array.from(state.wallets.values()).sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  );
}

function addSubscriber(chatId) {
  state.subscribers.add(Number(chatId));
  persist();
}

function removeSubscriber(chatId) {
  state.subscribers.delete(Number(chatId));
  persist();
}

function getSubscribers() {
  return Array.from(state.subscribers);
}

module.exports = {
  upsertWallet,
  markDisconnected,
  getWallet,
  getAllWallets,
  addSubscriber,
  removeSubscriber,
  getSubscribers,
};
