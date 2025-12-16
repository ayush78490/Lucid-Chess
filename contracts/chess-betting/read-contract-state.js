#!/usr/bin/env node

/**
 * Read Chess Betting Contract State
 * This reads the internal contract state to see the tracked balance and statistics
 */

const { GearApi, getStateMetadata, getProgramMetadata } = require('@gear-js/api');
const { readFileSync, existsSync } = require('fs');
const path = require('path');

const PROGRAM_ID = '0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6';
const WS_ENDPOINT = 'wss://testnet.vara.network';

async function readContractState() {
    console.log('📖 Reading Contract State\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📍 Program ID: ${PROGRAM_ID}\n`);

    try {
        // Connect to Vara Network
        console.log('⏳ Connecting to Vara Network...');
        const api = await GearApi.create({ providerAddress: WS_ENDPOINT });
        console.log('✅ Connected!\n');

        // Get actual on-chain balance first
        console.log('💰 On-Chain Balance:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        const balance = await api.balance.findOut(PROGRAM_ID);
        const balanceStr = balance.toString();
        const balanceInVara = (BigInt(balanceStr) / BigInt(1e12)).toString();
        console.log(`   Actual balance: ${balanceInVara} TVARA (${balanceStr} units)\n`);

        // Try to read state using meta.wasm
        console.log('📊 Reading Internal Contract State:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        const metaWasmPath = path.join(__dirname, 'target', 'wasm32-unknown-unknown', 'release', 'chess_betting.meta.wasm');
        const altMetaPath = path.join(__dirname, 'chess_betting.meta.wasm');

        let metaPath = null;
        if (existsSync(metaWasmPath)) {
            metaPath = metaWasmPath;
        } else if (existsSync(altMetaPath)) {
            metaPath = altMetaPath;
        }

        if (!metaPath) {
            console.log('⚠️  Meta WASM file not found at:');
            console.log(`   ${metaWasmPath}`);
            console.log(`   ${altMetaPath}`);
            console.log('\n   To generate it, run:');
            console.log('   cargo build --release\n');

            // Try to read raw state without metadata
            console.log('   Attempting to read raw state...\n');
            try {
                const stateBytes = await api.programState.read({ programId: PROGRAM_ID });
                console.log('   Raw state (hex):', stateBytes.toHex());
                console.log('   Raw state (length):', stateBytes.length, 'bytes');
            } catch (rawError) {
                console.log('   Could not read raw state:', rawError.message);
            }

        } else {
            console.log(`✅ Found meta.wasm at: ${metaPath}\n`);

            try {
                const metaWasm = readFileSync(metaPath);

                // Read state
                const state = await api.programState.read(
                    { programId: PROGRAM_ID },
                    metaWasm
                );

                console.log('📋 Contract State:');
                console.log(JSON.stringify(state.toHuman ? state.toHuman() : state, null, 2));

                // If state is our ChessBetting struct, show specific fields
                if (state.toJSON) {
                    const stateJSON = state.toJSON();
                    console.log('\n📊 Parsed State:');
                    console.log(JSON.stringify(stateJSON, null, 2));

                    if (stateJSON.contract_balance || stateJSON.contractBalance) {
                        const contractBalance = stateJSON.contract_balance || stateJSON.contractBalance;
                        const contractBalanceVara = (BigInt(contractBalance) / BigInt(1e12)).toString();
                        console.log('\n💎 Internal Contract Balance (from state):');
                        console.log(`   Tracked: ${contractBalanceVara} TVARA (${contractBalance} units)`);
                        console.log(`   Actual on-chain: ${balanceInVara} TVARA`);
                        console.log(`   Difference: ${BigInt(contractBalance) - BigInt(balanceStr)} units`);
                    }
                }

            } catch (stateError) {
                console.log('❌ Error reading state:', stateError.message);
                console.log('   Full error:', stateError);
            }
        }

        // Check transaction history by scanning more blocks
        console.log('\n\n🔍 Scanning Transaction History (Last 1000 blocks):');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        const header = await api.rpc.chain.getHeader();
        const currentBlock = header.number.toNumber();
        const fromBlock = Math.max(0, currentBlock - 1000);

        console.log(`Scanning blocks ${fromBlock} to ${currentBlock}...`);
        console.log('(This may take a minute...)\n');

        const transactions = [];

        for (let blockNum = currentBlock; blockNum >= fromBlock; blockNum--) {
            if ((currentBlock - blockNum) % 100 === 0) {
                process.stdout.write(`   Progress: ${((currentBlock - blockNum) / 1000 * 100).toFixed(1)}%\r`);
            }

            try {
                const blockHash = await api.rpc.chain.getBlockHash(blockNum);
                const block = await api.rpc.chain.getBlock(blockHash);

                block.block.extrinsics.forEach((extrinsic, idx) => {
                    const { method: { method, section } } = extrinsic;

                    if (section === 'gear') {
                        const human = extrinsic.toHuman();
                        const args = human.method.args;

                        // Check if related to our program
                        if (args.destination === PROGRAM_ID || args.source === PROGRAM_ID ||
                            (method === 'uploadProgram' && blockNum >= currentBlock - 1000)) {

                            transactions.push({
                                block: blockNum,
                                method: `${section}.${method}`,
                                args: args,
                                extrinsicIndex: idx
                            });
                        }
                    }
                });
            } catch (blockError) {
                // Skip blocks with errors
            }
        }

        console.log('\n');

        if (transactions.length > 0) {
            console.log(`Found ${transactions.length} transaction(s):\n`);

            transactions.reverse().forEach((tx, idx) => {
                console.log(`${idx + 1}. Block #${tx.block} - ${tx.method}`);
                if (tx.args.destination) console.log(`   → To: ${tx.args.destination}`);
                if (tx.args.value) console.log(`   💰 Value: ${tx.args.value} units (${(BigInt(tx.args.value.replace(/,/g, '')) / BigInt(1e12)).toString()} TVARA)`);
                if (tx.args.gasLimit) console.log(`   ⛽ Gas Limit: ${tx.args.gasLimit}`);
                console.log('');
            });

            // Calculate total value
            const totalValue = transactions.reduce((sum, tx) => {
                if (tx.args.value) {
                    const val = BigInt(tx.args.value.replace(/,/g, ''));
                    return sum + val;
                }
                return sum;
            }, BigInt(0));

            console.log(`📈 Total Value in Transactions: ${(totalValue / BigInt(1e12)).toString()} TVARA`);

        } else {
            console.log('⚠️  No transactions found in last 1000 blocks');
            console.log('   The contract may have been deployed or funded earlier.');
        }

        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('\n💡 Conclusion:');
        console.log('   • If you funded with 500 TVARA but only see 1 TVARA,');
        console.log('     the funds may have been:');
        console.log('       1. Spent on game payouts');
        console.log('       2. Withdrawn by the owner');
        console.log('       3. Sent to a different contract address');
        console.log('       4. The contract was re-deployed (new address)\n');

        await api.disconnect();
        process.exit(0);

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error(error);
        process.exit(1);
    }
}

readContractState();
