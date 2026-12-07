import { shortenAddress } from "../lib/wallet";

interface Props {
  address: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}

export default function Header({ address, onConnect, onDisconnect }: Props) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <svg className="header-logo" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 42 L32 20 L52 42 Z" stroke="#06b6d4" strokeWidth="3" strokeLinejoin="round" />
            <line x1="22" y1="42" x2="42" y2="42" stroke="#06b6d4" strokeWidth="3" />
            <circle cx="32" cy="32" r="3" fill="#f59e0b" />
          </svg>
          <h1 className="header-title">
            SHADOW<span>FLEET</span>
          </h1>
        </div>

        {address ? (
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span className="badge badge-cyan">{shortenAddress(address)}</span>
            <button className="btn btn-secondary wallet-btn" onClick={onDisconnect}>
              Disconnect
            </button>
          </div>
        ) : (
          <button className="btn btn-primary wallet-btn" onClick={onConnect}>
            Connect Wallet
          </button>
        )}
      </div>
    </header>
  );
}
