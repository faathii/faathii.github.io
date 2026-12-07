import * as THREE from 'three';
import {
  createEsdMatTexture,
  createLiveDisplays,
  createPlasterWallTexture,
  createSunsetWindowTexture,
  createWalnutTextures,
  createWhiteboardTexture,
  type LiveDisplaySet,
} from './textures';

export const STUDIO_RADIUS = 8.4;
export const STATION_STEP_RAD = THREE.MathUtils.degToRad(34);
export const STATION_COUNT = 8;

export interface StudioSceneHandles {
  scene: THREE.Scene;
  liveDisplays: LiveDisplaySet;
  rackLeds: THREE.MeshStandardMaterial[];
  dustPoints: THREE.Points;
  dispose: () => void;
}

/**
 * Construye una habitación 3D curva y continua con 8 estaciones de trabajo
 * dispuestas en arco hacia la derecha (giro horario de cámara desde el centro).
 */
export function buildStudio3DScene(): StudioSceneHandles {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x13100e);
  scene.fog = new THREE.FogExp2(0x13100e, 0.036);

  // Texturas PBR procedurales
  const walnutTex = createWalnutTextures();
  const plasterTex = createPlasterWallTexture();
  const esdTex = createEsdMatTexture();
  const wbTex = createWhiteboardTexture();
  const sunsetTex = createSunsetWindowTexture();
  const liveDisplays = createLiveDisplays();

  // Materiales compartidos PBR
  const matWalnut = new THREE.MeshStandardMaterial({
    map: walnutTex.map,
    bumpMap: walnutTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.48,
    metalness: 0.04,
  });

  const matDarkWalnut = new THREE.MeshStandardMaterial({
    map: walnutTex.map,
    color: 0x8b6b56,
    roughness: 0.62,
    metalness: 0.02,
  });

  const matPlaster = new THREE.MeshStandardMaterial({
    map: plasterTex,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.BackSide,
  });

  const matMatteMetal = new THREE.MeshStandardMaterial({
    color: 0x201d1b,
    roughness: 0.42,
    metalness: 0.68,
  });

  const matBrushedAlu = new THREE.MeshStandardMaterial({
    color: 0x5c554f,
    roughness: 0.3,
    metalness: 0.82,
  });

  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xd98a2b,
    roughness: 0.28,
    metalness: 0.85,
  });

  const matFelt = new THREE.MeshStandardMaterial({
    color: 0x231f1c,
    roughness: 0.94,
    metalness: 0.0,
  });

  const matCeramic = new THREE.MeshStandardMaterial({
    color: 0x3b2f28,
    roughness: 0.35,
    metalness: 0.05,
  });

  const matPcb = new THREE.MeshStandardMaterial({
    color: 0x164a34,
    roughness: 0.36,
    metalness: 0.22,
  });

  const matAmberEmissive = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.7,
    roughness: 0.3,
  });

  const matMintEmissive = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x34d399,
    emissiveIntensity: 1.3,
    roughness: 0.3,
  });

  const rackLeds: THREE.MeshStandardMaterial[] = [];

  // 1. Envolvente arquitectónica circular (pared cálida + suelo oscuro + techo)
  const wallCyl = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.2, 5.4, 72, 1, true), matPlaster);
  wallCyl.position.y = 2.6;
  scene.add(wallCyl);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(9.4, 64),
    new THREE.MeshStandardMaterial({ color: 0x120f0d, roughness: 0.85, metalness: 0.05 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Zócalo continuo perimetral
  const baseboard = new THREE.Mesh(
    new THREE.CylinderGeometry(9.08, 9.08, 0.16, 72, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.7, side: THREE.BackSide }),
  );
  baseboard.position.y = 0.08;
  scene.add(baseboard);

  // Iluminación ambiental cálida global
  const hemi = new THREE.HemisphereLight(0xffe7c7, 0x181310, 0.58);
  scene.add(hemi);

  const fillLight = new THREE.DirectionalLight(0xffcf99, 0.32);
  fillLight.position.set(0, 4.5, 0);
  scene.add(fillLight);

  // Listones acústicos verticales de nogal entre estaciones para acentuar el giro 3D
  const slatGeo = new THREE.BoxGeometry(0.055, 3.6, 0.04);
  for (let i = 0; i < STATION_COUNT; i++) {
    const midAngle = (i + 0.5) * STATION_STEP_RAD;
    const panel = new THREE.Group();
    const rWall = 8.92;
    panel.position.set(Math.sin(midAngle) * rWall, 1.9, -Math.cos(midAngle) * rWall);
    panel.rotation.y = -midAngle;

    for (let s = -4; s <= 4; s++) {
      const slat = new THREE.Mesh(slatGeo, matDarkWalnut);
      slat.position.x = s * 0.11;
      panel.add(slat);
    }
    scene.add(panel);
  }

  // Helper para crear la mesa base de nogal en cada estación (local +Z apunta hacia la cámara)
  const createDesk = (parent: THREE.Group, width = 3.1, depth = 1.05, y = 0.76) => {
    const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, depth), matWalnut);
    top.position.set(0, y, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    parent.add(top);

    const legGeo = new THREE.BoxGeometry(0.055, y, 0.055);
    const offsets: Array<[number, number]> = [
      [-width * 0.45, -depth * 0.4],
      [width * 0.45, -depth * 0.4],
      [-width * 0.45, depth * 0.4],
      [width * 0.45, depth * 0.4],
    ];
    for (const [lx, lz] of offsets) {
      const leg = new THREE.Mesh(legGeo, matMatteMetal);
      leg.position.set(lx, y * 0.5, lz);
      parent.add(leg);
    }
  };

  // Helper para añadir una lámpara cálida de estudio sobre cada estación
  const addStationLight = (parent: THREE.Group, x: number, y: number, z: number, intensity = 3.4, color = 0xffb35c) => {
    const light = new THREE.PointLight(color, intensity, 6.8, 1.8);
    light.position.set(x, y, z);
    parent.add(light);
  };

  // Posicionador de estaciones en arco horario (giro a la derecha)
  const makeStation = (index: number): THREE.Group => {
    const theta = index * STATION_STEP_RAD;
    const g = new THREE.Group();
    g.position.set(Math.sin(theta) * STUDIO_RADIUS, 0, -Math.cos(theta) * STUDIO_RADIUS);
    g.rotation.y = -theta;
    scene.add(g);
    return g;
  };

  /* ==========================================================================
     ESTACIÓN 0: ESCRITORIO PRINCIPAL (Monitor 3D + Teclado mecánico + Ratón + Lámpara)
     ========================================================================== */
  {
    const st = makeStation(0);
    createDesk(st, 3.2, 1.12);
    addStationLight(st, -1.05, 1.75, 0.2, 3.8);
    addStationLight(st, 0.2, 2.0, 0.7, 1.8, 0xffd2a1);

    // Alfombrilla de fieltro
    const mat = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.008, 0.56), matFelt);
    mat.position.set(0, 0.794, 0.14);
    st.add(mat);

    // Peana de aluminio cepillado + marco de monitor ultrawide 3D detrás
    const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.018, 0.26), matBrushedAlu);
    standBase.position.set(0, 0.802, -0.22);
    st.add(standBase);

    const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.05), matBrushedAlu);
    standNeck.position.set(0, 1.0, -0.27);
    st.add(standNeck);

    // Teclado mecánico 3D con teclas esculpidas + Esc ámbar
    const kbBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.024, 0.24), matMatteMetal);
    kbBody.position.set(-0.08, 0.812, 0.2);
    kbBody.rotation.x = 0.06;
    st.add(kbBody);

    const keyGeo = new THREE.BoxGeometry(0.036, 0.014, 0.036);
    const matKey = new THREE.MeshStandardMaterial({ color: 0x342f2b, roughness: 0.65 });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 13; c++) {
        if (r === 3 && c >= 4 && c <= 8) continue;
        const key = new THREE.Mesh(keyGeo, r === 0 && c === 0 ? matAmberEmissive : matKey);
        key.position.set(-0.37 + c * 0.048, 0.828 - r * 0.0015, 0.125 + r * 0.046);
        st.add(key);
      }
    }
    const spaceBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.036), matKey);
    spaceBar.position.set(-0.08, 0.824, 0.263);
    st.add(spaceBar);

    // Ratón inalámbrico 3D
    const mouse = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.05, 8, 16), matMatteMetal);
    mouse.rotation.x = Math.PI / 2;
    mouse.scale.set(1.15, 1.0, 0.65);
    mouse.position.set(0.42, 0.816, 0.2);
    st.add(mouse);

    // Lámpara arquitectónica izquierda (brazo + tulipa de latón)
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.025, 24), matMatteMetal);
    lampBase.position.set(-1.18, 0.805, -0.14);
    st.add(lampBase);

    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 12), matMatteMetal);
    lampStem.position.set(-1.18, 1.15, -0.14);
    lampStem.rotation.z = -0.14;
    st.add(lampStem);

    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.18, 24), matBrass);
    lampShade.position.set(-1.02, 1.48, -0.06);
    lampShade.rotation.z = -0.58;
    st.add(lampShade);

    // Taza de cerámica cálida derecha
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.046, 0.11, 20), matCeramic);
    mug.position.set(0.95, 0.845, 0.14);
    st.add(mug);
  }

  /* ==========================================================================
     ESTACIÓN 1: BANCO DE TALLER ELECTRÓNICO (iQsense 2.0 · PCB & Osciloscopio)
     ========================================================================== */
  {
    const st = makeStation(1);
    createDesk(st, 3.2, 1.14);
    addStationLight(st, 0, 2.05, 0.15, 3.8);

    // Tapete antiestático ESD con retícula
    const esdMat = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.008, 0.68),
      new THREE.MeshStandardMaterial({ map: esdTex, roughness: 0.78 }),
    );
    esdMat.position.set(0.05, 0.794, 0.1);
    st.add(esdMat);

    // Osciloscopio digital de banco 3D con pantalla animada en vivo
    const oscBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.34), matMatteMetal);
    oscBody.position.set(-0.78, 0.98, -0.2);
    oscBody.rotation.y = 0.22;
    st.add(oscBody);

    const oscScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.26),
      new THREE.MeshBasicMaterial({ map: liveDisplays.oscilloscope }),
    );
    oscScreen.position.set(-0.82, 0.99, -0.024);
    oscScreen.rotation.y = 0.22;
    st.add(oscScreen);

    // Placa PCB + Raspberry Pi 5 en 3D sobre el tapete ESD
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.016, 0.24), matPcb);
    pcb.position.set(0.05, 0.808, 0.14);
    pcb.rotation.y = -0.08;
    st.add(pcb);

    const socChip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.022, 0.09), matMatteMetal);
    socChip.position.set(0.05, 0.824, 0.14);
    st.add(socChip);

    const gpioStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.024), matBrass);
    gpioStrip.position.set(0.05, 0.826, 0.055);
    st.add(gpioStrip);

    // Estación de soldadura + multímetro a la derecha
    const solderBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.28), matMatteMetal);
    solderBox.position.set(0.84, 0.9, -0.14);
    solderBox.rotation.y = -0.25;
    st.add(solderBox);

    const solderGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.01), matAmberEmissive);
    solderGlow.position.set(0.805, 0.92, -0.002);
    solderGlow.rotation.y = -0.25;
    st.add(solderGlow);

    // Pegboard minimalista en pared trasera con herramientas en relieve 3D
    const pegboard = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.82, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x221d1a, roughness: 0.85 }),
    );
    pegboard.position.set(0, 1.72, -0.52);
    st.add(pegboard);

    for (let t = 0; t < 5; t++) {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.14, 12),
        t === 0 ? matAmberEmissive : matBrushedAlu,
      );
      handle.position.set(-0.62 + t * 0.12, 1.84, -0.49);
      st.add(handle);
    }
  }

  /* ==========================================================================
     ESTACIÓN 2: RINCÓN HOMELAB & MINI-RACK 12U (AriaOS & Sistemas)
     ========================================================================== */
  {
    const st = makeStation(2);
    createDesk(st, 3.1, 1.08);
    addStationLight(st, -0.2, 2.1, 0.2, 3.2);
    addStationLight(st, 0.5, 1.4, 0.4, 1.2, 0x34d399);

    // Chasis Mini-Rack 12U de aluminio grafito
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.18, 0.66), matMatteMetal);
    rack.position.set(-0.46, 1.38, -0.1);
    rack.rotation.y = 0.14;
    st.add(rack);

    // 4 nodos Blade con LEDs vivos independientes
    for (let u = 0; u < 4; u++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.21, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x161413, roughness: 0.5, metalness: 0.7 }),
      );
      blade.position.set(-0.42, 1.0 + u * 0.26, 0.22);
      blade.rotation.y = 0.14;
      st.add(blade);

      for (let l = 0; l < 2; l++) {
        const ledMat = new THREE.MeshStandardMaterial({
          color: l === 0 ? 0x34d399 : 0xf59e0b,
          emissive: l === 0 ? 0x34d399 : 0xf59e0b,
          emissiveIntensity: 1.4,
        });
        rackLeds.push(ledMat);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), ledMat);
        led.position.set(-0.15 + l * 0.06, 1.0 + u * 0.26, 0.225);
        st.add(led);
      }
    }

    // Monitor vertical de consola Linux junto al rack
    const vMon = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.84, 0.04), matMatteMetal);
    vMon.position.set(0.62, 1.38, -0.14);
    vMon.rotation.y = -0.18;
    st.add(vMon);

    const vScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.5, 0.78),
      new THREE.MeshBasicMaterial({ map: liveDisplays.linuxConsole }),
    );
    vScreen.position.set(0.616, 1.38, -0.118);
    vScreen.rotation.y = -0.18;
    st.add(vScreen);

    const vStand = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.05), matBrushedAlu);
    vStand.position.set(0.62, 0.94, -0.18);
    st.add(vStand);
  }

  /* ==========================================================================
     ESTACIÓN 3: PUESTO SOC & CIBERSEGURIDAD (HFS-Sentry)
     ========================================================================== */
  {
    const st = makeStation(3);
    createDesk(st, 3.2, 1.1);
    addStationLight(st, 0, 2.05, 0.25, 3.2);

    // Doble monitor angulado con radar perimetral y tráfico en tiempo real
    const leftMon = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.6, 0.04), matMatteMetal);
    leftMon.position.set(-0.52, 1.34, -0.16);
    leftMon.rotation.y = 0.2;
    st.add(leftMon);

    const leftScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.54),
      new THREE.MeshBasicMaterial({ map: liveDisplays.socRadar }),
    );
    leftScreen.position.set(-0.515, 1.34, -0.138);
    leftScreen.rotation.y = 0.2;
    st.add(leftScreen);

    const rightMon = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.6, 0.04), matMatteMetal);
    rightMon.position.set(0.52, 1.34, -0.16);
    rightMon.rotation.y = -0.2;
    st.add(rightMon);

    const rightScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.54),
      new THREE.MeshBasicMaterial({ map: liveDisplays.socTraffic }),
    );
    rightScreen.position.set(0.515, 1.34, -0.138);
    rightScreen.rotation.y = -0.2;
    st.add(rightScreen);

    // Appliance firewall metálico + LED de estado
    const fwBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.34), matBrushedAlu);
    fwBox.position.set(0, 0.84, 0.14);
    st.add(fwBox);

    const fwLed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.014, 0.01), matMintEmissive);
    fwLed.position.set(-0.18, 0.84, 0.312);
    st.add(fwLed);
  }

  /* ==========================================================================
     ESTACIÓN 4: PIZARRA DE ARQUITECTURA & ESTACIÓN DEV / IA LOCAL
     ========================================================================== */
  {
    const st = makeStation(4);
    createDesk(st, 3.1, 1.08);
    addStationLight(st, 0, 2.15, 0.2, 3.5);

    // Pizarra de cristal esmerilado con diagrama de conectores JSON-RPC
    const wbFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 0.04), matMatteMetal);
    wbFrame.position.set(0, 1.82, -0.48);
    st.add(wbFrame);

    const wbFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.82, 0.87),
      new THREE.MeshBasicMaterial({ map: wbTex }),
    );
    wbFace.position.set(0, 1.82, -0.456);
    st.add(wbFace);

    // Portátil de aluminio sobre soporte
    const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.02, 0.38), matBrushedAlu);
    laptopBase.position.set(-0.42, 0.88, 0.06);
    laptopBase.rotation.x = 0.18;
    st.add(laptopBase);

    const laptopLid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.018), matBrushedAlu);
    laptopLid.position.set(-0.42, 1.08, -0.14);
    laptopLid.rotation.x = -0.16;
    st.add(laptopLid);

    // Cubo compacto de IA Local (Ollama / GPU) con línea LED ámbar
    const aiCube = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.38), matMatteMetal);
    aiCube.position.set(0.54, 1.0, -0.06);
    aiCube.rotation.y = -0.22;
    st.add(aiCube);

    const aiStrip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.014, 0.01), matAmberEmissive);
    aiStrip.position.set(0.50, 0.88, 0.132);
    aiStrip.rotation.y = -0.22;
    st.add(aiStrip);
  }

  /* ==========================================================================
     ESTACIÓN 5: RINCÓN DE BIBLIOTECA & NOTAS (Blog & Write-ups)
     ========================================================================== */
  {
    const st = makeStation(5);
    createDesk(st, 3.0, 0.96);
    addStationLight(st, 0.6, 2.05, 0.25, 3.4);

    // Dos estanterías flotantes de nogal con libros en volumen 3D
    const bookColors = [0x3b2f28, 0x8a4520, 0x26221f, 0x5c483c, 0xb4621d, 0x322b26];
    for (let s = 0; s < 2; s++) {
      const sy = 1.48 + s * 0.56;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.045, 0.28), matWalnut);
      shelf.position.set(0, sy, -0.42);
      st.add(shelf);

      for (let b = 0; b < 7; b++) {
        const bh = 0.24 + ((b * 13 + s * 7) % 10) * 0.012;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.075, bh, 0.2),
          new THREE.MeshStandardMaterial({ color: bookColors[(b + s * 2) % bookColors.length], roughness: 0.78 }),
        );
        book.position.set(-0.75 + s * 0.26 + b * 0.095, sy + 0.02 + bh * 0.5, -0.4);
        st.add(book);
      }
    }

    // Maceta de cerámica + planta minimalista de estudio
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.2, 20), matCeramic);
    pot.position.set(-0.92, 0.89, 0.08);
    st.add(pot);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x214a39, roughness: 0.65 });
    for (let f = 0; f < 5; f++) {
      const ang = (f / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 6), leafMat);
      leaf.position.set(-0.92 + Math.cos(ang) * 0.07, 1.08, 0.08 + Math.sin(ang) * 0.07);
      leaf.rotation.z = -Math.cos(ang) * 0.45;
      leaf.rotation.x = Math.sin(ang) * 0.45;
      st.add(leaf);
    }
  }

  /* ==========================================================================
     ESTACIÓN 6: PARED DE ESTUDIO & CREDENCIALES (Trayectoria)
     ========================================================================== */
  {
    const st = makeStation(6);
    createDesk(st, 3.0, 0.9, 0.68);
    addStationLight(st, 0, 2.25, 0.2, 3.2);

    // Tres marcos minimalistas en segundo plano con luz de galería suave
    for (let i = -1; i <= 1; i++) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.03), matMatteMetal);
      frame.position.set(i * 0.74, 1.82, -0.5);
      st.add(frame);

      const inner = new THREE.Mesh(
        new THREE.PlaneGeometry(0.48, 0.64),
        new THREE.MeshStandardMaterial({ color: 0x1e1a17, roughness: 0.8 }),
      );
      inner.position.set(i * 0.74, 1.82, -0.482);
      st.add(inner);
    }
  }

  /* ==========================================================================
     ESTACIÓN 7: VENTANAL AL ATARDECER & MESA DE REUNIÓN (Contacto)
     ========================================================================== */
  {
    const st = makeStation(7);
    createDesk(st, 3.1, 1.04, 0.72);
    addStationLight(st, 0, 1.85, 0.35, 4.2, 0xff9e44);

    // Gran ventanal arquitectónico con horizonte cálido al atardecer
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.85, 0.08), matMatteMetal);
    winFrame.position.set(0, 1.88, -0.52);
    st.add(winFrame);

    const winSky = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.7),
      new THREE.MeshBasicMaterial({ map: sunsetTex }),
    );
    winSky.position.set(0, 1.88, -0.476);
    st.add(winSky);

    // Parteluz central del ventanal
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.75, 0.05), matMatteMetal);
    mullion.position.set(0, 1.88, -0.46);
    st.add(mullion);

    // Dos tazas de cerámica en la mesa de reunión
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.095, 20), matCeramic);
    cup1.position.set(-0.32, 0.795, 0.16);
    st.add(cup1);

    const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.095, 20), matCeramic);
    cup2.position.set(0.32, 0.795, 0.1);
    st.add(cup2);
  }

  // Motas cálidas de luz flotando suavemente en el ambiente del estudio
  const dustCount = 110;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const a = (i / dustCount) * Math.PI * 2;
    const r = 3.2 + ((i * 37) % 100) / 22;
    dustPos[i * 3] = Math.sin(a) * r;
    dustPos[i * 3 + 1] = 0.8 + ((i * 53) % 100) / 42;
    dustPos[i * 3 + 2] = -Math.cos(a) * r;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xffc87a,
    size: 0.032,
    transparent: true,
    opacity: 0.28,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  return {
    scene,
    liveDisplays,
    rackLeds,
    dustPoints,
    dispose: () => {
      walnutTex.map.dispose();
      walnutTex.bumpMap.dispose();
      plasterTex.dispose();
      esdTex.dispose();
      wbTex.dispose();
      sunsetTex.dispose();
      liveDisplays.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      rackLeds.forEach((m) => m.dispose());
    },
  };
}
