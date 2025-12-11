/**
 * Vara Network Balance Utilities
 * ==============================
 * Fetch account balances using @gear-js/api
 */

import { GearApi } from '@gear-js/api';

// Vara Network RPC endpoints
const VARA_TESTNET_RPC = 'wss://testnet.vara.network';
const VARA_MAINNET_RPC = 'wss://rpc.vara.network';

let api = null;

/**
 * Initialize Gear API connection
 */
export const initGearApi = async (isTestnet = true) => {
    try {
        if (api) {
            return api;
        }

        const rpc = isTestnet ? VARA_TESTNET_RPC : VARA_MAINNET_RPC;
        console.log(`🔗 Connecting to Vara Network: ${rpc}`);

        api = await GearApi.create({
            providerAddress: rpc,
        });

        console.log('✅ Connected to Vara Network');
        return api;
    } catch (error) {
        console.error('❌ Failed to connect to Vara Network:', error);
        throw error;
    }
};

/**
 * Get account balance
 * @param {string} address - The account address
 * @param {boolean} isTestnet - Whether to use testnet or mainnet
 * @returns {Object} Balance information
 */
export const getAccountBalance = async (address, isTestnet = true) => {
    try {
        if (!address) {
            throw new Error('Address is required');
        }

        const gearApi = await initGearApi(isTestnet);

        // Get full account info from chain
        // This returns: { data: { free, reserved, frozen }, nonce, ... }
        const accountInfo = await gearApi.query.system.account(address);

        console.log('🔍 Raw account info:', accountInfo);
        console.log('🔍 Account data:', accountInfo.data);

        // Extract balance data
        const balanceData = accountInfo.data;

        // Convert balance from base units to VARA/TVARA
        // Vara uses 12 decimal places
        const decimals = 12;
        const divisor = Math.pow(10, decimals);

        // Convert BigNumber values to regular numbers
        const freeBalance = Number(balanceData.free.toString()) / divisor;
        const reservedBalance = Number(balanceData.reserved.toString()) / divisor;
        const totalBalance = freeBalance + reservedBalance;

        console.log(`💰 Balance for ${address}:`, {
            free: freeBalance,
            reserved: reservedBalance,
            total: totalBalance
        });

        return {
            free: freeBalance.toFixed(4),
            reserved: reservedBalance.toFixed(4),
            total: totalBalance.toFixed(4),
            symbol: isTestnet ? 'TVARA' : 'VARA',
            raw: {
                free: balanceData.free.toString(),
                reserved: balanceData.reserved.toString(),
                total: (freeBalance + reservedBalance).toString(),
            }
        };
    } catch (error) {
        console.error('❌ Error fetching balance:', error);
        throw error;
    }
};

/**
 * Format balance for display
 * @param {number|string} balance - Balance to format
 * @param {string} symbol - Token symbol (VARA/TVARA)
 * @returns {string} Formatted balance string
 */
export const formatBalance = (balance, symbol = 'TVARA') => {
    const numBalance = typeof balance === 'string' ? parseFloat(balance) : balance;

    if (isNaN(numBalance)) {
        return `0 ${symbol}`;
    }

    // Format with commas for large numbers
    const formatted = numBalance.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 4
    });

    return `${formatted} ${symbol}`;
};

/**
 * Subscribe to balance updates
 * @param {string} address - Account address
 * @param {Function} callback - Callback function to receive balance updates
 * @param {boolean} isTestnet - Whether to use testnet or mainnet
 * @returns {Function} Unsubscribe function
 */
export const subscribeToBalance = async (address, callback, isTestnet = true) => {
    try {
        const gearApi = await initGearApi(isTestnet);

        // Subscribe to account changes using the standard Polkadot.js method
        const unsubscribe = await gearApi.query.system.account(
            address,
            (accountInfo) => {
                const balanceData = accountInfo.data;
                const decimals = 12;
                const divisor = Math.pow(10, decimals);

                const freeBalance = Number(balanceData.free.toString()) / divisor;
                const reservedBalance = Number(balanceData.reserved.toString()) / divisor;
                const totalBalance = freeBalance + reservedBalance;

                callback({
                    free: freeBalance.toFixed(4),
                    reserved: reservedBalance.toFixed(4),
                    total: totalBalance.toFixed(4),
                    symbol: isTestnet ? 'TVARA' : 'VARA',
                });
            }
        );

        return unsubscribe;
    } catch (error) {
        console.error('❌ Error subscribing to balance:', error);
        throw error;
    }
};

/**
 * Disconnect API connection
 */
export const disconnectApi = async () => {
    if (api) {
        await api.disconnect();
        api = null;
        console.log('🔌 Disconnected from Vara Network');
    }
};

export { VARA_TESTNET_RPC, VARA_MAINNET_RPC };
