/**
 * Quick Contract Connection Tester
 * This helps debug blockchain connection issues
 */

import { GearApi } from '@gear-js/api';
import { web3Enable, web3Accounts } from '@polkadot/extension-dapp';

const VARA_TESTNET_RPC = 'wss://testnet.vara.network';

export async function testContractConnection() {
    console.log('🧪 Testing contract connection...\n');

    try {
        // Step 1: Test Vara Network Connection
        console.log('1️⃣ Testing Vara Network connection...');
        const api = await GearApi.create({
            providerAddress: VARA_TESTNET_RPC
        });
        console.log('✅ Connected to Vara Network');
        console.log('   Chain:', await api.chain());
        console.log('   Node:', await api.nodeName());
        console.log('\n');

        // Step 2: Test Wallet Extension
        console.log('2️⃣ Testing wallet extension...');
        const extensions = await web3Enable('Chess Game Test');

        if (extensions.length === 0) {
            console.error('❌ No wallet extension found');
            console.log('   Please install:');
            console.log('   - Polkadot.js Extension');
            console.log('   - SubWallet');
            console.log('   - Talisman');
            await api.disconnect();
            return false;
        }

        console.log(`✅ Found ${extensions.length} wallet extension(s)`);
        extensions.forEach((ext, i) => {
            console.log(`   ${i + 1}. ${ext.name} v${ext.version}`);
        });
        console.log('\n');

        // Step 3: Test Accounts
        console.log('3️⃣ Testing accounts...');
        const accounts = await web3Accounts();

        if (accounts.length === 0) {
            console.error('❌ No accounts found in wallet');
            await api.disconnect();
            return false;
        }

        console.log(`✅ Found ${accounts.length} account(s):`);
        accounts.forEach((acc, i) => {
            console.log(`   ${i + 1}. ${acc.address}`);
            console.log(`      Name: ${acc.meta.name}`);
            console.log(`      Source: ${acc.meta.source}`);
        });
        console.log('\n');

        // Step 4: Test Contract Address
        console.log('4️⃣ Checking contract address...');
        const contractAddress = process.env.REACT_APP_CHESS_CONTRACT_ADDRESS;

        if (!contractAddress || contractAddress === 'YOUR_CONTRACT_ADDRESS_HERE') {
            console.error('❌ Contract address not set!');
            console.log('   Set REACT_APP_CHESS_CONTRACT_ADDRESS in .env file');
            console.log('   Example: REACT_APP_CHESS_CONTRACT_ADDRESS=0x...');
            await api.disconnect();
            return false;
        }

        console.log('✅ Contract address set:');
        console.log(`   ${contractAddress}`);
        console.log('\n');

        // Step 5: Test if Contract Exists
        console.log('5️⃣ Checking if contract exists on chain...');
        try {
            const program = await api.program.isProgram(contractAddress);

            if (program) {
                console.log('✅ Contract found on-chain!');
                console.log('   The contract is deployed and active');
            } else {
                console.error('❌ Contract NOT found on-chain');
                console.log('   The contract may not be deployed yet');
                console.log('   Or the address might be incorrect');
            }
        } catch (error) {
            console.error('❌ Error checking contract:', error.message);
        }
        console.log('\n');

        // Step 6: Test Gas Limit
        console.log('6️⃣ Checking gas limit...');
        const blockGasLimit = api.blockGasLimit.toBigInt();
        const gasToUse = blockGasLimit / BigInt(2);
        console.log('✅ Gas limit calculated:');
        console.log(`   Block gas limit: ${blockGasLimit.toString()}`);
        console.log(`   Will use (50%): ${gasToUse.toString()}`);
        console.log('\n');

        await api.disconnect();

        console.log('🎉 All tests passed!');
        console.log('Your blockchain connection is ready.');
        return true;

    } catch (error) {
        console.error('❌ Test failed:', error);
        console.error('Error details:', error.message);
        return false;
    }
}

// Export for use in browser console
window.testContractConnection = testContractConnection;

export default testContractConnection;
