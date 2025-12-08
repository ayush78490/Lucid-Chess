/**
 * Vara Network Wallet Integration - Direct Extension API
 * ======================================================
 * Uses browser wallet extension directly (SubWallet/Talisman)
 * No heavy SDK - pure JavaScript
 */

import { APP_NAME, SUPPORTED_WALLETS, networkConfig } from './address';

// Store connected state
let connectedAccounts = [];
let selectedAccount = null;
let enabledExtensions = {};

/**
 * Check if wallet extension is installed
 */
export const checkWalletInstalled = () => {
    const installedWallets = [];
    
    if (typeof window !== 'undefined' && window.injectedWeb3) {
        if (window.injectedWeb3[SUPPORTED_WALLETS.SUBWALLET]) {
            installedWallets.push('SubWallet');
        }
        if (window.injectedWeb3[SUPPORTED_WALLETS.TALISMAN]) {
            installedWallets.push('Talisman');
        }
        if (window.injectedWeb3[SUPPORTED_WALLETS.POLKADOTJS]) {
            installedWallets.push('Polkadot.js');
        }
    }

    return {
        installed: installedWallets.length > 0,
        wallets: installedWallets
    };
};

/**
 * Connect to wallet
 */
export const connectWallet = async () => {
    try {
        console.log('🔗 Connecting to wallet...');
        
        const walletCheck = checkWalletInstalled();
        
        if (!walletCheck.installed) {
            return {
                success: false,
                address: "",
                accounts: [],
                status: "🦊 No wallet found! Please install SubWallet or Talisman.",
            };
        }

        const allAccounts = [];
        const walletKeys = Object.values(SUPPORTED_WALLETS);
        
        for (const walletKey of walletKeys) {
            if (window.injectedWeb3 && window.injectedWeb3[walletKey]) {
                try {
                    const extension = window.injectedWeb3[walletKey];
                    const enabled = await extension.enable(APP_NAME);
                    
                    if (enabled) {
                        enabledExtensions[walletKey] = enabled;
                        
                        if (enabled.accounts) {
                            const accounts = await enabled.accounts.get();
                            
                            accounts.forEach(acc => {
                                allAccounts.push({
                                    address: acc.address,
                                    name: acc.name || 'Account',
                                    meta: {
                                        name: acc.name || 'Account',
                                        source: walletKey
                                    },
                                    signer: enabled.signer
                                });
                            });
                        }
                    }
                } catch (err) {
                    console.warn(`Could not enable ${walletKey}:`, err.message);
                }
            }
        }

        if (allAccounts.length === 0) {
            return {
                success: false,
                address: "",
                accounts: [],
                status: "😥 No accounts found. Please create an account in your wallet.",
            };
        }

        connectedAccounts = allAccounts;
        selectedAccount = allAccounts[0];

        console.log('✅ Connected accounts:', allAccounts.length);

        return {
            success: true,
            address: allAccounts[0].address,
            accounts: allAccounts,
            wallets: walletCheck.wallets,
            status: `✅ Connected: ${allAccounts[0].name} (${formatAddress(allAccounts[0].address)})`,
        };

    } catch (error) {
        console.error("❌ Wallet connection error:", error);
        return {
            success: false,
            address: "",
            accounts: [],
            status: "❌ " + error.message,
        };
    }
};

/**
 * Get currently connected wallet
 */
export const getCurrentWalletConnected = async () => {
    if (connectedAccounts.length > 0 && selectedAccount) {
        return {
            connected: true,
            address: selectedAccount.address,
            account: selectedAccount,
            accounts: connectedAccounts,
            status: `✅ Connected: ${selectedAccount.name || formatAddress(selectedAccount.address)}`,
        };
    }

    const result = await connectWallet();
    
    if (result.success) {
        return {
            connected: true,
            address: result.address,
            account: connectedAccounts[0],
            accounts: result.accounts,
            status: result.status,
        };
    }

    return {
        connected: false,
        address: "",
        account: null,
        status: "🦊 Connect your wallet to play.",
    };
};

/**
 * Get all connected accounts
 */
export const getAccounts = () => connectedAccounts;

/**
 * Get selected account
 */
export const getSelectedAccount = () => selectedAccount;

/**
 * Select account
 */
export const selectAccount = (address) => {
    const account = connectedAccounts.find(acc => acc.address === address);
    if (account) {
        selectedAccount = account;
        return account;
    }
    return null;
};

/**
 * Get signer for address
 */
export const getSigner = async (address) => {
    const account = connectedAccounts.find(acc => acc.address === address);
    return account?.signer || null;
};

/**
 * Format address for display
 */
export const formatAddress = (address, chars = 6) => {
    if (!address) return "";
    if (address.length <= chars * 2) return address;
    return `${address.slice(0, chars)}...${address.slice(-chars)}`;
};

/**
 * Get wallet download links
 */
export const getWalletDownloadLinks = () => ({
    subwallet: {
        name: "SubWallet",
        chrome: "https://chrome.google.com/webstore/detail/subwallet-polkadot-wallet/onhogfjeacnfoofkfgppdlbmlmnplgbn",
        firefox: "https://addons.mozilla.org/en-US/firefox/addon/subwallet/",
        website: "https://www.subwallet.app/",
    },
    talisman: {
        name: "Talisman",
        chrome: "https://chrome.google.com/webstore/detail/talisman-polkadot-wallet/fijngjgcjhjmmpcmkeiomlglpeiijkld",
        firefox: "https://addons.mozilla.org/en-US/firefox/addon/talisman-wallet-extension/",
        website: "https://www.talisman.xyz/",
    },
});

/**
 * Disconnect wallet
 */
export const disconnectWallet = () => {
    connectedAccounts = [];
    selectedAccount = null;
    enabledExtensions = {};
    console.log('Wallet disconnected');
};

/**
 * Subscribe to account changes
 */
export const subscribeToAccountChanges = (callback) => {
    return async () => {
        const result = await connectWallet();
        if (result.success && callback) {
            callback(result.accounts);
        }
    };
};

export { networkConfig };
