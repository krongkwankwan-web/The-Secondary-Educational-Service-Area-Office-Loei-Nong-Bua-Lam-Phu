import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  INITIAL_CAMERA,
  LOCATIONS,
  TIME_PRESETS,
  type LocationId,
  type TimeOfDay,
} from '../data/locations';
import { createSceneTextures } from '../scene/textures';
import { buildAllBuildings } from '../scene/buildBuildings';
import { buildSiteAndProps } from '../scene/buildSiteAndProps';

export interface OfficeMapCanvasHandle {
  flyTo: (pos: [number, number, number], target: [number, number, number]) => void;
  resetView: () => void;
}

interface OfficeMapCanvasProps {
  timeOfDay: TimeOfDay;
  autoRotate: boolean;
  showLabels: boolean;
  labelElementsRef: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  onSelectLocation: (id: LocationId) => void;
  onUserOrbitStart?: () => void;
  onWebglError?: (msg: string) => void;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _projVec = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _tmpPt = new THREE.Vector3();
const _tmpTan = new THREE.Vector3();
const _tmpColor = new THREE.Color();

export const OfficeMapCanvas = forwardRef<OfficeMapCanvasHandle, OfficeMapCanvasProps>(
  function OfficeMapCanvas(
    {
      timeOfDay,
      autoRotate,
      showLabels,
      labelElementsRef,
      onSelectLocation,
      onUserOrbitStart,
      onWebglError,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const timeRef = useRef<TimeOfDay>(timeOfDay);
    const autoRotateRef = useRef<boolean>(autoRotate);
    const showLabelsRef = useRef<boolean>(showLabels);
    const onSelectRef = useRef(onSelectLocation);
    const onOrbitStartRef = useRef(onUserOrbitStart);
    const onErrorRef = useRef(onWebglError);

    const flyStateRef = useRef<{
      active: boolean;
      pos: THREE.Vector3;
      target: THREE.Vector3;
    }>({
      active: false,
      pos: new THREE.Vector3(...INITIAL_CAMERA.pos),
      target: new THREE.Vector3(...INITIAL_CAMERA.target),
    });

    useEffect(() => {
      timeRef.current = timeOfDay;
    }, [timeOfDay]);

    useEffect(() => {
      autoRotateRef.current = autoRotate;
    }, [autoRotate]);

    useEffect(() => {
      showLabelsRef.current = showLabels;
    }, [showLabels]);

    useEffect(() => {
      onSelectRef.current = onSelectLocation;
    }, [onSelectLocation]);

    useEffect(() => {
      onOrbitStartRef.current = onUserOrbitStart;
    }, [onUserOrbitStart]);

    useEffect(() => {
      onErrorRef.current = onWebglError;
    }, [onWebglError]);

    useImperativeHandle(ref, () => ({
      flyTo: (pos, target) => {
        flyStateRef.current.pos.set(pos[0], pos[1], pos[2]);
        flyStateRef.current.target.set(target[0], target[1], target[2]);
        flyStateRef.current.active = true;
      },
      resetView: () => {
        flyStateRef.current.pos.set(...INITIAL_CAMERA.pos);
        flyStateRef.current.target.set(...INITIAL_CAMERA.target);
        flyStateRef.current.active = true;
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      // Detect software WebGL strictly for rendering cost pacing (identical scene content)
      const isSoftwareGl = (() => {
        try {
          const gl = document.createElement('canvas').getContext('webgl2');
          if (!gl) return true;
          const ext = gl.getExtension('WEBGL_debug_renderer_info');
          const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
          const gpu = String(gl.getParameter(param));
          gl.getExtension('WEBGL_lose_context')?.loseContext();
          return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        } catch {
          return true;
        }
      })();

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        onErrorRef.current?.('ไม่สามารถเปิดใช้งาน WebGL บนอุปกรณ์นี้ได้');
        return;
      }

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = TIME_PRESETS[timeRef.current].exposure;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        onErrorRef.current?.('การแสดงผล 3 มิติถูกพักชั่วคราว กำลังกู้คืน...');
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

      // Scene & Horizon Fog
      const scene = new THREE.Scene();
      const initialPreset = TIME_PRESETS[timeRef.current];
      scene.fog = new THREE.FogExp2(initialPreset.fogColor, initialPreset.fogDensity);

      // Studio PMREM Environment Map for crisp metallic/glass highlights
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmremGenerator.dispose();

      // Gradient Sky Dome (smoothly blends across morning/day/evening/night!)
      const skyGeo = new THREE.SphereGeometry(220, 28, 20);
      const skyUniforms = {
        uTop: { value: new THREE.Color(initialPreset.skyTop) },
        uMid: { value: new THREE.Color(initialPreset.skyMid) },
        uBottom: { value: new THREE.Color(initialPreset.skyBottom) },
      };
      const skyMat = new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uBottom;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            float tLow = smoothstep(-0.08, 0.22, h);
            float tHigh = smoothstep(0.18, 0.78, h);
            vec3 col = mix(uBottom, uMid, tLow);
            col = mix(col, uTop, tHigh);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      });
      scene.add(new THREE.Mesh(skyGeo, skyMat));

      // Camera matching Reference Map 2 (~35–42° overview facing main L-wing)
      const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 450);
      camera.position.set(...INITIAL_CAMERA.pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...INITIAL_CAMERA.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.065;
      controls.maxPolarAngle = Math.PI * 0.475;
      controls.minPolarAngle = 0.12;
      controls.minDistance = 12;
      controls.maxDistance = 105;
      controls.autoRotate = false;
      controls.autoRotateSpeed = 0.65;
      controls.update();

      controls.addEventListener('start', () => {
        if (flyStateRef.current.active) {
          flyStateRef.current.active = false;
        }
        onOrbitStartRef.current?.();
      });

      // Balanced 3-Point Outdoor Lighting Rig
      const hemiLight = new THREE.HemisphereLight(
        initialPreset.hemiSky,
        initialPreset.hemiGround,
        initialPreset.hemiIntensity
      );
      scene.add(hemiLight);

      const ambientLight = new THREE.AmbientLight(
        initialPreset.ambientColor,
        initialPreset.ambientIntensity
      );
      scene.add(ambientLight);

      const sunLight = new THREE.DirectionalLight(initialPreset.sunColor, initialPreset.sunIntensity);
      sunLight.position.set(...initialPreset.sunPos);
      sunLight.castShadow = !isSoftwareGl;
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 140;
      const d = 42;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.025;
      sunLight.shadow.radius = 2.5;
      scene.add(sunLight);

      const fillLight = new THREE.DirectionalLight(
        initialPreset.fillColor,
        initialPreset.fillIntensity
      );
      fillLight.position.set(-34, 22, -26);
      scene.add(fillLight);

      // Procedural Textures & Composite 3D Diorama Construction
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const textures = createSceneTextures(maxAniso);
      const buildings = buildAllBuildings(scene, textures, isSoftwareGl);
      const site = buildSiteAndProps(scene, textures, isSoftwareGl);

      const clickables: { mesh: THREE.Object3D; locationId: string }[] = [
        ...buildings.interactiveTargets,
        ...site.interactiveTargets,
      ];

      // Pre-warm shaders on GPU
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Raycasting click (distinguishing click vs orbit drag)
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let downX = 0;
      let downY = 0;

      const onPointerDown = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };
      const onPointerUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const meshes = clickables.map((c) => c.mesh);
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const matched = clickables.find((c) => c.mesh === hits[0].object);
          if (matched) {
            onSelectRef.current(matched.locationId as LocationId);
          }
        }
      };
      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);

      // Track smooth blended lighting state
      let curNight = initialPreset.nightFactor;
      const mountainBaseColors = site.mountainMaterials.map((m) => m.color.clone());

      // Animation Loop with Software-WebGL Pacing Guard
      let disposed = false;
      let frameId = 0;
      const clock = new THREE.Clock();
      let elapsedTotal = 0;

      const updateScene = (dt: number) => {
        const safeDt = Math.min(dt, 0.05);
        elapsedTotal += safeDt;

        // 1. Smooth time-of-day atmospheric transition
        const preset = TIME_PRESETS[timeRef.current];
        const dampRate = 3.2;

        skyUniforms.uTop.value.lerp(_tmpColor.setHex(preset.skyTop), Math.min(1, safeDt * dampRate));
        skyUniforms.uMid.value.lerp(_tmpColor.setHex(preset.skyMid), Math.min(1, safeDt * dampRate));
        skyUniforms.uBottom.value.lerp(
          _tmpColor.setHex(preset.skyBottom),
          Math.min(1, safeDt * dampRate)
        );

        const fog = scene.fog as THREE.FogExp2;
        fog.color.lerp(_tmpColor.setHex(preset.fogColor), Math.min(1, safeDt * dampRate));
        fog.density = THREE.MathUtils.damp(fog.density, preset.fogDensity, dampRate, safeDt);

        sunLight.color.lerp(_tmpColor.setHex(preset.sunColor), Math.min(1, safeDt * dampRate));
        sunLight.intensity = THREE.MathUtils.damp(
          sunLight.intensity,
          preset.sunIntensity,
          dampRate,
          safeDt
        );
        sunLight.position.x = THREE.MathUtils.damp(
          sunLight.position.x,
          preset.sunPos[0],
          dampRate,
          safeDt
        );
        sunLight.position.y = THREE.MathUtils.damp(
          sunLight.position.y,
          preset.sunPos[1],
          dampRate,
          safeDt
        );
        sunLight.position.z = THREE.MathUtils.damp(
          sunLight.position.z,
          preset.sunPos[2],
          dampRate,
          safeDt
        );

        hemiLight.color.lerp(_tmpColor.setHex(preset.hemiSky), Math.min(1, safeDt * dampRate));
        hemiLight.groundColor.lerp(
          _tmpColor.setHex(preset.hemiGround),
          Math.min(1, safeDt * dampRate)
        );
        hemiLight.intensity = THREE.MathUtils.damp(
          hemiLight.intensity,
          preset.hemiIntensity,
          dampRate,
          safeDt
        );

        ambientLight.color.lerp(
          _tmpColor.setHex(preset.ambientColor),
          Math.min(1, safeDt * dampRate)
        );
        ambientLight.intensity = THREE.MathUtils.damp(
          ambientLight.intensity,
          preset.ambientIntensity,
          dampRate,
          safeDt
        );
        fillLight.color.lerp(_tmpColor.setHex(preset.fillColor), Math.min(1, safeDt * dampRate));
        fillLight.intensity = THREE.MathUtils.damp(
          fillLight.intensity,
          preset.fillIntensity,
          dampRate,
          safeDt
        );
        renderer.toneMappingExposure = THREE.MathUtils.damp(
          renderer.toneMappingExposure,
          preset.exposure,
          dampRate,
          safeDt
        );

        // Night glow progression
        curNight = THREE.MathUtils.damp(curNight, preset.nightFactor, dampRate, safeDt);
        const winGlow = Math.pow(curNight, 1.15) * 1.45;
        buildings.windowMaterials.forEach((m) => {
          m.emissiveIntensity = winGlow;
        });
        buildings.warmBulbMaterials.forEach((m) => {
          m.emissiveIntensity = 0.1 + curNight * 1.85;
        });
        buildings.buildingLights.forEach((l) => {
          l.intensity = curNight * 9.5;
        });
        site.lampBulbMaterials.forEach((m) => {
          m.emissiveIntensity = 0.08 + curNight * 2.1;
        });
        site.skywalkGlowMaterials.forEach((m) => {
          m.emissiveIntensity = curNight * 1.95;
        });
        site.siteLights.forEach((l) => {
          l.intensity = curNight * 12.0;
        });
        site.carHeadlightMaterials.forEach((m) => {
          m.emissiveIntensity = 0.08 + curNight * 1.8;
        });
        site.carTaillightMaterials.forEach((m) => {
          m.emissiveIntensity = 0.08 + curNight * 1.65;
        });
        (site.stars.material as THREE.PointsMaterial).opacity = THREE.MathUtils.clamp(
          (curNight - 0.35) * 1.5,
          0,
          0.95
        );

        // Subtle mountain tint shift for morning/evening/night cohesion
        site.mountainMaterials.forEach((m, idx) => {
          _tmpColor.copy(mountainBaseColors[idx]);
          if (curNight > 0.05) {
            _tmpColor.lerp(new THREE.Color(preset.mountainTint), curNight * 0.65);
          } else if (timeRef.current === 'evening') {
            _tmpColor.lerp(new THREE.Color(preset.mountainTint), 0.38);
          }
          m.color.lerp(_tmpColor, Math.min(1, safeDt * 2.5));
        });

        // 2. Camera Fly-To damping
        if (flyStateRef.current.active) {
          _targetPos.copy(flyStateRef.current.pos);
          _targetLook.copy(flyStateRef.current.target);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 4.2, safeDt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 4.2, safeDt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 4.2, safeDt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 4.2, safeDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 4.2, safeDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 4.2, safeDt);

          if (
            camera.position.distanceTo(_targetPos) < 0.08 &&
            controls.target.distanceTo(_targetLook) < 0.08
          ) {
            flyStateRef.current.active = false;
          }
        }

        controls.autoRotate = !isSoftwareGl && autoRotateRef.current && !flyStateRef.current.active;
        controls.update();

        // 3. Flag vertex wave animation
        const posAttr = site.flagMesh.geometry.attributes.position as THREE.BufferAttribute;
        const base = site.flagBasePos;
        for (let i = 0; i < posAttr.count; i++) {
          const bx = base[i * 3];
          const by = base[i * 3 + 1];
          const distFactor = bx / 2.95; // anchored near flagpole
          const wave =
            Math.sin(bx * 2.2 - elapsedTotal * 4.8) * 0.22 * distFactor +
            Math.cos(by * 1.4 - elapsedTotal * 3.1) * 0.05 * distFactor;
          posAttr.setZ(i, wave);
        }
        posAttr.needsUpdate = true;

        // 4. Gentle tree canopy sway
        site.swayTrees.forEach(({ group, phase, amp }) => {
          group.rotation.z = Math.sin(elapsedTotal * 1.15 + phase) * amp;
          group.rotation.x = Math.cos(elapsedTotal * 0.9 + phase) * amp * 0.6;
        });

        // 5. Drifting clouds
        site.clouds.forEach((c) => {
          c.group.position.x += c.speed * safeDt;
          if (c.group.position.x > 125) c.group.position.x = -125;
          c.mat.color.lerp(_tmpColor.setHex(preset.cloudColor), Math.min(1, safeDt * 2.5));
          c.mat.opacity = THREE.MathUtils.damp(c.mat.opacity, preset.cloudOpacity, 2.5, safeDt);
        });

        // 6. Walking 3D staff characters
        site.actors.forEach((actor) => {
          actor.t += actor.speed * actor.dir * safeDt;
          if (actor.t >= 0.96) {
            actor.t = 0.96;
            actor.dir = -1;
          } else if (actor.t <= 0.04) {
            actor.t = 0.04;
            actor.dir = 1;
          }

          if (actor.mode === 'curve' && actor.curve) {
            actor.curve.getPointAt(actor.t, _tmpPt);
            actor.curve.getTangentAt(actor.t, _tmpTan);
            actor.group.position.set(_tmpPt.x, actor.baseY, _tmpPt.z);
            const heading = Math.atan2(_tmpTan.x * actor.dir, _tmpTan.z * actor.dir);
            actor.group.rotation.y = heading;
          } else if (actor.mode === 'segment' && actor.start && actor.end) {
            actor.group.position.lerpVectors(actor.start, actor.end, actor.t);
            const dx = (actor.end.x - actor.start.x) * actor.dir;
            const dz = (actor.end.z - actor.start.z) * actor.dir;
            actor.group.rotation.y = Math.atan2(dx, dz);
          }

          const stride = Math.sin(elapsedTotal * 5.6 + actor.phase);
          actor.leftLeg.rotation.x = stride * 0.42;
          actor.rightLeg.rotation.x = -stride * 0.42;
          actor.leftArm.rotation.x = -stride * 0.36;
          actor.rightArm.rotation.x = stride * 0.36;
        });

        // 7. Project floating Thai labels to 2D DOM positions (zero React re-renders)
        const cw = renderer.domElement.clientWidth;
        const ch = renderer.domElement.clientHeight;
        const labelsVisible = showLabelsRef.current;

        for (const loc of LOCATIONS) {
          const el = labelElementsRef.current[loc.id];
          if (!el) continue;
          if (!labelsVisible) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
            continue;
          }
          _projVec.set(loc.labelAnchor[0], loc.labelAnchor[1], loc.labelAnchor[2]);
          _projVec.project(camera);

          const behind = _projVec.z > 1 || _projVec.z < -1;
          const sx = (_projVec.x * 0.5 + 0.5) * cw;
          const sy = (-_projVec.y * 0.5 + 0.5) * ch;

          if (behind || sx < -60 || sx > cw + 60 || sy < -40 || sy > ch + 40) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else {
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
          }
        }
      };

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      const tick = () => {
        if (disposed) return;
        const dt = clock.getDelta();
        updateScene(dt);
        renderer.render(scene, camera);
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };
      // Run one immediate update so labels snap into place on frame 1
      updateScene(0.016);
      tick();

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        controls.dispose();
        textures.dispose();
        envTexture.dispose();
        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material?.dispose();
            }
          }
        });
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [labelElementsRef]);

    return <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />;
  }
);
