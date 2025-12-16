# How to Check Smart Contract Balance

Your chess betting contract holds TVARA tokens. Here are multiple ways to check its balance:

## Method 1: Using the Utility Script (Recommended)

### Quick Check
```bash
# Using the contract address from .env
node scripts/check-contract-balance.js

# Or specify contract address directly
node scripts/check-contract-balance.js 0xYOUR_CONTRACT_ADDRESS
```

### What You'll See
```
📡 Connecting to Vara Network...
✅ Connected to Vara Testnet

🎮 Chess Betting Contract
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📍 Address: 0x1234...5678

💰 Balance Information:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Total Balance: 500.0000 TVARA
   Raw Balance:   500000000000000 units

💎 Detailed Breakdown:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   Free:     500.0000 TVARA
   Reserved: 0.0000 TVARA

✅ Contract has sufficient balance for operations

📋 Contract Status: Active ✅
```

---

## Method 2: Using Vara/Gear Explorer (Web UI)

### Steps:
1. **Go to Vara Explorer:**
   - Testnet: https://idea.gear-tech.io/programs?node=wss%3A%2F%2Ftestnet.vara.network
   - Mainnet: https://idea.gear-tech.io/programs

2. **Search for your contract:**
   - Click on "Programs" or "Explorer"
   - Paste your contract address in the search bar
   - Press Enter

3. **View Balance:**
   - You'll see the contract's balance displayed
   - Both TVARA and units will be shown

---

## Method 3: Using Polkadot.js Apps

### Steps:
1. **Open Polkadot.js Apps:**
   - Go to: https://polkadot.js.org/apps/
   
2. **Connect to Vara:**
   - Click the network dropdown (top left)
   - Select "Test Networks" → "Vara Testnet"
   - Or add custom RPC: `wss://testnet.vara.network`

3. **Check Balance:**
   - Go to "Developer" → "Chain state"
   - Select module: `system`
   - Select method: `account(AccountId)`
   - Enter your contract address
   - Click the "+" button

4. **Read the Balance:**
   - You'll see `data.free` and `data.reserved`
   - Balance is in Planck (smallest unit)
   - Divide by 10^12 to get TVARA

---

## Method 4: Using JavaScript in Your App

Add this to your React app (e.g., in developer tools or a debug page):

```javascript
import { GearApi } from '@gear-js/api';

async function checkBalance() {
    const api = await GearApi.create({
        providerAddress: 'wss://testnet.vara.network'
    });
    
    const contractAddress = 'YOUR_CONTRACT_ADDRESS';
    const balance = await api.balance.findOut(contractAddress);
    
    console.log('Contract Balance:', balance.toString());
    console.log('In TVARA:', parseFloat(balance) / Math.pow(10, 12));
    
    await api.disconnect();
}

checkBalance();
```

---

## Method 5: Using Gear CLI (Command Line)

If you have `gear` CLI installed:

```bash
# Check balance
gear-js balance --node wss://testnet.vara.network --address YOUR_CONTRACT_ADDRESS
```

---

## Understanding the Balance

### TVARA Units
- **1 TVARA** = **1,000,000,000,000 units** (10^12)
- Balance is stored in the smallest unit (like wei for Ethereum)
- You need to divide by 10^12 to get human-readable TVARA

### Example Conversions
```
500000000000000 units = 500 TVARA
 10000000000000 units =  10 TVARA
  1000000000000 units =   1 TVARA
```

### Free vs Reserved Balance
- **Free:** Available for transactions and transfers
- **Reserved:** Locked for state storage/deposits
- **Total:** Free + Reserved

---

## Contract Balance Scenarios

### Initial Contract State
When you first deploy:
```
Free:     500.0000 TVARA  (your initial deposit)
Reserved: 0.0000 TVARA
Total:    500.0000 TVARA
```

### After Players Place Bets
```
Free:     530.0000 TVARA  (500 + 30 from bets)
Reserved: 0.0000 TVARA
Total:    530.0000 TVARA
```

### After a Player Wins
```
Free:     470.0000 TVARA  (530 - 60 payout)
Reserved: 0.0000 TVARA
Total:    470.0000 TVARA
```

---

## Monitoring Tips

### 1. Regular Checks
Check balance regularly to ensure the contract has enough funds:
```bash
# Add to cron job to check daily
0 9 * * * cd /path/to/project && node scripts/check-contract-balance.js
```

### 2. Low Balance Alerts
The script warns when balance is below 0.1 TVARA:
```
⚠️  Warning: Contract balance is low!
   Recommended minimum: 0.1 TVARA
```

### 3. Track in a Dashboard
You can create a simple dashboard that shows:
- Current balance
- Total bets placed
- Total payouts
- Net profit/loss

---

## Troubleshooting

### "Contract address not set"
**Solution:** Set your contract address in `.env`:
```bash
REACT_APP_CHESS_CONTRACT_ADDRESS=0xYOUR_ACTUAL_ADDRESS
```

### "Unable to connect to network"
**Solution:** 
- Check internet connection
- Verify RPC endpoint is correct
- Try alternative RPC: `wss://archive-rpc.vara.network`

### "Account not found"
**Solution:**
- Double-check the contract address
- Ensure contract is deployed
- Verify you're on the correct network (testnet vs mainnet)

---

## Quick Reference Commands

```bash
# Check balance using script
node scripts/check-contract-balance.js

# Check with specific address
node scripts/check-contract-balance.js 0x123...

# Check in browser console (DevTools)
const api = await GearApi.create({providerAddress: 'wss://testnet.vara.network'});
const balance = await api.balance.findOut('YOUR_ADDRESS');
console.log(parseFloat(balance) / 1e12, 'TVARA');
```

---

## Need More Help?

- **Vara Docs:** https://wiki.vara.network/
- **Gear Tech:** https://gear-tech.io/
- **Discord:** Join Vara/Gear Discord for support
- **Telegram:** Vara community channel

---

**Last Updated:** December 2025  
**Network:** Vara Testnet  
**Script Location:** `/scripts/check-contract-balance.js`
