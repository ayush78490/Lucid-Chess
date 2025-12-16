# Chess Betting Smart Contract - Complete Documentation

**Version:** 0.1.0  
**Platform:** Vara Network (Gear Protocol)  
**Language:** Rust → WebAssembly  
**Current Deployment:** `0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6`

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Contract Logic](#contract-logic)
3. [Data Structures](#data-structures)
4. [Contract Functions](#contract-functions)
5. [Game Flow](#game-flow)
6. [Build Process](#build-process)
7. [Deployment Guide](#deployment-guide)
8. [Script Reference](#script-reference)
9. [Integration Guide](#integration-guide)

---

# Architecture Overview

## System Design

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React)                      │
│                    Chess Game Interface                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       │ @gear-js/api
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                    Vara Network                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         Chess Betting Smart Contract (WASM)            │ │
│  │                                                          │ │
│  │  Components:                                            │ │
│  │  • State Management (ChessBetting struct)               │ │
│  │  • Game Sessions (BTreeMap<ActorId, GameSession>)       │ │
│  │  • Betting Logic (difficulty-based amounts)             │ │
│  │  • Payout System (2x on win, forfeit on loss/quit)     │ │
│  │  • Statistics Tracking                                  │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Technology Stack

- **Smart Contract**: Rust + Gear Protocol SDK (`gstd`)
- **Compilation Target**: WebAssembly (WASM)
- **Network**: Vara Network (Substrate-based blockchain)
- **Deployment**: Automated via Node.js + `@gear-js/api`
- **Frontend Integration**: `@gear-js/api` + Polkadot wallet extensions

## Contract Dependencies

```toml
[dependencies]
gstd = "1.4.1"                                    # Gear standard library
gmeta = "1.4.1"                                   # Metadata generation
parity-scale-codec = { version = "3" }            # Encoding/decoding
scale-info = { version = "2" }                    # Type information

[build-dependencies]
gear-wasm-builder = "1.4.1"                       # WASM builder
```

---

# Contract Logic

## Core Concepts

### 1. Difficulty-Based Betting

Each AI difficulty level has a fixed bet amount:

| Difficulty | Bet Amount | Payout (if win) |
|-----------|-----------|----------------|
| AIMonkey | 10 TVARA | 20 TVARA |
| Beginner | 30 TVARA | 60 TVARA |
| Intermediate | 50 TVARA | 100 TVARA |
| Advanced | 80 TVARA | 160 TVARA |

**Payout Formula:** `bet_amount × 2` (player gets original bet + equal winnings)

### 2. Contract Balance Management

```rust
// Initial contract balance: 500 TVARA (set at deployment)
// 
// Flow:
// Player bets: contract_balance += bet_amount
// Player wins:  contract_balance -= bet_amount (pays 2x total)
// Player loses: contract_balance unchanged (keeps bet)
// Player quits: contract_balance unchanged (keeps bet)
```

### 3. Game State Machine

```
┌──────────────┐
│  NotStarted  │ ◄─── Initial state
└──────┬───────┘
       │ StartGame + bet
       ▼
┌──────────────┐
│  InProgress  │ ◄─── Active game
└──────┬───────┘
       │
       ├─── EndGame(player_won: true)  ──► PlayerWon  ──► Payout 2x
       ├─── EndGame(player_won: false) ──► PlayerLost ──► No payout
       └─── QuitGame                   ──► PlayerQuit ──► No payout
```

### 4. Security Rules

- ✅ **One game per player**: Cannot start new game while one is active
- ✅ **Balance validation**: Contract checks if it can cover potential payout before accepting bet
- ✅ **Bet amount verification**: Must send exact amount for selected difficulty
- ✅ **State checks**: Actions only valid in appropriate game states
- ✅ **Owner-only admin**: Only deployer can deposit/withdraw funds

---

# Data Structures

## Main Contract State

```rust
pub struct ChessBetting {
    pub owner: ActorId,                               // Contract deployer
    pub contract_balance: u128,                       // Internal balance tracking
    pub active_games: BTreeMap<ActorId, GameSession>, // Current games
    pub total_games_played: u64,                      // Total completed games
    pub total_player_wins: u64,                       // Win count
    pub total_player_losses: u64,                     // Loss count
}
```

## Game Session

```rust
pub struct GameSession {
    pub player: ActorId,         // Player's blockchain address
    pub difficulty: Difficulty,  // Selected AI level
    pub bet_amount: u128,        // Amount wagered (in base units)
    pub status: GameStatus,      // Current state
    pub started_at: u64,         // Block timestamp
}
```

## Enums

```rust
// AI Difficulty levels
pub enum Difficulty {
    AIMonkey,      // 10 TVARA
    Beginner,      // 30 TVARA
    Intermediate,  // 50 TVARA
    Advanced,      // 80 TVARA
}

// Game status
pub enum GameStatus {
    NotStarted,
    InProgress,
    PlayerWon,
    PlayerLost,
    PlayerQuit,
}
```

---

# Contract Functions

## Player Actions

### `StartGame`
**Parameters:** `{ difficulty: Difficulty }`  
**Value:** Must send bet amount (e.g., 30 TVARA for Beginner)

**Logic:**
1. Check player has no active game
2. Verify sent amount matches difficulty
3. Verify contract can cover potential payout
4. Create game session
5. Add bet to contract balance
6. Emit `GameStarted` event

**Example:**
```javascript
{
  StartGame: { difficulty: 'Beginner' }
}
// Send 30,000,000,000,000 units (30 TVARA)
```

---

### `EndGame`
**Parameters:** `{ player_won: bool }`  
**Value:** None

**Logic:**
1. Get active game for player
2. Verify game is in progress
3. If `player_won = true`:
   - Subtract bet from contract balance
   - Send 2× bet to player
   - Increment win counter
4. If `player_won = false`:
   - Keep bet in contract
   - Increment loss counter
5. Remove game from active games
6. Increment total games counter
7. Emit `GameEnded` event

**Example:**
```javascript
{
  EndGame: { player_won: true }
}
```

---

### `QuitGame`
**Parameters:** None  
**Value:** None

**Logic:**
1. Get active game for player
2. Verify game is in progress
3. Contract keeps the bet (forfeit)
4. Increment loss counter
5. Increment total games counter
6. Remove game from active games
7. Emit `PlayerQuit` event

**Example:**
```javascript
{ QuitGame: null }
```

---

## Query Actions

### `GetGameStatus`
**Returns:** Current game status for caller

**Response:**
```rust
GameStatus {
    status: GameStatus,
    difficulty: Option<Difficulty>,
    bet_amount: u128,
}
```

---

### `GetStats`
**Returns:** Contract statistics

**Response:**
```rust
Stats {
    contract_balance: u128,
    total_games: u64,
    player_wins: u64,
    player_losses: u64,
}
```

---

## Owner-Only Actions

### `DepositFunds`
**Parameters:** None  
**Value:** Amount to deposit  
**Restriction:** Owner only

**Logic:**
1. Verify caller is owner
2. Add sent value to contract balance
3. Emit `FundsDeposited` event

---

### `WithdrawFunds`
**Parameters:** `{ amount: u128 }`  
**Value:** None  
**Restriction:** Owner only

**Logic:**
1. Verify caller is owner
2. Check sufficient contract balance
3. Subtract from contract balance
4. Send amount to owner
5. Emit `FundsWithdrawn` event

---

# Game Flow

## Complete Game Lifecycle

### 1. **Pre-Game: Contract Deployment**
```
Owner deploys contract with 500 TVARA
  ↓
Contract initialized with owner address
  ↓
Contract ready to accept bets
```

### 2. **Game Start**
```
Player selects difficulty (e.g., Beginner)
  ↓
Frontend sends StartGame message + 30 TVARA
  ↓
Contract validates:
  • No active game exists
  • Correct bet amount sent
  • Contract has 30+ TVARA to cover payout
  ↓
Contract creates GameSession (status: InProgress)
  ↓
Contract balance: 500 + 30 = 530 TVARA
  ↓
Player plays chess game
```

### 3. **Game End: Player Wins**
```
Player checkmates AI
  ↓
Frontend sends EndGame { player_won: true }
  ↓
Contract:
  • Subtracts 30 from balance (530 - 30 = 500)
  • Sends 60 TVARA to player (30 bet + 30 winnings)
  • Updates stats: total_games++, player_wins++
  • Removes game session
  ↓
Player receives 60 TVARA
Contract balance: 500 TVARA
```

### 4. **Game End: Player Loses**
```
AI checkmates player
  ↓
Frontend sends EndGame { player_won: false }
  ↓
Contract:
  • Keeps the 30 TVARA bet
  • No payout to player
  • Updates stats: total_games++, player_losses++
  • Removes game session
  ↓
Player receives nothing
Contract balance: 530 TVARA
```

### 5. **Game End: Player Quits**
```
Player clicks quit button
  ↓
Frontend sends QuitGame
  ↓
Contract:
  • Keeps the 30 TVARA bet (forfeit)
  • No payout to player
  • Updates stats: total_games++, player_losses++
  • Removes game session
  ↓
Player forfeits 30 TVARA
Contract balance: 530 TVARA
```

---

# Build Process

## Prerequisites

```bash
# 1. Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# 2. Add WASM target
rustup target add wasm32-unknown-unknown

# 3. Install Node.js dependencies (for deployment)
npm install
```

## Build Pipeline

### Step 1: Cargo Build
```bash
cd contracts/chess-betting
cargo build --release
```

**What happens:**
1. `build.rs` runs `gear-wasm-builder::build()`
2. Compiles `src/lib.rs` to WASM
3. Applies optimizations (LTO, size optimization)
4. Generates two files:
   - `target/wasm32-unknown-unknown/release/chess_betting.opt.wasm` (optimized binary)
   - `target/wasm32-gear/release/chess_betting.meta.wasm` (metadata)

### Step 2: Generate Metadata (Optional)
```bash
./generate-metadata.sh
```

**Output:**
- `chess_betting.meta.wasm` - Type information for frontend integration
- `metadata.json` - Human-readable contract interface

### Build Optimizations

From `Cargo.toml`:
```toml
[profile.release]
lto = true          # Link-time optimization (reduces size)
opt-level = "s"     # Optimize for size
```

**Result:** Typically ~20-30 KB WASM file

---

# Deployment Guide

## Environment Setup

### 1. Create `.env` file
```bash
cd contracts/chess-betting
cp .env.example .env
```

### 2. Configure `.env`
```env
# Your wallet private key (KEEP SECRET!)
# Format: 12-word mnemonic OR 0x hex key
WALLET_PRIVATE_KEY=word1 word2 word3 ... word12

# Network selection
NETWORK=testnet  # or mainnet

# Auto-filled after deployment
CONTRACT_ADDRESS=
```

### 3. Fund Your Wallet

**Testnet:**
- Get free TVARA: https://idea.gear-tech.io/account
- Need: **505+ TVARA** (500 for contract + 5 for gas)

**Mainnet:**
- Purchase VARA tokens
- Need: **505+ VARA**

---

## Deployment Methods

### Method 1: Automated (Recommended)

```bash
# Build contract
cargo build --release

# Deploy to testnet
npm run deploy:testnet

# Or deploy to mainnet
npm run deploy:mainnet
```

**What `deploy.js` does:**
1. Connects to Vara Network
2. Loads wallet from `.env`
3. Checks balance (needs 505+ TVARA)
4. Reads WASM file
5. Calculates gas requirements
6. Uploads contract with 500 TVARA initial funding
7. Waits for finalization
8. Returns contract address

**Output:**
```
🎉 CONTRACT DEPLOYED SUCCESSFULLY!

Contract Address: 0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6
Network: testnet
Initial Fund: 500 TVARA
Deployer: kGkLEU3e3XXkJp2WK4eNpVmSab5xUNL9QtmLPh8QfCL2EgotW

📝 Next Steps:
1. Update frontend: CONTRACT_ADDRESS = '0x36d1a...'
2. View on Gear Idea: https://idea.gear-tech.io/programs/0x36d1a...
3. Save address: echo "CONTRACT_ADDRESS=0x36d1a..." >> .env
```

---

### Method 2: Manual (via Gear Idea)

1. **Build contract:**
   ```bash
   cargo build --release
   ```

2. **Go to Gear Idea:**
   - Testnet: https://idea.gear-tech.io/
   - Mainnet: https://idea.vara.network/

3. **Upload Program:**
   - Connect wallet (SubWallet/Talisman/Polkadot.js)
   - Click "Upload Program"
   - Select: `target/wasm32-unknown-unknown/release/chess_betting.opt.wasm`
   - Upload metadata (optional): `target/wasm32-gear/release/chess_betting.meta.wasm`
   
4. **Set Initial Value:**
   - Enter: `500000000000000` (500 TVARA in base units)
   - Or: Use the decimal input: `500 TVARA`

5. **Submit:**
   - Review transaction
   - Approve in wallet
   - Wait for confirmation

6. **Save Address:**
   - Copy program ID from confirmation
   - Add to `.env`: `CONTRACT_ADDRESS=0x...`

---

## Post-Deployment Verification

### Verify Deployment
```bash
node verify-contract.js
```

**Expected output:**
```
✅ Contract exists on chain
💰 Balance: 500 TVARA
📊 Status: Active
```

### Query Contract State
```bash
node query-contract.js
```

**Expected output:**
```
📊 Contract Statistics:
   Contract Balance: 500 TVARA
   Total Games: 0
   Player Wins: 0
   Player Losses: 0
   Active Games: 0
```

### View on Explorer
```bash
# Testnet
https://idea.gear-tech.io/programs/<CONTRACT_ADDRESS>?node=wss://testnet.vara.network

# Mainnet
https://idea.vara.network/programs/<CONTRACT_ADDRESS>?node=wss://rpc.vara.network
```

---

# Script Reference

## Available Scripts

| Script | Purpose | Usage |
|--------|---------|-------|
| `deploy.js` | Deploy contract | `npm run deploy:testnet` |
| `verify-contract.js` | Verify deployment | `node verify-contract.js` |
| `query-contract.js` | Get contract stats | `node query-contract.js` |
| `read-contract-state.js` | Full state dump | `node read-contract-state.js` |
| `fund-cli.js` | Add funds to contract | `node fund-cli.js` |
| `generate-metadata.sh` | Generate metadata | `./generate-metadata.sh` |

## Common Workflows

### Deploy New Contract
```bash
cargo build --release
npm run deploy:testnet
node verify-contract.js
```

### Check Contract Health
```bash
node query-contract.js
```

### Add Funds
```bash
node fund-cli.js
# Follow prompts to send TVARA to contract
```

### After Code Changes
```bash
./generate-metadata.sh
cargo build --release
npm run deploy:testnet
# Update .env with new contract address
```

---

# Integration Guide

## Frontend Integration

### Install Dependencies
```bash
npm install @gear-js/api @polkadot/extension-dapp
```

### Connect to Contract
```javascript
import { GearApi, decodeAddress } from '@gear-js/api';
import { web3FromAddress } from '@polkadot/extension-dapp';

const CONTRACT_ADDRESS = '0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6';
const RPC_ENDPOINT = 'wss://testnet.vara.network';

// Initialize API
const api = await GearApi.create({ providerAddress: RPC_ENDPOINT });
```

### Start Game
```javascript
const difficulty = 'Beginner'; // or AIMonkey, Intermediate, Advanced
const betAmounts = {
  AIMonkey: 10_000_000_000_000,      // 10 TVARA
  Beginner: 30_000_000_000_000,      // 30 TVARA
  Intermediate: 50_000_000_000_000,  // 50 TVARA
  Advanced: 80_000_000_000_000,      // 80 TVARA
};

const message = {
  destination: CONTRACT_ADDRESS,
  payload: { StartGame: { difficulty } },
  gasLimit: 100_000_000_000,
  value: betAmounts[difficulty],
};

const injector = await web3FromAddress(userAddress);
await api.message.send(message, { signer: injector.signer });
```

### End Game
```javascript
const message = {
  destination: CONTRACT_ADDRESS,
  payload: { EndGame: { player_won: true } }, // or false
  gasLimit: 100_000_000_000,
  value: 0,
};

await api.message.send(message, { signer: injector.signer });
```

### Query Stats
```javascript
const message = {
  destination: CONTRACT_ADDRESS,
  payload: { GetStats: null },
  gasLimit: 100_000_000_000,
  value: 0,
};

// Read state directly
const state = await api.programState.read({ programId: CONTRACT_ADDRESS });
console.log('Contract Balance:', state.contract_balance);
console.log('Total Games:', state.total_games_played);
```

---

## Event Handling

### Listen for Events
```javascript
api.gearEvents.subscribeToGearEvent('UserMessageSent', ({ data }) => {
  const { message } = data;
  
  if (message.destination.toHex() === CONTRACT_ADDRESS) {
    const payload = message.payload.toHex();
    // Decode and handle events
    console.log('Contract event:', payload);
  }
});
```

### Event Types
- `GameStarted` - Game began successfully
- `GameEnded` - Game finished (includes payout info)
- `PlayerQuit` - Player forfeited
- `GameStatus` - Status query response
- `Stats` - Statistics query response
- `Error` - Error occurred

---

## Security Considerations

### Smart Contract Security
- ✅ No direct private key handling (uses wallet signatures)
- ✅ Owner-only admin functions
- ✅ Balance validation before accepting bets
- ✅ State-based access control
- ✅ Overflow-safe arithmetic (Rust guarantees)

### Deployment Security
- ⚠️ **Never commit `.env` to git** (in `.gitignore`)
- ⚠️ **Use hardware wallet for mainnet**
- ⚠️ **Use multi-sig for contract owner on mainnet**
- ⚠️ **Audit code before mainnet deployment**

### Frontend Security
- ✅ All transactions require user signature
- ✅ Display bet amounts clearly before transactions
- ✅ Show gas estimates
- ✅ Validate user input
- ✅ Handle wallet disconnection gracefully

---

## Troubleshooting

### Build Errors

**Error:** `wasm32-unknown-unknown target not found`
```bash
rustup target add wasm32-unknown-unknown
```

**Error:** `gear-wasm-builder not found`
```bash
# Check Cargo.toml has:
[build-dependencies]
gear-wasm-builder = "1.4.1"
```

### Deployment Errors

**Error:** `Insufficient balance`
- Get testnet TVARA: https://idea.gear-tech.io/account
- Need: 505+ TVARA (500 + gas)

**Error:** `WASM file not found`
```bash
cargo build --release
ls target/wasm32-unknown-unknown/release/chess_betting.opt.wasm
```

**Error:** `Private key invalid`
- Check `.env` format: 12-word mnemonic OR `0x` hex key
- Ensure no extra spaces

### Runtime Errors

**Error:** `Already have active game`
- Player can only have one game at a time
- Must finish or quit current game first

**Error:** `Insufficient bet amount`
- Must send exact amount for difficulty
- No partial bets allowed

**Error:** `Contract has insufficient funds`
- Contract balance too low to cover payout
- Owner needs to fund contract: `node fund-cli.js`

---

## Appendix

### Unit Conversion

```javascript
// 1 TVARA = 1,000,000,000,000 base units
const tvaraToUnits = (tvara) => BigInt(Math.floor(tvara * 1e12));
const unitsToTvara = (units) => Number(units) / 1e12;

// Examples:
tvaraToUnits(500)  // 500000000000000
unitsToTvara(30000000000000)  // 30
```

### Network Endpoints

```javascript
const NETWORKS = {
  testnet: {
    rpc: 'wss://testnet.vara.network',
    explorer: 'https://idea.gear-tech.io',
  },
  mainnet: {
    rpc: 'wss://rpc.vara.network',
    explorer: 'https://idea.vara.network',
  },
};
```

### Contract Addresses

```javascript
// Update after each deployment
const CONTRACTS = {
  testnet: '0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6',
  mainnet: '', // Deploy to mainnet when ready
};
```

---

**Documentation Version:** 1.0  
**Last Updated:** 2025-12-16  
**Contract Version:** 0.1.0  
**License:** MIT
