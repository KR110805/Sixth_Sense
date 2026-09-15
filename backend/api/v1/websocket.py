from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from services.ws_manager import ws_manager


router = APIRouter(tags=["Realtime Telemetry"])


@router.websocket("/ws/telemetry")
async def websocket_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)
    try:
        while True:
            # We don't expect messages from the client right now, 
            # just keep the connection alive and listen for disconnects
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
