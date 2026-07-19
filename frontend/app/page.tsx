import ConnectButton from "@/components/ConnectButton";
import ConnectionOverlay from "@/components/ConnectionOverlay";
import WalletStatusCard from "@/components/WalletStatusCard";
import WalletStatusReporter from "@/components/WalletStatusReporter";

export default function Home() {
  return (
    <main>
      <h1>Wallet Connect + Telegram Status</h1>
      <p>
        Connect your wallet below. Every connect, disconnect, and network
        switch is pushed automatically to your Telegram bot.
      </p>
      <ConnectButton />
      <WalletStatusCard />
      <WalletStatusReporter />
      <ConnectionOverlay />
    </main>
  );
}
