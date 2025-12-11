/**
 * Fund Chess Betting Contract - Secure Method
 * ============================================
 * This script allows you to fund the contract using Polkadot.js Extension
 * WITHOUT exposing your private key. The extension handles signing.
 */

import { GearApi } from '@gear-js/api';
import { web3FromSource, web3Enable, web3Accounts } from '@polkadot/extension-dapp';

// Configuration
const VARA_TESTNET_RPC = 'wss://testnet.vara.network';
const CONTRACT_ADDRESS = 'YOUR_DEPLOYED_CONTRACT_ADDRESS'; // Replace with actual contract address
const FUNDING_AMOUNT = '500000000000000'; // 500 TVARA in base units (500 * 10^12)

/**
 * Fund contract using browser wallet extension
 */
export const fundContractWithExtension = async () => {
    try {
        console.log('🔗 Connecting to Vara Network...');

        // Connect to Vara Network
        const api = await GearApi.create({
            providerAddress: VARA_TESTNET_RPC,
        });

        console.log('✅ Connected to Vara Network');

        // Enable Polkadot.js extension
        console.log('🔌 Requesting wallet extension access...');
        const extensions = await web3Enable('Chess Game - Fund Contract');

        if (extensions.length === 0) {
            throw new Error('❌ No wallet extension found. Please install Polkadot.js Extension.');
        }

        console.log('✅ Wallet extension connected');

        // Get all accounts from extension
        const accounts = await web3Accounts();

        if (accounts.length === 0) {
            throw new Error('❌ No accounts found in wallet extension.');
        }

        console.log(`📋 Found ${accounts.length} account(s):`);
        accounts.forEach((account, index) => {
            console.log(`  ${index + 1}. ${account.address} (${account.meta.name})`);
        });

        // Use the first account (or allow user to select)
        const selectedAccount = accounts[0];
        console.log(`\n🎯 Using account: ${selectedAccount.address}`);

        // Get the injector for signing
        const injector = await web3FromSource(selectedAccount.meta.source);

        // Send DepositFunds message to contract
        console.log('\n💰 Preparing to fund contract...');
        console.log(`   Contract: ${CONTRACT_ADDRESS}`);
        console.log(`   Amount: ${parseFloat(FUNDING_AMOUNT) / 1e12} TVARA`);

        // Create the DepositFunds action
        const depositAction = {
            DepositFunds: null
        };

        // Send message to contract
        const transaction = await api.message.send({
            destination: CONTRACT_ADDRESS,
            payload: depositAction,
            gasLimit: 100_000_000_000, // Adjust as needed
            value: FUNDING_AMOUNT, // Amount to send
        }, selectedAccount.meta);

        // Sign and send transaction using extension
        console.log('✍️  Please sign the transaction in your wallet extension...');

        const { msgId, blockHash, txHash } = await transaction.signAndSend(
            selectedAccount.address,
            { signer: injector.signer },
            ({ status, events }) => {
                console.log(`📡 Transaction status: ${status.type}`);

                if (status.isInBlock) {
                    console.log(`✅ Transaction included in block: ${status.asInBlock.toString()}`);
                }

                if (status.isFinalized) {
                    console.log(`🎉 Transaction finalized in block: ${status.asFinalized.toString()}`);

                    // Check for events
                    events.forEach(({ event }) => {
                        console.log(`\t${event.section}.${event.method}`);
                    });
                }
            }
        );

        console.log(`\n📬 Message ID: ${msgId}`);
        console.log(`🔗 Block Hash: ${blockHash}`);
        console.log(`📝 Transaction Hash: ${txHash}`);

        console.log('\n✅ Contract funded successfully!');

        // Disconnect
        await api.disconnect();

        return {
            success: true,
            msgId,
            blockHash,
            txHash
        };

    } catch (error) {
        console.error('❌ Error funding contract:', error);
        throw error;
    }
};

/**
 * Check contract balance
 */
export const checkContractBalance = async (contractAddress) => {
    try {
        const api = await GearApi.create({
            providerAddress: VARA_TESTNET_RPC,
        });

        // Query contract state
        const state = await api.programState.read({
            programId: contractAddress,
        });

        console.log('📊 Contract State:', state);

        await api.disconnect();
        return state;

    } catch (error) {
        console.error('❌ Error checking contract balance:', error);
        throw error;
    }
};

/**
 * Browser-friendly wrapper function
 * Call this from your UI
 */
export const fundContract = async (contractAddress, amount) => {
    try {
        // Validate inputs
        if (!contractAddress) {
            throw new Error('Contract address is required');
        }

        if (!amount || amount <= 0) {
            throw new Error('Valid amount is required');
        }

        // Convert amount to base units (TVARA has 12 decimals)
        const amountInBaseUnits = (parseFloat(amount) * 1e12).toString();

        console.log(`💰 Funding contract with ${amount} TVARA...`);

        // Connect to API
        const api = await GearApi.create({
            providerAddress: VARA_TESTNET_RPC,
        });

        // Enable wallet extension
        const extensions = await web3Enable('Chess Game');
        if (extensions.length === 0) {
            throw new Error('No wallet extension found');
        }

        // Get accounts
        const accounts = await web3Accounts();
        if (accounts.length === 0) {
            throw new Error('No accounts found');
        }

        const account = accounts[0];
        const injector = await web3FromSource(account.meta.source);

        // Create DepositFunds message
        const message = {
            destination: contractAddress,
            payload: { DepositFunds: null },
            gasLimit: 100_000_000_000,
            value: amountInBaseUnits,
        };

        // Send and sign transaction
        const tx = api.message.send(message, account.meta);

        return new Promise((resolve, reject) => {
            tx.signAndSend(
                account.address,
                { signer: injector.signer },
                ({ status, events }) => {
                    if (status.isFinalized) {
                        console.log('✅ Transaction finalized');

                        // Look for success event
                        const success = events.some(({ event }) =>
                            event.method === 'MessageQueued'
                        );

                        if (success) {
                            resolve({
                                success: true,
                                blockHash: status.asFinalized.toString()
                            });
                        } else {
                            reject(new Error('Transaction failed'));
                        }

                        api.disconnect();
                    }
                }
            ).catch(reject);
        });

    } catch (error) {
        console.error('Error funding contract:', error);
        throw error;
    }
};
