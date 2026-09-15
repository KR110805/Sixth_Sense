"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { useDashboard, PILOT_LOCATIONS, PilotLocationKey } from "../dashboard/DashboardContext";
import { VisualLayers } from "./SensorLegend";
import {
  telemetryToVisualState,
  calculateRainfallVisuals,
  SensorVisualState,
} from "./telemetryVisualMapping";
import {
  Radio,
  Eye,
  RefreshCw,
  Crosshair,
  Maximize2,
  AlertTriangle,
  Layers,
  HelpCircle,
} from "lucide-react";

interface SensorNodeConfig {
  key: PilotLocationKey;
  sensor_id: string;
  name: string;
  position: THREE.Vector3;
  colorHex: number;
}

const SENSOR_NODES: SensorNodeConfig[] = [
  {
    key: "guwahati",
    sensor_id: "NODE-GHY-01",
    name: "Guwahati (Valley)",
    position: new THREE.Vector3(-14, 1.2, 8),
    colorHex: 0x10b981, // Emerald
  },
  {
    key: "shillong",
    sensor_id: "NODE-SLG-02",
    name: "Shillong (Plateau)",
    position: new THREE.Vector3(2, 4.5, 5),
    colorHex: 0xf59e0b, // Amber
  },
  {
    key: "tawang",
    sensor_id: "NODE-TWA-03",
    name: "Tawang (Ridge)",
    position: new THREE.Vector3(14, 10.5, -9),
    colorHex: 0xef4444, // Red
  },
];

interface SensorSceneProps {
  layers?: VisualLayers;
}

const DEFAULT_LAYERS: VisualLayers = {
  sensors: true,
  network: true,
  rainfall: true,
  movement: true,
  vibration: true,
  labels: true,
};

export const SensorScene: React.FC<SensorSceneProps> = ({ layers = DEFAULT_LAYERS }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    selectedLocation,
    setSelectedLocation,
    telemetryMap,
    isTelemetryStale,
    isWsConnected,
  } = useDashboard();

  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [webGlSupported, setWebGlSupported] = useState<boolean | null>(null);

  // Keep live references for animation loop without tearing down the WebGL scene
  const telemetryRef = useRef(telemetryMap);
  useEffect(() => {
    telemetryRef.current = telemetryMap;
  }, [telemetryMap]);

  const selectedLocRef = useRef<PilotLocationKey>(selectedLocation);
  useEffect(() => {
    selectedLocRef.current = selectedLocation;
  }, [selectedLocation]);

  const isStaleRef = useRef(isTelemetryStale);
  useEffect(() => {
    isStaleRef.current = isTelemetryStale;
  }, [isTelemetryStale]);

  const layersRef = useRef(layers);
  useEffect(() => {
    layersRef.current = layers;
  }, [layers]);

  // Target camera focus position for smooth lerp
  const cameraTargetPos = useRef<THREE.Vector3 | null>(null);
  const controlsTargetPos = useRef<THREE.Vector3 | null>(null);

  const handleFocusSensor = useCallback((key: PilotLocationKey) => {
    const node = SENSOR_NODES.find((n) => n.key === key);
    if (!node || !controlsRef.current) return;

    controlsTargetPos.current = new THREE.Vector3(
      node.position.x,
      node.position.y + 1.5,
      node.position.z
    );
    cameraTargetPos.current = new THREE.Vector3(
      node.position.x + 8,
      node.position.y + 6,
      node.position.z + 12
    );
  }, []);

  const handleResetView = useCallback(() => {
    controlsTargetPos.current = new THREE.Vector3(0, 4, 0);
    cameraTargetPos.current = new THREE.Vector3(0, 24, 42);
  }, []);

  // Smoothly focus when selectedLocation changes externally
  useEffect(() => {
    if (selectedLocation) {
      handleFocusSensor(selectedLocation);
    }
  }, [selectedLocation, handleFocusSensor]);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const container = containerRef.current;
    const canvas = canvasRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight || 440;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Scene Setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e293b); // Neutral dark for 3D scene contrast
    scene.fog = new THREE.FogExp2(0x020617, 0.015);

    // 2. Camera Setup
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 300);
    camera.position.set(0, 24, 42);

    // 3. Renderer with error recovery
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      setWebGlSupported(true);
    } catch (err) {
      console.warn("WebGL initialization failed:", err);
      setWebGlSupported(false);
      return;
    }

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(width, height);
    labelRenderer.domElement.style.position = "absolute";
    labelRenderer.domElement.style.top = "0px";
    labelRenderer.domElement.style.pointerEvents = "none";
    container.appendChild(labelRenderer.domElement);

    // 4. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04; // Don't look from underground
    controls.minDistance = 12;
    controls.maxDistance = 85;
    controls.target.set(0, 4, 0);
    controlsRef.current = controls;

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0x38bdf8, 0.45);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
    sunLight.position.set(24, 45, 20);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x0ea5e9, 0.5);
    rimLight.position.set(-25, 12, -25);
    scene.add(rimLight);

    // 6. Sensor Intelligence Field (Deterministic Grid Plane with subtle scientific slope)
    const fieldWidth = 64;
    const fieldLength = 48;
    const segments = 48;
    const fieldGeo = new THREE.PlaneGeometry(fieldWidth, fieldLength, segments, segments);
    fieldGeo.rotateX(-Math.PI / 2);

    const posAttr = fieldGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      // Normalized coordinates [0, 1]
      const u = (x + fieldWidth / 2) / fieldWidth;
      const v = (z + fieldLength / 2) / fieldLength;
      // Deterministic elevation rise representing NER foothill topography
      const elev =
        Math.pow(u, 1.35) * 12.0 - v * 2.5 + Math.sin(x * 0.22) * Math.cos(z * 0.22) * 1.2;
      posAttr.setY(i, Math.max(0.1, elev));
    }
    fieldGeo.computeVertexNormals();

    const fieldMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.85,
      metalness: 0.1,
    });
    const fieldMesh = new THREE.Mesh(fieldGeo, fieldMat);
    scene.add(fieldMesh);

    // Scientific coordinate contour grid wireframe overlay
    const wireMat = new THREE.LineBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.15,
    });
    const wireMesh = new THREE.Mesh(fieldGeo, new THREE.MeshBasicMaterial({ color: 0x0ea5e9, wireframe: true, transparent: true, opacity: 0.15 }));
    wireMesh.position.y += 0.02;
    scene.add(wireMesh);

    // 7. Sensor Nodes (Physical Mast, Base Plate, Status Beacon, Movement Arrow, Vibration Rings)
    const nodeGroups: {
      cfg: SensorNodeConfig;
      group: THREE.Group;
      mastPivot: THREE.Group;
      beaconMesh: THREE.Mesh;
      baseMesh: THREE.Mesh;
      movementArrow: THREE.ArrowHelper;
      rippleRings: THREE.Mesh[];
      labelObj: CSS2DObject;
      pulseRing: THREE.Mesh;
      lastTs: string | null;
      pulseTime: number;
    }[] = [];

    const raycastMeshes: THREE.Object3D[] = [];

    // Base plate geometry (hexagonal prism)
    const baseGeo = new THREE.CylinderGeometry(1.2, 1.4, 0.3, 6);
    // Mast geometry (steel vertical column)
    const mastHeight = 3.2;
    const mastGeo = new THREE.CylinderGeometry(0.1, 0.12, mastHeight, 12);
    // Sensor pod head
    const podGeo = new THREE.SphereGeometry(0.55, 16, 16);
    // Ground ripple rings geometry
    const rippleGeo = new THREE.RingGeometry(0.8, 0.95, 32);
    rippleGeo.rotateX(-Math.PI / 2);

    SENSOR_NODES.forEach((cfg) => {
      const group = new THREE.Group();
      group.position.copy(cfg.position);
      group.userData = { key: cfg.key, sensor_id: cfg.sensor_id, name: cfg.name };

      // Base Plate
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.7,
        metalness: 0.3,
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = -0.15;
      group.add(baseMesh);

      // Mast Pivot Group (allows tilting the mast physically)
      const mastPivot = new THREE.Group();
      mastPivot.position.set(0, 0, 0);

      // Mast Pole
      const mastMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.4,
        metalness: 0.7,
      });
      const mastMesh = new THREE.Mesh(mastGeo, mastMat);
      mastMesh.position.y = mastHeight / 2;
      mastPivot.add(mastMesh);

      // Sensor Pod Beacon (top of mast)
      const beaconMat = new THREE.MeshStandardMaterial({
        color: cfg.colorHex,
        emissive: cfg.colorHex,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      });
      const beaconMesh = new THREE.Mesh(podGeo, beaconMat);
      beaconMesh.position.y = mastHeight + 0.3;
      beaconMesh.userData = { key: cfg.key, sensor_id: cfg.sensor_id };
      mastPivot.add(beaconMesh);
      raycastMeshes.push(beaconMesh);

      group.add(mastPivot);

      // Directional Ground Movement Vector Arrow
      // Direction points downslope / neutral along X-axis
      const moveDir = new THREE.Vector3(1, 0, 0.5).normalize();
      const movementArrow = new THREE.ArrowHelper(
        moveDir,
        new THREE.Vector3(0, 0.1, 0),
        0.8,
        0x38bdf8,
        0.5,
        0.3
      );
      group.add(movementArrow);

      // Vibration Ripple Rings (3 concentric rings on the ground)
      const rippleRings: THREE.Mesh[] = [];
      for (let r = 0; r < 3; r++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: cfg.colorHex,
          transparent: true,
          opacity: 0.5 - r * 0.15,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(rippleGeo, rMat);
        ring.position.y = 0.05;
        ring.scale.set(1 + r * 0.6, 1 + r * 0.6, 1 + r * 0.6);
        group.add(ring);
        rippleRings.push(ring);
      }

      // Live Telemetry Pulse Ring
      const pulseMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      });
      const pulseRing = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.4, 32), pulseMat);
      pulseRing.rotateX(-Math.PI / 2);
      pulseRing.position.y = 0.1;
      group.add(pulseRing);

      // CSS2D Spatial Label
      const labelDiv = document.createElement("div");
      labelDiv.className = "px-2 py-1 bg-white border border-gray-300/60 rounded text-[10px] font-mono shadow-sm backdrop-blur-sm select-none pointer-events-auto transition-colors cursor-pointer hover:bg-gray-100";
      labelDiv.innerHTML = `<div class="font-bold text-accent">${cfg.sensor_id}</div><div class="text-[9px] text-gray-500">${cfg.name}</div>`;
      labelDiv.onclick = () => {
        setSelectedLocation(cfg.key);
        handleFocusSensor(cfg.key);
      };
      const labelObj = new CSS2DObject(labelDiv);
      labelObj.position.set(0, mastHeight + 1.2, 0);
      group.add(labelObj);

      scene.add(group);
      nodeGroups.push({
        cfg,
        group,
        mastPivot,
        beaconMesh,
        baseMesh,
        movementArrow,
        rippleRings,
        labelObj,
        pulseRing,
        lastTs: null,
        pulseTime: 0,
      });
    });

    // 8. Inter-Station Telemetry Mesh Network Lines
    const networkPoints = [
      SENSOR_NODES[0].position.clone().add(new THREE.Vector3(0, mastHeight, 0)),
      SENSOR_NODES[1].position.clone().add(new THREE.Vector3(0, mastHeight, 0)),
      SENSOR_NODES[2].position.clone().add(new THREE.Vector3(0, mastHeight, 0)),
      SENSOR_NODES[0].position.clone().add(new THREE.Vector3(0, mastHeight, 0)),
    ];
    const networkGeo = new THREE.BufferGeometry().setFromPoints(networkPoints);
    const networkMat = new THREE.LineDashedMaterial({
      color: 0x0284c7,
      dashSize: 1.2,
      gapSize: 0.6,
      transparent: true,
      opacity: 0.45,
    });
    const networkLine = new THREE.Line(networkGeo, networkMat);
    networkLine.computeLineDistances();
    scene.add(networkLine);

    // 9. Deterministic Rainfall Particle System
    // Using a fixed mathematical Fibonacci/grid distribution — ZERO Math.random calls
    const maxRainDrops = 1200;
    const rainPositions = new Float32Array(maxRainDrops * 3);

    for (let i = 0; i < maxRainDrops; i++) {
      // Deterministic pseudo-spatial spread across the field
      const u = ((i * 137.5) % 360) * (Math.PI / 180);
      const radius = Math.sqrt(i / maxRainDrops) * (fieldWidth * 0.48);
      const px = Math.cos(u) * radius;
      const pz = Math.sin(u) * radius * (fieldLength / fieldWidth);
      const py = ((i * 37) % 28) + 2; // deterministic vertical stagger 2 to 30

      rainPositions[i * 3] = px;
      rainPositions[i * 3 + 1] = py;
      rainPositions[i * 3 + 2] = pz;
    }

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));

    const rainMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.18,
      transparent: true,
      opacity: 0.7,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    scene.add(rainPoints);

    // 10. Raycaster for Sensor Selection
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(raycastMeshes, false);
      if (hits.length > 0) {
        const key = hits[0].object.userData.key;
        setHoveredNode(key);
        canvas.style.cursor = "pointer";
      } else {
        setHoveredNode(null);
        canvas.style.cursor = "default";
      }
    };

    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(raycastMeshes, false);
      if (hits.length > 0) {
        const key = hits[0].object.userData.key as PilotLocationKey;
        if (key) {
          setSelectedLocation(key);
          handleFocusSensor(key);
        }
      }
    };

    canvas.addEventListener("mousemove", onPointerMove);
    canvas.addEventListener("click", onClick);

    // 11. Handle Resize
    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      labelRenderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // 12. Main Render Loop
    let animationFrameId: number;
    const startTime = performance.now() * 0.001;
    let lastTime = startTime;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const now = performance.now() * 0.001;
      const delta = Math.min(0.1, now - lastTime);
      lastTime = now;
      const elapsed = now - startTime;

      // Smooth camera lerp if target set
      if (cameraTargetPos.current && controlsTargetPos.current) {
        camera.position.lerp(cameraTargetPos.current, 0.05);
        controls.target.lerp(controlsTargetPos.current, 0.05);
        if (camera.position.distanceTo(cameraTargetPos.current) < 0.1) {
          cameraTargetPos.current = null;
          controlsTargetPos.current = null;
        }
      }

      controls.update();

      const curLayers = layersRef.current;
      const curTelemetry = telemetryRef.current || {};
      const curSelected = selectedLocRef.current;
      const curStale = isStaleRef.current;

      // Update Network Lines visibility and subtle pulse
      networkLine.visible = curLayers.network;
      if (curLayers.network) {
        (networkLine.material as any).dashOffset -= delta * 2;
      }

      // Update Sensor Nodes
      nodeGroups.forEach((nodeGroup) => {
        const { cfg, group, mastPivot, beaconMesh, baseMesh, movementArrow, rippleRings, labelObj, pulseRing } = nodeGroup;
        group.visible = curLayers.sensors;
        if (!curLayers.sensors) {
          labelObj.visible = false;
          return;
        }

        const reading = curTelemetry[cfg.sensor_id];
        const isSelected = cfg.key === curSelected;

        // Compute deterministic visual state
        const state = telemetryToVisualState(reading, PILOT_LOCATIONS[cfg.key], curStale);

        // Check for new telemetry to trigger pulse
        if (state.timestamp && state.timestamp !== nodeGroup.lastTs) {
          nodeGroup.lastTs = state.timestamp;
          nodeGroup.pulseTime = 1.0; // trigger pulse 1.0 -> 0.0
        }

        // Live Telemetry Pulse Animation
        if (nodeGroup.pulseTime > 0) {
          nodeGroup.pulseTime -= delta * 1.5;
          const pScale = 1.0 + (1.0 - nodeGroup.pulseTime) * 3.0;
          pulseRing.scale.set(pScale, pScale, pScale);
          (pulseRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, nodeGroup.pulseTime * 0.8);
        } else {
          (pulseRing.material as THREE.MeshBasicMaterial).opacity = 0;
        }

        // Labels Visibility & Fade
        labelObj.visible = curLayers.labels;
        if (curLayers.labels) {
          const dist = camera.position.distanceTo(group.position);
          const labelOpacity = Math.max(0, 1 - (dist - 30) / 40);
          labelObj.element.style.opacity = labelOpacity.toString();
          // Highlight selected label
          if (isSelected) {
            labelObj.element.style.border = "1px solid #06b6d4";
            labelObj.element.style.backgroundColor = "rgba(15, 23, 42, 0.95)";
          } else {
            labelObj.element.style.border = "1px solid rgba(51, 65, 85, 0.6)";
            labelObj.element.style.backgroundColor = "rgba(15, 23, 42, 0.85)";
          }
        }

        // Highlight selected node with subtle elevation
        const baseTargetY = cfg.position.y + (isSelected ? 0.4 : 0.0);
        group.position.y += (baseTargetY - group.position.y) * 0.1;

        // Status color & beacon emissive pulse
        let colorHex = cfg.colorHex;
        let emissiveIntensity = isSelected ? 0.8 : 0.4;

        if (state.status === "ANOMALY") {
          colorHex = 0xef4444; // Bright Red
          emissiveIntensity = 0.5 + Math.sin(elapsed * 6) * 0.5; // Warning pulse
        } else if (state.status === "STALE") {
          colorHex = 0xf59e0b; // Amber
          emissiveIntensity = 0.25; // Subdued
        } else if (state.status === "OFFLINE") {
          colorHex = 0x64748b; // Slate
          emissiveIntensity = 0.1;
        }

        const bMat = beaconMesh.material as THREE.MeshStandardMaterial;
        bMat.color.setHex(colorHex);
        bMat.emissive.setHex(colorHex);
        bMat.emissiveIntensity = emissiveIntensity;

        // Physical Inclinometer Mast Tilt
        // Tilts mast around Z/X axis proportional to real tilt_deg
        if (!prefersReducedMotion) {
          mastPivot.rotation.z += (state.mastTiltRad - mastPivot.rotation.z) * 0.1;
        } else {
          mastPivot.rotation.z = state.mastTiltRad;
        }

        // Ground Movement Vector Arrow
        movementArrow.visible = curLayers.movement;
        if (curLayers.movement) {
          movementArrow.setLength(state.movementVectorLength, 0.4, 0.25);
          const arrowColor =
            state.movementIntensity > 0.6
              ? 0xef4444
              : state.movementIntensity > 0.2
              ? 0xf59e0b
              : 0x38bdf8;
          movementArrow.setColor(new THREE.Color(arrowColor));
        }

        // Ground Vibration Ripples
        const showVibration = curLayers.vibration && state.vibrationRippleAmplitude > 0.05;
        rippleRings.forEach((ring, idx) => {
          ring.visible = showVibration;
          if (showVibration && !prefersReducedMotion) {
            // Ripple wave expanding outwards
            const wave = (elapsed * state.vibrationRippleSpeed + idx * 0.4) % 1.0;
            const scale = 1.0 + wave * (1.5 + state.vibrationRippleAmplitude * 2.0);
            ring.scale.set(scale, scale, scale);
            const rMat = ring.material as THREE.MeshBasicMaterial;
            rMat.opacity = Math.max(0, (1.0 - wave) * 0.6);
          }
        });
      });

      // Deterministic Rainfall Update
      // Calculate max rainfall across active sensors
      let maxRainfall = 0;
      Object.values(curTelemetry).forEach((r) => {
        if (r.rainfall_mm_hr && r.rainfall_mm_hr > maxRainfall) {
          maxRainfall = r.rainfall_mm_hr;
        }
      });

      const { intensity: rainInt, particleCount: activeDrops } =
        calculateRainfallVisuals(maxRainfall);

      rainPoints.visible = curLayers.rainfall && activeDrops > 0;

      if (curLayers.rainfall && activeDrops > 0 && !prefersReducedMotion) {
        rainGeo.setDrawRange(0, activeDrops);
        const posArr = rainGeo.attributes.position.array as Float32Array;
        const speed = 12.0 * Math.max(0.3, rainInt);

        for (let i = 0; i < activeDrops; i++) {
          posArr[i * 3 + 1] -= speed * delta;
          if (posArr[i * 3 + 1] < 0.5) {
            posArr[i * 3 + 1] = 28.0;
          }
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };

    animate();

    // 13. Clean up on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      canvas.removeEventListener("mousemove", onPointerMove);
      canvas.removeEventListener("click", onClick);

      // Dispose geometries and materials
      fieldGeo.dispose();
      fieldMat.dispose();
      wireMat.dispose();
      baseGeo.dispose();
      mastGeo.dispose();
      podGeo.dispose();
      rippleGeo.dispose();
      networkGeo.dispose();
      networkMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();

      renderer.dispose();
      if (container.contains(labelRenderer.domElement)) {
        container.removeChild(labelRenderer.domElement);
      }
      controlsRef.current = null;
    };
  }, [handleFocusSensor, handleResetView, setSelectedLocation]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[460px] sm:h-[500px] bg-gray-50 rounded-lg border border-gray-200 overflow-hidden select-none"
    >
      {/* 3D WebGL Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Top Banner: SENSOR INTELLIGENCE FIELD */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1 pointer-events-none">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded bg-white border border-gray-300/80 text-xs font-mono font-bold text-gray-700 font-medium backdrop-blur-sm">
            Sensor Intelligence Field
          </span>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
              isWsConnected
                ? "bg-green-50 text-green-600 border-emerald-500/30"
                : "bg-red-500/10 text-red-600 border-red-500/30"
            }`}
          >
            {isWsConnected ? "● LIVE TELEMETRY STREAM" : "○ WEBSOCKET DISCONNECTED"}
          </span>
        </div>
        <p className="text-[10px] font-mono text-gray-500 pl-0.5">
          Spatial telemetry monitoring plane (Guwahati, Shillong, Tawang).
        </p>
      </div>

      {/* Top-Right Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        <button
          onClick={handleResetView}
          className="px-2.5 py-1 rounded bg-white/80 hover:bg-gray-100 text-gray-600 text-xs font-mono border border-gray-300/80 transition-colors shadow flex items-center gap-1.5"
          title="Reset Camera View"
        >
          <RefreshCw className="w-3 h-3 text-accent" />
          <span>Reset View</span>
        </button>
      </div>

      {/* Hover Tooltip */}
      {hoveredNode && (
        <div className="absolute bottom-4 left-4 z-10 px-3 py-1.5 rounded bg-white/95 border border-gray-300 text-xs font-mono text-gray-700 shadow-sm pointer-events-none">
          Click station to select &amp; inspect
        </div>
      )}

      {/* WebGL Fallback if Context Creation Failed */}
      {webGlSupported === false && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gray-50 p-6 text-center text-xs font-mono text-gray-500 space-y-2">
          <AlertTriangle className="w-8 h-8 text-amber-600" />
          <span className="text-gray-700 font-bold text-sm">WebGL Hardware Acceleration Unavailable</span>
          <p className="max-w-md text-[11px] text-gray-400">
            Your browser or device does not support WebGL. Real-time telemetry is still streaming to the Inspector and Status tables below.
          </p>
        </div>
      )}
    </div>
  );
};
