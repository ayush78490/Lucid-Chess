import { useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import 'bootstrap/dist/css/bootstrap.min.css'
import './Connect.scss'
import { networkConfig } from '../../../utils/address'
import { useWallet } from '../../../context/WalletContext'
import { getWalletDownloadLinks } from '../../../utils/vara-wallet.js'

let arrInfo = {}

export const Connect = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    wallet,
    accounts,
    status,
    isConnected,
    walletInstalled,
    installedWallets,
    connect,
    selectAccount,
    formatAddress
  } = useWallet()

  const [loading, setLoading] = useState(false)
  const [selectedAccountIndex, setSelectedAccountIndex] = useState(0)
  const [stage, setStage] = useState('connect')

  // Room entry fees (in VARA tokens - adjust as needed)
  let amount
  switch (location.state?.roomName) {
    case 'Classic Room':
      amount = 0
      break
    case 'Silver Room':
      amount = 5  // 5 VARA
      break
    case 'Gold Room':
      amount = 10 // 10 VARA
      break
    case 'Platinum Room':
      amount = 20 // 20 VARA
      break
    case 'Diamond Room':
      amount = 50 // 50 VARA
      break
    default:
      amount = 0
  }

  arrInfo = {
    connect: {
      text: amount > 0
        ? `You need ${amount} ${networkConfig.symbol} to start the game.`
        : 'Connect your wallet to play!',
      button: 'Connect Wallet'
    },
    selectAccount: {
      text: 'Select an account to use:',
      button: 'Continue'
    },
    join: {
      text: `Ready to play! Connected with ${networkConfig.symbol}`,
      button: 'Join Game'
    },
    deposit: {
      text: `You need ${amount} ${networkConfig.symbol} to start the game.`,
      button: `Deposit ${networkConfig.symbol}`
    },
    depositFail: {
      text: `Transaction failed. You need ${amount} ${networkConfig.symbol} to start the game`,
      button: `Retry Deposit`
    },
    noWallet: {
      text: 'No compatible wallet found. Please install SubWallet or Talisman.',
      button: 'Download Wallet'
    }
  }

  useEffect(() => {
    if (!walletInstalled) {
      setStage('noWallet')
    } else if (isConnected) {
      // If already connected, decide next stage
      if (accounts.length > 1 && stage === 'connect') {
        // If we just landed here and have multiple accounts, maybe let them select?
        // But if they came from LandingPage, they are already connected.
        // Let's check if we need to deposit.
        checkDepositOrJoin()
      } else {
        checkDepositOrJoin()
      }
    }
  }, [walletInstalled, isConnected, accounts])

  const checkDepositOrJoin = () => {
    if (location.state?.roomName === 'Classic Room') {
      setStage('join')
    } else {
      setStage('deposit')
    }
  }

  const connectWalletPressed = async () => {
    setLoading(true)
    try {
      const success = await connect()
      if (success) {
        if (accounts.length > 1) {
          setStage('selectAccount')
        } else {
          checkDepositOrJoin()
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAccountSelect = (index) => {
    setSelectedAccountIndex(index)
    const selected = accounts[index]
    if (selected) {
      selectAccount(selected.address)
    }
  }

  const confirmAccountSelection = () => {
    checkDepositOrJoin()
  }

  const makeDeposit = async () => {
    // TODO: Implement Vara smart contract deposit
    console.log("Deposit amount:", amount, networkConfig.symbol)
    console.log("Wallet:", wallet)
    console.log("Room:", location.state?.roomName)
    return true
  }

  const openWalletDownload = () => {
    const links = getWalletDownloadLinks()
    window.open(links.subwallet.website, '_blank')
  }

  const nextStage = async () => {
    if (loading) return
    setLoading(true)

    try {
      switch (stage) {
        case 'noWallet':
          openWalletDownload()
          break

        case 'connect':
          await connectWalletPressed()
          break

        case 'selectAccount':
          confirmAccountSelection()
          break

        case 'join':
          navigate('/gameScene', {
            state: {
              ...location.state,
              wallet,
              walletSource: accounts[selectedAccountIndex]?.meta?.source || 'unknown'
            }
          })
          break

        case 'deposit':
          try {
            const depositSuccess = await makeDeposit()
            if (depositSuccess) {
              setStage('join')
            } else {
              setStage('depositFail')
            }
          } catch (e) {
            console.error("Deposit error:", e)
            setStage('depositFail')
          }
          break

        case 'depositFail':
          try {
            const retrySuccess = await makeDeposit()
            if (retrySuccess) {
              setStage('join')
            }
          } catch (e) {
            console.error("Deposit retry error:", e)
          }
          break

        default:
          break
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='Connect'>
      <div className='u-container'>
        <div className='u-ribbon'>Play to earn</div>
        <div className='u-content'>
          <div className='u-content-container'>

            {/* Wallet Status */}
            {walletInstalled && installedWallets.length > 0 && (
              <div className='u-wallet-info'>
                <small>
                  Detected: {installedWallets.join(', ')}
                </small>
              </div>
            )}

            {/* Connected Address Display */}
            {wallet && (
              <div className='u-connected-address'>
                <span className='u-address-label'>Connected:</span>
                <span className='u-address'>{formatAddress(wallet)}</span>
              </div>
            )}

            {/* Account Selection */}
            {stage === 'selectAccount' && accounts.length > 1 && (
              <div className='u-account-list'>
                {accounts.map((acc, index) => (
                  <div
                    key={acc.address}
                    className={`u-account-item ${selectedAccountIndex === index ? 'selected' : ''}`}
                    onClick={() => handleAccountSelect(index)}
                  >
                    <span className='u-account-name'>
                      {acc.meta.name || `Account ${index + 1}`}
                    </span>
                    <span className='u-account-address'>
                      {formatAddress(acc.address, 8)}
                    </span>
                    <span className='u-account-source'>
                      {acc.meta.source}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Main Text */}
            <div className='u-text'>{arrInfo[stage]?.text || 'Connect your wallet'}</div>

            {/* Status Message */}
            {status && (
              <div className='u-status'>
                {typeof status === 'string' ? status : status}
              </div>
            )}

            {/* Action Button */}
            <div className='u-button' onClick={() => nextStage()}>
              {loading ? 'Loading...' : (arrInfo[stage]?.button || 'Continue')}
            </div>

            {/* Network Info */}
            <div className='u-network-info'>
              <small>Network: {networkConfig.name}</small>
            </div>

            {/* Wallet Download Links (when no wallet) */}
            {stage === 'noWallet' && (
              <div className='u-wallet-links'>
                <p>Install a wallet:</p>
                <a href="https://www.subwallet.app/" target="_blank" rel="noreferrer">
                  SubWallet
                </a>
                {' | '}
                <a href="https://www.talisman.xyz/" target="_blank" rel="noreferrer">
                  Talisman
                </a>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}

export default Connect
