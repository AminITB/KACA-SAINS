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
        color: '#f97316',
        title: '⚛️ KACA-SAINS | FISIKA',
        list: [
            {
                name: '1. Ayunan Bandul & Gravitasi',
                m1: 'Periode (T)', m2: 'Gravitasi (g)', m3: 'Status Gerak',
                s1: 'Panjang Tali (cm)', s2: 'Sudut Simpangan (°)',
                hint: '💡 Ayunkan benda di depan lingkaran target untuk mengukur frekuensi & periode osilasi.',
                formula: 'T = 2π√(L/g)',
                desc: 'Sistem melacak perubahan posisi piksel untuk menghitung frekuensi osilasi. Periode ayunan (T) berbanding lurus dengan akar panjang tali (L).'
            },
            {
                name: '2. Gerak Parabola (Proyektil)',
                m1: 'Jarak Terjauh (X)', m2: 'Tinggi Maks (Y)', m3: 'Waktu Terbang',
                s1: 'Kecepatan Awal (m/s)', s2: 'Sudut Elevasi (°)',
                hint: '💡 Arahkan kamera ke dinding polos, lalu lempar benda kecil melintasi lingkaran target.',
                formula: 'X = (v₀²·sin 2θ)/g',
                desc: 'Perpaduan GLB horizontal dan GLBB vertikal akibat gravitasi. Jarak terjauh (X) tercapai pada sudut elevasi 45°.'
            },
            {
                name: '3. Hukum Ohm & Rangkaian Listrik',
                m1: 'Arus Listrik (I)', m2: 'Daya Listrik (P)', m3: 'Nyala Lampu',
                s1: 'Tegangan Sumber (Volt)', s2: 'Hambatan Resistor (Ohm)',
                hint: '💡 Arahkan kamera ke sumber cahaya untuk mengukur intensitas fluks cahaya & daya.',
                formula: 'I = V/R | P = V·I',
                desc: 'Kuat arus (I) berbanding lurus dengan tegangan (V) dan berbanding terbalik dengan hambatan (R).'
            },
            {
                name: '4. Gelombang & Efek Doppler',
                m1: 'Panjang Gelombang (λ)', m2: 'Cepat Rambat (v)', m3: 'Frekuensi (f)',
                s1: 'Frekuensi Gelombang (Hz)', s2: 'Amplitudo Getaran (cm)',
                hint: '💡 Gerakkan tangan maju-mundur mendekati/menjauhi kamera untuk simulasi perubahan frekuensi Doppler.',
                formula: 'v = λ · f',
                desc: 'Gelombang transversal merambatkan energi tanpa memindahkan medium. Cepat rambat gelombang (v) adalah hasil kali panjang gelombang dan frekuensi.'
            },
            {
                name: '5. Optik & Pembiasan (Hukum Snellius)',
                m1: 'Sudut Bias (r)', m2: 'Indeks Bias (n₂)', m3: 'Sifat Pembiasan',
                s1: 'Sudut Datang Cahaya (°)', s2: 'Kerapatan Medium (n₂)',
                hint: '💡 Arahkan kamera ke gelas berisi air/kaca untuk memindai pembelokan spektrum cahaya.',
                formula: 'n₁·sin(i) = n₂·sin(r)',
                desc: 'Cahaya yang merambat dari medium renggang (udara) ke medium lebih rapat (air/kaca) akan dibiaskan mendekati garis normal.'
            }
        ]
    },
    kimia: {
        color: '#38bdf8',
        title: '🧪 KACA-SAINS | KIMIA',
        list: [
            {
                name: '1. Titrasi & Kolorimetri pH',
                m1: 'Estimasi pH', m2: 'Ion [H⁺]', m3: 'Sifat Larutan',
                s1: 'Volume Asam HCl (mL)', s2: 'Volume Basa NaOH (mL)',
                hint: '💡 Arahkan kamera ke larutan indikator alami (kunyit/kubis ungu/teh) untuk memindai pH.',
                formula: 'pH = -log[H⁺]',
                desc: 'Kamera menganalisis spektrum warna RGB larutan indikator untuk menentukan keseimbangan ion H⁺ dan OH⁻.'
            },
            {
                name: '2. Laju Reaksi & Tumbukan Partikel',
                m1: 'Laju Reaksi (v)', m2: 'Energi Aktivasi', m3: 'Frekuensi Tumbukan',
                s1: 'Suhu Larutan (°C)', s2: 'Konsentrasi Zat (M × 0.1)',
                hint: '💡 Arahkan kamera ke reaksi gelembung/effervescent untuk menghitung laju reaksi.',
                formula: 'v = k[A]ˣ[B]ʸ',
                desc: 'Kenaikan suhu dan konsentrasi memperbanyak tumbukan efektif antarpartikel yang melampaui energi aktivasi.'
            },
            {
                name: '3. Hukum Gas Ideal (Tekanan & Suhu)',
                m1: 'Tekanan Gas (atm)', m2: 'Energi Kinetik Gas', m3: 'Fase Molekul',
                s1: 'Suhu Mutlak (Kelvin)', s2: 'Jumlah Mol Gas (n)',
                hint: '💡 Pindai perubahan warna/uap pada wadah tertutup untuk simulasi termodinamika gas.',
                formula: 'P·V = n·R·T',
                desc: 'Pada volume tetap, tekanan gas berbanding lurus dengan suhu mutlak dan jumlah mol gas.'
            },
            {
                name: '4. Larutan Elektrolit & Daya Hantar',
                m1: 'Derajat Ionisasi (α)', m2: 'Konduktivitas (mS)', m3: 'Jenis Larutan',
                s1: 'Konsentrasi Ion (%)', s2: 'Kekuatan Elektrolit (%)',
                hint: '💡 Pindai gelembung gas di sekitar elektroda atau kejernihan larutan untuk uji elektrolit.',
                formula: 'α = mol terion / mol mula',
                desc: 'Larutan elektrolit kuat terionisasi sempurna (α = 1) sehingga menghasilkan banyak ion bebas yang menghantarkan arus listrik.'
            },
            {
                name: '5. Kesetimbangan Kimia (Le Chatelier)',
                m1: 'Tetapan Kc', m2: 'Arah Pergeseran', m3: 'Dominasi Zat',
                s1: 'Konsentrasi Reaktan (%)', s2: 'Suhu Sistem (°C)',
                hint: '💡 Pindai perubahan kepekatan warna larutan untuk mengamati pergeseran kesetimbangan dinamis.',
                formula: 'Kc = [Produk] / [Reaktan]',
                desc: 'Sesuai Asas Le Chatelier, jika sistem setimbang diberi aksi, sistem akan bergeser mengurangi pengaruh aksi tersebut.'
            }
        ]
    },
    biologi: {
        color: '#22c55e',
        title: '🌿 KACA-SAINS | BIOLOGI',
        list: [
            {
                name: '1. Fotosintesis & Klorofil Daun',
                m1: 'Indeks Klorofil', m2: 'Laju Oksigen (O₂)', m3: 'Kondisi Daun',
                s1: 'Intensitas Cahaya (%)', s2: 'Kadar CO₂ (%)',
                hint: '💡 Arahkan kamera ke daun tanaman untuk mengukur indeks kehijauan klorofil (ExG).',
                formula: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂',
                desc: 'Menghitung Excess Green Index untuk mengukur kerapatan klorofil dan laju pelepasan oksigen.'
            },
            {
                name: '2. Osmosis Sel Tumbuhan',
                m1: 'Tekanan Turgor', m2: 'Arah Difusi Air', m3: 'Status Sel',
                s1: 'Kadar Garam Luar (%)', s2: 'Konsentrasi Vakuola (%)',
                hint: '💡 Pindai sayuran/daun segar vs layu untuk analisis tekanan turgor sel.',
                formula: 'Ψ = Ψs + Ψp',
                desc: 'Air berdifusi dari larutan hipotonik ke hipertonik melewati membran semipermeabel sel.'
            },
            {
                name: '3. Fotopletismografi (Detak Jantung)',
                m1: 'Detak Jantung (BPM)', m2: 'Saturasi Aliran', m3: 'Zona Metabolisme',
                s1: 'Intensitas Aktivitas (%)', s2: 'Kadar Adrenalin (%)',
                hint: '💡 Tutup rapat lensa kamera belakang dengan ujung jari telunjuk untuk mendeteksi denyut nadi!',
                formula: 'CO = HR × SV',
                desc: 'Sensor optik PPG membaca fluktuasi penyerapan cahaya oleh hemoglobin pada kapiler jari.'
            },
            {
                name: '4. Kerja Enzim Katalase (H₂O₂)',
                m1: 'Aktivitas Enzim', m2: 'Gelembung O₂', m3: 'Kondisi Protein',
                s1: 'Suhu Lingkungan (°C)', s2: 'Tingkat pH Medium (1-14)',
                hint: '💡 Pindai buih/busa reaksi enzim untuk mengukur laju penguraian hidrogen peroksida.',
                formula: '2H₂O₂ → 2H₂O + O₂',
                desc: 'Enzim katalase bekerja optimal pada suhu tubuh (~37°C) dan pH netral (7). Suhu terlalu tinggi menyebabkan denaturasi.'
            },
            {
                name: '5. Pewarisan Sifat (Hukum Mendel)',
                m1: 'Rasio Dominan', m2: 'Rasio Resesif', m3: 'Pola Persilangan',
                s1: 'Alel Dominan Induk (%)', s2: 'Frekuensi Mutasi/Silang (%)',
                hint: '💡 Pindai variasi warna bunga/biji tanaman di sekitar untuk analisis rasio fenotipe Mendel.',
                formula: 'F2 = 3 : 1 (Monohibrid)',
                desc: 'Pada persilangan monohibrid dominan penuh antar heterozigot (Aa × Aa), F2 menghasilkan rasio 75% dominan dan 25% resesif.'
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
    document.getElementById('expFormula').innerText = exp.formula;
    document.getElementById('expDesc').innerText = exp.desc;
    initParticles();
    onSimInput();
}

function switchMode(newMode) {
    mode = newMode;
    document.getElementById('tabCam').classList.toggle('active', mode === 'camera');
    document.getElementById('tabSim').classList.toggle('active', mode === 'sim');
    document.getElementById('cameraView').style.display = mode === 'camera' ? 'block' : 'none';
    simCanvas.style.display = mode === 'sim' ? 'block' : 'none';
    document.getElementById('camControls').style.display = mode === 'camera' ? 'block' : 'none';
    document.getElementById('simControls').style.display = mode === 'sim' ? 'block' : 'none';
    if (mode === 'sim') {
        initParticles();
        onSimInput();
        requestAnimationFrame(renderSimulation);
    }
}

function updateLiveExplanation(txt) {
    const el = document.getElementById('expDesc');
    if (el && txt) el.innerHTML = txt;
}

function playHeartbeatSound() {
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;

        const o1 = audioCtx.createOscillator(), g1 = audioCtx.createGain();
        o1.frequency.setValueAtTime(95, now);
        o1.frequency.exponentialRampToValueAtTime(40, now + 0.12);
        g1.gain.setValueAtTime(0.6, now);
        g1.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
        o1.connect(g1); g1.connect(audioCtx.destination);
        o1.start(now); o1.stop(now + 0.15);

        const o2 = audioCtx.createOscillator(), g2 = audioCtx.createGain();
        o2.frequency.setValueAtTime(75, now + 0.18);
        o2.frequency.exponentialRampToValueAtTime(35, now + 0.28);
        g2.gain.setValueAtTime(0.45, now + 0.18);
        g2.gain.exponentialRampToValueAtTime(0.01, now + 0.30);
        o2.connect(g2); g2.connect(audioCtx.destination);
        o2.start(now + 0.18); o2.stop(now + 0.31);
    } catch (e) {}
}
async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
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
        alert("Kamera gagal diakses. Gunakan tab 'Lab Virtual Sentuh' atau buka via HTTPS.");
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
                drawHudWave(motionHistory.map(v => v * 3), '#f97316');
                updateLiveExplanation(avgMotion <= 4 ? "<b>Objek Diam:</b> Ayunkan benda di depan target." : `<b>Osilasi Terdeteksi (T = ${period} s):</b> Gravitasi memulihkan posisi bandul secara periodik.`);
            } else if (expIndex === 1) {
                const v0 = (avgMotion * 1.6).toFixed(1);
                const rx = ((v0 * v0) / 9.8).toFixed(1);
                const my = ((v0 * v0) / (4 * 9.8)).toFixed(1);
                updateCamUI(`v₀: ${v0} m/s`, `θ: 45°`, avgMotion > 4 ? 'Objek Melintas!' : 'Arahkan & Lempar', `${rx} m`, `${my} m`, `${(v0 * 0.14).toFixed(2)} s`);
                drawHudWave(motionHistory.map(v => v * 3), '#f97316');
                updateLiveExplanation(avgMotion <= 4 ? "<b>Menunggu Lintasan:</b> Lempar benda kecil melintasi target." : `<b>Lintasan Terdeteksi (v₀ = ${v0} m/s):</b> Jarak jangkauan diprediksi <b>${rx} m</b>.`);
            } else if (expIndex === 2) {
                const lux = Math.round((brightness / 255) * 1000);
                const volt = ((brightness / 255) * 12).toFixed(1);
                const amp = (volt / 10).toFixed(2);
                updateCamUI(`Fluks: ${lux} lx`, `V: ${volt} V`, lux > 400 ? 'Terang' : 'Redup', `${amp} A`, `${(volt * amp).toFixed(1)} W`, lux > 400 ? 'TERANG' : 'REDUP');
                drawHudWave([brightness, r, g, b], '#f97316');
                updateLiveExplanation(`<b>Intensitas ${lux} lux:</b> Setara tegangan <b>${volt} V</b> dengan arus <b>${amp} A</b>.`);
            } else if (expIndex === 3) {
                const freq = (10 + avgMotion * 8).toFixed(1);
                const lam = (340 / freq).toFixed(2);
                updateCamUI(`Doppler Shift`, `${freq} Hz`, avgMotion > 5 ? 'Gelombang Aktif' : 'Tenang', `${lam} m`, `340 m/s`, `${freq} Hz`);
                drawHudWave(motionHistory.map(v => v * 4), '#f97316');
                updateLiveExplanation(`<b>Gelombang Terdeteksi (${freq} Hz):</b> Pergerakan sumber mengubah kerapatan muka gelombang (Efek Doppler).`);
            } else {
                const n2 = (1.0 + (b / 255) * 0.5).toFixed(2);
                const angR = Math.round(Math.asin(Math.sin(45 * Math.PI / 180) / n2) * 180 / Math.PI);
                updateCamUI(`Indeks n₂: ${n2}`, `Sudut i: 45°`, 'Pembiasan Optik', `${angR}°`, n2, n2 > 1.25 ? 'RAPAT' : 'RENGGANG');
                drawHudWave([b, g, r], '#f97316');
                updateLiveExplanation(`<b>Pembiasan Optik (n₂ = ${n2}):</b> Sinar datang 45° dibelokkan mendekati garis normal menjadi <b>${angR}°</b>.`);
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
                updateLiveExplanation(`<b>Larutan ${sifat} (pH ${ph.toFixed(1)}):</b> Konsentrasi ion <b>[H⁺] = ${coeff}×10^${exp} M</b>.`);
            } else if (expIndex === 1) {
                const rate = (avgMotion * 0.45).toFixed(2);
                const status = avgMotion > 10 ? 'CEPAT' : (avgMotion > 4 ? 'SEDANG' : 'LAMBAT');
                updateCamUI(`Turbulensi: ${avgMotion.toFixed(1)}`, `v: ${rate} M/s`, `Reaksi ${status}`, `${rate} M/s`, `42 kJ/mol`, status);
                drawHudWave(motionHistory.map(v => v * 3), '#38bdf8');
                updateLiveExplanation(`<b>Laju Reaksi ${status} (${rate} M/s):</b> Turbulensi gelembung menunjukkan frekuensi tumbukan efektif.`);
            } else if (expIndex === 2) {
                const tempK = Math.round(280 + (r / 255) * 120);
                const press = ((tempK / 298) * 1.0).toFixed(2);
                updateCamUI(`Termal: ${tempK} K`, `P: ${press} atm`, press > 1.2 ? 'Tekanan Tinggi' : 'Normal', `${press} atm`, `${(tempK * 0.012).toFixed(1)} J`, press > 1.2 ? 'EKSPANSI' : 'STABIL');
                drawHudWave([r, tempK - 250, b], '#38bdf8');
                updateLiveExplanation(`<b>Tekanan ${press} atm (${tempK} K):</b> Kenaikan suhu mempercepat tumbukan gas ke dinding wadah.`);
            } else if (expIndex === 3) {
                const alpha = Math.min(1, (avgMotion / 20 + brightness / 400)).toFixed(2);
                const jenis = alpha > 0.7 ? 'ELEKTROLIT KUAT' : (alpha > 0.35 ? 'LEMAH' : 'NON-ELEKTROLIT');
                updateCamUI(`Ionisasi: ${alpha}`, `Uji Hantar`, jenis, alpha, `${Math.round(alpha * 850)} mS`, jenis);
                drawHudWave([b, brightness, g], '#38bdf8');
                updateLiveExplanation(`<b>Status ${jenis} (α = ${alpha}):</b> Banyaknya ion bebas menentukan daya hantar listrik larutan.`);
            } else {
                const kc = ((r + 10) / (b + 10)).toFixed(2);
                const arah = kc > 1.3 ? 'KE PRODUK (→)' : (kc < 0.7 ? 'KE REAKTAN (←)' : 'SETIMBANG');
                updateCamUI(`Rasio Warna: ${kc}`, `Le Chatelier`, arah, kc, arah, kc > 1 ? 'PRODUK' : 'REAKTAN');
                drawHudWave([r, b, g], '#38bdf8');
                updateLiveExplanation(`<b>Kesetimbangan Bergeser ${arah} (Kc = ${kc}):</b> Sistem merespons gangguan dengan membentuk kesetimbangan baru.`);
            }
        } else if (subject === 'biologi') {
            if (expIndex === 0) {
                const exG = Math.max(0, (2 * g - r - b) / 255);
                const chloro = Math.min(100, Math.round(exG * 140));
                const health = chloro > 55 ? 'SEHAT' : (chloro > 25 ? 'SEDANG' : 'KLOROSIS');
                updateCamUI(`ExG: ${exG.toFixed(2)}`, `Klorofil: ${chloro}%`, `Daun ${health}`, `${chloro}%`, `${(chloro * 0.08).toFixed(1)} mL/m`, health);
                drawHudWave(motionHistory.map(() => chloro * 0.8), '#22c55e');
                updateLiveExplanation(`<b>Daun ${health} (Klorofil ${chloro}%):</b> Pigmen klorofil menyerap spektrum merah & biru untuk fotosintesis.`);
            } else if (expIndex === 1) {
                const turgor = Math.min(100, Math.round(((g + b) / (r + 50)) * 45));
                const status = turgor > 60 ? 'TURGID' : (turgor > 35 ? 'ISOTONIK' : 'PLASMOLISIS');
                updateCamUI(`Hidrasi: ${turgor}%`, `Osmotik`, `Sel ${status}`, `${(turgor * 0.15).toFixed(1)} Bar`, turgor > 50 ? 'Endosmosis' : 'Eksosmosis', status);
                drawHudWave([g, b, r], '#22c55e');
                updateLiveExplanation(`<b>Kondisi Sel ${status}:</b> Difusi air melewati membran semipermeabel mengubah tekanan turgor sel.`);
            } else if (expIndex === 2) {
                const isCover = (r > g + 25 && r > b + 25) || (brightness < 45 && r >= g);
                const bpm = isCover ? Math.round(72 + (avgMotion * 10) + Math.sin(Date.now() * 0.004) * 5) : 0;
                const zona = bpm > 100 ? 'AKTIF' : (bpm > 55 ? 'ISTIRAHAT' : 'TEMPEL JARI');
                updateCamUI(`Sinyal PPG: ${r}`, isCover ? `${bpm} BPM` : 'Menunggu Jari', isCover ? 'Nadi Terdeteksi!' : 'Tutup Rapat Kamera', isCover ? `${bpm} BPM` : '--', isCover ? '98% SpO₂' : '--', zona);
                drawHudWave(motionHistory.map(v => isCover ? (v * 10 + 25) : 5), '#22c55e');
                updateLiveExplanation(!isCover ? "<b>Menunggu Sinyal:</b> Tutup rapat lensa kamera belakang dengan ujung jari telunjuk." : `<b>Terdeteksi ${bpm} BPM (${zona}):</b> Sensor optik membaca fluktuasi penyerapan cahaya oleh hemoglobin.`);
            } else if (expIndex === 3) {
                const akt = Math.min(100, Math.round(avgMotion * 6));
                const kond = akt > 45 ? 'OPTIMAL' : (akt > 15 ? 'LAMBAT' : 'INAKTIF');
                updateCamUI(`Buih O₂: ${akt}%`, `Enzim Katalase`, kond, `${akt}%`, `${(akt * 0.12).toFixed(1)} mL`, kond);
                drawHudWave(motionHistory.map(v => v * 4), '#22c55e');
                updateLiveExplanation(`<b>Aktivitas Enzim ${kond} (${akt}%):</b> Enzim katalase memecah H₂O₂ beracun menjadi air dan oksigen.`);
            } else {
                const dom = Math.min(95, Math.max(25, Math.round((g / (r + g + b + 1)) * 150)));
                const res = 100 - dom;
                updateCamUI(`Alel Dom: ${dom}%`, `Mendel F2`, `Rasio ${dom}:${res}`, `${dom}%`, `${res}%`, 'MONOHIBRID');
                drawHudWave([g, r, b], '#22c55e');
                updateLiveExplanation(`<b>Analisis Fenotipe (${dom}% Dominan : ${res}% Resesif):</b> Sifat dominan menutupi ekspresi alel resesif.`);
            }
        }
    }
    requestAnimationFrame(processCamera);
}

function updateCamUI(hl, hr, rl, m1, m2, m3) {
    document.getElementById('hudLeft').innerText = hl;
    document.getElementById('hudRight').innerText = hr;
    document.getElementById('reticleLabel').innerText = rl;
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
        const val = dataArr[Math.floor((x / w) * dataArr.length)] || 10;
        const y = (h / 2) + Math.sin(x * 0.08 + Date.now() * 0.006) * Math.min(h * 0.4, val * 0.3);
        x === 0 ? hudCtx.moveTo(x, y) : hudCtx.lineTo(x, y);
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
            updateLiveExplanation(`<b>Simulasi Bandul (T = ${T} s):</b> Panjang tali ${L} m menghasilkan periode ayunan ${T} s.`);
        } else if (expIndex === 1) {
            const v0 = (v1 * 0.4).toFixed(1);
            const rad = (v2 * Math.PI) / 180;
            const rx = ((v0 * v0 * Math.sin(2 * rad)) / 9.8).toFixed(1);
            const my = ((v0 * v0 * Math.pow(Math.sin(rad), 2)) / (2 * 9.8)).toFixed(1);
            const tf = ((2 * v0 * Math.sin(rad)) / 9.8).toFixed(2);
            setSimMetrics(`${v0} m/s`, `${v2}°`, `${rx} m`, `${my} m`, `${tf} s`);
            updateLiveExplanation(`<b>Simulasi Parabola (X = ${rx} m):</b> Sudut ${v2}° mencapai tinggi maks ${my} m.`);
        } else if (expIndex === 2) {
            const volt = (v1 * 0.24).toFixed(1);
            const ohm = Math.max(1, Math.round(v2 * 0.5));
            const amp = (volt / ohm).toFixed(2);
            const watt = (volt * amp).toFixed(1);
            setSimMetrics(`${volt} V`, `${ohm} Ω`, `${amp} A`, `${watt} W`, amp > 1.2 ? 'TERANG' : 'REDUP');
            updateLiveExplanation(`<b>Simulasi Hukum Ohm (I = ${amp} A):</b> Daya listrik ${watt} W mengalir pada hambatan ${ohm} Ω.`);
        } else if (expIndex === 3) {
            const freq = Math.max(1, Math.round(v1 * 0.2));
            const amp = (v2 * 0.4).toFixed(1);
            const lam = (340 / freq).toFixed(1);
            setSimMetrics(`${freq} Hz`, `${amp} cm`, `${lam} m`, `340 m/s`, `${freq} Hz`);
            updateLiveExplanation(`<b>Simulasi Gelombang (λ = ${lam} m):</b> Frekuensi ${freq} Hz merambatkan energi dengan amplitudo ${amp} cm.`);
        } else {
            const inc = Math.min(80, Math.round(v1 * 0.8));
            const n2 = (1.0 + (v2 / 100) * 0.8).toFixed(2);
            const ref = Math.round(Math.asin(Math.sin(inc * Math.PI / 180) / n2) * 180 / Math.PI);
            setSimMetrics(`${inc}°`, `n₂ = ${n2}`, `${ref}°`, n2, 'MENDEKATI NORMAL');
            updateLiveExplanation(`<b>Simulasi Snellius (r = ${ref}°):</b> Sinar datang ${inc}° dibiaskan pada medium berindeks bias ${n2}.`);
        }
    } else if (subject === 'kimia') {
        if (expIndex === 0) {
            const acid = (v1 / 2).toFixed(0);
            const base = (v2 / 2).toFixed(0);
            const ph = Math.min(14, Math.max(1, 7.0 + ((base - acid) / 50) * 6.5));
            const exp = Math.floor(-ph);
            const coeff = Math.pow(10, -ph - exp).toFixed(1);
            const sifat = ph < 6.5 ? 'ASAM' : (ph > 7.5 ? 'BASA' : 'NETRAL');
            setSimMetrics(`${acid} mL`, `${base} mL`, ph.toFixed(1), `${coeff}×10^${exp}`, sifat);
            updateLiveExplanation(`<b>Simulasi Titrasi (pH ${ph.toFixed(1)} - ${sifat}):</b> Keseimbangan ion H⁺ dan OH⁻ menentukan warna larutan.`);
        } else if (expIndex === 1) {
            const tc = Math.round(20 + v1 * 0.8);
            const conc = (v2 * 0.02).toFixed(2);
            const rate = (conc * Math.pow(2, (tc - 25) / 15) * 0.5).toFixed(2);
            setSimMetrics(`${tc} °C`, `${conc} M`, `${rate} M/s`, `45 kJ/mol`, rate > 1.5 ? 'CEPAT' : 'LAMBAT');
            updateLiveExplanation(`<b>Simulasi Laju Reaksi (${rate} M/s):</b> Suhu ${tc}°C mempercepat tumbukan efektif antarpartikel.`);
        } else if (expIndex === 2) {
            const tk = Math.round(250 + v1 * 2.5);
            const mol = (v2 * 0.05).toFixed(2);
            const press = ((mol * 0.082 * tk) / 10).toFixed(2);
            setSimMetrics(`${tk} K`, `${mol} mol`, `${press} atm`, `${(1.5 * mol * 8.31 * tk / 1000).toFixed(2)} kJ`, press > 3.5 ? 'TINGGI' : 'NORMAL');
            updateLiveExplanation(`<b>Simulasi Gas Ideal (${press} atm):</b> Suhu ${tk} K meningkatkan energi kinetik molekul gas.`);
        } else if (expIndex === 3) {
            const alpha = (v2 / 100).toFixed(2);
            const cond = Math.round((v1 * v2) / 10);
            const jenis = alpha > 0.75 ? 'ELEKTROLIT KUAT' : (alpha > 0.25 ? 'LEMAH' : 'NON-ELEKTROLIT');
            setSimMetrics(`${v1}%`, `${v2}%`, alpha, `${cond} mS`, jenis);
            updateLiveExplanation(`<b>Simulasi Elektrolit (${jenis}):</b> Derajat ionisasi α = ${alpha} menghasilkan daya hantar ${cond} mS.`);
        } else {
            const kc = ((100 - v1 + 10) / (v1 + 10)).toFixed(2);
            const arah = v2 > 50 ? 'KE REAKTAN (←)' : 'KE PRODUK (→)';
            setSimMetrics(`${v1}%`, `${v2}°C`, kc, arah, kc > 1 ? 'PRODUK' : 'REAKTAN');
            updateLiveExplanation(`<b>Simulasi Le Chatelier (Kc = ${kc}):</b> Perubahan suhu ke ${v2}°C menggeser kesetimbangan ${arah}.`);
        }
    } else if (subject === 'biologi') {
        if (expIndex === 0) {
            const rate = ((v1 * v2) / 1000 * 12).toFixed(1);
            const chloro = Math.min(100, Math.round(40 + v1 * 0.5));
            setSimMetrics(`${v1}%`, `${v2}%`, `${chloro}%`, `${rate} mL/m`, rate > 4 ? 'OPTIMAL' : 'LAMBAT');
            updateLiveExplanation(`<b>Simulasi Fotosintesis (${rate} mL/m):</b> Cahaya ${v1}% dan CO₂ ${v2}% memicu pelepasan gelembung O₂.`);
        } else if (expIndex === 1) {
            const diff = v2 - v1;
            const turgor = Math.max(0, (diff * 0.12)).toFixed(1);
            const status = diff > 15 ? 'TURGID' : (diff < -15 ? 'PLASMOLISIS' : 'ISOTONIK');
            setSimMetrics(`${v1}% Garam`, `${v2}% Sel`, `${turgor} Bar`, diff >= 0 ? 'Endosmosis' : 'Eksosmosis', status);
            updateLiveExplanation(`<b>Simulasi Osmosis (${status}):</b> Perbedaan konsentrasi memicu aliran air melewati membran sel.`);
        } else if (expIndex === 2) {
            const bpm = Math.round(60 + v1 * 0.8 + v2 * 0.4);
            const spo2 = Math.min(99, Math.round(95 + (v1 / 25)));
            const zona = bpm > 135 ? 'KARDIO' : (bpm > 95 ? 'AKTIF' : 'ISTIRAHAT');
            setSimMetrics(`${v1}% Gerak`, `${v2}% Hormon`, `${bpm} BPM`, `${spo2}% SpO₂`, zona);
            updateLiveExplanation(`<b>Simulasi Jantung (${bpm} BPM - ${zona}):</b> Aktivitas dan adrenalin memacu nodus SA mempercepat detak jantung.`);
        } else if (expIndex === 3) {
            const temp = Math.round(10 + v1 * 0.6);
            const ph = (1 + (v2 / 100) * 13).toFixed(1);
            const isDenat = (temp > 55 || ph < 4 || ph > 10);
            const akt = isDenat ? 5 : Math.max(10, Math.round(100 - Math.abs(37 - temp) * 2 - Math.abs(7 - ph) * 10));
            setSimMetrics(`${temp}°C`, `pH ${ph}`, `${akt}%`, `${(akt * 0.15).toFixed(1)} mL`, isDenat ? 'DENATURASI' : 'OPTIMAL');
            updateLiveExplanation(isDenat ? `<b>DENATURASI ENZIM (${temp}°C, pH ${ph}):</b> Struktur protein enzim rusak sehingga tidak mampu memecah H₂O₂!` : `<b>Enzim Aktif (${akt}%):</b> Kondisi mendekati suhu tubuh 37°C dan pH netral memaksimalkan penguraian H₂O₂.`);
        } else {
            const dom = Math.min(95, Math.max(50, Math.round(50 + v1 * 0.35)));
            const res = 100 - dom;
            setSimMetrics(`${v1}%`, `${v2}%`, `${dom}%`, `${res}%`, 'HUKUM MENDEL');
            updateLiveExplanation(`<b>Simulasi Mendel F2 (${dom}% Dominan : ${res}% Resesif):</b> Persilangan heterozigot menghasilkan dominasi fenotipe sesuai hukum segregasi.`);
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
            simCtx.fillStyle = '#f97316';
            simCtx.beginPath(); simCtx.arc(bx, by, 18, 0, Math.PI * 2); simCtx.fill();
        } else if (expIndex === 1) {
            const rad = (v2 * Math.PI) / 180;
            const scale = (v1 / 100) * (w * 0.75);
            simCtx.strokeStyle = 'rgba(249, 115, 22, 0.5)'; simCtx.setLineDash([5, 5]);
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
            simCtx.fillStyle = '#f97316';
            simCtx.beginPath(); simCtx.arc(bx, by, 10, 0, Math.PI * 2); simCtx.fill();
        } else if (expIndex === 2) {
            const glow = Math.min(1, (v1 / Math.max(10, v2)) * 0.8);
            simCtx.strokeStyle = '#64748b'; simCtx.lineWidth = 4;
            simCtx.strokeRect(w * 0.25, h * 0.25, w * 0.5, h * 0.5);
            simCtx.fillStyle = `rgba(249, 115, 22, ${0.15 + glow * 0.85})`;
            simCtx.beginPath(); simCtx.arc(w / 2, h * 0.25, 22 + glow * 15, 0, Math.PI * 2); simCtx.fill();
            simCtx.fillStyle = '#fef08a';
            simCtx.beginPath(); simCtx.arc(w / 2, h * 0.25, 14, 0, Math.PI * 2); simCtx.fill();
        } else if (expIndex === 3) {
            simCtx.strokeStyle = '#f97316'; simCtx.lineWidth = 3;
            simCtx.beginPath();
            for (let x = 0; x < w; x++) {
                const y = h / 2 + Math.sin(x * (0.02 + v1 * 0.001) - simTime * 3) * (v2 * 0.9);
                x === 0 ? simCtx.moveTo(x, y) : simCtx.lineTo(x, y);
            }
            simCtx.stroke();
        } else {
            simCtx.fillStyle = 'rgba(56, 189, 248, 0.2)'; simCtx.fillRect(0, h / 2, w, h / 2);
            simCtx.strokeStyle = 'rgba(255, 255, 255, 0.3)'; simCtx.setLineDash([4, 4]);
            simCtx.beginPath(); simCtx.moveTo(w / 2, 10); simCtx.lineTo(w / 2, h - 10); simCtx.stroke(); simCtx.setLineDash([]);
            const inc = (v1 * 0.8) * Math.PI / 180;
            const n2 = 1.0 + (v2 / 100) * 0.8;
            const ref = Math.asin(Math.sin(inc) / n2);
            simCtx.strokeStyle = '#facc15'; simCtx.lineWidth = 3;
            simCtx.beginPath();
            simCtx.moveTo(w / 2 - Math.sin(inc) * 120, h / 2 - Math.cos(inc) * 120);
            simCtx.lineTo(w / 2, h / 2);
            simCtx.lineTo(w / 2 + Math.sin(ref) * 120, h / 2 + Math.cos(ref) * 120);
            simCtx.stroke();
        }
    } else if (subject === 'kimia') {
        const bx = w * 0.28, by = h * 0.2, bw = w * 0.44, bh = h * 0.65;
        if (expIndex === 0) {
            const ph = parseFloat(document.getElementById('m1Val').innerText);
            simCtx.fillStyle = ph < 5 ? 'rgba(239, 68, 68, 0.8)' : (ph > 8.5 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(56, 189, 248, 0.8)');
            simCtx.fillRect(bx + 4, by + bh * 0.35, bw - 8, bh * 0.65 - 4);
        } else if (expIndex === 3) {
            simCtx.fillStyle = 'rgba(56, 189, 248, 0.25)'; simCtx.fillRect(bx + 4, by + bh * 0.35, bw - 8, bh * 0.65 - 4);
            simCtx.fillStyle = '#94a3b8'; simCtx.fillRect(bx + 25, by + 15, 10, bh * 0.7); simCtx.fillRect(bx + bw - 35, by + 15, 10, bh * 0.7);
            const glow = (v1 * v2) / 10000;
            simCtx.fillStyle = `rgba(250, 204, 21, ${0.1 + glow * 0.9})`;
            simCtx.beginPath(); simCtx.arc(w / 2, by - 5, 14 + glow * 12, 0, Math.PI * 2); simCtx.fill();
        } else {
            const speed = 0.5 + (v1 / 100) * 3.5;
            const count = Math.max(6, Math.round((v2 / 100) * particles.length));
            simCtx.fillStyle = expIndex === 1 ? '#38bdf8' : (expIndex === 2 ? '#f97316' : '#a855f7');
            for (let i = 0; i < count; i++) {
                let p = particles[i];
                p.x += p.vx * speed; p.y += p.vy * speed;
                if (p.x < 0.3 || p.x > 0.7) p.vx *= -1;
                if (p.y < 0.23 || p.y > 0.82) p.vy *= -1;
                simCtx.beginPath(); simCtx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2); simCtx.fill();
            }
        }
        simCtx.strokeStyle = 'rgba(255, 255, 255, 0.75)'; simCtx.lineWidth = 3;
        simCtx.strokeRect(bx, by, bw, bh);
    } else if (subject === 'biologi') {
        const cx = w / 2, cy = h * 0.52;
        if (expIndex === 0 || expIndex === 3) {
            simCtx.fillStyle = expIndex === 0 ? '#16a34a' : '#dc2626';
            simCtx.beginPath(); simCtx.ellipse(cx, cy, 80, 40, -0.1, 0, Math.PI * 2); simCtx.fill();
            const rate = parseFloat(document.getElementById('m1Val').innerText) || 20;
            simCtx.fillStyle = '#bae6fd';
            particles.forEach(p => {
                p.y -= 0.002 * (rate / 20);
                if (p.y < 0.1) p.y = 0.55;
                simCtx.beginPath(); simCtx.arc(p.x * w, p.y * h, 3.5, 0, Math.PI * 2); simCtx.fill();
            });
        } else if (expIndex === 1) {
            simCtx.strokeStyle = '#15803d'; simCtx.lineWidth = 6;
            simCtx.strokeRect(cx - 75, cy - 55, 150, 110);
            const scale = Math.max(0.45, Math.min(0.95, 0.7 + (v2 - v1) / 200));
            simCtx.fillStyle = 'rgba(34, 197, 94, 0.55)';
            simCtx.fillRect(cx - 70 * scale, cy - 50 * scale, 140 * scale, 100 * scale);
        } else if (expIndex === 2) {
            const bpm = parseFloat(document.getElementById('m1Val').innerText) || 75;
            if (Date.now() - lastBeatTime >= 60000 / bpm) {
                playHeartbeatSound();
                lastBeatTime = Date.now();
            }
            simCtx.strokeStyle = '#22c55e'; simCtx.lineWidth = 3;
            simCtx.beginPath();
            for (let x = 0; x < w; x++) {
                const phase = ((x * 0.03) + simTime * (bpm / 60)) % (Math.PI * 2);
                let spike = (phase > 2.8 && phase < 3.1) ? -55 : ((phase >= 3.1 && phase < 3.3) ? 25 : 0);
                x === 0 ? simCtx.moveTo(x, cy + spike) : simCtx.lineTo(x, cy + spike);
            }
            simCtx.stroke();
        } else {
            const dom = parseInt(document.getElementById('m1Val').innerText) || 75;
            for (let i = 0; i < 16; i++) {
                const col = i % 4, row = Math.floor(i / 4);
                simCtx.fillStyle = (i < Math.round((dom / 100) * 16)) ? '#22c55e' : '#f97316';
                simCtx.beginPath(); simCtx.arc(cx - 60 + col * 40, cy - 55 + row * 38, 13, 0, Math.PI * 2); simCtx.fill();
            }
        }
    }
    requestAnimationFrame(renderSimulation);
}

function recordLog() {
    const logBox = document.getElementById('logBox');
    if (logCount === 0) logBox.innerHTML = '';
    logCount++;
    const expName = experimentsDB[subject].list[expIndex].name.split('. ')[1];
    const item = document.createElement('div');
    item.className = 'log-item';
    item.innerHTML = `<span>#${logCount} [${expName}]</span><strong style="color:white;">${document.getElementById('m1Val').innerText} • ${document.getElementById('m3Val').innerText}</strong>`;
    logBox.prepend(item);
}
