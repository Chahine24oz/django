/* ==========================================================================
   CoffeDZ LUDO 3D — Upgraded Premium Comedic 3D Floating Island (Three.js)
   - 4 COMPLETELY UNIQUE hilarious 3D cartoon characters per team
     (distinct body, face, eyes, mouth, hat & animation — united ONLY by team color!)
   - Richer stylized floating island: spinning windmill, giant spotted mushrooms,
     rubber ducky in stream, animated waterfalls, glowing lanterns & clouds
   - Click any character to make them BOING + spin with cartoon sound!
   ========================================================================== */
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';
import {
    Ludo3DEngine,
    BASE_SLOTS_3D,
    BASE_YAW,
    positionToWorld3D,
} from './ludo3d_engine.js';
import { Ludo3DAudioEngine } from './ludo3d_sfx.js';
import { Ludo3DVFXEngine } from './ludo3d_vfx.js';

const mount = document.getElementById('ludo3dCanvasHost');
if (mount) {
    // -------------------------------------------------------------------------
    // 1. Independent Pro Audio Engine (ludo3d_sfx.js)
    // -------------------------------------------------------------------------
    const sfx = new Ludo3DAudioEngine();
    window.toggleLudo3DMute = () => sfx.toggleMute();

    const playBoing = (p = 1) => sfx.playBoing(p);
    const playHopPop = (step = 0, arch = 0) => sfx.playHop(arch, step);
    const playCaptureSmackAndWhistle = () => { sfx.playBoykaImpact(); sfx.playLaunchWhistle(); };
    const playCartoonLaugh = () => sfx.playCartoonLaugh();
    const playRevengeSting = () => sfx.playRevengeSting();
    const playVictoryFanfare = () => sfx.playVictoryFanfare();
    const playDiceWindup = () => sfx.playDiceWindup();
    const playDiceBounce = (s = 1) => sfx.playDiceBounce(s);
    const playDiceOutcome = (v) => sfx.playDiceOutcome(v);

    // -------------------------------------------------------------------------
    // 2. Renderer, Vibrant Sky & Studio Cartoon Lighting
    // -------------------------------------------------------------------------
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x88d4ff, 0.0052);

    const camera = new THREE.PerspectiveCamera(38, mount.clientWidth / mount.clientHeight, 0.2, 240);
    camera.position.set(17.5, 16.5, 18.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.085;
    controls.rotateSpeed = 0.68;
    controls.zoomSpeed = 0.72;
    controls.panSpeed = 0.75;
    controls.screenSpacePanning = false;
    controls.zoomToCursor = true;
    controls.target.set(0, 1.4, 0.5);
    controls.minDistance = 3.2;
    controls.maxDistance = 36;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minPolarAngle = 0.16;

    // Smooth shortest-angle helper for silky character turning
    function lerpAngle(a, b, t) {
        let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        return a + diff * t;
    }

    // Smooth camera zoom target (for + / - buttons)
    let zoomAnim = null;
    window.zoomLudo3D = function (direction) {
        autoOrbit = false;
        camLerp = null;
        const offset = camera.position.clone().sub(controls.target);
        const curDist = offset.length();
        const factor = direction > 0 ? 0.76 : 1.32;
        const nextDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, curDist * factor));
        const endPos = controls.target.clone().add(offset.normalize().multiplyScalar(nextDist));
        zoomAnim = {
            t: 0,
            fromPos: camera.position.clone(),
            toPos: endPos,
        };
    };

    function createSkyTexture(stops) {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 512;
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 0, 512);
        stops.forEach(([p, col]) => grad.addColorStop(p, col));
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 512);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    const daySkyTex = createSkyTexture([[0, '#0ea5e9'], [0.42, '#38bdf8'], [0.75, '#bae6fd'], [1, '#fef9c3']]);
    const sunsetSkyTex = createSkyTexture([[0, '#311042'], [0.4, '#c2410c'], [0.72, '#fb923c'], [1, '#fef08a']]);

    const skyMat = new THREE.MeshBasicMaterial({ map: daySkyTex, side: THREE.BackSide, depthWrite: false });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(130, 32, 20), skyMat));

    const hemiLight = new THREE.HemisphereLight(0xe0f7ff, 0x3f8f38, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5d6, 2.35);
    sunLight.position.set(20, 34, 20);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 4;
    sunLight.shadow.camera.far = 90;
    const sc = 18;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.78);
    fillLight.position.set(-22, 14, -16);
    scene.add(fillLight);

    // -------------------------------------------------------------------------
    // 3. Shared Stylized Materials
    // -------------------------------------------------------------------------
    const TEAM_COLORS = {
        red:    { main: 0xef233c, dark: 0x9b1124, light: 0xff758f, accent: 0xffe5ec },
        green:  { main: 0x16c172, dark: 0x0b6e41, light: 0x6ee7b7, accent: 0xd1fae5 },
        yellow: { main: 0xfbbf24, dark: 0xb45309, light: 0xfef08a, accent: 0xfffbeb },
        blue:   { main: 0x2563eb, dark: 0x1d4ed8, light: 0x60a5fa, accent: 0xdbeafe },
    };

    const grassMat = new THREE.MeshStandardMaterial({ color: 0x4cc947, roughness: 0.78 });
    const grassBrightMat = new THREE.MeshStandardMaterial({ color: 0x70e000, roughness: 0.74 });
    const dirtPathMat = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.9 });
    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.88, flatShading: true });
    const cliffDarkMat = new THREE.MeshStandardMaterial({ color: 0x6f452d, roughness: 0.92, flatShading: true });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa8b2c1, roughness: 0.82, flatShading: true });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
    const woodLightMat = new THREE.MeshStandardMaterial({ color: 0xc28a52, roughness: 0.75 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.24, metalness: 0.76 });
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.36, metalness: 0.04 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd6b0, roughness: 0.45 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 });
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.0, roughness: 0.15 });
    const lanternGlowMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xfbbf24, emissiveIntensity: 1.8, roughness: 0.18 });

    const islandGroup = new THREE.Group();
    scene.add(islandGroup);

    // -------------------------------------------------------------------------
    // 4. Sculpted Floating Cartoon Island + Windmill + Mushrooms + Rubber Ducky!
    // -------------------------------------------------------------------------
    function createRoundedRect(w, h, r) {
        const s = new THREE.Shape();
        const x = -w / 2, y = -h / 2;
        s.moveTo(x + r, y);
        s.lineTo(x + w - r, y);
        s.quadraticCurveTo(x + w, y, x + w, y + r);
        s.lineTo(x + w, y + h - r);
        s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        s.lineTo(x + r, y + h);
        s.quadraticCurveTo(x, y + h, x, y + h - r);
        s.lineTo(x, y + r);
        s.quadraticCurveTo(x, y, x + r, y);
        return s;
    }

    const plateauGeo = new THREE.ExtrudeGeometry(createRoundedRect(22.2, 22.2, 3.8), {
        depth: 1.25,
        bevelEnabled: true,
        bevelThickness: 0.42,
        bevelSize: 0.42,
        bevelSegments: 4,
    });
    plateauGeo.rotateX(Math.PI / 2);
    const plateau = new THREE.Mesh(plateauGeo, grassMat);
    plateau.receiveShadow = true;
    plateau.castShadow = true;
    islandGroup.add(plateau);

    // Subtle sandy walking border ring around the board
    const pathRing = new THREE.Mesh(new THREE.RingGeometry(8.5, 9.6, 32), dirtPathMat);
    pathRing.rotation.x = -Math.PI / 2;
    pathRing.position.y = 0.43;
    pathRing.receiveShadow = true;
    islandGroup.add(pathRing);

    // Layered Rocky Underside + Glowing Crystals
    const upperCliff = new THREE.Mesh(new THREE.CylinderGeometry(14.2, 11.4, 2.5, 14), cliffMat);
    upperCliff.position.y = -2.25;
    upperCliff.castShadow = true;
    islandGroup.add(upperCliff);

    const coreSpire = new THREE.Mesh(new THREE.ConeGeometry(11.0, 11.8, 10), cliffDarkMat);
    coreSpire.rotation.x = Math.PI;
    coreSpire.position.y = -9.1;
    islandGroup.add(coreSpire);

    [
        [6.8, -4.8, 5.5, 3.6, 7.2],
        [-6.8, -4.9, 5.8, 3.5, 7.0],
        [6.2, -4.6, -6.2, 3.5, 6.8],
        [-6.2, -4.6, -6.0, 3.4, 6.8],
    ].forEach(([sx, sy, sz, sr, sh], idx) => {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 6), idx % 2 === 0 ? cliffMat : cliffDarkMat);
        sp.rotation.x = Math.PI;
        sp.rotation.y = idx * 0.9;
        sp.position.set(sx, sy, sz);
        islandGroup.add(sp);
    });

    [[8.8, -2.5, 8.0], [-8.6, -2.7, 7.8], [3.2, -6.4, 5.5], [-3.0, -6.0, 5.7]].forEach(([cx, cy, cz], i) => {
        const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), crystalMat);
        cr.scale.set(0.55, 1.55, 0.55);
        cr.rotation.z = i % 2 === 0 ? 0.25 : -0.3;
        cr.position.set(cx, cy, cz);
        islandGroup.add(cr);
    });

    // Cute Comedic Props: Giant Spotted Cartoon Mushrooms!
    function addMushroom(x, z, scale = 1, capColor = 0xef4444) {
        const mg = new THREE.Group();
        mg.position.set(x, 0.4, z);
        mg.scale.setScalar(scale);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.9, 10), ivoryMat);
        stem.position.y = 0.45;
        stem.castShadow = true;
        mg.add(stem);
        const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.72, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
            new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.45 })
        );
        cap.position.y = 0.78;
        cap.castShadow = true;
        mg.add(cap);
        [[0.36, 1.05, 0.25], [-0.32, 1.12, 0.22], [0.05, 1.32, -0.34]].forEach(([sx, sy, sz]) => {
            const spot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), whiteMat);
            spot.position.set(sx, sy, sz);
            mg.add(spot);
        });
        islandGroup.add(mg);
    }
    addMushroom(-9.4, -4.2, 1.15, 0xef4444);
    addMushroom(-8.7, -3.1, 0.72, 0xf97316);
    addMushroom(9.2, -5.8, 1.05, 0xa855f7);
    addMushroom(9.6, -4.6, 0.68, 0xec4899);
    addMushroom(-2.4, 9.8, 0.85, 0xef4444);

    // Spinning Cartoon Wooden Windmill on the back-left cliff!
    const windmillGroup = new THREE.Group();
    windmillGroup.position.set(-9.4, 0.4, -9.2);
    windmillGroup.rotation.y = Math.PI * 0.25;
    const wmTower = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, 3.2, 8), ivoryMat);
    wmTower.position.y = 1.6;
    wmTower.castShadow = true;
    windmillGroup.add(wmTower);
    const wmRoof = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.55 }));
    wmRoof.position.y = 3.7;
    wmRoof.castShadow = true;
    windmillGroup.add(wmRoof);

    const windmillBlades = new THREE.Group();
    windmillBlades.position.set(0, 2.75, 0.82);
    for (let i = 0; i < 4; i++) {
        const arm = new THREE.Group();
        arm.rotation.z = (i * Math.PI) / 2;
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 0.08), woodMat);
        spar.position.y = 1.1;
        arm.add(spar);
        const sail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.55, 0.04), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }));
        sail.position.set(0.28, 1.35, 0.03);
        sail.castShadow = true;
        arm.add(sail);
        windmillBlades.add(arm);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), goldMat);
    windmillBlades.add(hub);
    windmillGroup.add(windmillBlades);
    islandGroup.add(windmillGroup);

    // Stylized Cartoon Trees
    function addCartoonTree(x, z, scale = 1) {
        const tg = new THREE.Group();
        tg.position.set(x, 0.35, z);
        tg.scale.setScalar(scale);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.46, 2.0, 8), woodMat);
        trunk.position.y = 1.0;
        trunk.castShadow = true;
        tg.add(trunk);
        [
            [0, 2.7, 0, 1.32, 0x38b000],
            [-0.82, 2.15, 0.48, 0.94, 0x52c41a],
            [0.82, 2.2, -0.35, 0.96, 0x70e000],
            [0.2, 2.15, 0.82, 0.86, 0x52c41a],
        ].forEach(([lx, ly, lz, lr, col]) => {
            const p = new THREE.Mesh(new THREE.IcosahedronGeometry(lr, 1), new THREE.MeshStandardMaterial({ color: col, roughness: 0.72, flatShading: true }));
            p.position.set(lx, ly, lz);
            p.castShadow = true;
            tg.add(p);
        });
        islandGroup.add(tg);
    }
    addCartoonTree(9.4, -9.0, 1.18);
    addCartoonTree(-9.8, 2.0, 1.02);
    addCartoonTree(9.8, -1.5, 1.12);
    addCartoonTree(2.8, -9.8, 0.96);

    // -------------------------------------------------------------------------
    // 5. Classic 15x15 Glossy 3D Ludo Board + Golden Central Sanctuary
    // -------------------------------------------------------------------------
    const boardGroup = new THREE.Group();
    boardGroup.position.y = 0.44;
    islandGroup.add(boardGroup);

    // Independent Pro 3D Visual Effects Engine (ludo3d_vfx.js)
    const vfx = new Ludo3DVFXEngine(THREE, boardGroup, camera);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.7, 0.42, 15.7), goldMat);
    plinth.position.y = 0.16;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    boardGroup.add(plinth);

    const tileGeo = new THREE.BoxGeometry(0.92, 0.24, 0.92);
    const tileRimGeo = new THREE.BoxGeometry(0.98, 0.16, 0.98);
    const tileMats = {
        red:    new THREE.MeshStandardMaterial({ color: TEAM_COLORS.red.main, roughness: 0.34 }),
        green:  new THREE.MeshStandardMaterial({ color: TEAM_COLORS.green.main, roughness: 0.34 }),
        yellow: new THREE.MeshStandardMaterial({ color: TEAM_COLORS.yellow.main, roughness: 0.34 }),
        blue:   new THREE.MeshStandardMaterial({ color: TEAM_COLORS.blue.main, roughness: 0.34 }),
    };

    function tileMatAt(r, c) {
        if ((r === 7 && c >= 1 && c <= 5) || (r === 6 && c === 1)) return tileMats.red;
        if ((c === 7 && r >= 1 && r <= 5) || (r === 1 && c === 8)) return tileMats.green;
        if ((r === 7 && c >= 9 && c <= 13) || (r === 8 && c === 13)) return tileMats.yellow;
        if ((c === 7 && r >= 9 && r <= 13) || (r === 13 && c === 6)) return tileMats.blue;
        return ivoryMat;
    }

    for (let r = 0; r < 15; r++) {
        for (let c = 0; c < 15; c++) {
            const inCorner = (r < 6 && c < 6) || (r < 6 && c > 8) || (r > 8 && c < 6) || (r > 8 && c > 8);
            const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
            if (inCorner || inCenter) continue;
            const x = c - 7, z = r - 7;
            const rim = new THREE.Mesh(tileRimGeo, goldMat);
            rim.position.set(x, 0.38, z);
            rim.receiveShadow = true;
            boardGroup.add(rim);
            const tile = new THREE.Mesh(tileGeo, tileMatAt(r, c));
            tile.position.set(x, 0.44, z);
            tile.receiveShadow = true;
            tile.castShadow = true;
            boardGroup.add(tile);
        }
    }

    const banners = [];
    function addBanner(parent, x, z, colorHex) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.9, 6), goldMat);
        pole.position.set(x, 1.25, z);
        parent.add(pole);
        const cloth = new THREE.Mesh(
            new THREE.PlaneGeometry(0.6, 0.88),
            new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.6, side: THREE.DoubleSide })
        );
        cloth.position.set(x + 0.3, 1.65, z);
        parent.add(cloth);
        banners.push(cloth);
    }

    function addLantern(parent, x, z) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.65, 0.24), stoneMat);
        p.position.set(x, 0.65, z);
        parent.add(p);
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.34), lanternGlowMat);
        l.position.set(x, 1.12, z);
        parent.add(l);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 4), goldMat);
        cap.rotation.y = Math.PI / 4;
        cap.position.set(x, 1.4, z);
        parent.add(cap);
    }

    const bases = [
        { key: 'red',    cx: -4.5, cz: -4.5, col: TEAM_COLORS.red,    faceYaw: Math.PI * 0.25 },
        { key: 'green',  cx:  4.5, cz: -4.5, col: TEAM_COLORS.green,  faceYaw: -Math.PI * 0.25 },
        { key: 'yellow', cx:  4.5, cz:  4.5, col: TEAM_COLORS.yellow, faceYaw: -Math.PI * 0.75 },
        { key: 'blue',   cx: -4.5, cz:  4.5, col: TEAM_COLORS.blue,   faceYaw: Math.PI * 0.75 },
    ];

    bases.forEach((b) => {
        const g = new THREE.Group();
        g.position.set(b.cx, 0, b.cz);
        boardGroup.add(g);

        const baseMat = new THREE.MeshStandardMaterial({ color: b.col.main, roughness: 0.38 });
        const wallMat = new THREE.MeshStandardMaterial({ color: b.col.dark, roughness: 0.52 });

        const floor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 5.6), baseMat);
        floor.position.y = 0.42;
        floor.receiveShadow = true;
        g.add(floor);

        const court = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.36, 4.5), ivoryMat);
        court.position.y = 0.44;
        court.receiveShadow = true;
        g.add(court);

        [
            [0, 0.7, -2.65, 5.5, 0.34, 0.3],
            [0, 0.7,  2.65, 5.5, 0.34, 0.3],
            [-2.65, 0.7, 0, 0.3, 0.34, 5.1],
            [ 2.65, 0.7, 0, 0.3, 0.34, 5.1],
        ].forEach(([wx, wy, wz, ww, wh, wd]) => {
            const w = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), wallMat);
            w.position.set(wx, wy, wz);
            w.castShadow = true;
            g.add(w);
        });

        const pedMat = new THREE.MeshStandardMaterial({ color: b.col.light, roughness: 0.3 });
        [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]].forEach(([px, pz]) => {
            const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.16, 20), pedMat);
            ped.position.set(px, 0.68, pz);
            ped.receiveShadow = true;
            g.add(ped);
        });

        addBanner(g, -2.1, -2.4, b.col.main);
        addBanner(g,  2.1, -2.4, b.col.main);
        addLantern(g, b.cx < 0 ? 2.5 : -2.5, b.cz < 0 ? 2.5 : -2.5);
    });

    // Golden Central Trophy Sanctuary
    const centerGroup = new THREE.Group();
    boardGroup.add(centerGroup);
    const centerPad = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.42, 2.85), goldMat);
    centerPad.position.y = 0.5;
    centerPad.receiveShadow = true;
    centerGroup.add(centerPad);
    const glowFloor = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 2.15), lanternGlowMat);
    glowFloor.position.y = 0.74;
    centerGroup.add(glowFloor);
    const centerLight = new THREE.PointLight(0xfde047, 3.4, 9.5);
    centerLight.position.set(0, 2.4, 0);
    centerGroup.add(centerLight);

    [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]].forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 2.3, 10), ivoryMat);
        col.position.set(px, 1.85, pz);
        col.castShadow = true;
        centerGroup.add(col);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.46), goldMat);
        cap.position.set(px, 3.05, pz);
        centerGroup.add(cap);
    });
    const archGeo = new THREE.TorusGeometry(1.48, 0.14, 10, 24, Math.PI);
    const a1 = new THREE.Mesh(archGeo, goldMat); a1.position.y = 2.95; a1.rotation.y = Math.PI / 4; centerGroup.add(a1);
    const a2 = new THREE.Mesh(archGeo, goldMat); a2.position.y = 2.95; a2.rotation.y = -Math.PI / 4; centerGroup.add(a2);

    const crownGroup = new THREE.Group();
    crownGroup.position.y = 4.65;
    crownGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.4, 8), goldMat));
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 4), goldMat);
        sp.position.set(Math.cos(a) * 0.42, 0.34, Math.sin(a) * 0.42);
        crownGroup.add(sp);
    }
    centerGroup.add(crownGroup);

    // -------------------------------------------------------------------------
    // 6. 4 FULLY ARTICULATED HILARIOUS 3D CHARACTERS PER TEAM!
    //    (Real arms, hands, legs, shoes + distinct base idle props & unique hops!)
    //    0: الكسول النائم (Sleeping on pillow with floating Zzz)
    //    1: مدمن الهاتف (Holding & scrolling a glowing smartphone)
    //    2: المسترخي الجالس (Sitting on stool swinging legs with cool shades)
    //    3: الرياضي المتحمس (Doing jumping-jacks & dumbbell workouts in place)
    // -------------------------------------------------------------------------
    const characters = []; // interactive clickable characters

    // Helper: create a crisp floating 'Z' sprite for the sleeping character
    function createZzzTexture() {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        const g = c.getContext('2d');
        g.font = 'bold 48px Cairo, Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.lineWidth = 6;
        g.strokeStyle = '#1e3a8a';
        g.strokeText('Z', 32, 34);
        g.fillStyle = '#e0f2fe';
        g.fillText('Z', 32, 34);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }
    const zzzTex = createZzzTexture();

    // Helper: glowing smartphone screen texture
    function createPhoneScreenTex() {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 112;
        const g = c.getContext('2d');
        g.fillStyle = '#0ea5e9';
        g.fillRect(0, 0, 64, 112);
        g.fillStyle = '#e0f2fe';
        g.fillRect(8, 14, 34, 14);
        g.fillStyle = '#fef08a';
        g.fillRect(22, 36, 34, 14);
        g.fillStyle = '#e0f2fe';
        g.fillRect(8, 58, 38, 16);
        g.fillStyle = '#f472b6';
        g.fillRect(14, 82, 36, 18);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }
    const phoneScreenMat = new THREE.MeshStandardMaterial({
        map: createPhoneScreenTex(),
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
        roughness: 0.15,
    });

    function addCartoonEyes(parent, y, z, spacing, eyeR, pupilR, crossEyed = false, eyebrowTilt = 0, sleepy = false) {
        [-1, 1].forEach((side) => {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 12, 10), whiteMat);
            eye.position.set(side * spacing, y, z);
            if (sleepy) eye.scale.set(1, 0.45, 1);
            parent.add(eye);

            const pupil = new THREE.Mesh(new THREE.SphereGeometry(pupilR, 8, 8), blackMat);
            const crossOff = crossEyed ? -side * (eyeR * 0.22) : 0;
            pupil.position.set(side * spacing + crossOff, y, z + eyeR * 0.72);
            parent.add(pupil);

            const glint = new THREE.Mesh(new THREE.SphereGeometry(pupilR * 0.36, 6, 6), whiteMat);
            glint.position.set(side * spacing + crossOff + 0.02, y + 0.03, z + eyeR * 0.98);
            parent.add(glint);

            if (eyebrowTilt !== 0 || sleepy) {
                const brow = new THREE.Mesh(new THREE.BoxGeometry(eyeR * 2.1, 0.055, 0.06), blackMat);
                brow.position.set(side * spacing, y + eyeR * (sleepy ? 0.65 : 1.15), z + eyeR * 0.45);
                brow.rotation.z = side * eyebrowTilt;
                parent.add(brow);
            }
        });
    }

    // Articulated Arm pivoted at shoulder (0,0,0) -> hangs downward along -Y
    function createArticulatedArm(sleeveMat, length = 0.34) {
        const pivot = new THREE.Group();
        const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, length * 0.55, 6, 8), sleeveMat);
        sleeve.position.y = -length * 0.32;
        sleeve.castShadow = true;
        pivot.add(sleeve);

        const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, length * 0.38, 6, 8), skinMat);
        forearm.position.y = -length * 0.72;
        pivot.add(forearm);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
        hand.position.y = -length * 0.96;
        hand.castShadow = true;
        pivot.add(hand);
        pivot.userData.handTip = hand;
        return pivot;
    }

    // Articulated Leg pivoted at hip (0,0,0) -> hangs downward along -Y with chunky cartoon sneaker!
    function createArticulatedLeg(pantsMat, shoeMat, length = 0.34) {
        const pivot = new THREE.Group();
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, length * 0.65, 6, 8), pantsMat);
        leg.position.y = -length * 0.44;
        leg.castShadow = true;
        pivot.add(leg);

        const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), shoeMat);
        shoe.scale.set(0.9, 0.62, 1.48);
        shoe.position.set(0, -length * 0.9, 0.06);
        shoe.castShadow = true;
        pivot.add(shoe);
        return pivot;
    }

    function buildComedicCharacter(archetype, teamCol) {
        const g = new THREE.Group();
        const mainMat = new THREE.MeshStandardMaterial({ color: teamCol.main, roughness: 0.24, metalness: 0.05 });
        const darkMat = new THREE.MeshStandardMaterial({ color: teamCol.dark, roughness: 0.38 });
        const lightMat = new THREE.MeshStandardMaterial({ color: teamCol.light, roughness: 0.28 });

        const rig = new THREE.Group();
        g.add(rig);

        // Shared hip height = 0.38 so legs touch ground cleanly at y = 0.02!
        const leftLeg = createArticulatedLeg(darkMat, archetype === 0 ? lightMat : blackMat, 0.36);
        leftLeg.position.set(-0.14, 0.38, 0);
        rig.add(leftLeg);

        const rightLeg = createArticulatedLeg(darkMat, archetype === 0 ? lightMat : blackMat, 0.36);
        rightLeg.position.set(0.14, 0.38, 0);
        rig.add(rightLeg);

        const torso = new THREE.Group();
        torso.position.y = 0.38;
        rig.add(torso);

        const head = new THREE.Group();
        torso.add(head);

        const leftArm = createArticulatedArm(mainMat, 0.36);
        const rightArm = createArticulatedArm(mainMat, 0.36);
        torso.add(leftArm);
        torso.add(rightArm);

        const baseProps = [];
        const zzzSprites = [];
        let phoneGroup = null;
        const dumbbells = [];

        if (archetype === 0) {
            // ARCHETYPE 0: "الكسول النائم" — Chubby Sleepy Pajama Guy with Pillow & Floating Zzz!
            const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), mainMat);
            belly.scale.set(1.06, 1.08, 0.96);
            belly.position.y = 0.28;
            belly.castShadow = true;
            torso.add(belly);

            const belt = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 8, 18), lightMat);
            belt.rotation.x = Math.PI / 2;
            belt.position.y = 0.16;
            torso.add(belt);

            leftArm.position.set(-0.34, 0.44, 0);
            rightArm.position.set(0.34, 0.44, 0);

            head.position.y = 0.68;
            const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), skinMat);
            skull.castShadow = true;
            head.add(skull);

            addCartoonEyes(head, 0.04, 0.21, 0.1, 0.075, 0.036, false, -0.15, true);
            // Cute open snoring "O" mouth
            const snoreMouth = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), blackMat);
            snoreMouth.scale.set(0.9, 1.25, 0.5);
            snoreMouth.position.set(0, -0.1, 0.23);
            head.add(snoreMouth);

            // Cozy droopy sleeping nightcap with golden pom-pom!
            const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 12), mainMat);
            cap.position.set(-0.08, 0.34, -0.06);
            cap.rotation.z = 0.42;
            cap.rotation.x = -0.25;
            cap.castShadow = true;
            head.add(cap);
            const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
            pom.position.set(-0.24, 0.56, -0.18);
            head.add(pom);

            // Base-only Prop: Fluffy White Pillow on the pedestal!
            const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.44), whiteMat);
            pillow.position.set(0, 0.12, -0.36);
            pillow.castShadow = true;
            g.add(pillow);
            baseProps.push(pillow);

            // 3 Floating animated 'Z' sprites when sleeping in base!
            for (let i = 0; i < 3; i++) {
                const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: zzzTex, transparent: true, opacity: 0.9 }));
                sp.scale.set(0.24 + i * 0.05, 0.24 + i * 0.05, 1);
                sp.position.set(0.15, 0.75 + i * 0.25, -0.2);
                g.add(sp);
                zzzSprites.push(sp);
                baseProps.push(sp);
            }
        } else if (archetype === 1) {
            // ARCHETYPE 1: "مدمن الهاتف" — Nerdy Glasses Smartphone Addict holding glowing phone!
            const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.56, 14), mainMat);
            jacket.position.y = 0.28;
            jacket.castShadow = true;
            torso.add(jacket);

            const bow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.06), goldMat);
            bow.position.set(0, 0.5, 0.22);
            torso.add(bow);

            leftArm.position.set(-0.27, 0.48, 0.02);
            rightArm.position.set(0.27, 0.48, 0.02);

            head.position.y = 0.72;
            const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), skinMat);
            skull.castShadow = true;
            head.add(skull);

            addCartoonEyes(head, 0.04, 0.2, 0.095, 0.078, 0.036, false, 0.12, false);
            // Oversized round geek glasses
            [-1, 1].forEach((s) => {
                const frame = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.02, 8, 16), blackMat);
                frame.position.set(s * 0.1, 0.04, 0.23);
                head.add(frame);
            });
            const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.03), blackMat);
            bridge.position.set(0, 0.04, 0.23);
            head.add(bridge);

            // Buck tooth smile
            const smile = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.05), blackMat);
            smile.position.set(0, -0.1, 0.22);
            head.add(smile);
            const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.06), whiteMat);
            tooth.position.set(0, -0.1, 0.23);
            head.add(tooth);

            // Cute backwards baseball cap in team color
            const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), darkMat);
            capTop.position.y = 0.06;
            head.add(capTop);
            const brim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.22), mainMat);
            brim.position.set(0, 0.14, -0.22);
            head.add(brim);

            // Glowing 3D Smartphone attached in front of hands!
            phoneGroup = new THREE.Group();
            const pCase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.035), blackMat);
            phoneGroup.add(pCase);
            const pScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.25), phoneScreenMat);
            pScreen.position.z = -0.02;
            pScreen.rotation.y = Math.PI;
            phoneGroup.add(pScreen);
            phoneGroup.position.set(0, 0.34, 0.42);
            phoneGroup.rotation.x = -0.45;
            torso.add(phoneGroup);
        } else if (archetype === 2) {
            // ARCHETYPE 2: "المسترخي الجالس" — Cool Mustachioed Boss Sitting on Stool Swinging Legs!
            const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.54, 14), mainMat);
            coat.position.y = 0.27;
            coat.castShadow = true;
            torso.add(coat);

            const cape = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.05), darkMat);
            cape.position.set(0, 0.28, -0.25);
            cape.rotation.x = 0.18;
            torso.add(cape);

            leftArm.position.set(-0.31, 0.46, 0);
            rightArm.position.set(0.31, 0.46, 0);

            head.position.y = 0.7;
            const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), skinMat);
            skull.castShadow = true;
            head.add(skull);

            // Cool Oversized Black Sunglasses!
            [-1, 1].forEach((s) => {
                const lens = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.07), blackMat);
                lens.position.set(s * 0.1, 0.04, 0.22);
                head.add(lens);
            });
            const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.07), goldMat);
            bar.position.set(0, 0.06, 0.22);
            head.add(bar);

            // Big Handlebar Mustache!
            [-1, 1].forEach((s) => {
                const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.16, 6, 8), blackMat);
                stache.position.set(s * 0.11, -0.08, 0.24);
                stache.rotation.z = s * 1.15;
                head.add(stache);
            });

            // Tilted Golden Mini-Crown
            const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.16, 7), goldMat);
            cr.position.set(0.04, 0.28, 0);
            cr.rotation.z = -0.2;
            head.add(cr);

            // Base-only Prop: Cute Wooden Stool he sits on while waiting!
            const stool = new THREE.Group();
            const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.08, 12), woodLightMat);
            seat.position.y = 0.24;
            seat.castShadow = true;
            stool.add(seat);
            [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([lx, lz]) => {
                const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 6), woodMat);
                sl.position.set(lx, 0.12, lz);
                stool.add(sl);
            });
            stool.position.set(0, 0.02, -0.08);
            g.add(stool);
            baseProps.push(stool);
        } else {
            // ARCHETYPE 3: "الرياضي المتحمس" — Hyper Gym Bro doing Squats & Dumbbell Workouts!
            const jersey = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.26, 8, 14), mainMat);
            jersey.position.y = 0.3;
            jersey.castShadow = true;
            torso.add(jersey);

            // Sport stripe across chest
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.44), whiteMat);
            stripe.position.y = 0.32;
            torso.add(stripe);

            leftArm.position.set(-0.29, 0.48, 0);
            rightArm.position.set(0.29, 0.48, 0);

            head.position.y = 0.72;
            const skull = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), skinMat);
            skull.castShadow = true;
            head.add(skull);

            addCartoonEyes(head, 0.05, 0.2, 0.095, 0.082, 0.044, false, 0.22, false);
            const laugh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), blackMat);
            laugh.scale.set(1.25, 0.85, 0.55);
            laugh.position.set(0, -0.09, 0.22);
            head.add(laugh);
            const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), tongueMat);
            tongue.scale.set(1, 0.65, 1.3);
            tongue.position.set(0.03, -0.12, 0.25);
            head.add(tongue);

            // Sport sweatband + back ribbons + spiky hair!
            const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 18), darkMat);
            band.rotation.x = Math.PI / 2;
            band.position.y = 0.14;
            head.add(band);
            [-0.07, 0.07].forEach((ox) => {
                const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.3), darkMat);
                tail.position.set(ox, 0.12, -0.32);
                tail.rotation.x = -0.35;
                head.add(tail);
            });
            [-0.1, 0, 0.1].forEach((sx, i) => {
                const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6), blackMat);
                spike.position.set(sx, 0.28 + (i === 1 ? 0.04 : 0), 0);
                spike.rotation.z = -sx * 1.4;
                head.add(spike);
            });

            // Mini Gym Dumbbells in both hands when working out in base!
            [leftArm, rightArm].forEach((arm) => {
                const db = new THREE.Group();
                const barM = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), stoneMat);
                barM.rotation.z = Math.PI / 2;
                db.add(barM);
                [-0.12, 0.12].forEach((wx) => {
                    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), goldMat);
                    w.rotation.z = Math.PI / 2;
                    w.position.x = wx;
                    db.add(w);
                });
                db.position.set(0, -0.36, 0.04);
                arm.add(db);
                dumbbells.push(db);
                baseProps.push(db);
            });
        }

        // Compact Team-Color Ground Ring
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.34, 0.045, 8, 22),
            new THREE.MeshStandardMaterial({ color: teamCol.main, emissive: teamCol.main, emissiveIntensity: 0.35 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.03;
        g.add(ring);

        // Golden Pulsing Selection Ring (visible ONLY when movable on your turn!)
        const selRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.48, 0.065, 8, 24),
            new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 })
        );
        selRing.rotation.x = Math.PI / 2;
        selRing.position.y = 0.07;
        selRing.visible = false;
        g.add(selRing);

        g.userData.selRing = selRing;
        g.userData.rig = { rig, torso, head, leftArm, rightArm, leftLeg, rightLeg, baseProps, zzzSprites, phoneGroup, dumbbells };
        return g;
    }

    // Spawn ALL 4 DIFFERENT articulated characters for each of the 4 teams (16 total) mapped by [seatIndex][tokenIndex]!
    const charBySeat = [[], [], [], []];

    bases.forEach((b, seatIdx) => {
        const slots = BASE_SLOTS_3D[seatIdx];
        slots.forEach(([px, py, pz], tokenIdx) => {
            const yaw = BASE_YAW[seatIdx];
            const charGroup = buildComedicCharacter(tokenIdx, b.col);
            charGroup.position.set(px, py, pz);
            charGroup.rotation.y = yaw;
            charGroup.scale.setScalar(0.76);
            charGroup.userData.charIdx = characters.length;
            charGroup.userData.seatIndex = seatIdx;
            charGroup.userData.tokenIndex = tokenIdx;
            boardGroup.add(charGroup);
            const ch = {
                group: charGroup,
                selRing: charGroup.userData.selRing,
                rig: charGroup.userData.rig,
                seatIndex: seatIdx,
                tokenIndex: tokenIdx,
                baseX: px,
                baseY: py,
                baseZ: pz,
                baseYaw: yaw,
                targetScale: 0.76,
                inBase: true,
                archetype: tokenIdx,
                phase: seatIdx * 1.3 + tokenIdx * 0.9,
                boingT: 0,
                selectable: false,
                hopAnim: null,
                flyAnim: null,
                whackAnim: null,
            };
            characters.push(ch);
            charBySeat[seatIdx][tokenIdx] = ch;
        });
    });

    // -------------------------------------------------------------------------
    // 7. Precision Comedic Ivory & Gold 3D Die + Parabolic Bounce Physics
    // -------------------------------------------------------------------------
    function makeDieFace(val) {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const g = c.getContext('2d');
        g.fillStyle = '#fff9eb';
        g.fillRect(0, 0, 256, 256);
        g.strokeStyle = '#d99b1a';
        g.lineWidth = 14;
        g.strokeRect(12, 12, 232, 232);
        const pips = {
            1: [[128, 128]],
            2: [[72, 72], [184, 184]],
            3: [[72, 72], [128, 128], [184, 184]],
            4: [[72, 72], [184, 72], [72, 184], [184, 184]],
            5: [[72, 72], [184, 72], [128, 128], [72, 184], [184, 184]],
            6: [[72, 66], [184, 66], [72, 128], [184, 128], [72, 190], [184, 190]],
        }[val];
        pips.forEach(([px, py]) => {
            const rg = g.createRadialGradient(px - 4, py - 4, 2, px, py, 24);
            rg.addColorStop(0, val === 6 ? '#ff6b6b' : '#fde047');
            rg.addColorStop(0.6, val === 6 ? '#dc2626' : '#d99b1a');
            rg.addColorStop(1, val === 6 ? '#7f1d1d' : '#7c4d08');
            g.fillStyle = rg;
            g.beginPath();
            g.arc(px, py, val === 1 ? 30 : 22, 0, Math.PI * 2);
            g.fill();
        });
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }

    const DIE_PAD_X = 1.6;
    const DIE_PAD_Z = 9.0;
    const DIE_REST_Y = 1.155; // Exact flush contact: pad top (0.28 + 0.125 = 0.405) + half cube (0.75)

    // Exact face-up Euler rotations for BoxGeometry material order [+X:1, -X:6, +Y:2, -Y:5, +Z:3, -Z:4]
    const DIE_FACE_QUAT = {
        1: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)),
        2: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0)),
        3: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
        4: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)),
        5: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0)),
        6: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)),
    };

    const diePivot = new THREE.Group();
    diePivot.position.set(DIE_PAD_X, DIE_REST_Y, DIE_PAD_Z);
    islandGroup.add(diePivot);

    const dieMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.5, 1.5),
        [1, 6, 2, 5, 3, 4].map((n) => new THREE.MeshStandardMaterial({ map: makeDieFace(n), roughness: 0.2, metalness: 0.1 }))
    );
    dieMesh.castShadow = true;
    dieMesh.userData.isDie = true;
    dieMesh.quaternion.copy(DIE_FACE_QUAT[6]); // Start showing lucky 6 flat on top!
    diePivot.add(dieMesh);

    const diePad = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.82, 0.25, 16), stoneMat);
    diePad.position.set(DIE_PAD_X, 0.28, DIE_PAD_Z);
    diePad.receiveShadow = true;
    islandGroup.add(diePad);

    const diePadRing = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.07, 8, 24), goldMat);
    diePadRing.rotation.x = Math.PI / 2;
    diePadRing.position.set(DIE_PAD_X, 0.41, DIE_PAD_Z);
    islandGroup.add(diePadRing);

    // Dynamic ground impact ring under the die
    const dieShadowRing = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 1.05, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    dieShadowRing.rotation.x = -Math.PI / 2;
    dieShadowRing.position.set(DIE_PAD_X, 0.425, DIE_PAD_Z);
    islandGroup.add(dieShadowRing);

    // Reusable cartoon spark/star burst particles for comedic die impacts!
    const dieSparks = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.16, 0);
    for (let i = 0; i < 12; i++) {
        const sm = new THREE.Mesh(
            sparkGeo,
            new THREE.MeshStandardMaterial({
                color: i % 2 === 0 ? 0xfde047 : 0xff758f,
                emissive: i % 2 === 0 ? 0xf59e0b : 0xe11d48,
                emissiveIntensity: 0.7,
                roughness: 0.2,
            })
        );
        sm.visible = false;
        islandGroup.add(sm);
        dieSparks.push({ mesh: sm, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5 });
    }

    function spawnDieBurst(count = 8, power = 1.0, atX = DIE_PAD_X, atY = 0.65, atZ = DIE_PAD_Z) {
        let spawned = 0;
        for (const sp of dieSparks) {
            if (spawned >= count) break;
            const ang = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
            const spd = (2.2 + Math.random() * 2.0) * power;
            sp.mesh.position.set(atX, atY, atZ);
            sp.vx = Math.cos(ang) * spd;
            sp.vy = (2.8 + Math.random() * 2.4) * power;
            sp.vz = Math.sin(ang) * spd;
            sp.life = 0.55 + Math.random() * 0.2;
            sp.maxLife = sp.life;
            sp.mesh.visible = true;
            spawned++;
        }
    }

    function showDieToast(msgOrVal) {
        const toast = document.getElementById('l3dDieToast');
        if (!toast) return;
        const jokes = {
            1: '🎲 1 — حظّ متواضع جداً! 😅',
            2: '🎲 2 — خطوتان بخجل 🐢',
            3: '🎲 3 — لا بأس، نكمل! 😎',
            4: '🎲 4 — ضربة نظيفة! ✨',
            5: '🎲 5 — قريب من السداسية! 🔥',
            6: '🎲 6 — يا سلام! سداسية ملكية! 🎉👑',
        };
        toast.textContent = typeof msgOrVal === 'number' ? (jokes[msgOrVal] || `🎲 ${msgOrVal}`) : String(msgOrVal);
        toast.classList.add('show');
        clearTimeout(toast._tid);
        toast._tid = setTimeout(() => toast.classList.remove('show'), 2500);
    }

    // -------------------------------------------------------------------------
    // 7B. Playable 3D Ludo Match Controller (Rules + Bots + Comedic Animations!)
    // -------------------------------------------------------------------------
    const engine = new Ludo3DEngine();
    let matchActive = false;
    let isBusy = false; // blocks input while die is flying or characters are hopping/fighting
    let botTimer = null;
    let camShakeT = 0;
    let dieAnim = null;

    // Glowing turn ring around the die pad (changes color to current player's team!)
    const dieTurnGlowMat = new THREE.MeshStandardMaterial({
        color: TEAM_COLORS.red.main,
        emissive: TEAM_COLORS.red.main,
        emissiveIntensity: 0.9,
        roughness: 0.2,
    });
    const dieTurnRing = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.085, 10, 32), dieTurnGlowMat);
    dieTurnRing.rotation.x = Math.PI / 2;
    dieTurnRing.position.set(DIE_PAD_X, 0.42, DIE_PAD_Z);
    islandGroup.add(dieTurnRing);

    const COLOR_CSS = {
        red:    '#ef233c',
        green:  '#16c172',
        yellow: '#fbbf24',
        blue:   '#2563eb',
    };

    function clearBotTimer() {
        if (botTimer) {
            clearTimeout(botTimer);
            botTimer = null;
        }
    }

    function setSelectableTokens(seatIndex, validIndices) {
        characters.forEach((ch) => {
            const ok = matchActive && ch.seatIndex === seatIndex && validIndices.includes(ch.tokenIndex);
            ch.selectable = ok;
            if (ch.selRing) ch.selRing.visible = ok;
        });
    }

    // Arrange 1, 2, 3-4, or 5+ characters sharing ONE tile cleanly with proportional auto-scaling!
    function refreshBoardLayout(skipChar = null) {
        if (!matchActive) return;
        const activeSeats = new Set(engine.players.map((p) => p.seatIndex));
        characters.forEach((ch) => {
            ch.group.visible = activeSeats.has(ch.seatIndex);
        });

        // Group tokens by logical position on main track / home lane
        const buckets = new Map();
        for (const p of engine.players) {
            for (const tk of p.tokens) {
                const key = tk.position === -1
                    ? `base_${p.seatIndex}_${tk.tokenIndex}`
                    : tk.position >= 100
                        ? `home_${p.seatIndex}_${tk.position}`
                        : `track_${tk.position}`;
                if (!buckets.has(key)) buckets.set(key, []);
                buckets.get(key).push({ seatIndex: p.seatIndex, tokenIndex: tk.tokenIndex, pos: tk.position });
            }
        }

        const grid2 = [[-0.22, -0.14], [0.22, 0.14]];
        const grid4 = [[-0.23, -0.23], [0.23, -0.23], [-0.23, 0.23], [0.23, 0.23]];

        buckets.forEach((list) => {
            const count = list.length;
            list.forEach((item, idx) => {
                const ch = charBySeat[item.seatIndex][item.tokenIndex];
                if (!ch || ch === skipChar || ch.hopAnim || ch.flyAnim) return;
                const base = positionToWorld3D(item.seatIndex, item.tokenIndex, item.pos);
                const isInBase = item.pos === -1;
                ch.inBase = isInBase;
                if (ch.rig && ch.rig.baseProps) {
                    ch.rig.baseProps.forEach((bp) => { bp.visible = isInBase; });
                }

                let ox = 0, oz = 0;
                let sc = isInBase ? 0.76 : 0.60;
                if (!isInBase && item.pos < 105 && count > 1) {
                    if (count === 2) {
                        [ox, oz] = grid2[idx];
                        sc = 0.47;
                    } else if (count <= 4) {
                        [ox, oz] = grid4[idx];
                        sc = 0.39;
                    } else {
                        // 5+ tokens on the same square -> clean circular ring!
                        const ang = (idx / count) * Math.PI * 2;
                        ox = Math.cos(ang) * 0.28;
                        oz = Math.sin(ang) * 0.28;
                        sc = 0.33;
                    }
                } else if (item.pos === 105) {
                    sc = 0.48;
                }

                ch.targetScale = sc;
                ch.baseX = base.x + ox;
                ch.baseY = base.y;
                ch.baseZ = base.z + oz;
                if (isInBase) {
                    ch.baseYaw = BASE_YAW[item.seatIndex];
                }
                if (skipChar === 'IMMEDIATE') {
                    ch.curScale = sc;
                    ch.group.position.set(ch.baseX, ch.baseY, ch.baseZ);
                    ch.group.scale.setScalar(sc);
                    if (isInBase) ch.group.rotation.y = ch.baseYaw;
                }
            });
        });
    }

    function updateMatchHUD() {
        const playersEl = document.getElementById('l3dPlayersHud');
        const rollBtn = document.getElementById('l3dRollBtn');
        const turnBadge = document.getElementById('l3dTurnBadge');
        if (!matchActive) {
            if (playersEl) playersEl.innerHTML = '';
            if (turnBadge) turnBadge.textContent = 'وضع المعاينة الحرة';
            return;
        }

        const cur = engine.getCurrentPlayer();
        const colHex = TEAM_COLORS[cur.color].main;
        dieTurnGlowMat.color.setHex(colHex);
        dieTurnGlowMat.emissive.setHex(colHex);

        if (playersEl) {
            playersEl.innerHTML = engine.players.map((p) => {
                const pct = engine.getPlayerProgressPct(p.playerIndex);
                const isCur = engine.winner === null && p.playerIndex === engine.currentPlayer;
                const css = COLOR_CSS[p.color] || '#fbbf24';
                return `
                    <div class="l3d-pcard ${isCur ? 'active' : ''}" style="--pcol:${css}">
                        <div class="l3d-pcard-top">
                            <span class="l3d-pdot"></span>
                            <span class="l3d-pname">${p.name}</span>
                            <span class="l3d-ppct">${pct}%</span>
                        </div>
                        <div class="l3d-pbar"><div class="l3d-pbar-fill" style="width:${pct}%"></div></div>
                        <div class="l3d-pmeta">
                            <span>🥊 ${p.captures}</span>
                            <span>💀 ${p.capturedCount}</span>
                            <span>🎲6: ${p.sixes}</span>
                        </div>
                    </div>
                `;
            }).join('');
        }

        if (turnBadge) {
            if (engine.winner !== null) {
                turnBadge.textContent = `👑 الفائز: ${engine.players[engine.winner].name}`;
            } else if (engine.pendingCapture) {
                turnBadge.textContent = `🥊 اختر: هل تضرب الخصم؟`;
            } else if (engine.diceValue) {
                turnBadge.textContent = `دور ${cur.name} — اختر شخصية للتحريك (${engine.diceValue})`;
            } else {
                turnBadge.textContent = cur.isBot ? `🤖 دور ${cur.name}...` : `🎲 دورك الآن (${cur.name})!`;
            }
            turnBadge.style.borderColor = COLOR_CSS[cur.color];
        }

        if (rollBtn) {
            const canHumanRoll = matchActive && engine.winner === null && !isBusy && !engine.pendingCapture && !engine.diceValue && !cur.isBot;
            rollBtn.disabled = !canHumanRoll;
            rollBtn.style.background = canHumanRoll
                ? `linear-gradient(135deg, ${COLOR_CSS[cur.color]}, #1e293b)`
                : '';
            rollBtn.style.color = canHumanRoll ? '#ffffff' : '';
            rollBtn.innerHTML = engine.diceValue
                ? `<i class="fas fa-dice"></i> النرد: ${engine.diceValue}`
                : `<i class="fas fa-dice"></i> رمي النرد`;
        }
    }

    function showCapturePrompt(pc) {
        const box = document.getElementById('l3dCapturePrompt');
        const txt = document.getElementById('l3dCaptureText');
        if (!box) return;
        const count = pc.enemies.length;
        const names = [...new Set(pc.enemies.map((e) => e.name))].join(' و ');
        if (txt) {
            txt.textContent = count > 1
                ? `وجدت ${count} شخصيات لـ ${names} في نفس الخانة! هل تريد تدميرهم معاً؟`
                : `وجدت شخصية ${names} في طريقك! هل تريد ضربها وقذفها للقاعدة؟`;
        }
        box.classList.add('show');
    }

    function hideCapturePrompt() {
        document.getElementById('l3dCapturePrompt')?.classList.remove('show');
    }

    function showVictoryOverlay(winnerIdx) {
        const ov = document.getElementById('l3dVictoryOverlay');
        const title = document.getElementById('l3dVictoryTitle');
        const sub = document.getElementById('l3dVictorySub');
        if (!ov) return;
        const w = engine.players[winnerIdx];
        if (title) title.textContent = `👑 فاز ${w.name}!`;
        if (sub) sub.textContent = `القتلات: ${w.captures} · مرات 6: ${w.sixes} · التقدم: 100%`;
        ov.classList.add('show');
        playVictoryFanfare();
        vfx.spawnBurst(0, 2.2, 0, 'confetti', 36, 1.3);
        vfx.spawnShockwave(0, 0.85, 0, 0xfde047, 5.5, 0.9, true);
        vfx.spawnCallout(0, 3.2, 0, '👑 WINNER!', '#d97706', 1.8);
        // Make winning team jump in celebration!
        charBySeat[w.seatIndex].forEach((ch, i) => {
            setTimeout(() => { ch.boingT = 1.0; }, i * 110);
        });
    }

    function scheduleNextTurn() {
        clearBotTimer();
        updateMatchHUD();
        if (!matchActive || engine.winner !== null) return;
        const cur = engine.getCurrentPlayer();
        if (cur.isBot && !isBusy && !engine.pendingCapture) {
            botTimer = setTimeout(() => {
                if (matchActive && engine.getCurrentPlayer().isBot && !isBusy) {
                    triggerRollDice(true);
                }
            }, 560);
        }
    }

    // Animate a character hopping tile-by-tile along moveResult.path with their signature hop!
    function animateTokenMove(moveResult, onDone) {
        const ch = charBySeat[moveResult.seatIndex][moveResult.tokenIndex];
        const waypoints = moveResult.path.map((pos) => positionToWorld3D(moveResult.seatIndex, moveResult.tokenIndex, pos));
        if (!ch || !waypoints.length) {
            onDone();
            return;
        }
        // Wake up / stand up when leaving home base!
        ch.inBase = false;
        ch.targetScale = 0.60;
        if (ch.rig && ch.rig.baseProps) {
            ch.rig.baseProps.forEach((bp) => { bp.visible = false; });
        }
        ch.hopAnim = {
            waypoints,
            stepIdx: 0,
            t: 0,
            stepDur: moveResult.fromPos === -1 ? 0.46 : 0.34,
            fromX: ch.group.position.x,
            fromY: ch.group.position.y,
            fromZ: ch.group.position.z,
            onDone,
        };
    }

    // Impact shockwave ring + comic reaction sprites for Boyka cinematic!
    function createComicSpriteTex(emoji, bgHex) {
        const c = document.createElement('canvas');
        c.width = 96; c.height = 96;
        const g = c.getContext('2d');
        g.fillStyle = bgHex;
        g.beginPath();
        g.arc(48, 48, 40, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 5;
        g.strokeStyle = '#ffffff';
        g.stroke();
        g.font = 'bold 46px "Segoe UI Emoji", "Apple Color Emoji", Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(emoji, 48, 52);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }
    const laughTex = createComicSpriteTex('😂', 'rgba(250, 204, 21, 0.92)');
    const angerTex = createComicSpriteTex('💢', 'rgba(239, 35, 60, 0.95)');

    const cineSprites = [];
    for (let i = 0; i < 4; i++) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: laughTex, transparent: true, opacity: 1 }));
        sp.scale.set(0.52, 0.52, 1);
        sp.visible = false;
        boardGroup.add(sp);
        cineSprites.push(sp);
    }

    const punchRingMat = new THREE.MeshBasicMaterial({
        color: 0xff4d6d,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
    });
    const punchRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.42, 24), punchRingMat);
    punchRing.visible = false;
    boardGroup.add(punchRing);
    let punchRingT = 0;

    // Active camera-follow target during victim flight & base aftermath
    let cineFollow = null;
    function setCinematicBars(active) {
        document.getElementById('l3dCineTop')?.classList.toggle('active', active);
        document.getElementById('l3dCineBottom')?.classList.toggle('active', active);
    }

    // Automatic Boyka-Style Martial Arts Cinematic Knockout -> Camera Tracking -> Teammates Laugh -> Dust Off & Swear Revenge!
    function animateCaptureResolution(res, onDone) {
        if (!res || !res.captured.length) {
            showDieToast('🕊️ يا للرحمة! تركتهم بسلام!');
            onDone();
            return;
        }
        const attackerCh = charBySeat[res.attacker.attackerSeat][res.attacker.attackerTokenIndex];
        const firstVictimCap = res.captured[0];
        const firstVictim = charBySeat[firstVictimCap.seatIndex][firstVictimCap.tokenIndex];
        const tileWorld = positionToWorld3D(res.attacker.attackerSeat, res.attacker.attackerTokenIndex, res.attacker.targetPos);

        // Save current camera so we smoothly return after the full movie scene!
        const savedCamPos = camera.position.clone();
        const savedCamTgt = controls.target.clone();
        autoOrbit = false;
        zoomAnim = null;
        cineFollow = null;
        setCinematicBars(true);

        // Compute clean face-to-face duel positions right on the combat tile
        const punchDirX = firstVictim ? (firstVictim.group.position.x - (attackerCh ? attackerCh.group.position.x : tileWorld.x)) : 1;
        const punchDirZ = firstVictim ? (firstVictim.group.position.z - (attackerCh ? attackerCh.group.position.z : tileWorld.z)) : 0;
        const dist = Math.hypot(punchDirX, punchDirZ);
        const nx = dist > 0.05 ? punchDirX / dist : 0.85;
        const nz = dist > 0.05 ? punchDirZ / dist : 0.52;

        const duelAttX = tileWorld.x - nx * 0.30;
        const duelAttZ = tileWorld.z - nz * 0.30;
        const duelVicX = tileWorld.x + nx * 0.30;
        const duelVicZ = tileWorld.z + nz * 0.30;
        const attYaw = Math.atan2(nx, nz);
        const vicYaw = Math.atan2(-nx, -nz);

        if (attackerCh) {
            attackerCh.baseX = duelAttX;
            attackerCh.baseZ = duelAttZ;
            attackerCh.baseYaw = attYaw;
            attackerCh.group.position.set(duelAttX, tileWorld.y, duelAttZ);
            attackerCh.group.rotation.y = attYaw;
        }
        res.captured.forEach((cap, idx) => {
            const vCh = charBySeat[cap.seatIndex][cap.tokenIndex];
            if (vCh) {
                const spread = idx === 0 ? 0 : (idx % 2 === 1 ? 0.22 : -0.22);
                vCh.group.position.set(duelVicX - nz * spread, tileWorld.y, duelVicZ + nx * spread);
                vCh.group.rotation.y = vicYaw;
            }
        });

        // Low dramatic Boyka action-movie close-up angle!
        const sideX = -nz;
        const sideZ = nx;
        const worldTileY = boardGroup.position.y + tileWorld.y;
        const cineTgt = new THREE.Vector3(tileWorld.x, worldTileY + 0.52, tileWorld.z);
        const cinePos = new THREE.Vector3(
            tileWorld.x + sideX * 3.6 + nx * 0.65,
            worldTileY + 2.05,
            tileWorld.z + sideZ * 3.6 + nz * 0.65
        );

        camLerp = {
            t: 0,
            speed: 1.45,
            fromPos: camera.position.clone(),
            toPos: cinePos,
            fromTgt: controls.target.clone(),
            toTgt: cineTgt,
        };

        showDieToast(
            res.captured.length > 1
                ? `🥋 ضربة بويكا القاضية! ركلة طائرة تطيّر ${res.captured.length} خصوم! 💥`
                : `🥋 ضربة بويكا القاضية على ${firstVictimCap.name}! 💥`
        );

        const finishMovie = () => {
            cineFollow = null;
            cineSprites.forEach((sp) => { sp.visible = false; });
            setCinematicBars(false);
            camLerp = {
                t: 0,
                speed: 1.45,
                fromPos: camera.position.clone(),
                toPos: savedCamPos,
                fromTgt: controls.target.clone(),
                toTgt: savedCamTgt,
            };
            setTimeout(() => onDone(), 760);
        };

        const startBaseAftermath = () => {
            if (!firstVictim) {
                finishMovie();
                return;
            }
            const homePos = positionToWorld3D(firstVictimCap.seatIndex, firstVictimCap.tokenIndex, -1);
            const victimHomeY = boardGroup.position.y + homePos.y;

            // Find teammates still hanging out in the same home base so they laugh at him!
            const laughingMates = charBySeat[firstVictimCap.seatIndex].filter(
                (m) => m && m !== firstVictim && m.group.visible && m.inBase && !m.flyAnim && !m.hopAnim
            );

            // Frame the victim's home base nicely so we see him + his laughing teammates!
            const baseCenter = bases[firstVictimCap.seatIndex];
            const lookX = laughingMates.length > 0 ? (homePos.x * 0.65 + baseCenter.cx * 0.35) : homePos.x;
            const lookZ = laughingMates.length > 0 ? (homePos.z * 0.65 + baseCenter.cz * 0.35) : homePos.z;
            const outDirX = baseCenter.cx < 0 ? 1 : -1;
            const outDirZ = baseCenter.cz < 0 ? 1 : -1;
            cineFollow = null;
            camLerp = {
                t: 0,
                speed: 1.65,
                fromPos: camera.position.clone(),
                toPos: new THREE.Vector3(lookX + outDirX * 3.8, victimHomeY + 2.8, lookZ + outDirZ * 3.8),
                fromTgt: controls.target.clone(),
                toTgt: new THREE.Vector3(lookX, victimHomeY + 0.55, lookZ),
            };

            // Dust puff on hard crash landing!
            sfx.playCrashThud();
            vfx.spawnBurst(homePos.x, homePos.y + 0.15, homePos.z, 'dust', 10, 1.15);
            vfx.spawnShockwave(homePos.x, homePos.y + 0.06, homePos.z, 0xe2e8f0, 1.6, 0.55, true);
            spawnDieBurst(8, 0.85, homePos.x, homePos.y + 0.3, homePos.z);

            if (laughingMates.length > 0) {
                playCartoonLaugh();
                showDieToast('😂 أصدقاؤه في القاعدة يضحكون عليه بلا رحمة!');
                laughingMates.forEach((mate, i) => {
                    const lx = homePos.x - mate.group.position.x;
                    const lz = homePos.z - mate.group.position.z;
                    mate.laughAnim = {
                        t: 0,
                        dur: 2.85,
                        savedYaw: mate.baseYaw,
                        faceYaw: Math.atan2(lx, lz),
                        sprite: cineSprites[i] || null,
                    };
                    if (mate.rig && mate.rig.baseProps) {
                        mate.rig.baseProps.forEach((bp) => { bp.visible = false; });
                    }
                });
            }

            // Victim recovery choreography (true movie pacing: splat -> stand up -> dust off -> swear revenge!)
            const revSprite = cineSprites[3];
            firstVictim.recoverAnim = {
                t: 0,
                splatDur: laughingMates.length > 0 ? 1.95 : 1.05,
                standDur: 0.80,
                dustDur: 1.35,
                revengeDur: 1.65,
                revengePlayed: false,
                dustPuffed: false,
                revengeYaw: Math.atan2(tileWorld.x - homePos.x, tileWorld.z - homePos.z),
                sprite: revSprite,
                onDone: () => {
                    // Restore laughing teammates back to their original base poses too
                    laughingMates.forEach((mate) => {
                        mate.laughAnim = null;
                        mate.group.rotation.y = mate.baseYaw;
                        if (mate.rig && mate.rig.baseProps) {
                            mate.rig.baseProps.forEach((bp) => { bp.visible = true; });
                        }
                    });
                    finishMovie();
                },
            };
        };

        const triggerLaunch = () => {
            playCaptureSmackAndWhistle();
            camShakeT = 0.48;
            vfx.triggerScreenFlash('rgba(255, 77, 109, 0.36)');
            vfx.spawnShockwave(tileWorld.x + nx * 0.14, tileWorld.y + 0.56, tileWorld.z + nz * 0.14, 0xff4d6d, 2.6, 0.72, false);
            vfx.spawnShockwave(tileWorld.x, tileWorld.y + 0.08, tileWorld.z, 0xfde047, 2.2, 0.65, true);
            vfx.spawnBurst(tileWorld.x + nx * 0.14, tileWorld.y + 0.65, tileWorld.z + nz * 0.14, 'stars', 14, 1.35);
            vfx.spawnCallout(tileWorld.x, tileWorld.y + 1.5, tileWorld.z, '💥 K.O.!', '#ef233c', 1.15);
            punchRing.position.set(tileWorld.x + nx * 0.14, tileWorld.y + 0.56, tileWorld.z + nz * 0.14);
            punchRing.lookAt(camera.position);
            punchRing.scale.setScalar(0.35);
            punchRing.visible = true;
            punchRingT = 0.72;
            spawnDieBurst(12, 1.45, tileWorld.x + nx * 0.14, tileWorld.y + 0.68, tileWorld.z + nz * 0.14);

            // Switch camera to TRACK the flying victim in dramatic slow-mo all the way back to his home base!
            if (firstVictim) {
                camLerp = null;
                cineFollow = {
                    targetChar: firstVictim,
                    offset: new THREE.Vector3(sideX * 4.4, 3.0, sideZ * 4.4),
                };
            }

            let remaining = res.captured.length;
            res.captured.forEach((cap, idx) => {
                const vCh = charBySeat[cap.seatIndex][cap.tokenIndex];
                const homePos = positionToWorld3D(cap.seatIndex, cap.tokenIndex, -1);
                if (!vCh) {
                    remaining--;
                    if (remaining <= 0) startBaseAftermath();
                    return;
                }
                vCh.flyAnim = {
                    t: -idx * 0.08,
                    shakeDur: 0.34,
                    flightDur: 1.65,
                    fromX: vCh.group.position.x,
                    fromY: vCh.group.position.y,
                    fromZ: vCh.group.position.z,
                    toX: homePos.x,
                    toY: homePos.y,
                    toZ: homePos.z,
                    stayFlatOnLand: vCh === firstVictim,
                    onDone: () => {
                        remaining--;
                        if (remaining <= 0) startBaseAftermath();
                    },
                };
            });
        };

        // Start attacker's Boyka Flying Spin-Kick & Knockout Punch right after camera locks in!
        setTimeout(() => {
            sfx.playMartialWhoosh();
            if (attackerCh) {
                attackerCh.whackAnim = {
                    t: 0,
                    windupDur: 0.60,
                    kickDur: 0.55,
                    recoverDur: 0.45,
                    baseX: duelAttX,
                    baseZ: duelAttZ,
                    dirX: nx,
                    dirZ: nz,
                    impacted: false,
                    onImpact: triggerLaunch,
                };
            } else {
                triggerLaunch();
            }
        }, 760);
    }

    function executeTokenMove(tokenIndex) {
        if (!matchActive || isBusy || engine.pendingCapture) return;
        const moveRes = engine.moveToken(tokenIndex);
        if (!moveRes) return;

        isBusy = true;
        setSelectableTokens(-1, []);
        updateMatchHUD();

        animateTokenMove(moveRes, () => {
            refreshBoardLayout();
            if (moveRes.finishedNow) {
                const pos3d = positionToWorld3D(moveRes.seatIndex, moveRes.tokenIndex, 105);
                sfx.playGoalFinish();
                vfx.spawnBurst(pos3d.x, pos3d.y + 0.6, pos3d.z, 'stars', 16, 1.35);
                vfx.spawnShockwave(pos3d.x, pos3d.y + 0.08, pos3d.z, 0xfde047, 2.4, 0.75, true);
                vfx.spawnCallout(pos3d.x, pos3d.y + 1.5, pos3d.z, '🌟 GOAL!', '#d97706', 1.3);
                spawnDieBurst(12, 1.3, pos3d.x, pos3d.y + 0.8, pos3d.z);
                showDieToast('🌟 وصلت الشخصية إلى منصة الهدف! 👑');
            }

            if (moveRes.winner !== null) {
                isBusy = false;
                updateMatchHUD();
                showVictoryOverlay(moveRes.winner);
                return;
            }

            if (moveRes.pendingCapture) {
                const attacker = engine.players[moveRes.playerIndex];
                if (attacker.isBot) {
                    // Smart bots always choose to launch their rival!
                    setTimeout(() => {
                        const capRes = engine.resolveCapture(true);
                        animateCaptureResolution(capRes, () => {
                            isBusy = false;
                            refreshBoardLayout();
                            scheduleNextTurn();
                        });
                    }, 260);
                } else {
                    isBusy = false;
                    updateMatchHUD();
                    showCapturePrompt(engine.pendingCapture);
                }
                return;
            }

            isBusy = false;
            scheduleNextTurn();
        });
    }

    function launchDieVisual(resultVal, onSettled) {
        const yaw = (Math.floor(Math.random() * 4) * Math.PI) / 2 + (Math.random() - 0.5) * 0.45;
        const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
        const targetQuat = yawQ.multiply(DIE_FACE_QUAT[resultVal].clone());

        playDiceWindup();
        dieAnim = {
            phase: 'windup',
            t: 0,
            result: resultVal,
            startQuat: dieMesh.quaternion.clone(),
            targetQuat,
            spinAxis: new THREE.Vector3(0.7 + Math.random() * 0.5, 0.4 + Math.random() * 0.5, 0.5 + Math.random() * 0.5).normalize(),
            hopOffX: (Math.random() - 0.5) * 0.55,
            hopOffZ: (Math.random() - 0.5) * 0.55,
            bounced1: false,
            bounced2: false,
            onSettled,
        };
    }

    function triggerRollDice(isFromBot = false) {
        if (!matchActive) {
            // Free preview mode: just roll the comedic die!
            const v = 1 + Math.floor(Math.random() * 6);
            launchDieVisual(v, null);
            return;
        }
        if (isBusy || engine.winner !== null || engine.pendingCapture || engine.diceValue) return;
        const cur = engine.getCurrentPlayer();
        if (cur.isBot && !isFromBot) return;

        isBusy = true;
        updateMatchHUD();
        const rollRes = engine.rollDice();
        if (!rollRes) {
            isBusy = false;
            return;
        }

        launchDieVisual(rollRes.dice, () => {
            if (rollRes.validMoves.length === 0) {
                if (rollRes.rerollSix) {
                    showDieToast('🎲 6 لا تكفي للوصول للهدف — لك رمية إضافية! 🔁');
                } else {
                    showDieToast(`🎲 ${rollRes.dice} — لا توجد حركة متاحة!`);
                }
                isBusy = false;
                scheduleNextTurn();
                return;
            }

            if (cur.isBot) {
                isBusy = false;
                updateMatchHUD();
                const chosen = engine.chooseBotMove(cur.playerIndex, rollRes.dice);
                botTimer = setTimeout(() => {
                    if (matchActive) executeTokenMove(chosen);
                }, 360);
            } else {
                isBusy = false;
                setSelectableTokens(cur.seatIndex, rollRes.validMoves);
                updateMatchHUD();
                // Auto-move smoothly if there is only 1 valid piece so gameplay stays snappy!
                if (rollRes.validMoves.length === 1) {
                    const onlyIdx = rollRes.validMoves[0];
                    setTimeout(() => {
                        if (matchActive && !isBusy && engine.diceValue === rollRes.dice && engine.currentPlayer === cur.playerIndex) {
                            executeTokenMove(onlyIdx);
                        }
                    }, 340);
                }
            }
        });
    }

    window.rollPreviewDie3D = function () {
        triggerRollDice(false);
    };

    window.decideLudo3DCapture = function (shouldCapture) {
        if (!matchActive || !engine.pendingCapture || isBusy) return;
        hideCapturePrompt();
        isBusy = true;
        const capRes = engine.resolveCapture(Boolean(shouldCapture));
        animateCaptureResolution(capRes, () => {
            isBusy = false;
            refreshBoardLayout();
            scheduleNextTurn();
        });
    };

    window.startLudo3DMatch = function (mode = 'vs3bots') {
        clearBotTimer();
        hideCapturePrompt();
        document.getElementById('l3dSetupOverlay')?.classList.remove('show');
        document.getElementById('l3dVictoryOverlay')?.classList.remove('show');

        // Reset any running animations
        dieAnim = null;
        isBusy = false;
        cineFollow = null;
        setCinematicBars(false);
        cineSprites.forEach((sp) => { sp.visible = false; });
        characters.forEach((ch) => {
            ch.hopAnim = null;
            ch.flyAnim = null;
            ch.whackAnim = null;
            ch.recoverAnim = null;
            ch.laughAnim = null;
            ch.boingT = 0;
            ch.selectable = false;
            if (ch.selRing) ch.selRing.visible = false;
        });

        if (mode === 'preview') {
            matchActive = false;
            characters.forEach((ch) => { ch.group.visible = true; });
            updateMatchHUD();
            showDieToast('✨ وضع المعاينة الحرة — اضغط على الشخصيات أو النرد!');
            return;
        }

        let configs;
        if (mode === 'vs1bot') {
            configs = [
                { seatIndex: 0, color: 'red',    name: 'أنت (الأحمر)', isBot: false },
                { seatIndex: 2, color: 'yellow', name: 'بوت الأصفر',   isBot: true },
            ];
        } else if (mode === 'local2') {
            configs = [
                { seatIndex: 0, color: 'red',    name: 'اللاعب 1 (أحمر)', isBot: false },
                { seatIndex: 2, color: 'yellow', name: 'اللاعب 2 (أصفر)', isBot: false },
            ];
        } else if (mode === 'local4') {
            configs = [
                { seatIndex: 0, color: 'red',    name: 'اللاعب 1 (أحمر)',  isBot: false },
                { seatIndex: 1, color: 'green',  name: 'اللاعب 2 (أخضر)',  isBot: false },
                { seatIndex: 2, color: 'yellow', name: 'اللاعب 3 (أصفر)',  isBot: false },
                { seatIndex: 3, color: 'blue',   name: 'اللاعب 4 (أزرق)',  isBot: false },
            ];
        } else {
            configs = [
                { seatIndex: 0, color: 'red',    name: 'أنت (الأحمر)', isBot: false },
                { seatIndex: 1, color: 'green',  name: 'بوت الأخضر',   isBot: true },
                { seatIndex: 2, color: 'yellow', name: 'بوت الأصفر',   isBot: true },
                { seatIndex: 3, color: 'blue',   name: 'بوت الأزرق',   isBot: true },
            ];
        }

        engine.reset(configs);
        matchActive = true;
        refreshBoardLayout('IMMEDIATE');
        updateMatchHUD();
        showDieToast('🎮 بدأت المباراة! دورك لرمي النرد 🎲');
        scheduleNextTurn();
    };

    // Comedy Wave button -> triggers a hilarious wave of jumps across all visible characters!
    window.triggerComedyWave3D = function () {
        characters.filter((c) => c.group.visible).forEach((ch, idx) => {
            setTimeout(() => {
                ch.boingT = 1.0;
                if (idx % 3 === 0) playBoing(0.85 + (idx % 4) * 0.18);
            }, idx * 75);
        });
    };

    // Click 3D Die -> Roll! Click valid character -> Move! Click idle character -> BOING!
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    renderer.domElement.addEventListener('pointerdown', (e) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const dieHits = raycaster.intersectObject(dieMesh, false);
        if (dieHits.length > 0) {
            triggerRollDice(false);
            return;
        }

        const hits = raycaster.intersectObjects(boardGroup.children, true);
        for (const h of hits) {
            let obj = h.object;
            while (obj && obj.userData.charIdx === undefined) obj = obj.parent;
            if (obj && obj.userData.charIdx !== undefined) {
                const ch = characters[obj.userData.charIdx];
                if (!ch || !ch.group.visible) break;
                if (matchActive && ch.selectable && !isBusy) {
                    executeTokenMove(ch.tokenIndex);
                } else if (!ch.hopAnim && !ch.flyAnim) {
                    ch.boingT = 1.0;
                    playBoing(0.85 + ch.archetype * 0.2);
                }
                break;
            }
        }
    });

    // -------------------------------------------------------------------------
    // 8. Waterfalls + Bobbing Comedic Rubber Ducky + Mini Bridge + Clouds!
    // -------------------------------------------------------------------------
    function createWfTex() {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 256;
        const g = c.getContext('2d');
        const gr = g.createLinearGradient(0, 0, 128, 0);
        gr.addColorStop(0, '#0ea5e9'); gr.addColorStop(0.5, '#67e8f9'); gr.addColorStop(1, '#0284c7');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
        g.fillStyle = 'rgba(255,255,255,0.6)';
        for (let i = 0; i < 18; i++) g.fillRect((i * 23) % 116, (i * 37) % 230, 8, 36);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }
    const wfTex = createWfTex();
    const waterMat = new THREE.MeshStandardMaterial({ map: wfTex, color: 0x38bdf8, roughness: 0.16, transparent: true, opacity: 0.92 });
    const mistPuffs = [];

    function addWaterfall(x, z, rotY) {
        const wg = new THREE.Group();
        wg.position.set(x, 0, z);
        wg.rotation.y = rotY;
        const stream = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 3.3), waterMat);
        stream.position.set(0, 0.42, -1.2);
        wg.add(stream);
        const fall = new THREE.Mesh(new THREE.BoxGeometry(2.0, 9.0, 0.36), waterMat);
        fall.position.set(0, -4.1, 0.48);
        wg.add(fall);
        const mMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.62, roughness: 1 });
        for (let i = 0; i < 6; i++) {
            const m = new THREE.Mesh(new THREE.SphereGeometry(0.65 + (i % 3) * 0.25, 10, 8), mMat);
            m.position.set((i - 2.5) * 0.42, -7.9 - (i % 2) * 0.45, 0.85);
            wg.add(m);
            mistPuffs.push({ mesh: m, baseY: m.position.y, phase: i * 1.1 });
        }
        islandGroup.add(wg);
    }
    addWaterfall(-7.4, 10.2, 0);
    addWaterfall(10.2, 6.8, Math.PI / 2);

    // Bobbing Comedic Yellow Rubber Ducky floating in the left stream!
    const ducky = new THREE.Group();
    ducky.position.set(-7.4, 0.66, 8.6);
    ducky.rotation.y = 0.5;
    const duckMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.25 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), duckMat); dBody.scale.set(1, 0.78, 1.25); ducky.add(dBody);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), duckMat); dHead.position.set(0, 0.28, 0.22); ducky.add(dHead);
    const dBeak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), beakMat); dBeak.rotation.x = Math.PI / 2; dBeak.position.set(0, 0.26, 0.45); ducky.add(dBeak);
    islandGroup.add(ducky);

    // Mini Arched Wooden Bridge over the right stream
    const bridge = new THREE.Group();
    bridge.position.set(9.0, 0.66, 6.8);
    for (let i = -3; i <= 3; i++) {
        const pl = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 0.32), woodLightMat);
        pl.position.set(0, Math.cos((i / 3) * 0.9) * 0.35, i * 0.38);
        pl.castShadow = true;
        bridge.add(pl);
    }
    islandGroup.add(bridge);

    // Scenic Outer-Ring & Under-Island Clouds (NEVER block the board or sunset camera!)
    const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.94,
        transparent: true,
        opacity: 0.92,
    });
    const clouds = [];
    function spawnOrbitCloud(radius, angle, y, scale, angularSpeed) {
        const cg = new THREE.Group();
        cg.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
        cg.scale.setScalar(scale);
        [[0, 0, 0, 2.2], [1.9, -0.25, 0.3, 1.65], [-1.8, -0.3, -0.2, 1.75], [0.6, 0.85, -0.3, 1.55]].forEach(([cx, cy, cz, cr]) => {
            const p = new THREE.Mesh(new THREE.SphereGeometry(cr, 14, 12), cloudMat);
            p.position.set(cx, cy, cz);
            cg.add(p);
        });
        scene.add(cg);
        clouds.push({ group: cg, radius, angle, y, angularSpeed });
    }
    // Lower clouds gracefully beneath the floating island spire (y <= -8.5)
    spawnOrbitCloud(26, 0.4, -9.5, 1.55, 0.016);
    spawnOrbitCloud(28, 2.2, -11.0, 1.75, 0.014);
    spawnOrbitCloud(25, 4.1, -8.8, 1.45, 0.018);
    // Distant horizon clouds far outside camera maxDistance (radius >= 48)
    spawnOrbitCloud(52, 0.9, -2.5, 2.1, 0.009);
    spawnOrbitCloud(56, 3.0, -1.0, 2.2, 0.008);
    spawnOrbitCloud(50, 5.1, -3.5, 1.9, 0.01);

    // -------------------------------------------------------------------------
    // 9. Camera Presets, Mood Toggle & 60fps Comedic Animation Loop
    // -------------------------------------------------------------------------
    let autoOrbit = false;
    let camLerp = null;
    controls.addEventListener('start', () => {
        autoOrbit = false;
        camLerp = null;
        zoomAnim = null;
        document.getElementById('l3dTourBtn')?.classList.remove('active');
    });
    const PRESETS = {
        isometric: { pos: [17.5, 16.5, 18.5], target: [0, 1.4, 0.5] },
        closeup:   { pos: [6.2, 5.8, 11.2],   target: [-1.5, 1.8, 2.6] },
        top:       { pos: [0.1, 28.5, 9.0],   target: [0, 0.8, 0] },
    };

    window.setLudo3DCamera = function (preset) {
        if (preset === 'tour') {
            autoOrbit = !autoOrbit;
            return autoOrbit;
        }
        autoOrbit = false;
        const p = PRESETS[preset] || PRESETS.isometric;
        camLerp = {
            t: 0,
            fromPos: camera.position.clone(), toPos: new THREE.Vector3(...p.pos),
            fromTgt: controls.target.clone(), toTgt: new THREE.Vector3(...p.target),
        };
        return false;
    };

    let isSunset = false;
    window.toggleLudo3DMood = function () {
        isSunset = !isSunset;
        skyMat.map = isSunset ? sunsetSkyTex : daySkyTex;
        skyMat.needsUpdate = true;
        scene.fog.color.setHex(isSunset ? 0xe07a5f : 0x88d4ff);
        scene.fog.density = isSunset ? 0.0036 : 0.0052;
        sunLight.color.setHex(isSunset ? 0xffb76b : 0xfff5d6);
        sunLight.intensity = isSunset ? 2.65 : 2.35;
        cloudMat.color.setHex(isSunset ? 0xffcfb3 : 0xffffff);
        cloudMat.opacity = isSunset ? 0.72 : 0.92;
        return isSunset;
    };

    const clock = new THREE.Clock();
    function animate() {
        requestAnimationFrame(animate);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.elapsedTime;

        islandGroup.position.y = Math.sin(t * 0.9) * 0.32;
        windmillBlades.rotation.z -= dt * 1.65;
        ducky.position.y = 0.66 + Math.sin(t * 3.4) * 0.06;
        ducky.rotation.z = Math.sin(t * 2.6) * 0.14;

        crownGroup.rotation.y = t * 0.95;
        crownGroup.position.y = 4.65 + Math.sin(t * 2.2) * 0.14;

        wfTex.offset.y += dt * 1.45;
        mistPuffs.forEach((mp) => {
            mp.mesh.position.y = mp.baseY + Math.sin(t * 2.6 + mp.phase) * 0.32;
        });
        banners.forEach((b, idx) => { b.rotation.y = Math.sin(t * 2.5 + idx) * 0.24; });
        clouds.forEach((cl) => {
            cl.angle += cl.angularSpeed * dt;
            cl.group.position.x = Math.cos(cl.angle) * cl.radius;
            cl.group.position.z = Math.sin(cl.angle) * cl.radius;
            cl.group.position.y = cl.y + Math.sin(t * 0.55 + cl.angle * 2) * 0.45;
        });

        // Articulated Character Animations: Silky-Smooth 60fps Hops, In-Base Comedy & Capture Flight!
        characters.forEach((ch) => {
            if (!ch.group.visible) return;
            if (ch.curScale === undefined) ch.curScale = ch.targetScale || 0.6;
            ch.curScale += ((ch.targetScale || 0.6) - ch.curScale) * Math.min(1, dt * 10);
            const sc = ch.curScale;
            const R = ch.rig;

            if (ch.selRing && ch.selectable) {
                const pulse = 1 + Math.sin(t * 7.5) * 0.16;
                ch.selRing.scale.set(pulse, pulse, 1);
            }

            if (R) {
                R.rig.position.set(0, 0, 0);
                R.rig.rotation.set(0, 0, 0);
                R.torso.rotation.set(0, 0, 0);
                R.head.rotation.set(0, 0, 0);
                R.leftArm.rotation.set(0, 0, 0);
                R.rightArm.rotation.set(0, 0, 0);
                R.leftLeg.rotation.set(0, 0, 0);
                R.rightLeg.rotation.set(0, 0, 0);
            }

            if (ch.flyAnim) {
                const fa = ch.flyAnim;
                fa.t += dt;
                if (fa.t < 0) return;
                if (fa.t < fa.shakeDur) {
                    const sh = fa.t / fa.shakeDur;
                    ch.group.position.set(
                        fa.fromX + Math.sin(sh * 55) * 0.2,
                        fa.fromY + Math.abs(Math.sin(sh * 25)) * 0.2,
                        fa.fromZ + Math.cos(sh * 55) * 0.2
                    );
                    ch.group.scale.set(sc * 1.22, sc * 0.78, sc * 1.22);
                    if (R) {
                        R.leftArm.rotation.z = -2.4;
                        R.rightArm.rotation.z = 2.4;
                    }
                } else {
                    const k = Math.min(1, (fa.t - fa.shakeDur) / fa.flightDur);
                    const arc = 4 * k * (1 - k) * 6.8;
                    ch.group.position.set(
                        fa.fromX + (fa.toX - fa.fromX) * k,
                        fa.fromY + (fa.toY - fa.fromY) * k + arc,
                        fa.fromZ + (fa.toZ - fa.fromZ) * k
                    );
                    ch.group.rotation.x = k * Math.PI * 4;
                    ch.group.rotation.z = k * Math.PI * 3;
                    ch.group.scale.setScalar(sc);
                    if (Math.random() < dt * 18) {
                        vfx.spawnTrailPuff(ch.group.position.x, ch.group.position.y, ch.group.position.z);
                    }
                    if (R) {
                        R.leftArm.rotation.z = -2.6;
                        R.rightArm.rotation.z = 2.6;
                        R.leftLeg.rotation.x = 0.8;
                        R.rightLeg.rotation.x = -0.8;
                    }
                    if (k >= 1) {
                        ch.group.rotation.set(0, BASE_YAW[ch.seatIndex], 0);
                        ch.inBase = true;
                        ch.targetScale = 0.76;
                        ch.curScale = 0.76;
                        if (R && R.baseProps && !fa.stayFlatOnLand) R.baseProps.forEach((bp) => { bp.visible = true; });
                        ch.baseX = fa.toX;
                        ch.baseY = fa.toY;
                        ch.baseZ = fa.toZ;
                        ch.baseYaw = BASE_YAW[ch.seatIndex];
                        ch.group.position.set(ch.baseX, ch.baseY, ch.baseZ);
                        ch.group.scale.setScalar(ch.targetScale);
                        playDiceBounce(0.75);
                        const cb = fa.onDone;
                        ch.flyAnim = null;
                        if (cb) cb();
                    }
                }
                return;
            }

            // Teammates in home base laughing hysterically at the fallen victim!
            if (ch.laughAnim) {
                const la = ch.laughAnim;
                la.t += dt;
                ch.group.scale.setScalar(sc);
                ch.group.position.set(ch.baseX, ch.baseY, ch.baseZ);
                ch.group.rotation.y = lerpAngle(ch.group.rotation.y, la.faceYaw, Math.min(1, dt * 12));
                const chuck = Math.sin(la.t * 16);
                if (R) {
                    R.rig.position.y = Math.abs(chuck) * 0.14;
                    R.torso.rotation.x = -0.22 + chuck * 0.12;
                    R.head.rotation.x = -0.25 + chuck * 0.15;
                    R.leftArm.rotation.set(-0.85, 0.35, -0.45 + chuck * 0.2);
                    R.rightArm.rotation.set(-0.85, -0.35, 0.45 - chuck * 0.2);
                }
                if (la.sprite) {
                    la.sprite.material.map = laughTex;
                    la.sprite.visible = true;
                    la.sprite.position.set(ch.baseX, ch.baseY + 1.38 + Math.abs(chuck) * 0.14, ch.baseZ);
                }
                if (la.t >= la.dur) {
                    if (la.sprite) la.sprite.visible = false;
                    ch.laughAnim = null;
                }
                return;
            }

            // Victim Aftermath: Splat -> Stand Up -> Dust Self Off -> Shake Fist & Swear Revenge -> Return to Original Pose!
            if (ch.recoverAnim) {
                const ra = ch.recoverAnim;
                ra.t += dt;
                ch.group.scale.setScalar(sc);
                ch.group.position.set(ch.baseX, ch.baseY, ch.baseZ);
                const t1 = ra.splatDur;
                const t2 = t1 + ra.standDur;
                const t3 = t2 + ra.dustDur;
                const t4 = t3 + ra.revengeDur;

                if (ra.t < t1) {
                    // Lying splat on the ground groaning!
                    if (R) {
                        R.rig.rotation.x = Math.PI * 0.48;
                        R.rig.position.set(0, 0.16, -0.25);
                        R.leftArm.rotation.z = -1.3;
                        R.rightArm.rotation.z = 1.3;
                        R.head.rotation.z = Math.sin(ra.t * 14) * 0.15;
                    }
                } else if (ra.t < t2) {
                    // Pushing himself upright!
                    const p = (ra.t - t1) / ra.standDur;
                    const inv = 1 - (0.5 - 0.5 * Math.cos(p * Math.PI));
                    if (R) {
                        R.rig.rotation.x = Math.PI * 0.48 * inv;
                        R.rig.position.set(0, 0.16 * inv, -0.25 * inv);
                        R.leftArm.rotation.x = -0.8 * inv;
                        R.rightArm.rotation.x = -0.8 * inv;
                    }
                } else if (ra.t < t3) {
                    // Dusting himself off vigorously!
                    const p = (ra.t - t2) / ra.dustDur;
                    if (!ra.dustPuffed) {
                        ra.dustPuffed = true;
                        sfx.playDustBrush();
                        showDieToast('🧹 ينفض الغبار عن نفسه...');
                        vfx.spawnBurst(ch.baseX, ch.baseY + 0.4, ch.baseZ, 'dust', 8, 0.9);
                        spawnDieBurst(5, 0.55, ch.baseX, ch.baseY + 0.5, ch.baseZ);
                    }
                    const brush = Math.sin(p * Math.PI * 8);
                    if (R) {
                        R.torso.rotation.x = 0.18;
                        R.head.rotation.x = 0.35;
                        R.leftArm.rotation.set(-0.95 + brush * 0.35, 0.45, -0.25);
                        R.rightArm.rotation.set(-0.95 - brush * 0.35, -0.45, 0.25);
                    }
                } else if (ra.t < t4) {
                    // Turning toward attacker & shaking fist angrily swearing REVENGE!
                    const p = (ra.t - t3) / ra.revengeDur;
                    if (!ra.revengePlayed) {
                        ra.revengePlayed = true;
                        playRevengeSting();
                        showDieToast('💢 سأنتقم منك في الدور القادم! 😤✊');
                    }
                    ch.group.rotation.y = lerpAngle(ch.group.rotation.y, ra.revengeYaw, Math.min(1, dt * 14));
                    const shake = Math.sin(p * Math.PI * 10);
                    if (R) {
                        R.torso.rotation.x = 0.16;
                        R.head.rotation.z = shake * 0.12;
                        R.rightArm.rotation.set(-2.35 + shake * 0.35, 0, 0.18);
                        R.leftArm.rotation.set(-0.4, 0, -0.45);
                    }
                    if (ra.sprite) {
                        ra.sprite.material.map = angerTex;
                        ra.sprite.visible = true;
                        ra.sprite.position.set(ch.baseX, ch.baseY + 1.42 + Math.abs(shake) * 0.1, ch.baseZ);
                    }
                } else {
                    if (ra.sprite) ra.sprite.visible = false;
                    ch.group.rotation.y = ch.baseYaw;
                    if (R && R.baseProps) R.baseProps.forEach((bp) => { bp.visible = true; });
                    const cb = ra.onDone;
                    ch.recoverAnim = null;
                    if (cb) cb();
                }
                return;
            }

            if (ch.hopAnim) {
                const ha = ch.hopAnim;
                ha.t += dt;
                const wp = ha.waypoints[ha.stepIdx];
                const k = Math.min(1, ha.t / ha.stepDur);

                // Look toward the next tile smoothly right during anticipation crouch!
                const dx = wp.x - ha.fromX;
                const dz = wp.z - ha.fromZ;
                if (Math.hypot(dx, dz) > 0.04) {
                    const targetYaw = Math.atan2(dx, dz);
                    ch.baseYaw = lerpAngle(ch.baseYaw, targetYaw, Math.min(1, dt * 18));
                    ch.group.rotation.y = ch.baseYaw;
                }

                // TRUE 3-PHASE NATURAL BALLISTIC JUMP PHYSICS:
                // Phase 1 [0.00..0.18]: Anticipation crouch (feet planted on origin tile)
                // Phase 2 [0.18..0.84]: True gravity parabola (constant horizontal velocity + apex hang-time)
                // Phase 3 [0.84..1.00]: Cushioned landing absorption (feet planted accurately on target tile)
                const PEAK_BY_TYPE = [0.76, 0.96, 1.12, 1.38];
                const peakH = PEAK_BY_TYPE[ch.archetype] || 1.0;

                let horizT = 0;
                let arcY = 0;
                let crouchY = 0;
                let airPhase = 0; // 0 on ground, 1 at apex
                let airVel = 0;   // +1 launching up, 0 at apex, -1 falling down

                if (k < 0.18) {
                    const c = k / 0.18;
                    crouchY = -Math.sin(c * Math.PI) * 0.11;
                    horizT = 0;
                    arcY = 0;
                } else if (k < 0.84) {
                    const u = (k - 0.18) / 0.66; // exact 0 -> 1 in air
                    horizT = u; // true constant horizontal speed in mid-air!
                    arcY = 4 * u * (1 - u) * peakH; // exact gravity parabola!
                    airPhase = Math.sin(u * Math.PI);
                    airVel = 1 - 2 * u; // +1 at takeoff, 0 at apex, -1 before touchdown
                } else {
                    const l = (k - 0.84) / 0.16;
                    horizT = 1;
                    arcY = 0;
                    crouchY = -Math.sin(l * Math.PI) * (ch.archetype === 0 ? 0.14 : 0.10);
                }

                const nx = ha.fromX + (wp.x - ha.fromX) * horizT;
                const nz = ha.fromZ + (wp.z - ha.fromZ) * horizT;
                const ny = ha.fromY + (wp.y - ha.fromY) * horizT + arcY;

                // Keep root scale uniform so shoes NEVER float or sink into the board!
                ch.group.scale.setScalar(sc);
                ch.group.position.set(nx, ny, nz);

                if (R) {
                    R.rig.position.y = crouchY;
                    // Subtle natural torso squash on crouch/landing, stretch on launch
                    const tSq = 1 + crouchY * 0.9 + Math.abs(airVel) * 0.08 * airPhase;
                    R.torso.scale.set(1 / Math.sqrt(Math.max(0.75, tSq)), Math.max(0.75, tSq), 1 / Math.sqrt(Math.max(0.75, tSq)));

                    // Natural leg tuck & landing reach driven by vertical velocity
                    const legBend = crouchY < -0.01 ? -crouchY * 3.8 : 0;

                    if (ch.archetype === 0) {
                        // 0. Sleepy Guy: cushioned low plop with gentle arm swing
                        R.torso.rotation.x = 0.12 + airPhase * 0.14;
                        R.leftArm.rotation.set(airVel * 0.45, 0, -0.22 - airPhase * 0.55);
                        R.rightArm.rotation.set(airVel * 0.45, 0, 0.22 + airPhase * 0.55);
                        R.leftLeg.rotation.x = -legBend + airPhase * 0.35;
                        R.rightLeg.rotation.x = -legBend - airPhase * 0.25;
                    } else if (ch.archetype === 1) {
                        // 1. Phone Addict: holds glowing phone steady while striding cleanly tile-to-tile!
                        R.torso.rotation.x = 0.16 + airPhase * 0.08;
                        R.head.rotation.x = 0.38;
                        R.leftArm.rotation.set(-1.12, 0.24, 0);
                        R.rightArm.rotation.set(-1.12, -0.22, 0);
                        R.leftLeg.rotation.x = -legBend - airVel * 0.55 * airPhase;
                        R.rightLeg.rotation.x = -legBend + airVel * 0.55 * airPhase;
                    } else if (ch.archetype === 2) {
                        // 2. Cool Sitter Boss: smooth confident swagger stride!
                        R.torso.rotation.x = -0.05 + airPhase * 0.14;
                        R.torso.rotation.z = airPhase * 0.08 * (ha.stepIdx % 2 === 0 ? 1 : -1);
                        R.leftArm.rotation.set(airVel * 0.55, 0, -0.25 - airPhase * 0.45);
                        R.rightArm.rotation.set(-airVel * 0.55, 0, 0.25 + airPhase * 0.45);
                        R.leftLeg.rotation.x = -legBend - airPhase * 0.55;
                        R.rightLeg.rotation.x = -legBend + airPhase * 0.48;
                    } else {
                        // 3. Hyper Gym Bro: heroic athletic bound with fist pump up at apex!
                        R.torso.rotation.x = 0.18 * airPhase - crouchY * 1.4;
                        R.rightArm.rotation.set(-0.35 * airPhase, 0, 0.2 + airPhase * 2.55);
                        R.leftArm.rotation.set(0.75 * airPhase, 0, -0.25 - airPhase * 0.3);
                        R.rightLeg.rotation.x = -legBend - airPhase * 0.78;
                        R.leftLeg.rotation.x = -legBend + airPhase * 0.68;
                    }
                }

                if (k >= 1) {
                    playHopPop(ha.stepIdx, ch.archetype);
                    vfx.spawnBurst(wp.x, wp.y + 0.04, wp.z, 'dust', 4, 0.55);
                    vfx.spawnShockwave(wp.x, wp.y + 0.03, wp.z, 0xfef08a, 0.65, 0.28, true);
                    ha.fromX = wp.x;
                    ha.fromY = wp.y;
                    ha.fromZ = wp.z;
                    ha.stepIdx += 1;
                    ha.t = 0;
                    if (ha.stepIdx >= ha.waypoints.length) {
                        ch.baseX = wp.x;
                        ch.baseY = wp.y;
                        ch.baseZ = wp.z;
                        ch.group.position.set(ch.baseX, ch.baseY, ch.baseZ);
                        ch.group.scale.setScalar(sc);
                        if (R) R.torso.scale.set(1, 1, 1);
                        const cb = ha.onDone;
                        ch.hopAnim = null;
                        if (cb) cb();
                    }
                }
                return;
            }

            if (ch.whackAnim) {
                // BOYKA-STYLE MARTIAL ARTS SPINNING HIGH-KICK + KNOCKOUT PUNCH!
                const wa = ch.whackAnim;
                wa.t += dt;
                const total = wa.windupDur + wa.kickDur + wa.recoverDur;
                ch.group.scale.setScalar(sc);

                if (wa.t < wa.windupDur) {
                    // Phase 1: Martial arts crouch & coil back like Boyka!
                    const p = wa.t / wa.windupDur;
                    const ease = 1 - Math.pow(1 - p, 2);
                    ch.group.position.set(wa.baseX - wa.dirX * 0.16 * ease, ch.baseY, wa.baseZ - wa.dirZ * 0.16 * ease);
                    if (R) {
                        R.rig.position.y = -0.10 * ease;
                        R.torso.rotation.y = -0.9 * ease;
                        R.torso.rotation.x = 0.15 * ease;
                        R.rightArm.rotation.set(-0.9 * ease, 0, 0.5 * ease);
                        R.leftArm.rotation.set(-1.1 * ease, 0, -0.4 * ease);
                    }
                } else if (wa.t < wa.windupDur + wa.kickDur) {
                    // Phase 2: Flying 360° Boyka spinning roundhouse kick + straight knockout strike!
                    const p = (wa.t - wa.windupDur) / wa.kickDur;
                    const arc = Math.sin(p * Math.PI) * 0.58;
                    const strike = Math.min(1, p * 1.45);
                    ch.group.position.set(
                        wa.baseX + wa.dirX * (-0.16 + 0.44 * strike),
                        ch.baseY + arc,
                        wa.baseZ + wa.dirZ * (-0.16 + 0.44 * strike)
                    );
                    if (R) {
                        R.rig.rotation.y = p * Math.PI * 2;
                        R.torso.rotation.x = -0.22 * strike;
                        R.rightLeg.rotation.x = -1.65 * Math.sin(p * Math.PI);
                        R.rightArm.rotation.set(-1.75 * strike, 0, 0.35);
                        R.leftArm.rotation.set(0.65 * strike, 0, -0.8);
                    }
                    if (!wa.impacted && p >= 0.52) {
                        wa.impacted = true;
                        if (wa.onImpact) wa.onImpact();
                    }
                } else {
                    // Phase 3: Cool martial-arts landing stance recovery
                    const p = Math.min(1, (wa.t - wa.windupDur - wa.kickDur) / wa.recoverDur);
                    const inv = 1 - p;
                    ch.group.position.set(wa.baseX + wa.dirX * 0.28 * inv, ch.baseY, wa.baseZ + wa.dirZ * 0.28 * inv);
                    if (R) {
                        R.rightArm.rotation.set(-1.3 * inv, 0, 0.3 * inv);
                        R.leftArm.rotation.set(-0.9 * inv, 0, -0.4 * inv);
                    }
                    if (wa.t >= total) {
                        ch.group.position.set(ch.baseX, ch.baseY, ch.baseZ);
                        ch.whackAnim = null;
                    }
                }
                return;
            }

            if (ch.boingT > 0) {
                ch.boingT = Math.max(0, ch.boingT - dt * 1.55);
                const k = 1 - ch.boingT;
                const jump = Math.sin(k * Math.PI) * 1.65;
                const sq = 1 + Math.sin(k * Math.PI * 3) * 0.14;
                ch.group.position.y = ch.baseY + jump;
                ch.group.rotation.y = ch.baseYaw + k * Math.PI * 2;
                ch.group.scale.set(sc / Math.sqrt(sq), sc * sq, sc / Math.sqrt(sq));
                if (R) {
                    R.leftArm.rotation.z = -2.4;
                    R.rightArm.rotation.z = 2.4;
                }
                return;
            }

            // IDLE ANIMATIONS (Smooth glide to stacked tile position + 4 Hilarious In-Base Routines!)
            ch.group.scale.setScalar(sc);
            ch.group.rotation.z = 0;
            ch.group.rotation.x = 0;
            const selLift = ch.selectable ? Math.abs(Math.sin(t * 5.8)) * 0.26 : 0;
            const glide = Math.min(1, dt * 10);
            ch.group.position.x += (ch.baseX - ch.group.position.x) * glide;
            ch.group.position.z += (ch.baseZ - ch.group.position.z) * glide;
            ch.group.position.y += ((ch.baseY + selLift) - ch.group.position.y) * Math.min(1, dt * 16);
            ch.group.rotation.y = lerpAngle(ch.group.rotation.y, ch.baseYaw, glide);

            if (R) {
                if (ch.inBase) {
                    if (ch.archetype === 0) {
                        // 0. SLEEPING ON PILLOW WITH FLOATING Zzz!
                        R.rig.rotation.x = -Math.PI * 0.46;
                        R.rig.position.set(0, 0.24, 0.26);
                        const snore = Math.sin(t * 2.1 + ch.phase);
                        R.torso.scale.set(1 + snore * 0.06, 1, 1 + snore * 0.08);
                        R.leftArm.rotation.set(-0.4, 0, -0.35 + snore * 0.08);
                        R.rightArm.rotation.set(-0.4, 0, 0.35 - snore * 0.08);
                        R.head.rotation.z = snore * 0.08;
                        R.zzzSprites.forEach((sp, i) => {
                            const cyc = ((t * 0.55 + i * 0.33 + ch.phase) % 1);
                            sp.position.set(0.16 + Math.sin(cyc * 4) * 0.1, 0.52 + cyc * 0.85, -0.22);
                            sp.material.opacity = Math.sin(cyc * Math.PI);
                            const zs = 0.16 + cyc * 0.18;
                            sp.scale.set(zs, zs, 1);
                        });
                    } else if (ch.archetype === 1) {
                        // 1. SCROLLING & TAPPING GLOWING SMARTPHONE!
                        R.torso.scale.set(1, 1, 1);
                        R.torso.rotation.x = 0.16;
                        R.head.rotation.x = 0.44 + Math.sin(t * 3.0 + ch.phase) * 0.07;
                        R.leftArm.rotation.set(-1.18, 0.28, -0.1);
                        R.rightArm.rotation.set(-1.15 + Math.sin(t * 8.5 + ch.phase) * 0.12, -0.25, 0.1);
                        if (R.phoneGroup) {
                            R.phoneGroup.rotation.z = Math.sin(t * 2.4 + ch.phase) * 0.06;
                        }
                    } else if (ch.archetype === 2) {
                        // 2. SITTING COMFORTABLY ON STOOL SWINGING LEGS!
                        R.torso.scale.set(1, 1, 1);
                        R.rig.position.set(0, -0.14, -0.06);
                        const swing = Math.sin(t * 3.6 + ch.phase);
                        R.leftLeg.rotation.x = -Math.PI * 0.48 + swing * 0.28;
                        R.rightLeg.rotation.x = -Math.PI * 0.48 - swing * 0.28;
                        R.leftArm.rotation.set(-0.35, 0, -0.28);
                        R.rightArm.rotation.set(-0.35, 0, 0.28);
                        R.head.rotation.y = Math.sin(t * 1.9 + ch.phase) * 0.22;
                        R.head.rotation.z = Math.sin(t * 3.8 + ch.phase) * 0.08;
                    } else {
                        // 3. WORKING OUT IN PLACE (SQUATS + DUMBBELL CURLS / JUMPING JACKS)!
                        R.torso.scale.set(1, 1, 1);
                        const rep = Math.sin(t * 5.6 + ch.phase);
                        const lift = Math.max(0, rep);
                        R.rig.position.y = lift * 0.18;
                        R.leftArm.rotation.z = -0.35 - (rep * 0.5 + 0.5) * 2.15;
                        R.rightArm.rotation.z = 0.35 + (rep * 0.5 + 0.5) * 2.15;
                        R.leftLeg.rotation.z = -lift * 0.28;
                        R.rightLeg.rotation.z = lift * 0.28;
                        R.head.rotation.z = rep * 0.1;
                    }
                } else {
                    // Active Upright On-Track Idle Poses!
                    R.torso.scale.set(1, 1, 1);
                    const sway = Math.sin(t * 2.8 + ch.phase);
                    if (ch.archetype === 0) {
                        R.head.rotation.x = 0.15 + sway * 0.08;
                        R.leftArm.rotation.z = -0.18;
                        R.rightArm.rotation.z = 0.18;
                    } else if (ch.archetype === 1) {
                        R.head.rotation.x = 0.32;
                        R.leftArm.rotation.set(-1.05, 0.25, 0);
                        R.rightArm.rotation.set(-1.05, -0.25, 0);
                    } else if (ch.archetype === 2) {
                        R.leftArm.rotation.z = -0.25;
                        R.rightArm.rotation.z = 0.25;
                        R.head.rotation.y = sway * 0.24;
                    } else {
                        R.rig.position.y = Math.abs(Math.sin(t * 4.8 + ch.phase)) * 0.12;
                        R.leftArm.rotation.x = sway * 0.45;
                        R.rightArm.rotation.x = -sway * 0.45;
                    }
                }
            }
        });

        // Subtle pulse on turn-colored die ring
        dieTurnRing.scale.setScalar(1 + Math.sin(t * 4.2) * 0.04);

        // Precision Comedic 3D Die Animation (Wind-up -> 3 Parabolic Bounces -> Squash/Stretch -> Exact Face Settle)
        if (dieAnim) {
            dieAnim.t += dt;
            if (dieAnim.phase === 'windup') {
                const dur = 0.16;
                const k = Math.min(1, dieAnim.t / dur);
                const squashY = 1 - Math.sin(k * Math.PI * 0.5) * 0.32;
                const widen = 1 / Math.sqrt(squashY);
                diePivot.scale.set(widen, squashY, widen);
                diePivot.position.set(
                    DIE_PAD_X + Math.sin(k * 45) * 0.06,
                    DIE_REST_Y - (1 - squashY) * 0.75,
                    DIE_PAD_Z + Math.cos(k * 45) * 0.06
                );
                dieShadowRing.material.opacity = k * 0.45;
                if (k >= 1) {
                    dieAnim.phase = 'flight';
                    dieAnim.t = 0;
                    playDiceBounce(0.65);
                }
            } else if (dieAnim.phase === 'flight') {
                // 3 smooth parabolic arcs: [0..0.52], [0.52..0.82], [0.82..1.0]
                const totalDur = 1.05;
                const u = Math.min(1, dieAnim.t / totalDur);
                let h = 0;
                let squashY = 1;
                let offsetMul = 0;

                if (u < 0.52) {
                    const p = u / 0.52;
                    h = 4 * p * (1 - p) * 4.4;
                    offsetMul = Math.sin(p * Math.PI);
                    // Stretch vertically while flying fast
                    squashY = 1 + Math.abs(0.5 - p) * 0.22;
                } else if (u < 0.82) {
                    if (!dieAnim.bounced1) {
                        dieAnim.bounced1 = true;
                        playDiceBounce(1.0);
                        spawnDieBurst(8, 1.0);
                    }
                    const p = (u - 0.52) / 0.30;
                    h = 4 * p * (1 - p) * 1.55;
                    offsetMul = (1 - p) * 0.45;
                    squashY = p < 0.22 ? 0.72 + (p / 0.22) * 0.38 : 1.0;
                } else {
                    if (!dieAnim.bounced2) {
                        dieAnim.bounced2 = true;
                        playDiceBounce(0.6);
                        spawnDieBurst(5, 0.65);
                    }
                    const p = (u - 0.82) / 0.18;
                    h = 4 * p * (1 - p) * 0.42;
                    offsetMul = 0;
                    squashY = p < 0.28 ? 0.84 + (p / 0.28) * 0.22 : 1.0;
                }

                // Smooth quaternion tumble that converges cleanly to exact targetQuat!
                const spinEase = 1 - Math.pow(1 - u, 2.4);
                const extraAngle = (1 - spinEase) * Math.PI * 5.2;
                const spinQ = new THREE.Quaternion().setFromAxisAngle(dieAnim.spinAxis, extraAngle);
                const slerped = dieAnim.startQuat.clone().slerp(dieAnim.targetQuat, Math.min(1, u * 1.18));
                dieMesh.quaternion.copy(spinQ.multiply(slerped));

                const widen = 1 / Math.sqrt(squashY);
                diePivot.scale.set(widen, squashY, widen);
                diePivot.position.set(
                    DIE_PAD_X + dieAnim.hopOffX * offsetMul,
                    DIE_REST_Y + h - Math.max(0, 1 - squashY) * 0.75,
                    DIE_PAD_Z + dieAnim.hopOffZ * offsetMul
                );
                dieShadowRing.material.opacity = Math.max(0.08, 0.52 - h * 0.09);
                const rs = 0.7 + Math.min(0.65, h * 0.12);
                dieShadowRing.scale.set(rs, rs, 1);

                if (u >= 1) {
                    dieMesh.quaternion.copy(dieAnim.targetQuat);
                    dieAnim.phase = 'settle';
                    dieAnim.t = 0;
                    playDiceBounce(0.35);
                    playDiceOutcome(dieAnim.result);
                    showDieToast(dieAnim.result);
                    if (dieAnim.result === 6) {
                        spawnDieBurst(12, 1.35);
                        vfx.spawnBurst(DIE_PAD_X, 0.9, DIE_PAD_Z, 'stars', 16, 1.3);
                        vfx.spawnShockwave(DIE_PAD_X, 0.45, DIE_PAD_Z, 0xfde047, 2.8, 0.65, true);
                        vfx.spawnCallout(DIE_PAD_X, 2.3, DIE_PAD_Z, '👑 6!', '#d97706', 1.15);
                        // Nearby characters cheer & jump when you roll a 6!
                        characters.forEach((ch, idx) => {
                            if (idx % 4 === 3) ch.boingT = 1.0;
                        });
                    }
                }
            } else if (dieAnim.phase === 'settle') {
                const dur = 0.36;
                const k = Math.min(1, dieAnim.t / dur);
                // Comedic jelly wobble settle on flat pad
                const damp = Math.exp(-k * 6.5);
                const squashY = 1 - Math.sin(k * Math.PI * 3.5) * 0.18 * damp;
                const widen = 1 / Math.sqrt(squashY);
                diePivot.scale.set(widen, squashY, widen);
                diePivot.position.set(DIE_PAD_X, DIE_REST_Y - (1 - squashY) * 0.75, DIE_PAD_Z);
                dieShadowRing.material.opacity = (1 - k) * 0.4;
                if (k >= 1) {
                    diePivot.scale.set(1, 1, 1);
                    diePivot.position.set(DIE_PAD_X, DIE_REST_Y, DIE_PAD_Z);
                    dieShadowRing.material.opacity = 0;
                    const cb = dieAnim.onSettled;
                    dieAnim = null;
                    if (cb) cb();
                }
            }
        }

        // Update independent 3D Visual Effects Engine (particles, shockwaves, callouts)
        vfx.update(dt);

        // Update comedic star/spark burst particles
        for (const sp of dieSparks) {
            if (sp.life > 0) {
                sp.life -= dt;
                sp.vy -= 11.5 * dt;
                sp.mesh.position.x += sp.vx * dt;
                sp.mesh.position.y += sp.vy * dt;
                sp.mesh.position.z += sp.vz * dt;
                sp.mesh.rotation.x += dt * 9;
                sp.mesh.rotation.y += dt * 7;
                const s = Math.max(0.01, sp.life / sp.maxLife);
                sp.mesh.scale.setScalar(s);
                if (sp.life <= 0) sp.mesh.visible = false;
            }
        }

        if (punchRingT > 0) {
            punchRingT = Math.max(0, punchRingT - dt);
            const p = 1 - punchRingT / 0.72;
            punchRing.scale.setScalar(0.35 + p * 2.4);
            punchRingMat.opacity = (1 - p) * 0.9;
            punchRing.lookAt(camera.position);
            if (punchRingT <= 0) punchRing.visible = false;
        }

        if (cineFollow && cineFollow.targetChar) {
            const p = cineFollow.targetChar.group.position;
            const wy = boardGroup.position.y + p.y;
            const desiredTgt = new THREE.Vector3(p.x, wy + 0.45, p.z);
            const desiredPos = desiredTgt.clone().add(cineFollow.offset);
            const f = Math.min(1, dt * 6.5);
            controls.target.lerp(desiredTgt, f);
            camera.position.lerp(desiredPos, f);
        } else if (zoomAnim) {
            zoomAnim.t += dt * 4.5;
            const k = Math.min(1, zoomAnim.t);
            const ease = 1 - Math.pow(1 - k, 3);
            camera.position.lerpVectors(zoomAnim.fromPos, zoomAnim.toPos, ease);
            if (k >= 1) zoomAnim = null;
        } else if (camLerp) {
            camLerp.t += dt * (camLerp.speed || 2.2);
            const k = Math.min(1, camLerp.t);
            const ease = 1 - Math.pow(1 - k, 3);
            camera.position.lerpVectors(camLerp.fromPos, camLerp.toPos, ease);
            controls.target.lerpVectors(camLerp.fromTgt, camLerp.toTgt, ease);
            if (k >= 1) camLerp = null;
        } else if (autoOrbit) {
            const ang = dt * 0.35;
            const x = camera.position.x, z = camera.position.z;
            camera.position.x = x * Math.cos(ang) - z * Math.sin(ang);
            camera.position.z = x * Math.sin(ang) + z * Math.cos(ang);
        }

        // Clamp target over the island so panning/zooming never loses the board!
        controls.target.x = Math.max(-8.5, Math.min(8.5, controls.target.x));
        controls.target.z = Math.max(-8.5, Math.min(8.5, controls.target.z));
        controls.target.y = Math.max(0.5, Math.min(4.2, controls.target.y));

        if (camShakeT > 0) {
            camShakeT = Math.max(0, camShakeT - dt);
            const mag = camShakeT * 0.45;
            islandGroup.position.x = (Math.random() - 0.5) * mag;
            islandGroup.position.z = (Math.random() - 0.5) * mag;
        } else {
            islandGroup.position.x = 0;
            islandGroup.position.z = 0;
        }

        controls.update();
        renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
        if (!mount.clientWidth || !mount.clientHeight) return;
        camera.aspect = mount.clientWidth / mount.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(mount.clientWidth, mount.clientHeight);
    });
}
