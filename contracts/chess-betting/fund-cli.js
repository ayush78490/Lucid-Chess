#!/usr/bin/env node

/**
 * Fund Contract via CLI
 * Uses your wallet's private key to send 500 TVARA to the contract
 */

const { GearApi, GearKeyring } = require('@gear-js/api');
const readline = require('readline');

const CONTRACT_ADDRESS = '0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6';
const FUND_AMOUNT = 500; // TVARA
const RPC_ENDPOINT = 'wss://testnet.vara.network';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

function tvaraToUnits(tvara) {
    return BigInt(Math.floor(tvara * 1e12));
}

async function fundContract() {
    console.log('💰 Fund Chess Betting Contract via CLI\n');
    console.log('━━'.repeat(40));
    console.log(`📍 Contract: ${CONTRACT_ADDRESS}`);
    console.log(`💵 Amount: ${FUND_AMOUNT} TVARA\n`);

    try {
        // Get seed phrase or private key from user
        console.log('🔑 Enter your wallet credentials:');
        console.log('   You can use either:');
        console.log('   1. Mnemonic seed phrase (12 or 24 words)');
        console.log('   2. Private key (0x...)\n');

        const credential = await question('Enter your mnemonic or private key: ');

        if (!credential || credential.trim() === '') {
            throw new Error('No credential provided');
        }

        console.log('\n⏳ Connecting to Vara Network...');
        const api = await GearApi.create({ providerAddress: RPC_ENDPOINT });
        console.log('✅ Connected!\n');

        // Create account from credential
        console.log('🔐 Loading wallet...');
        let account;

        if (credential.trim().startsWith('0x')) {
            // Hex format private key
            account = await GearKeyring.fromSeed(credential.trim());
        } else {
            // Mnemonic format
            account = await GearKeyring.fromMnemonic(credential.trim());
        }

        const address = account.address;
        console.log(`✅ Wallet loaded: ${address}\n`);

        // Check balance
        console.log('💰 Checking your balance...');
        const { data: balance } = await api.balance.findOut(address);
        const balanceInTvara = (Number(balance.toString()) / 1e12).toFixed(2);
        console.log(`   Your balance: ${balanceInTvara} TVARA`);

        const required = FUND_AMOUNT + 1; // +1 for gas
        if (Number(balanceInTvara) < required) {
            throw new Error(`Insufficient balance! Need ${required} TVARA, have ${balanceInTvara} TVARA`);
        }
        console.log(`✅ Sufficient balance\n`);

        // Get current contract balance
        console.log('📊 Checking contract balance before...');
        const { data: contractBalanceBefore } = await api.balance.findOut(CONTRACT_ADDRESS);
        const contractBeforeTvara = (Number(contractBalanceBefore.toString()) / 1e12).toFixed(2);
        console.log(`   Contract balance: ${contractBeforeTvara} TVARA\n`);

        // Send transfer
        console.log('📤 Sending 500 TVARA to contract...');

        const transferExtrinsic = api.balance.transfer(
            CONTRACT_ADDRESS,
            tvaraToUnits(FUND_AMOUNT)
        );

        console.log('✍️  Signing and sending transaction...\n');

        // Sign and send
        await new Promise((resolve, reject) => {
            transferExtrinsic.signAndSend(account, ({ status, events }) => {
                console.log(`   Status: ${status.type}`);

                if (status.isInBlock) {
                    console.log(`   ✅ In block: ${status.asInBlock.toHex()}`);
                }

                if (status.isFinalized) {
                    console.log(`   ✅ Finalized: ${status.asFinalized.toHex()}\n`);

                    // Check for success
                    let success = false;
                    events.forEach(({ event }) => {
                        const { section, method, data } = event;
                        console.log(`   Event: ${section}.${method}`);

                        if (section === 'balances' && method === 'Transfer') {
                            success = true;
                        }

                        if (method === 'ExtrinsicFailed') {
                            reject(new Error('Transaction failed'));
                        }
                    });

                    if (success) {
                        resolve();
                    } else {
                        reject(new Error('Transfer event not found'));
                    }
                }
            }).catch(reject);
        });

        // Check new balance
        console.log('\n📊 Checking contract balance after...');
        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds

        const { data: contractBalanceAfter } = await api.balance.findOut(CONTRACT_ADDRESS);
        const contractAfterTvara = (Number(contractBalanceAfter.toString()) / 1e12).toFixed(2);
        console.log(`   Contract balance: ${contractAfterTvara} TVARA`);

        const increase = (contractAfterTvara - contractBeforeTvara).toFixed(2);
        console.log(`   Increase: +${increase} TVARA\n`);

        console.log('━━'.repeat(40));
        console.log('🎉 SUCCESS! Contract funded with 500 TVARA!');
        console.log('━━'.repeat(40));
        console.log('\n✅ Your chess betting contract is now ready!');
        console.log('   Players can now place bets and receive payouts.\n');

        await api.disconnect();
        rl.close();
        process.exit(0);

    } catch (error) {
        console.error('\n❌ Error:', error.message);
        console.error('\nFull error:', error);
        rl.close();
        process.exit(1);
    }
}

fundContract();
