#![no_std]

use gstd::{msg, prelude::*, ActorId};
use parity_scale_codec::{Decode, Encode};
use scale_info::TypeInfo;

// Game result structure
#[derive(Debug, Clone, Encode, Decode, TypeInfo)]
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
    // Submit a new game result
    SubmitResult {
        player1: ActorId,
        player2: ActorId,
        winner: ActorId,
    },
    // Get all game results
    GetAllResults,
    // Get a specific game by ID
    GetGame { game_id: u64 },
    // Get total games count
    GetTotalGames,
}

// Output message types
#[derive(Debug, Encode, TypeInfo)]
pub enum ChessEvent {
    // Result was successfully stored
    ResultStored {
        game_id: u64,
        player1: ActorId,
        player2: ActorId,
        winner: ActorId,
    },
    // All game results
    AllResults(Vec<GameResult>),
    // Single game result
    GameResult(Option<GameResult>),
    // Total games count
    TotalGames(u64),
    // Error occurred
    Error(String),
}

// Initialize the contract
#[no_mangle]
extern "C" fn init() {
    unsafe {
        STATE = Some(ChessResultsState::default());
    }
    msg::reply(ChessEvent::TotalGames(0), 0).expect("Failed to send init reply");
}

// Handle incoming messages
#[no_mangle]
extern "C" fn handle() {
    let action: ChessAction = msg::load().expect("Failed to decode action");
    
    let state = unsafe { STATE.as_mut().expect("State not initialized") };
    
    let result = match action {
        ChessAction::SubmitResult { player1, player2, winner } => {
            // Verify winner is one of the players
            if winner != player1 && winner != player2 {
                ChessEvent::Error("Winner must be one of the players".into())
            } else {
                // Create new game result
                state.game_counter += 1;
                let game_result = GameResult {
                    game_id: state.game_counter,
                    player1,
                    player2,
                    winner,
                    timestamp: gstd::exec::block_timestamp(),
                };
                
                state.games.push(game_result);
                
                ChessEvent::ResultStored {
                    game_id: state.game_counter,
                    player1,
                    player2,
                    winner,
                }
            }
        }
        
        ChessAction::GetAllResults => {
            ChessEvent::AllResults(state.games.clone())
        }
        
        ChessAction::GetGame { game_id } => {
            let game = state.games.iter()
                .find(|g| g.game_id == game_id)
                .cloned();
            ChessEvent::GameResult(game)
        }
        
        ChessAction::GetTotalGames => {
            ChessEvent::TotalGames(state.game_counter)
        }
    };
    
    msg::reply(result, 0).expect("Failed to send reply");
}

// Read state (for queries)
#[no_mangle]
extern "C" fn state() {
    let state = unsafe { STATE.as_ref().expect("State not initialized") };
    msg::reply(state.games.clone(), 0).expect("Failed to share state");
}

