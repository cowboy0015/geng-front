// services/websocket/index.ts - 创建全局管理器实例
import WebSocketManager from "./WebSocketManager";

// 创建全局WebSocket管理器实例
export const wsManager = new WebSocketManager({
  url: process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:3001"
});

// 导出常用的工具函数
export const { subscribe, unsubscribe, emit, isConnected } = wsManager;