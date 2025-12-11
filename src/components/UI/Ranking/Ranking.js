/* eslint-disable array-callback-return */
import { Component } from "react";
import RankingRow from "./RankingRow";
import "./Ranking.scss";
import { Modal } from "react-bootstrap";

export default class Ranking extends Component {
  constructor(props) {
    super(props);
    this.state = {
      rankData: []
    };
  }

  componentDidMount() {
    // Get ranking data from localStorage
    const rankData = this.getRankingData();
    this.setState({ rankData });
  }

  getRankingData() {
    try {
      // Get ranking from localStorage
      const stored = localStorage.getItem('chess_ranking');
      if (stored) {
        let rankData = JSON.parse(stored);

        // Sort by win/loss ratio, then by total wins
        rankData.sort((a, b) => {
          if ((b.won - b.lost) > (a.won - a.lost)) {
            return 1;
          } else if ((b.won - b.lost) < (a.won - a.lost)) {
            return -1;
          } else {
            return b.won - a.won;
          }
        });

        return rankData;
      }

      // Return demo data if no ranking exists
      return this.getDemoData();
    } catch (error) {
      console.error('Error loading ranking:', error);
      return this.getDemoData();
    }
  }

  getDemoData() {
    // Return some demo ranking data
    return [
      { username: 'Player1', won: 10, lost: 2, earn: 800 },
      { username: 'Player2', won: 8, lost: 3, earn: 500 },
      { username: 'Player3', won: 6, lost: 4, earn: 200 },
      { username: 'Player4', won: 5, lost: 5, earn: 0 },
      { username: 'Player5', won: 3, lost: 7, earn: -400 },
    ];
  }

  render() {
    return (
      <Modal
        className="Ranking"
        show={this.props.show}
        size="lg"
        aria-labelledby="contained-modal-title-vcenter"
        centered
      >
        <div className="ranking">
          <div className="ranking-title">Ranking Table</div>
          <div className="ranking-table">
            <div className="ranking-table-head">
              <div className="ranking-table-head-rank">Rank</div>
              <div className="ranking-table-head-name">User name</div>
              <div className="ranking-table-head-won">matches won/loss</div>
              <div className="ranking-table-head-earn">Earnings (TVARA)</div>
            </div>
            <div className="ranking-table-body">
              {this.state && this.state.rankData && this.state.rankData.length > 0
                ? this.state.rankData.map((item, index) => {
                  const info = {
                    name: item.username,
                    won: `${item.won} / ${item.lost}`,
                    earn: item.earn,
                    key: index,
                    index: index,
                  };

                  return <RankingRow {...info}></RankingRow>;
                })
                : <div style={{ color: '#fff', textAlign: 'center', padding: '20px' }}>
                  No ranking data available
                </div>}
            </div>
          </div>
          <div className="ranking-btn_choose" onClick={this.props.hideAction}>Back</div>
        </div>
      </Modal>
    );
  }
}
