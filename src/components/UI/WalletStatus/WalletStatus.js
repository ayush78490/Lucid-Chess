import React from 'react';
import { useWallet } from '../../../context/WalletContext';
import './WalletStatus.scss';

const WalletStatus = () => {
    const { isConnected, wallet, formatAddress, balance, balanceLoading, formatBalance } = useWallet();

    if (!isConnected) return null;

    return (
        <div className="wallet-status-overlay">
            <div className="status-indicator"></div>
            <span className="address">{formatAddress(wallet)}</span>
            <span className="balance-separator">|</span>
            <span className="balance">
                {balanceLoading ? '...' : (balance ? formatBalance(balance.free, balance.symbol) : 'N/A')}
            </span>
        </div>
    );
};

export default WalletStatus;
