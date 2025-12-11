#!/usr/bin/env node

/**
 * Chess Betting Contract Deployment Script
 * ==========================================
 * Deploys the contract to Vara Network using a private key
 */

const { GearApi, GearKeyring } = require('@gear-js/api');
const { readFileSync } = require('fs');
const { join } = require('path');
require('dotenv').config();

// Configuration
const VARA_TESTNET_RPC = 'wss://testnet.vara.network';
const VARA_MAINNET_RPC = 'wss://rpc.vara.network';
const INITIAL_FUND_AMOUNT = 500; // TVARA

/**
 * Convert TVARA to base units
 */
function tvaraToUnits(tvara) {
    return BigInt(Math.floor(tvara * 1e12));
}

/**
 * Deploy the contract
 */
async function deployContract() {
    console.log('🚀 Chess Betting Contract Deployment\n');
    console.log('='.repeat(50));

    // Validate environment
    const privateKey = process.env.WALLET_PRIVATE_KEY;
    const network = process.env.NETWORK || 'testnet';

    if (!privateKey) {
        console.error('❌ ERROR: WALLET_PRIVATE_KEY not found in .env file');
        console.log('\nPlease create a .env file with:');
        console.log('WALLET_PRIVATE_KEY=your_private_key_here');
        console.log('NETWORK=testnet  # or mainnet');
        process.exit(1);
    }

    // Determine RPC endpoint
    const rpc = network === 'mainnet' ? VARA_MAINNET_RPC : VARA_TESTNET_RPC;
    console.log(`📡 Network: ${network}`);
    console.log(`🔗 RPC: ${rpc}\n`);

    try {
        // Connect to Vara Network
        console.log('🔌 Connecting to Vara Network...');
        const api = await GearApi.create({ providerAddress: rpc });
        console.log('✅ Connected!\n');

        // Create account from private key
        console.log('🔑 Loading wallet...');
        let account;

        // Handle different private key formats
        if (privateKey.startsWith('0x')) {
            // Hex format
            account = await GearKeyring.fromSeed(privateKey);
        } else {
            // Mnemonic format
            account = await GearKeyring.fromMnemonic(privateKey);
        }

        const address = account.address;
        console.log(`✅ Wallet loaded: ${address}\n`);

        // Check balance
        console.log('💰 Checking wallet balance...');
        const accountInfo = await api.query.system.account(address);
        const balance = accountInfo.data.free;
        const balanceInTvara = Number(balance.toString()) / 1e12;

        console.log(`   Balance: ${balanceInTvara.toFixed(4)} TVARA`);

        const requiredAmount = INITIAL_FUND_AMOUNT + 5; // +5 for gas
        if (balanceInTvara < requiredAmount) {
            console.error(`\n❌ ERROR: Insufficient balance!`);
            console.error(`   Required: ${requiredAmount} TVARA (${INITIAL_FUND_AMOUNT} for contract + 5 for gas)`);
            console.error(`   Available: ${balanceInTvara.toFixed(4)} TVARA`);
            console.error(`\n   Get testnet TVARA from: https://idea.gear-tech.io/account`);
            process.exit(1);
        }
        console.log(`✅ Sufficient balance\n`);

        // Read WASM file
        console.log('📂 Reading WASM file...');
        const wasmPath = join(__dirname, '../target/wasm32-unknown-unknown/release/chess_betting.opt.wasm');
        let code;

        try {
            code = readFileSync(wasmPath);
            console.log(`✅ WASM loaded (${(code.length / 1024).toFixed(2)} KB)\n`);
        } catch (error) {
            console.error('❌ ERROR: WASM file not found!');
            console.log('\nPlease build the contract first:');
            console.log('  cd contracts/chess-betting');
            console.log('  ./build.sh');
            process.exit(1);
        }

        // Calculate gas
        console.log('⛽ Calculating gas...');
        const gas = await api.program.calculateGas.initUpload(
            account.addressRaw,
            code,
            '0x', // Empty payload for init
            tvaraToUnits(INITIAL_FUND_AMOUNT),
            true
        );

        const gasLimit = gas.min_limit;
        console.log(`✅ Gas limit: ${gasLimit.toString()}\n`);

        // Upload program
        console.log('📤 Uploading contract to blockchain...');
        console.log(`   Initial funding: ${INITIAL_FUND_AMOUNT} TVARA`);

        const { programId, salt, extrinsic } = api.program.upload({
            code,
            gasLimit,
            value: tvaraToUnits(INITIAL_FUND_AMOUNT),
            initPayload: '0x', // Empty init payload
        });

        console.log(`\n🆔 Program ID: ${programId}`);
        console.log(`🧂 Salt: ${salt}\n`);

        // Sign and send transaction
        console.log('✍️  Signing and sending transaction...');

        return new Promise((resolve, reject) => {
            extrinsic.signAndSend(account, ({ events, status }) => {
                console.log(`   Status: ${status.type}`);

                if (status.isInBlock) {
                    console.log(`   In block: ${status.asInBlock.toHex()}`);
                }

                if (status.isFinalized) {
                    console.log(`   Finalized: ${status.asFinalized.toHex()}\n`);

                    let success = false;
                    events.forEach(({ event }) => {
                        const { method, section, data } = event;

                        if (method === 'ExtrinsicSuccess') {
                            success = true;
                        } else if (method === 'ExtrinsicFailed') {
                            console.error('❌ Transaction failed');
                            reject(new Error('Extrinsic failed'));
                        }

                        // Log all events
                        console.log(`   Event: ${section}.${method}`);
                    });

                    if (success) {
                        console.log('\n' + '='.repeat(50));
                        console.log('🎉 CONTRACT DEPLOYED SUCCESSFULLY!\n');
                        console.log('📋 Deployment Details:');
                        console.log('='.repeat(50));
                        console.log(`Contract Address: ${programId}`);
                        console.log(`Network:          ${network}`);
                        console.log(`Initial Fund:     ${INITIAL_FUND_AMOUNT} TVARA`);
                        console.log(`Deployer:         ${address}`);
                        console.log('='.repeat(50));
                        console.log('\n📝 Next Steps:\n');
                        console.log('1. Update this address in your frontend:');
                        console.log(`   File: src/utils/chess-betting-contract.js`);
                        console.log(`   Change: CONTRACT_ADDRESS = '${programId}'`);
                        console.log('\n2. View contract on Gear Idea:');
                        console.log(`   https://idea.gear-tech.io/programs/${programId}?node=${rpc}`);
                        console.log('\n3. Save this address:');
                        console.log(`   echo "CONTRACT_ADDRESS=${programId}" >> .env`);
                        console.log('\n✅ Deployment complete!\n');

                        resolve(programId);
                    }
                }
            }).catch((error) => {
                console.error('\n❌ Transaction error:', error.message);
                reject(error);
            });
        });

    } catch (error) {
        console.error('\n❌ Deployment failed:', error.message);
        console.error('\nFull error:', error);
        process.exit(1);
    }
}

// Run deployment
deployContract()
    .then(() => {
        console.log('👋 Exiting...');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Fatal error:', error);
        process.exit(1);
    });
