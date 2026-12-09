import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { useReducedMotion } from 'framer-motion';
import {
  afterSoftwareDraw,
  detectSoftwareWebGL,
  disposeSceneResources,
} from '../utils/threeSetup';

/**
 * Builds the 7-part Gyroscopic Archive Vault Core (THREE.Group).
 */
function buildArchiveVaultCore(isSoftwareGl) {
  const root = new THREE.Group();

  const darkTitaniumMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d26,
    metalness: 0.86,
    roughness: 0.32,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    metalness: 0.92,
    roughness: 0.16,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xe10600,
    metalness: 0.78,
    roughness: 0.22,
    emissive: 0x380200,
    emissiveIntensity: 0.45,
  });
  const glassShellMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef3ff,
    metalness: 0.0,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    ior: 1.55,
    thickness: 0.9,
    attenuationColor: new THREE.Color(0xe10600),
    attenuationDistance: 2.0,
    transmission: isSoftwareGl ? 0 : 0.66,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 1,
    depthWrite: false,
  });
  const coreCrystalMat = new THREE.MeshStandardMaterial({
    color: 0xff2b21,
    emissive: 0xe10600,
    emissiveIntensity: 1.5,
    metalness: 0.35,
    roughness: 0.18,
  });

  // 1. Stationary outer calibration ring
  const outerFrame = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.045, 16, 64),
    darkTitaniumMat
  );
  root.add(outerFrame);

  // 2. Outer silver gimbal ring
  const gimbalOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.32, 0.042, 16, 60),
    brushedSteelMat
  );
  gimbalOuter.rotation.set(0.35, 0.2, 0);
  root.add(gimbalOuter);

  // 3. Mid crimson gimbal ring
  const gimbalInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.036, 16, 56),
    crimsonMat
  );
  gimbalInner.rotation.set(-0.4, 0.55, 0.2);
  root.add(gimbalInner);

  // 4. Optical glass icosahedron shell
  const glassShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.68, 0),
    glassShellMat
  );
  glassShell.renderOrder = 3;
  root.add(glassShell);

  // 5. Micro wireframe edge cage around the glass shell
  const wireframeCage = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.71, 0)),
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
    })
  );
  root.add(wireframeCage);

  // 6. Luminous crimson faceted core
  const coreCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    coreCrystalMat
  );
  root.add(coreCrystal);

  // 7. 24 instanced orbital data nodes
  const nodeCount = 24;
  const nodeGeo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
  const nodesMesh = new THREE.InstancedMesh(nodeGeo, brushedSteelMat, nodeCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < nodeCount; i += 1) {
    const angle = (i / nodeCount) * Math.PI * 2;
    const radius = i % 2 === 0 ? 1.55 : 1.78;
    const zOffset = i % 2 === 0 ? 0.06 : Math.sin(angle * 2) * 0.24;
    dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, zOffset);
    dummy.rotation.set(angle, angle * 0.5, 0);
    dummy.updateMatrix();
    nodesMesh.setMatrixAt(i, dummy.matrix);
  }
  nodesMesh.instanceMatrix.needsUpdate = true;
  nodesMesh.computeBoundingSphere();
  root.add(nodesMesh);

  return {
    root,
    gimbalOuter,
    gimbalInner,
    glassShell,
    wireframeCage,
    coreCrystal,
    nodesMesh,
  };
}

export default function ArchiveVault3D({
  activeGenreId,
  scrollProgress,
  className = '',
}) {
  const mountRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const reducedMotionRef = useRef(Boolean(shouldReduceMotion));
  const scrollProgressRef = useRef(scrollProgress);
  const impulseRef = useRef(0);
  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    rotX: 0.25,
    rotY: -0.35,
  });
  const isVisibleRef = useRef(true);
  const prevGenreRef = useRef(activeGenreId);
  const requestDrawRef = useRef(() => {});

  useEffect(() => {
    scrollProgressRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    reducedMotionRef.current = Boolean(shouldReduceMotion);
  }, [shouldReduceMotion]);

  useEffect(() => {
    if (prevGenreRef.current !== activeGenreId) {
      prevGenreRef.current = activeGenreId;
      impulseRef.current = 3.6;
      requestDrawRef.current();
    }
  }, [activeGenreId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const isSoftwareGl = detectSoftwareWebGL();
    const scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    camera.position.set(0, 0, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);

    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0xd0deff, 0x161822, 1.0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff0dd, 2.2);
    keyLight.position.set(4, 4, 5);
    scene.add(keyLight);

    const crimsonRimLight = new THREE.DirectionalLight(0xff231a, 2.5);
    crimsonRimLight.position.set(-4, -2, 3);
    scene.add(crimsonRimLight);

    const vault = buildArchiveVaultCore(isSoftwareGl);
    scene.add(vault.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    const timerRef = { current: 0 };
    let disposed = false;
    let lastTime = performance.now();

    const drawSingleFrame = () => {
      if (disposed) return;
      renderer.render(scene, camera);
    };
    requestDrawRef.current = drawSingleFrame;

    const tick = () => {
      if (disposed) return;
      if (!isVisibleRef.current || reducedMotionRef.current) {
        drawSingleFrame();
        return;
      }

      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      impulseRef.current = THREE.MathUtils.damp(impulseRef.current, 0, 4.0, delta);
      const scrollVal =
        typeof scrollProgressRef.current?.get === 'function'
          ? scrollProgressRef.current.get()
          : 0;
      const speedBoost = 1 + impulseRef.current;

      vault.gimbalOuter.rotation.x += delta * 0.45 * speedBoost;
      vault.gimbalOuter.rotation.y += delta * 0.65 * speedBoost;

      vault.gimbalInner.rotation.y -= delta * 0.85 * speedBoost;
      vault.gimbalInner.rotation.z += delta * 0.55 * speedBoost;

      vault.glassShell.rotation.y += delta * 0.35;
      vault.wireframeCage.rotation.copy(vault.glassShell.rotation);
      vault.coreCrystal.rotation.y -= delta * (0.9 + impulseRef.current * 0.7);
      vault.coreCrystal.rotation.x += delta * 0.45;
      vault.nodesMesh.rotation.z += delta * 0.14;

      if (!dragRef.current.active) {
        const autoTargetY = -0.35 + scrollVal * Math.PI * 0.85;
        dragRef.current.rotY = THREE.MathUtils.damp(dragRef.current.rotY, autoTargetY, 2.4, delta);
        dragRef.current.rotX = THREE.MathUtils.damp(dragRef.current.rotX, 0.25, 2.4, delta);
      }

      vault.root.rotation.y = THREE.MathUtils.damp(
        vault.root.rotation.y,
        dragRef.current.rotY,
        8.0,
        delta
      );
      vault.root.rotation.x = THREE.MathUtils.damp(
        vault.root.rotation.x,
        dragRef.current.rotX,
        8.0,
        delta
      );

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterSoftwareDraw(renderer, tick, timerRef);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const nextVisible = Boolean(entry?.isIntersecting);
        const wasVisible = isVisibleRef.current;
        isVisibleRef.current = nextVisible;
        if (nextVisible && !wasVisible && !reducedMotionRef.current && !disposed) {
          lastTime = performance.now();
          frameId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.02 }
    );
    intersectionObserver.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (reducedMotionRef.current) {
        drawSingleFrame();
      }
    });
    resizeObserver.observe(container);

    if (reducedMotionRef.current) {
      drawSingleFrame();
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(timerRef.current);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      disposeSceneResources(scene);
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handlePointerDown = (event) => {
    dragRef.current.active = true;
    dragRef.current.lastX = event.clientX;
    dragRef.current.lastY = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!dragRef.current.active) return;
    const dx = event.clientX - dragRef.current.lastX;
    const dy = event.clientY - dragRef.current.lastY;
    dragRef.current.lastX = event.clientX;
    dragRef.current.lastY = event.clientY;
    dragRef.current.rotY += dx * 0.012;
    dragRef.current.rotX = THREE.MathUtils.clamp(dragRef.current.rotX + dy * 0.012, -1.1, 1.1);
    if (reducedMotionRef.current) {
      requestDrawRef.current();
    }
  };

  const handlePointerUp = (event) => {
    dragRef.current.active = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  return (
    <div
      ref={mountRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="img"
      aria-label="Interactive 3D Archive Gyroscope"
      className={`cursor-grab active:cursor-grabbing select-none touch-none ${className}`}
    />
  );
}
