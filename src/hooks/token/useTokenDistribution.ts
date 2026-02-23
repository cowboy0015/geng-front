// src/hooks/token/useTokenDistribution.ts
import { useEffect, useState } from "react";
import { findHolders } from "@/utils/util";
import { holderInfo } from "@/utils/types";

export function useTokenDistribution(mint?: string) {
  const [holders, setHolders] = useState<holderInfo[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!mint) return;

    let cancelled = false;
    setLoading(true);

    findHolders(mint)
      .then((list) => {
        if (cancelled) return;
        console.log("Holders list-->", list);
        // 只保留有效 holder
        const valid = list.filter((h) => Number(h.amount) > 0);

        // 计算 holders 总量
        const total = valid.reduce(
          (sum, h) => sum + Number(h.amount),
          0
        );

        // 排序 + 计算 percentage
        const sorted = valid
          .sort((a, b) => Number(b.amount) - Number(a.amount))
          .map((h) => ({
            ...h,
            percentage:
              total > 0
                ? ((Number(h.amount) / total) * 100).toFixed(4)
                : "0",
          }));

        setHolders(sorted);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mint]);

  return { holders, loading };
}
