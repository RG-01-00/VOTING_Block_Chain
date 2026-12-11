import { useCallback, useState } from "react";
import type {
  TransactionPhase,
  TransactionReceiptSummary,
} from "../types/votechain";
import { parseBlockchainError } from "../utils/format";
import { useToast } from "../context/ToastContext";
import { useBlockchain } from "../context/BlockchainContext";
import { useUserAccountOptional } from "../context/UserAccountContext";

export function useTransaction() {
  const { pushToast } = useToast();
  const { triggerRefresh } = useBlockchain();
  const account = useUserAccountOptional();

  const [phase, setPhase] = useState<TransactionPhase>("idle");
  const [pendingHash, setPendingHash] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<TransactionReceiptSummary | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reset = useCallback(() => {
    setPhase("idle");
    setPendingHash(null);
    setReceipt(null);
    setErrorMessage(null);
  }, []);

  const execute = useCallback(
    async (
      actionLabel: string,
      runner: (onPending: (txHash: string) => void) => Promise<TransactionReceiptSummary>
    ): Promise<TransactionReceiptSummary | null> => {
      setPhase("awaiting_signature");
      setPendingHash(null);
      setReceipt(null);
      setErrorMessage(null);

      try {
        const result = await runner((hash) => {
          setPendingHash(hash);
          setPhase("pending_confirmation");
          pushToast({
            variant: "info",
            title: `${actionLabel} submitted`,
            description: "Waiting for block confirmation on-chain...",
          });
        });

        setReceipt(result);
        setPhase("confirmed");
        triggerRefresh();
        account?.recordTxEvent({
          actionLabel,
          status: "confirmed",
          description: result.description,
          txHash: result.hash,
        });
        pushToast({
          variant: "success",
          title: `${actionLabel} confirmed`,
          description: result.description,
        });
        return result;
      } catch (err) {
        const parsed = parseBlockchainError(err);
        setErrorMessage(parsed);
        setPhase("failed");
        account?.recordTxEvent({
          actionLabel,
          status: "failed",
          description: parsed,
        });
        pushToast({
          variant: "error",
          title: `${actionLabel} failed`,
          description: parsed,
        });
        return null;
      }
    },
    [pushToast, triggerRefresh, account]
  );

  return {
    phase,
    pendingHash,
    receipt,
    errorMessage,
    execute,
    reset,
    isBusy: phase === "awaiting_signature" || phase === "pending_confirmation",
  };
}
