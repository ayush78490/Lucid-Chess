#![no_std]

use gstd::{msg, prelude::*, ActorId, exec};
use parity_scale_codec::{Decode, Encode};
use scale_info::TypeInfo;

// Game result structure
#[derive(Debug, Clone, Encode, Decode, TypeInfo, Default)]
pub struct GameResult {
    pub game_id: u64,
    pub player1: ActorId,
    pub player2: ActorId,
    pub winner: ActorId,
    pub timestamp: u64,
}

// Contract state
static mut STATE: Option<ChessResultsState> = None;

#[derive(Default)]
pub struct ChessResultsState {
    pub games: Vec<GameResult>,
    pub game_counter: u64,
}

// Input message types
#[derive(Debug, Decode, TypeInfo)]
pub enum ChessAction {
    SubmitResult {
        player1: ActorId,
        player2: ActorId,
        winner: ActorId,
    },
    GetAllResults,
    GetGame { game_id: u64 },
    GetTotalGames,
}

// Output message types
#[derive(Debug, Encode, TypeInfo)]
pub enum ChessEvent {
    ResultStored {
        game_id: u64,
        player1: ActorId,
        player2: ActorId,
        winner: ActorId,
    },
    AllResults(Vec<GameResult>),
    GameResult(Option<GameResult>),
    TotalGames(u64),
    Error(String),
}

#[no_mangle]
extern "C" fn init() {
    unsafe {
        STATE = Some(ChessResultsState::default());
    }
}

#[no_mangle]
extern "C" fn handle() {
    let action: ChessAction = msg::load().expect("Failed to decode");
    let state = unsafe { STATE.as_mut().expect("Not initialized") };
    
    let result = match action {
        ChessAction::SubmitResult { player1, player2, winner } => {
            if winner != player1 && winner != player2 {
                ChessEvent::Error("Winner must be a player".into())
            } else {
                state.game_counter += 1;
                let game = GameResult {
                    game_id: state.game_counter,
                    player1,
                    player2,
                    winner,
                    timestamp: exec::block_timestamp(),
                };
                state.games.push(game);
                ChessEvent::ResultStored {
                    game_id: state.game_counter,
                    player1,
                    player2,
                    winner,
                }
            }
        }
        ChessAction::GetAllResults => ChessEvent::AllResults(state.games.clone()),
        ChessAction::GetGame { game_id } => {
            ChessEvent::GameResult(state.games.iter().find(|g| g.game_id == game_id).cloned())
        }
        ChessAction::GetTotalGames => ChessEvent::TotalGames(state.game_counter),
    };
    
    msg::reply(result, 0).expect("Failed to reply");
}

#[no_mangle]
extern "C" fn state() {
    let state = unsafe { STATE.as_ref().expect("Not initialized") };
    msg::reply(&state.games, 0).expect("Failed");
}

