import { FC, ReactNode, useEffect, useMemo } from 'react';
import { ConnectionProvider, WalletProvider as SolanaWalletProvider, useWallet } from '@solana/wallet-adapter-react';
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
} from '@solana/wallet-adapter-wallets';
import { config } from '../config/env';
import { useAppDispatch } from '../store/hooks';
import { setWallet, disconnectWallet } from '../store/walletSlice';
import { FilteredWalletModalProvider } from './FilteredWalletModal';

import '@solana/wallet-adapter-react-ui/styles.css';

interface Props {
  children: ReactNode;
}

const WalletSync: FC<{ children: ReactNode }> = ({ children }) => {
  const { publicKey } = useWallet();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (publicKey) {
      dispatch(setWallet(publicKey));
    } else {
      dispatch(disconnectWallet());
    }
  }, [publicKey, dispatch]);

  return <>{children}</>;
};

export const WalletProvider: FC<Props> = ({ children }) => {
  const endpoint = config.rpcUrl;

  // Only include Solana-native wallets to prevent confusion
  // DO NOT include MetaMask or other EVM wallets
  // Note: The Standard Wallet API may auto-detect other wallets,
  // but our FilteredWalletModal will filter them out
  const wallets = useMemo(
    () => [
      new PhantomWalletAdapter(),
      new SolflareWalletAdapter(),
    ],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint}>
      <SolanaWalletProvider
        wallets={wallets}
        autoConnect={false}
        onError={(error) => console.error('Wallet error:', error)}
      >
        <FilteredWalletModalProvider>
          <WalletSync>
            {children}
          </WalletSync>
        </FilteredWalletModalProvider>
      </SolanaWalletProvider>
    </ConnectionProvider>
  );
};
