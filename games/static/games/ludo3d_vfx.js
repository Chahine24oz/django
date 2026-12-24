/* ==========================================================================
   CoffeDZ LUDO 3D — Independent Pro 3D Visual Effects Engine (Three.js)
   Pooled 60fps particles (stars, dust puffs, sparks, confetti),
   shockwave rings, floating 3D comic callouts & screen impact flash.
   ========================================================================== */

export class Ludo3DVFXEngine {
    constructor(THREE, parentGroup, camera) {
        this.THREE = THREE;
        this.parent = parentGroup;
        this.camera = camera;

        this.particles = [];
        this.rings = [];
        this.callouts = [];
        this._texCache = new Map();

        this._initPools();
    }

    _initPools() {
        const THREE = this.THREE;

        // 1. Star / Spark Octahedron Pool (36)
        const starGeo = new THREE.OctahedronGeometry(0.14, 0);
        const starColors = [0xfde047, 0xff4d6d, 0x38bdf8, 0xf97316, 0x4ade80];
        for (let i = 0; i < 36; i++) {
            const col = starColors[i % starColors.length];
            const mesh = new THREE.Mesh(
                starGeo,
                new THREE.MeshStandardMaterial({
                    color: col,
                    emissive: col,
                    emissiveIntensity: 0.8,
                    roughness: 0.2,
                })
            );
            mesh.visible = false;
            this.parent.add(mesh);
            this.particles.push({ kind: 'star', mesh, vx: 0, vy: 0, vz: 0, g: 11.5, life: 0, maxLife: 0.6, spin: 8, baseScale: 1 });
        }

        // 2. Cartoon Dust / Smoke Puff Pool (28)
        const puffGeo = new THREE.SphereGeometry(0.18, 8, 6);
        for (let i = 0; i < 28; i++) {
            const mat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.8 });
            const mesh = new THREE.Mesh(puffGeo, mat);
            mesh.visible = false;
            this.parent.add(mesh);
            this.particles.push({ kind: 'dust', mesh, vx: 0, vy: 0, vz: 0, g: -1.4, life: 0, maxLife: 0.55, spin: 2, baseScale: 1 });
        }

        // 3. Victory Confetti Ribbon Pool (40)
        const confGeo = new THREE.PlaneGeometry(0.24, 0.12);
        const confCols = [0xef233c, 0x16c172, 0xfbbf24, 0x2563eb, 0xf472b6, 0x38bdf8];
        for (let i = 0; i < 40; i++) {
            const mesh = new THREE.Mesh(
                confGeo,
                new THREE.MeshBasicMaterial({ color: confCols[i % confCols.length], side: THREE.DoubleSide })
            );
            mesh.visible = false;
            this.parent.add(mesh);
            this.particles.push({ kind: 'confetti', mesh, vx: 0, vy: 0, vz: 0, g: 3.2, life: 0, maxLife: 1.8, spin: 9, baseScale: 1 });
        }

        // 4. Expanding Shockwave Ring Pool (8)
        const ringGeo = new THREE.RingGeometry(0.18, 0.36, 28);
        for (let i = 0; i < 8; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: 0xfde047,
                transparent: true,
                opacity: 0,
                side: THREE.DoubleSide,
                depthWrite: false,
            });
            const mesh = new THREE.Mesh(ringGeo, mat);
            mesh.visible = false;
            this.parent.add(mesh);
            this.rings.push({ mesh, life: 0, maxLife: 0.45, maxScale: 2.2, flat: true });
        }

        // 5. Floating 3D Comic Callout Sprite Pool (6)
        for (let i = 0; i < 6; i++) {
            const mat = new THREE.SpriteMaterial({ transparent: true, opacity: 0, depthTest: false });
            const sprite = new THREE.Sprite(mat);
            sprite.visible = false;
            sprite.renderOrder = 25;
            this.parent.add(sprite);
            this.callouts.push({ sprite, life: 0, maxLife: 0.9, riseSpeed: 1.2, baseScaleX: 1.4, baseScaleY: 0.72 });
        }
    }

    _getCalloutTex(text, bgHex) {
        const key = `${text}|${bgHex}`;
        if (this._texCache.has(key)) return this._texCache.get(key);
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 128;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 256, 128);
        // Comic burst pill
        g.fillStyle = bgHex;
        g.beginPath();
        g.roundRect(14, 18, 228, 92, 34);
        g.fill();
        g.lineWidth = 7;
        g.strokeStyle = '#ffffff';
        g.stroke();
        g.font = '900 44px Cairo, Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#ffffff';
        g.fillText(text, 128, 66);
        const tex = new this.THREE.CanvasTexture(c);
        tex.colorSpace = this.THREE.SRGBColorSpace;
        this._texCache.set(key, tex);
        return tex;
    }

    spawnBurst(x, y, z, preset = 'stars', count = 10, power = 1.0) {
        const wantKind = preset === 'dust' ? 'dust' : (preset === 'confetti' ? 'confetti' : 'star');
        let spawned = 0;
        for (const p of this.particles) {
            if (spawned >= count) break;
            if (p.kind !== wantKind || p.life > 0) continue;
            const ang = (spawned / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
            if (wantKind === 'dust') {
                const spd = (0.7 + Math.random() * 0.9) * power;
                p.mesh.position.set(x + (Math.random() - 0.5) * 0.2, y, z + (Math.random() - 0.5) * 0.2);
                p.vx = Math.cos(ang) * spd;
                p.vy = (0.45 + Math.random() * 0.65) * power;
                p.vz = Math.sin(ang) * spd;
                p.maxLife = 0.42 + Math.random() * 0.2;
                p.baseScale = 0.65 * power;
            } else if (wantKind === 'confetti') {
                const spd = (1.6 + Math.random() * 2.8) * power;
                p.mesh.position.set(x + (Math.random() - 0.5) * 2.4, y + Math.random() * 1.2, z + (Math.random() - 0.5) * 2.4);
                p.vx = Math.cos(ang) * spd;
                p.vy = (4.5 + Math.random() * 3.5) * power;
                p.vz = Math.sin(ang) * spd;
                p.maxLife = 1.6 + Math.random() * 0.8;
                p.baseScale = 1.1;
            } else {
                const spd = (2.0 + Math.random() * 2.4) * power;
                p.mesh.position.set(x, y, z);
                p.vx = Math.cos(ang) * spd;
                p.vy = (2.8 + Math.random() * 2.6) * power;
                p.vz = Math.sin(ang) * spd;
                p.maxLife = 0.52 + Math.random() * 0.25;
                p.baseScale = preset === 'sparks' ? 0.72 : 1.0;
            }
            p.life = p.maxLife;
            p.mesh.visible = true;
            spawned++;
        }
    }

    spawnTrailPuff(x, y, z) {
        for (const p of this.particles) {
            if (p.kind !== 'dust' || p.life > 0) continue;
            p.mesh.position.set(x, y, z);
            p.vx = (Math.random() - 0.5) * 0.4;
            p.vy = 0.25;
            p.vz = (Math.random() - 0.5) * 0.4;
            p.maxLife = 0.36;
            p.life = 0.36;
            p.baseScale = 0.8;
            p.mesh.visible = true;
            break;
        }
    }

    spawnShockwave(x, y, z, colorHex = 0xfde047, maxScale = 2.0, dur = 0.48, flat = true) {
        for (const r of this.rings) {
            if (r.life > 0) continue;
            r.mesh.material.color.setHex(colorHex);
            r.mesh.position.set(x, y, z);
            r.flat = flat;
            if (flat) {
                r.mesh.rotation.set(-Math.PI / 2, 0, 0);
            } else if (this.camera) {
                r.mesh.lookAt(this.camera.position);
            }
            r.mesh.scale.setScalar(0.25);
            r.maxScale = maxScale;
            r.maxLife = dur;
            r.life = dur;
            r.mesh.visible = true;
            break;
        }
    }

    spawnCallout(x, y, z, text, bgHex = '#ef233c', dur = 1.05) {
        for (const c of this.callouts) {
            if (c.life > 0) continue;
            c.sprite.material.map = this._getCalloutTex(text, bgHex);
            c.sprite.material.needsUpdate = true;
            c.sprite.position.set(x, y, z);
            c.life = dur;
            c.maxLife = dur;
            c.riseSpeed = 1.05;
            c.sprite.visible = true;
            break;
        }
    }

    triggerScreenFlash(colorCss = 'rgba(255, 224, 130, 0.34)') {
        const el = document.getElementById('l3dImpactFlash');
        if (!el) return;
        el.style.background = colorCss;
        el.classList.remove('flash');
        void el.offsetWidth;
        el.classList.add('flash');
    }

    update(dt) {
        for (const p of this.particles) {
            if (p.life <= 0) continue;
            p.life -= dt;
            if (p.life <= 0) {
                p.mesh.visible = false;
                continue;
            }
            const k = p.life / p.maxLife;
            p.vy -= p.g * dt;
            p.mesh.position.x += p.vx * dt;
            p.mesh.position.y += p.vy * dt;
            p.mesh.position.z += p.vz * dt;
            p.mesh.rotation.x += dt * p.spin;
            p.mesh.rotation.y += dt * (p.spin * 0.8);
            if (p.kind === 'dust') {
                const s = p.baseScale * (1.7 - k * 0.85);
                p.mesh.scale.setScalar(Math.max(0.05, s));
                p.mesh.material.opacity = k * 0.72;
            } else {
                p.mesh.scale.setScalar(Math.max(0.05, p.baseScale * k));
            }
        }

        for (const r of this.rings) {
            if (r.life <= 0) continue;
            r.life -= dt;
            if (r.life <= 0) {
                r.mesh.visible = false;
                continue;
            }
            const p = 1 - r.life / r.maxLife;
            const ease = 1 - Math.pow(1 - p, 2);
            r.mesh.scale.setScalar(0.25 + ease * r.maxScale);
            r.mesh.material.opacity = (1 - p) * 0.88;
            if (!r.flat && this.camera) r.mesh.lookAt(this.camera.position);
        }

        for (const c of this.callouts) {
            if (c.life <= 0) continue;
            c.life -= dt;
            if (c.life <= 0) {
                c.sprite.visible = false;
                continue;
            }
            const p = 1 - c.life / c.maxLife;
            c.sprite.position.y += c.riseSpeed * dt * (1 - p * 0.5);
            const pop = p < 0.18 ? (p / 0.18) * 1.18 : (p < 0.32 ? 1.18 - ((p - 0.18) / 0.14) * 0.18 : 1.0);
            c.sprite.scale.set(c.baseScaleX * pop, c.baseScaleY * pop, 1);
            c.sprite.material.opacity = p > 0.72 ? (1 - p) / 0.28 : 1.0;
        }
    }
}
