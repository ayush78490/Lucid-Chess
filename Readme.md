# 🎮 Lucid Chess - 3D Web3 Chess Game

A captivating 3D chess game with multiplayer support and Vara Network blockchain integration for play-to-earn functionality.

![Chess Game](https://img.shields.io/badge/Game-Chess-green)
![React](https://img.shields.io/badge/React-17.0.2-blue)
![Three.js](https://img.shields.io/badge/Three.js-0.135-orange)
![Vara Network](https://img.shields.io/badge/Blockchain-Vara%20Network-purple)

## ✨ Features

- **3D Chess Board** - Beautiful 3D rendered chess pieces and board using Three.js
- **Multiple Game Modes**:
  - 🤖 Play vs AI (multiple difficulty levels)
  - 👥 Play with Friends (share invite link)
  - 🎲 Random Matchmaking
- **Real-time Multiplayer** - Powered by Socket.io
- **Blockchain Integration** - Vara Network for on-chain game results
- **Wallet Support** - SubWallet, Talisman, Polkadot.js

## 🛠️ Tech Stack

### Frontend
- React 17
- Three.js (3D Graphics)
- Socket.io-client
- Zustand (State Management)
- SASS/SCSS

### Backend
- Node.js + Express
- Socket.io (WebSocket)
- MongoDB + Mongoose
- js-chess-engine

### Blockchain
- Vara Network (Substrate-based)
- Rust Smart Contracts (WASM)

## 🚀 Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (optional, for user accounts)
- A Vara-compatible wallet (SubWallet or Talisman)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/Ali213112/lucid-chess.git
cd lucid-chess
```

2. **Install frontend dependencies**
```bash
npm install
```

3. **Install server dependencies**
```bash
cd server
npm install
cd ..
```

4. **Start the server** (in one terminal)
```bash
npm run server
```

5. **Start the frontend** (in another terminal)
```bash
npm start
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## 📁 Project Structure

```
lucid-chess/
├── src/                    # React Frontend
│   ├── components/UI/      # UI Components
│   ├── views/              # Main Pages
│   ├── utils/              # Helpers & Blockchain
│   └── store/              # State Management
├── server/                 # Node.js Backend
│   ├── app.js              # Main Server
│   ├── models/             # Database Models
│   └── config/             # Configuration
├── contracts/              # Vara Smart Contracts
│   └── chess_results.rs    # Game Results Contract
└── public/models/          # 3D Models (.glb)
```

## 🎯 Game Modes

| Mode | Description |
|------|-------------|
| **vs Computer** | Play against AI with adjustable difficulty |
| **vs Friend** | Create a game and share the link |
| **Random Match** | Get matched with online players |

## ⛓️ Blockchain Features

- Connect Vara-compatible wallet
- Game results stored on-chain
- Verifiable game history
- Play-to-earn ready

### Supported Wallets
- [SubWallet](https://www.subwallet.app/)
- [Talisman](https://www.talisman.xyz/)
- [Polkadot.js](https://polkadot.js.org/extension/)

## 🔧 Configuration

### Ports
- Frontend: `3000`
- API Server: `8000`
- WebSocket: `8510`

### Environment Variables (optional)
Create a `.env` file:
```env
REACT_APP_SOCKET_URL=http://localhost:8510
REACT_APP_API_URL=http://localhost:8000
```

## 📜 Smart Contract

The game results contract is written in Rust for Vara Network:

```rust
// Actions
SubmitResult { player1, player2, winner }
GetAllResults
GetTotalGames
```

## 🤝 Contributing

Contributions are welcome! Feel free to:
1. Fork the repository
2. Create a feature branch
3. Submit a pull request

## 📄 License

MIT License - feel free to use this project for your own purposes.

## 👤 Author

**Ali213112** - [GitHub Profile](https://github.com/Ali213112)

---

⭐ Star this repo if you found it helpful!
