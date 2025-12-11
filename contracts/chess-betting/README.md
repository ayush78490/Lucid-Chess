# Chess Betting Smart Contract

A Vara Network (Gear Protocol) smart contract for chess game betting with AI opponents.

## Features

- **Variable Betting Amounts** based on difficulty:
  - AI Monkey: 10 TVARA
  - Beginner: 30 TVARA
  - Intermediate: 50 TVARA
  - Advanced: 80 TVARA

- **Automatic Payouts**: When players win, they receive 2x their bet (original bet + winnings)
- **Forfeit Handling**: Players who quit lose their bet to the contract
- **Contract Balance Management**: Owner can deposit/withdraw funds
- **Statistics Tracking**: Tracks total games, wins, and losses

## Contract Deployment

### Prerequisites

1. Install Rust and Cargo:
```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

2. Install wasm32 target:
```bash
rustup target add wasm32-unknown-unknown
```

3. Install Gear tools:
```bash
cargo install --git https://github.com/gear-tech/gear.git gear
```

### Build the Contract

```bash
cd contracts/chess-betting
chmod +x build.sh
./build.sh
```

This will create a WASM file at: `target/wasm32-unknown-unknown/release/chess_betting.wasm`

### Deploy to Vara Testnet

1. **Using Gear Idea** (Web UI):
   - Go to https://idea.gear-tech.io/
   - Connect your wallet
   - Click "Upload Program"
   - Upload the WASM file
   - Send **500 TVARA** with the initialization to fund the contract
   - Save the contract address

2. **Using Command Line**:
```bash
gear program upload \
  --code target/wasm32-unknown-unknown/release/chess_betting.wasm \
  --value 500000000000000 \
  --network testnet
```

## Contract Interaction

### Action Messages

#### 1. Start a Game
```rust
Action::StartGame { 
    difficulty: Difficulty::Beginner 
}
// Send with bet amount (e.g., 30 TVARA = 30000000000000)
```

#### 2. End a Game
```rust
Action::EndGame { 
    player_won: true  // or false
}
```

#### 3. Quit a Game
```rust
Action::QuitGame
// Player forfeits their bet
```

#### 4. Get Game Status
```rust
Action::GetGameStatus
```

#### 5. Get Contract Stats
```rust
Action::GetStats
```

#### 6. Deposit Funds (Owner Only)
```rust
Action::DepositFunds
// Send TVARA with this message
```

#### 7. Withdraw Funds (Owner Only)
```rust
Action::WithdrawFunds { amount: 100000000000000 }
// Amount in base units (1 TVARA = 10^12)
```

### Events Emitted

- `GameStarted`: When a game begins
- `GameEnded`: When a game finishes (with payout info)
- `PlayerQuit`: When a player forfeits
- `GameStatus`: Current game status response
- `Stats`: Contract statistics response
- `FundsDeposited`: When funds are added
- `FundsWithdrawn`: When funds are removed
- `Error`: When an error occurs

## Game Flow

1. **Player starts game**: 
   - Selects difficulty
   - Sends bet amount to contract
   - Contract validates and locks bet

2. **Player plays chess**:
   - Frontend game logic runs
   - Player completes the game or quits

3. **Game ends**:
   - **If player wins**: Contract sends 2x bet amount back
   - **If player loses**: Contract keeps the bet
   - **If player quits**: Contract keeps the bet (forfeit)

## Security Features

- Owner-only fund management
- Balance validation before accepting bets
- Active game checks prevent duplicate bets
- Automatic payout handling

## Integration with Frontend

See the `docs/CONTRACT_INTEGRATION.md` file for detailed frontend integration instructions.

## Testing

```bash
# Run unit tests
cargo test

# Run integration tests
cargo test --features integration-tests
```

## Contract State

The contract maintains:
- `owner`: Contract owner address
- `contract_balance`: Available TVARA for payouts
- `active_games`: Map of ongoing games
- `total_games_played`: Statistics counter
- `total_player_wins`: Win count
- `total_player_losses`: Loss count

## License

MIT
