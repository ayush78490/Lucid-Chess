# How to Fund Contract via CLI

## 🚀 Quick Method: Using the CLI Script

### Step 1: Export Your Seed Phrase from SubWallet

1. **Open SubWallet extension**
2. **Click on the account name** (top right)
3. **Click the 3 dots menu** → **Export Account**
4. **Enter your password:** `Ayush@122`
5. **Copy the seed phrase** (12 or 24 words)

**⚠️ SECURITY WARNING:** Never share your seed phrase! Delete it after use.

---

### Step 2: Run the Funding Script

```bash
cd /home/ayu/Projects/chess-game/contracts/chess-betting
node fund-cli.js
```

When prompted, **paste your seed phrase** and press Enter.

The script will:
- ✅ Connect to Vara Network
- ✅ Load your wallet
- ✅ Check balances
- ✅ Send 500 TVARA to contract
- ✅ Confirm success

---

## 🔄 Alternative: Using Polkadot.js Apps Portal

If you prefer a web interface:

### Step 1: Open Polkadot.js Apps

Visit: https://polkadot.js.org/apps/?rpc=wss%3A%2F%2Ftestnet.vara.network#/accounts

### Step 2: Connect SubWallet

1. Click "Accounts" in top menu
2. SubWallet should auto-connect
3. You'll see your account with 988 TVARA

### Step 3: Send Transfer

1. Click **"Send"** button next to your account
2. **To:** `0x36d1a0149000212390091426b54e794938a2f5e99b796c46603ccde941446fe6`
3. **Amount:** `500` TVARA
4. Click **"Make Transfer"**
5. **Approve in SubWallet** (password: `Ayush@122`)
6. **Wait for confirmation**

---

## 🔍 Verify After Funding

After either method, check the contract balance:

```bash
cd /home/ayu/Projects/chess-game/contracts/chess-betting
node query-contract.js
```

Should show: **~501 TVARA** (500 + the 1 already there)

---

## 🛠️ Troubleshooting

### "Insufficient balance" error
- You need at least 501 TVARA (500 + gas fees)
- Get testnet TVARA: https://idea.gear-tech.io/account

### "Invalid seed phrase" error  
- Make sure you copied the entire seed phrase
- Should be 12 or 24 words separated by spaces
- No extra spaces at beginning/end

### SubWallet won't export
- Make sure extension is unlocked
- Password is: `Ayush@122`
- Try restarting browser if stuck

---

## 💡 Which Method to Use?

**Recommended:** Polkadot.js Apps Portal (easiest, most visual)

**Alternative:** CLI script (faster if comfortable with terminal)

Both methods are secure and will accomplish the same result!
