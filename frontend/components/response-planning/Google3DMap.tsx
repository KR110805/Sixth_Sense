"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import {
  CandidateRoute,
  DispatchedTeam,
  CrowdZone,
} from "../../lib/responseSimulationData";

export interface Google3DMapProps {
  candidateRoutes: CandidateRoute[];
  activeRouteId: string;
  onSelectRoute: (routeId: string) => void;
  dispatchedTeams: DispatchedTeam[];
  crowdZones: CrowdZone[];
  startLocation: { name: string; coords: [number, number] };
  destination: { name: string; coords: [number, number] };
  isBlocked: boolean;
  timeStep: string;
  onTimeStepChange: (step: string) => void;
  onSwitchTo2D: () => void;
  heightClassName?: string;
}

type MountainPreset = "VARANDHA" | "BHOR" | "MULSHI" | "LONAVALA";

const PRESET_CONFIGS: Record<
  MountainPreset,
  {
    name: string;
    taluka: string;
    center: { lat: number; lng: number; altitude: number };
    tilt: number;
    heading: number;
    range: number;
    description: string;
  }
> = {
  VARANDHA: {
    name: "Varandha Ghat Ridge & Crest Slump",
    taluka: "Bhor",
    center: { lat: 18.155, lng: 73.635, altitude: 1450 },
    tilt: 62,
    heading: 75,
    range: 3200,
    description: "Steep Western Ghats ridge pass (845m). Active 45mm crest movement with single-lane rockfall bottleneck.",
  },
  BHOR: {
    name: "Bhor Valley & Sub-District Staging",
    taluka: "Bhor",
    center: { lat: 18.151, lng: 73.843, altitude: 950 },
    tilt: 50,
    heading: 30,
    range: 2800,
    description: "Taluka administrative valley floor and rural hospital staging ground with eastern highway bypass.",
  },
  MULSHI: {
    name: "Mulshi — Tamhini Ghat Fog Pass",
    taluka: "Mulshi",
    center: { lat: 18.52, lng: 73.51, altitude: 1300 },
    tilt: 58,
    heading: 65,
    range: 3500,
    description: "High-precipitation mountain corridor with dense cloud cover and waterfall runoff cuts.",
  },
  LONAVALA: {
    name: "Lonavala & Khandala (Bor Ghat)",
    taluka: "Maval",
    center: { lat: 18.755, lng: 73.395, altitude: 1250 },
    tilt: 60,
    heading: 80,
    range: 3400,
    description: "Main Sahyadri descent ridge carrying expressway and railway viaducts with heavy tourist traffic.",
  },
};

export const Google3DMap: React.FC<Google3DMapProps> = ({
  candidateRoutes,
  activeRouteId,
  onSelectRoute,
  dispatchedTeams,
  crowdZones,
  startLocation,
  destination,
  isBlocked,
  timeStep,
  onTimeStepChange,
  onSwitchTo2D,
  heightClassName = "h-full",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const threeCanvasRef = useRef<HTMLCanvasElement>(null);
  const map3dInstanceRef = useRef<any>(null);

  const [activePreset, setActivePreset] = useState<MountainPreset>("VARANDHA");
  const [googleStatus, setGoogleStatus] = useState<"checking" | "loading" | "available" | "unavailable">("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<"HYBRID" | "SATELLITE">("HYBRID");
  const [extrusionEnabled, setExtrusionEnabled] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showTeams, setShowTeams] = useState(true);
  const [webglSupported, setWebglSupported] = useState(true);

  const googleApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

  // 1. Check Google Maps API Key & Availability
  useEffect(() => {
    if (!googleApiKey || googleApiKey.trim() === "" || googleApiKey === "YOUR_API_KEY") {
      setGoogleStatus("unavailable");
      setErrorMessage("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured.");
      return;
    }

    let isMounted = true;
    setGoogleStatus("loading");

    // Dynamic Google Maps 3D Script Loader
    const loadGoogle3D = async () => {
      try {
        if (!(window as any).google?.maps?.importLibrary) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement("script");
            script.src = `https://maps.googleapis.com/maps/api/js?key=${googleApiKey}&v=alpha&libraries=maps3d`;
            script.async = true;
            script.defer = true;
            script.onload = () => resolve();
            script.onerror = (e) => reject(new Error("Failed to load Google Maps 3D script."));
            document.head.appendChild(script);
          });
        }

        const { Map3DElement } = await (window as any).google.maps.importLibrary("maps3d");
        if (isMounted) {
          setGoogleStatus("available");
          initGoogleMap3D(Map3DElement);
        }
      } catch (err: any) {
        if (isMounted) {
          console.warn("Google 3D initialization failed, utilizing fallback mode:", err);
          setGoogleStatus("unavailable");
          setErrorMessage(err?.message || "Google 3D Maps element failed to initialize.");
        }
      }
    };

    loadGoogle3D();

    return () => {
      isMounted = false;
    };
  }, [googleApiKey]);

  // 2. Initialize Google 3D Element if available
  const initGoogleMap3D = (Map3DElement: any) => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = "";

    try {
      const preset = PRESET_CONFIGS[activePreset];
      const map3d = new Map3DElement({
        center: preset.center,
        tilt: preset.tilt,
        heading: preset.heading,
        range: preset.range,
        mode: mapMode,
      });

      map3d.style.width = "100%";
      map3d.style.height = "100%";
      containerRef.current.appendChild(map3d);
      map3dInstanceRef.current = map3d;
    } catch (e: any) {
      console.warn("Error creating Map3DElement instance:", e);
      setGoogleStatus("unavailable");
      setErrorMessage("WebGL / Map3DElement context creation failed in this browser environment.");
    }
  };

  // 3. Fallback: Interactive Three.js 3D Mountain Terrain Simulator
  useEffect(() => {
    if (googleStatus !== "unavailable" || !threeCanvasRef.current) return;

    const canvas = threeCanvasRef.current;
    const width = canvas.parentElement?.clientWidth || 800;
    const height = canvas.parentElement?.clientHeight || 500;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      setWebglSupported(true);
    } catch (err) {
      console.warn("WebGL not supported in current environment, falling back to 2.5D relief view:", err);
      setWebglSupported(false);
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111827); // Dark tactical mountain gray

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(50, 100, 50);
    scene.add(dirLight);

    // Realistic Ghat Mountain Relief Mesh (Western Ghats Sahyadri Ridge)
    const gridSize = 64;
    const planeGeo = new THREE.PlaneGeometry(120, 120, gridSize, gridSize);
    planeGeo.rotateX(-Math.PI / 2);

    const pos = planeGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      // Elevation modeled after Sahyadri Ghats: Steep western scarp + eastern undulating valley
      const mountainSpur = Math.sin(x * 0.08) * Math.cos(z * 0.08) * 12;
      const ridgePass = Math.exp(-Math.pow((x + 10) / 15, 2)) * 18;
      const slopeVariance = Math.sin(x * 0.2 + z * 0.15) * 3;
      const elevation = Math.max(0, mountainSpur + ridgePass + slopeVariance);
      pos.setY(i, elevation);
    }
    planeGeo.computeVertexNormals();

    const planeMat = new THREE.MeshStandardMaterial({
      color: 0x334155, // Mountain slate gray
      roughness: 0.85,
      metalness: 0.15,
      wireframe: false,
    });
    const mountainMesh = new THREE.Mesh(planeGeo, planeMat);
    scene.add(mountainMesh);

    // Mountain Contour Wireframe Layer
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x475569,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const wireMesh = new THREE.Mesh(planeGeo, wireMat);
    scene.add(wireMesh);

    // 3D Extruded Crowd Spatial Polygons
    const crowdGroup = new THREE.Group();
    crowdZones.forEach((zone, index) => {
      // Position on the 3D terrain grid relative to Varandha Ghat
      const offsetX = (zone.center[1] - 73.7) * 80;
      const offsetZ = -(zone.center[0] - 18.3) * 80;

      const densityHeight =
        zone.density_level === "CRITICAL" ? 14 : zone.density_level === "HIGH" ? 9 : 5;

      const boxGeo = new THREE.BoxGeometry(7, densityHeight, 7);
      const color =
        zone.density_level === "CRITICAL"
          ? 0xdc2626
          : zone.density_level === "HIGH"
          ? 0xea580c
          : 0xd97706;

      const boxMat = new THREE.MeshStandardMaterial({
        color: color,
        transparent: true,
        opacity: 0.75,
        roughness: 0.3,
      });

      const box = new THREE.Mesh(boxGeo, boxMat);
      box.position.set(offsetX, densityHeight / 2 + 6, offsetZ);
      crowdGroup.add(box);
    });
    scene.add(crowdGroup);

    // 3D Route Corridor Ribbon (Lower-Risk Highway vs Steep Blocked Ridge)
    const curvePoints = [
      new THREE.Vector3(-30, 8, 25),
      new THREE.Vector3(-15, 12, 10),
      new THREE.Vector3(5, 14, -5),
      new THREE.Vector3(25, 6, -20),
    ];
    const curve = new THREE.CatmullRomCurve3(curvePoints);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 1.2, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: isBlocked ? 0xdc2626 : 0x10b981,
      roughness: 0.4,
    });
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(tubeMesh);

    // Position Camera based on Active Preset
    const setCamForPreset = (p: MountainPreset) => {
      if (p === "VARANDHA") {
        camera.position.set(0, 48, 65);
        camera.lookAt(-5, 12, 0);
      } else if (p === "BHOR") {
        camera.position.set(30, 40, 45);
        camera.lookAt(15, 8, -5);
      } else if (p === "MULSHI") {
        camera.position.set(-25, 45, -35);
        camera.lookAt(0, 10, -10);
      } else {
        camera.position.set(-40, 50, 40);
        camera.lookAt(-10, 14, 5);
      }
    };
    setCamForPreset(activePreset);

    // Animation Loop with slow atmospheric orbital rotation
    let frameId: number;
    let angle = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      angle += 0.0012;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!canvas.parentElement) return;
      const w = canvas.parentElement.clientWidth;
      const h = canvas.parentElement.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      planeGeo.dispose();
      planeMat.dispose();
    };
  }, [googleStatus, activePreset, crowdZones, isBlocked]);

  // Handle Preset Switching
  const handleSelectPreset = (presetKey: MountainPreset) => {
    setActivePreset(presetKey);
    const preset = PRESET_CONFIGS[presetKey];

    if (map3dInstanceRef.current) {
      try {
        map3dInstanceRef.current.flyCameraTo({
          endCamera: {
            center: preset.center,
            tilt: preset.tilt,
            heading: preset.heading,
            range: preset.range,
          },
          durationMillis: 1800,
        });
      } catch (e) {
        map3dInstanceRef.current.center = preset.center;
        map3dInstanceRef.current.tilt = preset.tilt;
        map3dInstanceRef.current.heading = preset.heading;
        map3dInstanceRef.current.range = preset.range;
      }
    }
  };

  const handleResetCamera = () => {
    handleSelectPreset("VARANDHA");
  };

  return (
    <div className={`relative w-full ${heightClassName} bg-[#0F172A] overflow-hidden rounded border border-[#334155] select-none text-white font-sans`}>
      {/* 1. TOP 3D NAVIGATION & MODE CONTROL STRIP */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-wrap items-center justify-between gap-2 p-1.5 rounded bg-[#1E293B]/90 backdrop-blur-md border border-[#475569] shadow-md text-[11px] font-mono">
        {/* Left: Mode and Preset Selector */}
        <div className="flex items-center gap-2">
          {/* 2D / 3D Switcher */}
          <div className="flex items-center bg-[#0F172A] p-0.5 rounded border border-[#334155]">
            <button
              onClick={onSwitchTo2D}
              className="px-2 py-0.5 rounded text-[#94A3B8] hover:text-white font-bold transition-colors"
              title="Switch to 2D Operational GIS Map"
            >
              2D
            </button>
            <button
              className="px-2 py-0.5 rounded bg-[#1E40AF] text-white font-bold shadow-xs"
              title="Active 3D Terrain Mode"
            >
              3D
            </button>
          </div>

          {/* Mountain Presets */}
          <span className="text-[#94A3B8] uppercase text-[10px] font-bold hidden sm:inline">GHATS:</span>
          {(["VARANDHA", "BHOR", "MULSHI", "LONAVALA"] as MountainPreset[]).map((p) => (
            <button
              key={p}
              onClick={() => handleSelectPreset(p)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors border ${
                activePreset === p
                  ? "bg-[#0284C7] text-white border-[#38BDF8]"
                  : "bg-[#0F172A] text-[#94A3B8] border-[#334155] hover:text-white"
              }`}
            >
              {p}
            </button>
          ))}

          <button
            onClick={handleResetCamera}
            className="px-2 py-0.5 rounded bg-[#334155] hover:bg-[#475569] text-white text-[10px] transition-colors"
            title="Reset Camera View"
          >
            RESET
          </button>
        </div>

        {/* Right: Layers and Status Badge */}
        <div className="flex items-center gap-2">
          {googleStatus === "available" ? (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#065F46] text-[#6EE7B7] font-bold border border-[#059669]">
              GOOGLE 3D PHOTOREALISTIC
            </span>
          ) : (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#451A03] text-[#FCD34D] font-bold border border-[#B45309]">
              3D TERRAIN SIMULATOR
            </span>
          )}

          <button
            onClick={() => setExtrusionEnabled(!extrusionEnabled)}
            className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors border ${
              extrusionEnabled
                ? "bg-[#B45309] text-white border-[#F59E0B]"
                : "bg-[#0F172A] text-[#94A3B8] border-[#334155]"
            }`}
          >
            EXTRUSION {extrusionEnabled ? "ON" : "OFF"}
          </button>

          <button
            onClick={onSwitchTo2D}
            className="px-2 py-0.5 rounded bg-[#EF4444]/20 hover:bg-[#EF4444]/30 text-[#FCA5A5] border border-[#EF4444]/40 text-[10px] font-bold transition-colors"
          >
            RETURN TO 2D ↗
          </button>
        </div>
      </div>

      {/* 2. OPERATIONAL BANNER NOTICE (When Google Key is Unavailable or 3D fallback active) */}
      {googleStatus === "unavailable" && (
        <div className="absolute top-14 left-2.5 right-2.5 z-20 px-3 py-1.5 rounded bg-[#1E293B]/95 border border-[#F59E0B]/50 backdrop-blur-md shadow-lg flex items-center justify-between font-mono text-[11px] text-[#FDE68A]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-[#F59E0B]">terrain</span>
            <div>
              <strong>3D TERRAIN UNAVAILABLE (GOOGLE API KEY NOT CONFIGURED)</strong> — CONTINUING IN 3D TERRAIN SIMULATOR &amp; 2D OPERATIONAL MAP.
            </div>
          </div>
          <button
            onClick={onSwitchTo2D}
            className="px-2 py-0.5 bg-[#F59E0B] text-[#78350F] hover:bg-[#D97706] hover:text-white font-bold rounded transition-colors text-[10px]"
          >
            USE 2D MAP
          </button>
        </div>
      )}

      {/* 3. 3D MAP CANVAS WORKSPACE */}
      {googleStatus === "available" ? (
        <div ref={containerRef} className="w-full h-full" />
      ) : webglSupported ? (
        <div className="w-full h-full relative">
          <canvas ref={threeCanvasRef} className="w-full h-full block" />

          {/* 3D Coordinate Overlay Tag */}
          <div className="absolute top-24 left-4 z-10 pointer-events-none font-mono text-[10px] text-[#94A3B8] bg-black/60 p-2 rounded backdrop-blur-xs border border-white/10 space-y-1">
            <div className="text-white font-bold text-[11px]">{PRESET_CONFIGS[activePreset].name}</div>
            <div>Taluka: <span className="text-white">{PRESET_CONFIGS[activePreset].taluka}</span></div>
            <div>Elevation: <span className="text-[#38BDF8]">{PRESET_CONFIGS[activePreset].center.altitude}m ASL</span></div>
            <div>Tilt: <span className="text-white">{PRESET_CONFIGS[activePreset].tilt}°</span> | Heading: <span className="text-white">{PRESET_CONFIGS[activePreset].heading}°</span></div>
            <div className="text-[#CBD5E1] text-[9px] max-w-xs">{PRESET_CONFIGS[activePreset].description}</div>
          </div>
        </div>
      ) : (
        /* 2.5D Isometric Vector Relief Fallback (No WebGL) */
        <div className="w-full h-full relative bg-[#0B1120] flex items-center justify-center p-4">
          <svg className="w-full h-full max-h-[500px]" viewBox="0 0 800 450" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="scarpGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="50%" stopColor="#334155" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id="ridgeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>
              <linearGradient id="redGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#EF4444" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#991B1B" stopOpacity="0.8" />
              </linearGradient>
            </defs>

            {/* Isometric Base Grid */}
            <g stroke="#1E293B" strokeWidth="1" strokeDasharray="3 3">
              {[0, 50, 100, 150, 200, 250, 300, 350, 400].map((y) => (
                <line key={`h-${y}`} x1="40" y1={y} x2="760" y2={y} />
              ))}
              {[80, 160, 240, 320, 400, 480, 560, 640, 720].map((x) => (
                <line key={`v-${x}`} x1={x} y1="30" x2={x} y2="420" />
              ))}
            </g>

            {/* Sahyadri Western Ghats Mountain Silhouette & Contours */}
            {/* Background Mountain Spur */}
            <polygon points="60,340 180,210 290,260 410,160 520,230 640,140 760,280 760,400 60,400" fill="#131C2E" />
            
            {/* Main Sahyadri Escarpment Ridge Mesh */}
            <polygon points="80,380 220,180 340,240 460,110 590,190 720,290 720,410 80,410" fill="url(#ridgeGrad)" stroke="#64748B" strokeWidth="1.5" />
            
            {/* Elevation Contour Lines */}
            <path d="M 120 340 Q 220 200 340 250 T 460 130 T 580 210 T 700 310" stroke="#94A3B8" strokeWidth="1" strokeDasharray="4 2" fill="none" opacity="0.6" />
            <path d="M 150 310 Q 230 220 340 260 T 460 160 T 560 230 T 680 330" stroke="#94A3B8" strokeWidth="1" strokeDasharray="4 2" fill="none" opacity="0.4" />
            
            {/* Blocked High-Risk Ridge Route (SH-65 Varandha Pass) */}
            <path d="M 140 370 Q 280 300 390 240 L 460 110" stroke="#EF4444" strokeWidth="3.5" strokeDasharray="6 4" fill="none" />
            <circle cx="460" cy="110" r="7" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
            <text x="475" y="115" fill="#FCA5A5" fontSize="11" fontFamily="monospace" fontWeight="bold">VARANDHA CREST SLUMP (845m) — BLOCKED</text>

            {/* Recommended Lower-Risk Highway Corridor (NH-48 Bypass) */}
            <path d="M 140 370 Q 250 360 400 350 T 620 320 T 710 300" stroke="#10B981" strokeWidth="4" fill="none" />
            <circle cx="710" cy="300" r="6" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
            <text x="560" y="285" fill="#6EE7B7" fontSize="10" fontFamily="monospace" fontWeight="bold">NH-48 SHIRWAL CORRIDOR (CLEAR)</text>

            {/* 3D Extruded Crowd Density Zones (Isometric Prisms) */}
            {/* Varandha Bottleneck Zone */}
            <g transform="translate(420, 140)">
              <polygon points="0,0 24,-12 48,0 24,12" fill="#DC2626" opacity="0.9" />
              <polygon points="0,0 0,35 24,47 24,12" fill="#B91C1C" opacity="0.9" />
              <polygon points="24,12 24,47 48,35 48,0" fill="#991B1B" opacity="0.9" />
              <text x="55" y="25" fill="#FCA5A5" fontSize="9" fontFamily="monospace" fontWeight="bold">CRITICAL: 2,450 EVACUEES (BOTTLENECK)</text>
            </g>

            {/* Bhor Bazaar Staging Zone */}
            <g transform="translate(620, 270)">
              <polygon points="0,0 20,-10 40,0 20,10" fill="#EA580C" opacity="0.9" />
              <polygon points="0,0 0,22 20,32 20,10" fill="#C2410C" opacity="0.9" />
              <polygon points="20,10 20,32 40,22 40,0" fill="#9A3412" opacity="0.9" />
              <text x="46" y="18" fill="#FDBA74" fontSize="9" fontFamily="monospace" fontWeight="bold">HIGH: 1,820 (BHOR STAGING)</text>
            </g>

            {/* Shirwal Safe Transition */}
            <g transform="translate(240, 310)">
              <polygon points="0,0 18,-9 36,0 18,9" fill="#10B981" opacity="0.9" />
              <polygon points="0,0 0,16 18,25 18,9" fill="#059669" opacity="0.9" />
              <polygon points="18,9 18,25 36,16 36,0" fill="#047857" opacity="0.9" />
              <text x="42" y="14" fill="#6EE7B7" fontSize="9" fontFamily="monospace" fontWeight="bold">LOW: 820 (SHIRWAL JUNCTION)</text>
            </g>
          </svg>

          {/* Coordinate Overlay Tag for 2.5D Vector Mode */}
          <div className="absolute top-20 left-4 z-10 pointer-events-none font-mono text-[10px] text-[#94A3B8] bg-black/70 p-2.5 rounded backdrop-blur-xs border border-white/10 space-y-1">
            <div className="text-white font-bold text-[11px]">{PRESET_CONFIGS[activePreset].name}</div>
            <div>Taluka: <span className="text-white">{PRESET_CONFIGS[activePreset].taluka}</span></div>
            <div>Elevation: <span className="text-[#38BDF8]">{PRESET_CONFIGS[activePreset].center.altitude}m ASL</span></div>
            <div>Tilt: <span className="text-white">{PRESET_CONFIGS[activePreset].tilt}°</span> | Mode: <span className="text-[#F59E0B] font-bold">2.5D VECTOR RELIEF</span></div>
            <div className="text-[#CBD5E1] text-[9px] max-w-xs">{PRESET_CONFIGS[activePreset].description}</div>
          </div>
        </div>
      )}

      {/* 4. BOTTOM OPERATIONAL TIME SLIDER & CROWD METRICS */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-3 p-2 rounded bg-[#0F172A]/90 backdrop-blur-md border border-[#334155] shadow-lg font-mono text-[11px]">
        {/* Time Simulation Stepper */}
        <div className="flex items-center gap-2">
          <span className="text-[#94A3B8] uppercase text-[10px] font-bold">TIME SLIDER (SIMULATION):</span>
          <div className="flex items-center bg-[#1E293B] p-0.5 rounded border border-[#475569]">
            {["T+0", "T+15", "T+30", "T+45", "T+60"].map((step) => (
              <button
                key={step}
                onClick={() => onTimeStepChange(step)}
                className={`px-2 py-0.5 text-[10px] font-bold rounded transition-colors ${
                  timeStep === step
                    ? "bg-[#1E40AF] text-white"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                {step}
              </button>
            ))}
          </div>
        </div>

        {/* 3D Extrusion Legend */}
        <div className="flex items-center gap-3 text-[10px]">
          <span className="text-[#94A3B8] uppercase font-bold">3D EXTRUSION:</span>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#10B981]"></span>
            <span>LOW (25m)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]"></span>
            <span>MODERATE (50m)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#EA580C]"></span>
            <span>HIGH (90m)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#DC2626]"></span>
            <span>CRITICAL (140m)</span>
          </div>
        </div>

        {/* Provenance Tag */}
        <div className="text-[10px] text-[#94A3B8]">
          Terrain: <strong className="text-white">DEM / Sahyadri 3D</strong> • Crowd: <strong className="text-[#F59E0B]">SIMULATED</strong>
        </div>
      </div>
    </div>
  );
};
