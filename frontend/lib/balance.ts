import { formatUnits } from "viem";

export function formatBalance(balance: {
  value: bigint;
  decimals: number;
  symbol: string;
}) {
  return `${formatUnits(balance.value, balance.decimals)} ${balance.symbol}`;
}
