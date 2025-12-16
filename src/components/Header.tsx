import { FC, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import { config } from '../config/env';
import { useFilteredWalletModal } from './FilteredWalletModal';

export const Header: FC = () => {
  const location = useLocation();
  const { connection } = useConnection();
  const { publicKey, wallet, disconnect, connecting } = useWallet();
  const { setVisible } = useFilteredWalletModal();
  const [balance, setBalance] = useState<number | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  const handleConnectClick = () => {
    setVisible(true);
  };

  const handleDisconnect = () => {
    disconnect();
    setShowDropdown(false);
  };

  const handleChangeWallet = () => {
    disconnect();
    setShowDropdown(false);
    // Small delay to allow disconnect to complete before opening modal
    setTimeout(() => setVisible(true), 100);
  };

  const shortenAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  useEffect(() => {
    if (!publicKey) {
      setBalance(null);
      return;
    }

    // Fetch initial balance
    const fetchBalance = async () => {
      try {
        const bal = await connection.getBalance(publicKey);
        setBalance(bal / LAMPORTS_PER_SOL);
      } catch (err) {
        console.error('Failed to fetch balance:', err);
        setBalance(null);
      }
    };

    fetchBalance();

    // Subscribe to balance changes
    const subscriptionId = connection.onAccountChange(
      publicKey,
      (accountInfo) => {
        setBalance(accountInfo.lamports / LAMPORTS_PER_SOL);
      },
      'confirmed'
    );

    return () => {
      connection.removeAccountChangeListener(subscriptionId);
    };
  }, [publicKey, connection]);

  // Close mobile menu when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <header className="bg-black border-b border-silver-800">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex justify-between items-center">
          {/* Logo and network badge */}
          <div className="flex items-center gap-4 md:gap-8">
            <Link to="/" className="flex items-center gap-2 animate-fade-right animate-fast">
              <div className="w-8 h-8 bg-gradient-to-br from-gold-400 to-gold-600 rounded-lg flex items-center justify-center shadow-lg shadow-gold-500/20">
                <span className="text-black font-bold text-lg">D</span>
              </div>
              <h1 className="text-lg md:text-xl font-bold bg-gradient-to-r from-gold-400 to-gold-500 text-transparent bg-clip-text">{config.appName}</h1>
            </Link>
            <span className="hidden sm:inline-block text-xs bg-green-600/20 text-green-400 px-2 py-1 rounded border border-green-600/30 animate-zoom-in animate-very-fast animate-delay-100">
              {config.network}
            </span>
          </div>

          {/* Desktop navigation */}
          <nav className="hidden lg:flex items-center gap-6">
            <Link
              to="/"
              className={`text-sm font-medium transition animate-fade-down animate-very-fast animate-delay-100 ${
                isActive('/') ? 'text-gold-400' : 'text-silver-400 hover:text-gold-400'
              }`}
            >
              Pools
            </Link>
            <Link
              to="/swap"
              className={`text-sm font-medium transition animate-fade-down animate-very-fast animate-delay-200 ${
                isActive('/swap') ? 'text-gold-400' : 'text-silver-400 hover:text-gold-400'
              }`}
            >
              Swap
            </Link>
            <Link
              to="/liquidity"
              className={`text-sm font-medium transition animate-fade-down animate-very-fast animate-delay-300 ${
                isActive('/liquidity') ? 'text-gold-400' : 'text-silver-400 hover:text-gold-400'
              }`}
            >
              Liquidity
            </Link>
            <Link
              to="/create-pool"
              className={`text-sm font-medium transition animate-fade-down animate-very-fast animate-delay-400 ${
                isActive('/create-pool') ? 'text-gold-400' : 'text-silver-400 hover:text-gold-400'
              }`}
            >
              Create Pool
            </Link>
            <div className="flex items-center gap-3 animate-fade-left animate-fast animate-delay-500">
              {publicKey && balance !== null && (
                <div className="flex items-center gap-2 bg-dark-800 px-3 py-2 rounded-lg border border-dark-700">
                  <span className="text-gold-400 font-medium">{balance.toFixed(4)}</span>
                  <span className="text-silver-400 text-sm">SOL</span>
                </div>
              )}

              {/* Not connected - show connect button */}
              {!publicKey && (
                <button
                  onClick={handleConnectClick}
                  disabled={connecting}
                  className="flex items-center gap-2 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 disabled:from-gray-600 disabled:to-gray-700 text-black font-medium px-4 py-2 rounded-lg transition shadow-lg shadow-gold-500/20"
                >
                  {connecting ? 'Connecting...' : 'Connect Wallet'}
                </button>
              )}

              {/* Connected - show wallet info with dropdown */}
              {publicKey && (
                <div className="relative">
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="flex items-center gap-2 bg-dark-800 hover:bg-dark-700 border border-dark-600 text-white font-medium px-4 py-2 rounded-lg transition"
                  >
                    {wallet && (
                      <img
                        src={wallet.adapter.icon}
                        alt={wallet.adapter.name}
                        className="w-5 h-5 rounded"
                      />
                    )}
                    <span>{shortenAddress(publicKey.toBase58())}</span>
                    <svg
                      className={`w-4 h-4 text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Dropdown menu */}
                  {showDropdown && (
                    <>
                      {/* Backdrop to close dropdown */}
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowDropdown(false)}
                      />
                      <div className="absolute right-0 mt-2 w-48 bg-dark-800 border border-dark-600 rounded-xl shadow-xl z-50 overflow-hidden">
                        <button
                          onClick={handleDisconnect}
                          className="w-full flex items-center gap-3 px-4 py-3 text-left text-red-400 hover:bg-dark-700 hover:text-red-300 transition"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                          </svg>
                          Disconnect
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </nav>

          {/* Mobile: wallet + hamburger */}
          <div className="flex lg:hidden items-center gap-3">
            {/* Mobile balance (compact) */}
            {publicKey && balance !== null && (
              <div className="hidden sm:flex items-center gap-1 bg-dark-800 px-2 py-1.5 rounded-lg border border-dark-700">
                <span className="text-gold-400 font-medium text-sm">{balance.toFixed(2)}</span>
                <span className="text-silver-400 text-xs">SOL</span>
              </div>
            )}

            {/* Mobile connect/wallet button */}
            {!publicKey ? (
              <button
                onClick={handleConnectClick}
                disabled={connecting}
                className="flex items-center gap-1 bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-400 hover:to-gold-500 disabled:from-gray-600 disabled:to-gray-700 text-black font-medium px-3 py-2 rounded-lg transition shadow-lg shadow-gold-500/20 text-sm"
              >
                {connecting ? '...' : 'Connect'}
              </button>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="flex items-center gap-1.5 bg-dark-800 hover:bg-dark-700 border border-dark-600 text-white font-medium px-2.5 py-2 rounded-lg transition"
                >
                  {wallet && (
                    <img
                      src={wallet.adapter.icon}
                      alt={wallet.adapter.name}
                      className="w-5 h-5 rounded"
                    />
                  )}
                  <span className="text-sm">{shortenAddress(publicKey.toBase58())}</span>
                  <svg
                    className={`w-3.5 h-3.5 text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Mobile dropdown menu */}
                {showDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowDropdown(false)}
                    />
                    <div className="absolute right-0 mt-2 w-44 bg-dark-800 border border-dark-600 rounded-xl shadow-xl z-50 overflow-hidden">
                      <button
                        onClick={handleDisconnect}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left text-red-400 hover:bg-dark-700 hover:text-red-300 transition"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        Disconnect
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Hamburger menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-silver-400 hover:text-white transition"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation menu */}
        {mobileMenuOpen && (
          <nav className="lg:hidden mt-4 pt-4 border-t border-dark-700">
            <div className="flex flex-col gap-2">
              <Link
                to="/"
                className={`px-4 py-3 rounded-lg text-sm font-medium transition ${
                  isActive('/') ? 'bg-dark-700 text-gold-400' : 'text-silver-400 hover:bg-dark-800 hover:text-gold-400'
                }`}
              >
                Pools
              </Link>
              <Link
                to="/swap"
                className={`px-4 py-3 rounded-lg text-sm font-medium transition ${
                  isActive('/swap') ? 'bg-dark-700 text-gold-400' : 'text-silver-400 hover:bg-dark-800 hover:text-gold-400'
                }`}
              >
                Swap
              </Link>
              <Link
                to="/liquidity"
                className={`px-4 py-3 rounded-lg text-sm font-medium transition ${
                  isActive('/liquidity') ? 'bg-dark-700 text-gold-400' : 'text-silver-400 hover:bg-dark-800 hover:text-gold-400'
                }`}
              >
                Liquidity
              </Link>
              <Link
                to="/create-pool"
                className={`px-4 py-3 rounded-lg text-sm font-medium transition ${
                  isActive('/create-pool') ? 'bg-dark-700 text-gold-400' : 'text-silver-400 hover:bg-dark-800 hover:text-gold-400'
                }`}
              >
                Create Pool
              </Link>
            </div>
            {/* Mobile network badge */}
            <div className="mt-4 pt-4 border-t border-dark-700 sm:hidden">
              <span className="text-xs bg-green-600/20 text-green-400 px-2 py-1 rounded border border-green-600/30">
                {config.network}
              </span>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};
