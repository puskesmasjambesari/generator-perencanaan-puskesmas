// ==========================================================================
// TQM – RUK – RPK – Perubahan RPK Puskesmas Builder Pro v3.0 by Anwar Hidayat
// FILE 4/8: js-core.js
// Berisi: Konstanta, Utilitas TQM & Keuangan, Proporsi Pie Chart 100%,
//         Derivasi Relasional PDCA–SDCA & RUK–RPK, serta Preset Mutu (PMKP)
// ==========================================================================

var PAPER_SIZES = {
    a4: { w: '210mm', h: '297mm', label: 'A4' },
    f4: { w: '215mm', h: '330mm', label: 'F4' }
};

var FONT_FAMILIES = {
    arial:   { css: 'Arial, Helvetica, sans-serif', label: 'Arial' },
    calibri: { css: 'Calibri, "Segoe UI", "Helvetica Neue", Arial, sans-serif', label: 'Calibri' },
    times:   { css: '"Times New Roman", Times, serif', label: 'Times' }
};

var LINE_SPACINGS = {
    '1':    { css: '1.15', label: '1' },
    '1.15': { css: '1.32', label: '1,15' },
    '1.5':  { css: '1.55', label: '1,5' }
};

var ROMAN_NUMERALS = [
    'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
    'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'
];

var MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var MONTH_FULL = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

var SUMBER_MASALAH_OPTS = [
    'SPM (Standar Pelayanan Minimal)',
    'PKP (Penilaian Kinerja Puskesmas)',
    'Mutu (INM / IMPP / Audit / IKP)',
    'Keluhan / Pengaduan Pelanggan',
    'Survei Kepuasan Masyarakat (SKM)',
    'SMD & MMD',
    'Kebijakan Pimpinan',
    'Regulasi / Kebijakan Baru',
    'Usulan Lintas Sektor / Lokmin',
    'Usulan Masyarakat / Lainnya'
];

var FISHBONE_CATS = ['Man', 'Method', 'Material', 'Machine', 'Money', 'Environment'];
var FISHBONE_CODE_PREFIX = {
    Man: 'MN',
    Method: 'MT',
    Material: 'MR',
    Machine: 'MC',
    Money: 'MY',
    Environment: 'EN'
};

var KATEGORI_RUK_OPTS = ['Beranggaran', 'Non-Anggaran', 'Terintegrasi'];
var STATUS_RUK_OPTS = ['Disetujui Final', 'Draft Usulan', 'Ditunda'];

var JALUR_EKSEKUSI_OPTS = [
    'Implementasi TQM Segera',
    'Usulan RUK',
    'Keduanya (Implementasi & RUK)'
];

var SDCA_DOC_TYPES = [
    'SK & SOP Baru',
    'SOP Baru',
    'Perubahan / Revisi SOP',
    'SK Kebijakan & Panduan'
];

var SDCA_STATUS_OPTS = [
    'Ditetapkan',
    'Disosialisasikan & Diterapkan',
    'Dalam Proses Finalisasi'
];

var JENIS_PERUBAHAN_OPTS = [
    'Pergeseran Jadwal',
    'Perubahan Lokasi / Sasaran / Volume',
    'Perubahan Metode / Pelaksana',
    'Penyesuaian Biaya / Sumber Dana',
    'Penundaan / Pembatalan',
    'Kegiatan Baru Insidentil'
];

var VERIF_KESIMPULAN_OPTS = {
    lapangan: ['Terbukti di Lapangan', 'Tidak Terbukti'],
    korelasi: ['Ada Korelasi', 'Tidak Ada Korelasi']
};

// Variabel Global Tampilan, Fokus Preview & Cache File Referensi AI (RAB/TOR)
var currentDocMode = 'tqm_analisis'; // 'tqm_analisis' | 'tqm_impl' | 'ruk' | 'rpk_tahunan' | 'rpk_bulanan' | 'perubahan_rpk'
var currentTqmSubtab = 'tqm_umum';   // 'tqm_umum' | 'tqm_masalah' | 'tqm_akar' | 'tqm_plan'
var currentImplSubtab = 'impl_laksana'; // 'impl_laksana' | 'impl_monev' | 'impl_eval' | 'impl_sdca'
var currentPaperSize = 'a4';
var currentFontFamily = 'arial';
var currentFontSize = 11;
var currentLineSpacing = '1.15';
var currentPreviewZoom = 'fit';
var customLogoDataUrl = '';
var totalRenderedPages = 1;
var lastFocusAnchor = '';
var sharedAiRefFiles = [];
var _uidSeq = 1;

function nextUid(prefix) {
    return (prefix || 'id') + '_' + (_uidSeq++);
}

function getTodayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function getRoman(idx) {
    return ROMAN_NUMERALS[idx] || String(idx + 1);
}

function toSmallRoman(num) {
    var val = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
    var sym = ['m', 'cm', 'd', 'cd', 'c', 'xc', 'l', 'xl', 'x', 'ix', 'v', 'iv', 'i'];
    var n = Math.max(1, parseInt(num, 10) || 1);
    var out = '';
    for (var i = 0; i < val.length; i++) {
        while (n >= val[i]) {
            out += sym[i];
            n -= val[i];
        }
    }
    return out;
}

function normalizeOrientation(val) {
    return String(val || '').trim().toLowerCase() === 'landscape' ? 'landscape' : 'portrait';
}

function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function escapeHtmlWithBr(str) {
    return escapeHtml(str).replace(/\r?\n/g, '<br>');
}

function formatTanggalIndo(dateStr) {
    if (!dateStr) return '-';
    var parts = String(dateStr).split('-');
    if (parts.length !== 3) return escapeHtml(dateStr);
    var mIdx = parseInt(parts[1], 10) - 1;
    var dNum = parseInt(parts[2], 10);
    if (isNaN(mIdx) || mIdx < 0 || mIdx > 11 || isNaN(dNum)) return escapeHtml(dateStr);
    return dNum + ' ' + MONTH_FULL[mIdx] + ' ' + parts[0];
}

function formatRupiah(num) {
    var n = Math.round(Number(num) || 0);
    var neg = n < 0 ? '-' : '';
    return neg + 'Rp ' + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatNumberID(num) {
    var n = Number(num) || 0;
    if (Math.floor(n) === n) {
        return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }
    return n.toFixed(1).replace('.', ',');
}

function terbilangAngka(n) {
    n = Math.floor(Math.abs(Number(n) || 0));
    var huruf = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
    if (n === 0) return 'Nol';
    function rec(x) {
        if (x < 12) return huruf[x];
        if (x < 20) return rec(x - 10) + ' Belas';
        if (x < 100) return rec(Math.floor(x / 10)) + ' Puluh' + (x % 10 ? ' ' + rec(x % 10) : '');
        if (x < 200) return 'Seratus' + (x - 100 ? ' ' + rec(x - 100) : '');
        if (x < 1000) return rec(Math.floor(x / 100)) + ' Ratus' + (x % 100 ? ' ' + rec(x % 100) : '');
        if (x < 2000) return 'Seribu' + (x - 1000 ? ' ' + rec(x - 1000) : '');
        if (x < 1000000) return rec(Math.floor(x / 1000)) + ' Ribu' + (x % 1000 ? ' ' + rec(x % 1000) : '');
        if (x < 1000000000) return rec(Math.floor(x / 1000000)) + ' Juta' + (x % 1000000 ? ' ' + rec(x % 1000000) : '');
        if (x < 1000000000000) return rec(Math.floor(x / 1000000000)) + ' Miliar' + (x % 1000000000 ? ' ' + rec(x % 1000000000) : '');
        return rec(Math.floor(x / 1000000000000)) + ' Triliun' + (x % 1000000000000 ? ' ' + rec(x % 1000000000000) : '');
    }
    return rec(n).replace(/\s+/g, ' ').trim();
}

function getPlanningYear() {
    var el = document.getElementById('cfgTahunAnggaran');
    return (el && el.value.trim()) ? el.value.trim() : '2027';
}

function getBaseDataYear() {
    var el = document.getElementById('cfgTahunData');
    return (el && el.value.trim()) ? el.value.trim() : '2026';
}

// ==========================================================================
// KALKULASI TQM: USG/USGF, 5 WHYS (DURI BESAR & KECIL), PIE CHART & CARL
// ==========================================================================

function clampScore(v) {
    var n = parseInt(v, 10);
    if (isNaN(n)) return 1;
    return Math.max(1, Math.min(5, n));
}

function computeUsgScore(row, method, formula) {
    var u = clampScore(row.u);
    var s = clampScore(row.s);
    var g = clampScore(row.g);
    var f = clampScore(row.f);
    var isUsgf = (method === 'usgf');
    if (formula === 'mul') return isUsgf ? (u * s * g * f) : (u * s * g);
    return isUsgf ? (u + s + g + f) : (u + s + g);
}

function getUsgRankedMeta(usgObj) {
    var rows = (usgObj && usgObj.rows) ? usgObj.rows : [];
    var items = rows.map(function (r, idx) {
        return {
            idx: idx,
            score: computeUsgScore(r, usgObj.method, usgObj.formula),
            u: clampScore(r.u),
            s: clampScore(r.s)
        };
    });
    items.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        if (b.u !== a.u) return b.u - a.u;
        return b.s - a.s;
    });
    var rankByIdx = {};
    var scoreByIdx = {};
    for (var i = 0; i < items.length; i++) {
        rankByIdx[items[i].idx] = i + 1;
        scoreByIdx[items[i].idx] = items[i].score;
    }
    return {
        rankByIdx: rankByIdx,
        scoreByIdx: scoreByIdx,
        topIdx: items.length > 0 ? items[0].idx : -1
    };
}

function getBranchDeepestWhy(branch) {
    if (!branch) return { level: 0, text: '' };
    var levels = ['w5', 'w4', 'w3', 'w2', 'w1'];
    for (var i = 0; i < levels.length; i++) {
        var txt = (branch[levels[i]] || '').trim();
        if (txt) return { level: 5 - i, text: txt };
    }
    return { level: 0, text: (branch.faktor || '').trim() };
}

function getBranchWhyChain(branch) {
    var chain = [];
    if (!branch) return chain;
    for (var w = 1; w <= 5; w++) {
        var v = (branch['w' + w] || '').trim();
        if (v) chain.push({ level: w, text: v });
    }
    return chain;
}

// Duri paling besar (Kategori 5M+1E + gejala pangkal Why 1) untuk kolom WHY di 5W+2H
function getBranchBigBoneSummary(branch, method) {
    if (!branch) return '';
    var cat = (method === 'fishbone') ? (branch.kategori || 'Method') : (branch.faktor || branch.kategori || 'Faktor Utama');
    var w1 = (branch.w1 || branch.faktor || '').trim();
    return cat + (w1 ? (' — ' + w1) : '');
}

function findBranchByKodeOrId(branches, branchId, kode) {
    var list = branches || [];
    var kUp = String(kode || '').trim().toUpperCase();
    for (var i = 0; i < list.length; i++) {
        if (branchId && list[i].id === branchId) return list[i];
        if (kUp && String(list[i].kode || '').trim().toUpperCase() === kUp) return list[i];
    }
    return null;
}

function assignAutoBranchCode(branches, method, kategori) {
    var prefix = 'A';
    if (method === 'fishbone') prefix = FISHBONE_CODE_PREFIX[kategori] || 'FB';
    else if (method === 'tree') prefix = 'PM';
    else if (method === 'rca') prefix = 'RC';

    var maxNum = 0;
    for (var i = 0; i < (branches || []).length; i++) {
        var cd = String(branches[i].kode || '');
        if (cd.indexOf(prefix) === 0) {
            var n = parseInt(cd.slice(prefix.length), 10);
            if (!isNaN(n) && n > maxNum) maxNum = n;
        }
    }
    return prefix + (maxNum + 1);
}

// Proporsi Akar Penyebab Terbukti Dominan terhadap 100% (untuk Pie Chart)
function getDominanProporsiData(verifRows) {
    var doms = (verifRows || []).filter(function (r) { return !!r.terbuktiDominan; });
    if (doms.length === 0) return { rawSum: 0, slices: [] };

    var rawSum = 0;
    for (var i = 0; i < doms.length; i++) {
        rawSum += Math.max(0, parseFloat(doms[i].proporsi) || 0);
    }

    var slices = [];
    for (var j = 0; j < doms.length; j++) {
        var val = Math.max(0, parseFloat(doms[j].proporsi) || 0);
        var pct = rawSum > 0 ? ((val / rawSum) * 100) : (100 / doms.length);
        slices.push({
            id: doms[j].id,
            kode: doms[j].kode || ('A' + (j + 1)),
            kategori: doms[j].kategori || '-',
            penyebab: doms[j].penyebabDiduga || '-',
            rawVal: val,
            pct: Math.round(pct * 10) / 10
        });
    }
    return { rawSum: Math.round(rawSum * 10) / 10, slices: slices };
}

function computeCarlScore(row) {
    return clampScore(row.c) * clampScore(row.a) * clampScore(row.r) * clampScore(row.l);
}

function getCarlRankedMeta(solusiRows) {
    var rows = solusiRows || [];
    var items = rows.map(function (r, idx) {
        return { idx: idx, score: computeCarlScore(r), l: clampScore(r.l) };
    });
    items.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return b.l - a.l;
    });
    var rankByIdx = {};
    var scoreByIdx = {};
    for (var i = 0; i < items.length; i++) {
        rankByIdx[items[i].idx] = i + 1;
        scoreByIdx[items[i].idx] = items[i].score;
    }
    return { rankByIdx: rankByIdx, scoreByIdx: scoreByIdx };
}

function getSolusiCoverageSummary(verifRows, solusiRows) {
    var doms = (verifRows || []).filter(function (v) { return v.terbuktiDominan; });
    var sols = solusiRows || [];
    var summary = [];
    for (var i = 0; i < doms.length; i++) {
        var d = doms[i];
        var dCode = String(d.kode || '').trim().toUpperCase();
        var matched = sols.filter(function (s) {
            var sCode = String(s.kodeAkar || '').trim().toUpperCase();
            if (d.id && s.verifId && s.verifId === d.id) return true;
            if (dCode && sCode && (sCode === dCode || sCode.indexOf(dCode) >= 0)) return true;
            return false;
        });
        var selectedCnt = matched.filter(function (s) { return !!s.terpilih; }).length;
        summary.push({
            verifId: d.id,
            kode: d.kode || ('#' + (i + 1)),
            penyebab: d.penyebabDiduga || '',
            altCount: matched.length,
            selectedCount: selectedCnt,
            ok: (matched.length >= 2 && selectedCnt >= 1)
        });
    }
    return summary;
}

function computeRowAmount(row) {
    if (!row) return 0;
    if (row.kategoriAnggaran && row.kategoriAnggaran !== 'Beranggaran') return 0;
    var vol = parseFloat(row.volume) || 0;
    var frek = parseFloat(row.frekuensi) || 0;
    var hrg = parseFloat(row.hargaSatuan) || 0;
    return Math.round(vol * frek * hrg);
}

function formatMonthsSummary(months) {
    if (!Array.isArray(months)) return '-';
    var active = [];
    for (var i = 0; i < 12; i++) {
        if (months[i]) active.push(MONTH_SHORT[i]);
    }
    if (active.length === 0) return '-';
    if (active.length === 12) return 'Jan–Des (12 Bln)';
    return active.join(', ');
}

function countActiveMonths(months) {
    if (!Array.isArray(months)) return 0;
    var c = 0;
    for (var i = 0; i < 12; i++) if (months[i]) c++;
    return c;
}

// ==========================================================================
// DERIVASI RELASIONAL: 5W+2H -> IMPLEMENTASI -> MONITORING -> EVALUASI -> SDCA
// ==========================================================================

function buildDerivedImplementasiRows(plan5w2h) {
    var eligible = (plan5w2h || []).filter(function (p) {
        return !p.jalurEksekusi || p.jalurEksekusi !== 'Usulan RUK';
    });
    if (eligible.length === 0) eligible = plan5w2h || [];

    return eligible.map(function (p) {
        return {
            id: nextUid('imp'),
            planId: p.id,
            kodeAkar: p.kodeAkar || '',
            what: p.what || '',
            why: p.why || p.duriBesarRef || '',
            when: p.when || '',
            where: p.where || '',
            who: p.who || '',
            how: p.how || '',
            frekuensi: '1 Kali / Sesuai Jadwal',
            realisasiBiaya: p.kategori === 'Beranggaran' ? (parseFloat(p.estimasiBiaya) || 0) : 0,
            sumberDana: p.sumberDana || (p.kategori === 'Beranggaran' ? 'BLUD' : p.kategori),
            hasilPelaksanaan: 'Telah dilaksanakan sesuai rencana 5W+2H dan terdokumentasi (UDNF).',
            capaianAngka: parseFloat(p.interTarget) || 100,
            capaianSatuan: p.interSatuan || '%',
            capaianUraian: p.intermediateTarget || 'Tercapai sesuai Intermediate Target'
        };
    });
}

function buildDerivedMonitoringChecklist(implRows) {
    return (implRows || []).map(function (im) {
        return {
            id: nextUid('chk'),
            implId: im.id,
            kodeAkar: im.kodeAkar || '',
            kegiatan: im.what || '',
            tepatWaktu: true, ketWaktu: 'Sesuai jadwal rencana',
            tepatSasaran: true, ketSasaran: '100% sasaran terjangkau',
            tepatTempat: true, ketTempat: 'Sesuai lokasi ditetapkan',
            tepatMetode: true, ketMetode: 'Sesuai langkah SOP/5W+2H',
            hambatan: 'Tidak ada hambatan berarti'
        };
    });
}

function buildDerivedEvaluasiIntermediate(plan5w2h, implRows) {
    var implByPlan = {};
    var implByCode = {};
    (implRows || []).forEach(function (im) {
        if (im.planId) implByPlan[im.planId] = im;
        if (im.kodeAkar) implByCode[String(im.kodeAkar).toUpperCase()] = im;
    });

    return (plan5w2h || []).map(function (p) {
        var matched = implByPlan[p.id] || implByCode[String(p.kodeAkar || '').toUpperCase()];
        var seb = parseFloat(p.interSebelum) || 0;
        var tgt = parseFloat(p.interTarget) || 100;
        var ses = matched ? (parseFloat(matched.capaianAngka) || tgt) : tgt;
        return {
            id: nextUid('evi'),
            planId: p.id,
            kodeAkar: p.kodeAkar || '',
            namaAkar: p.intermediateTarget || p.akarRef || p.what || '',
            sebelum: seb,
            target: tgt,
            sesudah: ses,
            satuan: p.interSatuan || '%',
            tercapai: ses >= tgt,
            keterangan: matched ? (matched.capaianUraian || 'Intermediate Target tercapai') : 'Dievaluasi sesuai capaian lapangan'
        };
    });
}

function buildDerivedSdcaRows(implRows, evalObj) {
    var interMap = {};
    ((evalObj && evalObj.intermediate) || []).forEach(function (ev) {
        if (ev.kodeAkar) interMap[String(ev.kodeAkar).toUpperCase()] = ev;
    });

    var eligible = (implRows || []).filter(function (im) {
        var ev = interMap[String(im.kodeAkar || '').toUpperCase()];
        return !ev || ev.tercapai !== false;
    });
    if (eligible.length === 0) eligible = implRows || [];

    return eligible.map(function (im) {
        var cleanWhat = String(im.what || 'Kegiatan Perbaikan').trim();
        return {
            id: nextUid('sdca'),
            implId: im.id,
            kodeAkar: im.kodeAkar || '',
            rencanaBerhasil: cleanWhat,
            jenisDokumen: 'SK & SOP Baru',
            namaDokumen: 'SK dan SOP ' + cleanWhat,
            ringkasanStandar: im.how || 'Pelaksanaan baku secara berkala sesuai hasil perbaikan yang terbukti efektif.',
            pj: im.who || 'Ketua Tim Mutu / PJ Terkait',
            jadwalMonevSdca: 'Bulanan (Lokmin)',
            status: 'Ditetapkan'
        };
    });
}

// ==========================================================================
// SINKRONISASI LAMPIRAN TQM & RUK + DERIVASI RPK TAHUNAN & RPK BULANAN
// ==========================================================================

function buildSyncedLampiranTqm(tqm, yr, yrData) {
    yr = yr || getPlanningYear();
    yrData = yrData || getBaseDataYear();
    var rows = (tqm.plan5w2h || []).map(function (p, idx) {
        return [
            String(idx + 1),
            '[' + (p.kodeAkar || '-') + '] ' + (p.what || '-'),
            p.intermediateTarget || '-',
            formatNumberID(p.interSebelum) + (p.interSatuan || '%') + ' → ' + formatNumberID(p.interTarget) + (p.interSatuan || '%'),
            p.jalurEksekusi || 'Implementasi TQM Segera',
            p.who || '-'
        ];
    });
    if (rows.length === 0) {
        rows.push(['1', 'Target Initial Goal', (tqm.initialGoal && tqm.initialGoal.smartNarasi) || '-', '-', '-', 'Tim Mutu']);
    }
    return {
        judul: 'MATRIKS KONTROL INTERMEDIATE TARGET DAN STANDAR BARU (SDCA) TAHUN ' + yr,
        intro: 'Lampiran ini merangkum keterkaitan antara Akar Penyebab Dominan, Rencana Perbaikan 5W+2H, Intermediate Target, dan Jalur Eksekusi (Implementasi Segera / Usulan RUK) berdasarkan data dasar Tahun ' + yrData + '.',
        outro: 'Seluruh indikator dikendalikan pada Lokakarya Mini Bulanan dan Rapat Tinjauan Manajemen (RTM).',
        orientation: 'landscape',
        tables: [
            {
                judul: 'Tabel Lampiran 1. Ringkasan Kontrol Intermediate Target Perbaikan TQM Tahun ' + yr,
                cols: ['No', 'Kode & Rencana Perbaikan (What)', 'Intermediate Target', 'Baseline → Target', 'Jalur Eksekusi', 'Penanggung Jawab'],
                rows: rows
            }
        ]
    };
}

function buildSyncedLampiranRuk(ruk, tqm, yr, yrData) {
    yr = yr || getPlanningYear();
    yrData = yrData || getBaseDataYear();
    var tema = (tqm && tqm.perumusan && tqm.perumusan.temaPerbaikan) ? tqm.perumusan.temaPerbaikan : 'Peningkatan Mutu & Layanan Puskesmas';
    var smart = (tqm && tqm.initialGoal && tqm.initialGoal.smartNarasi) ? tqm.initialGoal.smartNarasi : '-';
    var matriks = (ruk.matriks || []).filter(function (m) { return m.statusFinal === 'Disetujui Final'; });
    if (matriks.length === 0) matriks = ruk.matriks || [];

    var rows = matriks.map(function (m, idx) {
        return [
            String(idx + 1),
            (m.kegiatan || '-') + (m.asalKegiatan ? ' [' + m.asalKegiatan + ']' : ''),
            m.indikatorKinerja || smart,
            m.targetSasaran || m.sasaran || '-',
            formatMonthsSummary(m.months) + ' ' + yr,
            m.pj || '-'
        ];
    });

    if (rows.length === 0) {
        rows.push(['1', 'Target Initial Goal SMART', smart, '100% Tercapai', 'Jan–Des ' + yr, 'Tim PTP / PJ Program']);
    }

    return {
        judul: 'MATRIKS INDIKATOR KEBERHASILAN DAN MONITORING EVALUASI KEGIATAN RUK TAHUN ' + yr,
        intro: 'Lampiran ini disusun mengacu pada Tema TQM (' + tema + ') serta seluruh kegiatan final pada Matriks RUK Tahun ' + yr + ' (Data pembanding: Tahun ' + yrData + ').',
        outro: 'Pemantauan capaian indikator dilaksanakan setiap bulan pada Lokakarya Mini Bulanan dan dievaluasi menyeluruh pada Rapat Tinjauan Manajemen (RTM).',
        orientation: 'landscape',
        tables: [
            {
                judul: 'Tabel Lampiran 1. Matriks Indikator Keberhasilan, Target Output & Monev Kegiatan RUK Final Tahun ' + yr,
                cols: ['No', 'Kegiatan Final RUK', 'Indikator Keberhasilan / Output', 'Target Sasaran', 'Jadwal Monev', 'Penanggung Jawab'],
                rows: rows
            }
        ]
    };
}

function buildDerivedRpkTahunanRows(rukMatriks) {
    var out = [];
    for (var i = 0; i < (rukMatriks || []).length; i++) {
        var r = rukMatriks[i];
        if (r.statusFinal !== 'Disetujui Final') continue;
        var months = Array.isArray(r.months) && r.months.length === 12
            ? r.months.slice()
            : [true,true,true,true,true,true,true,true,true,true,true,true];
        var pagu = computeRowAmount(r);
        out.push({
            id: nextUid('rpkt'),
            rukId: r.id,
            upaya: r.upaya || '',
            kegiatan: r.kegiatan || '',
            tujuan: r.tujuan || '',
            sasaran: r.sasaran || '',
            targetSasaran: r.targetSasaran || '',
            pj: r.pj || '',
            volumeKegiatan: r.kategoriAnggaran === 'Beranggaran'
                ? (formatNumberID(r.volume) + ' ' + (r.satuan || 'Paket') + ' × ' + formatNumberID(r.frekuensi) + ' ' + (r.satuanFrek || 'Kali'))
                : (formatNumberID(r.frekuensi || 12) + ' ' + (r.satuanFrek || 'Kali') + ' (' + r.kategoriAnggaran + ')'),
            lokasi: r.lokasi || 'UPTD Puskesmas Jambesari',
            jadwalText: formatMonthsSummary(months),
            months: months,
            volume: r.volume || 0,
            satuan: r.satuan || 'Paket',
            frekuensi: r.frekuensi || 0,
            satuanFrek: r.satuanFrek || 'Kali',
            hargaSatuan: r.hargaSatuan || 0,
            paguRuk: pagu,
            sumberDana: r.sumberDana || 'BLUD',
            kategoriAnggaran: r.kategoriAnggaran || 'Beranggaran',
            output: r.indikatorKinerja || ''
        });
    }
    return out;
}

function buildDerivedRpkBulananData(rpkThnRows, yr) {
    var monthsData = [];
    var monthlyNotes = [];
    for (var m = 0; m < 12; m++) {
        var mRows = [];
        for (var i = 0; i < (rpkThnRows || []).length; i++) {
            var r = rpkThnRows[i];
            if (!r.months || !r.months[m]) continue;
            var activeCnt = Math.max(1, countActiveMonths(r.months));
            var totalThn = computeRowAmount(r);
            var biayaBln = r.kategoriAnggaran === 'Beranggaran' ? Math.round(totalThn / activeCnt) : 0;
            var volPerBln = r.kategoriAnggaran === 'Beranggaran'
                ? (formatNumberID(r.volume) + ' ' + (r.satuan || '') + ' × ' + formatNumberID(Math.max(1, Math.round((r.frekuensi || 1) / activeCnt))) + ' ' + (r.satuanFrek || 'Kali'))
                : ('1 Kali / Rutin (' + r.kategoriAnggaran + ')');
            mRows.push({
                id: nextUid('rpkb'),
                rpkThnId: r.id,
                upaya: r.upaya || '',
                kegiatan: r.kegiatan || '',
                tujuan: r.tujuan || '',
                sasaran: r.sasaran || '',
                targetSasaran: r.targetSasaran || '',
                pj: r.pj || '',
                volumeBulan: volPerBln,
                tanggalPelaksanaan: 'Minggu ke-2 ' + MONTH_FULL[m] + ' ' + yr,
                lokasi: r.lokasi || 'UPTD Puskesmas Jambesari',
                biayaBulan: biayaBln,
                sumberDana: r.kategoriAnggaran === 'Beranggaran' ? (r.sumberDana || 'BLUD') : r.kategoriAnggaran,
                output: r.output || ''
            });
        }
        monthsData.push(mRows);
        monthlyNotes.push(
            'Hasil evaluasi capaian Indikator Nasional Mutu (INM) dan kendala bulan sebelumnya pada Lokakarya Mini Bulanan menjadi dasar penjadwalan rinci pelaksanaan kegiatan Bulan ' +
            MONTH_FULL[m] + ' ' + yr + '.'
        );
    }
    return { monthsData: monthsData, monthlyNotes: monthlyNotes };
}

function createEmptyPerubahanMonths() {
    var arr = [];
    for (var m = 0; m < 12; m++) arr.push([]);
    return arr;
}

// ==========================================================================
// PRESET TUNGGAL LENGKAP v3.0: MASALAH MUTU (PMKP / INM)
// Utuh: Analisis TQM -> Implementasi, Monitoring, Evaluasi, Standar Baru SDCA
//       -> RUK -> RPK Tahunan -> RPK Bulanan -> Perubahan RPK Bulanan
// ==========================================================================

function buildMutuPresetPackage() {
    var yr = getPlanningYear();
    var yrData = getBaseDataYear();
    var today = getTodayISO();

    var mp1 = nextUid('mp'), mp2 = nextUid('mp'), mp3 = nextUid('mp'), mp4 = nextUid('mp'), mp5 = nextUid('mp');
    var im1 = nextUid('im'), im2 = nextUid('im'), im3 = nextUid('im'), im4 = nextUid('im');
    var u1 = nextUid('usg'), u2 = nextUid('usg'), u3 = nextUid('usg'), u4 = nextUid('usg');
    var br1 = nextUid('br'), br2 = nextUid('br'), br3 = nextUid('br'), br4 = nextUid('br'), br5 = nextUid('br');
    var vf1 = nextUid('vf'), vf2 = nextUid('vf'), vf3 = nextUid('vf'), vf4 = nextUid('vf'), vf5 = nextUid('vf');
    var s1a = nextUid('sol'), s1b = nextUid('sol'), s2a = nextUid('sol'), s2b = nextUid('sol');
    var s3a = nextUid('sol'), s3b = nextUid('sol'), s4a = nextUid('sol'), s4b = nextUid('sol');
    var p1 = nextUid('p5'), p2 = nextUid('p5'), p3 = nextUid('p5'), p4 = nextUid('p5');
    var imp1 = nextUid('imp'), imp2 = nextUid('imp'), imp3 = nextUid('imp'), imp4 = nextUid('imp');

    var tqmObj = {
        judul: 'ANALISIS MASALAH DAN IMPLEMENTASI PERBAIKAN MUTU BERBASIS TOTAL QUALITY MANAGEMENT (TQM) TAHUN ' + yr,
        subjudul: 'Program Peningkatan Mutu & Keselamatan Pasien (PMKP) — Akselerasi Kepatuhan 5 Momen Kebersihan Tangan (INM) Menuju Standar Baru SDCA',
        tanggal: today,
        penyusun: 'Tim Mutu & Tim Perencanaan Tingkat Puskesmas (PTP)',
        showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
        showRingkasan: true, showImplSection: true, showTtdAkhir: true, showTtdDinkes: false,
        babNewPage: false, showFooter: true,
        approvals: {
            tema: true,
            akar: true,
            planning: true,
            evaluasi: true,
            sdca: true
        },
        orientasi: {
            masalah: 'landscape', usg: 'landscape', akar: 'landscape', verifikasi: 'landscape',
            solusi: 'landscape', plan5w2h: 'landscape', impl: 'landscape', monev: 'landscape',
            eval: 'landscape', sdca: 'landscape'
        },
        pendahuluan: {
            latarBelakang: 'Program Peningkatan Mutu dan Keselamatan Pasien (PMKP) merupakan fondasi penyelenggaraan layanan kesehatan primer yang aman, bermutu, dan terstandar sebagaimana diamanatkan Permenkes Nomor 30 Tahun 2022 tentang Indikator Nasional Mutu (INM), Permenkes Nomor 34 Tahun 2022 tentang Akreditasi Puskesmas, serta Permenkes Nomor 19 Tahun 2024 tentang Integrasi Layanan Primer (ILP).\n\nBerdasarkan evaluasi capaian INM, PKP, Audit Internal, dan Survei Kepuasan Masyarakat (SKM) Tahun ' + yrData + ', masih ditemukan kesenjangan signifikan pada kepatuhan kebersihan tangan petugas (76,4% dari target >= 85%). Melalui siklus Total Quality Management (TQM) PDCA–SDCA ini, sebagian intervensi perbaikan segera diimplementasikan tanpa menunggu anggaran tahun depan, sementara kebutuhan penganggaran terprogram diusulkan melalui dokumen RUK.',
            tujuan: '1. Tujuan Umum: Mengidentifikasi, menganalisis akar masalah, mengimplementasikan perbaikan mutu secara terukur, serta menetapkan standar baru (SDCA) untuk menjaga keberlanjutan kepatuhan kebersihan tangan di UPTD Puskesmas Jambesari.\n2. Tujuan Khusus:\n   a. Menetapkan masalah prioritas mutu melalui metode USGF dan menggali akar penyebab hingga kedalaman 5 Whys.\n   b. Menentukan akar penyebab terbukti dominan (Pie Chart 100%), memilih solusi terbaik (CARL), dan menyusun rencana perbaikan 5W+2H beserta Intermediate Target serta Initial Goal.\n   c. Melaksanakan implementasi, monitoring (checklist & control chart), evaluasi Pareto, serta membakukan seluruh rencana berhasil menjadi SK dan SOP standar baru (SDCA).',
            visiRegulasi: 'Visi: Terwujudnya Masyarakat Kecamatan Jambesari Darussholah yang Sehat, Mandiri, dan Bermutu.\nMisi: (1) Menyelenggarakan layanan primer berbasis ILP yang bermutu dan mengutamakan keselamatan pasien; (2) Memperkuat tata kelola manajemen mutu berkelanjutan PDCA–SDCA.\nDasar Hukum: UU No. 17/2023; Permenkes No. 44/2016; Permenkes No. 30/2022 tentang INM; Permenkes No. 34/2022 tentang Akreditasi Puskesmas; Permenkes No. 19/2024.',
            profilSingkat: 'UPTD Puskesmas Jambesari melayani 9 desa di Kecamatan Jambesari Darussholah, Kabupaten Bondowoso, didukung 55 pegawai pada 5 struktur layanan ILP (Klaster 1–4 dan Lintas Klaster termasuk IGD, Rawat Inap, Farmasi, dan Laboratorium) di 14 ruang layanan dalam gedung.'
        },
        potensial: [
            { id: mp1, sumber: 'Mutu (INM / IMPP / Audit / IKP)', klaster: 'Klaster 1 (PPI)', uraian: 'Kepatuhan kebersihan tangan petugas (5 Momen WHO) pada 14 ruang layanan masih di bawah standar INM', target: '>= 85%', capaian: '76,4%', gap: '-8,6%', masukIdentifikasi: true },
            { id: mp2, sumber: 'Mutu (INM / IMPP / Audit / IKP)', klaster: 'Lintas Klaster (IGD/Ranap)', uraian: 'Kepatuhan identifikasi pasien (2 identitas aktif sebelum tindakan/obat) belum mencapai 100%', target: '100%', capaian: '92,0%', gap: '-8,0%', masukIdentifikasi: true },
            { id: mp3, sumber: 'Survei Kepuasan Masyarakat (SKM)', klaster: 'Klaster 1 (Loket & Poli)', uraian: 'Skor unsur kecepatan waktu pelayanan pada SKM Semester II masih di bawah target mutu prima', target: '>= 85,0', capaian: '81,2', gap: '-3,8 poin', masukIdentifikasi: true },
            { id: mp4, sumber: 'Mutu (INM / IMPP / Audit / IKP)', klaster: 'Klaster 1 (Audit Internal)', uraian: 'Persentase penyelesaian tindak lanjut temuan Audit Internal tepat waktu (<= 30 hari) belum optimal', target: '>= 90%', capaian: '78,0%', gap: '-12,0%', masukIdentifikasi: true },
            { id: mp5, sumber: 'Keluhan / Pengaduan Pelanggan', klaster: 'Lintas Klaster (Farmasi)', uraian: 'Keluhan waktu tunggu obat racikan pada jam puncak kunjungan hari Senin', target: '<= 30 mnt', capaian: '34 mnt', gap: '+4 mnt', masukIdentifikasi: false }
        ],
        identifikasi: [
            { id: im1, potensialId: mp1, sumber: 'Mutu (INM / PPI)', klaster: 'Klaster 1 (PPI)', masalah: 'Rendahnya kepatuhan kebersihan tangan petugas (5 Momen WHO) pada 14 ruang layanan UPTD Puskesmas Jambesari Tahun ' + yrData, target: '>= 85%', capaian: '76,4%', gap: '-8,6%', dampak: 'Meningkatkan risiko infeksi terkait pelayanan kesehatan (HAIs) dan kegagalan target INM Kemenkes' },
            { id: im2, potensialId: mp2, sumber: 'Mutu (INM / SKP)', klaster: 'Lintas Klaster', masalah: 'Belum tercapainya kepatuhan identifikasi pasien 100% di ruang IGD dan Rawat Inap Tahun ' + yrData, target: '100%', capaian: '92,0%', gap: '-8,0%', dampak: 'Berpotensi menimbulkan insiden keselamatan pasien (IKP) salah tindakan atau salah obat' },
            { id: im3, potensialId: mp4, sumber: 'Audit Internal', klaster: 'Klaster 1 (Mutu)', masalah: 'Belum optimalnya ketepatan penyelesaian tindak lanjut temuan Audit Internal lintas klaster Tahun ' + yrData, target: '>= 90%', capaian: '78,0%', gap: '-12,0%', dampak: 'Temuan ketidaksesuaian SOP berulang pada periode audit berikutnya' },
            { id: im4, potensialId: mp3, sumber: 'Survei SKM', klaster: 'Klaster 1 (Loket/Poli)', masalah: 'Belum optimalnya nilai unsur kecepatan waktu pelayanan pada SKM Tahun ' + yrData, target: '>= 85,0', capaian: '81,2', gap: '-3,8 poin', dampak: 'Menurunkan tingkat kepuasan dan kepercayaan masyarakat pengguna layanan' }
        ],
        usg: {
            method: 'usgf',
            formula: 'sum',
            rows: [
                { id: u1, identId: im1, klaster: 'Klaster 1 (PPI)', masalah: 'Rendahnya kepatuhan kebersihan tangan petugas (5 Momen WHO) pada 14 ruang layanan (76,4% vs target >= 85%)', u: 5, s: 5, g: 5, f: 5, keterangan: 'Indikator INM wajib lintas seluruh 55 pegawai, berdampak langsung pada HAIs & sangat layak diintervensi segera' },
                { id: u2, identId: im2, klaster: 'Lintas Klaster', masalah: 'Belum tercapainya kepatuhan identifikasi pasien 100% di IGD & Rawat Inap (92,0% vs 100%)', u: 5, s: 5, g: 4, f: 4, keterangan: 'Sasaran Keselamatan Pasien (SKP 1) berisiko tinggi, lingkup ruang lebih terbatas dibanding PPI' },
                { id: u3, identId: im3, klaster: 'Klaster 1 (Mutu)', masalah: 'Penyelesaian tindak lanjut temuan Audit Internal tepat waktu baru 78,0% (target >= 90%)', u: 4, s: 4, g: 4, f: 5, keterangan: 'Menentukan efektivitas siklus PDSA dan RTM semesteran' },
                { id: u4, identId: im4, klaster: 'Klaster 1 (Loket/Poli)', masalah: 'Skor unsur kecepatan pelayanan pada SKM sebesar 81,2 (target >= 85,0)', u: 4, s: 3, g: 4, f: 4, keterangan: 'Perlu penataan antrean RME bertahap bersama tim SIK' }
            ]
        },
        perumusan: {
            usgTopId: u1,
            rumusanMasalah: 'Masih rendahnya kepatuhan kebersihan tangan petugas (5 Momen WHO) di 14 ruang layanan UPTD Puskesmas Jambesari Tahun ' + yrData + ', yaitu baru mencapai 76,4% dari target Indikator Nasional Mutu (INM) >= 85% (kesenjangan 8,6%), terutama pada Momen 1 (sebelum kontak pasien) dan Momen 5 (setelah kontak lingkungan sekitar pasien).',
            temaPerbaikan: 'Penguatan Budaya Pencegahan & Pengendalian Infeksi (PPI) Berbasis Umpan Balik Transparan',
            judulPerbaikan: 'GERAKAN TANGAN BERSIH TERPANTAU (GERTAK-5M) MELALUI PAPAN SKOR MUTU BULANAN, MEDIA VISUAL ERGONOMIS, PENATAAN HANDRUB POINT OF CARE, DAN REFRESING LOKMIN'
        },
        akar: {
            method: 'fishbone',
            head: 'Kepatuhan Kebersihan Tangan 76,4% (< Target INM 85%)',
            treeDampak: 'Meningkatnya risiko infeksi silang/HAIs pada pasien dan petugas\nTidak tercapainya target INM Kemenkes & penurunan mutu akreditasi',
            branches: [
                {
                    id: br1, kode: 'MT1', kategori: 'Method', faktor: 'Sistem umpan balik hasil audit bulanan',
                    w1: 'Petugas tidak mengetahui capaian kepatuhan kebersihan tangan ruangannya setiap bulan',
                    w2: 'Hasil audit PPI bulanan tidak pernah dipublikasikan kembali ke tiap ruang layanan',
                    w3: 'Laporan observasi PPI selama ini hanya direkap untuk unggah portal Kemenkes dan laporan ke Kapus',
                    w4: 'Belum ditetapkan mekanisme papan skor mutu per ruangan dan pembahasan tren PPI di Lokmin',
                    w5: 'Belum adanya sistem umpan balik terbuka papan skor kepatuhan PPI bulanan per ruang layanan'
                },
                {
                    id: br2, kode: 'MR1', kategori: 'Material', faktor: 'Ketersediaan pemicu visual 5 Momen',
                    w1: 'Petugas sering lupa melakukan Momen 1 (sebelum kontak pasien) saat jam sibuk antrean',
                    w2: 'Tidak ada pemicu visual mencolok di dekat meja periksa yang langsung terlihat mata',
                    w3: 'Sebagian poster 5 Momen lama sudah pudar dan terpasang di sudut dinding belakang',
                    w4: 'Belum dilakukan pembaruan media poster kontras tinggi yang terpasang tepat di dekat handrub',
                    w5: 'Ketiadaan media pengingat visual 5 Momen yang mencolok dan terstandar di seluruh 14 ruang layanan'
                },
                {
                    id: br3, kode: 'MC1', kategori: 'Machine', faktor: 'Posisi penempatan dispenser handrub',
                    w1: 'Petugas merasa perlu berdiri/menjangkau jauh untuk memakai handrub di sela pemeriksaan cepat',
                    w2: 'Dispenser handrub di beberapa poli diletakkan di meja samping belakang atau jauh dari kursi periksa',
                    w3: 'Penempatan bracket handrub belum mengikuti tata letak ergonomis titik perawatan (point of care)',
                    w4: 'Belum dilakukan inspeksi & penataan ulang titik handrub sesuai alur kerja tiap ruang layanan',
                    w5: 'Penempatan dispenser handrub di sebagian ruang layanan belum berada pada jangkauan point of care'
                },
                {
                    id: br4, kode: 'MN1', kategori: 'Man', faktor: 'Penyegaran kompetensi 6 langkah & 5 momen',
                    w1: 'Sebagian petugas baru & staf non-klinis belum konsisten mempraktikkan 5 Momen secara benar',
                    w2: 'Sosialisasi praktik langsung 6 langkah dan 5 momen belum dilakukan secara berkala',
                    w3: 'Orientasi PPI hanya diberikan secara teori saat awal masuk tanpa simulasi ulang triwulanan',
                    w4: 'Belum dijadwalkannya sesi refresing praktik PPI terintegrasi dalam forum Lokmin Bulanan',
                    w5: 'Belum terjadwalnya refresing praktik 5 Momen & 6 Langkah PPI secara berkala di forum Lokmin'
                },
                {
                    id: br5, kode: 'EN1', kategori: 'Environment', faktor: 'Kepadatan antrean layanan pagi hari',
                    w1: 'Beban antrean pasien padat pada pukul 08.30–10.30 WIB membuat petugas tergesa-gesa',
                    w2: 'Petugas memprioritaskan kecepatan pemeriksaan dibanding jeda 20 detik handrub antar pasien',
                    w3: 'Kunjungan harian poli umum dan KIA menumpuk pada hari Senin dan Kamis',
                    w4: '', w5: ''
                }
            ]
        },
        verifikasi: {
            needTest: true,
            method: 'lapangan',
            rows: [
                {
                    id: vf1, branchId: br1, kode: 'MT1', kategori: 'Method',
                    penyebabDiduga: 'Belum adanya sistem umpan balik terbuka papan skor kepatuhan PPI bulanan per ruang layanan',
                    kesimpulan: 'Terbukti di Lapangan',
                    faktaGap: 'Hasil wawancara 20 petugas menunjukkan 16 orang (80%) tidak mengetahui skor kepatuhan ruangannya pada 3 bulan terakhir (gap keterbukaan umpan balik 80%).',
                    terbuktiDominan: true,
                    proporsi: 35
                },
                {
                    id: vf2, branchId: br2, kode: 'MR1', kategori: 'Material',
                    penyebabDiduga: 'Ketiadaan media pengingat visual 5 Momen yang mencolok dan terstandar di seluruh 14 ruang layanan',
                    kesimpulan: 'Terbukti di Lapangan',
                    faktaGap: 'Inspeksi langsung 14 ruang layanan menemukan 6 ruang (42,9%) tidak memiliki poster 5 Momen yang jelas di dekat area periksa.',
                    terbuktiDominan: true,
                    proporsi: 25
                },
                {
                    id: vf3, branchId: br3, kode: 'MC1', kategori: 'Machine',
                    penyebabDiduga: 'Penempatan dispenser handrub di sebagian ruang layanan belum berada pada jangkauan point of care',
                    kesimpulan: 'Terbukti di Lapangan',
                    faktaGap: 'Pada 5 dari 14 ruang layanan (35,7%), dispenser handrub berjarak > 1,5 meter dari meja periksa sehingga petugas melewatkan Momen 1.',
                    terbuktiDominan: true,
                    proporsi: 20
                },
                {
                    id: vf4, branchId: br4, kode: 'MN1', kategori: 'Man',
                    penyebabDiduga: 'Belum terjadwalnya refresing praktik 5 Momen & 6 Langkah PPI secara berkala di forum Lokmin',
                    kesimpulan: 'Terbukti di Lapangan',
                    faktaGap: 'Catatan Lokmin Tahun ' + yrData + ' menunjukkan 0 sesi refresing praktik PPI pada semester II; 7 dari 12 pegawai baru belum pernah simulasi ulang.',
                    terbuktiDominan: true,
                    proporsi: 20
                },
                {
                    id: vf5, branchId: br5, kode: 'EN1', kategori: 'Environment',
                    penyebabDiduga: 'Kunjungan harian poli umum dan KIA menumpuk pada hari Senin dan Kamis',
                    kesimpulan: 'Tidak Terbukti',
                    faktaGap: 'Selisih kepatuhan hari ramai (Senin 75,5%) vs hari sedang (Rabu 77,3%) hanya 1,8%, sehingga kepadatan antrean bukan penyebab dominan.',
                    terbuktiDominan: false,
                    proporsi: 0
                }
            ],
            kesimpulan: 'Berdasarkan uji fakta lapangan pada 14 ruang layanan, ditetapkan 4 Akar Penyebab Terbukti Dominan dengan total proporsi 100%: MT1 (35%), MR1 (25%), MC1 (20%), dan MN1 (20%).'
        },
        solusi: [
            { id: s1a, verifId: vf1, kodeAkar: 'MT1', akarRef: 'Belum adanya sistem umpan balik terbuka papan skor PPI bulanan per ruang', alternatif: 'Melakukan Audit Kepatuhan Kebersihan Tangan (200 Peluang/Bulan) dan Publikasi Terbuka Papan Skor Mutu per Ruangan', c: 5, a: 5, r: 5, l: 5, terpilih: true, alasan: 'Skor CARL 625, tanpa biaya tambahan, langsung dapat dijalankan segera' },
            { id: s1b, verifId: vf1, kodeAkar: 'MT1', akarRef: 'Belum adanya sistem umpan balik terbuka papan skor PPI bulanan per ruang', alternatif: 'Pengembangan aplikasi mobile pelaporan audit PPI khusus berbasis Android berbayar', c: 2, a: 3, r: 2, l: 4, terpilih: false, alasan: 'Biaya pengembangan tinggi dan waktu implementasi lama' },

            { id: s2a, verifId: vf2, kodeAkar: 'MR1', akarRef: 'Ketiadaan media pengingat visual 5 Momen yang mencolok di 14 ruang layanan', alternatif: 'Pengadaan & Pemasangan Poster Akrilik/Vinyl 5 Momen Cuci Tangan Kontras Tinggi di 14 Ruang Layanan', c: 5, a: 5, r: 5, l: 5, terpilih: true, alasan: 'Skor CARL 625, murah, tahan lama, menutup gap 42,9% ruang' },
            { id: s2b, verifId: vf2, kodeAkar: 'MR1', akarRef: 'Ketiadaan media pengingat visual 5 Momen yang mencolok di 14 ruang layanan', alternatif: 'Pemasangan layar monitor TV edukasi digital PPI di 14 ruang periksa', c: 2, a: 2, r: 2, l: 4, terpilih: false, alasan: 'Biaya pengadaan dan listrik terlalu besar' },

            { id: s3a, verifId: vf3, kodeAkar: 'MC1', akarRef: 'Penempatan dispenser handrub belum berada pada jangkauan point of care', alternatif: 'Inspeksi Ergonomis & Penataan Ulang Bracket Dispenser Handrub di Titik Point of Care (<= 1 m) pada 14 Ruang', c: 5, a: 5, r: 5, l: 4, terpilih: true, alasan: 'Skor CARL 500, langsung mempermudah akses handrub saat melayani pasien' },
            { id: s3b, verifId: vf3, kodeAkar: 'MC1', akarRef: 'Penempatan dispenser handrub belum berada pada jangkauan point of care', alternatif: 'Pengadaan 14 unit dispenser handrub sensor elektrik otomatis beserta baterai isi ulang', c: 3, a: 3, r: 3, l: 4, terpilih: false, alasan: 'Biaya pemeliharaan sensor dan baterai lebih tinggi' },

            { id: s4a, verifId: vf4, kodeAkar: 'MN1', akarRef: 'Belum terjadwalnya refresing praktik 5 Momen & 6 Langkah PPI di forum Lokmin', alternatif: 'Melaksanakan Refresing Praktik 6 Langkah & 5 Momen Cuci Tangan Triwulanan Terintegrasi Forum Lokmin Bulanan', c: 5, a: 5, r: 5, l: 4, terpilih: true, alasan: 'Skor CARL 500, tanpa biaya baru dan menjangkau 100% pegawai' },
            { id: s4b, verifId: vf4, kodeAkar: 'MN1', akarRef: 'Belum terjadwalnya refresing praktik 5 Momen & 6 Langkah PPI di forum Lokmin', alternatif: 'Mengirim seluruh 55 pegawai mengikuti workshop PPI eksternal di luar kabupaten', c: 2, a: 2, r: 3, l: 5, terpilih: false, alasan: 'Biaya perjalanan dinas besar & mengganggu layanan harian' }
        ],
        // PLANNING 5W + 2H (WHAT = Duri Terkecil, WHY = Duri Terbesar, HOW MUCH + INTERMEDIATE TARGET)
        plan5w2h: [
            {
                id: p1, solusiId: s1a, kodeAkar: 'MT1',
                akarRef: 'Belum adanya sistem umpan balik terbuka papan skor kepatuhan PPI bulanan per ruang layanan',
                duriBesarRef: 'Method — Petugas tidak mengetahui capaian kepatuhan kebersihan tangan ruangannya setiap bulan',
                solusiRef: 'Audit 200 peluang/bln & Publikasi Papan Skor Mutu per Ruangan',
                what: 'Melakukan Audit Kepatuhan Kebersihan Tangan (200 Peluang/Bulan) dan Publikasi Terbuka Papan Skor Mutu per Ruangan',
                why: 'Method — Petugas tidak mengetahui capaian kepatuhan kebersihan tangan ruangannya setiap bulan sehingga tidak terdorong memperbaiki perilaku',
                who: 'Koordinator PPI, Tim Mutu & PIC Data Klaster 1–4',
                when: 'Setiap Bulan (Minggu ke-2 observasi, tgl 5 publikasi papan skor)',
                where: '14 Ruang Layanan & Papan Informasi Mutu UPTD Puskesmas Jambesari',
                how: 'Observasi langsung 200 peluang/bln dengan lembar 5 Momen WHO, rekap skor per ruang, pemasangan grafik tren terbuka di Papan Skor Mutu',
                howMuch: 'Rp 0 (Non-Anggaran / Swadaya Tim Mutu)',
                intermediateTarget: '100% (14/14) ruang layanan menerima umpan balik terbuka skor PPI setiap bulan',
                interSebelum: 20, interTarget: 100, interSatuan: '%',
                estimasiBiaya: 0, sumberDana: 'Swadaya / Non-Anggaran', kategori: 'Non-Anggaran',
                jalurEksekusi: 'Keduanya (Implementasi & RUK)'
            },
            {
                id: p2, solusiId: s2a, kodeAkar: 'MR1',
                akarRef: 'Ketiadaan media pengingat visual 5 Momen yang mencolok di seluruh 14 ruang layanan',
                duriBesarRef: 'Material — Petugas sering lupa melakukan Momen 1 (sebelum kontak pasien) saat jam sibuk antrean',
                solusiRef: 'Pengadaan & pemasangan poster akrilik/vinyl 5 Momen WHO di 14 ruang',
                what: 'Pengadaan dan Pemasangan Poster Akrilik/Vinyl 5 Momen Cuci Tangan Kontras Tinggi di 14 Ruang Layanan',
                why: 'Material — Petugas sering lupa melakukan Momen 1 saat jam sibuk karena belum ada pemicu visual mencolok di dekat meja periksa',
                who: 'Koordinator PPI, Pejabat Keuangan BLUD & PJ 14 Ruang Layanan',
                when: 'Februari & Juli ' + yr + ' (2 Paket/Tahun)',
                where: '14 Ruang Pelayanan Dalam Gedung UPTD Puskesmas Jambesari',
                how: 'Cetak 28 poster 5 Momen kontras tinggi standar WHO, pemasangan tepat sejajar pandangan mata di dekat meja periksa & handrub',
                howMuch: 'Rp 850.000 (BLUD: 2 Paket × Rp 425.000)',
                intermediateTarget: 'Media visual 5 Momen mencolok di 14 ruang layanan terpasang lengkap 100%',
                interSebelum: 57.1, interTarget: 100, interSatuan: '%',
                estimasiBiaya: 850000, sumberDana: 'BLUD', kategori: 'Beranggaran',
                jalurEksekusi: 'Keduanya (Implementasi & RUK)'
            },
            {
                id: p3, solusiId: s3a, kodeAkar: 'MC1',
                akarRef: 'Penempatan dispenser handrub di sebagian ruang layanan belum pada jangkauan point of care',
                duriBesarRef: 'Machine — Petugas harus menjangkau jauh untuk memakai handrub di sela pemeriksaan cepat',
                solusiRef: 'Inspeksi ergonomis & penataan ulang bracket dispenser handrub di 14 ruang',
                what: 'Inspeksi Ergonomis dan Penataan Ulang Bracket Dispenser Handrub pada Jangkauan Point of Care (<= 1 Meter) di 14 Ruang',
                why: 'Machine — Petugas harus berdiri/menjangkau jauh untuk memakai handrub di sela antrean pemeriksaan cepat',
                who: 'Koordinator PPI, Petugas Sarpras & PJ Ruang Layanan',
                when: 'Februari ' + yr + ' (Penataan Menyeluruh & Cek Berkala Bulanan)',
                where: '14 Ruang Pelayanan UPTD Puskesmas Jambesari',
                how: 'Inspeksi jarak meja periksa ke handrub, pemasangan 14 bracket dinding/meja pada jarak <= 1 meter dari titik kontak pasien',
                howMuch: 'Rp 490.000 (BLUD: 14 Unit × Rp 35.000)',
                intermediateTarget: '100% (14/14) ruang layanan memiliki dispenser handrub ergonomis <= 1 meter dari titik kontak pasien',
                interSebelum: 64.3, interTarget: 100, interSatuan: '%',
                estimasiBiaya: 490000, sumberDana: 'BLUD', kategori: 'Beranggaran',
                jalurEksekusi: 'Keduanya (Implementasi & RUK)'
            },
            {
                id: p4, solusiId: s4a, kodeAkar: 'MN1',
                akarRef: 'Belum terjadwalnya refresing praktik 5 Momen & 6 Langkah PPI secara berkala di forum Lokmin',
                duriBesarRef: 'Man — Sebagian petugas baru & staf non-klinis belum konsisten mempraktikkan 5 Momen secara benar',
                solusiRef: 'Refresing praktik PPI triwulanan terintegrasi Lokmin Bulanan',
                what: 'Melaksanakan Refresing Praktik 6 Langkah dan 5 Momen Cuci Tangan Triwulanan Terintegrasi Forum Lokmin Bulanan',
                why: 'Man — Sebagian petugas baru dan staf non-klinis belum konsisten mempraktikkan 6 langkah dan 5 Momen dengan benar',
                who: 'Koordinator PPI, Ketua Tim Mutu & 55 Pegawai Puskesmas',
                when: 'Maret, Juni, September & Desember ' + yr + ' (4 Kali/Tahun)',
                where: 'Aula UPTD Puskesmas Jambesari (Terintegrasi Lokmin Bulanan)',
                how: 'Demonstrasi & uji praktik acak 6 langkah cuci tangan berdurasi 15 menit pada sesi mutu di Lokmin Bulanan serta evaluasi unit skor < 85%',
                howMuch: 'Rp 0 (Terintegrasi RUK Lokmin Bulanan)',
                intermediateTarget: '100% pegawai mengikuti refresing & lulus simulasi praktik 5 Momen / 6 Langkah cuci tangan',
                interSebelum: 41.7, interTarget: 100, interSatuan: '%',
                estimasiBiaya: 0, sumberDana: 'Terintegrasi RUK Lokmin Bulanan', kategori: 'Terintegrasi',
                jalurEksekusi: 'Keduanya (Implementasi & RUK)'
            }
        ],
        // PENETAPAN INITIAL GOAL (DI BAWAH TABEL 5W+2H) + BAR CHART KOMPARASI
        initialGoal: {
            labelIndikator: 'Kepatuhan Kebersihan Tangan (5 Momen WHO — INM)',
            baselineNum: 76.4,
            targetNum: 88.0,
            unit: '%',
            smart: {
                s: 'Meningkatkan kepatuhan 5 Momen Kebersihan Tangan pada seluruh 55 pegawai di 14 ruang pelayanan dalam gedung',
                m: 'Meningkat dari baseline 76,4% (' + yrData + ') menjadi minimal >= 88,0% (melampaui standar INM 85%)',
                a: 'Didukung Koordinator PPI, Tim Mutu, anggaran operasional BLUD yang tersedia, dan agenda rutin Lokmin Bulanan',
                r: 'Selaras dengan pemenuhan 6 INM Kemenkes (Permenkes 30/2022) dan standar Akreditasi Paripurna Puskesmas',
                t: 'Mencapai >= 85% dalam 3 bulan dan stabil >= 88,0% pada akhir siklus 6 bulan evaluasi'
            },
            smartNarasi: 'Meningkatkan kepatuhan kebersihan tangan (5 Momen WHO) 55 pegawai di 14 ruang layanan UPTD Puskesmas Jambesari dari 76,4% menjadi minimal >= 88,0% dalam 6 bulan pelaksanaan.'
        },
        // BAB V: TAHAP 1 IMPLEMENTASI PERBAIKAN (DO)
        implementasi: {
            ringkasan: 'Seluruh 4 rencana perbaikan 5W+2H telah langsung diimplementasikan secara bertahap selama periode 6 bulan (Januari–Juni) memanfaatkan sumber daya internal dan dukungan operasional BLUD berjalan tanpa menunggu tahun anggaran berikutnya.',
            rows: [
                {
                    id: imp1, planId: p1, kodeAkar: 'MT1',
                    what: 'Melakukan Audit Kepatuhan Kebersihan Tangan (200 Peluang/Bulan) dan Publikasi Terbuka Papan Skor Mutu per Ruangan',
                    why: 'Mengatasi belum adanya umpan balik terbuka capaian PPI ke tiap ruang layanan (Method)',
                    when: 'Januari–Juni ' + yr + ' (Minggu ke-2 & Publikasi tgl 5 tiap bulan)',
                    where: '14 Ruang Layanan & Papan Informasi Mutu Puskesmas',
                    who: 'Koordinator PPI & Tim Mutu (4 Observer Terlatih)',
                    how: 'Observasi 200 peluang/bln dengan formulir 5 Momen WHO, rekap skor per ruangan, dan publikasi grafik warna hijau/kuning/merah di papan mutu',
                    frekuensi: '6 Kali (Bulanan selama periode uji)',
                    realisasiBiaya: 0, sumberDana: 'Swadaya / Non-Anggaran',
                    hasilPelaksanaan: '6 siklus audit terlaksana penuh (1.200 peluang diamati) dan 14 ruang menerima papan skor terbuka tepat waktu setiap tanggal 5.',
                    capaianAngka: 100, capaianSatuan: '%',
                    capaianUraian: '100% (14/14) ruang menerima umpan balik terbuka setiap bulan'
                },
                {
                    id: imp2, planId: p2, kodeAkar: 'MR1',
                    what: 'Pengadaan dan Pemasangan Poster Akrilik/Vinyl 5 Momen Cuci Tangan Kontras Tinggi di 14 Ruang Layanan',
                    why: 'Menyediakan pemicu visual mencolok di dekat meja periksa agar petugas tidak lupa Momen 1 (Material)',
                    when: 'Minggu ke-2 Februari ' + yr,
                    where: '14 Ruang Pelayanan Dalam Gedung UPTD Puskesmas Jambesari',
                    who: 'Koordinator PPI, Pejabat Keuangan BLUD & PJ 14 Ruang',
                    how: 'Pencetakan 28 poster kontras tinggi anti-air dan pemasangan sejajar pandangan mata di dekat meja periksa serta area tindakan',
                    frekuensi: '1 Kali Pemasangan Menyeluruh (28 Poster)',
                    realisasiBiaya: 425000, sumberDana: 'BLUD',
                    hasilPelaksanaan: 'Seluruh 14 ruang pelayanan telah terpasang poster 5 Momen baru yang jelas terbaca dan terverifikasi lewat foto dokumentasi.',
                    capaianAngka: 100, capaianSatuan: '%',
                    capaianUraian: '100% (14/14) ruang terpasang poster 5 Momen standar'
                },
                {
                    id: imp3, planId: p3, kodeAkar: 'MC1',
                    what: 'Inspeksi Ergonomis dan Penataan Ulang Bracket Dispenser Handrub pada Jangkauan Point of Care (<= 1 Meter) di 14 Ruang',
                    why: 'Memudahkan petugas menjangkau handrub di sela antrean cepat tanpa meninggalkan pasien (Machine)',
                    when: 'Minggu ke-3 Februari ' + yr,
                    where: '14 Ruang Pelayanan UPTD Puskesmas Jambesari',
                    who: 'Koordinator PPI, Petugas Sarpras & PJ Ruang Layanan',
                    how: 'Pengukuran jarak meja periksa, pemasangan 14 bracket baru di dinding/sisi meja <= 1 meter dari kursi pemeriksaan, dan pengecekan isi ulang rutin',
                    frekuensi: '1 Kali Penataan + 6 Kali Cek Bulanan',
                    realisasiBiaya: 490000, sumberDana: 'BLUD',
                    hasilPelaksanaan: '14 dispenser handrub terpasang kokoh tepat di titik point of care; tidak ditemukan lagi dispenser berjarak > 1,5 meter.',
                    capaianAngka: 100, capaianSatuan: '%',
                    capaianUraian: '100% (14/14) dispenser berada <= 1 meter di point of care'
                },
                {
                    id: imp4, planId: p4, kodeAkar: 'MN1',
                    what: 'Melaksanakan Refresing Praktik 6 Langkah dan 5 Momen Cuci Tangan Triwulanan Terintegrasi Forum Lokmin Bulanan',
                    why: 'Menyeragamkan keterampilan praktik 6 langkah dan 5 Momen seluruh pegawai termasuk pegawai baru (Man)',
                    when: 'Maret & Juni ' + yr + ' (Pada Sesi Pembinaan Mutu Lokmin Bulanan)',
                    where: 'Aula UPTD Puskesmas Jambesari',
                    who: 'Koordinator PPI, Ketua Tim Mutu & 55 Pegawai',
                    how: 'Demonstrasi langsung 6 langkah, simulasi acak 10 pegawai per sesi, dan pembahasan ruang dengan kepatuhan terendah',
                    frekuensi: '2 Kali Sesi Triwulanan (Semester I)',
                    realisasiBiaya: 0, sumberDana: 'Terintegrasi Lokmin Bulanan',
                    hasilPelaksanaan: '52 dari 55 pegawai (94,5%) hadir langsung dan 3 pegawai izin mengikuti pendampingan susulan di ruang kerja (total 100% lulus praktik).',
                    capaianAngka: 96.4, capaianSatuan: '%',
                    capaianUraian: '96,4% pegawai lulus simulasi praktik 6 langkah & 5 Momen tepat'
                }
            ]
        },
        // BAB VI: TAHAP 2 MONITORING IMPLEMENTASI (CHECKLIST + RUN/CONTROL CHART + RTL)
        monitoring: {
            checklist: [
                {
                    id: nextUid('chk'), implId: imp1, kodeAkar: 'MT1',
                    kegiatan: 'Audit 200 Peluang/Bln & Publikasi Papan Skor Mutu Ruang',
                    tepatWaktu: true, ketWaktu: 'Tepat setiap tgl 5',
                    tepatSasaran: true, ketSasaran: '14/14 ruang teraudit',
                    tepatTempat: true, ketTempat: 'Semua ruang & papan mutu',
                    tepatMetode: true, ketMetode: 'Form 5 Momen WHO baku',
                    hambatan: 'Pada Bulan Maret 1 observer berhalangan cuti sehingga jadwal observasi mundur 2 hari'
                },
                {
                    id: nextUid('chk'), implId: imp2, kodeAkar: 'MR1',
                    kegiatan: 'Pemasangan Poster Akrilik/Vinyl 5 Momen di 14 Ruang',
                    tepatWaktu: true, ketWaktu: 'Selesai Minggu ke-2 Feb',
                    tepatSasaran: true, ketSasaran: '14 ruang lengkap (28 poster)',
                    tepatTempat: true, ketTempat: 'Dekat meja periksa & handrub',
                    tepatMetode: true, ketMetode: 'Sesuai desain kontras WHO',
                    hambatan: 'Di ruang IGD 1 poster sempat terlepas perekatnya akibat kelembapan dinding'
                },
                {
                    id: nextUid('chk'), implId: imp3, kodeAkar: 'MC1',
                    kegiatan: 'Penataan Ulang Bracket Dispenser Handrub Point of Care',
                    tepatWaktu: true, ketWaktu: 'Selesai Minggu ke-3 Feb',
                    tepatSasaran: true, ketSasaran: '14 titik point of care',
                    tepatTempat: true, ketTempat: 'Jarak <= 1 m dari periksa',
                    tepatMetode: true, ketMetode: 'Checklist ergonomis terisi',
                    hambatan: 'Pengisian ulang botol handrub di Poli Umum sempat kosong pada sore hari puncak kunjungan'
                },
                {
                    id: nextUid('chk'), implId: imp4, kodeAkar: 'MN1',
                    kegiatan: 'Refresing Praktik 6 Langkah & 5 Momen di Lokmin Bulanan',
                    tepatWaktu: true, ketWaktu: 'Terlaksana Mar & Jun',
                    tepatSasaran: false, ketSasaran: '3 pegawai shift jaga tidak hadir sesi aula',
                    tepatTempat: true, ketTempat: 'Aula Puskesmas',
                    tepatMetode: true, ketMetode: 'Simulasi praktik langsung',
                    hambatan: 'Pegawai shift IGD/Rawat Inap tidak dapat meninggalkan ruang bersamaan saat Lokmin'
                }
            ],
            showChart: true,
            chartType: 'control', // 'control' | 'run'
            chartTitle: 'Control Chart Tren Kepatuhan Kebersihan Tangan (Jan–Jun ' + yr + ')',
            chartUnit: '%',
            chartPoints: [
                { label: 'Base', nilai: 76.4, target: 85 },
                { label: 'Jan', nilai: 79.0, target: 85 },
                { label: 'Feb', nilai: 83.5, target: 85 },
                { label: 'Mar', nilai: 86.2, target: 85 },
                { label: 'Apr', nilai: 88.4, target: 85 },
                { label: 'Mei', nilai: 89.5, target: 85 },
                { label: 'Jun', nilai: 90.4, target: 85 }
            ],
            kesimpulan: 'Monitoring terhadap 4 kegiatan implementasi menunjukkan ketepatan waktu (100%), ketepatan tempat (100%), dan ketepatan metode (100%), dengan ketepatan sasaran awal 75% pada sesi aula akibat dinas shift IGD/Ranap. Grafik Control Chart memperlihatkan tren peningkatan stabil tanpa titik di luar batas kendali, melampaui target INM 85% sejak Bulan Maret dan mencapai 90,4% pada Bulan Juni.',
            rtl: '1. Menunjuk 2 observer cadangan PPI di tiap klaster agar jadwal observasi tidak bergeser bila ada petugas cuti.\n2. Mengganti perekat poster IGD menggunakan baut akrilik permanen.\n3. Menambahkan pengecekan volume handrub pada checklist operan shift pagi–siang oleh PJ Ruangan.\n4. Melaksanakan sesi refresing jemput bola 10 menit di ruang IGD/Rawat Inap khusus bagi petugas dinas shift.'
        },
        // BAB VII: TAHAP 3 EVALUASI KEGIATAN (PARETO INTERMEDIATE + INITIAL GOAL + DAMPAK)
        evaluasi: {
            intermediate: [
                { id: nextUid('evi'), planId: p1, kodeAkar: 'MT1', namaAkar: 'Keterbukaan Umpan Balik Papan Skor PPI Ruang', sebelum: 20.0, target: 100.0, sesudah: 100.0, satuan: '%', tercapai: true, keterangan: 'Tercapai 100% (14/14 ruang mendapat papan skor bulanan)' },
                { id: nextUid('evi'), planId: p4, kodeAkar: 'MN1', namaAkar: 'Pegawai Lulus Refresing Praktik 5 Momen/6 Langkah', sebelum: 41.7, target: 100.0, sesudah: 96.4, satuan: '%', tercapai: true, keterangan: 'Meningkat signifikan +54,7% (sisa 2 staf cuti menyusul)' },
                { id: nextUid('evi'), planId: p2, kodeAkar: 'MR1', namaAkar: 'Kelengkapan Poster Visual 5 Momen di 14 Ruang', sebelum: 57.1, target: 100.0, sesudah: 100.0, satuan: '%', tercapai: true, keterangan: 'Tercapai 100% (seluruh 14 ruang lengkap)' },
                { id: nextUid('evi'), planId: p3, kodeAkar: 'MC1', namaAkar: 'Penempatan Handrub Ergonomis Point of Care', sebelum: 64.3, target: 100.0, sesudah: 100.0, satuan: '%', tercapai: true, keterangan: 'Tercapai 100% (seluruh 14 ruang <= 1 meter)' }
            ],
            initialGoal: {
                uraian: 'Kepatuhan Kebersihan Tangan Petugas (5 Momen WHO — INM)',
                sebelum: 76.4,
                target: 88.0,
                sesudah: 90.4,
                satuan: '%',
                tercapai: true
            },
            statusBerhasil: true,
            hambatanKategori: [],
            hambatanDetail: 'Tidak terdapat kegagalan pencapaian target utama; hambatan minor berupa kehadiran shift dan pengisian ulang handrub telah terselesaikan melalui RTL Monitoring.',
            rencanaPerbaikanUlang: '',
            kesimpulan: 'Seluruh 4 Intermediate Target pada akar penyebab dominan tercapai secara signifikan dan Initial Goal kepatuhan kebersihan tangan meningkat dari 76,4% menjadi 90,4% (melampaui target 88,0% dan standar INM 85%). Dengan demikian, perbaikan terhadap masalah rendahnya kepatuhan kebersihan tangan dinyatakan BERHASIL dan dilanjutkan ke Tahap 4 Penetapan Standar Baru (SDCA).',
            dampakPositif: 'Meningkatnya kesadaran kebersihan tangan turut mendorong peningkatan kepatuhan penggunaan APD dari 94% menjadi 100%, memicu kompetisi sehat antar ruang layanan melalui papan skor mutu, serta meningkatkan kepercayaan pasien yang melihat petugas selalu membersihkan tangan sebelum pemeriksaan.',
            peluangPengembangan: 'Model Papan Skor Mutu Terbuka dan penataan ergonomis point of care ini berpeluang direplikasi untuk meningkatkan indikator INM lainnya, khususnya Kepatuhan Identifikasi Pasien (SKP 1) di IGD/Rawat Inap dan kelengkapan pengisian RME di seluruh klaster.',
            dampakNegatif: 'Peningkatan frekuensi penggunaan handrub berbasis alkohol sebesar ±28% menaikkan konsumsi stok bulanan serta menimbulkan keluhan kulit tangan kering ringan pada 4 orang petugas dengan kulit sensitif.',
            upayaMitigasi: '1. Menyesuaikan proyeksi kebutuhan stok handrub pada perencanaan pengadaan BMHP BLUD (+30% buffer stock).\n2. Menyediakan handrub berformula emolien/pelembap (gliserol/aloe vera) serta losion pelindung kulit di ruang layanan bagi petugas berkulit sensitif.'
        },
        // BAB VIII: TAHAP 4 PENETAPAN STANDAR BARU (SDCA)
        standarBaru: {
            pernyataan: 'Berdasarkan hasil evaluasi siklus perbaikan TQM yang membuktikan keberhasilan peningkatan kepatuhan kebersihan tangan dari 76,4% menjadi 90,4% (melampaui target Initial Goal 88,0% dan INM 85%), maka seluruh 4 rencana perbaikan yang telah terbukti efektif dengan ini DIBAKUKAN DAN DITETAPKAN SEBAGAI STANDAR BARU (SIKLUS SDCA) di lingkungan UPTD Puskesmas Jambesari melalui penerbitan Surat Keputusan (SK) dan Standar Operasional Prosedur (SOP) yang mengikat seluruh pegawai.',
            rows: [
                {
                    id: nextUid('sdca'), implId: imp1, kodeAkar: 'MT1',
                    rencanaBerhasil: 'Melakukan Audit Kepatuhan Kebersihan Tangan (200 Peluang/Bulan) dan Publikasi Terbuka Papan Skor Mutu per Ruangan',
                    jenisDokumen: 'SK & SOP Baru',
                    namaDokumen: 'SK dan SOP Melakukan Audit Kepatuhan Kebersihan Tangan Bulanan dan Publikasi Papan Skor Mutu Ruang Layanan',
                    ringkasanStandar: 'Audit 200 peluang/bln oleh observer PPI dengan cadangan terlatih, rekap per ruang, dan publikasi terbuka di papan mutu paling lambat tanggal 5 setiap bulan.',
                    pj: 'Koordinator PPI & Ketua Tim Mutu',
                    jadwalMonevSdca: 'Bulanan (Lokmin)',
                    status: 'Ditetapkan'
                },
                {
                    id: nextUid('sdca'), implId: imp2, kodeAkar: 'MR1',
                    rencanaBerhasil: 'Pengadaan dan Pemasangan Poster Akrilik/Vinyl 5 Momen Cuci Tangan Kontras Tinggi di 14 Ruang Layanan',
                    jenisDokumen: 'SOP Baru',
                    namaDokumen: 'SOP Pemeliharaan dan Verifikasi Kelengkapan Media Visual 5 Momen Kebersihan Tangan di Ruang Layanan',
                    ringkasanStandar: 'Setiap ruang layanan wajib memiliki minimal 2 media visual 5 Momen kontras tinggi terpasang permanen di dekat titik kontak pasien; dicek tiap triwulan.',
                    pj: 'Koordinator PPI & PJ 14 Ruang Layanan',
                    jadwalMonevSdca: 'Triwulanan',
                    status: 'Ditetapkan'
                },
                {
                    id: nextUid('sdca'), implId: imp3, kodeAkar: 'MC1',
                    rencanaBerhasil: 'Inspeksi Ergonomis dan Penataan Ulang Bracket Dispenser Handrub pada Jangkauan Point of Care (<= 1 Meter) di 14 Ruang',
                    jenisDokumen: 'Perubahan / Revisi SOP',
                    namaDokumen: 'Revisi SOP Penempatan Dispenser Handrub Point of Care dan Checklist Pengisian Ulang Operan Shift',
                    ringkasanStandar: 'Dispenser handrub berformula emolien wajib berada <= 1 meter dari meja periksa/tindakan dan diperiksa kecukupan volumenya pada setiap operan shift.',
                    pj: 'Koordinator PPI, Petugas Sarpras & Farmasi',
                    jadwalMonevSdca: 'Harian (Shift) & Bulanan',
                    status: 'Ditetapkan'
                },
                {
                    id: nextUid('sdca'), implId: imp4, kodeAkar: 'MN1',
                    rencanaBerhasil: 'Melaksanakan Refresing Praktik 6 Langkah dan 5 Momen Cuci Tangan Triwulanan Terintegrasi Forum Lokmin Bulanan',
                    jenisDokumen: 'SK & SOP Baru',
                    namaDokumen: 'SK dan SOP Pelaksanaan Refresing Praktik Kebersihan Tangan Triwulanan di Lokmin dan Orientasi Pegawai Baru',
                    ringkasanStandar: 'Sesi refresing praktik 15 menit wajib masuk agenda Lokmin setiap akhir triwulan disertai sesi jemput bola bagi petugas dinas shift IGD/Rawat Inap.',
                    pj: 'Koordinator PPI & Kasubbag TU',
                    jadwalMonevSdca: 'Triwulanan',
                    status: 'Ditetapkan'
                }
            ]
        },
        penutup: 'Demikian dokumen Laporan Analisis Masalah dan Implementasi Perbaikan Berbasis Total Quality Management (TQM) ini disusun secara menyeluruh dari tahap Identifikasi Masalah, Perencanaan 5W+2H, Implementasi, Monitoring, Evaluasi, hingga Penetapan Standar Baru (SDCA). Seluruh standar baru menjadi acuan operasional tetap di lingkungan UPTD Puskesmas Jambesari, sedangkan usulan kegiatan beranggaran berkelanjutan diteruskan ke Dokumen RUK Tahun ' + yr + '.',
        lampirans: []
    };
    tqmObj.lampirans = [buildSyncedLampiranTqm(tqmObj, yr, yrData)];

    // DOKUMEN 2: RUK (TERPISAH & MANDIRI — MENARIK DARI 5W+2H + KEGIATAN TAMBAHAN)
    var rukMatriks = [
        {
            id: nextUid('ruk'), planId: p1, asalKegiatan: 'Hasil TQM (5W+2H)',
            upaya: 'Klaster 1 — Mutu & PPI',
            kegiatan: 'Melakukan Audit Kepatuhan Kebersihan Tangan (200 Peluang/Bulan) dan Publikasi Terbuka Papan Skor Mutu per Ruangan',
            tujuan: 'Menjaga keberlanjutan standar baru [MT1]: 100% ruang layanan menerima umpan balik terbuka bulanan',
            sasaran: '55 Pegawai pada 14 Ruang Layanan',
            targetSasaran: '12 Kali Audit & Publikasi Papan Skor Mutu/Tahun',
            pj: 'Koordinator PPI & Tim Mutu',
            kebutuhanSD: 'Form observasi 5 Momen WHO, Papan Skor Mutu, SOP Audit PPI',
            mitra: 'PJ Klaster 1–4 & Lintas Klaster',
            waktu: 'Jan–Des ' + yr, lokasi: '14 Ruang Layanan & Papan Mutu',
            months: [true,true,true,true,true,true,true,true,true,true,true,true],
            volume: 1, satuan: 'Kegiatan', frekuensi: 12, satuanFrek: 'Bulan', hargaSatuan: 0,
            sumberDana: 'Swadaya / Non-Anggaran', kategoriAnggaran: 'Non-Anggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: 'Kepatuhan kebersihan tangan stabil >= 88% setiap bulan'
        },
        {
            id: nextUid('ruk'), planId: p2, asalKegiatan: 'Hasil TQM (5W+2H)',
            upaya: 'Klaster 1 — Mutu & PPI',
            kegiatan: 'Pengadaan dan Pemeliharaan Poster Akrilik/Vinyl 5 Momen Cuci Tangan Kontras Tinggi di 14 Ruang Layanan',
            tujuan: 'Menjamin kelengkapan 100% media visual 5 Momen standar WHO di seluruh ruang layanan [MR1]',
            sasaran: '14 Ruang Pelayanan Dalam Gedung',
            targetSasaran: '2 Paket Pengadaan/Pembaruan Media (28 Poster)',
            pj: 'Koordinator PPI & Bendahara BLUD',
            kebutuhanSD: 'Desain poster 5 Momen WHO kontras tinggi, baut akrilik',
            mitra: 'PJ 14 Ruang Layanan',
            waktu: 'Feb & Jul ' + yr, lokasi: '14 Ruang Pelayanan UPTD Puskesmas Jambesari',
            months: [false,true,false,false,false,false,true,false,false,false,false,false],
            volume: 2, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Tahun', hargaSatuan: 425000,
            sumberDana: 'BLUD', kategoriAnggaran: 'Beranggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: '100% (14/14) ruang layanan memiliki media visual 5 Momen utuh'
        },
        {
            id: nextUid('ruk'), planId: p3, asalKegiatan: 'Hasil TQM (5W+2H)',
            upaya: 'Klaster 1 — Mutu & PPI',
            kegiatan: 'Pengadaan Bracket Handrub Point of Care & Buffer Stock Handrub Berformula Emolien (+30%)',
            tujuan: 'Mempertahankan ketersediaan handrub <= 1 meter & mitigasi kulit kering petugas [MC1]',
            sasaran: '14 Ruang Pelayanan & 55 Pegawai',
            targetSasaran: '14 Unit Bracket + Buffer Stock Handrub Emolien Tahunan',
            pj: 'Koordinator PPI, Sarpras & Farmasi',
            kebutuhanSD: 'Bracket dinding/meja, handrub emolien, checklist shift',
            mitra: 'Unit Farmasi & PJ Ruang Layanan',
            waktu: 'Feb & Agt ' + yr, lokasi: '14 Ruang Pelayanan UPTD Puskesmas Jambesari',
            months: [false,true,false,false,false,false,false,true,false,false,false,false],
            volume: 14, satuan: 'Unit', frekuensi: 1, satuanFrek: 'Tahun', hargaSatuan: 35000,
            sumberDana: 'BLUD', kategoriAnggaran: 'Beranggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: '100% dispenser handrub point of care terisi penuh tanpa kekosongan'
        },
        {
            id: nextUid('ruk'), planId: p4, asalKegiatan: 'Hasil TQM (5W+2H)',
            upaya: 'Klaster 1 — Pembinaan SDM',
            kegiatan: 'Refresing Praktik 6 Langkah & 5 Momen Cuci Tangan Triwulanan Terintegrasi Forum Lokmin Bulanan',
            tujuan: 'Menjaga kompetensi 100% pegawai lama dan baru sesuai standar baru SDCA [MN1]',
            sasaran: '55 Pegawai UPTD Puskesmas Jambesari',
            targetSasaran: '4 Kali Sesi Triwulanan (Terintegrasi Lokmin)',
            pj: 'Koordinator PPI & Ketua Tim Mutu',
            kebutuhanSD: 'Handrub simulasi, daftar tilik 6 langkah',
            mitra: 'Klaster 1 Manajemen (Penyelenggara Lokmin)',
            waktu: 'Mar, Jun, Sep, Des ' + yr, lokasi: 'Aula Puskesmas (Terintegrasi Lokmin)',
            months: [false,false,true,false,false,true,false,false,true,false,false,true],
            volume: 1, satuan: 'Sesi', frekuensi: 4, satuanFrek: 'Triwulan', hargaSatuan: 0,
            sumberDana: 'Terintegrasi RUK Lokmin Bulanan', kategoriAnggaran: 'Terintegrasi',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: '100% pegawai lulus simulasi praktik 6 langkah & 5 Momen'
        },
        {
            id: nextUid('ruk'), planId: '', asalKegiatan: 'Tambahan (RAB/TOR / Lainnya)',
            upaya: 'Klaster 1 — Audit Internal & RTM',
            kegiatan: 'Pelaksanaan Audit Internal Lintas Klaster & Rapat Tinjauan Manajemen (RTM) Semester I & II',
            tujuan: 'Memverifikasi kepatuhan SOP seluruh klaster & standar baru SDCA serta menetapkan keputusan korektif pimpinan',
            sasaran: '5 Area Layanan (Klaster 1–4 & Lintas Klaster) — 30 Pegawai',
            targetSasaran: '2 Siklus Audit Internal (Mei & Nov) + 2 Kali RTM (Jun & Des)',
            pj: 'Ketua Tim Mutu & Ketua Tim Audit Internal',
            kebutuhanSD: '6 Auditor Internal, daftar tilik, LKS, konsumsi rapat BLUD',
            mitra: 'Kepala Puskesmas & Seluruh PJ Klaster',
            waktu: 'Mei, Jun, Nov, Des ' + yr, lokasi: 'Aula & Ruang Layanan Puskesmas',
            months: [false,false,false,false,true,true,false,false,false,false,true,true],
            volume: 30, satuan: 'Org', frekuensi: 4, satuanFrek: 'Kali', hargaSatuan: 35000,
            sumberDana: 'BLUD', kategoriAnggaran: 'Beranggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: '2 Laporan Audit Internal (RTL >= 90%) & 2 Dokumen Rekomendasi RTM'
        }
    ];

    var rukObj = {
        judul: 'RENCANA USULAN KEGIATAN (RUK) PROGRAM PENINGKATAN MUTU & KESELAMATAN PASIEN (PMKP) TAHUN ' + yr,
        subjudul: 'Klaster 1 Manajemen — Usulan Keberlanjutan Perbaikan TQM & Kegiatan Rutin Akreditasi',
        tanggal: today,
        penyusun: 'Tim Perencanaan Tingkat Puskesmas (PTP) & Tim Mutu',
        showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
        showTtdAkhir: true, showTtdDinkes: false, showFooter: true,
        orientasi: 'landscape',
        pengantar: 'Dokumen Rencana Usulan Kegiatan (RUK) Tahun Anggaran ' + yr + ' ini merupakan tindak lanjut penganggaran dan penjadwalan terpadu dari hasil Analisis Masalah & Implementasi Perbaikan Berbasis TQM (rencana 5W+2H), dilengkapi usulan kegiatan rutin akreditasi serta rujukan RAB/TOR. Seluruh usulan berstatus Disetujui Final menjadi dasar penyusunan RPK Tahunan.',
        matriks: rukMatriks,
        penutup: 'Demikian dokumen Rencana Usulan Kegiatan (RUK) Tahun Anggaran ' + yr + ' ini disusun sebagai acuan pembahasan anggaran dan dasar penyusunan RPK Tahunan serta RPK Bulanan di lingkungan UPTD Puskesmas Jambesari.',
        lampirans: []
    };
    rukObj.lampirans = [buildSyncedLampiranRuk(rukObj, tqmObj, yr, yrData)];

    var rpkThnRows = buildDerivedRpkTahunanRows(rukMatriks);
    var rpkBlnDerived = buildDerivedRpkBulananData(rpkThnRows, yr);

    var perubMonths = createEmptyPerubahanMonths();
    var mayRows = rpkBlnDerived.monthsData[4] || [];
    var auditRowMay = mayRows.length > 1 ? mayRows[1] : (mayRows[0] || null);
    perubMonths[4] = [
        {
            id: nextUid('prb'),
            sourceRpkId: auditRowMay ? auditRowMay.id : '',
            isIncidental: false,
            upaya: auditRowMay ? auditRowMay.upaya : 'Klaster 1 — Audit Internal & RTM',
            kegiatan: auditRowMay ? auditRowMay.kegiatan : 'Pelaksanaan Audit Internal Lintas Klaster Semester I',
            jenisPerubahan: 'Pergeseran Jadwal',
            semulaJadwal: auditRowMay ? auditRowMay.tanggalPelaksanaan : ('Minggu ke-2 Mei ' + yr),
            semulaLokasi: auditRowMay ? auditRowMay.lokasi : 'Aula & Ruang Layanan UPTD Puskesmas Jambesari',
            semulaVolume: auditRowMay ? auditRowMay.volumeBulan : '30 Org × 1 Kali',
            semulaBiaya: auditRowMay ? auditRowMay.biayaBulan : 1050000,
            menjadiJadwal: 'Minggu ke-4 Mei ' + yr + ' (25–29 Mei ' + yr + ')',
            menjadiLokasi: 'Aula & Ruang Layanan UPTD Puskesmas Jambesari (Tetap)',
            menjadiVolume: '30 Org × 1 Kali (Tetap)',
            menjadiBiaya: auditRowMay ? auditRowMay.biayaBulan : 1050000,
            alasanPerubahan: 'Pada Minggu ke-2 Mei ' + yr + ' terdapat kegiatan verifikasi lapangan mendadak dari Dinas Kesehatan dan respon cepat surveilans DBD sehingga sebagian besar PJ Klaster dan Auditor Internal bertugas di lapangan.',
            dampakTarget: 'Tidak mengurangi cakupan 5 area klaster yang diaudit; laporan hasil audit tetap rampung sebelum RTM Semester I pada Bulan Juni ' + yr + '.',
            tindakLanjut: 'Ditetapkan jadwal pengganti 25–29 Mei ' + yr + ' berdasarkan kesepakatan Lokmin Bulanan dan diterbitkan pemberitahuan revisi jadwal kepada seluruh PJ Klaster.'
        }
    ];

    return {
        tqm: tqmObj,
        ruk: rukObj,
        rpkTahunan: {
            judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) TAHUNAN PROGRAM PMKP TAHUN ' + yr,
            subjudul: 'Penjabaran Operasional RUK Final Disetujui & Pagu Definitif BLUD Tahun Anggaran ' + yr,
            tanggal: today,
            orientasi: 'landscape',
            showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
            showRekap: true, showTtdAkhir: true, showTtdDinkes: false, showFooter: true,
            pengantar: 'Rencana Pelaksanaan Kegiatan (RPK) Tahunan Program PMKP Tahun ' + yr + ' ini disusun berdasarkan seluruh kegiatan berstatus Disetujui Final pada RUK Tahun ' + yr + ' dan dijadwalkan sepanjang 12 bulan.',
            rows: rpkThnRows,
            penutup: 'Demikian Rencana Pelaksanaan Kegiatan (RPK) Tahunan Tahun ' + yr + ' ini ditetapkan sebagai dasar penjabaran RPK Bulanan dan evaluasi kinerja pada Lokakarya Mini serta Rapat Tinjauan Manajemen.',
            lampirans: []
        },
        rpkBulanan: {
            selectedMonth: 4,
            printScope: 'all_filled',
            judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN PROGRAM PMKP',
            tanggal: today,
            orientasi: 'landscape',
            showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
            showTtdAkhir: true, showFooter: true,
            monthlyNotes: rpkBlnDerived.monthlyNotes,
            monthsData: rpkBlnDerived.monthsData,
            penutup: 'Demikian Rencana Pelaksanaan Kegiatan (RPK) Bulanan ini disusun sebagai acuan operasional bulanan seluruh pelaksana kegiatan. Apabila terdapat kejadian lapangan yang mengharuskan penyesuaian, pencatatan dilakukan melalui dokumen Perubahan RPK Bulanan.',
            lampirans: []
        },
        perubahanRpk: {
            selectedMonth: 4,
            revisiKe: 'Revisi ke-1',
            judul: 'PERUBAHAN RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN PROGRAM PMKP',
            tanggal: today,
            orientasi: 'landscape',
            showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
            showRekapBiaya: true, showTtdAkhir: true, showTtdDinkes: false, showFooter: true,
            dasar: 'Berdasarkan hasil evaluasi situasi operasional lapangan dan kesepakatan pada Lokakarya Mini Bulanan UPTD Puskesmas Jambesari, diperlukan penyesuaian pelaksanaan RPK Bulanan tanpa mengubah target indikator kinerja tahunan yang telah ditetapkan dalam RPK Tahunan.',
            monthsData: perubMonths,
            penutup: 'Demikian dokumen Perubahan RPK Bulanan ini disusun sebagai jejak audit resmi (Semula vs Menjadi) atas penyesuaian operasional di lingkungan UPTD Puskesmas Jambesari.',
            lampirans: []
        }
    };
}

// Inisialisasi State Global Utama
var state = buildMutuPresetPackage();
