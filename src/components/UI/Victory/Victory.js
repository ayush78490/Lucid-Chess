import { Modal, Image } from "react-bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import "./Victory.scss";
import backImg from "../../../assets/img/back_bg.png";
import markImg from "../../../assets/img/victory_mark.png";
import item1Img from "../../../assets/img/victory_item1.png";
import item2Img from "../../../assets/img/victory_item2.png";
import { useEffect, useState } from "react";
import Ranking from "../Ranking/Ranking";
import {
  submitGameResultWithWallet,
  formatAddressShort,
  initGearApi,
  checkWalletInstalled,
  connectWallet
} from "../../../utils/vara-contract";

export const Victory = ({
  show,
  roomName,
  onClickLLGSymbol,
  tax,
  wallet,
  player1Address,
  player2Address,
  winnerAddress,
  betAmount,
  difficulty,
}) => {
  const [loading, setLoading] = useState(false);
  const [llgToGetPaid, setLLGToGetPaid] = useState(0);
  const [llgDeposited, setLLGDeposited] = useState(0);
  const [ranking, setRanking] = useState(false);

  // Blockchain state
  const [submittingToChain, setSubmittingToChain] = useState(false);
  const [chainResult, setChainResult] = useState(null);
  const [chainError, setChainError] = useState(null);
  const [walletConnected, setWalletConnected] = useState(false);
  const [connectedAddress, setConnectedAddress] = useState(null);

  useEffect(() => {
    calcLLGs();
  }, [roomName, tax, betAmount]);

  // Auto-submit when modal shows
  useEffect(() => {
    if (show && !chainResult && !submittingToChain && !chainError) {
      checkAndSubmit();
    }
  }, [show]);

  const checkAndSubmit = async () => {
    const walletCheck = checkWalletInstalled();

    if (!walletCheck.installed) {
      setChainError('No wallet found. Install SubWallet or Talisman to record wins.');
      return;
    }

    try {
      setSubmittingToChain(true);

      const walletResult = await connectWallet();

      if (walletResult.success) {
        setWalletConnected(true);
        setConnectedAddress(walletResult.address);
        await submitToBlockchain(walletResult.address);
      } else {
        setChainError(walletResult.status);
      }
    } catch (error) {
      setChainError('Failed to connect: ' + error.message);
    } finally {
      setSubmittingToChain(false);
    }
  };

  const submitToBlockchain = async (signerAddress) => {
    const address = signerAddress || connectedAddress || wallet;

    if (!address) {
      setChainError('No wallet connected');
      return;
    }

    setSubmittingToChain(true);
    setChainError(null);

    try {
      const p1 = player1Address || address;
      const p2 = player2Address || '5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY';
      const winner = winnerAddress || address;

      const result = await submitGameResultWithWallet(address, p1, p2, winner);

      setChainResult(result);
    } catch (error) {
      setChainError(error.message || 'Failed to record result');
    } finally {
      setSubmittingToChain(false);
    }
  };

  const onClick = () => {
    if (roomName === "Classic Room") {
      window.location.href = "/";
    } else {
      onClickLLGSymbol();
      setLoading(true);
    }
  };

  const calcLLGs = () => {
    // If we have betAmount from P2E mode, use it
    if (betAmount && betAmount > 0) {
      const payout = betAmount * 2; // Win = 2x bet
      setLLGToGetPaid(payout);
      setLLGDeposited((payout * (100 - tax)) / 100);
      return;
    }

    // Otherwise use room-based amounts for P2P mode
    switch (roomName) {
      case "Silver Room":
        setLLGToGetPaid(100);
        setLLGDeposited((100 * (100 - tax)) / 100);
        break;
      case "Gold Room":
        setLLGToGetPaid(200);
        setLLGDeposited((200 * (100 - tax)) / 100);
        break;
      case "Platinum Room":
        setLLGToGetPaid(400);
        setLLGDeposited((400 * (100 - tax)) / 100);
        break;
      case "Diamond Room":
        setLLGToGetPaid(1000);
        setLLGDeposited((1000 * (100 - tax)) / 100);
        break;
      default:
        setLLGToGetPaid(0);
        setLLGDeposited(0);
    }
  };

  return (
    <Modal
      className="Victory"
      show={show}
      size="lg"
      aria-labelledby="contained-modal-title-vcenter"
      centered
    >
      <Modal.Body>
        <div className="u-container">
          <Image className="u-background" src={backImg}></Image>
          <div className="u-foreground">
            <Image className="u-mark" src={markImg}></Image>

            {/* Bet Information (for P2E mode) */}
            {betAmount && betAmount > 0 && (
              <div className="u-bet-info">
                <div className="u-bet-row">
                  <span className="u-bet-label">Difficulty:</span>
                  <span className="u-bet-value">{difficulty || 'N/A'}</span>
                </div>
                <div className="u-bet-row">
                  <span className="u-bet-label">Bet Amount:</span>
                  <span className="u-bet-value">{betAmount} TVARA</span>
                </div>
                <div className="u-bet-row highlight">
                  <span className="u-bet-label">You Won:</span>
                  <span className="u-bet-value">{betAmount * 2} TVARA</span>
                </div>
              </div>
            )}

            <div className="u-list">
              <div className="u-list-item">
                <Image className="u-item-image" src={item1Img}></Image>
                <div className="u-item-text">{llgToGetPaid}</div>
              </div>
              <div className="u-list-item">
                <Image className="u-item-image" src={item2Img}></Image>
                <div className="u-item-text">{llgDeposited}</div>
              </div>
            </div>

            {/* Blockchain Status */}
            <div className="u-chain-status">
              {submittingToChain && (
                <div className="u-chain-pending">
                  <span className="u-spinner">⏳</span>
                  <span>Connecting to Vara Network...</span>
                </div>
              )}

              {chainResult && chainResult.success && (
                <div className="u-chain-success">
                  <span>🎉 Victory recorded on Vara!</span>
                  {chainResult.explorerUrl && (
                    <a
                      href={chainResult.explorerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="u-chain-link"
                    >
                      View Wallet on Explorer →
                    </a>
                  )}
                  {connectedAddress && (
                    <span className="u-wallet-info">
                      Wallet: {formatAddressShort(connectedAddress)}
                    </span>
                  )}
                </div>
              )}

              {chainError && (
                <div className="u-chain-error">
                  <span>⚠️ {chainError}</span>
                  <button
                    className="u-retry-btn"
                    onClick={checkAndSubmit}
                    disabled={submittingToChain}
                  >
                    {walletConnected ? 'Retry' : 'Connect Wallet'}
                  </button>
                </div>
              )}
            </div>

            <div className="u-btn-group">
              <button className="u-button" disabled={loading} onClick={onClick}>
                {loading ? "Loading..." : "Return Home"}
              </button>
              <button
                className="u-button"
                disabled={loading}
                onClick={() => setRanking(true)}
              >
                Ranking
              </button>
            </div>
          </div>
        </div>
        <Ranking show={ranking} hideAction={() => setRanking(false)}></Ranking>
      </Modal.Body>
    </Modal>
  );
};

export default Victory;
