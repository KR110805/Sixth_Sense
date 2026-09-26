#!/usr/bin/env python3
import asyncio
import json
import subprocess
import time
import urllib.request
import websockets

CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

async def main():
    port = 9225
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
            # Wait for data-testid
            for _ in range(40):
                await ws.send(json.dumps({
                    "id": 10,
                    "method": "Runtime.evaluate",
                    "params": {"expression": "!!document.querySelector('[data-testid=\"safe-route-simulation\"]')"}
                }))
                while True:
                    m = json.loads(await ws.recv())
                    if m.get("id") == 10:
                        break
                if m.get("result", {}).get("result", {}).get("value", False):
                    break
                await asyncio.sleep(0.3)
                
            await asyncio.sleep(3.0)
            
            # Now evaluate everything about the map
            await ws.send(json.dumps({
                "id": 20,
                "method": "Runtime.evaluate",
                "params": {"expression": """
                    (() => {
                        const mapEl = document.querySelector('.leaflet-container');
                        const svg = document.querySelector('svg');
                        const paths = Array.from(document.querySelectorAll('svg path'));
                        const markers = Array.from(document.querySelectorAll('.leaflet-marker-icon'));
                        const routeCards = Array.from(document.querySelectorAll('.border-l-4, [class*="border-[#10B981]"]')).length;
                        return {
                            mapFound: !!mapEl,
                            svgFound: !!svg,
                            svgW: svg?.clientWidth,
                            svgH: svg?.clientHeight,
                            pathsCount: paths.length,
                            pathSample: paths.slice(0, 3).map(p => ({
                                stroke: p.getAttribute('stroke'),
                                d: p.getAttribute('d'),
                                fill: p.getAttribute('fill'),
                                strokeWidth: p.getAttribute('stroke-width')
                            })),
                            markersCount: markers.length,
                            markerSample: markers.slice(0, 4).map(m => ({
                                html: m.outerHTML.substring(0, 100),
                                left: m.style.left,
                                top: m.style.top
                            })),
                            candidateRoutesInDOM: document.querySelectorAll('[class*="border-"]').length
                        };
                    })()
                """, "returnByValue": True}
            }))
            
            while True:
                msg = json.loads(await ws.recv())
                if msg.get("id") == 20:
                    print("MAP DIAGNOSTIC:")
                    print(json.dumps(msg["result"]["result"]["value"], indent=2))
                    break
    finally:
        proc.terminate()

if __name__ == "__main__":
    asyncio.run(main())
