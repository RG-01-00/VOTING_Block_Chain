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
  switchWallet: () => Promise<void>;
  disconnectWallet: () => Promise<void>;
  switchToExpectedNetwork: () => Promise<void>;
  triggerRefresh: () => void;
}

const DISCONNECTED_SESSION_KEY = "votechain.walletDisconnected";

function getManualDisconnectFlag(): boolean {
  try {
    return (
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(DISCONNECTED_SESSION_KEY) === "1"
    );
  } catch {
    return false;
  }
}

function setManualDisconnectFlag(disconnected: boolean): void {
  try {
    if (typeof window === "undefined") return;
    if (disconnected) {
      window.sessionStorage.setItem(DISCONNECTED_SESSION_KEY, "1");
    } else {
      window.sessionStorage.removeItem(DISCONNECTED_SESSION_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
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

  const clearLocalWalletState = useCallback(() => {
    setBrowserProvider(null);
    setSigner(null);
    setWalletAddress(null);
    setWalletChainId(null);
  }, []);

  const syncWalletState = useCallback(
    async (requestAccess: boolean, explicitAccounts?: string[]): Promise<string | null> => {
      const provider = createBrowserProvider();
      if (!provider) return null;

      let accounts = explicitAccounts;
      if (!accounts) {
        const method = requestAccess ? "eth_requestAccounts" : "eth_accounts";
        accounts = (await provider.send(method, [])) as string[];
      }

      if (!accounts || accounts.length === 0) {
        clearLocalWalletState();
        return null;
      }

      const selectedAccount = accounts[0];
      const activeSigner = await provider.getSigner(selectedAccount);
      const address = await activeSigner.getAddress();
      const network = await provider.getNetwork();

      setManualDisconnectFlag(false);
      setBrowserProvider(provider);
      setSigner(activeSigner);
      setWalletAddress(address);
      setWalletChainId(Number(network.chainId));
      return address;
    },
    [clearLocalWalletState]
  );

  // 1. Silent wallet session sync on mount (unless explicitly disconnected) + MetaMask event listeners
  useEffect(() => {
    if (getInjectedEthereum() && !getManualDisconnectFlag()) {
      void syncWalletState(false).catch(() => {
        // Ignore silent MetaMask probe errors; RPC read provider handles public data
      });
    }

    const eth = getInjectedEthereum();
    if (!eth?.on || !eth?.removeListener) return;

    const handleAccountsChanged = (accountsArg: unknown) => {
      const nextAccounts = Array.isArray(accountsArg)
        ? accountsArg.filter((a): a is string => typeof a === "string" && a.length > 0)
        : [];

      if (nextAccounts.length === 0) {
        clearLocalWalletState();
        triggerRefresh();
        return;
      }

      void syncWalletState(false, nextAccounts)
        .catch(() => {
          clearLocalWalletState();
        })
        .finally(() => {
          triggerRefresh();
        });
    };

    const handleChainChanged = () => {
      if (getManualDisconnectFlag()) return;
      void syncWalletState(false).finally(() => {
        triggerRefresh();
      });
    };

    eth.on("accountsChanged", handleAccountsChanged);
    eth.on("chainChanged", handleChainChanged);

    return () => {
      eth.removeListener?.("accountsChanged", handleAccountsChanged);
      eth.removeListener?.("chainChanged", handleChainChanged);
    };
  }, [clearLocalWalletState, syncWalletState, triggerRefresh]);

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

  const requestAccountSelection = useCallback(async (forcePicker: boolean) => {
    const eth = getInjectedEthereum();
    if (!eth) return null;

    if (forcePicker) {
      try {
        await eth.request({
          method: "wallet_requestPermissions",
          params: [{ eth_accounts: {} }],
        });
      } catch (err) {
        const errObj = err as { code?: number };
        // If wallet_requestPermissions is unsupported (-32601), fall back to eth_requestAccounts
        if (errObj?.code !== -32601) {
          throw err;
        }
      }
    }

    const selected = (await eth.request({
      method: "eth_requestAccounts",
    })) as string[];
    return syncWalletState(true, selected);
  }, [syncWalletState]);

  const connectWallet = useCallback(async () => {
    const eth = getInjectedEthereum();
    if (!eth) {
      pushToast({
        variant: "warning",
        title: "Wallet extension required",
        description:
          "Install or unlock MetaMask in your browser to sign student registration or voting transactions.",
      });
      return;
    }

    const wasDisconnected = getManualDisconnectFlag();
    setIsConnecting(true);
    try {
      const existingAccounts = (await eth.request({
        method: "eth_accounts",
      })) as string[];
      const shouldForcePicker =
        wasDisconnected ||
        (Array.isArray(existingAccounts) && existingAccounts.length > 0);
      const address = await requestAccountSelection(shouldForcePicker);
      triggerRefresh();
      if (address) {
        pushToast({
          variant: "success",
          title: "Wallet connected",
          description: `Active account: ${address.slice(0, 6)}...${address.slice(-4)}`,
        });
      }
    } catch (error) {
      pushToast({
        variant: "error",
        title: "Wallet connection cancelled",
        description: parseBlockchainError(error),
      });
    } finally {
      setIsConnecting(false);
    }
  }, [pushToast, requestAccountSelection, triggerRefresh]);

  const switchWallet = useCallback(async () => {
    if (!getInjectedEthereum()) {
      pushToast({
        variant: "warning",
        title: "Wallet extension required",
        description:
          "Install or unlock MetaMask in your browser to select an account.",
      });
      return;
    }

    setIsConnecting(true);
    try {
      const address = await requestAccountSelection(true);
      triggerRefresh();
      if (address) {
        pushToast({
          variant: "success",
          title: "Wallet switched",
          description: `Active account: ${address.slice(0, 6)}...${address.slice(-4)}`,
        });
      }
    } catch (error) {
      pushToast({
        variant: "error",
        title: "Wallet switch cancelled",
        description: parseBlockchainError(error),
      });
    } finally {
      setIsConnecting(false);
    }
  }, [pushToast, requestAccountSelection, triggerRefresh]);

  const disconnectWallet = useCallback(async () => {
    setManualDisconnectFlag(true);
    clearLocalWalletState();

    const eth = getInjectedEthereum();
    if (eth) {
      try {
        await eth.request({
          method: "wallet_revokePermissions",
          params: [{ eth_accounts: {} }],
        });
      } catch {
        // Older wallets may not support wallet_revokePermissions; session flag still keeps app disconnected
      }
    }

    triggerRefresh();
    pushToast({
      variant: "info",
      title: "Wallet disconnected",
      description: "Returned to public browsing mode.",
    });
  }, [clearLocalWalletState, pushToast, triggerRefresh]);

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
      switchWallet,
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
      switchWallet,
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
