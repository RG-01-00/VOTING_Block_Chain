import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { BrowserProvider, Contract, JsonRpcProvider, Signer } from "ethers";
import type { ContractAddressesConfig } from "../types/votechain";
import {
  CONFIG_VALIDATION_ERRORS,
  DEPLOYMENT_CONFIG,
  EXPECTED_NETWORK_LABEL,
  IS_DEPLOYMENT_CONFIGURED,
} from "../services/config";
import {
  createBrowserProvider,
  createReadOnlyProvider,
  getInjectedEthereum,
  getStudentRegistryContract,
  getVotingContract,
  verifyBlockchainDeployment,
} from "../services/blockchain";
import { parseBlockchainError } from "../utils/format";
import { useToast } from "./ToastContext";

export type NetworkConnectionStatus =
  | "unconfigured"
  | "connecting"
  | "ready"
  | "wrong_network"
  | "invalid_setup"
  | "offline";

interface BlockchainContextValue {
  config: ContractAddressesConfig;
  configErrors: readonly string[];
  deploymentError: string | null;
  expectedNetworkLabel: string;
  isConfigured: boolean;
  connectionStatus: NetworkConnectionStatus;
  hasInjectedWallet: boolean;
  walletAddress: string | null;
  chainId: number | null;
  isConnecting: boolean;
  isWrongNetwork: boolean;
  readProvider: BrowserProvider | JsonRpcProvider | null;
  signer: Signer | null;
  studentRegistryReadContract: Contract | null;
  votingReadContract: Contract | null;
  refreshCounter: number;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  switchToExpectedNetwork: () => Promise<void>;
  triggerRefresh: () => void;
}

const BlockchainContext = createContext<BlockchainContextValue | null>(null);

export function BlockchainProvider({ children }: { children: ReactNode }) {
  const { pushToast } = useToast();

  const config = DEPLOYMENT_CONFIG;
  const isConfigured = IS_DEPLOYMENT_CONFIGURED;
  const configErrors = CONFIG_VALIDATION_ERRORS;

  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [rpcChainId, setRpcChainId] = useState<number | null>(null);
  const [browserProvider, setBrowserProvider] = useState<BrowserProvider | null>(
    null
  );
  const [signer, setSigner] = useState<Signer | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [rpcReachable, setRpcReachable] = useState<boolean | null>(null);
  const [deploymentVerified, setDeploymentVerified] = useState<boolean | null>(
    null
  );
  const [deploymentError, setDeploymentError] = useState<string | null>(null);
  const [refreshCounter, setRefreshCounter] = useState(0);

  const hasInjectedWallet = Boolean(getInjectedEthereum());

  const fallbackRpcProvider = useMemo(() => {
    if (!isConfigured || !config.rpcUrl) return null;
    try {
      return createReadOnlyProvider(config.rpcUrl);
    } catch {
      return null;
    }
  }, [isConfigured, config.rpcUrl]);

  const isWrongNetwork =
    isConfigured &&
    Boolean(walletAddress) &&
    walletChainId !== null &&
    config.expectedChainId > 0 &&
    walletChainId !== config.expectedChainId;

  // Prefer the dedicated VITE_RPC_URL read provider when reachable so MetaMask
  // caching or wallet switches never stall public reads; fall back to MetaMask
  // only if the direct RPC endpoint is unreachable and MetaMask is on the expected chain.
  const readProvider = useMemo(() => {
    if (!isConfigured) return null;
    if (rpcReachable !== false && fallbackRpcProvider) {
      return fallbackRpcProvider;
    }
    if (!isWrongNetwork && browserProvider) {
      return browserProvider;
    }
    return fallbackRpcProvider;
  }, [
    isConfigured,
    rpcReachable,
    fallbackRpcProvider,
    isWrongNetwork,
    browserProvider,
  ]);

  const chainId = walletAddress ? walletChainId : rpcChainId;

  const connectionStatus: NetworkConnectionStatus = !isConfigured
    ? "unconfigured"
    : isWrongNetwork
    ? "wrong_network"
    : rpcReachable === false && !browserProvider
    ? "offline"
    : deploymentVerified === false
    ? "invalid_setup"
    : deploymentVerified === true
    ? "ready"
    : "connecting";

  const studentRegistryReadContract = useMemo(() => {
    if (!isConfigured || !deploymentVerified || !readProvider) return null;
    return getStudentRegistryContract(readProvider);
  }, [isConfigured, deploymentVerified, readProvider]);

  const votingReadContract = useMemo(() => {
    if (!isConfigured || !deploymentVerified || !readProvider) return null;
    return getVotingContract(readProvider);
  }, [isConfigured, deploymentVerified, readProvider]);

  const triggerRefresh = useCallback(() => {
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const syncWalletState = useCallback(async (requestAccess: boolean) => {
    const provider = createBrowserProvider();
    if (!provider) return false;

    const method = requestAccess ? "eth_requestAccounts" : "eth_accounts";
    const accounts = (await provider.send(method, [])) as string[];

    if (!accounts || accounts.length === 0) {
      setBrowserProvider(null);
      setSigner(null);
      setWalletAddress(null);
      setWalletChainId(null);
      return false;
    }

    const activeSigner = await provider.getSigner();
    const address = await activeSigner.getAddress();
    const network = await provider.getNetwork();

    setBrowserProvider(provider);
    setSigner(activeSigner);
    setWalletAddress(address);
    setWalletChainId(Number(network.chainId));
    return true;
  }, []);

  // 1. Silent wallet session sync on mount + wallet event listeners
  useEffect(() => {
    if (getInjectedEthereum()) {
      void syncWalletState(false).catch(() => {
        // Ignore silent MetaMask probe errors; RPC read provider handles public data
      });
    }

    const eth = getInjectedEthereum();
    if (!eth?.on || !eth?.removeListener) return;

    const handleAccountsChanged = () => {
      void syncWalletState(false).then(triggerRefresh);
    };
    const handleChainChanged = () => {
      void syncWalletState(false).then(triggerRefresh);
    };

    eth.on("accountsChanged", handleAccountsChanged);
    eth.on("chainChanged", handleChainChanged);

    return () => {
      eth.removeListener?.("accountsChanged", handleAccountsChanged);
      eth.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [syncWalletState, triggerRefresh]);

  // 2. Verify RPC endpoint, expected Chain ID, contract bytecode, and StudentRegistry linkage
  useEffect(() => {
    let active = true;

    const verifyDeployment = async () => {
      if (!isConfigured) {
        if (active) {
          setRpcReachable(null);
          setRpcChainId(null);
          setDeploymentVerified(false);
          setDeploymentError(configErrors.join(" "));
        }
        return;
      }

      let providerToVerify: BrowserProvider | JsonRpcProvider | null =
        fallbackRpcProvider;

      if (fallbackRpcProvider) {
        try {
          const network = await fallbackRpcProvider.getNetwork();
          if (active) {
            setRpcChainId(Number(network.chainId));
            setRpcReachable(true);
          }
        } catch (err) {
          if (active) {
            setRpcReachable(false);
          }
          if (!isWrongNetwork && browserProvider) {
            providerToVerify = browserProvider;
          } else {
            if (active) {
              setDeploymentVerified(false);
              setDeploymentError(parseBlockchainError(err));
            }
            return;
          }
        }
      }

      if (!providerToVerify) return;

      try {
        await verifyBlockchainDeployment(providerToVerify);
        if (active) {
          setDeploymentVerified(true);
          setDeploymentError(null);
        }
      } catch (err) {
        if (active) {
          setDeploymentVerified(false);
          setDeploymentError(parseBlockchainError(err));
        }
      }
    };

    void verifyDeployment();
    return () => {
      active = false;
    };
  }, [
    isConfigured,
    configErrors,
    fallbackRpcProvider,
    browserProvider,
    isWrongNetwork,
    refreshCounter,
  ]);

  const connectWallet = useCallback(async () => {
    if (!getInjectedEthereum()) {
      pushToast({
        variant: "warning",
        title: "Wallet extension required",
        description:
          "Install or unlock MetaMask in your browser to sign student registration or voting transactions.",
      });
      return;
    }

    setIsConnecting(true);
    try {
      await syncWalletState(true);
      triggerRefresh();
      pushToast({
        variant: "success",
        title: "Wallet connected",
        description: "Your Ethereum wallet is ready.",
      });
    } catch (error) {
      pushToast({
        variant: "error",
        title: "Wallet connection cancelled",
        description: parseBlockchainError(error),
      });
    } finally {
      setIsConnecting(false);
    }
  }, [pushToast, syncWalletState, triggerRefresh]);

  const disconnectWallet = useCallback(() => {
    setBrowserProvider(null);
    setSigner(null);
    setWalletAddress(null);
    setWalletChainId(null);
    triggerRefresh();
    pushToast({
      variant: "info",
      title: "Wallet disconnected",
      description: "Returned to public browsing mode.",
    });
  }, [pushToast, triggerRefresh]);

  const switchToExpectedNetwork = useCallback(async () => {
    const eth = getInjectedEthereum();
    if (!eth || !config.expectedChainId) return;

    const hexChainId = `0x${config.expectedChainId.toString(16)}`;
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: hexChainId }],
      });
      await syncWalletState(false);
      triggerRefresh();
      pushToast({
        variant: "success",
        title: "Network switched",
        description: `Connected to ${EXPECTED_NETWORK_LABEL}.`,
      });
    } catch (error) {
      const errObj = error as { code?: number };
      if (errObj?.code === 4902 && config.rpcUrl) {
        try {
          await eth.request({
            method: "wallet_addEthereumChain",
            params: [
              {
                chainId: hexChainId,
                chainName: EXPECTED_NETWORK_LABEL,
                rpcUrls: [config.rpcUrl],
                nativeCurrency: {
                  name: "Ether",
                  symbol: "ETH",
                  decimals: 18,
                },
              },
            ],
          });
          await syncWalletState(false);
          triggerRefresh();
          pushToast({
            variant: "success",
            title: "Network added",
            description: `Connected to ${EXPECTED_NETWORK_LABEL}.`,
          });
          return;
        } catch (addError) {
          pushToast({
            variant: "error",
            title: "Could not add network",
            description: parseBlockchainError(addError),
          });
          return;
        }
      }
      pushToast({
        variant: "error",
        title: "Could not switch network",
        description: parseBlockchainError(error),
      });
    }
  }, [config.expectedChainId, config.rpcUrl, pushToast, syncWalletState, triggerRefresh]);

  const value = useMemo<BlockchainContextValue>(
    () => ({
      config,
      configErrors,
      deploymentError,
      expectedNetworkLabel: EXPECTED_NETWORK_LABEL,
      isConfigured,
      connectionStatus,
      hasInjectedWallet,
      walletAddress,
      chainId,
      isConnecting,
      isWrongNetwork,
      readProvider,
      signer,
      studentRegistryReadContract,
      votingReadContract,
      refreshCounter,
      connectWallet,
      disconnectWallet,
      switchToExpectedNetwork,
      triggerRefresh,
    }),
    [
      config,
      configErrors,
      deploymentError,
      isConfigured,
      connectionStatus,
      hasInjectedWallet,
      walletAddress,
      chainId,
      isConnecting,
      isWrongNetwork,
      readProvider,
      signer,
      studentRegistryReadContract,
      votingReadContract,
      refreshCounter,
      connectWallet,
      disconnectWallet,
      switchToExpectedNetwork,
      triggerRefresh,
    ]
  );

  return (
    <BlockchainContext.Provider value={value}>
      {children}
    </BlockchainContext.Provider>
  );
}

export function useBlockchain(): BlockchainContextValue {
  const ctx = useContext(BlockchainContext);
  if (!ctx) {
    throw new Error("useBlockchain must be used within BlockchainProvider");
  }
  return ctx;
}
