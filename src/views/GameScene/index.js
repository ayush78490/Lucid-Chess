import { useLocation } from "react-router-dom";
import { useMemo } from "react";
import { Game } from 'js-chess-engine'
import { useWallet } from "../../context/WalletContext";
import { useBetting } from "../../context/BettingContext";

import Scene from "./GameScene";
import { gameModes } from "../../utils/constant";
import { getRandomVal } from "../../utils/helper";

import store from "../../store/store";

export const GameScene = () => {
    const location = useLocation();
    const { wallet } = useWallet();
    const { currentBet } = useBetting();

    // Create a fresh game instance for each game session
    // Key on gameId to ensure each new game gets a fresh instance
    const gameId = location.state?.gameId || Date.now();
    const game = useMemo(() => {
        console.log('🎮 Creating new chess game instance for gameId:', gameId);
        return new Game();
    }, [gameId]);

    const color = ['white', 'black'];
    const side = location.state?.mode === gameModes['P2E'] ? color[getRandomVal(2)] : null;

    const socket = store(state => state.socket);

    // Get wallet from location.state if passed, otherwise use context wallet
    const gameWallet = location.state?.wallet || wallet;

    return (
        <div>
            <Scene
                game={game}
                {...location.state}
                side={side}
                socket={socket}
                wallet={gameWallet}
                currentBet={currentBet}
            />
        </div>
    )
}

export default GameScene;