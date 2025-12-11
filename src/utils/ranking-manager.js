/**
 * Ranking Data Manager
 * Handles storing and updating player rankings in localStorage
 */

const RANKING_KEY = 'chess_ranking';

/**
 * Get current ranking data
 */
export const getRankingData = () => {
    try {
        const stored = localStorage.getItem(RANKING_KEY);
        if (stored) {
            return JSON.parse(stored);
        }
        return [];
    } catch (error) {
        console.error('Error getting ranking data:', error);
        return [];
    }
};

/**
 * Save ranking data
 */
const saveRankingData = (data) => {
    try {
        localStorage.setItem(RANKING_KEY, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error('Error saving ranking data:', error);
        return false;
    }
};

/**
 * Update player stats after a game
 */
export const updatePlayerStats = (username, won, earnings) => {
    try {
        const rankData = getRankingData();

        // Find existing player
        const playerIndex = rankData.findIndex(p => p.username === username);

        if (playerIndex >= 0) {
            // Update existing player
            rankData[playerIndex].won += won ? 1 : 0;
            rankData[playerIndex].lost += won ? 0 : 1;
            rankData[playerIndex].earn += earnings;
        } else {
            // Add new player
            rankData.push({
                username,
                won: won ? 1 : 0,
                lost: won ? 0 : 1,
                earn: earnings
            });
        }

        // Sort by win/loss ratio
        rankData.sort((a, b) => {
            const ratioA = a.won - a.lost;
            const ratioB = b.won - b.lost;

            if (ratioB > ratioA) return 1;
            if (ratioB < ratioA) return -1;
            return b.won - a.won;
        });

        saveRankingData(rankData);
        return true;
    } catch (error) {
        console.error('Error updating player stats:', error);
        return false;
    }
};

/**
 * Get player stats
 */
export const getPlayerStats = (username) => {
    try {
        const rankData = getRankingData();
        return rankData.find(p => p.username === username) || {
            username,
            won: 0,
            lost: 0,
            earn: 0
        };
    } catch (error) {
        console.error('Error getting player stats:', error);
        return null;
    }
};

/**
 * Clear all ranking data (for testing)
 */
export const clearRankingData = () => {
    try {
        localStorage.removeItem(RANKING_KEY);
        return true;
    } catch (error) {
        console.error('Error clearing ranking data:', error);
        return false;
    }
};

/**
 * Initialize demo data (for testing)
 */
export const initDemoRankingData = () => {
    const demoData = [
        { username: 'ChessKing', won: 15, lost: 3, earn: 1200 },
        { username: 'Grandmaster', won: 12, lost: 5, earn: 700 },
        { username: 'Rookie', won: 8, lost: 8, earn: 0 },
        { username: 'Challenger', won: 5, lost: 10, earn: -500 },
    ];

    saveRankingData(demoData);
    return demoData;
};
