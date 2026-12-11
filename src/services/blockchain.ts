import {
  BrowserProvider,
  Contract,
  JsonRpcProvider,
  Signer,
  isAddress,
} from "ethers";
import type { ContractRunner } from "ethers";
import {
  CONFIG_VALIDATION_ERRORS,
  DEPLOYMENT_CONFIG,
  EXPECTED_NETWORK_LABEL,
  IS_DEPLOYMENT_CONFIGURED,
  STUDENT_REGISTRY_ABI,
  VOTING_ABI,
} from "./config";

export interface EthereumProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

export function getInjectedEthereum(): EthereumProvider | null {
  if (typeof window !== "undefined" && window.ethereum) {
    return window.ethereum;
  }
  return null;
}

export function createBrowserProvider(): BrowserProvider | null {
  const eth = getInjectedEthereum();
  if (!eth) return null;
  return new BrowserProvider(eth);
}

export function createReadOnlyProvider(
  rpcUrl: string = DEPLOYMENT_CONFIG.rpcUrl
): JsonRpcProvider {
  if (!rpcUrl) {
    throw new Error("Missing VITE_RPC_URL environment configuration.");
  }
  // Disable JSON-RPC batching so local Ganache GUI nodes process each call reliably.
  return new JsonRpcProvider(rpcUrl, undefined, { batchMaxCount: 1 });
}

export async function verifyContractDeployed(
  provider: BrowserProvider | JsonRpcProvider,
  address: string,
  label: string
): Promise<void> {
  if (!address || !isAddress(address)) {
    throw new Error(
      `${label} contract address is missing or invalid in environment configuration.`
    );
  }
  const code = await provider.getCode(address);
  if (!code || code === "0x" || code === "0x0") {
    throw new Error(
      `No deployed contract bytecode found for ${label} at ${address} on ${EXPECTED_NETWORK_LABEL} (Chain ID ${DEPLOYMENT_CONFIG.expectedChainId}).`
    );
  }
}

export async function verifyBlockchainDeployment(
  provider: BrowserProvider | JsonRpcProvider
): Promise<number> {
  if (!IS_DEPLOYMENT_CONFIGURED) {
    throw new Error(
      `Missing blockchain environment configuration: ${CONFIG_VALIDATION_ERRORS.join(" ")}`
    );
  }

  const network = await provider.getNetwork();
  const actualChainId = Number(network.chainId);
  if (actualChainId !== DEPLOYMENT_CONFIG.expectedChainId) {
    throw new Error(
      `Chain ID mismatch: RPC provider reports Chain ID ${actualChainId}, expected Chain ID ${DEPLOYMENT_CONFIG.expectedChainId} (${EXPECTED_NETWORK_LABEL}).`
    );
  }

  await verifyContractDeployed(
    provider,
    DEPLOYMENT_CONFIG.studentRegistryAddress,
    "StudentRegistry"
  );
  await verifyContractDeployed(
    provider,
    DEPLOYMENT_CONFIG.votingAddress,
    "Voting"
  );

  const votingContract = getVotingContract(provider);
  const linkedRegistry = (await votingContract.studentRegistry()) as string;
  if (
    !linkedRegistry ||
    linkedRegistry.toLowerCase() !==
      DEPLOYMENT_CONFIG.studentRegistryAddress.toLowerCase()
  ) {
    throw new Error(
      `Contract mismatch: Voting (${DEPLOYMENT_CONFIG.votingAddress}) references StudentRegistry at ${linkedRegistry}, which does not match VITE_STUDENT_REGISTRY_ADDRESS (${DEPLOYMENT_CONFIG.studentRegistryAddress}).`
    );
  }

  return actualChainId;
}

export function getStudentRegistryContract(runner: ContractRunner | Signer): Contract {
  if (!DEPLOYMENT_CONFIG.studentRegistryAddress) {
    throw new Error("VITE_STUDENT_REGISTRY_ADDRESS is not configured.");
  }
  return new Contract(
    DEPLOYMENT_CONFIG.studentRegistryAddress,
    STUDENT_REGISTRY_ABI,
    runner
  );
}

export function getVotingContract(runner: ContractRunner | Signer): Contract {
  if (!DEPLOYMENT_CONFIG.votingAddress) {
    throw new Error("VITE_VOTING_ADDRESS is not configured.");
  }
  return new Contract(DEPLOYMENT_CONFIG.votingAddress, VOTING_ABI, runner);
}
