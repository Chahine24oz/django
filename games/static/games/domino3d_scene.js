/**
 * CoffeDZ Dominoes 3D Café — Flagship Artisanal 3D Dominoes & Cozy Comic Café World
 * - Beveled rounded-corner 3D dominoes (ExtrudeGeometry) with unique comic faces & nicknames for all 28 tiles
 * - Continuous zero-gap connected domino chain (smooth 90° L-turns, never separated rows)
 * - Hilarious cozy Algerian Café environment: sleeping café cat (clickable!), spinning ceiling fan,
 *   brass teapot, pastries plate, steaming coffee cup, mint tea, arched terrace & comic 3D players
 */
import * as THREE from './vendor/three/three.module.min.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';
import { DominoEngine, getTilePersonality } from './domino_engine.js';
import { DominoSFX } from './domino_sfx.js';

(function () {
    const host = document.getElementById('domino3dHost');
    if (!host) return;

    const engine = new DominoEngine();
    const sfx = new DominoSFX();

    // =========================================================================
    // 1. Renderer, Scene, Camera, Controls & Soft Cozy Lighting
    // =========================================================================
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1f130d);
    scene.fog = new THREE.FogExp2(0x1f130d, 0.018);

    const camera = new THREE.PerspectiveCamera(
        43,
        Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
        0.1,
        120
    );
    camera.position.set(0, 8.6, 7.7);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    host.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 4.2;
    controls.maxDistance = 16.0;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minPolarAngle = 0.14;
    controls.target.set(0, 0.2, 0.1);
    controls.update();

    const hemiLight = new THREE.HemisphereLight(0xffe9c7, 0x4a2c18, 0.95);
    scene.add(hemiLight);

    const mainSpot = new THREE.SpotLight(0xffe0ad, 3.2, 38, Math.PI * 0.4, 0.52, 1.1);
    mainSpot.position.set(0.3, 11.4, 1.2);
    mainSpot.castShadow = true;
    mainSpot.shadow.mapSize.set(2048, 2048);
    mainSpot.shadow.bias = -0.0004;
    scene.add(mainSpot);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rimLight.position.set(-7, 6.5, -6);
    scene.add(rimLight);

    const warmGlow = new THREE.PointLight(0xffa94d, 1.2, 22);
    warmGlow.position.set(4.5, 3.6, -3.6);
    scene.add(warmGlow);

    // =========================================================================
    // 2. Procedural Textures & Unique Character Face Art for All 28 Stones
    // =========================================================================
    function createTableWoodTexture() {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = 1024;
        const g = c.getContext('2d');

        const grad = g.createLinearGradient(0, 0, 1024, 1024);
        grad.addColorStop(0, '#603820');
        grad.addColorStop(0.5, '#774729');
        grad.addColorStop(1, '#522e19');
        g.fillStyle = grad;
        g.fillRect(0, 0, 1024, 1024);

        for (let i = 0; i < 240; i++) {
            const y = (i / 240) * 1024;
            g.strokeStyle = i % 3 === 0 ? 'rgba(26, 12, 5, 0.2)' : 'rgba(165, 110, 65, 0.14)';
            g.lineWidth = 1 + Math.random() * 3.0;
            g.beginPath();
            g.moveTo(0, y);
            const wave = (Math.random() - 0.5) * 16;
            g.bezierCurveTo(340, y + wave, 680, y - wave, 1024, y + (Math.random() - 0.5) * 8);
            g.stroke();
        }

        // Soft Algerian Zellige inlaid border
        const colors = ['#0f766e', '#d97706', '#fef3c7', '#1e40af'];
        for (let x = 24; x < 1000; x += 24) {
            g.fillStyle = colors[(x / 24) % colors.length];
            g.globalAlpha = 0.32;
            g.fillRect(x, 20, 18, 12);
            g.fillRect(x, 992, 18, 12);
        }
        for (let y = 24; y < 1000; y += 24) {
            g.fillStyle = colors[(y / 24) % colors.length];
            g.globalAlpha = 0.32;
            g.fillRect(20, y, 12, 18);
            g.fillRect(992, y, 12, 18);
        }
        g.globalAlpha = 1;
        g.strokeStyle = 'rgba(234, 179, 8, 0.45)';
        g.lineWidth = 4;
        g.strokeRect(42, 42, 940, 940);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return tex;
    }

    function createRugTexture() {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = '#681e1b';
        g.fillRect(0, 0, 512, 512);
        g.strokeStyle = '#e09f3e';
        g.lineWidth = 18;
        g.strokeRect(24, 24, 464, 464);
        g.strokeStyle = '#fef3c7';
        g.lineWidth = 5;
        g.strokeRect(48, 48, 416, 416);
        g.fillStyle = 'rgba(224, 159, 62, 0.25)';
        g.beginPath();
        g.moveTo(256, 100);
        g.lineTo(412, 256);
        g.lineTo(256, 412);
        g.lineTo(100, 256);
        g.closePath();
        g.fill();
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    const PIP_COORDS = {
        0: [],
        1: [[0.5, 0.5]],
        2: [[0.25, 0.25], [0.75, 0.75]],
        3: [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]],
        4: [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]],
        5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
        6: [[0.25, 0.2], [0.75, 0.2], [0.25, 0.5], [0.75, 0.5], [0.25, 0.8], [0.75, 0.8]],
    };

    const CLASSIC_PIP_COLORS = {
        0: '#334155',
        1: '#dc2626',
        2: '#15803d',
        3: '#b45309',
        4: '#1d4ed8',
        5: '#7e22ce',
        6: '#0f172a',
    };

    let tileTheme = 'ivory';
    const faceTexCache = new Map();

    function drawCenterCharacterFace(g, mood, accent, theme) {
        const cx = 128;
        const cy = 256;
        // Medallion backdrop
        g.fillStyle = theme === 'walnut' ? '#1c1009' : '#fef9ee';
        g.beginPath();
        g.arc(cx, cy, 29, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = accent;
        g.lineWidth = 4;
        g.stroke();

        // Eyes & distinctive expression per mood
        g.fillStyle = theme === 'walnut' ? '#fde68a' : '#1e293b';
        g.strokeStyle = theme === 'walnut' ? '#fde68a' : '#1e293b';
        g.lineWidth = 2.6;

        if (mood === 'shades' || mood === 'cool') {
            g.fillRect(cx - 17, cy - 9, 14, 8);
            g.fillRect(cx + 3, cy - 9, 14, 8);
            g.fillRect(cx - 4, cy - 7, 8, 3);
        } else if (mood === 'wink') {
            g.beginPath();
            g.arc(cx - 9, cy - 5, 3.5, 0, Math.PI * 2);
            g.fill();
            g.beginPath();
            g.arc(cx + 9, cy - 4, 4.5, Math.PI, 0);
            g.stroke();
        } else if (mood === 'dizzy') {
            g.font = 'bold 12px sans-serif';
            g.textAlign = 'center';
            g.fillText('@', cx - 9, cy - 2);
            g.fillText('@', cx + 9, cy - 2);
        } else if (mood === 'sleepy') {
            g.beginPath();
            g.moveTo(cx - 14, cy - 5);
            g.lineTo(cx - 4, cy - 5);
            g.moveTo(cx + 4, cy - 5);
            g.lineTo(cx + 14, cy - 5);
            g.stroke();
        } else {
            g.beginPath();
            g.arc(cx - 9, cy - 6, 3.4, 0, Math.PI * 2);
            g.arc(cx + 9, cy - 6, 3.4, 0, Math.PI * 2);
            g.fill();
        }

        // Accessories: Crown for King, Monocle, Angry brows, Hero mask
        if (mood === 'king') {
            g.fillStyle = '#eab308';
            g.beginPath();
            g.moveTo(cx - 13, cy - 17);
            g.lineTo(cx - 9, cy - 26);
            g.lineTo(cx, cy - 19);
            g.lineTo(cx + 9, cy - 26);
            g.lineTo(cx + 13, cy - 17);
            g.closePath();
            g.fill();
        } else if (mood === 'monocle') {
            g.strokeStyle = '#d97706';
            g.lineWidth = 2.2;
            g.beginPath();
            g.arc(cx + 9, cy - 6, 7, 0, Math.PI * 2);
            g.stroke();
        } else if (mood === 'angry') {
            g.beginPath();
            g.moveTo(cx - 14, cy - 13);
            g.lineTo(cx - 4, cy - 9);
            g.moveTo(cx + 14, cy - 13);
            g.lineTo(cx + 4, cy - 9);
            g.stroke();
        } else if (mood === 'sweat') {
            g.fillStyle = '#38bdf8';
            g.beginPath();
            g.arc(cx + 18, cy - 12, 3.5, 0, Math.PI * 2);
            g.fill();
        }

        // Mouth expression
        g.strokeStyle = theme === 'walnut' ? '#fde68a' : '#1e293b';
        g.lineWidth = 2.6;
        g.beginPath();
        if (mood === 'shocked') {
            g.arc(cx, cy + 9, 5, 0, Math.PI * 2);
        } else if (mood === 'angry') {
            g.arc(cx, cy + 14, 7, Math.PI * 1.15, Math.PI * 1.85);
        } else if (mood === 'smirk') {
            g.moveTo(cx - 8, cy + 8);
            g.quadraticCurveTo(cx + 3, cy + 13, cx + 10, cy + 5);
        } else {
            g.arc(cx, cy + 5, 8, 0.15 * Math.PI, 0.85 * Math.PI);
        }
        g.stroke();
    }

    function getDominoFaceTexture(a, b, theme = tileTheme) {
        const key = `${a}-${b}-${theme}`;
        if (faceTexCache.has(key)) return faceTexCache.get(key);

        const pers = getTilePersonality(a, b);
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 512;
        const g = c.getContext('2d');

        const bg = g.createLinearGradient(0, 0, 256, 512);
        if (theme === 'walnut') {
            bg.addColorStop(0, '#412616');
            bg.addColorStop(1, '#26140a');
        } else {
            bg.addColorStop(0, '#fffef9');
            bg.addColorStop(1, '#f4ebd6');
        }
        g.fillStyle = bg;
        g.fillRect(0, 0, 256, 512);

        // Unique per-tile subtle accent frame
        g.strokeStyle = pers.accent;
        g.globalAlpha = theme === 'walnut' ? 0.55 : 0.35;
        g.lineWidth = 10;
        g.strokeRect(10, 10, 236, 492);
        g.globalAlpha = 1;

        // Divider bar
        g.fillStyle = theme === 'walnut' ? '#d4a359' : '#292524';
        g.fillRect(20, 252, 216, 8);

        const drawHalf = (val, offsetY) => {
            const coords = PIP_COORDS[val] || [];
            const pipColor = theme === 'walnut' ? '#fde68a' : CLASSIC_PIP_COLORS[val];
            for (const [nx, ny] of coords) {
                const px = 28 + nx * 200;
                const py = offsetY + 20 + ny * 202;

                g.fillStyle = 'rgba(0,0,0,0.22)';
                g.beginPath();
                g.arc(px, py + 2.5, 20.5, 0, Math.PI * 2);
                g.fill();

                g.fillStyle = pipColor;
                g.beginPath();
                g.arc(px, py, 19.5, 0, Math.PI * 2);
                g.fill();

                g.fillStyle = 'rgba(255,255,255,0.34)';
                g.beginPath();
                g.arc(px - 5.5, py - 5.5, 6, 0, Math.PI * 2);
                g.fill();
            }
        };

        drawHalf(a, 0);
        drawHalf(b, 260);
        drawCenterCharacterFace(g, pers.mood, pers.accent, theme);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        faceTexCache.set(key, tex);
        return tex;
    }

    function createBackTexture(theme = tileTheme) {
        const key = `back-${theme}`;
        if (faceTexCache.has(key)) return faceTexCache.get(key);
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 512;
        const g = c.getContext('2d');
        g.fillStyle = theme === 'walnut' ? '#2c180d' : '#f4ecd8';
        g.fillRect(0, 0, 256, 512);
        g.strokeStyle = '#d4a359';
        g.lineWidth = 10;
        g.strokeRect(18, 18, 220, 476);
        g.strokeStyle = 'rgba(212, 163, 89, 0.6)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(128, 150);
        g.lineTo(190, 256);
        g.lineTo(128, 362);
        g.lineTo(66, 256);
        g.closePath();
        g.stroke();
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        faceTexCache.set(key, tex);
        return tex;
    }

    // Beveled Rounded Domino Geometry
    const TILE_W = 0.52;
    const TILE_H = 0.16;
    const TILE_L = 1.04;

    function createBeveledDominoGeometry() {
        const hw = (TILE_W - 0.04) / 2;
        const hl = (TILE_L - 0.04) / 2;
        const r = 0.06;
        const shape = new THREE.Shape();
        shape.moveTo(-hw + r, -hl);
        shape.lineTo(hw - r, -hl);
        shape.quadraticCurveTo(hw, -hl, hw, -hl + r);
        shape.lineTo(hw, hl - r);
        shape.quadraticCurveTo(hw, hl, hw - r, hl);
        shape.lineTo(-hw + r, hl);
        shape.quadraticCurveTo(-hw, hl, -hw, hl - r);
        shape.lineTo(-hw, -hl + r);
        shape.quadraticCurveTo(-hw, -hl, -hw + r, -hl);

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: TILE_H - 0.04,
            bevelEnabled: true,
            bevelSegments: 3,
            steps: 1,
            bevelSize: 0.02,
            bevelThickness: 0.02,
        });
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, 0.02, 0);
        return geo;
    }
    const dominoBevelGeo = createBeveledDominoGeometry();

    // =========================================================================
    // 3. Cozy Comic Algerian Café Environment + Sleeping Cat + Spinning Fan
    // =========================================================================
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const woodTex = createTableWoodTexture();
    const tableTopMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.38, metalness: 0.08 });
    const tableTrimMat = new THREE.MeshStandardMaterial({ color: 0x3b2010, roughness: 0.48, metalness: 0.14 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.24, metalness: 0.85 });

    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.34, 7.8), tableTopMat);
    tableTop.position.set(0, -0.17, 0);
    tableTop.receiveShadow = true;
    tableTop.castShadow = true;
    worldGroup.add(tableTop);

    const rimSpecs = [
        [11.7, 0.26, 0.22, 0, 0.04, -3.96],
        [11.7, 0.26, 0.22, 0, 0.04, 3.96],
        [0.22, 0.26, 8.1, -5.76, 0.04, 0],
        [0.22, 0.26, 8.1, 5.76, 0.04, 0],
    ];
    for (const [w, h, d, x, y, z] of rimSpecs) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), tableTrimMat);
        rail.position.set(x, y, z);
        rail.castShadow = true;
        rail.receiveShadow = true;
        worldGroup.add(rail);
    }

    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.29, 0.45), brassMat);
            bracket.position.set(sx * 5.72, 0.05, sz * 3.92);
            worldGroup.add(bracket);
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 4.2, 16), tableTrimMat);
            leg.position.set(sx * 4.8, -2.4, sz * 3.1);
            worldGroup.add(leg);
        }
    }

    // Floor & Patterned Algerian Café Rug
    const floor = new THREE.Mesh(
        new THREE.CircleGeometry(32, 48),
        new THREE.MeshStandardMaterial({ color: 0x24150e, roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.5;
    floor.receiveShadow = true;
    worldGroup.add(floor);

    const rug = new THREE.Mesh(
        new THREE.PlaneGeometry(15, 11.5),
        new THREE.MeshStandardMaterial({ map: createRugTexture(), roughness: 0.95 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = -4.48;
    rug.receiveShadow = true;
    worldGroup.add(rug);

    // Warm Café Walls & Potted Plants
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x321e14, roughness: 0.88 });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(38, 16), wallMat);
    backWall.position.set(0, 3.2, -11.5);
    worldGroup.add(backWall);

    function buildPottedPlant(x, z) {
        const g = new THREE.Group();
        g.position.set(x, -4.5, z);
        const pot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 0.38, 0.85, 16),
            new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 })
        );
        pot.position.y = 0.42;
        g.add(pot);
        for (let i = 0; i < 6; i++) {
            const leaf = new THREE.Mesh(
                new THREE.SphereGeometry(0.36, 10, 10),
                new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x15803d : 0x16a34a, roughness: 0.65 })
            );
            const ang = (i / 6) * Math.PI * 2;
            leaf.scale.set(1.1, 1.5, 0.8);
            leaf.position.set(Math.cos(ang) * 0.25, 1.05 + (i % 2) * 0.25, Math.sin(ang) * 0.25);
            g.add(leaf);
        }
        return g;
    }
    worldGroup.add(buildPottedPlant(-7.8, -8.5));
    worldGroup.add(buildPottedPlant(7.8, -8.5));

    // Spinning Wooden Ceiling Fan Overhead
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, 9.2, -1.5);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.3, 16), brassMat);
    fanGroup.add(fanHub);
    for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.05, 0.38), tableTrimMat);
        const ang = (i * Math.PI) / 2;
        blade.position.set(Math.cos(ang) * 1.35, 0, Math.sin(ang) * 1.35);
        blade.rotation.y = -ang;
        fanGroup.add(blade);
    }
    worldGroup.add(fanGroup);

    // Hanging Brass Lanterns
    function buildLantern(x, y, z) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 4.5, 8), brassMat);
        cord.position.y = 2.25;
        g.add(cord);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.45, 8), brassMat);
        g.add(cap);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe49e }));
        bulb.position.y = -0.32;
        g.add(bulb);
        return g;
    }
    worldGroup.add(buildLantern(-5.8, 7.3, -6.5));
    worldGroup.add(buildLantern(5.8, 7.3, -6.5));

    // Steaming Coffee Cup, Mint Tea Glass & Brass Teapot + Croissant Plate
    const coffeeGroup = new THREE.Group();
    coffeeGroup.position.set(4.65, 0, -2.8);
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.2 });
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.26, 0.05, 28), porcelainMat);
    saucer.position.y = 0.025;
    saucer.castShadow = true;
    coffeeGroup.add(saucer);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 24), porcelainMat);
    cup.position.y = 0.21;
    cup.castShadow = true;
    coffeeGroup.add(cup);
    const coffeeLiquid = new THREE.Mesh(new THREE.CircleGeometry(0.21, 24), new THREE.MeshStandardMaterial({ color: 0x241006, roughness: 0.15 }));
    coffeeLiquid.rotation.x = -Math.PI / 2;
    coffeeLiquid.position.y = 0.375;
    coffeeGroup.add(coffeeLiquid);
    const cupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 20, Math.PI), porcelainMat);
    cupHandle.rotation.z = -Math.PI / 2;
    cupHandle.position.set(0.23, 0.22, 0);
    coffeeGroup.add(cupHandle);
    worldGroup.add(coffeeGroup);

    const teaGroup = new THREE.Group();
    teaGroup.position.set(-4.65, 0, -2.8);
    const teaGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.21, 0.16, 0.48, 24),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.44, roughness: 0.1 })
    );
    teaGlass.position.y = 0.24;
    teaGlass.castShadow = true;
    teaGroup.add(teaGlass);
    const teaLiquid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.145, 0.34, 24),
        new THREE.MeshStandardMaterial({ color: 0xc26a19, roughness: 0.15, transparent: true, opacity: 0.88 })
    );
    teaLiquid.position.y = 0.19;
    teaGroup.add(teaLiquid);
    worldGroup.add(teaGroup);

    // Sleeping Café Cat on a Velvet Cushion (Clickable Comedy Prop!)
    const catGroup = new THREE.Group();
    catGroup.position.set(4.65, 0, 2.75);
    const cushion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.72, 0.14, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 })
    );
    cushion.position.y = 0.07;
    cushion.receiveShadow = true;
    catGroup.add(cushion);

    const catFurMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.75 });
    const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), catFurMat);
    catBody.scale.set(1.2, 0.65, 0.95);
    catBody.position.set(0, 0.26, 0);
    catBody.castShadow = true;
    catGroup.add(catBody);

    const catHead = new THREE.Group();
    catHead.position.set(-0.32, 0.34, 0.12);
    const catSkull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), catFurMat);
    catHead.add(catSkull);
    for (const sz of [-0.11, 0.11]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.15, 6), catFurMat);
        ear.position.set(0, 0.2, sz);
        catHead.add(ear);
    }
    catGroup.add(catHead);
    const catTail = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.05, 8, 16, Math.PI * 1.2), catFurMat);
    catTail.rotation.x = Math.PI / 2;
    catTail.position.set(0.22, 0.18, 0.18);
    catGroup.add(catTail);
    catGroup.userData.isCat = true;
    worldGroup.add(catGroup);
    let catJumpT = 0;

    // Rising Steam Particles
    const steamParticles = [];
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xfff5e6, transparent: true, opacity: 0.25, depthWrite: false });
    for (let i = 0; i < 14; i++) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), steamMat.clone());
        sp.position.set(4.65 + (Math.random() - 0.5) * 0.14, 0.45 + i * 0.11, -2.8 + (Math.random() - 0.5) * 0.14);
        sp.userData = { phase: Math.random() * Math.PI * 2, speed: 0.45 + Math.random() * 0.35 };
        worldGroup.add(sp);
        steamParticles.push(sp);
    }

    // =========================================================================
    // 4. Articulated 3D Cartoon Café Characters Around the Table
    // =========================================================================
    const charactersGroup = new THREE.Group();
    worldGroup.add(charactersGroup);
    const seatChars = {};

    function buildCafeCharacter(seat, styleType, shirtColor) {
        const g = new THREE.Group();
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.6 });
        const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.55 });
        const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

        const body = new THREE.Group();
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.95, 16), shirtMat);
        torso.position.y = 0.45;
        torso.castShadow = true;
        body.add(torso);

        const head = new THREE.Group();
        head.position.y = 1.22;
        const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 18), skinMat);
        skull.castShadow = true;
        head.add(skull);

        for (const sx of [-1, 1]) {
            const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
            eye.position.set(sx * 0.12, 0.04, 0.29);
            head.add(eye);
            const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), darkMat);
            pupil.position.set(sx * 0.12, 0.04, 0.335);
            head.add(pupil);
        }

        if (styleType === 'chechia' || styleType === 'hat') {
            const stache = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.06), darkMat);
            stache.position.set(0, -0.07, 0.31);
            head.add(stache);
        }
        if (styleType === 'shades') {
            const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.07), darkMat);
            bridge.position.set(0, 0.05, 0.31);
            head.add(bridge);
        }
        if (styleType === 'chechia') {
            const chechia = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.26, 20), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 }));
            chechia.position.y = 0.29;
            head.add(chechia);
            const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.18, 8), darkMat);
            tassel.position.set(0.24, 0.26, 0);
            tassel.rotation.z = -0.45;
            head.add(tassel);
        } else {
            const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 }));
            cap.position.y = 0.08;
            head.add(cap);
            const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.22), darkMat);
            visor.position.set(0, 0.12, 0.29);
            head.add(visor);
        }

        body.add(head);
        g.add(body);

        if (seat === 2) g.position.set(0, -0.45, -4.75);
        else if (seat === 1) { g.position.set(-6.55, -0.45, 0); g.rotation.y = Math.PI / 2; }
        else if (seat === 3) { g.position.set(6.55, -0.45, 0); g.rotation.y = -Math.PI / 2; }
        g.userData.charSeat = seat;
        charactersGroup.add(g);
        seatChars[seat] = { group: g, body, head, baseY: -0.45, boingT: 0, cheerT: 0, slumpT: 0 };
    }

    function rebuildCharacters3D() {
        while (charactersGroup.children.length > 0) charactersGroup.remove(charactersGroup.children[0]);
        Object.keys(seatChars).forEach((k) => delete seatChars[k]);
        const colors = { 1: 0x0284c7, 2: 0xd97706, 3: 0x059669 };
        for (const p of engine.players) {
            if (p.seat === 0) continue;
            buildCafeCharacter(p.seat, p.avatar || 'chechia', colors[p.seat] || 0x0284c7);
        }
    }

    const bubbles = [];
    function spawnSpeechBubble(seat, text, bgColor = '#1e293b') {
        const c = document.createElement('canvas');
        c.width = 540;
        c.height = 140;
        const g = c.getContext('2d');
        g.fillStyle = bgColor;
        g.beginPath();
        g.roundRect(14, 14, 512, 102, 28);
        g.fill();
        g.strokeStyle = '#fbbf24';
        g.lineWidth = 5;
        g.stroke();

        g.fillStyle = '#ffffff';
        g.font = 'bold 32px Cairo, Outfit, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(text, 270, 65);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 1 }));
        sp.scale.set(3.0, 0.8, 1);

        if (seat === 2) sp.position.set(0, 2.05, -4.35);
        else if (seat === 1) sp.position.set(-5.85, 2.05, 0);
        else if (seat === 3) sp.position.set(5.85, 2.05, 0);
        else if (seat === 'cat') sp.position.set(4.5, 1.4, 2.6);
        else sp.position.set(0, 1.5, 2.9);

        worldGroup.add(sp);
        bubbles.push({ sprite: sp, t: 0, dur: 2.6, startY: sp.position.y });
    }

    // =========================================================================
    // 5. Beveled 3D Domino Meshes + Zero-Gap Continuous Chain
    // =========================================================================
    const chainGroup = new THREE.Group();
    const racksGroup = new THREE.Group();
    const boneyardGroup = new THREE.Group();
    const ghostsGroup = new THREE.Group();
    const fxGroup = new THREE.Group();
    worldGroup.add(chainGroup, racksGroup, boneyardGroup, ghostsGroup, fxGroup);

    const tileMeshes = new Map();
    const activeSlams = [];
    const shockwaves = [];
    const sparks = [];
    let cameraShake = 0;

    function createDominoMesh(a, b, faceUp = true) {
        const group = new THREE.Group();
        const sideColor = tileTheme === 'walnut' ? 0x3b2314 : 0xe9dec8;
        const bodyMat = new THREE.MeshStandardMaterial({ color: sideColor, roughness: 0.34, metalness: 0.06 });
        const body = new THREE.Mesh(dominoBevelGeo, bodyMat);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        // Crisp top face decal plane sitting flush on top of the beveled stone
        const topPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(TILE_W - 0.04, TILE_L - 0.04),
            new THREE.MeshStandardMaterial({
                map: faceUp ? getDominoFaceTexture(a, b, tileTheme) : createBackTexture(tileTheme),
                roughness: 0.22,
                metalness: 0.05,
            })
        );
        topPlane.rotation.x = -Math.PI / 2;
        topPlane.position.y = TILE_H + 0.002;
        topPlane.receiveShadow = true;
        group.add(topPlane);

        // 3D metallic brass spinner pin in center of face-up stones
        if (faceUp) {
            const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 14), brassMat);
            pin.position.y = TILE_H + 0.006;
            group.add(pin);
        }
        return group;
    }

    function spawnSlamFX(x, z, isDouble) {
        const color = isDouble ? 0xf59e0b : 0xfde68a;
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.14, 0.28, 32),
            new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 0.025, z);
        fxGroup.add(ring);
        shockwaves.push({ mesh: ring, t: 0, dur: 0.52 });

        const count = isDouble ? 18 : 9;
        for (let i = 0; i < count; i++) {
            const p = new THREE.Mesh(
                new THREE.SphereGeometry(isDouble ? 0.05 : 0.035, 6, 6),
                new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
            );
            const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
            const spd = 1.6 + Math.random() * 2.4;
            p.position.set(x, 0.12, z);
            fxGroup.add(p);
            sparks.push({
                mesh: p,
                vx: Math.cos(ang) * spd,
                vy: 1.8 + Math.random() * 2.2,
                vz: Math.sin(ang) * spd,
                t: 0,
                dur: 0.55,
            });
        }
    }

    function syncChain3D(animateTileId = null, forceRebuild = false) {
        if (forceRebuild) {
            for (const entry of tileMeshes.values()) chainGroup.remove(entry.mesh);
            tileMeshes.clear();
        }
        const activeIds = new Set(engine.chain.map((t) => t.id));
        for (const [id, entry] of tileMeshes.entries()) {
            if (!activeIds.has(id)) {
                chainGroup.remove(entry.mesh);
                tileMeshes.delete(id);
            }
        }

        for (const t of engine.chain) {
            if (!tileMeshes.has(t.id)) {
                const mesh = createDominoMesh(t.leftVal, t.rightVal, true);
                chainGroup.add(mesh);
                const entry = { mesh, targetX: t.x, targetZ: t.z, targetRotY: t.rotY };
                tileMeshes.set(t.id, entry);

                if (animateTileId !== null && t.id === animateTileId) {
                    const fromZ = t.z + 2.2;
                    mesh.position.set(t.x, 2.6, fromZ);
                    mesh.rotation.y = t.rotY;
                    activeSlams.push({
                        entry,
                        fromX: t.x,
                        fromY: 2.6,
                        fromZ,
                        t: 0,
                        dur: 0.30,
                        isDouble: t.isDouble,
                    });
                } else {
                    mesh.position.set(t.x, 0, t.z);
                    mesh.rotation.y = t.rotY;
                }
            } else {
                const entry = tileMeshes.get(t.id);
                entry.targetX = t.x;
                entry.targetZ = t.z;
                entry.targetRotY = t.rotY;
            }
        }
    }

    function rebuildOpponentRacks() {
        while (racksGroup.children.length > 0) racksGroup.remove(racksGroup.children[0]);
        for (const p of engine.players) {
            if (p.seat === 0) continue;
            const count = p.hand.length;
            const g = new THREE.Group();
            for (let i = 0; i < count; i++) {
                const tile = createDominoMesh(0, 0, false);
                tile.rotation.x = Math.PI / 2;
                tile.position.set((i - (count - 1) / 2) * 0.58, TILE_L / 2, 0);
                g.add(tile);
            }
            if (p.seat === 2) g.position.set(0, 0, -3.25);
            else if (p.seat === 1) { g.position.set(-4.8, 0, 0); g.rotation.y = Math.PI / 2; }
            else if (p.seat === 3) { g.position.set(4.8, 0, 0); g.rotation.y = -Math.PI / 2; }
            racksGroup.add(g);
        }
    }

    function rebuildBoneyard3D() {
        while (boneyardGroup.children.length > 0) boneyardGroup.remove(boneyardGroup.children[0]);
        const n = engine.boneyard.length;
        for (let i = 0; i < n; i++) {
            const tile = createDominoMesh(0, 0, false);
            const col = i % 2;
            const row = Math.floor(i / 2);
            const layer = Math.floor(row / 4);
            const rInLayer = row % 4;
            tile.position.set(-4.8 + col * 0.6, layer * (TILE_H + 0.01), 0.7 + rInLayer * 1.1 - 1.5);
            tile.userData.isBoneyard = true;
            boneyardGroup.add(tile);
        }
    }

    let selectedTileId = null;

    function rebuildEndGhosts() {
        while (ghostsGroup.children.length > 0) ghostsGroup.remove(ghostsGroup.children[0]);
        const cur = engine.getCurrentPlayer();
        if (!cur || cur.isBot || engine.roundWinner !== null || selectedTileId === null) return;
        const tile = cur.hand.find((t) => t.id === selectedTileId);
        if (!tile) return;

        const validSides = engine.getValidSides(tile);
        if (validSides.length === 0) return;

        const markers = engine.getEndMarkers();
        for (const m of markers) {
            if (!validSides.includes(m.side)) continue;
            const ghost = new THREE.Mesh(
                new THREE.BoxGeometry(TILE_W, 0.14, TILE_L),
                new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.62 })
            );
            ghost.position.set(m.x, 0.09, m.z);
            ghost.rotation.y = m.rotY || 0;
            ghost.userData.dropSide = m.side;
            ghostsGroup.add(ghost);
        }
    }

    // =========================================================================
    // 6. Humor, Hand Tray (with Unique Stone Personalities) & Bot Turn Loop
    // =========================================================================
    const BANTER = {
        double: ['الباشا وصل! 👑', 'الدوبل على الطاولة! 🔥', 'خلي بالك يا خويا! 😎'],
        slam: ['طرااااخ! كسر الطاولة! 💥', 'هذي ضربة معلم! 🎯', 'سخّنت الطاولة! 🔥'],
        pass: ['دقّ دقّ... ما كاش حجر! 😂', 'راحت عليك يا بطل! ✊', 'السوق ناشف اليوم! 😅'],
        draw: ['زيد اسحب من السطوك! ✋', 'يحوس على الحجر السحري! 🔍'],
    };
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    let botTimer = null;
    let isNightMood = true;

    const handTrayEl = document.getElementById('domHandTray');
    const turnBadgeEl = document.getElementById('domTurnBadge');
    const scoresEl = document.getElementById('domScoresHud');
    const toastEl = document.getElementById('domToast');
    const drawBtn = document.getElementById('domDrawBtn');
    const passBtn = document.getElementById('domPassBtn');
    const boneyardBadge = document.getElementById('domBoneyardCount');

    let toastTimeout = null;
    function showToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toastEl.classList.remove('show'), 2500);
    }

    function createTileSvgHtml(a, b) {
        const pers = getTilePersonality(a, b);
        const pip = (val) => (PIP_COORDS[val] || [])
            .map(([x, y]) => `<circle cx="${12 + x * 46}" cy="${8 + y * 44}" r="4.8" fill="${CLASSIC_PIP_COLORS[val]}"/>`)
            .join('');
        return `
            <svg viewBox="0 0 70 132" class="dom-tile-svg" aria-hidden="true">
                <rect x="2" y="2" width="66" height="128" rx="10" fill="#fffdf7" stroke="${pers.accent}" stroke-width="3"/>
                <g transform="translate(0, 2)">${pip(a)}</g>
                <rect x="8" y="64" width="54" height="4" rx="2" fill="#292524"/>
                <circle cx="35" cy="66" r="10" fill="#fef9ee" stroke="${pers.accent}" stroke-width="2"/>
                <text x="35" y="70" text-anchor="middle" font-size="11">${pers.icon}</text>
                <g transform="translate(0, 68)">${pip(b)}</g>
            </svg>
        `;
    }

    function renderScoresHUD() {
        if (!scoresEl) return;
        scoresEl.innerHTML = engine.players
            .map((p) => {
                const active = p.index === engine.currentPlayer && engine.roundWinner === null;
                return `
                    <div class="dom-pcard ${active ? 'active' : ''}">
                        <div class="dom-phead">
                            <strong>${p.name}</strong>
                            <span class="dom-pscore">${p.score} ن</span>
                        </div>
                        <small>${p.hand.length} أحجار</small>
                    </div>
                `;
            })
            .join('');
    }

    function renderHandTray() {
        if (!handTrayEl) return;
        const cur = engine.getCurrentPlayer();
        const isHumanTurn = cur && !cur.isBot && engine.roundWinner === null;
        const viewPlayer = engine.mode === 'local2' ? cur : engine.players[0];
        if (!viewPlayer) return;

        const validMoves = isHumanTurn ? engine.getValidMoves(viewPlayer.index) : [];
        const playableIds = new Set(validMoves.map((m) => m.tile.id));

        handTrayEl.innerHTML = viewPlayer.hand
            .map((t) => {
                const pers = getTilePersonality(t.a, t.b);
                const playable = isHumanTurn && playableIds.has(t.id);
                const selected = selectedTileId === t.id;
                return `
                    <button type="button"
                        class="dom-hand-tile ${playable ? 'playable' : ''} ${selected ? 'selected' : ''}"
                        data-tile-id="${t.id}"
                        title="${pers.name} (${t.a}|${t.b})"
                        ${isHumanTurn && !playable ? 'disabled' : ''}>
                        ${createTileSvgHtml(t.a, t.b)}
                    </button>
                `;
            })
            .join('');

        handTrayEl.querySelectorAll('.dom-hand-tile.playable').forEach((btn) => {
            btn.addEventListener('click', () => onHumanTileClick(Number(btn.dataset.tileId)));
        });

        if (boneyardBadge) boneyardBadge.textContent = String(engine.boneyard.length);
        const stuck = isHumanTurn && validMoves.length === 0;
        if (drawBtn) {
            drawBtn.disabled = !(stuck && engine.boneyard.length > 0);
            drawBtn.classList.toggle('pulse-hint', !drawBtn.disabled);
        }
        if (passBtn) {
            passBtn.disabled = !(stuck && engine.boneyard.length === 0);
            passBtn.classList.toggle('pulse-hint', !passBtn.disabled);
        }
    }

    function updateAllUI(animateTileId = null, forceRebuild = false) {
        syncChain3D(animateTileId, forceRebuild);
        rebuildOpponentRacks();
        rebuildBoneyard3D();
        rebuildEndGhosts();
        renderScoresHUD();
        renderHandTray();

        const cur = engine.getCurrentPlayer();
        if (turnBadgeEl && cur) {
            if (engine.roundWinner !== null) {
                turnBadgeEl.textContent = `انتهت الجولة ${engine.roundNumber}`;
            } else {
                const endInfo = engine.chain.length > 0 ? ` · الأطراف: [${engine.leftEnd} | ${engine.rightEnd}]` : '';
                turnBadgeEl.textContent = `دور: ${cur.name}${endInfo}`;
            }
        }
    }

    function onHumanTileClick(tileId) {
        const cur = engine.getCurrentPlayer();
        if (!cur || cur.isBot || engine.roundWinner !== null) return;
        const tile = cur.hand.find((t) => t.id === tileId);
        if (!tile) return;

        const validSides = engine.getValidSides(tile);
        if (validSides.length === 0) return;

        if (validSides.length === 1) {
            selectedTileId = null;
            executePlay(cur.index, tileId, validSides[0]);
        } else {
            selectedTileId = selectedTileId === tileId ? null : tileId;
            renderHandTray();
            rebuildEndGhosts();
            if (selectedTileId !== null) {
                showToast('✨ اختر الطرف المضيء على الطاولة (يسار أو يمين)!');
            }
        }
    }

    function executePlay(playerIndex, tileId, side) {
        const player = engine.players[playerIndex];
        const res = engine.playTile(playerIndex, tileId, side);
        if (!res) return;
        selectedTileId = null;
        updateAllUI(tileId);
        const isDbl = res.placed && res.placed.isDouble;
        sfx.playSlam(isDbl, res.placed && res.placed.pips >= 10);

        if (player && player.seat !== 0 && seatChars[player.seat]) {
            seatChars[player.seat].cheerT = 1.0;
        }
        if (isDbl) {
            const pers = getTilePersonality(res.placed.a, res.placed.b);
            spawnSpeechBubble(player.seat, `${pers.icon} ${pers.name}!`, '#92400e');
        } else if (res.placed && res.placed.pips >= 10) {
            spawnSpeechBubble(player.seat, pick(BANTER.slam), '#1e293b');
        }

        if (res.roundEnded) handleRoundEnd(res);
        else scheduleBotIfNeeded();
    }

    function handleRoundEnd(res) {
        clearTimeout(botTimer);
        sfx.playVictory();
        const winner = engine.players[res.roundWinner];
        spawnSpeechBubble(winner.seat, 'القهوة على حسابكم اليوم! ☕😂', '#065f46');

        const overlay = document.getElementById('domRoundOverlay');
        const titleEl = document.getElementById('domRoundTitle');
        const descEl = document.getElementById('domRoundDesc');
        const nextBtn = document.getElementById('domNextRoundBtn');

        if (titleEl) {
            titleEl.textContent = res.matchWinner !== null
                ? `🏆 بطل المقهى: ${winner.name}!`
                : `🎉 فاز ${winner.name} بالجولة ${engine.roundNumber}!`;
        }
        if (descEl) {
            const reason = res.blocked ? '🔒 قُفل اللعب (أقل مجموع نقاط في اليد)' : '✨ أنهى جميع أحجاره أولاً';
            descEl.textContent = `${reason} — حصل على +${res.gainedPoints} نقطة (المجموع: ${winner.score} نقطة).`;
        }
        if (nextBtn) nextBtn.style.display = res.matchWinner !== null ? 'none' : 'inline-flex';
        if (overlay) overlay.classList.add('show');
    }

    function scheduleBotIfNeeded() {
        clearTimeout(botTimer);
        if (engine.roundWinner !== null || engine.matchWinner !== null) return;
        const cur = engine.getCurrentPlayer();
        if (!cur || !cur.isBot) return;

        botTimer = setTimeout(() => {
            if (engine.roundWinner !== null) return;
            const move = engine.chooseBotMove(cur.index);
            if (move) {
                executePlay(cur.index, move.tileId, move.side);
            } else if (engine.boneyard.length > 0) {
                engine.drawFromBoneyard(cur.index);
                sfx.playDraw();
                spawnSpeechBubble(cur.seat, pick(BANTER.draw), '#1e293b');
                showToast(`✋ ${cur.name} سحب حجراً من الباقي...`);
                updateAllUI();
                scheduleBotIfNeeded();
            } else {
                const passRes = engine.passTurn(cur.index);
                sfx.playKnock();
                if (seatChars[cur.seat]) seatChars[cur.seat].slumpT = 1.0;
                spawnSpeechBubble(cur.seat, pick(BANTER.pass), '#7f1d1d');
                showToast(`✊ ${cur.name} دقّ على الطاولة (Pass)!`);
                updateAllUI();
                if (passRes && passRes.roundEnded) handleRoundEnd(passRes);
                else scheduleBotIfNeeded();
            }
        }, 760);
    }

    // =========================================================================
    // 7. Raycasting (Drop Ghosts, Boneyard, Sleeping Cat, Coffee Cup, Characters)
    // =========================================================================
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0, downY = 0;

    renderer.domElement.addEventListener('pointerdown', (e) => {
        downX = e.clientX;
        downY = e.clientY;
    });

    renderer.domElement.addEventListener('pointerup', (e) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);

        const ghostHits = raycaster.intersectObjects(ghostsGroup.children, false);
        if (ghostHits.length > 0 && selectedTileId !== null) {
            const side = ghostHits[0].object.userData.dropSide;
            const cur = engine.getCurrentPlayer();
            if (cur && !cur.isBot) {
                executePlay(cur.index, selectedTileId, side);
                return;
            }
        }

        const boneHits = raycaster.intersectObjects(boneyardGroup.children, false);
        if (boneHits.length > 0) {
            triggerHumanDraw();
            return;
        }

        const catHits = raycaster.intersectObjects(catGroup.children, true);
        if (catHits.length > 0) {
            catJumpT = 1.0;
            sfx.playMeow();
            spawnSpeechBubble('cat', 'مياااو! أين نصيبي؟ 🐱😂', '#92400e');
            return;
        }

        const charHits = raycaster.intersectObjects(charactersGroup.children, true);
        if (charHits.length > 0) {
            let obj = charHits[0].object;
            while (obj && obj.userData.charSeat === undefined) obj = obj.parent;
            if (obj && seatChars[obj.userData.charSeat]) {
                seatChars[obj.userData.charSeat].boingT = 1.0;
                sfx.playBoing();
                spawnSpeechBubble(obj.userData.charSeat, 'آي! ركّز في اللعب يا خويا! 😂', '#7c2d12');
                return;
            }
        }

        const cupHits = raycaster.intersectObjects([coffeeGroup, teaGroup], true);
        if (cupHits.length > 0) {
            sfx.playCupClink();
            showToast('☕ بصحتك القهوة والأتاي في مقهى CoffeDZ!');
        }
    });

    function triggerHumanDraw() {
        const cur = engine.getCurrentPlayer();
        if (!cur || cur.isBot || engine.roundWinner !== null) return;
        if (engine.getValidMoves(cur.index).length > 0 || engine.boneyard.length === 0) return;
        engine.drawFromBoneyard(cur.index);
        sfx.playDraw();
        updateAllUI();
    }

    function triggerHumanPass() {
        const cur = engine.getCurrentPlayer();
        if (!cur || cur.isBot || engine.roundWinner !== null) return;
        const res = engine.passTurn(cur.index);
        if (!res) return;
        sfx.playKnock();
        spawnSpeechBubble(0, 'دقّ دقّ... ما كاش! ✊😂', '#7f1d1d');
        showToast(`✊ ${cur.name} دقّ على الطاولة (Pass)`);
        updateAllUI();
        if (res.roundEnded) handleRoundEnd(res);
        else scheduleBotIfNeeded();
    }

    drawBtn?.addEventListener('click', triggerHumanDraw);
    passBtn?.addEventListener('click', triggerHumanPass);

    // =========================================================================
    // 8. Exposed Controls & Quick Taunts
    // =========================================================================
    window.sendDominoTaunt = function (text) {
        sfx.playBoing();
        spawnSpeechBubble(0, text, '#0f766e');
    };

    window.startDomino3DMatch = function ({ mode = 'vs1bot', aiLevel = 'medium', targetScore = 100 } = {}) {
        clearTimeout(botTimer);
        selectedTileId = null;
        document.getElementById('domSetupOverlay')?.classList.remove('show');
        document.getElementById('domRoundOverlay')?.classList.remove('show');
        engine.startNewMatch({ mode, aiLevel, targetScore });
        rebuildCharacters3D();
        updateAllUI(null, true);
        const cur = engine.getCurrentPlayer();
        showToast(`🎲 بدأت الجولة! البداية عند ${cur.name}`);
        scheduleBotIfNeeded();
    };

    window.nextDomino3DRound = function () {
        document.getElementById('domRoundOverlay')?.classList.remove('show');
        engine.roundNumber += 1;
        const nextStarter = engine.roundWinner !== null ? engine.roundWinner : 0;
        engine.startRound(nextStarter);
        selectedTileId = null;
        updateAllUI(null, true);
        showToast(`🔥 الجولة ${engine.roundNumber} — بالتوفيق!`);
        scheduleBotIfNeeded();
    };

    window.setDomino3DCamera = function (preset) {
        if (preset === 'top') {
            camera.position.set(0, 12.2, 0.8);
            controls.target.set(0, 0, 0);
        } else if (preset === 'cafe') {
            camera.position.set(-6.4, 5.2, 6.8);
            controls.target.set(0, 0.45, -0.5);
        } else {
            camera.position.set(0, 8.6, 7.7);
            controls.target.set(0, 0.2, 0.1);
        }
        controls.update();
    };

    window.toggleDomino3DMute = function () {
        return sfx.setMuted(!sfx.muted);
    };

    window.toggleDomino3DTheme = function () {
        tileTheme = tileTheme === 'ivory' ? 'walnut' : 'ivory';
        updateAllUI(null, true);
        return tileTheme;
    };

    window.toggleDomino3DMood = function () {
        isNightMood = !isNightMood;
        if (isNightMood) {
            scene.background.setHex(0x1f130d);
            scene.fog.color.setHex(0x1f130d);
            hemiLight.intensity = 0.95;
            mainSpot.color.setHex(0xffe0ad);
            mainSpot.intensity = 3.2;
        } else {
            scene.background.setHex(0x2a455e);
            scene.fog.color.setHex(0x2a455e);
            hemiLight.intensity = 1.35;
            mainSpot.color.setHex(0xfff8e7);
            mainSpot.intensity = 3.5;
        }
        return !isNightMood;
    };

    engine.startNewMatch({ mode: 'vs1bot', aiLevel: 'medium', targetScore: 100 });
    rebuildCharacters3D();
    updateAllUI(null, true);

    // =========================================================================
    // 9. 60fps Animation Loop
    // =========================================================================
    let lastTime = performance.now();
    function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        // Ceiling fan gentle rotation
        fanGroup.rotation.y += dt * 2.2;

        // Cat sleeping breath & jump
        if (catJumpT > 0) {
            catJumpT = Math.max(0, catJumpT - dt * 2.1);
            catBody.position.y = 0.26 + Math.sin(catJumpT * Math.PI) * 0.55;
            catHead.position.y = 0.34 + Math.sin(catJumpT * Math.PI) * 0.65;
        } else {
            catBody.scale.y = 0.65 + Math.sin(now * 0.0025) * 0.03;
            catBody.position.y = 0.26;
            catHead.position.y = 0.34;
        }

        const slammingEntries = new Set();
        for (let i = activeSlams.length - 1; i >= 0; i--) {
            const s = activeSlams[i];
            slammingEntries.add(s.entry);
            s.t += dt / s.dur;
            if (s.t >= 1) {
                s.entry.mesh.position.set(s.entry.targetX, 0, s.entry.targetZ);
                s.entry.mesh.rotation.y = s.entry.targetRotY;
                spawnSlamFX(s.entry.targetX, s.entry.targetZ, s.isDouble);
                cameraShake = s.isDouble ? 0.14 : 0.065;
                activeSlams.splice(i, 1);
            } else {
                const ease = 1 - Math.pow(1 - s.t, 3);
                const arc = Math.sin(s.t * Math.PI) * 0.95;
                s.entry.mesh.position.set(
                    THREE.MathUtils.lerp(s.fromX, s.entry.targetX, ease),
                    THREE.MathUtils.lerp(2.6, 0, ease) + arc,
                    THREE.MathUtils.lerp(s.fromZ, s.entry.targetZ, ease)
                );
            }
        }

        for (const entry of tileMeshes.values()) {
            if (slammingEntries.has(entry)) continue;
            entry.mesh.position.x = THREE.MathUtils.lerp(entry.mesh.position.x, entry.targetX, 0.24);
            entry.mesh.position.z = THREE.MathUtils.lerp(entry.mesh.position.z, entry.targetZ, 0.24);
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.t += dt / sp.dur;
            if (sp.t >= 1) {
                fxGroup.remove(sp.mesh);
                sparks.splice(i, 1);
            } else {
                sp.vy -= 7.5 * dt;
                sp.mesh.position.x += sp.vx * dt;
                sp.mesh.position.y = Math.max(0.03, sp.mesh.position.y + sp.vy * dt);
                sp.mesh.position.z += sp.vz * dt;
                sp.mesh.material.opacity = 1 - sp.t;
            }
        }

        for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.t += dt / sw.dur;
            if (sw.t >= 1) {
                fxGroup.remove(sw.mesh);
                shockwaves.splice(i, 1);
            } else {
                const sc = 1 + sw.t * 4.6;
                sw.mesh.scale.set(sc, sc, 1);
                sw.mesh.material.opacity = 0.85 * (1 - sw.t);
            }
        }

        for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i];
            b.t += dt / b.dur;
            if (b.t >= 1) {
                worldGroup.remove(b.sprite);
                bubbles.splice(i, 1);
            } else {
                b.sprite.position.y = b.startY + b.t * 0.65;
                b.sprite.material.opacity = b.t > 0.72 ? (1 - b.t) / 0.28 : 1;
            }
        }

        const curPlayer = engine.getCurrentPlayer();
        for (const [seatStr, ch] of Object.entries(seatChars)) {
            const seat = Number(seatStr);
            const isTurn = curPlayer && curPlayer.seat === seat && engine.roundWinner === null;
            ch.group.position.y = ch.baseY + Math.sin(now * 0.003 + seat) * 0.03;
            ch.body.rotation.x = THREE.MathUtils.lerp(ch.body.rotation.x, isTurn ? 0.16 : 0, 0.12);

            if (ch.boingT > 0) {
                ch.boingT = Math.max(0, ch.boingT - dt * 2.2);
                ch.group.position.y += Math.sin(ch.boingT * Math.PI) * 0.75;
                ch.head.rotation.y = ch.boingT * Math.PI * 2;
            } else if (ch.cheerT > 0) {
                ch.cheerT = Math.max(0, ch.cheerT - dt * 1.8);
                ch.group.position.y += Math.abs(Math.sin(ch.cheerT * Math.PI * 2)) * 0.35;
            } else if (ch.slumpT > 0) {
                ch.slumpT = Math.max(0, ch.slumpT - dt * 1.4);
                ch.head.rotation.z = Math.sin(ch.slumpT * Math.PI * 4) * 0.25;
            } else {
                ch.head.rotation.y = Math.sin(now * 0.0014 + seat) * 0.12;
                ch.head.rotation.z = 0;
            }
        }

        const pulse = 0.45 + 0.28 * Math.sin(now * 0.007);
        for (const gh of ghostsGroup.children) gh.material.opacity = pulse;

        for (const sp of steamParticles) {
            sp.position.y += dt * sp.userData.speed;
            sp.position.x += Math.sin(now * 0.002 + sp.userData.phase) * dt * 0.09;
            if (sp.position.y > 1.85) {
                sp.position.y = 0.44;
                sp.position.x = 4.65 + (Math.random() - 0.5) * 0.12;
            }
            sp.material.opacity = Math.max(0, 0.28 * (1 - (sp.position.y - 0.44) / 1.41));
        }

        if (cameraShake > 0.002) {
            camera.position.x += (Math.random() - 0.5) * cameraShake;
            camera.position.y += (Math.random() - 0.5) * cameraShake;
            cameraShake *= 0.82;
        }

        controls.update();
        renderer.render(scene, camera);
    }
    requestAnimationFrame(animate);

    window.addEventListener('resize', () => {
        if (!host) return;
        const w = Math.max(1, host.clientWidth);
        const h = Math.max(1, host.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    });
})();
