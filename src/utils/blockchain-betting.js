import { GearApi } from '@gear-js/api';
import { web3Enable, web3FromSource, web3Accounts } from '@polkadot/extension-dapp';

// Vara Testnet configuration
const VARA_TESTNET_RPC = 'wss://testnet.vara.network';

// TODO: Set your deployed contract address here
// You can also set this via environment variable REACT_APP_CHESS_CONTRACT_ADDRESS
const CONTRACT_ADDRESS = process.env.REACT_APP_CHESS_CONTRACT_ADDRESS || 'YOUR_CONTRACT_ADDRESS_HERE';

/**
 * Place a bet on the blockchain
 * @param {string} wallet - User's wallet address
 * @param {number} betAmount - Bet amount in TVARA
 * @param {number} difficulty - AI difficulty level (0-3)
 * @returns {Promise<{success: boolean, gameId?: string, error?: string}>}
 */
export async function placeBet(wallet, betAmount, difficulty) {
    try {
        console.log('🎮 Starting bet placement...', { wallet, betAmount, difficulty });

        // Enable the Polkadot extension first
        console.log('🔌 Requesting wallet extension access...');
        const extensions = await web3Enable('Chess Betting Game');

        if (extensions.length === 0) {
            throw new Error('No Polkadot extension found. Please install Polkadot.js, SubWallet, or Talisman extension.');
        }

        console.log('✅ Wallet extension connected');

        // Get all accounts
        const accounts = await web3Accounts();

        if (accounts.length === 0) {
            throw new Error('No accounts found in wallet extension.');
        }

        console.log(`📋 Found ${accounts.length} account(s)`);

        // Find the account that matches the wallet address
        const account = accounts.find(acc => acc.address === wallet);

        if (!account) {
            throw new Error(`Account ${wallet} not found in wallet extension.`);
        }

        console.log(`🎯 Using account: ${account.address}`);

        // Get the injected signer
        const injector = await web3FromSource(account.meta.source);

        if (!injector) {
            throw new Error('Failed to get wallet signer');
        }

        // Connect to Vara network
        console.log('🔗 Connecting to Vara Network...');
        const api = await GearApi.create({
            providerAddress: VARA_TESTNET_RPC
        });

        console.log('✅ Connected to Vara Network');

        // Validate contract address
        if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS === 'YOUR_CONTRACT_ADDRESS_HERE') {
            throw new Error('Contract address not set! Please set REACT_APP_CHESS_CONTRACT_ADDRESS in .env file');
        }

        // Convert TVARA to units (TVARA has 12 decimals like VARA)
        const betAmountUnits = (betAmount * Math.pow(10, 12)).toString();

        console.log(`💰 Bet amount: ${betAmount} TVARA (${betAmountUnits} units)`);

        // Map difficulty to contract enum
        const difficultyMap = ['AIMonkey', 'Beginner', 'Intermediate', 'Advanced'];
        const difficultyName = difficultyMap[difficulty] || 'Beginner';

        // Prepare the payload as proper gear message format
        // The contract expects: StartGame { difficulty: Difficulty }
        const payload = {
            StartGame: {
                difficulty: difficultyName
            }
        };

        console.log('📤 Preparing transaction...');
        console.log('   Contract:', CONTRACT_ADDRESS);
        console.log('   Difficulty:', difficultyName);
        console.log('   Bet:', betAmount, 'TVARA');

        // Calculate gas limit (use 50% of block gas limit)
        const blockGasLimit = api.blockGasLimit.toNumber();
        const gasToUse = Math.floor(blockGasLimit / 2);

        // Send message using the proper Gear API format
        const message = {
            destination: CONTRACT_ADDRESS,
            payload: payload,
            gasLimit: gasToUse,
            value: betAmountUnits
        };

        console.log('✍️  Please sign the transaction in your wallet extension...');

        // Important: Use api.message.send() with await
        const { msgId, blockHash, txHash } = await new Promise(async (resolve, reject) => {
            try {
                // Send and sign the message
                const messageTx = api.message.send(message);

                await messageTx.signAndSend(
                    account.address,
                    { signer: injector.signer },
                    ({ status, events }) => {
                        console.log(`📡 Transaction status: ${status.type}`);

                        if (status.isInBlock) {
                            console.log(`✅ Transaction included in block: ${status.asInBlock.toString()}`);
                        }

                        if (status.isFinalized) {
                            console.log(`🎉 Transaction finalized: ${status.asFinalized.toString()}`);

                            // Extract message ID from events
                            let messageId = null;
                            events.forEach(({ event }) => {
                                console.log(`   Event: ${event.section}.${event.method}`);

                                if (event.section === 'gear' && event.method === 'MessageQueued') {
                                    const data = event.data.toJSON();
                                    messageId = data.id;
                                    console.log(`   Message ID: ${messageId}`);
                                }
                            });

                            resolve({
                                msgId: messageId,
                                blockHash: status.asFinalized.toString(),
                                txHash: status.asFinalized.toString()
                            });
                        }
                    }
                );
            } catch (error) {
                reject(error);
            }
        });

        console.log('✅ Bet placed successfully!');
        console.log('   Message ID:', msgId);
        console.log('   Block Hash:', blockHash);

        // Generate game ID
        const gameId = `game_${Date.now()}_${wallet.slice(0, 8)}`;

        // Disconnect from network
        await api.disconnect();

        return {
            success: true,
            gameId: gameId,
            msgId: msgId,
            txHash: txHash
        };

    } catch (error) {
        console.error('❌ Error placing bet:', error);
        return {
            success: false,
            error: error.message || error.toString()
        };
    }
}

/**
 * Claim winnings from the contract
 * @param {string} wallet - User's wallet address
 * @param {string} gameId - Game ID
 * @param {boolean} playerWon - Whether the player won
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function endGame(wallet, gameId, playerWon) {
    try {
        console.log('🏁 Ending game...', { wallet, gameId, playerWon });

        // Enable extension
        const extensions = await web3Enable('Chess Betting Game');
        if (extensions.length === 0) {
            throw new Error('No wallet extension found');
        }

        // Get accounts
        const accounts = await web3Accounts();
        const account = accounts.find(acc => acc.address === wallet);

        if (!account) {
            throw new Error('Account not found');
        }

        // Get signer
        const injector = await web3FromSource(account.meta.source);

        // Connect to Vara
        const api = await GearApi.create({
            providerAddress: VARA_TESTNET_RPC
        });

        // Prepare EndGame message
        const message = {
            destination: CONTRACT_ADDRESS,
            payload: {
                EndGame: {
                    player_won: playerWon
                }
            },
            gasLimit: 250_000_000_000,
            value: 0
        };

        console.log('📤 Sending end game transaction...');

        const transaction = api.message.send(message);

        return new Promise((resolve, reject) => {
            transaction.signAndSend(
                account.address,
                { signer: injector.signer },
                ({ status }) => {
                    if (status.isFinalized) {
                        console.log('✅ Game ended successfully');

                        if (playerWon) {
                            console.log('🎉 Player won! Payout sent.');
                        } else {
                            console.log('😢 Player lost. Bet forfeited.');
                        }

                        resolve({
                            success: true,
                            txHash: status.asFinalized.toString()
                        });

                        api.disconnect();
                    }
                }
            ).catch((error) => {
                console.error('❌ Transaction failed:', error);
                api.disconnect();
                reject(error);
            });
        });

    } catch (error) {
        console.error('Error ending game:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Quit game and forfeit bet
 * @param {string} wallet - User's wallet address  
 * @param {string} gameId - Game ID
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function quitGame(wallet, gameId) {
    try {
        console.log('🚪 Quitting game...', { wallet, gameId });

        // Enable extension
        const extensions = await web3Enable('Chess Betting Game');
        if (extensions.length === 0) {
            throw new Error('No wallet extension found');
        }

        // Get accounts
        const accounts = await web3Accounts();
        const account = accounts.find(acc => acc.address === wallet);

        if (!account) {
            throw new Error('Account not found');
        }

        //Get signer
        const injector = await web3FromSource(account.meta.source);

        // Connect to Vara
        const api = await GearApi.create({
            providerAddress: VARA_TESTNET_RPC
        });

        // Prepare QuitGame message
        const message = {
            destination: CONTRACT_ADDRESS,
            payload: {
                QuitGame: null
            },
            gasLimit: 250_000_000_000,
            value: 0
        };

        console.log('📤 Sending quit game transaction...');

        const transaction = api.message.send(message);

        return new Promise((resolve, reject) => {
            transaction.signAndSend(
                account.address,
                { signer: injector.signer },
                ({ status }) => {
                    if (status.isFinalized) {
                        console.log('✅ Game quit. Bet forfeited.');

                        resolve({
                            success: true,
                            txHash: status.asFinalized.toString()
                        });

                        api.disconnect();
                    }
                }
            ).catch((error) => {
                console.error('❌ Transaction failed:', error);
                api.disconnect();
                reject(error);
            });
        });

    } catch (error) {
        console.error('Error quitting game:', error);
        return {
            success: false,
            error: error.message
        };
    }
}

export default {
    placeBet,
    endGame,
    quitGame
};
