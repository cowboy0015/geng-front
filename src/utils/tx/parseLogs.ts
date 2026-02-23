
export function parseSwapFromLogs(logs: string[]) {
  for (const log of logs) {
    const match = log.match(/fee:\s*(\d+)\s+amount_out:\s*(\d+)/);
    if (match) {
      return {
        fee: BigInt(match[1]),
        amountOut: BigInt(match[2]),
      };
    }
  }
  return null;
}

export function decodeU64FromReturnData(base64: string): bigint {
  const buf = Buffer.from(base64, "base64");
  return buf.readBigUInt64LE(0);
}



