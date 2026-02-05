/**
 * Sentinel Node - Socket.io Hook
 * Handles real-time communication with the backend
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { WazuhAlert, ConnectionStatus, HeartbeatData } from '@/types';

interface UseSocketProps {
  onAlert: (alert: WazuhAlert) => void;
  onConnectionStatus?: (status: ConnectionStatus) => void;
  onHeartbeat?: (data: HeartbeatData) => void;
}

export function useSocket({ onAlert, onConnectionStatus, onHeartbeat }: UseSocketProps) {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus | null>(null);

  useEffect(() => {
    // Connect to backend
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';
    
    console.log('[Socket] Connecting to:', socketUrl);
    
    const socket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket.id);
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected');
      setIsConnected(false);
    });

    socket.on('connection-status', (status: ConnectionStatus) => {
      console.log('[Socket] Connection status:', status);
      setConnectionStatus(status);
      onConnectionStatus?.(status);
    });

    socket.on('attack-event', (alert: WazuhAlert) => {
      onAlert(alert);
    });

    socket.on('wazuh-alerts', (alerts: WazuhAlert[]) => {
      // Process batch alerts
      alerts.forEach((alert, index) => {
        setTimeout(() => {
          onAlert(alert);
        }, index * 50);
      });
    });

    socket.on('heartbeat', (data: HeartbeatData) => {
      onHeartbeat?.(data);
    });

    socket.on('error', (error) => {
      console.error('[Socket] Error:', error);
    });

    return () => {
      socket.disconnect();
    };
  }, [onAlert, onConnectionStatus, onHeartbeat]);

  // Trigger demo mode
  const triggerDemo = useCallback((count: number = 10, rapid: boolean = false) => {
    if (socketRef.current) {
      socketRef.current.emit('trigger-demo', { count, rapid });
    }
  }, []);

  // Trigger demo burst
  const triggerDemoBurst = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.emit('demo-burst');
    }
  }, []);

  return {
    socket: socketRef.current,
    isConnected,
    connectionStatus,
    triggerDemo,
    triggerDemoBurst
  };
}
