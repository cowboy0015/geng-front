// services/WebSocketService.ts
import { io, Socket } from "socket.io-client";

// 事件类型定义
export type SocketEventType = 
  | 'connectionUpdated'
  | 'TokenCreated'
  | 'Swap'
  | 'TokenNotCreated'
  | 'MessageUpdated'
  | 'Completed'
  | 'Migrated'
  | 'connect'
  | 'disconnect';

// 事件回调类型
export type SocketEventHandler<T = any> = (data: T) => void;

// 事件订阅项
interface Subscription {
  id: string;
  event: SocketEventType;
  handler: SocketEventHandler;
}

// 服务配置
interface WebSocketConfig {
  url: string;
  autoConnect?: boolean;
  reconnection?: boolean;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
}

class WebSocketService {
  private static instance: WebSocketService | null = null;
  private socket: Socket | null = null;
  private subscriptions: Subscription[] = [];
  private subscriptionCounter = 0;
  private config: WebSocketConfig;
  private isInitialized = false;

  private constructor(config: WebSocketConfig) {
    this.config = {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      ...config
    };
  }

  // 获取单例实例
  public static getInstance(config?: WebSocketConfig): WebSocketService {
    if (!WebSocketService.instance) {
      if (!config) {
        throw new Error("WebSocketService must be initialized with config on first call");
      }
      WebSocketService.instance = new WebSocketService(config);
    }
    return WebSocketService.instance;
  }

  // 初始化连接
  public initialize(): void {
    if (this.isInitialized) {
      console.warn("WebSocketService already initialized");
      return;
    }

    if (this.socket?.connected) {
      console.log("WebSocket already connected");
      return;
    }

    this.socket = io(this.config.url, {
      transports: ["websocket"],
      autoConnect: this.config.autoConnect,
      reconnection: this.config.reconnection,
      reconnectionAttempts: this.config.reconnectionAttempts,
      reconnectionDelay: this.config.reconnectionDelay,
    });

    this.setupEventListeners();
    this.isInitialized = true;
  }

  // 设置基础事件监听
  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on("connect", async () => {
      console.log("Connected to backend", this.socket?.id);
      this.emitToSubscribers('connect', { socketId: this.socket?.id });
    });

    this.socket.on("disconnect", () => {
      console.log("Disconnected from backend");
      this.emitToSubscribers('disconnect', {});
    });

    // 预定义的事件监听
    const predefinedEvents: SocketEventType[] = [
      'connectionUpdated',
      'TokenCreated',
      'Swap',
      'TokenNotCreated',
      'MessageUpdated',
      'Completed',
      'Migrated'
    ];

    predefinedEvents.forEach(event => {
      this.socket?.on(event, (data: any) => {
        console.log(`Received ${event} event:`, data);
        this.emitToSubscribers(event, data);
      });
    });
  }

  // 订阅事件
  public subscribe<T = any>(
    event: SocketEventType,
    handler: SocketEventHandler<T>,
    subscriptionId?: string
  ): string {
    const id = subscriptionId || `sub_${++this.subscriptionCounter}`;
    
    // 检查是否已存在相同ID的订阅
    const existingIndex = this.subscriptions.findIndex(sub => sub.id === id);
    if (existingIndex !== -1) {
      // 如果已存在，替换handler
      this.subscriptions[existingIndex].handler = handler as SocketEventHandler;
      console.log(`Updated subscription ${id} for event ${event}`);
    } else {
      // 添加新订阅
      this.subscriptions.push({
        id,
        event,
        handler: handler as SocketEventHandler
      });
      console.log(`Subscribed to ${event}, subscription ID: ${id}`);
    }
    
    return id;
  }

  // 取消订阅
  public unsubscribe(subscriptionId: string): boolean {
    const index = this.subscriptions.findIndex(sub => sub.id === subscriptionId);
    if (index !== -1) {
      const removed = this.subscriptions.splice(index, 1)[0];
      console.log(`Unsubscribed from ${removed.event}, ID: ${subscriptionId}`);
      return true;
    }
    console.warn(`Subscription ID ${subscriptionId} not found`);
    return false;
  }

  // 取消订阅特定事件的所有监听器
  public unsubscribeAll(event: SocketEventType): number {
    const countBefore = this.subscriptions.length;
    this.subscriptions = this.subscriptions.filter(sub => sub.event !== event);
    const removedCount = countBefore - this.subscriptions.length;
    console.log(`Unsubscribed ${removedCount} subscriptions from ${event}`);
    return removedCount;
  }

  // 向所有订阅者发送事件
  private emitToSubscribers(event: SocketEventType, data: any): void {
    const subscribers = this.subscriptions.filter(sub => sub.event === event);
    
    if (subscribers.length === 0) {
      console.log(`No subscribers for event: ${event}`);
      return;
    }

    console.log(`Emitting ${event} to ${subscribers.length} subscriber(s)`);
    
    subscribers.forEach(sub => {
      try {
        sub.handler(data);
      } catch (error) {
        console.error(`Error in ${event} handler (${sub.id}):`, error);
      }
    });
  }

  // 手动发送事件到服务器
  public emit(event: string, data?: any): boolean {
    if (!this.socket) {
      console.error("Socket not initialized");
      return false;
    }
    
    if (!this.socket.connected) {
      console.warn("Socket not connected, attempting to emit", event);
      // 可以尝试重新连接或缓存事件
    }
    
    this.socket.emit(event, data);
    console.log(`Emitted ${event} to server:`, data);
    return true;
  }

  // 获取连接状态
  public isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // 获取socket ID
  public getSocketId(): string | undefined {
    return this.socket?.id;
  }

  // 断开连接
  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      console.log("WebSocket disconnected");
    }
  }

  // 连接（如果已断开）
  public connect(): void {
    if (this.socket && !this.socket.connected) {
      this.socket.connect();
    }
  }

  // 重新连接
  public reconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket.connect();
    }
  }

  // 清除所有订阅
  public clearAllSubscriptions(): number {
    const count = this.subscriptions.length;
    this.subscriptions = [];
    console.log(`Cleared all ${count} subscriptions`);
    return count;
  }

  // 获取活动订阅数
  public getSubscriptionCount(): number {
    return this.subscriptions.length;
  }

  // 获取特定事件的订阅数
  public getEventSubscriptionCount(event: SocketEventType): number {
    return this.subscriptions.filter(sub => sub.event === event).length;
  }

  // 获取所有活动订阅
  public getActiveSubscriptions(): Array<{id: string, event: SocketEventType}> {
    return this.subscriptions.map(({ id, event }) => ({ id, event }));
  }

  // 销毁实例（用于测试或清理）
  public static destroy(): void {
    if (WebSocketService.instance) {
      WebSocketService.instance.disconnect();
      WebSocketService.instance.clearAllSubscriptions();
      WebSocketService.instance = null;
    }
  }
}

export default WebSocketService;