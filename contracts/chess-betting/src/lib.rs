#![no_std]

use gstd::{collections::BTreeMap, exec, msg, prelude::*, ActorId};
use parity_scale_codec::{Decode, Encode};
use scale_info::TypeInfo;

/// Difficulty levels for the chess game
#[derive(Debug, Clone, Copy, Encode, Decode, TypeInfo, PartialEq, Eq)]
pub enum Difficulty {
    AIMonkey,      // 10 TVARA
    Beginner,      // 30 TVARA
    Intermediate,  // 50 TVARA
    Advanced,      // 80 TVARA
}

impl Difficulty {
    /// Get the bet amount for this difficulty level (in TVARA units: 1 TVARA = 10^12)
    pub fn bet_amount(&self) -> u128 {
        match self {
            Difficulty::AIMonkey => 10_000_000_000_000,      // 10 TVARA
            Difficulty::Beginner => 30_000_000_000_000,      // 30 TVARA
            Difficulty::Intermediate => 50_000_000_000_000,  // 50 TVARA
            Difficulty::Advanced => 80_000_000_000_000,      // 80 TVARA
        }
    }
}

/// Game status
#[derive(Debug, Clone, Copy, Encode, Decode, TypeInfo, PartialEq, Eq)]
pub enum GameStatus {
    NotStarted,
    InProgress,
    PlayerWon,
    PlayerLost,
    PlayerQuit,
}

/// Active game session
#[derive(Debug, Clone, Encode, Decode, TypeInfo)]
pub struct GameSession {
    pub player: ActorId,
    pub difficulty: Difficulty,
    pub bet_amount: u128,
    pub status: GameStatus,
    pub started_at: u64,
}

/// Contract state
#[derive(Debug, Default, Encode, Decode, TypeInfo)]
pub struct ChessBetting {
    pub owner: ActorId,
    pub contract_balance: u128,
    pub active_games: BTreeMap<ActorId, GameSession>,
    pub total_games_played: u64,
    pub total_player_wins: u64,
    pub total_player_losses: u64,
}

static mut CONTRACT: Option<ChessBetting> = None;

impl ChessBetting {
    /// Initialize a new contract
    fn init(owner: ActorId, initial_balance: u128) -> Self {
        Self {
            owner,
            contract_balance: initial_balance,
            active_games: BTreeMap::new(),
            total_games_played: 0,
            total_player_wins: 0,
            total_player_losses: 0,
        }
    }

    /// Get mutable reference to contract
    fn get_mut() -> &'static mut Self {
        unsafe { CONTRACT.as_mut().expect("Contract not initialized") }
    }

    /// Get immutable reference to contract
    fn get() -> &'static Self {
        unsafe { CONTRACT.as_ref().expect("Contract not initialized") }
    }
}

/// Messages that can be sent to the contract
#[derive(Debug, Encode, Decode, TypeInfo)]
pub enum Action {
    /// Start a new game with the specified difficulty
    StartGame { difficulty: Difficulty },
    
    /// End the game with the result (true = player won, false = player lost)
    EndGame { player_won: bool },
    
    /// Player quits the game (loses the bet)
    QuitGame,
    
    /// Get the current game status
    GetGameStatus,
    
    /// Get contract statistics
    GetStats,
    
    /// Owner only: Deposit funds to contract
    DepositFunds,
    
    /// Owner only: Withdraw funds from contract
    WithdrawFunds { amount: u128 },
}

/// Events emitted by the contract
#[derive(Debug, Encode, Decode, TypeInfo)]
pub enum Event {
    /// Game started successfully
    GameStarted {
        player: ActorId,
        difficulty: Difficulty,
        bet_amount: u128,
    },
    
    /// Game ended
    GameEnded {
        player: ActorId,
        player_won: bool,
        payout: u128,
    },
    
    /// Player quit the game
    PlayerQuit {
        player: ActorId,
        forfeited_amount: u128,
    },
    
    /// Current game status
    GameStatus {
        status: GameStatus,
        difficulty: Option<Difficulty>,
        bet_amount: u128,
    },
    
    /// Contract statistics
    Stats {
        contract_balance: u128,
        total_games: u64,
        player_wins: u64,
        player_losses: u64,
    },
    
    /// Funds deposited
    FundsDeposited {
        amount: u128,
        new_balance: u128,
    },
    
    /// Funds withdrawn
    FundsWithdrawn {
        amount: u128,
        new_balance: u128,
    },
    
    /// Error occurred
    Error(String),
}

#[no_mangle]
extern "C" fn init() {
    // Initialize contract with owner address
    let owner = msg::source();
    let initial_balance = msg::value();
    
    let contract = ChessBetting::init(owner, initial_balance);
    unsafe { CONTRACT = Some(contract) };
}

#[no_mangle]
extern "C" fn handle() {
    let action: Action = msg::load().expect("Failed to decode Action");
    let contract = ChessBetting::get_mut();
    let player = msg::source();
    
    match action {
        Action::StartGame { difficulty } => {
            // Check if player already has an active game
            if contract.active_games.contains_key(&player) {
                msg::reply(Event::Error("You already have an active game".to_string()), 0)
                    .expect("Failed to send reply");
                return;
            }
            
            let bet_amount = difficulty.bet_amount();
            let received_amount = msg::value();
            
            // Verify the player sent the correct bet amount
            if received_amount < bet_amount {
                msg::reply(
                    Event::Error(format!(
                        "Insufficient bet amount. Required: {}, Received: {}",
                        bet_amount, received_amount
                    )),
                    0,
                )
                .expect("Failed to send reply");
                return;
            }
            
            // Check if contract has enough balance to cover potential payout
            if contract.contract_balance < bet_amount {
                msg::reply(
                    Event::Error("Contract has insufficient funds for this bet".to_string()),
                    0,
                )
                .expect("Failed to send reply");
                return;
            }
            
            // Create new game session
            let game = GameSession {
                player,
                difficulty,
                bet_amount,
                status: GameStatus::InProgress,
                started_at: exec::block_timestamp(),
            };
            
            contract.active_games.insert(player, game);
            contract.contract_balance += bet_amount;
            
            msg::reply(
                Event::GameStarted {
                    player,
                    difficulty,
                    bet_amount,
                },
                0,
            )
            .expect("Failed to send reply");
        }
        
        Action::EndGame { player_won } => {
            // Get the active game
            let game = match contract.active_games.get_mut(&player) {
                Some(g) => g,
                None => {
                    msg::reply(Event::Error("No active game found".to_string()), 0)
                        .expect("Failed to send reply");
                    return;
                }
            };
            
            if game.status != GameStatus::InProgress {
                msg::reply(Event::Error("Game is not in progress".to_string()), 0)
                    .expect("Failed to send reply");
                return;
            }
            
            let bet_amount = game.bet_amount;
            let payout = if player_won {
                // Player wins: return bet + equal amount from contract
                game.status = GameStatus::PlayerWon;
                contract.total_player_wins += 1;
                contract.contract_balance -= bet_amount;
                bet_amount * 2 // Return player's bet + winnings
            } else {
                // Player loses: contract keeps the bet
                game.status = GameStatus::PlayerLost;
                contract.total_player_losses += 1;
                0 // No payout
            };
            
            contract.total_games_played += 1;
            contract.active_games.remove(&player);
            
            // Send payout if player won
            if payout > 0 {
                msg::send(player, b"Payout", payout).expect("Failed to send payout");
            }
            
            msg::reply(
                Event::GameEnded {
                    player,
                    player_won,
                    payout,
                },
                0,
            )
            .expect("Failed to send reply");
        }
        
        Action::QuitGame => {
            // Get the active game
            let game = match contract.active_games.remove(&player) {
                Some(g) => g,
                None => {
                    msg::reply(Event::Error("No active game found".to_string()), 0)
                        .expect("Failed to send reply");
                    return;
                }
            };
            
            if game.status != GameStatus::InProgress {
                msg::reply(Event::Error("Game is not in progress".to_string()), 0)
                    .expect("Failed to send reply");
                return;
            }
            
            let forfeited_amount = game.bet_amount;
            
            // Contract keeps the forfeited bet
            contract.total_games_played += 1;
            contract.total_player_losses += 1;
            
            msg::reply(
                Event::PlayerQuit {
                    player,
                    forfeited_amount,
                },
                0,
            )
            .expect("Failed to send reply");
        }
        
        Action::GetGameStatus => {
            let (status, difficulty, bet_amount) = match contract.active_games.get(&player) {
                Some(game) => (game.status, Some(game.difficulty), game.bet_amount),
                None => (GameStatus::NotStarted, None, 0),
            };
            
            msg::reply(
                Event::GameStatus {
                    status,
                    difficulty,
                    bet_amount,
                },
                0,
            )
            .expect("Failed to send reply");
        }
        
        Action::GetStats => {
            msg::reply(
                Event::Stats {
                    contract_balance: contract.contract_balance,
                    total_games: contract.total_games_played,
                    player_wins: contract.total_player_wins,
                    player_losses: contract.total_player_losses,
                },
                0,
            )
            .expect("Failed to send reply");
        }
        
        Action::DepositFunds => {
            // Only owner can deposit funds
            if player != contract.owner {
                msg::reply(Event::Error("Only owner can deposit funds".to_string()), 0)
                    .expect("Failed to send reply");
                return;
            }
            
            let amount = msg::value();
            contract.contract_balance += amount;
            
            msg::reply(
                Event::FundsDeposited {
                    amount,
                    new_balance: contract.contract_balance,
                },
                0,
            )
            .expect("Failed to send reply");
        }
        
        Action::WithdrawFunds { amount } => {
            // Only owner can withdraw funds
            if player != contract.owner {
                msg::reply(Event::Error("Only owner can withdraw funds".to_string()), 0)
                    .expect("Failed to send reply");
                return;
            }
            
            if amount > contract.contract_balance {
                msg::reply(Event::Error("Insufficient contract balance".to_string()), 0)
                    .expect("Failed to send reply");
                return;
            }
            
            contract.contract_balance -= amount;
            msg::send(contract.owner, b"Withdrawal", amount).expect("Failed to send withdrawal");
            
            msg::reply(
                Event::FundsWithdrawn {
                    amount,
                    new_balance: contract.contract_balance,
                },
                0,
            )
            .expect("Failed to send reply");
        }
    }
}

#[no_mangle]
extern "C" fn state() {
    let contract = ChessBetting::get();
    msg::reply(contract, 0).expect("Failed to share state");
}

/// Metadata for the contract
pub mod metadata {
    use super::*;
    use gmeta::{In, InOut, Metadata, Out};

    pub struct ContractMetadata;

    impl Metadata for ContractMetadata {
        type Init = In<()>;
        type Handle = InOut<Action, Event>;
        type Reply = Out<Event>;
        type Others = ();
        type Signal = ();
        type State = Out<ChessBetting>;
    }
}
