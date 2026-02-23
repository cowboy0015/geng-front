export function truncateByBytes(str: string, maxBytes: number): string {
  const encoder = new TextEncoder(); // UTF-8 编码器
  let bytes = encoder.encode(str);

  if (bytes.length <= maxBytes) {
    return str;
  }

  // 超出限制，需要截断到不破坏 UTF-8 的位置
  let truncated = '';
  let currentBytes = 0;

  for (const char of str) {
    const charBytes = encoder.encode(char);
    if (currentBytes + charBytes.length > maxBytes) break;
    truncated += char;
    currentBytes += charBytes.length;
  }

  return truncated;
}