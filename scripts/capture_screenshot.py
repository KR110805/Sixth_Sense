#!/usr/bin/env python3
import asyncio
import base64
import json
import subprocess
import time
import sys
import urllib.request
import websockets

CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

async def capture(url: str, output_path: str, width: int = 1440, height: int = 900, click_selector: str = "", extra_delay: float = 2.0):
    port = 9222
    proc = subprocess.Popen([
        CHROME_BIN,
        "--headless=new",
        f"--remote-debugging-port={port}",
        f"--window-size={width},{height}",
        "--disable-gpu",
        "--no-sandbox",
        "about:blank"
    ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    try:
        for _ in range(30):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/json/version", timeout=1) as resp:
                    if resp.status == 200:
                        break
            except Exception:
                time.sleep(0.2)
        
        req = urllib.request.Request(f"http://127.0.0.1:{port}/json/new?{url}", method="PUT")
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode())
            ws_url = data["webSocketDebuggerUrl"]
            target_id = data["id"]
        
        async with websockets.connect(ws_url) as ws:
            msg_id = 1
            await ws.send(json.dumps({"id": msg_id, "method": "Page.enable"}))
            msg_id += 1
            await ws.send(json.dumps({"id": msg_id, "method": "Runtime.enable"}))
            
            # Wait for content to render by polling DOM
            for attempt in range(40):
                msg_id += 1
                await ws.send(json.dumps({
                    "id": msg_id,
                    "method": "Runtime.evaluate",
                    "params": {"expression": "!!document.querySelector('[data-testid=\"safe-route-simulation\"]') || !!document.querySelector('main')"}
                }))
                ready = False
                while True:
                    resp = await ws.recv()
                    res_json = json.loads(resp)
                    if res_json.get("id") == msg_id:
                        val = res_json.get("result", {}).get("result", {}).get("value", False)
                        if val is True:
                            ready = True
                        break
                if ready:
                    break
                await asyncio.sleep(0.3)
            
            # Wait additional time for Leaflet tiles and polylines to stabilize
            await asyncio.sleep(extra_delay)
            
            # If click selector requested, perform click via Runtime.evaluate
            if click_selector:
                msg_id += 1
                await ws.send(json.dumps({
                    "id": msg_id,
                    "method": "Runtime.evaluate",
                    "params": {"expression": f"""
                        (() => {{
                            window.__consoleErrors = [];
                            window.addEventListener('error', e => window.__consoleErrors.push(e.message + ' ' + (e.error ? e.error.stack : '')));
                            const el = document.querySelector('{click_selector}');
                            if (el) {{
                                el.click();
                                return true;
                            }}
                            return false;
                        }})()
                    """}
                }))
                while True:
                    resp = await ws.recv()
                    res_json = json.loads(resp)
                    if res_json.get("id") == msg_id:
                        break
                # Wait 1.5 seconds for blockage recalculation & animation
                await asyncio.sleep(1.5)
                # Check for errors
                msg_id += 1
                await ws.send(json.dumps({
                    "id": msg_id,
                    "method": "Runtime.evaluate",
                    "params": {"expression": "window.__consoleErrors ? window.__consoleErrors.join('\\n---ERR---\\n') : ''"}
                }))
                while True:
                    resp = await ws.recv()
                    res_json = json.loads(resp)
                    if res_json.get("id") == msg_id:
                        val = res_json.get("result", {}).get("result", {}).get("value", "")
                        if val:
                            print("BROWSER EXCEPTION:", val)
                        break
            
            # Take screenshot
            msg_id += 1
            await ws.send(json.dumps({"id": msg_id, "method": "Page.captureScreenshot", "params": {"format": "png"}}))
            while True:
                resp = await ws.recv()
                msg = json.loads(resp)
                if msg.get("id") == msg_id:
                    if "result" in msg and "data" in msg["result"]:
                        img_data = base64.b64decode(msg["result"]["data"])
                        with open(output_path, "wb") as f:
                            f.write(img_data)
                        print(f"Screenshot saved to {output_path} ({len(img_data)} bytes)")
                    else:
                        print(f"Error capturing: {msg}")
                    break
                
        try:
            req_close = urllib.request.Request(f"http://127.0.0.1:{port}/json/close/{target_id}")
            urllib.request.urlopen(req_close)
        except Exception:
            pass
            
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=2)
        except Exception:
            proc.kill()

if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000/scenario-lab/response-simulation"
    out = sys.argv[2] if len(sys.argv) > 2 else "/tmp/sim_screen.png"
    w = int(sys.argv[3]) if len(sys.argv) > 3 else 1440
    h = int(sys.argv[4]) if len(sys.argv) > 4 else 900
    click_sel = sys.argv[5] if len(sys.argv) > 5 else ""
    delay = float(sys.argv[6]) if len(sys.argv) > 6 else 2.5
    asyncio.run(capture(url, out, w, h, click_sel, delay))
