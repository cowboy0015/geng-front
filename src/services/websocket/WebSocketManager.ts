// services/WebSocketManager.ts
import WebSocketService, { SocketEventType, SocketEventHandler } from "./WebSocketService";

class WebSocketManager {
  private wsService: WebSocketService;
  private subscriptions: Map<string, string> = new Map();

  constructor(config?: { url: string }) {
    const url = config?.url || process.env.NEXT_PUBLIC_BACKEND_URL || "";
    this.wsService = WebSocketService.getInstance({ url });
    this.wsService.initialize();
  }

  // 简化订阅方法，自动管理订阅ID
  public subscribe<T = any>(
    event: SocketEventType,
    handler: SocketEventHandler<T>,
    key?: string
  ): string {
    const subscriptionKey = key || `${event}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const subscriptionId = this.wsService.subscribe(event, handler, subscriptionKey);
    this.subscriptions.set(subscriptionKey, subscriptionId);
    return subscriptionKey;
  }

  // 通过key取消订阅
  public unsubscribe(key: string): boolean {
    const subscriptionId = this.subscriptions.get(key);
    if (subscriptionId) {
      const result = this.wsService.unsubscribe(subscriptionId);
      if (result) {
        this.subscriptions.delete(key);
      }
      return result;
    }
    return false;
  }

  // 批量取消订阅
  public unsubscribeMultiple(keys: string[]): number {
    let count = 0;
    keys.forEach(key => {
      if (this.unsubscribe(key)) {
        count++;
      }
    });
    return count;
  }

  // 取消所有本管理器创建的订阅
  public unsubscribeAll(): number {
    const count = this.subscriptions.size;
    this.subscriptions.forEach((subscriptionId, key) => {
      this.wsService.unsubscribe(subscriptionId);
    });
    this.subscriptions.clear();
    return count;
  }

  // 代理其他方法
  public emit(event: string, data?: any): boolean {
    return this.wsService.emit(event, data);
  }

  public isConnected(): boolean {
    return this.wsService.isConnected();
  }

  public getSocketId(): string | undefined {
    return this.wsService.getSocketId();
  }

  public disconnect(): void {
    this.wsService.disconnect();
  }

  public connect(): void {
    this.wsService.connect();
  }

  public getSubscriptionCount(): number {
    return this.wsService.getSubscriptionCount();
  }

  public getManagedSubscriptionCount(): number {
    return this.subscriptions.size;
  }
}

export default WebSocketManager;