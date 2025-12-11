import { Modal } from "react-bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import "./Loser.scss";
import Ranking from "../Ranking/Ranking";
import { useState } from "react";

export const Loser = ({ show, msg, onClickDrawHome, betAmount, difficulty }) => {
  const [ranking, setRanking] = useState(false);
  const [loading, setLoading] = useState(false);

  const onClickHome = () => {
    if (loading) return;
    if (onClickDrawHome && typeof onClickDrawHome === 'function') {
      onClickDrawHome();
    }
    setLoading(true);
  }

  return (
    <Modal
      className="Loser"
      show={show}
      size="lg"
      aria-labelledby="contained-modal-title-vcenter"
      centered
    >
      <div className="u-container">
        <div className="u-msg">{msg}</div>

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
            <div className="u-bet-row lost">
              <span className="u-bet-label">Lost:</span>
              <span className="u-bet-value">{betAmount} TVARA</span>
            </div>
          </div>
        )}

        <div className="u-btn-group">
          <div
            className="u-btn-yes"
            onClick={onClickHome}
          >
            {loading ? "Loading..." : "Return Home"}
          </div>
          <div className="u-btn-no" onClick={() => setRanking(true)}>Ranking</div>
        </div>
      </div>
      <Ranking show={ranking} hideAction={() => setRanking(false)}></Ranking>
    </Modal>
  );
};

export default Loser;
