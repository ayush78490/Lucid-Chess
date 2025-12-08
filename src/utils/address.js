// Vara Network Configuration
// ===========================

// Vara Mainnet RPC Endpoints
export const VARA_MAINNET_RPC = "wss://rpc.vara.network";

// Vara Testnet RPC Endpoints  
export const VARA_TESTNET_RPC = "wss://testnet.vara.network";

// Current Network (switch between testnet/mainnet)
export const VARA_RPC_URL = VARA_TESTNET_RPC; // Using testnet for development

// Network Configuration
export const networkConfig = {
    name: "Vara Testnet",
    rpcUrl: VARA_TESTNET_RPC,
    explorerUrl: "https://vara.subscan.io/",
    decimals: 12,
    symbol: "TVARA", // TVARA for testnet, VARA for mainnet
};

// Supported Wallet Extensions
export const SUPPORTED_WALLETS = {
    SUBWALLET: 'subwallet-js',
    TALISMAN: 'talisman',
    POLKADOTJS: 'polkadot-js',
};

// App name for wallet connection
export const APP_NAME = "Lucid Chess Game";

// Smart Contract Addresses - Deployed on Vara Testnet
export const GAME_PROGRAM_ID = "0xabd51bb0d8e74150e8c155bf9c4d852d1050870a2299a17cb12c3a16a3b7a582";
export const REWARD_PROGRAM_ID = "0xabd51bb0d8e74150e8c155bf9c4d852d1050870a2299a17cb12c3a16a3b7a582"; // Same contract handles both

// Legacy BSC addresses (keeping for reference, will be removed)
// export const llgContractAddress = "0x0e04Ad5f9a40ddfe82ac533C9D5284Fb3C72BcAa";
// export const llgRewardContractAddress = "0x9274011471a1Fac4fD5304fc1f8a536150057df7";
// export const chainId = 0x61;
