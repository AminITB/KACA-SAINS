let subject = 'fisika';
let mode = 'camera';
let isCamRunning = false;
let prevGray = null;
let motionHistory = [];
let logCount = 0;
let simTime = 0;
let particles = [];

const video = document.getElementById('video');
const procCanvas = document.getElementById('procCanvas');
const procCtx = procCanvas.getContext('2d', { willReadFrequently: true });
const hudCanvas = document.getElementById('hudGraph');
const hudCtx = hudCanvas.getContext('2d');
const simCanvas = document.getElementById('simCanvas');
const simCtx = simCanvas.getContext('2d');

const subjectConfig = {
    fisika: {
        color: '#a855f7', title: '⚛️ KACA-SAINS | FISIKA',
        m1: 'Periode (T)', m2: 'Gravitasi (g)', m3: 'Status Gerak',
        s1: 'Panjang Tali Bandul (L)', s2: 'Sudut Simpangan Awal (θ)',
        hint: '💡 Ayunkan benda di depan lingkaran target kamera untuk melacak frekuensi & periode osilasi secara real-time.'
    },
    kimia: {
        color: '#38bdf8', title: '🧪 KACA-SAINS | KIMIA',
        m1: 'Estimasi pH', m2: 'Ion [H⁺]', m3: 'Sifat Larutan',
        s1: 'Tetesan Asam HCl (mL)', s2: 'Tetesan Basa NaOH (mL)',
        hint: '💡 Arahkan target kamera ke larutan indikator alami (kunyit/kubis ungu/teh) untuk mengukur pH & spektrum warna.'
    },
    biologi: {
        color: '#22c55e', title: '🌿 KACA-SAINS | BIOLOGI',
        m1: 'Indeks Klorofil', m2: 'Laju O₂', m3: 'Kondisi Daun',
        s1: 'Intensitas Cahaya (%)', s2: 'Kadar CO₂ Lingkungan (%)',
        hint: '💡 Arahkan kamera ke permukaan daun tanaman untuk memindai indeks klorofil & kesehatan jaringan fotosintesis.'
    }
};

function selectSubject(sub) {
    subject = sub;
    const cfg = subjectConfig[sub];
    document.documentElement.style.setProperty('--accent', cfg.color);
    document.getElementById('appTitle').innerText = cfg.title;
    document.getElementById('statusBadge').innerText = sub.toUpperCase();
    document.getElementById('camHint').innerText = cfg.hint;

    document.querySelectorAll('.sub-btn').forEach(b => b.classList.toggle('active', b.dataset.sub === sub));
    document.getElementById('m1Label').innerText = cfg.m1;
    document.getElementById('m2Label').innerText = cfg.m2;
    document.getElementById('m3Label').innerText = cfg.m3;
    document.getElementById('s1Label').innerText = cfg.s1;
    document.getElementById('s2Label').innerText = cfg.s2;

    initParticles();
    onSimInput();
}

function switchMode(newMode) {
    mode = newMode;
    document.getElementById('tabCam').classList.toggle('active', mode === 'camera');
    document.getElementById('tabSim').classList.toggle('active', mode === 'sim');

    if (mode === 'camera') {
        document.getElementById('cameraView').style.display = 'block';
        simCanvas.style.display = 'none';
        document.getElementById('camControls').style.display = 'block';
        document.getElementById('simControls').style.display = 'none';
    } else {
        document.getElementById('cameraView').style.display = 'none';
        simCanvas.style.display = 'block';
        document.getElementById('camControls').style.display = 'none';
        document.getElementById('simControls').style.display = 'block';
        initParticles();
        onSimInput();
        requestAnimationFrame(renderSimulation);
    }
}
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.srcObject = stream;
        isCamRunning = true;
        document.getElementById('btnStartCam').style.display = 'none';
        document.getElementById('btnRecordCam').style.display = 'block';
        requestAnimationFrame(processCamera);
    } catch (err) {
        alert("Kamera tidak dapat diakses. Silakan gunakan tab 'Lab Virtual Sentuh' atau buka tautan via HTTPS.");
    }
}

function processCamera() {
    if (!isCamRunning || mode !== 'camera') return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
        procCanvas.width = 160;
        procCanvas.height = 120;
        procCtx.drawImage(video, 0, 0, 160, 120);

        const imgData = procCtx.getImageData(70, 45, 20, 20).data;
        let r = 0, g = 0, b = 0, motionDiff = 0;
        const pxCount = imgData.length / 4;

        if (!prevGray) prevGray = new Float32Array(pxCount);

        for (let i = 0, p = 0; i < imgData.length; i += 4, p++) {
            r += imgData[i]; g += imgData[i + 1]; b += imgData[i + 2];
            const gray = (imgData[i] + imgData[i + 1] + imgData[i + 2]) / 3;
            motionDiff += Math.abs(gray - prevGray[p]);
            prevGray[p] = gray;
        }

        r = Math.round(r / pxCount);
        g = Math.round(g / pxCount);
        b = Math.round(b / pxCount);
        const avgMotion = motionDiff / pxCount;

        motionHistory.push(avgMotion);
        if (motionHistory.length > 60) motionHistory.shift();

        if (subject === 'fisika') {
            const freq = Math.min(3.5, (avgMotion / 18)).toFixed(2);
            const period = freq > 0.1 ? (1 / freq).toFixed(2) : '0.00';
            document.getElementById('hudLeft').innerText = `ΔGerak: ${avgMotion.toFixed(1)} px/f`;
            document.getElementById('hudRight').innerText = `f: ${freq} Hz`;
            document.getElementById('reticleLabel').innerText = avgMotion > 6 ? 'Osilasi Terdeteksi' : 'Objek Diam';

            document.getElementById('m1Val').innerText = `${period} s`;
            document.getElementById('m2Val').innerText = `9.8 m/s²`;
            document.getElementById('m3Val').innerText = avgMotion > 6 ? 'BERGERAK' : 'STATIS';
            drawHudWave(motionHistory.map(v => v * 3), '#a855f7');

        } else if (subject === 'kimia') {
            let ph = 7.0;
            if (r > g + 35 && r > b + 35) ph = Math.max(1.5, 6.4 - ((r - Math.max(g, b)) / 38));
            else if (g > r + 18 || b > r + 25) ph = Math.min(13.5, 7.6 + ((Math.max(g, b) - r) / 32));
            else ph = 7.0 + ((g - r) / 90);
            ph = Math.min(14, Math.max(1, ph));

            const exp = Math.floor(-ph);
            const coeff = Math.pow(10, -ph - exp).toFixed(1);
            const sifat = ph < 6.5 ? 'ASAM' : (ph > 7.5 ? 'BASA' : 'NETRAL');

            document.getElementById('hudLeft').innerText = `RGB(${r},${g},${b})`;
            document.getElementById('hudRight').innerText = `pH ${ph.toFixed(1)}`;
            document.getElementById('reticleLabel').innerText = `Larutan ${sifat}`;

            document.getElementById('m1Val').innerText = ph.toFixed(1);
            document.getElementById('m2Val').innerText = `${coeff}×10^${exp}`;
            document.getElementById('m3Val').innerText = sifat;
            drawHudWave([r, g, b, r, g, b], '#38bdf8');

        } else if (subject === 'biologi') {
            const exG = Math.max(0, (2 * g - r - b) / 255);
            const chloroIndex = Math.min(100, Math.round(exG * 140));
            const o2Rate = (chloroIndex * 0.08).toFixed(1);
            const health = chloroIndex > 55 ? 'SEHAT' : (chloroIndex > 25 ? 'SEDANG' : 'KLOROSIS');

            document.getElementById('hudLeft').innerText = `ExG: ${exG.toFixed(2)}`;
            document.getElementById('hudRight').innerText = `Klorofil: ${chloroIndex}%`;
            document.getElementById('reticleLabel').innerText = `Jaringan ${health}`;

            document.getElementById('m1Val').innerText = `${chloroIndex}%`;
            document.getElementById('m2Val').innerText = `${o2Rate} mL/m`;
            document.getElementById('m3Val').innerText = health;
            drawHudWave(motionHistory.map(() => chloroIndex * 0.8), '#22c55e');
        }
    }
    requestAnimationFrame(processCamera);
}

function drawHudWave(dataArr, color) {
    hudCanvas.width = hudCanvas.offsetWidth;
    hudCanvas.height = hudCanvas.offsetHeight;
    const w = hudCanvas.width, h = hudCanvas.height;
    hudCtx.clearRect(0, 0, w, h);
    hudCtx.beginPath();
    hudCtx.strokeStyle = color;
    hudCtx.lineWidth = 2;

    for (let x = 0; x < w; x++) {
        const idx = Math.floor((x / w) * dataArr.length);
        const val = dataArr[idx] || 10;
        const y = (h / 2) + Math.sin(x * 0.08 + Date.now() * 0.006) * Math.min(h * 0.4, val * 0.3);
        if (x === 0) hudCtx.moveTo(x, y);
        else hudCtx.lineTo(x, y);
    }
    hudCtx.stroke();
}
function initParticles() {
    particles = Array.from({ length: 20 }, () => ({
        x: 0.3 + Math.random() * 0.4,
        y: 0.3 + Math.random() * 0.5,
        r: 2 + Math.random() * 4,
        v: 0.002 + Math.random() * 0.004
    }));
}

function onSimInput() {
    const v1 = parseFloat(document.getElementById('slider1').value);
    const v2 = parseFloat(document.getElementById('slider2').value);

    if (subject === 'fisika') {
        const L = (v1 / 100).toFixed(2);
        const T = (2 * Math.PI * Math.sqrt(L / 9.8)).toFixed(2);
        document.getElementById('s1Val').innerText = `${L} m`;
        document.getElementById('s2Val').innerText = `${v2}°`;
        document.getElementById('m1Val').innerText = `${T} s`;
        document.getElementById('m2Val').innerText = `9.8 m/s²`;
        document.getElementById('m3Val').innerText = `Harmonik`;
    } else if (subject === 'kimia') {
        const acid = (v1 / 2).toFixed(0);
        const base = (v2 / 2).toFixed(0);
        const ph = Math.min(14, Math.max(1, 7.0 + ((base - acid) / 50) * 6.5));
        const exp = Math.floor(-ph);
        const coeff = Math.pow(10, -ph - exp).toFixed(1);
        document.getElementById('s1Val').innerText = `${acid} mL`;
        document.getElementById('s2Val').innerText = `${base} mL`;
        document.getElementById('m1Val').innerText = ph.toFixed(1);
        document.getElementById('m2Val').innerText = `${coeff}×10^${exp}`;
        document.getElementById('m3Val').innerText = ph < 6.5 ? 'ASAM' : (ph > 7.5 ? 'BASA' : 'NETRAL');
    } else if (subject === 'biologi') {
        const light = v1;
        const co2 = v2;
        const rate = ((light * co2) / 1000 * 12).toFixed(1);
        const chloro = Math.min(100, Math.round(40 + light * 0.5));
        document.getElementById('s1Val').innerText = `${light}%`;
        document.getElementById('s2Val').innerText = `${co2}%`;
        document.getElementById('m1Val').innerText = `${chloro}%`;
        document.getElementById('m2Val').innerText = `${rate} mL/m`;
        document.getElementById('m3Val').innerText = rate > 4 ? 'OPTIMAL' : 'LAMBAT';
    }
}

function renderSimulation() {
    if (mode !== 'sim') return;
    simCanvas.width = simCanvas.offsetWidth;
    simCanvas.height = simCanvas.offsetHeight;
    const w = simCanvas.width, h = simCanvas.height;
    simCtx.clearRect(0, 0, w, h);

    const v1 = parseFloat(document.getElementById('slider1').value);
    const v2 = parseFloat(document.getElementById('slider2').value);
    simTime += 0.04;

    if (subject === 'fisika') {
        const pivotX = w / 2, pivotY = 40;
        const lengthPx = 70 + (v1 / 100) * 140;
        const maxAngle = (v2 * Math.PI) / 180;
        const omega = Math.sqrt(9.8 / (v1 / 100));
        const angle = maxAngle * Math.cos(omega * simTime * 0.5);

        const bobX = pivotX + lengthPx * Math.sin(angle);
        const bobY = pivotY + lengthPx * Math.cos(angle);

        simCtx.setLineDash([4, 4]);
        simCtx.strokeStyle = 'rgba(255,255,255,0.2)';
        simCtx.beginPath(); simCtx.moveTo(pivotX, pivotY); simCtx.lineTo(pivotX, pivotY + lengthPx + 20); simCtx.stroke();
        simCtx.setLineDash([]);

        simCtx.strokeStyle = '#e2e8f0'; simCtx.lineWidth = 2.5;
        simCtx.beginPath(); simCtx.moveTo(pivotX, pivotY); simCtx.lineTo(bobX, bobY); simCtx.stroke();

        simCtx.fillStyle = '#a855f7';
        simCtx.beginPath(); simCtx.arc(bobX, bobY, 18, 0, Math.PI * 2); simCtx.fill();
        simCtx.strokeStyle = 'white'; simCtx.stroke();

    } else if (subject === 'kimia') {
        const ph = parseFloat(document.getElementById('m1Val').innerText);
        let fillCol = 'rgba(139, 92, 246, 0.75)';
        if (ph < 4.5) fillCol = 'rgba(239, 68, 68, 0.78)';
        else if (ph < 6.5) fillCol = 'rgba(217, 70, 239, 0.78)';
        else if (ph > 9.5) fillCol = 'rgba(234, 179, 8, 0.78)';
        else if (ph > 7.5) fillCol = 'rgba(16, 185, 129, 0.78)';

        const bx = w * 0.3, by = h * 0.2, bw = w * 0.4, bh = h * 0.68;
        simCtx.fillStyle = fillCol;
        simCtx.fillRect(bx + 4, by + bh * 0.35, bw - 8, bh * 0.65 - 4);

        simCtx.fillStyle = 'rgba(255,255,255,0.4)';
        particles.forEach(p => {
            p.y -= p.v;
            if (p.y < 0.45) p.y = 0.85;
            simCtx.beginPath(); simCtx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2); simCtx.fill();
        });

        simCtx.strokeStyle = 'rgba(255,255,255,0.7)'; simCtx.lineWidth = 3;
        simCtx.strokeRect(bx, by, bw, bh);

    } else if (subject === 'biologi') {
        const cx = w / 2, cy = h * 0.55;
        simCtx.fillStyle = `rgba(250, 204, 21, ${0.05 + (v1 / 100) * 0.25})`;
        simCtx.beginPath(); simCtx.moveTo(cx - 40, 0); simCtx.lineTo(cx + 40, 0); simCtx.lineTo(cx + 120, h); simCtx.lineTo(cx - 120, h); simCtx.fill();

        simCtx.fillStyle = '#16a34a';
        simCtx.beginPath();
        simCtx.ellipse(cx, cy, 85, 42, -0.2, 0, Math.PI * 2);
        simCtx.fill();
        simCtx.strokeStyle = '#86efac'; simCtx.lineWidth = 2;
        simCtx.beginPath(); simCtx.moveTo(cx - 80, cy + 16); simCtx.lineTo(cx + 80, cy - 16); simCtx.stroke();

        const speedFactor = (v1 * v2) / 2500;
        simCtx.fillStyle = '#bae6fd';
        particles.forEach(p => {
            p.y -= p.v * (0.3 + speedFactor * 2);
            if (p.y < 0.1) p.y = 0.55;
            simCtx.beginPath(); simCtx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2); simCtx.fill();
        });
    }

    requestAnimationFrame(renderSimulation);
}

function recordLog() {
    const logBox = document.getElementById('logBox');
    if (logCount === 0) logBox.innerHTML = '';
    logCount++;
    const v1 = document.getElementById('m1Val').innerText;
    const v3 = document.getElementById('m3Val').innerText;
    const item = document.createElement('div');
    item.className = 'log-item';
    item.innerHTML = `<span>#${logCount} [${subject.toUpperCase()}]</span><strong style="color:white;">${v1} • ${v3}</strong>`;
    logBox.prepend(item);
}
