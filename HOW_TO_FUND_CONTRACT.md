# How to Fund Your Chess Betting Contract with 500 TVARA

## 🎯 Quick Start

I've created a simple web page to help you fund the contract with 500 TVARA from your SubWallet.

### Option 1: Use the Standalone HTML Page (Easiest) ⭐

1. **Open the funding page**
   ```bash
   cd /home/ayu/Projects/chess-game
   firefox fund-contract.html
   # OR
   google-chrome fund-contract.html
   # OR double-click fund-contract.html
   ```

2. **Unlock your SubWallet**
   - Password: `Ayush@122`

3. **Click "Fund Contract with 500 TVARA"**

4. **Approve the transaction** in SubWallet popup

5. **Wait for confirmation** - You'll see a success message!

---

## Option 2: Check Contract Balance

After funding, verify the contract received the funds:

```bash
cd /home/ayu/Projects/chess-game/contracts/chess-betting
node query-contract.js
```

This will show you the updated balance.

---

## 📋 Contract Details

- **Contract Address:** `0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6`
- **Network:** Vara Testnet
- **Amount to Send:** 500 TVARA
- **Purpose:** Initial contract funding for game payouts

---

## ⚠️ Troubleshooting

### SubWallet Not Found
- Install SubWallet extension from: https://www.subwallet.app/
- Or use Polkadot.js Extension: https://polkadot.js.org/extension/

### Network Mismatch
- Make sure SubWallet is connected to **Vara Testnet**
- RPC Endpoint: `wss://testnet.vara.network`

### Insufficient Balance
- Get testnet TVARA from the faucet:
  - https://idea.gear-tech.io/account
  - Click "Get test balance"

### Transaction Fails
- Check you have enough TVARA (need ~505 for 500 + gas)
- Make sure the wallet is unlocked
- Try refreshing the page

---

## 🔍 Verify Funding was Successful

After funding, run this command to verify:

```bash
node /home/ayu/Projects/chess-game/contracts/chess-betting/check-all-contracts.js
```

You should see:
```
Contract 1: 0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6
Balance: 501 TVARA  ← Should be ~501 (500 + the 1 that was already there)
```

---

## 🎮 After Funding

Once funded, your chess betting contract will be ready to:
- Accept bets from players
- Pay out 2x bet amount to winners
- Keep losing bets in the contract

The contract can now handle games since it has sufficient balance to pay winners!

---

## 💡 Notes

- **Transaction costs ~0.001-0.01 TVARA** in gas fees
- **Funds go directly to the contract** (not to DepositFunds action)
- This is a **simple transfer**, not a contract message
- Your SubWallet password: `Ayush@122`

---

## ✅ Success Criteria

After successful funding:
- ✅ Contract balance shows ~501 TVARA
- ✅ Your wallet balance decreased by ~500 TVARA
- ✅ Transaction appears in Vara Network explorer
- ✅ Contract can now accept bets and pay winners!
