// Chess Results Smart Contract for Vara Network
// Copy this entire code into IDEA Portal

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
static mut STATE: Option<ContractState> = None;

#[derive(Default)]
pub struct ContractState {
    pub games: Vec<GameResult>,
    pub game_counter: u64,
}

// Actions the contract can perform
#[derive(Debug, Decode, TypeInfo)]
pub enum Action {
    SubmitResult { player1: ActorId, player2: ActorId, winner: ActorId },
    GetAllResults,
    GetTotalGames,
}

// Events the contract emits
#[derive(Debug, Encode, TypeInfo)]
pub enum Event {
    ResultStored { game_id: u64, winner: ActorId },
    AllResults(Vec<GameResult>),
    TotalGames(u64),
    Error(String),
}

#[no_mangle]
extern "C" fn init() {
    unsafe { STATE = Some(ContractState::default()); }
}

#[no_mangle]
extern "C" fn handle() {
    let action: Action = msg::load().expect("Failed to load action");
    let state = unsafe { STATE.as_mut().expect("Not initialized") };
    
    let event = match action {
        Action::SubmitResult { player1, player2, winner } => {
            if winner != player1 && winner != player2 {
                Event::Error("Winner must be a player".into())
            } else {
                state.game_counter += 1;
                state.games.push(GameResult {
                    game_id: state.game_counter,
                    player1,
                    player2,
                    winner,
                    timestamp: exec::block_timestamp(),
                });
                Event::ResultStored { game_id: state.game_counter, winner }
            }
        }
        Action::GetAllResults => Event::AllResults(state.games.clone()),
        Action::GetTotalGames => Event::TotalGames(state.game_counter),
    };
    
    msg::reply(event, 0).expect("Failed to reply");
}

#[no_mangle]
extern "C" fn state() {
    let state = unsafe { STATE.as_ref().expect("Not initialized") };
    msg::reply(&state.games, 0).expect("Failed to share state");
}

