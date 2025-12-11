import React, { useState } from 'react';
import './QuitConfirmation.scss';

const QuitConfirmation = ({ betAmount, onConfirmQuit, onCancel }) => {
    const [loading, setLoading] = useState(false);

    const handleQuit = async () => {
        setLoading(true);
        try {
            await onConfirmQuit();
        } catch (error) {
            console.error('Failed to quit game:', error);
            setLoading(false);
        }
    };

    return (
        <div className="quit-confirmation-overlay">
            <div className="quit-confirmation-modal">
                <div className="warning-icon">⚠️</div>

                <h2>Quit Game?</h2>

                <div className="warning-message">
                    <p>If you quit now, you will <strong>lose your bet</strong>!</p>
                </div>

                <div className="bet-loss-info">
                    <div className="loss-row">
                        <span>Bet Amount:</span>
                        <span className="amount">{betAmount} TVARA</span>
                    </div>
                    <div className="loss-row forfeit">
                        <span>You Will Lose:</span>
                        <span className="amount loss">-{betAmount} TVARA</span>
                    </div>
                </div>

                <div className="consequences">
                    <h4>📋 What happens if you quit:</h4>
                    <ul>
                        <li>❌ Your bet of <strong>{betAmount} TVARA</strong> is forfeited</li>
                        <li>💸 The amount is transferred to the contract</li>
                        <li>📊 This counts as a loss in your stats</li>
                        <li>🚫 You cannot undo this action</li>
                    </ul>
                </div>

                <div className="action-buttons">
                    <button
                        className="stay-btn"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        ✅ Stay & Continue Playing
                    </button>
                    <button
                        className="quit-btn"
                        onClick={handleQuit}
                        disabled={loading}
                    >
                        {loading ? 'Quitting...' : `❌ Quit & Forfeit ${betAmount} TVARA`}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default QuitConfirmation;
