// hooks/useWebSocket.ts
import { useEffect, useRef, useCallback } from "react";
import WebSocketService, { SocketEventType, SocketEventHandler } from "@/services/websocket/WebSocketService";

export const useWebSocket = (config?: { url: string }) => {
  const wsServiceRef = useRef<WebSocketService | null>(null);
  const subscriptionsRef = useRef<Set<string>>(new Set());

  // 获取服务实例
  const getService = useCallback((): WebSocketService => {
    if (!wsServiceRef.current) {
      const url = config?.url || process.env.NEXT_PUBLIC_BACKEND_URL || "";
      wsServiceRef.current = WebSocketService.getInstance({ url });
    }
    return wsServiceRef.current;
  }, [config?.url]);

  // 初始化（如果需要）
  const initialize = useCallback(() => {
    const service = getService();
    service.initialize();
  }, [getService]);

  // 订阅事件（带自动清理）
  const subscribe = useCallback(<T = any>(
    event: SocketEventType,
    handler: SocketEventHandler<T>,
    subscriptionId?: string
  ): string => {
    const service = getService();
    const id = service.subscribe(event, handler, subscriptionId);
    subscriptionsRef.current.add(id);
    return id;
  }, [getService]);

  // 取消订阅
  const unsubscribe = useCallback((subscriptionId: string): boolean => {
    const service = getService();
    const result = service.unsubscribe(subscriptionId);
    if (result) {
      subscriptionsRef.current.delete(subscriptionId);
    }
    return result;
  }, [getService]);

  // 组件卸载时自动清理订阅
  useEffect(() => {
    return () => {
      const service = getService();
      subscriptionsRef.current.forEach(subscriptionId => {
        service.unsubscribe(subscriptionId);
      });
      subscriptionsRef.current.clear();
    };
  }, [getService]);

  // 发送事件
  const emit = useCallback((event: string, data?: any): boolean => {
    const service = getService();
    return service.emit(event, data);
  }, [getService]);

  // 连接状态
  const isConnected = useCallback((): boolean => {
    const service = getService();
    return service.isConnected();
  }, [getService]);

  // 断开连接
  const disconnect = useCallback(() => {
    const service = getService();
    service.disconnect();
  }, [getService]);

  // 连接
  const connect = useCallback(() => {
    const service = getService();
    service.connect();
  }, [getService]);

  return {
    initialize,
    subscribe,
    unsubscribe,
    emit,
    isConnected,
    disconnect,
    connect,
    getSocketId: () => getService().getSocketId(),
    getSubscriptionCount: () => getService().getSubscriptionCount(),
  };
};