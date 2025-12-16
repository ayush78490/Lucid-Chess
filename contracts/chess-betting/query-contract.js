#!/usr/bin/env node

/**
 * Query Chess Betting Contract Balance and Transactions
 */

const { GearApi } = require('@gear-js/api');

const PROGRAM_ID = '0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6';
const WS_ENDPOINT = 'wss://testnet.vara.network';

async function queryContract() {
    console.log('🔍 Querying Chess Betting Contract\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📍 Program ID: ${PROGRAM_ID}`);
    console.log(`🌐 Network: Vara Testnet\n`);

    try {
        // Connect to Vara Network
        console.log('⏳ Connecting to Vara Network...');
        const api = await GearApi.create({ providerAddress: WS_ENDPOINT });
        console.log('✅ Connected!\n');

        // Get chain info
        const chain = await api.chain();
        const nodeName = await api.nodeName();
        const nodeVersion = await api.nodeVersion();

        console.log('ℹ️  Network Info:');
        console.log(`   Chain: ${chain}`);
        console.log(`   Node: ${nodeName} v${nodeVersion}`);
        console.log('');

        // Check if program exists
        console.log('📋 Checking if program exists...');
        const isProgramExists = await api.program.exists(PROGRAM_ID);

        if (!isProgramExists) {
            console.log('❌ Program not found on chain!');
            console.log('   The contract may not be deployed or the address is incorrect.');
            await api.disconnect();
            return;
        }

        console.log('✅ Program exists on chain!\n');

        // Get program balance
        console.log('💰 Program Balance:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        try {
            const balance = await api.balance.findOut(PROGRAM_ID);
            const balanceStr = balance.toString();
            const balanceInVara = (BigInt(balanceStr) / BigInt(1e12)).toString();
            const remainderInPico = (BigInt(balanceStr) % BigInt(1e12)).toString();

            console.log(`   Raw: ${balanceStr} units`);
            console.log(`   Amount: ${balanceInVara}.${remainderInPico.padStart(12, '0')} TVARA`);
            console.log(`   Simplified: ~${balanceInVara} TVARA`);
        } catch (balError) {
            console.log('   ⚠️  Could not fetch balance:', balError.message);
        }
        console.log('');

        // Get mailbox (pending messages)
        console.log('📬 Mailbox (Pending Messages):');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        try {
            const mailbox = await api.mailbox.read(PROGRAM_ID);
            if (mailbox && mailbox.length > 0) {
                console.log(`   Found ${mailbox.length} pending message(s):`);
                mailbox.forEach((msg, idx) => {
                    console.log(`   ${idx + 1}. From: ${msg.source.toHex()}`);
                    console.log(`      Value: ${msg.value.toString()} units`);
                });
            } else {
                console.log('   No pending messages');
            }
        } catch (mailboxError) {
            console.log('   ⚠️  Could not read mailbox:', mailboxError.message);
        }
        console.log('');

        // Get recent blocks to find messages
        console.log('📨 Recent Activity (Last 50 blocks):');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        try {
            const header = await api.rpc.chain.getHeader();
            const currentBlock = header.number.toNumber();
            const fromBlock = Math.max(0, currentBlock - 50);

            console.log(`   Scanning blocks ${fromBlock} to ${currentBlock}...\n`);

            let messagesFound = 0;
            let totalValue = BigInt(0);

            for (let blockNum = currentBlock; blockNum >= fromBlock && messagesFound < 10; blockNum--) {
                const blockHash = await api.rpc.chain.getBlockHash(blockNum);
                const block = await api.rpc.chain.getBlock(blockHash);

                // Check extrinsics in block
                block.block.extrinsics.forEach((extrinsic) => {
                    const { method: { method, section } } = extrinsic;

                    // Look for gear messages
                    if (section === 'gear' && (method === 'sendMessage' || method === 'sendReply')) {
                        const args = extrinsic.toHuman().method.args;

                        // Check if message is to/from our program
                        if (args.destination === PROGRAM_ID || args.source === PROGRAM_ID) {
                            messagesFound++;
                            console.log(`   ${messagesFound}. Block #${blockNum} - ${section}.${method}`);
                            console.log(`      Destination: ${args.destination || 'N/A'}`);

                            if (args.value) {
                                const value = BigInt(args.value.replace(/,/g, ''));
                                totalValue += value;
                                console.log(`      Value: ${args.value} units (${(value / BigInt(1e12)).toString()} TVARA)`);
                            }
                            console.log('');
                        }
                    }
                });
            }

            if (messagesFound === 0) {
                console.log('   No messages found in recent blocks');
                console.log('   (Older transactions may have occurred)');
            } else {
                console.log(`   Found ${messagesFound} message(s) in last 50 blocks`);
                if (totalValue > 0) {
                    console.log(`   Total value transferred: ${(totalValue / BigInt(1e12)).toString()} TVARA`);
                }
            }

        } catch (activityError) {
            console.log('   ⚠️  Could not scan recent activity:', activityError.message);
        }

        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✅ Query Complete!\n');

        console.log('💡 Note: The explorer may show "no events" because your contract');
        console.log('   uses msg::reply() which doesn\'t appear in the public event feed.');
        console.log('   This is normal - balance changes and transactions still work!\n');

        await api.disconnect();
        process.exit(0);

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.error('\nFull error:', error);
        process.exit(1);
    }
}

queryContract();
