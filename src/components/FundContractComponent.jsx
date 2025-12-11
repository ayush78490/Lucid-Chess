/**
 * React Component: Fund Contract Button
 * =====================================
 * Easy-to-use component to fund the chess betting contract
 * Integrates with Polkadot.js Extension for secure signing
 */

import React, { useState } from 'react';
import { GearApi } from '@gear-js/api';
import { web3FromSource, web3Enable, web3Accounts } from '@polkadot/extension-dapp';

const VARA_TESTNET_RPC = 'wss://testnet.vara.network';

const FundContractComponent = ({ contractAddress, onSuccess, onError }) => {
    const [loading, setLoading] = useState(false);
    const [amount, setAmount] = useState('500');
    const [txStatus, setTxStatus] = useState('');

    const fundContract = async () => {
        try {
            setLoading(true);
            setTxStatus('Connecting to Vara Network...');

            // Connect to Vara Network
            const api = await GearApi.create({
                providerAddress: VARA_TESTNET_RPC,
            });

            setTxStatus('Requesting wallet access...');

            // Enable wallet extension
            const extensions = await web3Enable('Chess Game');
            if (extensions.length === 0) {
                throw new Error('No wallet extension found. Please install Polkadot.js Extension.');
            }

            // Get accounts
            const accounts = await web3Accounts();
            if (accounts.length === 0) {
                throw new Error('No accounts found in wallet extension.');
            }

            const account = accounts[0];
            const injector = await web3FromSource(account.meta.source);

            setTxStatus('Preparing transaction...');

            // Convert amount to base units (12 decimals)
            const amountInBaseUnits = (parseFloat(amount) * 1e12).toString();

            // Create DepositFunds message
            const message = {
                destination: contractAddress,
                payload: { DepositFunds: null },
                gasLimit: 100_000_000_000,
                value: amountInBaseUnits,
            };

            const tx = api.message.send(message, account.meta);

            setTxStatus('Please sign the transaction in your wallet...');

            // Sign and send
            return new Promise((resolve, reject) => {
                tx.signAndSend(
                    account.address,
                    { signer: injector.signer },
                    ({ status, events }) => {
                        if (status.isInBlock) {
                            setTxStatus('Transaction in block...');
                        }

                        if (status.isFinalized) {
                            setTxStatus('Transaction finalized!');

                            // Check for success
                            const success = events.some(({ event }) =>
                                event.method === 'MessageQueued'
                            );

                            if (success) {
                                const result = {
                                    success: true,
                                    blockHash: status.asFinalized.toString(),
                                    amount: parseFloat(amount)
                                };

                                if (onSuccess) onSuccess(result);
                                resolve(result);
                            } else {
                                const error = new Error('Transaction failed');
                                if (onError) onError(error);
                                reject(error);
                            }

                            api.disconnect();
                        }
                    }
                ).catch((err) => {
                    if (onError) onError(err);
                    reject(err);
                });
            });

        } catch (error) {
            console.error('Error funding contract:', error);
            setTxStatus('Error: ' + error.message);
            if (onError) onError(error);
            throw error;
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fund-contract-container" style={styles.container}>
            <h3 style={styles.title}>💰 Fund Chess Betting Contract</h3>

            <div style={styles.infoBox}>
                <p style={styles.label}>Contract Address:</p>
                <p style={styles.address}>{contractAddress || 'Not deployed yet'}</p>
            </div>

            <div style={styles.inputGroup}>
                <label style={styles.label}>
                    Amount (TVARA):
                    <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        min="1"
                        step="10"
                        disabled={loading}
                        style={styles.input}
                        placeholder="500"
                    />
                </label>
            </div>

            {txStatus && (
                <div style={styles.statusBox}>
                    <p style={styles.status}>{txStatus}</p>
                </div>
            )}

            <button
                onClick={fundContract}
                disabled={loading || !contractAddress}
                style={{
                    ...styles.button,
                    opacity: (loading || !contractAddress) ? 0.5 : 1,
                    cursor: (loading || !contractAddress) ? 'not-allowed' : 'pointer'
                }}
            >
                {loading ? '⏳ Processing...' : `🚀 Fund with ${amount} TVARA`}
            </button>

            <div style={styles.helpText}>
                <p>ℹ️ This will open your Polkadot.js Extension for secure signing.</p>
                <p>🔐 Your private key never leaves the extension.</p>
            </div>

            <div style={styles.recommendedAmounts}>
                <p style={styles.label}>💡 Recommended Amounts:</p>
                <div style={styles.buttonGroup}>
                    <button onClick={() => setAmount('100')} style={styles.quickButton}>100 TVARA</button>
                    <button onClick={() => setAmount('500')} style={styles.quickButton}>500 TVARA</button>
                    <button onClick={() => setAmount('1000')} style={styles.quickButton}>1000 TVARA</button>
                </div>
            </div>
        </div>
    );
};

// Styles
const styles = {
    container: {
        maxWidth: '600px',
        margin: '20px auto',
        padding: '30px',
        backgroundColor: '#1a1a2e',
        borderRadius: '12px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
        color: '#fff',
        fontFamily: 'Arial, sans-serif'
    },
    title: {
        textAlign: 'center',
        marginBottom: '20px',
        color: '#00ff88',
        fontSize: '24px'
    },
    infoBox: {
        backgroundColor: '#16213e',
        padding: '15px',
        borderRadius: '8px',
        marginBottom: '20px'
    },
    label: {
        fontWeight: 'bold',
        marginBottom: '8px',
        color: '#aaa',
        fontSize: '14px'
    },
    address: {
        color: '#00ff88',
        wordBreak: 'break-all',
        fontFamily: 'monospace',
        fontSize: '12px',
        marginTop: '5px'
    },
    inputGroup: {
        marginBottom: '20px'
    },
    input: {
        width: '100%',
        padding: '12px',
        marginTop: '8px',
        borderRadius: '6px',
        border: '2px solid #00ff88',
        backgroundColor: '#0f172a',
        color: '#fff',
        fontSize: '16px',
        outline: 'none',
        transition: 'border-color 0.3s'
    },
    statusBox: {
        backgroundColor: '#16213e',
        padding: '12px',
        borderRadius: '6px',
        marginBottom: '15px',
        border: '1px solid #00ff88'
    },
    status: {
        color: '#00ff88',
        textAlign: 'center',
        margin: 0,
        fontSize: '14px'
    },
    button: {
        width: '100%',
        padding: '15px',
        backgroundColor: '#00ff88',
        color: '#1a1a2e',
        border: 'none',
        borderRadius: '8px',
        fontSize: '18px',
        fontWeight: 'bold',
        transition: 'transform 0.2s, box-shadow 0.2s',
        boxShadow: '0 4px 12px rgba(0, 255, 136, 0.3)'
    },
    helpText: {
        marginTop: '20px',
        padding: '15px',
        backgroundColor: '#16213e',
        borderRadius: '6px',
        fontSize: '12px',
        color: '#aaa'
    },
    recommendedAmounts: {
        marginTop: '20px',
        padding: '15px',
        backgroundColor: '#16213e',
        borderRadius: '6px'
    },
    buttonGroup: {
        display: 'flex',
        gap: '10px',
        marginTop: '10px'
    },
    quickButton: {
        flex: 1,
        padding: '10px',
        backgroundColor: '#0f172a',
        color: '#00ff88',
        border: '1px solid #00ff88',
        borderRadius: '6px',
        cursor: 'pointer',
        fontSize: '14px',
        transition: 'background-color 0.2s'
    }
};

export default FundContractComponent;

// Usage example:
// 
// import FundContractComponent from './components/FundContractComponent';
// 
// function App() {
//     const contractAddress = '0xYOUR_CONTRACT_ADDRESS';
//     
//     return (
//         <FundContractComponent
//             contractAddress={contractAddress}
//             onSuccess={(result) => {
//                 console.log('Success!', result);
//                 alert(`✅ Funded with ${result.amount} TVARA!`);
//             }}
//             onError={(error) => {
//                 console.error('Error:', error);
//                 alert('❌ ' + error.message);
//             }}
//         />
//     );
// }
