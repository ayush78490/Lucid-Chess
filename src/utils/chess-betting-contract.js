/**
 * Chess Betting Contract Integration
 * ====================================
 * Utilities for interacting with the Vara Network chess betting smart contract
 */

import { GearApi, decodeAddress } from '@gear-js/api';
import { web3FromSource } from '@polkadot/extension-dapp';

// Contract metadata (will be generated after build)
// You'll need to update this with your deployed contract address
export const CONTRACT_ADDRESS = '0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6';

/**
 * Difficulty levels matching the smart contract
 */
export const Difficulty = {
    AIMonkey: 'AIMonkey',      // 10 TVARA
    Beginner: 'Beginner',      // 30 TVARA
    Intermediate: 'Intermediate', // 50 TVARA
    Advanced: 'Advanced',      // 80 TVARA
};

/**
 * Get bet amount for a difficulty level
 */
export const getBetAmount = (difficulty) => {
    const amounts = {
        [Difficulty.AIMonkey]: 10,
        [Difficulty.Beginner]: 30,
        [Difficulty.Intermediate]: 50,
        [Difficulty.Advanced]: 80,
    };
    return amounts[difficulty] || 0;
};

/**
 * Convert TVARA to base units (1 TVARA = 10^12 base units)
 */
export const tvaraToUnits = (tvara) => {
    // eslint-disable-next-line no-undef
    return BigInt(Math.floor(tvara * 1e12));
};

/**
 * Convert base units to TVARA
 */
export const unitsToTvara = (units) => {
    return Number(units) / 1e12;
};

/**
 * Chess Betting Contract Class
 */
export class ChessBettingContract {
    constructor(api, contractAddress = CONTRACT_ADDRESS) {
        this.api = api;
        this.contractAddress = contractAddress;
    }

    /**
     * Start a new chess game
     * @param {string} difficulty - Game difficulty (AIMonkey, Beginner, Intermediate, Advanced)
     * @param {string} userAddress - Player's wallet address
     * @param {Object} signer - Polkadot.js signer
     */
    async startGame(difficulty, userAddress, signer) {
        try {
            const betAmount = getBetAmount(difficulty);
            const betValue = tvaraToUnits(betAmount);

            console.log(`🎮 Starting game with difficulty: ${difficulty}`);
            console.log(`💰 Bet amount: ${betAmount} TVARA`);

            const payload = {
                StartGame: {
                    difficulty
                }
            };

            // Send message to contract
            const gas = await this.api.program.calculateGas.handle(
                decodeAddress(userAddress),
                this.contractAddress,
                payload,
                betValue,
                true
            );

            const { gasLimit } = gas;

            const message = {
                destination: this.contractAddress,
                payload,
                gasLimit,
                value: betValue,
            };

            const { signer: injectedSigner } = await web3FromSource(signer.meta.source);

            const tx = this.api.message.send(message, signer.meta);

            return new Promise((resolve, reject) => {
                tx.signAndSend(userAddress, { signer: injectedSigner }, ({ events, status }) => {
                    console.log(`Transaction status: ${status.type}`);

                    if (status.isInBlock) {
                        console.log(`Included in block: ${status.asInBlock.toHex()}`);
                    }

                    if (status.isFinalized) {
                        console.log(`✅ Transaction finalized: ${status.asFinalized.toHex()}`);

                        events.forEach(({ event }) => {
                            if (event.method === 'MessageQueued') {
                                console.log('📨 Message queued successfully');
                            }
                        });

                        resolve({ success: true, betAmount });
                    }

                    events.forEach(({ event }) => {
                        if (event.method === 'ExtrinsicFailed') {
                            console.error('❌ Transaction failed');
                            reject(new Error('Transaction failed'));
                        }
                    });
                }).catch(reject);
            });
        } catch (error) {
            console.error('Error starting game:', error);
            throw error;
        }
    }

    /**
     * End the current game
     * @param {boolean} playerWon - Did the player win?
     * @param {string} userAddress - Player's wallet address
     * @param {Object} signer - Polkadot.js signer
     */
    async endGame(playerWon, userAddress, signer) {
        try {
            console.log(`🏁 Ending game. Player won: ${playerWon}`);

            const payload = {
                EndGame: {
                    player_won: playerWon
                }
            };

            const gas = await this.api.program.calculateGas.handle(
                decodeAddress(userAddress),
                this.contractAddress,
                payload,
                0,
                true
            );

            const { gasLimit } = gas;

            const message = {
                destination: this.contractAddress,
                payload,
                gasLimit,
                value: 0,
            };

            const { signer: injectedSigner } = await web3FromSource(signer.meta.source);

            const tx = this.api.message.send(message, signer.meta);

            return new Promise((resolve, reject) => {
                tx.signAndSend(userAddress, { signer: injectedSigner }, ({ events, status }) => {
                    if (status.isFinalized) {
                        console.log(`✅ Game ended successfully`);
                        resolve({ success: true, playerWon });
                    }

                    events.forEach(({ event }) => {
                        if (event.method === 'ExtrinsicFailed') {
                            reject(new Error('Transaction failed'));
                        }
                    });
                }).catch(reject);
            });
        } catch (error) {
            console.error('Error ending game:', error);
            throw error;
        }
    }

    /**
     * Quit the current game (forfeit bet)
     * @param {string} userAddress - Player's wallet address
     * @param {Object} signer - Polkadot.js signer
     */
    async quitGame(userAddress, signer) {
        try {
            console.log(`🚪 Player quitting game (forfeiting bet)`);

            const payload = { QuitGame: null };

            const gas = await this.api.program.calculateGas.handle(
                decodeAddress(userAddress),
                this.contractAddress,
                payload,
                0,
                true
            );

            const { gasLimit } = gas;

            const message = {
                destination: this.contractAddress,
                payload,
                gasLimit,
                value: 0,
            };

            const { signer: injectedSigner } = await web3FromSource(signer.meta.source);

            const tx = this.api.message.send(message, signer.meta);

            return new Promise((resolve, reject) => {
                tx.signAndSend(userAddress, { signer: injectedSigner }, ({ events, status }) => {
                    if (status.isFinalized) {
                        console.log(`✅ Player quit successfully`);
                        resolve({ success: true });
                    }

                    events.forEach(({ event }) => {
                        if (event.method === 'ExtrinsicFailed') {
                            reject(new Error('Transaction failed'));
                        }
                    });
                }).catch(reject);
            });
        } catch (error) {
            console.error('Error quitting game:', error);
            throw error;
        }
    }

    /**
     * Get the current game status
     * @param {string} userAddress - Player's wallet address
     */
    async getGameStatus(userAddress) {
        try {
            const payload = { GetGameStatus: null };

            const result = await this.api.message.read(
                this.contractAddress,
                userAddress,
                payload
            );

            console.log('📊 Game status:', result);
            return result;
        } catch (error) {
            console.error('Error getting game status:', error);
            throw error;
        }
    }

    /**
     * Get contract statistics
     */
    async getStats() {
        try {
            const payload = { GetStats: null };

            const result = await this.api.message.read(
                this.contractAddress,
                '0x0000000000000000000000000000000000000000000000000000000000000000',
                payload
            );

            console.log('📈 Contract stats:', result);
            return result;
        } catch (error) {
            console.error('Error getting stats:', error);
            throw error;
        }
    }

    /**
     * Listen to contract events
     * @param {Function} callback - Callback to handle events
     */
    subscribeToEvents(callback) {
        return this.api.gearEvents.subscribeToGearEvent('UserMessageSent', ({ data }) => {
            const { message } = data;
            if (message.destination.toHex() === this.contractAddress) {
                console.log('📬 Contract event:', message);
                callback(message);
            }
        });
    }
}

/**
 * Initialize the contract instance
 * @param {GearApi} api - Gear API instance
 * @param {string} contractAddress - Deployed contract address
 */
export const initChessBettingContract = (api, contractAddress) => {
    return new ChessBettingContract(api, contractAddress);
};
