// Quick Reference: Fund Contract Without Private Key
// ==================================================

/**
 * 🎯 QUICK START - Choose Your Method:
 */

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// METHOD 1: JavaScript/React (RECOMMENDED)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

import { fundContract } from './utils/fund-contract';

// One-liner to fund the contract
await fundContract('0xYOUR_CONTRACT_ADDRESS', 500);


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// METHOD 2: Bash Script
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Run from terminal:
// ./contracts/chess-betting/fund-contract.sh


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// METHOD 3: Vara Idea Portal (NO CODE)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// 1. Visit: https://idea.gear-tech.io/
// 2. Connect wallet
// 3. Find your contract
// 4. Send message: {"DepositFunds": null}
// 5. Value: 500000000000000 (500 TVARA)


/**
 * 🔐 SECURITY PRINCIPLES
 */

// ✅ DO THIS:
const goodExample = async () => {
    // Use Polkadot.js Extension
    const extensions = await web3Enable('My App');
    const accounts = await web3Accounts();
    const injector = await web3FromSource(accounts[0].meta.source);

    // Sign with extension
    await tx.signAndSend(address, { signer: injector.signer });
};

// ❌ NEVER DO THIS:
const badExample = {
    privateKey: '0x1234...', // NEVER HARDCODE
    seed: 'word1 word2 ...', // NEVER IN CODE
};


/**
 * 💰 FUNDING AMOUNTS
 */

const FUNDING_GUIDE = {
    // Game difficulty levels and their costs
    'AI Monkey': '10 TVARA',
    'Beginner': '30 TVARA',
    'Intermediate': '50 TVARA',
    'Advanced': '80 TVARA',

    // Recommended initial funding
    'recommended': '500 TVARA', // Supports ~6 Advanced games

    // In base units (for API calls)
    'baseUnits': {
        '10 TVARA': '10000000000000',
        '500 TVARA': '500000000000000',
        '1000 TVARA': '1000000000000000',
    }
};


/**
 * 📚 USEFUL CODE SNIPPETS
 */

// Check contract balance
const checkBalance = async (contractAddress) => {
    const api = await GearApi.create({
        providerAddress: 'wss://testnet.vara.network'
    });

    const state = await api.programState.read({
        programId: contractAddress,
    });

    console.log('Balance:', state.contract_balance);
    await api.disconnect();
};

// Convert TVARA to base units
const toBaseUnits = (tvara) => {
    return (parseFloat(tvara) * 1e12).toString();
};

// Convert base units to TVARA
const fromBaseUnits = (baseUnits) => {
    return (parseFloat(baseUnits) / 1e12).toFixed(4);
};


/**
 * 🚨 TROUBLESHOOTING
 */

const COMMON_ERRORS = {
    'No wallet extension found': {
        solution: 'Install Polkadot.js Extension',
        link: 'https://polkadot.js.org/extension/'
    },

    'Insufficient balance': {
        solution: 'Get test tokens from Vara faucet',
        link: 'https://idea.gear-tech.io/'
    },

    'Transaction failed': {
        solution: 'Increase gas limit to 150000000000'
    },

    'Contract has insufficient funds': {
        solution: 'Fund contract with more TVARA'
    }
};


/**
 * 🎮 INTEGRATION EXAMPLES
 */

// Example 1: React Hook
import { useState } from 'react';
import { fundContract } from './utils/fund-contract';

const useFundContract = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fund = async (address, amount) => {
        try {
            setLoading(true);
            setError(null);
            await fundContract(address, amount);
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        } finally {
            setLoading(false);
        }
    };

    return { fund, loading, error };
};

// Example 2: Simple Button
const FundButton = ({ contractAddress }) => {
    const handleClick = async () => {
        try {
            await fundContract(contractAddress, 500);
            alert('✅ Success!');
        } catch (error) {
            alert('❌ ' + error.message);
        }
    };

    return <button onClick={handleClick}>Fund Contract</button>;
};


/**
 * 📞 HELPFUL LINKS
 */

export const RESOURCES = {
    // Documentation
    varaNetwork: 'https://wiki.vara.network/',
    gearJS: 'https://github.com/gear-tech/gear-js',

    // Tools
    ideaPortal: 'https://idea.gear-tech.io/',
    polkadotExtension: 'https://polkadot.js.org/extension/',

    // Testnet
    testnetRPC: 'wss://testnet.vara.network',
    mainnetRPC: 'wss://rpc.vara.network',

    // Local files
    fundingGuide: './contracts/chess-betting/FUNDING_GUIDE.md',
    fundUtility: './src/utils/fund-contract.js',
    reactComponent: './src/components/FundContractComponent.jsx',
    bashScript: './contracts/chess-betting/fund-contract.sh',
};


/**
 * ⚡ FASTEST METHOD
 */

// Copy-paste this into your browser console on any page with Polkadot.js Extension:
/*
(async () => {
    const { GearApi } = await import('https://cdn.jsdelivr.net/npm/@gear-js/api/+esm');
    const { web3Enable, web3Accounts, web3FromSource } = await import('https://cdn.jsdelivr.net/npm/@polkadot/extension-dapp/+esm');
    
    const api = await GearApi.create({ providerAddress: 'wss://testnet.vara.network' });
    const ext = await web3Enable('Fund');
    const accounts = await web3Accounts();
    const injector = await web3FromSource(accounts[0].meta.source);
    
    const tx = api.message.send({
        destination: 'YOUR_CONTRACT_ADDRESS',
        payload: { DepositFunds: null },
        gasLimit: 100000000000,
        value: '500000000000000'
    }, accounts[0].meta);
    
    await tx.signAndSend(accounts[0].address, { signer: injector.signer });
    console.log('✅ Done!');
})();
*/

export default {
    FUNDING_GUIDE,
    COMMON_ERRORS,
    RESOURCES,
    checkBalance,
    toBaseUnits,
    fromBaseUnits
};
