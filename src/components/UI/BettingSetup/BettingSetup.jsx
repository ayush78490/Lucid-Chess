import React, { useState } from 'react';
import { useWallet } from '../../../context/WalletContext';
import { useBetting } from '../../../context/BettingContext';
import './BettingSetup.scss';

const BettingSetup = ({ onStartGame, onCancel }) => {
    const { wallet, balance, formatBalance } = useWallet();
    const { placeBet } = useBetting();
    const [selectedDifficulty, setSelectedDifficulty] = useState(null);
    const [loading, setLoading] = useState(false);

    const difficultyLevels = [
        {
            id: 'AIMonkey',
            name: 'AI Monkey',
            description: 'Easy - Perfect for beginners',
            betAmount: 10,
            aiLevel: 0,
            winRate: '80%'
        },
        {
            id: 'Beginner',
            name: 'Beginner',
            description: 'Moderate difficulty',
            betAmount: 30,
            aiLevel: 1,
            winRate: '60%'
        },
        {
            id: 'Intermediate',
            name: 'Intermediate',
            description: 'Challenging gameplay',
            betAmount: 50,
            aiLevel: 2,
            winRate: '40%'
        },
        {
            id: 'Advanced',
            name: 'Advanced',
            description: 'Expert level AI',
            betAmount: 80,
            aiLevel: 3,
            winRate: '20%'
        }
    ];

    const handleStartGame = async () => {
        if (!selectedDifficulty) return;

        const selected = difficultyLevels.find(d => d.id === selectedDifficulty);

        // Check if user has enough balance
        if (balance && balance.freeValue < selected.betAmount) {
            alert(`Insufficient balance! You need at least ${selected.betAmount} TVARA to place this bet.`);
            return;
        }

        setLoading(true);
        try {
            // Store bet info in context
            placeBet({
                amount: selected.betAmount,
                difficulty: selected.id,
                aiLevel: selected.aiLevel,
                wallet: wallet
            });

            await onStartGame(selected);
        } catch (error) {
            console.error('Failed to start game:', error);
            alert('Failed to start game. Please try again.');
            setLoading(false);
        }
    };

    const selected = difficultyLevels.find(d => d.id === selectedDifficulty);

    return (
        <div className="betting-setup-overlay">
            <div className="betting-setup-modal">
                <h2>🎮 Choose Your Challenge</h2>

                <div className="game-rules">
                    <h3>📜 Game Rules</h3>
                    <div className="rules-content">
                        <p>✅ <strong>Win:</strong> Receive <span className="highlight">2x your bet</span> (Your bet + Equal winnings)</p>
                        <p>❌ <strong>Lose:</strong> Lose your bet amount</p>
                        <p>🚪 <strong>Quit:</strong> Automatically lose your bet</p>
                    </div>
                </div>

                <div className="difficulty-grid">
                    {difficultyLevels.map((level) => (
                        <div
                            key={level.id}
                            className={`difficulty-card ${selectedDifficulty === level.id ? 'selected' : ''}`}
                            onClick={() => setSelectedDifficulty(level.id)}
                        >
                            <div className="card-header">
                                <h3>{level.name}</h3>
                                <div className="bet-badge">{level.betAmount} TVARA</div>
                            </div>
                            <p className="description">{level.description}</p>
                            <div className="stats">
                                <div className="stat">
                                    <span className="label">Win Rate:</span>
                                    <span className="value">{level.winRate}</span>
                                </div>
                                <div className="stat">
                                    <span className="label">Payout:</span>
                                    <span className="value payout">{level.betAmount * 2} TVARA</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {selected && (
                    <div className="bet-summary">
                        <div className="summary-row">
                            <span>Bet Amount:</span>
                            <span className="amount">{selected.betAmount} TVARA</span>
                        </div>
                        <div className="summary-row">
                            <span>Potential Win:</span>
                            <span className="amount win">{selected.betAmount * 2} TVARA</span>
                        </div>
                        <div className="summary-row total">
                            <span>Profit if Win:</span>
                            <span className="amount profit">+{selected.betAmount} TVARA</span>
                        </div>
                    </div>
                )}

                <div className="wallet-info">
                    <span className="wallet-label">Connected Wallet:</span>
                    <span className="wallet-address">{wallet ? `${wallet.slice(0, 6)}...${wallet.slice(-4)}` : 'Not connected'}</span>
                    {balance && (
                        <>
                            <span className="balance-separator">|</span>
                            <span className="wallet-balance">Balance: {formatBalance(balance.free, balance.symbol)}</span>
                        </>
                    )}
                </div>

                <div className="action-buttons">
                    <button
                        className="cancel-btn"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancel
                    </button>
                    <button
                        className="start-btn"
                        onClick={handleStartGame}
                        disabled={!selectedDifficulty || loading || !wallet}
                    >
                        {loading ? 'Starting...' : `Place Bet & Play ${selected ? `(${selected.betAmount} TVARA)` : ''}`}
                    </button>
                </div>

                {!wallet && (
                    <div className="warning-message">
                        ⚠️ Please connect your wallet to place a bet
                    </div>
                )}
            </div>
        </div>
    );
};

export default BettingSetup;
