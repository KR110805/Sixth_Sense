"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "./DashboardContext";
import { TelemetryReadingOut } from "../../lib/telemetry";
import { Radio, AlertTriangle, Eye, RefreshCw, ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

interface NodeVisualData {
  key: PilotLocationKey;
  sensor_id: string;
  name: string;
  position: THREE.Vector3;
  color: THREE.Color;
}

const NODES_CONFIG: NodeVisualData[] = [
  {
    key: "guwahati",
    sensor_id: "NODE-GHY-01",
    name: "Guwahati (Valley)",
    position: new THREE.Vector3(-14, 1.2, 8),
    color: new THREE.Color(0x10b981), // Green / Low-Moderate
  },
  {
    key: "shillong",
    sensor_id: "NODE-SLG-02",
    name: "Shillong (Plateau)",
    position: new THREE.Vector3(2, 4.5, 6),
    color: new THREE.Color(0xf97316), // Orange / High
  },
  {
    key: "tawang",
    sensor_id: "NODE-TWA-03",
    name: "Tawang (Ridge)",
    position: new THREE.Vector3(12, 10.5, -10),
    color: new THREE.Color(0xf43f5e), // Red / Critical-High
  },
];

export const SensorScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    selectedLocation,
    setSelectedLocation,
    telemetryMap,
    isTelemetryStale,
    isWsConnected,
    activeSensorTelemetry,
    openTechnicalDrawerWithTab,
  } = useDashboard();

  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [controlsRef, setControlsRef] = useState<OrbitControls | null>(null);
  const [webGlSupported, setWebGlSupported] = useState<boolean | null>(null);

  // Store live telemetry in a ref to avoid tearing down the Three.js scene on every frame
  const telemetryRef = useRef<Record<string, TelemetryReadingOut>>(telemetryMap);
  useEffect(() => {
    telemetryRef.current = telemetryMap;
  }, [telemetryMap]);

  const selectedLocRef = useRef<PilotLocationKey>(selectedLocation);
  useEffect(() => {
    selectedLocRef.current = selectedLocation;
  }, [selectedLocation]);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 380;

    // Check for prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030712); // Tailwind slate-950
    scene.fog = new THREE.FogExp2(0x030712, 0.018);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 300);
    camera.position.set(0, 22, 38);

    // 2. Renderer with safe WebGL context creation
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvasRef.current,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      setWebGlSupported(true);
    } catch (err) {
      console.warn("WebGL not available or context creation failed, enabling 2D topological fallback:", err);
      setWebGlSupported(false);
      return;
    }

    // 3. Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // Do not go beneath terrain
    controls.minDistance = 15;
    controls.maxDistance = 75;
    controls.target.set(0, 4, 0);
    setControlsRef(controls);

    // 4. Lighting
    const ambientLight = new THREE.AmbientLight(0x38bdf8, 0.4);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.85);
    directionalLight.position.set(20, 40, 20);
    scene.add(directionalLight);

    const rimLight = new THREE.DirectionalLight(0x0ea5e9, 0.5);
    rimLight.position.set(-20, 10, -20);
    scene.add(rimLight);

    // 5. Terrain Surface Geometry (Himalayan / NER foothill slope representation)
    const terrainWidth = 64;
    const terrainHeight = 48;
    const terrainSegments = 48;
    const terrainGeo = new THREE.PlaneGeometry(terrainWidth, terrainHeight, terrainSegments, terrainSegments);
    terrainGeo.rotateX(-Math.PI / 2);

    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      // Continuous topographic rise from southwest (Guwahati valley) to northeast (Tawang alpine ridge)
      const u = (x + 32) / 64;
      const v = (z + 24) / 48;
      const elevation = Math.pow(u, 1.4) * 12.0 - (v * 3.0) + Math.sin(x * 0.25) * Math.cos(z * 0.25) * 1.5;
      posAttr.setY(i, Math.max(0.2, elevation));
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.85,
      metalness: 0.15,
      wireframe: false,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    scene.add(terrainMesh);

    // Subtle terrain wireframe overlay for precision operational feel
    const wireframeMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    });
    const wireframeMesh = new THREE.Mesh(terrainGeo, wireframeMat);
    wireframeMesh.position.y += 0.02;
    scene.add(wireframeMesh);

    // 6. Sensor Nodes & Visual Markers
    const nodeMeshes: THREE.Group[] = [];
    const raycastTargets: THREE.Object3D[] = [];

    const nodeGeo = new THREE.SphereGeometry(0.7, 16, 16);
    const ringGeo = new THREE.RingGeometry(1.2, 1.4, 32);
    ringGeo.rotateX(-Math.PI / 2);

    NODES_CONFIG.forEach((cfg) => {
      const group = new THREE.Group();
      group.position.copy(cfg.position);
      group.userData = { key: cfg.key, sensor_id: cfg.sensor_id, name: cfg.name };

      // Core sphere
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      });
      const sphere = new THREE.Mesh(nodeGeo, mat);
      sphere.userData = { key: cfg.key, sensor_id: cfg.sensor_id };
      group.add(sphere);
      raycastTargets.push(sphere);

      // Radar / vibration concentric ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = -0.5;
      group.add(ring);

      // Vertical beacon line extending into terrain
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -cfg.position.y, 0),
      ]);
      const lineMat = new THREE.LineDashedMaterial({
        color: 0x38bdf8,
        dashSize: 0.5,
        gapSize: 0.3,
        transparent: true,
        opacity: 0.5,
      });
      const beaconLine = new THREE.Line(lineGeo, lineMat);
      beaconLine.computeLineDistances();
      group.add(beaconLine);

      scene.add(group);
      nodeMeshes.push(group);
    });

    // 7. Sensor Wireless Telemetry Mesh Network Lines
    const networkPoints = [
      NODES_CONFIG[0].position,
      NODES_CONFIG[1].position,
      NODES_CONFIG[2].position,
      NODES_CONFIG[0].position,
    ];
    const networkGeo = new THREE.BufferGeometry().setFromPoints(networkPoints);
    const networkMat = new THREE.LineDashedMaterial({
      color: 0x0ea5e9,
      dashSize: 1.0,
      gapSize: 0.8,
      transparent: true,
      opacity: 0.35,
    });
    const networkMesh = new THREE.Line(networkGeo, networkMat);
    networkMesh.computeLineDistances();
    scene.add(networkMesh);

    // 8. Rainfall Particle System (Driven by live rainfall rate)
    const rainCount = 1200;
    const rainGeo = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      // Deterministic particle distribution (golden-ratio quasi-random sequence)
      const u = ((i * 0.6180339887) % 1) - 0.5;
      const v = (i * 0.7548776662) % 1;
      const w = ((i * 0.5698402910) % 1) - 0.5;
      rainPositions[i * 3] = u * terrainWidth;
      rainPositions[i * 3 + 1] = v * 25 + 2;
      rainPositions[i * 3 + 2] = w * terrainHeight;
    }
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));

    const rainMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.18,
      transparent: true,
      opacity: 0.65,
    });
    const rainSystem = new THREE.Points(rainGeo, rainMat);
    scene.add(rainSystem);

    // 9. Interactive Raycaster for Sensor Selection
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(raycastTargets);
      if (intersects.length > 0) {
        const id = intersects[0].object.userData.key;
        setHoveredNode(id);
      } else {
        setHoveredNode(null);
      }
    };

    const onPointerDown = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(raycastTargets);
      if (intersects.length > 0) {
        const key = intersects[0].object.userData.key as PilotLocationKey;
        if (key) {
          setSelectedLocation(key);
        }
      }
    };

    renderer.domElement.addEventListener("mousemove", onPointerMove);
    renderer.domElement.addEventListener("mousedown", onPointerDown);

    // 10. Responsive Resizing
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // 11. Animation Loop with Deterministic Telemetry Mappings
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Update Controls
      controls.update();

      // Read current live telemetry
      const currentTelemetry = telemetryRef.current;
      const activeLoc = selectedLocRef.current;

      // Update Nodes based on real telemetry
      nodeMeshes.forEach((group, idx) => {
        const cfg = NODES_CONFIG[idx];
        const t = currentTelemetry[cfg.sensor_id];
        const isSelected = activeLoc === cfg.key;

        // Base color according to anomaly state or risk severity
        const sphereMesh = group.children[0] as THREE.Mesh;
        const ringMesh = group.children[1] as THREE.Mesh;

        const isAnomalous = t?.quality_flag === "ANOMALOUS" || (t?.pore_pressure_kpa && t.pore_pressure_kpa > 25);

        // Ground Movement Mapping: displace node position slightly based on movement_mm
        const movementMm = t?.ground_movement_mm || 0.0;
        const dispY = (movementMm / 20.0) * 1.5; // up to 1.5 units displacement
        group.position.y = cfg.position.y + dispY;

        // Vibration Wave Mapping: expand and pulse ring based on vibration_g
        const vib = t?.vibration_g || 0.01;
        const vibFactor = Math.min(3.0, Math.max(0.5, vib / 0.05));
        const pulse = prefersReducedMotion ? 1.0 : 1.0 + Math.sin(elapsed * 6.0 * vibFactor) * (0.2 * vibFactor);
        ringMesh.scale.set(pulse, pulse, pulse);

        // Highlight selected node
        if (isSelected) {
          sphereMesh.scale.set(1.3, 1.3, 1.3);
          (sphereMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9;
        } else {
          sphereMesh.scale.set(1.0, 1.0, 1.0);
          (sphereMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = isAnomalous ? 0.8 : 0.3;
        }
      });

      // Rainfall Mapping: particle fall speed and visibility based on active rainfall rate
      if (!prefersReducedMotion) {
        const activeNodeConfig = NODES_CONFIG.find((n) => n.key === activeLoc) || NODES_CONFIG[1];
        const activeT = currentTelemetry[activeNodeConfig.sensor_id];
        const rainRate = activeT?.rainfall_mm_hr || 5.0;
        const fallSpeed = Math.min(35.0, Math.max(8.0, rainRate * 1.2));

        const positions = rainGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < rainCount; i++) {
          positions[i * 3 + 1] -= delta * fallSpeed;
          // Wrap around top
          if (positions[i * 3 + 1] < 0.2) {
            positions[i * 3 + 1] = 25.0;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    // 12. Cleanup on Unmount (Zero memory leaks)
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("mousemove", onPointerMove);
      renderer.domElement.removeEventListener("mousedown", onPointerDown);

      controls.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      wireframeMat.dispose();
      nodeGeo.dispose();
      ringGeo.dispose();
      networkGeo.dispose();
      networkMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      renderer.dispose();
    };
  }, [setSelectedLocation]);

  // Camera preset handlers
  const handleResetCamera = () => {
    if (!controlsRef) return;
    controlsRef.object.position.set(0, 22, 38);
    controlsRef.target.set(0, 4, 0);
    controlsRef.update();
  };

  const handleTopView = () => {
    if (!controlsRef) return;
    controlsRef.object.position.set(0, 48, 0.1);
    controlsRef.target.set(0, 0, 0);
    controlsRef.update();
  };

  const handleSlopeProfile = () => {
    if (!controlsRef) return;
    controlsRef.object.position.set(-36, 12, 10);
    controlsRef.target.set(0, 5, 0);
    controlsRef.update();
  };

  return (
    <div ref={containerRef} className="relative w-full h-[400px] bg-gray-50 rounded-xl overflow-hidden border border-gray-200">
      {/* 3D WebGL Canvas */}
      <canvas ref={canvasRef} className={`w-full h-full block ${webGlSupported === false ? "hidden" : ""}`} />

      {/* 2D Topological Fallback (when WebGL is disabled or unavailable) */}
      {webGlSupported === false && (
        <div className="absolute inset-0 z-0 bg-gray-50 flex flex-col justify-between p-4">
          <div className="flex-1 flex items-center justify-center">
            <svg className="w-full h-full max-h-[300px]" viewBox="0 0 700 280">
              <defs>
                <linearGradient id="terrainGrad2d" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#0f172a" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0.98" />
                </linearGradient>
                <linearGradient id="meshLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.8" />
                </linearGradient>
              </defs>

              {/* Grid backdrop */}
              <g opacity="0.12">
                {[50, 100, 150, 200].map((y) => (
                  <line key={`grid-${y}`} x1="40" y1={y} x2="660" y2={y} stroke="#38bdf8" strokeDasharray="3 3" />
                ))}
              </g>

              {/* Terrain Elevation Cross Section Profile */}
              <path
                d="M 40 230 Q 140 220 240 200 T 440 130 T 660 55 L 660 270 L 40 270 Z"
                fill="url(#terrainGrad2d)"
                stroke="#1e293b"
                strokeWidth="2"
              />
              <path
                d="M 40 230 Q 140 220 240 200 T 440 130 T 660 55"
                fill="none"
                stroke="#0284c7"
                strokeWidth="2"
                strokeDasharray="4 2"
              />

              {/* Sensor Inter-Mesh Connection Lines */}
              <line x1="140" y1="215" x2="380" y2="140" stroke="url(#meshLineGrad)" strokeWidth="2" strokeDasharray="4 4" />
              <line x1="380" y1="140" x2="620" y2="70" stroke="url(#meshLineGrad)" strokeWidth="2" strokeDasharray="4 4" />

              {/* Node 1: Guwahati (Valley) */}
              <g
                className="cursor-pointer"
                onClick={() => setSelectedLocation("guwahati")}
              >
                <circle
                  cx="140"
                  cy="215"
                  r={selectedLocation === "guwahati" ? "15" : "10"}
                  fill="#10b981"
                  fillOpacity="0.25"
                  stroke="#10b981"
                  strokeWidth={selectedLocation === "guwahati" ? "3" : "1.5"}
                />
                <circle cx="140" cy="215" r="5" fill="#10b981" />
                <text x="140" y="245" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  NODE-GHY-01
                </text>
                <text x="140" y="258" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                  Guwahati (55m)
                </text>
              </g>

              {/* Node 2: Shillong (Plateau) */}
              <g
                className="cursor-pointer"
                onClick={() => setSelectedLocation("shillong")}
              >
                <circle
                  cx="380"
                  cy="140"
                  r={selectedLocation === "shillong" ? "15" : "10"}
                  fill="#f97316"
                  fillOpacity="0.25"
                  stroke="#f97316"
                  strokeWidth={selectedLocation === "shillong" ? "3" : "1.5"}
                />
                <circle cx="380" cy="140" r="5" fill="#f97316" />
                <text x="380" y="120" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  NODE-SLG-02
                </text>
                <text x="380" y="107" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                  Shillong (1525m)
                </text>
              </g>

              {/* Node 3: Tawang (Alpine Ridge) */}
              <g
                className="cursor-pointer"
                onClick={() => setSelectedLocation("tawang")}
              >
                <circle
                  cx="620"
                  cy="70"
                  r={selectedLocation === "tawang" ? "15" : "10"}
                  fill="#f43f5e"
                  fillOpacity="0.25"
                  stroke="#f43f5e"
                  strokeWidth={selectedLocation === "tawang" ? "3" : "1.5"}
                />
                <circle cx="620" cy="70" r="5" fill="#f43f5e" />
                <text x="620" y="50" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  NODE-TWA-03
                </text>
                <text x="620" y="37" textAnchor="middle" fill="#64748b" fontSize="9" fontFamily="monospace">
                  Tawang (3048m)
                </text>
              </g>
            </svg>
          </div>
        </div>
      )}

      {/* Top Overlay Badges */}
      <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none z-10">
        <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-white text-accent border border-gray-300">
          {webGlSupported === false ? "2D TOPOLOGY SENSOR SCENE" : "THREE.JS 3D SCENE"}
        </span>

        {isTelemetryStale ? (
          <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-amber-950/90 text-amber-300 border border-amber-800">
            <AlertTriangle className="w-3 h-3" />
            <span>STALE TELEMETRY</span>
          </span>
        ) : (
          <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-emerald-950/90 text-emerald-300 border border-emerald-800">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>LIVE TELEMETRY</span>
          </span>
        )}
      </div>

      {/* Camera Preset Controls */}
      <div className="absolute top-3 right-3 flex items-center gap-1 z-10 bg-white border border-gray-200 p-1 rounded-lg">
        <button
          onClick={handleResetCamera}
          className="px-2 py-1 text-[10px] font-mono rounded text-gray-600 hover:bg-gray-100 hover:text-accent transition-colors"
          title="Reset Perspective Camera"
        >
          Perspective
        </button>
        <button
          onClick={handleTopView}
          className="px-2 py-1 text-[10px] font-mono rounded text-gray-600 hover:bg-gray-100 hover:text-accent transition-colors"
          title="Top-Down Plan View"
        >
          Top View
        </button>
        <button
          onClick={handleSlopeProfile}
          className="px-2 py-1 text-[10px] font-mono rounded text-gray-600 hover:bg-gray-100 hover:text-accent transition-colors"
          title="Slope Profile Elevation View"
        >
          Profile
        </button>
      </div>

      {/* Floating Compact Sensor Inspector (Section 15) */}
      <div className="absolute bottom-3 left-3 z-10 bg-white/95 border border-gray-200 rounded-lg p-3 max-w-[280px] text-xs shadow-md backdrop-blur">
        <div className="flex items-center justify-between border-b border-gray-200 pb-1.5 mb-2">
          <div className="flex items-center gap-1.5 font-bold text-gray-700">
            <Radio className="w-3.5 h-3.5 text-accent" />
            <span>{PILOT_LOCATIONS[selectedLocation].sensor_id}</span>
          </div>
          <span
            className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
              activeSensorTelemetry?.quality_flag === "ANOMALOUS"
                ? "bg-rose-950 text-rose-300 border-rose-700"
                : "bg-emerald-950 text-emerald-300 border-emerald-800"
            }`}
          >
            {activeSensorTelemetry?.quality_flag || "NORMAL"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono mb-2.5">
          <div>
            <span className="text-gray-400 block text-[9px] uppercase">Movement</span>
            <span className="text-gray-700 font-semibold">
              {activeSensorTelemetry?.ground_movement_mm != null
                ? `${activeSensorTelemetry.ground_movement_mm.toFixed(1)} mm`
                : "0.0 mm (Stable)"}
            </span>
          </div>
          <div>
            <span className="text-gray-400 block text-[9px] uppercase">Vibration</span>
            <span className="text-gray-700 font-semibold">
              {activeSensorTelemetry?.vibration_g != null
                ? `${activeSensorTelemetry.vibration_g.toFixed(2)} g`
                : "0.01 g (Normal)"}
            </span>
          </div>
          <div>
            <span className="text-gray-400 block text-[9px] uppercase">Pore Pressure</span>
            <span className="text-gray-700 font-semibold">
              {activeSensorTelemetry?.pore_pressure_kpa != null
                ? `${activeSensorTelemetry.pore_pressure_kpa.toFixed(1)} kPa`
                : "10.0 kPa"}
            </span>
          </div>
          <div>
            <span className="text-gray-400 block text-[9px] uppercase">Last Update</span>
            <span className="text-gray-500 text-[10px]">
              {activeSensorTelemetry
                ? new Date(activeSensorTelemetry.timestamp).toLocaleTimeString()
                : "Awaiting sync"}
            </span>
          </div>
        </div>

        <button
          onClick={() => openTechnicalDrawerWithTab("telemetry")}
          className="w-full py-1 text-[10px] font-mono font-semibold rounded bg-gray-100 hover:bg-gray-100 text-accent border border-gray-300 transition-colors"
        >
          View raw telemetry
        </button>
      </div>

      {/* Instructions watermark */}
      <div className="absolute bottom-3 right-3 text-[10px] font-mono text-gray-400 pointer-events-none">
        Rotate: Left Click • Pan: Right Click • Zoom: Scroll
      </div>
    </div>
  );
};
