import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useWallet } from '../../context/WalletContext';
import './LandingPage.scss';
import logo from '../../assets/img/logo.png';

const LandingPage = () => {
    const { connect, disconnect, isConnected, wallet, formatAddress, balance, balanceLoading, formatBalance } = useWallet();
    const navigate = useNavigate();

    const handleConnect = async () => {
        if (isConnected) {
            navigate('/gameSelect'); // Or wherever the game starts
        } else {
            const success = await connect();
            if (success) {
                navigate('/gameSelect');
            }
        }
    };

    return (
        <div className="landing-page">
            <div className="overlay"></div>

            <div className="landing-card">
                <div className="content">
                    <img src={logo} alt="Chess Game Logo" className="logo" />

                    <div className="ribbon-container">
                        <h1 className="title">Vara Chess</h1>
                    </div>

                    <p className="subtitle">Play Chess on the Blockchain</p>

                    <div className="action-container">
                        {isConnected ? (
                            <div className="connected-status">
                                <div className="wallet-info">
                                    <span className="label">Connected:</span>
                                    <span className="address">{formatAddress(wallet)}</span>
                                </div>

                                <div className="balance-info">
                                    <span className="label">Balance:</span>
                                    {balanceLoading ? (
                                        <span className="balance loading">Loading...</span>
                                    ) : balance ? (
                                        <div className="balance-details">
                                            <span className="balance-total">{formatBalance(balance.total, balance.symbol)}</span>
                                            <span className="balance-breakdown">
                                                Free: {balance.free} {balance.symbol} | Reserved: {balance.reserved} {balance.symbol}
                                            </span>
                                        </div>
                                    ) : (
                                        <span className="balance error">Unable to fetch balance</span>
                                    )}
                                </div>

                                <div className="button-group">
                                    <button className="btn-primary" onClick={() => navigate('/gameSelect')}>
                                        Enter Game
                                    </button>
                                    <button className="btn-secondary" onClick={disconnect}>
                                        Disconnect
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button className="btn-primary" onClick={handleConnect}>
                                Connect Wallet
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LandingPage;
