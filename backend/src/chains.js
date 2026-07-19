const CHAIN_NAMES = {
  1: "Ethereum Mainnet",
  42161: "Arbitrum One",
  8453: "Base",
  137: "Polygon",
};

function chainName(chainId) {
  if (!chainId) return "unknown network";
  return CHAIN_NAMES[chainId] || `chain ${chainId}`;
}

module.exports = { CHAIN_NAMES, chainName };
