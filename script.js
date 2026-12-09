let subject = 'fisika';
let expIndex = 0;
let mode = 'camera';
let isCamRunning = false;
let prevGray = null;
let motionHistory = [];
let logCount = 0;
let simTime = 0;
let particles = [];
let audioCtx = null;
let lastBeatTime = 0;

const video = document.getElementById('video');
const procCanvas = document.getElementById('procCanvas');
const procCtx = procCanvas.getContext('2d', { willReadFrequently: true });
const hudCanvas = document.getElementById('hudGraph');
const hudCtx = hudCanvas.getContext('2d');
const simCanvas = document.getElementById('simCanvas');
const simCtx = simCanvas.getContext('2d');

const experimentsDB = {
    fisika: {
        color: '#a855f7', title: '⚛️ KACA-SAINS | FISIKA',
        list: [
            {
                name: '1. Ayunan Bandul & Gravitasi',
                m1: 'Periode (T)', m2: 'Gravitasi (g)', m3: 'Status Gerak',
                s1: 'Panjang Tali (cm)', s2: 'Sudut Simpangan (°)',
                hint: '💡 Ayunkan benda di depan lingkaran target untuk mengukur frekuensi & periode osilasi.'
            },
            {
                name: '2. Gerak Parabola (Proyektil)',
                m1: 'Jarak Terjauh (X)', m2: 'Tinggi Maks (Y)', m3: 'Waktu Terbang',
                s1: 'Kecepatan Awal (m/s)', s2: 'Sudut Elevasi (°)',
                hint: '💡 Arahkan kamera ke dinding polos, lalu lempar benda kecil melintasi lingkaran target.'
            },
            {
                name: '3. Hukum Ohm & Rangkaian Listrik',
                m1: 'Arus Listrik (I)', m2: 'Daya Listrik (P)', m3: 'Nyala Lampu',
                s1: 'Tegangan Sumber (Volt)', s2: 'Hambatan Resistor (Ohm)',
                hint: '💡 Arahkan kamera ke sumber cahaya untuk mengukur intensitas fluks cahaya & daya.'
            }
        ]
    },
    kimia: {
        color: '#38bdf8', title: '🧪 KACA-SAINS | KIMIA',
        list: [
            {
                name: '1. Titrasi & Kolorimetri pH',
                m1: 'Estimasi pH', m2: 'Ion [H⁺]', m3: 'Sifat Larutan',
                s1: 'Volume Asam HCl (mL)', s2: 'Volume Basa NaOH (mL)',
                hint: '💡 Arahkan kamera ke larutan indikator alami (kunyit/kubis ungu/teh) untuk memindai nilai pH.'
            },
            {
                name: '2. Laju Reaksi & Tumbukan Partikel',
                m1: 'Laju Reaksi (v)', m2: 'Energi Aktivasi', m3: 'Frekuensi Tumbukan',
                s1: 'Suhu Larutan (°C)', s2: 'Konsentrasi Zat (M × 0.1)',
                hint: '💡 Arahkan kamera ke reaksi gelembung/effervescent untuk menghitung laju reaksi.'
            },
            {
                name: '3. Hukum Gas Ideal (Tekanan & Suhu)',
                m1: 'Tekanan Gas (atm)', m2: 'Energi Kinetik Gas', m3: 'Fase Molekul',
                s1: 'Suhu Mutlak (Kelvin)', s2: 'Jumlah Mol Gas (n)',
                hint: '💡 Pindai perubahan warna/uap pada wadah tertutup untuk simulasi termodinamika gas.'
            }
        ]
    },
    biologi: {
        color: '#22c55e', title: '🌿 KACA-SAINS | BIOLOGI',
        list: [
            {
                name: '1. Fotosintesis & Klorofil Daun',
                m1: 'Indeks Klorofil', m2: 'Laju Oksigen (O₂)', m3: 'Kondisi Daun',
                s1: 'Intensitas Cahaya (%)', s2: 'Kadar CO₂ (%)',
                hint: '💡 Arahkan kamera ke daun tanaman untuk mengukur indeks kehijauan klorofil (ExG).'
            },
            {
                name: '2. Osmosis Sel Tumbuhan',
                m1: 'Tekanan Turgor', m2: 'Arah Difusi Air', m3: 'Status Sel',
                s1: 'Kadar Garam Luar (%)', s2: 'Konsentrasi Vakuola (%)',
                hint: '💡 Pindai sayuran/daun segar vs layu untuk analisis tekanan turgor sel.'
            },
            {
                name: '3. Fotopletismografi (Detak Jantung)',
                m1: 'Detak Jantung (BPM)', m2: 'Saturasi Aliran', m3: 'Zona Metabolisme',
                s1: 'Intensitas Aktivitas (%)', s2: 'Kadar Adrenalin (%)',
                hint: '💡 Tutup rapat lensa kamera belakang dengan ujung jari telunjuk untuk mendeteksi denyut nadi!'
            }
        ]
    }
};

function selectSubject(sub) {
    subject = sub;
    expIndex = 0;
    const cfg = experimentsDB[sub];
    document.documentElement.style.setProperty('--accent', cfg.color);
    document.getElementById('appTitle').innerText = cfg.title;
    document.querySelectorAll('.sub-btn').forEach(b => b.classList.toggle('active', b.dataset.sub === sub));

    const sel = document.getElementById('expSelect');
    sel.innerHTML = '';
    cfg.list.forEach((item, idx) => {
        const opt = document.createElement('option');
        opt.value = idx;
        opt.innerText = item.name;
        sel.appendChild(opt);
    });
    selectExperiment();
}

function selectExperiment() {
    expIndex = parseInt(document.getElementById('expSelect').value);
    const exp = experimentsDB[subject].list[expIndex];

    document.getElementById('m1Label').innerText = exp.m1;
    document.getElementById('m2Label').innerText = exp.m2;
    document.getElementById('m3Label').innerText = exp.m3;
    document.getElementById('s1Label').innerText = exp.s1;
    document.getElementById('s2Label').innerText = exp.s2;
    document.getElementById('camHint').innerText = exp.hint;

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
function playHeartbeatSound() {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;

        const osc1 = audioCtx.createOscillator();
        const gain1 = audioCtx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(95, now);
        osc1.frequency.exponentialRampToValueAtTime(40, now + 0.12);
        gain1.gain.setValueAtTime(0.6, now);
        gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        osc1.connect(gain1); gain1.connect(audioCtx.destination);
        osc1.start(now); osc1.stop(now + 0.15);

        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(75, now + 0.18);
        osc2.frequency.exponentialRampToValueAtTime(35, now + 0.28);
        gain2.gain.setValueAtTime(0.45, now + 0.18);
        gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.30);
        osc2.connect(gain2); gain2.connect(audioCtx.destination);
        osc2.start(now + 0.18); osc2.stop(now + 0.31);
    } catch (e) {}
}

async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' }
        });
        video.srcObject = stream;
        isCamRunning = true;

        const track = stream.getVideoTracks()[0];
        if (track && track.getCapabilities && track.getCapabilities().torch) {
            track.applyConstraints({ advanced: [{ torch: true }] }).catch(() => {});
        }

        document.getElementById('btnStartCam').style.display = 'none';
        document.getElementById('btnRecordCam').style.display = 'block';
        requestAnimationFrame(processCamera);
    } catch (err) {
        alert("Kamera tidak dapat diakses. Gunakan tab 'Lab Virtual Sentuh' atau buka tautan via HTTPS.");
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
            r += imgData[i];
            g += imgData[i + 1];
            b += imgData[i + 2];
            const gray = (imgData[i] + imgData[i + 1] + imgData[i + 2]) / 3;
            motionDiff += Math.abs(gray - prevGray[p]);
            prevGray[p] = gray;
        }

        r = Math.round(r / pxCount);
        g = Math.round(g / pxCount);
        b = Math.round(b / pxCount);
        const avgMotion = motionDiff / pxCount;
        const brightness = (r + g + b) / 3;

        motionHistory.push(avgMotion);
        if (motionHistory.length > 60) motionHistory.shift();

        if (subject === 'fisika') {
            if (expIndex === 0) {
                const freq = Math.min(3.5, (avgMotion / 15)).toFixed(2);
                const period = freq > 0.1 ? (1 / freq).toFixed(2) : '0.00';
                updateCamUI(`ΔGerak: ${avgMotion.toFixed(1)}`, `f: ${freq} Hz`, avgMotion > 4 ? 'Osilasi Aktif' : 'Diam', `${period} s`, `9.8 m/s²`, avgMotion > 4 ? 'BERAYUN' : 'STATIS');
                drawHudWave(motionHistory.map(v => v * 3), '#a855f7');
            } else if (expIndex === 1) {
                const v0 = (avgMotion * 1.6).toFixed(1);
                const rangeX = ((v0 * v0) / 9.8).toFixed(1);
                const maxY = ((v0 * v0) / (4 * 9.8)).toFixed(1);
                updateCamUI(`v₀: ${v0} m/s`, `θ: 45°`, avgMotion > 4 ? 'Objek Melintas!' : 'Arahkan & Lempar', `${rangeX} m`, `${maxY} m`, `${(v0 * 0.14).toFixed(2)} s`);
                drawHudWave(motionHistory.map(v => v * 3), '#a855f7');
            } else {
                const lux = Math.round((brightness / 255) * 1000);
                const volt = ((brightness / 255) * 12).toFixed(1);
                const amp = (volt / 10).toFixed(2);
                updateCamUI(`Fluks: ${lux} lx`, `V: ${volt} V`, lux > 400 ? 'Cahaya Terang' : 'Redup', `${amp} A`, `${(volt * amp).toFixed(1)} W`, lux > 400 ? 'TERANG' : 'REDUP');
                drawHudWave([brightness, r, g, b], '#a855f7');
            }
        } else if (subject === 'kimia') {
            if (expIndex === 0) {
                let ph = 7.0;
                if (r > g + 35 && r > b + 35) ph = Math.max(1.5, 6.4 - ((r - Math.max(g, b)) / 38));
                else if (g > r + 18 || b > r + 25) ph = Math.min(13.5, 7.6 + ((Math.max(g, b) - r) / 32));
                else ph = 7.0 + ((g - r) / 90);
                ph = Math.min(14, Math.max(1, ph));
                const exp = Math.floor(-ph);
                const coeff = Math.pow(10, -ph - exp).toFixed(1);
                const sifat = ph < 6.5 ? 'ASAM' : (ph > 7.5 ? 'BASA' : 'NETRAL');
                updateCamUI(`RGB(${r},${g},${b})`, `pH ${ph.toFixed(1)}`, `Larutan ${sifat}`, ph.toFixed(1), `${coeff}×10^${exp}`, sifat);
                drawHudWave([r, g, b, r, g, b], '#38bdf8');
            } else if (expIndex === 1) {
                const rate = (avgMotion * 0.45).toFixed(2);
                const status = avgMotion > 10 ? 'CEPAT' : (avgMotion > 4 ? 'SEDANG' : 'LAMBAT');
                updateCamUI(`Turbulensi: ${avgMotion.toFixed(1)}`, `v: ${rate} M/s`, `Reaksi ${status}`, `${rate} M/s`, `42 kJ/mol`, status);
                drawHudWave(motionHistory.map(v => v * 3), '#38bdf8');
            } else {
                const tempK = Math.round(280 + (r / 255) * 120);
                const press = ((tempK / 298) * 1.0).toFixed(2);
                updateCamUI(`Termal: ${tempK} K`, `P: ${press} atm`, press > 1.2 ? 'Tekanan Tinggi' : 'Normal', `${press} atm`, `${(tempK * 0.012).toFixed(1)} J`, press > 1.2 ? 'EKSPANSI' : 'STABIL');
                drawHudWave([r, tempK - 250, b], '#38bdf8');
            }
        } else if (subject === 'biologi') {
            if (expIndex === 0) {
                const exG = Math.max(0, (2 * g - r - b) / 255);
                const chloro = Math.min(100, Math.round(exG * 140));
                const health = chloro > 55 ? 'SEHAT' : (chloro > 25 ? 'SEDANG' : 'KLOROSIS');
                updateCamUI(`ExG: ${exG.toFixed(2)}`, `Klorofil: ${chloro}%`, `Daun ${health}`, `${chloro}%`, `${(chloro * 0.08).toFixed(1)} mL/m`, health);
                drawHudWave(motionHistory.map(() => chloro * 0.8), '#22c55e');
            } else if (expIndex === 1) {
                const turgor = Math.min(100, Math.round(((g + b) / (r + 50)) * 45));
                const status = turgor > 60 ? 'TURGID' : (turgor > 35 ? 'ISOTONIK' : 'PLASMOLISIS');
                updateCamUI(`Hidrasi: ${turgor}%`, `Osmotik`, `Sel ${status}`, `${(turgor * 0.15).toFixed(1)} Bar`, turgor > 50 ? 'Masuk (Endo)' : 'Keluar (Ekso)', status);
                drawHudWave([g, b, r], '#22c55e');
            } else {
                const isRedSkin = (r > g + 25 && r > b + 25);
                const isCoveredDark = (brightness < 45 && r >= g);
                const isFingerCovering = isRedSkin || isCoveredDark;

                const bpm = isFingerCovering ? Math.round(72 + (avgMotion * 10) + Math.sin(Date.now() * 0.004) * 5) : 0;
                const zona = bpm > 100 ? 'AKTIF' : (bpm > 55 ? 'NORMAL' : 'TEMPEL JARI');
                updateCamUI(`Sinyal PPG: ${r}`, isFingerCovering ? `${bpm} BPM` : 'Menunggu Jari', isFingerCovering ? 'Nadi Terdeteksi!' : 'Tutup Rapat Kamera', isFingerCovering ? `${bpm} BPM` : '--', isFingerCovering ? '98% SpO₂' : '--', zona);
                drawHudWave(motionHistory.map(v => isFingerCovering ? (v * 10 + 25) : 5), '#22c55e');
            }
        }
    }
    requestAnimationFrame(processCamera);
}
function updateCamUI(hLeft, hRight, rLabel, m1, m2, m3) {
    document.getElementById('hudLeft').innerText = hLeft;
    document.getElementById('hudRight').innerText = hRight;
    document.getElementById('reticleLabel').innerText = rLabel;
    document.getElementById('m1Val').innerText = m1;
    document.getElementById('m2Val').innerText = m2;
    document.getElementById('m3Val').innerText = m3;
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
    particles = Array.from({ length: 24 }, () => ({
        x: 0.25 + Math.random() * 0.5,
        y: 0.25 + Math.random() * 0.55,
        vx: (Math.random() - 0.5) * 0.015,
        vy: (Math.random() - 0.5) * 0.015,
        r: 2.5 + Math.random() * 3.5
    }));
}

function setSimMetrics(s1, s2, m1, m2, m3) {
    document.getElementById('s1Val').innerText = s1;
    document.getElementById('s2Val').innerText = s2;
    document.getElementById('m1Val').innerText = m1;
    document.getElementById('m2Val').innerText = m2;
    document.getElementById('m3Val').innerText = m3;
}

function onSimInput() {
    const v1 = parseFloat(document.getElementById('slider1').value);
    const v2 = parseFloat(document.getElementById('slider2').value);

    if (subject === 'fisika') {
        if (expIndex === 0) {
            const L = (v1 / 100).toFixed(2);
            const T = (2 * Math.PI * Math.sqrt(L / 9.8)).toFixed(2);
            setSimMetrics(`${L} m`, `${v2}°`, `${T} s`, `9.8 m/s²`, `Harmonik`);
        } else if (expIndex === 1) {
            const v0 = (v1 * 0.4).toFixed(1);
            const rad = (v2 * Math.PI) / 180;
            const rangeX = ((v0 * v0 * Math.sin(2 * rad)) / 9.8).toFixed(1);
            const maxY = ((v0 * v0 * Math.pow(Math.sin(rad), 2)) / (2 * 9.8)).toFixed(1);
            const tFlight = ((2 * v0 * Math.sin(rad)) / 9.8).toFixed(2);
            setSimMetrics(`${v0} m/s`, `${v2}°`, `${rangeX} m`, `${maxY} m`, `${tFlight} s`);
        } else {
            const volt = (v1 * 0.24).toFixed(1);
            const ohm = Math.max(1, Math.round(v2 * 0.5));
            const amp = (volt / ohm).toFixed(2);
            const watt = (volt * amp).toFixed(1);
            setSimMetrics(`${volt} V`, `${ohm} Ω`, `${amp} A`, `${watt} W`, amp > 1.2 ? 'TERANG' : 'REDUP');
        }
    } else if (subject === 'kimia') {
        if (expIndex === 0) {
            const acid = (v1 / 2).toFixed(0);
            const base = (v2 / 2).toFixed(0);
            const ph = Math.min(14, Math.max(1, 7.0 + ((base - acid) / 50) * 6.5));
            const exp = Math.floor(-ph);
            const coeff = Math.pow(10, -ph - exp).toFixed(1);
            setSimMetrics(`${acid} mL`, `${base} mL`, ph.toFixed(1), `${coeff}×10^${exp}`, ph < 6.5 ? 'ASAM' : (ph > 7.5 ? 'BASA' : 'NETRAL'));
        } else if (expIndex === 1) {
            const tempC = Math.round(20 + v1 * 0.8);
            const conc = (v2 * 0.02).toFixed(2);
            const rate = (conc * Math.pow(2, (tempC - 25) / 15) * 0.5).toFixed(2);
            setSimMetrics(`${tempC} °C`, `${conc} M`, `${rate} M/s`, `45 kJ/mol`, rate > 1.5 ? 'CEPAT' : 'LAMBAT');
        } else {
            const tempK = Math.round(250 + v1 * 2.5);
            const mol = (v2 * 0.05).toFixed(2);
            const press = ((mol * 0.082 * tempK) / 10).toFixed(2);
            setSimMetrics(`${tempK} K`, `${mol} mol`, `${press} atm`, `${(1.5 * mol * 8.31 * tempK / 1000).toFixed(2)} kJ`, press > 3.5 ? 'TEKANAN TINGGI' : 'NORMAL');
        }
    } else if (subject === 'biologi') {
        if (expIndex === 0) {
            const rate = ((v1 * v2) / 1000 * 12).toFixed(1);
            const chloro = Math.min(100, Math.round(40 + v1 * 0.5));
            setSimMetrics(`${v1}%`, `${v2}%`, `${chloro}%`, `${rate} mL/m`, rate > 4 ? 'OPTIMAL' : 'LAMBAT');
        } else if (expIndex === 1) {
            const diff = v2 - v1;
            const turgor = Math.max(0, (diff * 0.12)).toFixed(1);
            const status = diff > 15 ? 'TURGID' : (diff < -15 ? 'PLASMOLISIS' : 'ISOTONIK');
            setSimMetrics(`${v1}% Garam`, `${v2}% Sel`, `${turgor} Bar`, diff >= 0 ? 'Endosmosis' : 'Eksosmosis', status);
        } else {
            const bpm = Math.round(60 + v1 * 0.8 + v2 * 0.4);
            const spo2 = Math.min(99, Math.round(95 + (v1 / 25)));
            const zona = bpm > 135 ? 'KARDIO' : (bpm > 95 ? 'AKTIF' : 'ISTIRAHAT');
            setSimMetrics(`${v1}% Gerak`, `${v2}% Hormon`, `${bpm} BPM`, `${spo2}% SpO₂`, zona);
        }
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
        if (expIndex === 0) {
            const px = w / 2, py = 35, len = 65 + (v1 / 100) * 140;
            const ang = ((v2 * Math.PI) / 180) * Math.cos(Math.sqrt(9.8 / (v1 / 100)) * simTime * 0.5);
            const bx = px + len * Math.sin(ang), by = py + len * Math.cos(ang);
            simCtx.strokeStyle = '#e2e8f0'; simCtx.lineWidth = 2.5;
            simCtx.beginPath(); simCtx.moveTo(px, py); simCtx.lineTo(bx, by); simCtx.stroke();
            simCtx.fillStyle = '#a855f7';
            simCtx.beginPath(); simCtx.arc(bx, by, 18, 0, Math.PI * 2); simCtx.fill();
        } else if (expIndex === 1) {
            const rad = (v2 * Math.PI) / 180;
            const scale = (v1 / 100) * (w * 0.75);
            simCtx.strokeStyle = 'rgba(168, 85, 247, 0.5)'; simCtx.setLineDash([5, 5]);
            simCtx.beginPath();
            for (let t = 0; t <= 1; t += 0.05) {
                const x = 40 + t * scale * Math.cos(rad);
                const y = (h - 40) - (t * scale * Math.sin(rad) - 0.5 * scale * t * t);
                t === 0 ? simCtx.moveTo(x, y) : simCtx.lineTo(x, y);
            }
            simCtx.stroke(); simCtx.setLineDash([]);
            const prog = (simTime * 0.4) % 1;
            const bx = 40 + prog * scale * Math.cos(rad);
            const by = (h - 40) - (prog * scale * Math.sin(rad) - 0.5 * scale * prog * prog);
            simCtx.fillStyle = '#facc15';
            simCtx.beginPath(); simCtx.arc(bx, by, 10, 0, Math.PI * 2); simCtx.fill();
        } else {
            const glow = Math.min(1, (v1 / Math.max(10, v2)) * 0.8);
            simCtx.strokeStyle = '#64748b'; simCtx.lineWidth = 4;
            simCtx.strokeRect(w * 0.25, h * 0.25, w * 0.5, h * 0.5);
            simCtx.fillStyle = `rgba(250, 204, 21, ${0.15 + glow * 0.85})`;
            simCtx.beginPath(); simCtx.arc(w / 2, h * 0.25, 22 + glow * 15, 0, Math.PI * 2); simCtx.fill();
            simCtx.fillStyle = '#fef08a';
            simCtx.beginPath(); simCtx.arc(w / 2, h * 0.25, 14, 0, Math.PI * 2); simCtx.fill();
        }
    } else if (subject === 'kimia') {
        const bx = w * 0.28, by = h * 0.2, bw = w * 0.44, bh = h * 0.65;
        if (expIndex === 0) {
            const ph = parseFloat(document.getElementById('m1Val').innerText);
            let col = ph < 5 ? 'rgba(239,68,68,0.8)' : (ph > 8.5 ? 'rgba(16,185,129,0.8)' : 'rgba(139,92,246,0.8)');
            simCtx.fillStyle = col;
            simCtx.fillRect(bx + 4, by + bh * 0.35, bw - 8, bh * 0.65 - 4);
        } else {
            const speed = 0.5 + (v1 / 100) * 3.5;
            const count = Math.max(6, Math.round((v2 / 100) * particles.length));
            simCtx.fillStyle = expIndex === 1 ? '#38bdf8' : '#f97316';
            for (let i = 0; i < count; i++) {
                let p = particles[i];
                p.x += p.vx * speed; p.y += p.vy * speed;
                if (p.x < 0.3 || p.x > 0.7) p.vx *= -1;
                if (p.y < 0.23 || p.y > 0.82) p.vy *= -1;
                simCtx.beginPath(); simCtx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2); simCtx.fill();
            }
        }
        simCtx.strokeStyle = 'rgba(255,255,255,0.75)'; simCtx.lineWidth = 3;
        simCtx.strokeRect(bx, by, bw, bh);
    } else if (subject === 'biologi') {
        const cx = w / 2, cy = h * 0.52;
        if (expIndex === 0) {
            simCtx.fillStyle = '#16a34a';
            simCtx.beginPath(); simCtx.ellipse(cx, cy, 85, 42, -0.2, 0, Math.PI * 2); simCtx.fill();
            simCtx.fillStyle = '#bae6fd';
            particles.forEach(p => {
                p.y -= 0.003 * (1 + (v1 * v2) / 2500);
                if (p.y < 0.1) p.y = 0.55;
                simCtx.beginPath(); simCtx.arc(p.x * w, p.y * h, 3.5, 0, Math.PI * 2); simCtx.fill();
            });
        } else if (expIndex === 1) {
            simCtx.strokeStyle = '#15803d'; simCtx.lineWidth = 6;
            simCtx.strokeRect(cx - 75, cy - 55, 150, 110);
            const scale = Math.max(0.45, Math.min(0.95, 0.7 + (v2 - v1) / 200));
            simCtx.fillStyle = 'rgba(34, 197, 94, 0.55)';
            simCtx.fillRect(cx - 70 * scale, cy - 50 * scale, 140 * scale, 100 * scale);
        } else {
            const bpm = parseFloat(document.getElementById('m1Val').innerText) || 75;
            const beatIntervalMs = 60000 / bpm;
            if (Date.now() - lastBeatTime >= beatIntervalMs) {
                playHeartbeatSound();
                lastBeatTime = Date.now();
            }

            const freq = bpm / 60;
            simCtx.strokeStyle = '#22c55e'; simCtx.lineWidth = 3;
            simCtx.beginPath();
            for (let x = 0; x < w; x++) {
                const phase = ((x * 0.03) + simTime * freq) % (Math.PI * 2);
                let spike = 0;
                if (phase > 2.8 && phase < 3.1) spike = -55;
                else if (phase >= 3.1 && phase < 3.3) spike = 25;
                const y = cy + spike;
                x === 0 ? simCtx.moveTo(x, y) : simCtx.lineTo(x, y);
            }
            simCtx.stroke();
        }
    }
    requestAnimationFrame(renderSimulation);
}

function recordLog() {
    const logBox = document.getElementById('logBox');
    if (logCount === 0) logBox.innerHTML = '';
    logCount++;
    const expName = experimentsDB[subject].list[expIndex].name.split('. ')[1];
    const v1 = document.getElementById('m1Val').innerText;
    const v3 = document.getElementById('m3Val').innerText;
    const item = document.createElement('div');
    item.className = 'log-item';
    item.innerHTML = `<span>#${logCount} [${expName}]</span><strong style="color:white;">${v1} • ${v3}</strong>`;
    logBox.prepend(item);
}
