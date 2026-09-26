from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from services.ws_manager import ws_manager


router = APIRouter(tags=["Realtime Telemetry"])


@router.websocket("/ws/telemetry")
async def websocket_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket, role="general")
    try:
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, role="general")


@router.websocket("/ws/mobile/{role}")
async def mobile_role_websocket(websocket: WebSocket, role: str):
    """Role-filtered WebSocket connection for mobile dashboards (citizen, police, rescue)."""
    norm_role = role.lower()
    await ws_manager.connect(websocket, role=norm_role)
    try:
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, role=norm_role)


@router.websocket("/ws/demo")
async def demo_protocol_websocket(websocket: WebSocket):
    """Dedicated WebSocket connection for central demo protocol control center."""
    await ws_manager.connect(websocket, role="demo")
    try:
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket, role="demo")

