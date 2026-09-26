from typing import List, Dict, Optional
from fastapi import WebSocket


class WebSocketManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.role_connections: Dict[str, List[WebSocket]] = {
            "citizen": [],
            "police": [],
            "rescue": [],
            "demo": [],
            "general": [],
        }

    async def connect(self, websocket: WebSocket, role: str = "general"):
        await websocket.accept()
        self.active_connections.append(websocket)
        role_key = role.lower()
        if role_key not in self.role_connections:
            self.role_connections[role_key] = []
        self.role_connections[role_key].append(websocket)

    def disconnect(self, websocket: WebSocket, role: str = "general"):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        role_key = role.lower()
        if role_key in self.role_connections and websocket in self.role_connections[role_key]:
            self.role_connections[role_key].remove(websocket)

    async def broadcast(self, message: dict):
        """Broadcasts payload to all connected clients."""
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                pass

    async def broadcast_to_role(self, role: str, message: dict):
        """Broadcasts payload strictly to clients subscribed under the target role."""
        role_key = role.lower()
        targets = self.role_connections.get(role_key, [])
        for connection in list(targets):
            try:
                await connection.send_json(message)
            except Exception:
                pass


ws_manager = WebSocketManager()

