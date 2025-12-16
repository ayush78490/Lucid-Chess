#!/usr/bin/env node

/**
 * Check Smart Contract Balance on Vara Network
 * 
 * This script checks the TVARA balance of your deployed chess betting contract
 */

const { GearApi } = require('@gear-js/api');

// Vara Testnet RPC endpoint
const VARA_TESTNET_RPC = 'wss://testnet.vara.network';

// Your contract address - Update this after deployment
const CONTRACT_ADDRESS = process.env.REACT_APP_CHESS_CONTRACT_ADDRESS || 'YOUR_CONTRACT_ADDRESS_HERE';

async function checkContractBalance() {
    try {
        console.log('📡 Connecting to Vara Network...');

        // Connect to Vara Network
        const api = await GearApi.create({
            providerAddress: VARA_TESTNET_RPC
        });

        console.log('✅ Connected to Vara Testnet\n');

        // Get contract address from command line or environment variable
        const contractAddress = process.argv[2] || CONTRACT_ADDRESS;

        // Validate contract address
        if (!contractAddress || contractAddress === 'YOUR_CONTRACT_ADDRESS_HERE') {
            console.error('❌ Error: Contract address not set!');
            console.log('\nPlease either:');
            console.log('1. Set REACT_APP_CHESS_CONTRACT_ADDRESS in your .env file, or');
            console.log('2. Pass the address as an argument: node check-contract-balance.js 0x...\n');
            await api.disconnect();
            process.exit(1);
        }

        console.log('🎮 Chess Betting Contract');
        console.log('━'.repeat(60));
        console.log(`📍 Address: ${contractAddress}\n`);

        // Get account information
        const accountInfo = await api.balance.findOut(contractAddress);

        // Convert balance from units to TVARA (12 decimals)
        const balanceInUnits = accountInfo.toString();
        const balanceInTVARA = parseFloat(balanceInUnits) / Math.pow(10, 12);

        console.log('💰 Balance Information:');
        console.log('━'.repeat(60));
        console.log(`   Total Balance: ${balanceInTVARA.toFixed(4)} TVARA`);
        console.log(`   Raw Balance:   ${balanceInUnits} units`);
        console.log('');

        // Additional balance breakdown if available
        const account = await api.query.system.account(contractAddress);
        const accountData = account.data.toJSON();

        if (accountData) {
            const free = parseFloat(accountData.free) / Math.pow(10, 12);
            const reserved = parseFloat(accountData.reserved) / Math.pow(10, 12);

            console.log('💎 Detailed Breakdown:');
            console.log('━'.repeat(60));
            console.log(`   Free:     ${free.toFixed(4)} TVARA`);
            console.log(`   Reserved: ${reserved.toFixed(4)} TVARA`);
            console.log('');
        }

        // Check if contract has enough for operations
        const minimumBalance = 0.1; // Minimum recommended balance
        if (balanceInTVARA < minimumBalance) {
            console.log('⚠️  Warning: Contract balance is low!');
            console.log(`   Recommended minimum: ${minimumBalance} TVARA`);
            console.log('');
        } else {
            console.log('✅ Contract has sufficient balance for operations');
            console.log('');
        }

        // Check contract state (if it's active)
        try {
            const program = await api.query.gearProgram.programById(contractAddress);
            if (program.isSome) {
                console.log('📋 Contract Status: Active ✅');
            } else {
                console.log('📋 Contract Status: Not found or terminated ❌');
            }
        } catch (e) {
            console.log('📋 Contract Status: Unable to verify');
        }

        console.log('');
        console.log('━'.repeat(60));

        // Disconnect
        await api.disconnect();
        console.log('\n✅ Done!');

    } catch (error) {
        console.error('\n❌ Error checking contract balance:');
        console.error(error.message);

        if (error.message.includes('Invalid address')) {
            console.log('\n💡 Tip: Make sure the contract address is correct and in the right format');
        }

        process.exit(1);
    }
}

// Run the script
checkContractBalance();
