#!/usr/bin/env python3
import asyncio
import json
import subprocess
import time
import urllib.request
import websockets

CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

async def main():
    port = 9224
    proc = subprocess.Popen([
        CHROME_BIN, "--headless=new", f"--remote-debugging-port={port}", "--window-size=1440,900", "--disable-gpu", "--no-sandbox", "about:blank"
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    try:
        for _ in range(20):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=1) as resp:
                    if resp.status == 200:
                        break
            except Exception:
                time.sleep(0.3)
        
        req = urllib.request.Request(f"http://127.0.0.1:{port}/json/new?http://localhost:3000/scenario-lab/response-simulation", method="PUT")
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode())
            ws_url = data["webSocketDebuggerUrl"]
        
        async with websockets.connect(ws_url) as ws:
            await ws.send(json.dumps({"id": 1, "method": "Runtime.enable"}))
            await ws.send(json.dumps({
                "id": 10,
                "method": "Runtime.evaluate",
                "params": {"expression": """
                    window.__ERRORS__ = [];
                    window.addEventListener('error', e => window.__ERRORS__.push({ msg: e.message, src: e.filename, line: e.lineno }));
                    window.addEventListener('unhandledrejection', e => window.__ERRORS__.push({ msg: 'UnhandledRejection: ' + e.reason }));
                """}
            }))
            await asyncio.sleep(4.0)
            
            await ws.send(json.dumps({
                "id": 2,
                "method": "Runtime.evaluate",
                "params": {"expression": """
                    (() => {
                        const paths = Array.from(document.querySelectorAll('path')).map(p => ({
                            stroke: p.getAttribute('stroke'),
                            dLength: p.getAttribute('d')?.length || 0,
                        }));
                        const markers = Array.from(document.querySelectorAll('.leaflet-marker-icon')).length;
                        return {
                            pathsCount: paths.length,
                            markersCount: markers,
                            windowErrors: window.__ERRORS__ || []
                        };
                    })()
                """, "returnByValue": True}
            }))
            
            while True:
                msg = json.loads(await ws.recv())
                if msg.get("id") == 2:
                    print("MAP DEBUG RESULT:")
                    print(json.dumps(msg["result"]["result"]["value"], indent=2))
                    break
    finally:
        proc.terminate()

if __name__ == "__main__":
    asyncio.run(main())
