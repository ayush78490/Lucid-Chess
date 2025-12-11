import React, { createContext, useState, useContext } from 'react';

const BettingContext = createContext();

export const useBetting = () => useContext(BettingContext);

export const BettingProvider = ({ children }) => {
    const [currentBet, setCurrentBet] = useState(null);
    const [gameInProgress, setGameInProgress] = useState(false);
    const [betHistory, setBetHistory] = useState([]);

    const placeBet = (betInfo) => {
        setCurrentBet(betInfo);
        setGameInProgress(true);
    };

    const clearBet = () => {
        setCurrentBet(null);
        setGameInProgress(false);
    };

    const recordBetResult = (result) => {
        if (currentBet) {
            const betRecord = {
                ...currentBet,
                result,
                timestamp: new Date().toISOString()
            };
            setBetHistory(prev => [betRecord, ...prev]);
        }
    };

    const value = {
        currentBet,
        gameInProgress,
        betHistory,
        placeBet,
        clearBet,
        recordBetResult
    };

    return (
        <BettingContext.Provider value={value}>
            {children}
        </BettingContext.Provider>
    );
};
