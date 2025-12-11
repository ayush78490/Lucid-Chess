import React, { createContext, useState, useEffect, useContext } from 'react';
import {
    connectWallet,
    getCurrentWalletConnected,
    checkWalletInstalled,
    formatAddress,
    selectAccount as utilsSelectAccount,
    disconnectWallet as utilsDisconnectWallet
} from '../utils/vara-wallet';
import { getAccountBalance, formatBalance as formatBalanceUtil } from '../utils/vara-balance';

const WalletContext = createContext();

export const useWallet = () => useContext(WalletContext);

export const WalletProvider = ({ children }) => {
    const [wallet, setWallet] = useState('');
    const [accounts, setAccounts] = useState([]);
    const [status, setStatus] = useState('');
    const [isConnected, setIsConnected] = useState(false);
    const [walletInstalled, setWalletInstalled] = useState(false);
    const [installedWallets, setInstalledWallets] = useState([]);
    const [loading, setLoading] = useState(false);
    const [balance, setBalance] = useState(null);
    const [balanceLoading, setBalanceLoading] = useState(false);

    useEffect(() => {
        const checkWallet = async () => {
            const { installed, wallets } = checkWalletInstalled();
            setWalletInstalled(installed);
            setInstalledWallets(wallets);

            if (installed) {
                const result = await getCurrentWalletConnected();
                if (result.connected) {
                    setWallet(result.address);
                    setAccounts(result.accounts || []);
                    setStatus(result.status);
                    setIsConnected(true);
                }
            }
        };

        checkWallet();
    }, []);

    // Fetch balance when wallet is connected
    useEffect(() => {
        const fetchBalance = async () => {
            if (wallet && isConnected) {
                setBalanceLoading(true);
                try {
                    const balanceData = await getAccountBalance(wallet, true); // true = testnet
                    setBalance(balanceData);
                } catch (error) {
                    console.error('Error fetching balance:', error);
                    setBalance(null);
                } finally {
                    setBalanceLoading(false);
                }
            } else {
                setBalance(null);
            }
        };

        fetchBalance();
    }, [wallet, isConnected]);

    const connect = async () => {
        setLoading(true);
        try {
            const result = await connectWallet();
            if (result.success) {
                setWallet(result.address);
                setAccounts(result.accounts);
                setStatus(result.status);
                setIsConnected(true);
                return true;
            } else {
                setStatus(result.status);
                return false;
            }
        } catch (error) {
            console.error("Connection error:", error);
            setStatus("Error: " + error.message);
            return false;
        } finally {
            setLoading(false);
        }
    };

    const disconnect = () => {
        utilsDisconnectWallet();
        setWallet('');
        setAccounts([]);
        setIsConnected(false);
        setStatus('Disconnected');
    };

    const selectAccount = (address) => {
        const account = utilsSelectAccount(address);
        if (account) {
            setWallet(account.address);
        }
    };

    const value = {
        wallet,
        accounts,
        status,
        isConnected,
        walletInstalled,
        installedWallets,
        loading,
        balance,
        balanceLoading,
        connect,
        disconnect,
        selectAccount,
        formatAddress,
        formatBalance: formatBalanceUtil
    };

    return (
        <WalletContext.Provider value={value}>
            {children}
        </WalletContext.Provider>
    );
};
