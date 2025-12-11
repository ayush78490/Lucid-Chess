import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";
import { useWallet } from "../../../context/WalletContext";
import { useBetting } from "../../../context/BettingContext";
import { placeBet as placeBlockchainBet } from "../../../utils/blockchain-betting";
import "bootstrap/dist/css/bootstrap.min.css";
import "./Level.scss";
import { gameModes } from "../../../utils/constant";

export const Level = () => {
	const navigate = useNavigate();
	const { isConnected, wallet, balance, formatBalance } = useWallet();
	const { placeBet } = useBetting();
	const [selectedLevel, setSelectedLevel] = useState(null);
	const [loading, setLoading] = useState(false);
	const [loadingMessage, setLoadingMessage] = useState('');

	const difficultyLevels = [
		{ id: 'AIMonkey', name: 'AI MonKey', aiLevel: 0, betAmount: 10 },
		{ id: 'Beginner', name: 'Beginner', aiLevel: 1, betAmount: 30 },
		{ id: 'Intermediate', name: 'Intermediate', aiLevel: 2, betAmount: 50 },
		{ id: 'Advanced', name: 'Advanced', aiLevel: 3, betAmount: 80 },
	];

	const machinePlayAction = async (difficulty) => {
		if (!isConnected) {
			alert('Please connect your wallet first!');
			navigate('/');
			return;
		}

		// Check if user has enough balance
		if (balance && balance.freeValue < difficulty.betAmount) {
			alert(`Insufficient balance! You need at least ${difficulty.betAmount} TVARA to place this bet.`);
			return;
		}

		setSelectedLevel(difficulty);
		setLoading(true);
		setLoadingMessage('Please sign the transaction in your wallet...');

		try {
			// Place bet on blockchain
			const betResult = await placeBlockchainBet(wallet, difficulty.betAmount, difficulty.aiLevel);

			if (!betResult.success) {
				throw new Error(betResult.error || 'Failed to place bet on blockchain');
			}

			setLoadingMessage('Bet placed! Starting game...');

			// Store bet info in context
			placeBet({
				amount: difficulty.betAmount,
				difficulty: difficulty.id,
				aiLevel: difficulty.aiLevel,
				wallet: wallet,
				gameId: betResult.gameId,
				txHash: betResult.txHash
			});

			// Navigate to game
			setTimeout(() => {
				navigate('/gameScene', {
					state: {
						mode: gameModes['P2E'],
						aiLevel: difficulty.aiLevel,
						betAmount: difficulty.betAmount,
						difficulty: difficulty.id,
						wallet: wallet,
						gameId: betResult.gameId
					}
				});
			}, 500);

		} catch (error) {
			console.error('Failed to place bet:', error);
			alert(`Failed to place bet: ${error.message}\n\nPlease try again.`);
			setLoading(false);
			setLoadingMessage('');
			setSelectedLevel(null);
		}
	};

	return (
		<div className="selectLevel">
			<div className="u-container">
				<div className="u-ribbon">Choose Level & Place Bet</div>

				{/* Wallet Info Banner */}
				{isConnected && (
					<div className="wallet-banner">
						<div className="wallet-address">
							<span className="label">Wallet:</span>
							<span className="value">{wallet?.slice(0, 6)}...{wallet?.slice(-4)}</span>
						</div>
						<div className="wallet-balance">
							<span className="label">Balance:</span>
							<span className="value">
								{balance ? formatBalance(balance.total, balance.symbol) : 'Loading...'}
							</span>
						</div>
					</div>
				)}

				{/* Betting Info Banner */}
				<div className="betting-info">
					<p className="info-text">🎮 <strong>Game Rules:</strong></p>
					<div className="rules-grid">
						<span>✅ Win: Get 2x your bet</span>
						<span>❌ Lose: Forfeit your bet</span>
						<span>🚪 Quit: Lose your bet</span>
					</div>
				</div>

				<div className="u-content">
					<div className="u-content-container">
						<div className="u-table-wrap">
							<div className="u-row">
								{difficultyLevels.slice(0, 2).map((level) => (
									<div className="u-item-container" key={level.id}>
										<button
											className={`u-item ${selectedLevel?.id === level.id ? 'selected' : ''}`}
											onClick={() => machinePlayAction(level)}
											disabled={loading || !isConnected}
										>
											<div className="level-name">{level.name}</div>
											<div className="bet-amount">{level.betAmount} TVARA</div>
											<div className="payout">Win: {level.betAmount * 2} TVARA</div>
										</button>
									</div>
								))}
							</div>
							<div className="u-row">
								{difficultyLevels.slice(2, 4).map((level) => (
									<div className="u-item-container" key={level.id}>
										<button
											className={`u-item ${selectedLevel?.id === level.id ? 'selected' : ''}`}
											onClick={() => machinePlayAction(level)}
											disabled={loading || !isConnected}
										>
											<div className="level-name">{level.name}</div>
											<div className="bet-amount">{level.betAmount} TVARA</div>
											<div className="payout">Win: {level.betAmount * 2} TVARA</div>
										</button>
									</div>
								))}
							</div>
						</div>
					</div>
				</div>

				{!isConnected && (
					<div className="connect-warning">
						⚠️ Please connect your wallet to place bets
					</div>
				)}

				{loading && (
					<div className="loading-overlay">
						<div className="loading-spinner">
							<div className="spinner-icon"></div>
							<p>{loadingMessage}</p>
							<p className="small">Please check your wallet extension</p>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}

export default Level;