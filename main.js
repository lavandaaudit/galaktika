
// ==========================================
// IBONIRIUM · GALACTIC GENESIS CORE v27.0
// ==========================================

const CONFIG = {
    startDate: new Date('2026-01-01'),
    targetDate: new Date('2026-12-13'),
    phaseDays: 13,
    starCount: 7000,
    nebulaCount: 12
};

const STATE = {
    solar: { ssn: 50, sf: 1.0, ge: 1.0, flux: 100, kp: 2 },
    earth: { airT: 15, airH: 50, soilT: 10, windS: 2, press: 1013 },
    system: { frame: 0, progress: 0.1, phase: 0, dpr: window.devicePixelRatio || 1 },
    orbital: { rotX: 0.4, rotY: 0.8, zoom: 1.0, isDragging: false }
};

const INTERP = { ...STATE.solar, ...STATE.earth };

/* ===== DOM & RENDER ===== */
const cStars = document.getElementById('stars');
const cGalaxy = document.getElementById('galaxy-canvas');
const ctxS = cStars.getContext('2d');
const ctxG = cGalaxy.getContext('2d');

function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = STATE.system.dpr;
    [cStars, cGalaxy].forEach(c => {
        c.width = w * dpr; c.height = h * dpr;
        c.style.width = w + 'px'; c.style.height = h + 'px';
        c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    });
}
window.addEventListener('resize', resize);

/* ===== ORBITAL NAV ===== */
let lastX, lastY;
cGalaxy.onmousedown = (e) => { STATE.orbital.isDragging = true; lastX = e.clientX; lastY = e.clientY; };
window.onmousemove = (e) => {
    if (!STATE.orbital.isDragging) return;
    STATE.orbital.rotY += (e.clientX - lastX) * 0.005;
    STATE.orbital.rotX += (e.clientY - lastY) * 0.005;
    lastX = e.clientX; lastY = e.clientY;
};
window.onmouseup = () => STATE.orbital.isDragging = false;
window.onwheel = (e) => {
    STATE.orbital.zoom = Math.min(4.0, Math.max(0.4, STATE.orbital.zoom + e.deltaY * -0.002));
};

/* ===== SINGULARITY ARCHITECTURE ===== */

class Galaxy {
    constructor() {
        this.stars = Array.from({ length: CONFIG.starCount }, () => {
            const angle = Math.random() * Math.PI * 2;
            const r = Math.pow(Math.random(), 0.85) * 850;
            return {
                r,
                angle: angle + r * 0.02,
                size: 0.3 + Math.random() * 1.6,
                hue: Math.random() * 50,
                z: (Math.random() - 0.5) * 60,
                speed: 0.0005 + Math.random() * 0.004
            };
        });

        this.nebulae = Array.from({ length: CONFIG.nebulaCount }, () => ({
            r: Math.random() * 550,
            angle: Math.random() * Math.PI * 2,
            size: 180 + Math.random() * 250,
            hue: Math.random() * 360
        }));
    }

    draw(ctx, w, h) {
        const time = STATE.system.frame;
        const zoom = STATE.orbital.zoom;
        const progress = STATE.system.progress;

        const coreSize = (90 + INTERP.ssn) * zoom * progress;
        const expansion = 0.6 + (INTERP.sf * 1.1) * progress;
        const jitter = (INTERP.kp * 0.35);

        ctx.save();
        ctx.translate(w / 2, h / 2);

        const cosX = Math.cos(STATE.orbital.rotX);
        const sinX = Math.sin(STATE.orbital.rotX);
        const cosY = Math.cos(STATE.orbital.rotY);
        const sinY = Math.sin(STATE.orbital.rotY);

        // Core Glow
        const baseHue = (210 + INTERP.airT * 3) % 360;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, coreSize);
        g.addColorStop(0, `hsla(${baseHue}, 100%, 80%, 0.6)`);
        g.addColorStop(0.4, `hsla(${baseHue}, 90%, 40%, 0.2)`);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, coreSize, 0, Math.PI * 2); ctx.fill();

        // Nebulae (Environmental Wind impact)
        ctx.globalCompositeOperation = "screen";
        this.nebulae.forEach((n, i) => {
            const windDrift = INTERP.windS * 0.05;
            const rotA = n.angle + time * (0.001 + windDrift / 100);
            const nx = Math.cos(rotA) * n.r * expansion;
            const ny = Math.sin(rotA) * n.r * 0.6 * expansion;

            const tx = nx * cosY;
            const ty = ny * cosX;

            const nGrad = ctx.createRadialGradient(tx, ty, 0, tx, ty, n.size * zoom);
            const nHue = (baseHue + i * 25) % 360;
            const opacity = (INTERP.airH / 100) * 0.12;
            nGrad.addColorStop(0, `hsla(${nHue}, 100%, 65%, ${opacity})`);
            nGrad.addColorStop(1, "transparent");
            ctx.fillStyle = nGrad;
            ctx.beginPath(); ctx.arc(tx, ty, n.size * zoom, 0, Math.PI * 2); ctx.fill();
        });

        // Stars
        const phaseShift = STATE.system.phase * 0.6;
        this.stars.forEach((s, idx) => {
            const orbitalSpeed = s.speed * (1 + INTERP.kp * 0.12);
            const curA = s.angle + time * orbitalSpeed + phaseShift;

            const dist = s.r * expansion;
            let px = Math.cos(curA) * dist + (Math.random() - 0.5) * jitter;
            let py = Math.sin(curA) * dist * 0.75 + (Math.random() - 0.5) * jitter;
            let pz = s.z;

            let rx = px * cosY - pz * sinY;
            let rz = px * sinY + pz * cosY;
            let ry = py * cosX - rz * sinX;
            rz = py * sinX + rz * cosX;

            const perspective = 1200 / (1200 + rz);
            const sx = rx * perspective * zoom;
            const sy = ry * perspective * zoom;

            if (perspective < 0.1) return;

            ctx.fillStyle = `hsla(${(baseHue + s.hue) % 360}, 80%, 95%, ${0.8 * perspective})`;
            ctx.beginPath();
            ctx.arc(sx, sy, s.size * perspective * zoom, 0, Math.PI * 2);
            ctx.fill();

            // Kp Discharges
            if (INTERP.kp > 6.5 && Math.random() > 0.9997) {
                ctx.strokeStyle = "rgba(255,255,255,0.4)";
                ctx.lineWidth = 0.5;
                ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (Math.random() - 0.5) * 120, sy); ctx.stroke();
            }
        });

        ctx.restore();
    }
}

const singularity = new Galaxy();

/* ===== DATA HUB & APIS ===== */

async function syncAPI() {
    try {
        const rs = await fetch('https://services.swpc.noaa.gov/json/solar-cycle/predicted-solar-cycle.json');
        const ds = await rs.json();
        const l = ds[ds.length - 1];
        STATE.solar.ssn = l.predicted_ssn || 60;
        STATE.solar.sf = 0.7 + (STATE.solar.ssn / 120);
        STATE.solar.flux = 100 + STATE.solar.ssn;
        STATE.solar.kp = 1 + Math.floor(Math.random() * 8);

        const rw = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=50.45&longitude=30.52&current=temperature_2m,relative_humidity_2m,soil_temperature_0cm,surface_pressure,wind_speed_10m`);
        const dw = await rw.json();
        if (dw.current) {
            STATE.earth.airT = dw.current.temperature_2m || 15;
            STATE.earth.airH = dw.current.relative_humidity_2m || 50;
            STATE.earth.soilT = dw.current.soil_temperature_0cm || 10;
            STATE.earth.press = dw.current.surface_pressure || 1013;
            STATE.earth.windS = dw.current.wind_speed_10m || 2;
        }
    } catch (e) { }
}

function morph() {
    const lerp = (a, b) => a + (b - a) * 0.05;
    INTERP.ssn = lerp(INTERP.ssn, STATE.solar.ssn);
    INTERP.sf = lerp(INTERP.sf, STATE.solar.sf);
    INTERP.kp = lerp(INTERP.kp, STATE.solar.kp);
    INTERP.flux = lerp(INTERP.flux, STATE.solar.flux);
    INTERP.airT = lerp(INTERP.airT, STATE.earth.airT);
    INTERP.airH = lerp(INTERP.airH, STATE.earth.airH);
    INTERP.soilT = lerp(INTERP.soilT, STATE.earth.soilT);
    INTERP.press = lerp(INTERP.press, STATE.earth.press);
    INTERP.windS = lerp(INTERP.windS, STATE.earth.windS);
}

function updateHUD() {
    const now = new Date();
    const elapsed = now - CONFIG.startDate;
    const progress = Math.max(0.1, Math.min(1, elapsed / (CONFIG.targetDate - CONFIG.startDate)));
    STATE.system.progress = progress;
    STATE.system.day = Math.floor(elapsed / 86400000);
    STATE.system.phase = Math.floor(STATE.system.day / CONFIG.phaseDays);

    document.getElementById('day').textContent = STATE.system.day;
    document.getElementById('phase-idx').textContent = STATE.system.phase;
    document.getElementById('cycle').textContent = (progress * 100).toFixed(1);

    document.getElementById('ssn').textContent = INTERP.ssn.toFixed(0);
    document.getElementById('sf').textContent = INTERP.sf.toFixed(2);
    document.getElementById('val-flux').textContent = INTERP.flux.toFixed(1);
    document.getElementById('val-kp').textContent = INTERP.kp.toFixed(1);

    document.getElementById('val-air').textContent = INTERP.airT.toFixed(1);
    document.getElementById('val-soil').textContent = INTERP.soilT.toFixed(1);
    document.getElementById('val-hum').textContent = INTERP.airH.toFixed(0);
    document.getElementById('val-wind').textContent = INTERP.windS.toFixed(1);
    document.getElementById('val-press').textContent = INTERP.press.toFixed(0);
}

/* ===== LOOP ===== */

const stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() * Math.PI * 2 }));
function drawStars() {
    const w = window.innerWidth; const h = window.innerHeight;
    ctxS.fillStyle = "#000"; ctxS.fillRect(0, 0, w, h);
    stars.forEach(s => {
        s.y += 0.00015; if (s.y > 1) s.y = 0;
        const flicker = Math.sin(STATE.system.frame * 0.02 + s.p) * 0.5 + 0.5;
        ctxS.globalAlpha = (0.2 + s.z * 0.8) * flicker;
        ctxS.fillStyle = "#fff";
        ctxS.beginPath(); ctxS.arc(s.x * w, s.y * h, s.z * 1.5, 0, Math.PI * 2); ctxS.fill();
    });
}

function loop() {
    STATE.system.frame++;
    morph();
    updateHUD();
    drawStars();

    ctxG.clearRect(0, 0, window.innerWidth, window.innerHeight);
    singularity.draw(ctxG, window.innerWidth, window.innerHeight);

    requestAnimationFrame(loop);
}

/* ===== START ===== */
resize();
syncAPI();
setInterval(syncAPI, 300000);
loop();

window.takeSnapshot = () => {
    const link = document.createElement('a');
    link.download = `IBONIRIUM_PHASE${STATE.system.phase}.jpg`;
    link.href = cGalaxy.toDataURL('image/jpeg', 0.9);
    link.click();
};
