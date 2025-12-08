/**
 * Wallet & Contract Interaction
 * =============================
 * Vara Network - Direct Extension API
 */

// Re-export wallet functions
export {
  connectWallet,
  getCurrentWalletConnected,
  checkWalletInstalled,
  formatAddress,
  getWalletDownloadLinks,
  getAccounts,
  getSelectedAccount,
  selectAccount,
  getSigner,
  disconnectWallet,
  subscribeToAccountChanges,
  networkConfig,
} from './vara-wallet.js';

// Re-export contract functions
export {
  submitGameResult,
  submitGameResultWithWallet,
  getAllGameResults,
  getTotalGames,
  getBalance,
  isContractAvailable,
  getContractInfo,
  initGearApi,
  isConnected,
  formatAddressShort,
} from './vara-contract.js';
