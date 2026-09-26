import { useEffect, useState, useRef, useCallback } from "react";
import { TelemetryReadingOut } from "./telemetry";

function getWsUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  if (typeof window !== "undefined") {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${window.location.host}`;
  }
  return "ws://localhost:8000";
}

interface UseWebSocketReturn {
  isConnected: boolean;
  lastMessage: TelemetryReadingOut | null;
  allMessages: TelemetryReadingOut[];
  isStale: boolean;
}

export function useWebSocket(): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<TelemetryReadingOut | null>(null);
  const [allMessages, setAllMessages] = useState<TelemetryReadingOut[]>([]);
  const [isStale, setIsStale] = useState(false);
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const staleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);
  
  const MAX_RETRIES = 5;
  const BASE_RECONNECT_MS = 1000;
  const STALE_MS = 30000; // 30 seconds without data means stale

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;
    
    try {
      const ws = new WebSocket(`${getWsUrl()}/ws/telemetry`);
      
      ws.onopen = () => {
        setIsConnected(true);
        retryCountRef.current = 0;
        console.log("WebSocket connected to telemetry stream");
      };
      
      ws.onmessage = (event) => {
        try {
          const data: TelemetryReadingOut = JSON.parse(event.data);
          setLastMessage(data);
          setAllMessages(prev => [data, ...prev].slice(0, 100)); // Keep last 100
          
          setIsStale(false);
          
          // Reset stale timeout
          if (staleTimeoutRef.current) clearTimeout(staleTimeoutRef.current);
          staleTimeoutRef.current = setTimeout(() => {
            setIsStale(true);
          }, STALE_MS);
          
        } catch (e) {
          console.error("Failed to parse websocket message", e);
        }
      };
      
      ws.onclose = () => {
        setIsConnected(false);
        setIsStale(true);
        
        // Exponential backoff reconnect
        if (retryCountRef.current < MAX_RETRIES) {
          const timeout = BASE_RECONNECT_MS * Math.pow(2, retryCountRef.current);
          retryCountRef.current += 1;
          
          console.log(`WebSocket disconnected. Retrying in ${timeout}ms...`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, timeout);
        } else {
          console.log("WebSocket max retries reached. Will not auto-reconnect.");
        }
      };
      
      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        // onClose will handle reconnect
      };
      
      wsRef.current = ws;
    } catch (e) {
      console.error("Failed to establish WebSocket connection", e);
    }
  }, []);

  useEffect(() => {
    connect();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (staleTimeoutRef.current) clearTimeout(staleTimeoutRef.current);
    };
  }, [connect]);

  return { isConnected, lastMessage, allMessages, isStale };
}
