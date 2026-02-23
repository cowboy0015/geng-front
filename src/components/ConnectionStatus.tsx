// components/ConnectionStatus.tsx
import { useState, useEffect } from 'react';
import { wsManager } from '@/services/websocket';

const ConnectionStatus = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [connectionCount, setConnectionCount] = useState(0);

  useEffect(() => {
    // 订阅连接事件
    const connectKey = wsManager.subscribe('connect', () => {
      setIsConnected(true);
      console.log('Connected to server');
    });

    // 订阅断开事件
    const disconnectKey = wsManager.subscribe('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from server');
    });

    // 订阅连接数更新
    const connectionKey = wsManager.subscribe('connectionUpdated', (count: number) => {
      setConnectionCount(count);
    });

    return () => {
      // 组件卸载时取消订阅
      wsManager.unsubscribe(connectKey);
      wsManager.unsubscribe(disconnectKey);
      wsManager.unsubscribe(connectionKey);
    };
  }, []);

  return null
};

export default ConnectionStatus;