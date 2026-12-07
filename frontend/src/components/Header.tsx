import { shortenAddress } from "../lib/utils";

interface Props {
  address: string | null;
  onConnect?: () => void;
  onDisconnect?: () => void;
  isDemo?: boolean;
}

export default function Header({ address, onConnect, onDisconnect, isDemo }: Props) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="header-brand">
          <svg className="header-logo" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 44 L32 18 L52 44 Z" stroke="#06d6e0" strokeWidth="2.5" strokeLinejoin="round" fill="rgba(6,214,224,0.06)" />
            <line x1="22" y1="44" x2="42" y2="44" stroke="#06d6e0" strokeWidth="2.5" />
            <circle cx="32" cy="32" r="3.5" fill="#f0a030" />
          </svg>
          <h1 className="header-title">
            SHADOW<span>FLEET</span>
          </h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {/* Network indicator */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "0.35rem",
            fontFamily: "var(--font-mono)",
            fontSize: "0.65rem",
            color: "var(--text-muted)",
          }}>
            <div style={{
              width: "6px",
              height: "6px",
              borderRadius: "50%",
              background: isDemo ? "var(--amber)" : address ? "var(--green)" : "var(--text-muted)",
              boxShadow: isDemo
                ? "0 0 6px var(--amber-glow)"
                : address ? "0 0 6px var(--green-glow)" : "none",
            }} />
            {isDemo ? "DEMO" : address ? "SEPOLIA" : "OFFLINE"}
          </div>

          {isDemo ? (
            <span className="badge badge-amber">DEMO</span>
          ) : address ? (
            <>
              <span className="badge badge-cyan">{shortenAddress(address)}</span>
              <button className="btn btn-secondary wallet-btn" onClick={onDisconnect} style={{ padding: "0.4rem 0.75rem", fontSize: "0.7rem" }}>
                DISCONNECT
              </button>
            </>
          ) : (
            <button className="btn btn-primary wallet-btn" onClick={onConnect} style={{ padding: "0.5rem 1rem", fontSize: "0.75rem" }}>
              CONNECT WALLET
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
