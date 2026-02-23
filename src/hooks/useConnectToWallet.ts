// useConnectToWallet.ts
"use client";
import { useCallback } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { setSuppressDisconnectToast } from '@/hooks/app/useInitConnection'

export function useConnectToWallet() {
  const { disconnect } = useWallet();
  const { setVisible } = useWalletModal();

  const openConnect = useCallback(async () => {
    try {
      setSuppressDisconnectToast(true);
      await disconnect?.().catch(() => {});
      setSuppressDisconnectToast(false);

      const isAndroid =
        typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
      const inPhantomInjected =
        typeof window !== "undefined" &&
        (window as any)?.phantom?.solana?.isPhantom;

      const url = typeof window !== "undefined" ? window.location.href : "";
      const ref = typeof window !== "undefined" ? window.location.origin : "";
      const isFromDeeplink = url.includes("from=android_deeplink");

      if (isAndroid && !inPhantomInjected && !isFromDeeplink) {
        const markedUrl = isFromDeeplink
          ? url
          : (url.includes("?")
              ? `${url}&from=android_deeplink=1`
              : `${url}?from=android_deeplink=1`);

        const deeplink = `https://phantom.app/ul/browse/${encodeURIComponent(
          markedUrl
        )}?ref=${encodeURIComponent(ref)}`;

        window.location.replace(deeplink);
        return;
      }
      // 其它情况：打开内置钱包弹窗
      setVisible(true);
    } catch (e) {
      console.error(e);
    }
  }, [disconnect, setVisible]);

  return { openConnect };
}
