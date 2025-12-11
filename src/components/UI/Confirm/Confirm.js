import { Modal } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useBetting } from "../../../context/BettingContext";
import "bootstrap/dist/css/bootstrap.min.css";
import "./Confirm.scss";

export const Confirm = ({ show, msg, path, hideAction, onQuitGame, betAmount, difficulty }) => {
  const navigate = useNavigate();
  const { clearBet, recordBetResult } = useBetting();

  const handleConfirm = async () => {
    // Call the quit handler if provided (for blockchain integration)
    if (onQuitGame && typeof onQuitGame === 'function') {
      await onQuitGame();
    }

    // Record the bet as lost when quitting
    recordBetResult('quit');
    // Clear the current bet
    clearBet();
    // Navigate to the specified path
    navigate(path);
  };

  return (
    <Modal
      className="Confirm"
      show={show}
      size="lg"
      aria-labelledby="contained-modal-title-vcenter"
      centered
    >
      <div className="u-container">
        <div className="u-msg">{msg}</div>

        {/* Show bet loss warning if there's an active bet */}
        {betAmount && betAmount > 0 && (
          <div className="u-bet-warning">
            <div className="u-warning-icon">⚠️</div>
            <div className="u-bet-details">
              <div className="u-bet-row">
                <span className="u-bet-label">Difficulty:</span>
                <span className="u-bet-value">{difficulty || 'N/A'}</span>
              </div>
              <div className="u-bet-row">
                <span className="u-bet-label">Your Bet:</span>
                <span className="u-bet-value">{betAmount} TVARA</span>
              </div>
              <div className="u-bet-row warning">
                <span className="u-bet-label">You will lose:</span>
                <span className="u-bet-value">{betAmount} TVARA</span>
              </div>
            </div>
          </div>
        )}

        <div className="u-btn-group">
          <div className="u-btn-yes" onClick={handleConfirm}>
            {betAmount > 0 ? "Quit & Forfeit Bet" : "Yes"}
          </div>
          <div className="u-btn-no" onClick={hideAction}>
            {betAmount > 0 ? "Continue Playing" : "No"}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default Confirm;
