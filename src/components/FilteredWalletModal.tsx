import { FC, ReactNode, createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import { useWallet, Wallet } from '@solana/wallet-adapter-react';
import { WalletReadyState } from '@solana/wallet-adapter-base';

// List of allowed Solana-native wallet names (case-insensitive)
const ALLOWED_WALLETS = ['phantom', 'solflare', 'backpack', 'glow', 'exodus'];

// List of explicitly blocked wallet names
const BLOCKED_WALLETS = ['metamask', 'coinbase wallet', 'rainbow', 'trust wallet'];

interface FilteredWalletModalContextState {
  visible: boolean;
  setVisible: (visible: boolean) => void;
}

const FilteredWalletModalContext = createContext<FilteredWalletModalContextState>({
  visible: false,
  setVisible: () => {},
});

export const useFilteredWalletModal = () => useContext(FilteredWalletModalContext);

interface Props {
  children: ReactNode;
}

// Filter wallets to only show Solana-compatible ones
function isSolanaWallet(wallet: Wallet): boolean {
  const name = wallet.adapter.name.toLowerCase();

  // Block known EVM wallets
  if (BLOCKED_WALLETS.some(blocked => name.includes(blocked))) {
    return false;
  }

  // Allow known Solana wallets
  if (ALLOWED_WALLETS.some(allowed => name.includes(allowed))) {
    return true;
  }

  // For unknown wallets, check if they have Solana-specific features
  // Standard Wallet adapters that support Solana will have certain chains
  const adapter = wallet.adapter;

  // If it's installed/loadable and not in blocked list, allow it
  // This catches new Solana wallets we haven't explicitly listed
  if (adapter.readyState === WalletReadyState.Installed ||
      adapter.readyState === WalletReadyState.Loadable) {
    return true;
  }

  return false;
}

export const FilteredWalletModalProvider: FC<Props> = ({ children }) => {
  const [visible, setVisible] = useState(false);

  return (
    <FilteredWalletModalContext.Provider value={{ visible, setVisible }}>
      {children}
      <FilteredWalletModal />
    </FilteredWalletModalContext.Provider>
  );
};

const FilteredWalletModal: FC = () => {
  const { visible, setVisible } = useFilteredWalletModal();
  const { wallets, select, connect, wallet, publicKey, connecting: walletConnecting } = useWallet();
  const [pendingWalletName, setPendingWalletName] = useState<string | null>(null);

  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setPendingWalletName(null);
    }
  }, [visible]);

  // When wallet is selected (wallet state updates), call connect
  useEffect(() => {
    if (pendingWalletName && wallet && wallet.adapter.name === pendingWalletName && !publicKey) {
      connect()
        .then(() => {
          setPendingWalletName(null);
        })
        .catch((error) => {
          console.error('Failed to connect wallet:', error);
          setPendingWalletName(null);
        });
    }
  }, [pendingWalletName, wallet, publicKey, connect]);

  // Close modal when successfully connected
  useEffect(() => {
    if (publicKey && visible) {
      setVisible(false);
      setPendingWalletName(null);
    }
  }, [publicKey, visible, setVisible]);

  // Filter to only show Solana-compatible wallets
  const filteredWallets = useMemo(() => {
    const seen = new Set<string>();
    return wallets.filter(w => {
      const name = w.adapter.name;
      // Prevent duplicates
      if (seen.has(name)) return false;
      seen.add(name);
      return isSolanaWallet(w);
    });
  }, [wallets]);

  // Separate installed and other wallets
  const [installedWallets, otherWallets] = useMemo(() => {
    const installed: Wallet[] = [];
    const other: Wallet[] = [];

    filteredWallets.forEach(w => {
      if (w.readyState === WalletReadyState.Installed) {
        installed.push(w);
      } else if (w.readyState === WalletReadyState.Loadable ||
                 w.readyState === WalletReadyState.NotDetected) {
        other.push(w);
      }
    });

    return [installed, other];
  }, [filteredWallets]);

  // Handle wallet selection - just select, useEffect will handle connect
  const handleWalletClick = useCallback((walletName: string) => {
    setPendingWalletName(walletName);
    select(walletName as any);
  }, [select]);

  const handleClose = useCallback(() => {
    if (!pendingWalletName && !walletConnecting) {
      setVisible(false);
    }
  }, [setVisible, pendingWalletName, walletConnecting]);

  const showConnecting = !!pendingWalletName || walletConnecting;

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative bg-dark-800 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl border border-dark-600 animate-fade-up animate-fast">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Connect Wallet</h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-white transition p-1"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Connecting indicator */}
        {showConnecting && (
          <div className="mb-4 p-3 bg-primary-600/20 rounded-xl flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-primary-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-primary-400">Connecting to wallet...</span>
          </div>
        )}

        {/* Installed Wallets */}
        {installedWallets.length > 0 && !showConnecting && (
          <div className="mb-4">
            <p className="text-sm text-gray-400 mb-3">Detected Wallets</p>
            <div className="space-y-2">
              {installedWallets.map((w) => (
                <button
                  key={w.adapter.name}
                  onClick={() => handleWalletClick(w.adapter.name)}
                  disabled={showConnecting}
                  className="w-full flex items-center gap-4 p-3 rounded-xl bg-dark-700 hover:bg-dark-600 disabled:opacity-50 disabled:cursor-not-allowed transition group"
                >
                  <img
                    src={w.adapter.icon}
                    alt={`${w.adapter.name} icon`}
                    className="w-10 h-10 rounded-lg"
                  />
                  <span className="text-white font-medium group-hover:text-primary-400 transition">
                    {w.adapter.name}
                  </span>
                  <span className="ml-auto text-xs text-green-400 bg-green-400/10 px-2 py-1 rounded">
                    Detected
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Other Wallets */}
        {otherWallets.length > 0 && !showConnecting && (
          <div>
            <p className="text-sm text-gray-400 mb-3">
              {installedWallets.length > 0 ? 'More Wallets' : 'Available Wallets'}
            </p>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {otherWallets.map((w) => (
                <button
                  key={w.adapter.name}
                  onClick={() => handleWalletClick(w.adapter.name)}
                  disabled={showConnecting}
                  className="w-full flex items-center gap-4 p-3 rounded-xl bg-dark-700/50 hover:bg-dark-600 disabled:opacity-50 disabled:cursor-not-allowed transition group"
                >
                  <img
                    src={w.adapter.icon}
                    alt={`${w.adapter.name} icon`}
                    className="w-10 h-10 rounded-lg opacity-80"
                  />
                  <span className="text-gray-300 font-medium group-hover:text-white transition">
                    {w.adapter.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* No wallets message */}
        {filteredWallets.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-400 mb-4">No Solana wallets detected</p>
            <a
              href="https://phantom.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary-400 hover:text-primary-300 underline"
            >
              Get Phantom Wallet
            </a>
          </div>
        )}

        {/* Footer note */}
        <p className="text-xs text-gray-500 mt-4 text-center">
          Only Solana-compatible wallets are shown
        </p>
      </div>
    </div>
  );
};
