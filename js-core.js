// ==========================================================================
// RUK – RPK – Perubahan RPK Puskesmas Builder Pro v2.0 by Anwar Hidayat
// FILE 1/4: js-core.js
// Berisi: Konstanta, Utilitas TQM & Keuangan, Ekstraksi Duri Terkecil 5 Whys,
//         Derivasi Relasional 4 Dokumen, dan Preset Tunggal Masalah Mutu (PMKP)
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

// Variabel Global Tampilan & Fokus Preview
var currentDocMode = 'ruk';         // 'ruk' | 'rpk_tahunan' | 'rpk_bulanan' | 'perubahan_rpk'
var currentRukSubtab = 'ruk_umum';  // 'ruk_umum' | 'ruk_masalah' | 'ruk_akar' | 'ruk_solusi' | 'ruk_matriks'
var currentPaperSize = 'a4';
var currentFontFamily = 'arial';
var currentFontSize = 11;
var currentLineSpacing = '1.15';
var currentPreviewZoom = 'fit';     // 'fit' | '0.75' | '0.85' | '1'
var customLogoDataUrl = '';
var totalRenderedPages = 1;
var lastFocusAnchor = '';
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

function assembleNomor(depan, urut, unit, tahun) {
    var parts = [];
    if ((depan || '').trim()) parts.push(depan.trim());
    if ((urut || '').trim()) parts.push(urut.trim());
    if ((unit || '').trim()) parts.push(unit.trim());
    if ((tahun || '').trim()) parts.push(tahun.trim());
    return parts.join('/');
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
    return n.toFixed(2).replace('.', ',');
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
// KALKULASI TQM: USG/USGF, EKSTRAKSI DURI TERKECIL (5 WHYS), CARL & BIAYA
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
    if (formula === 'mul') {
        return isUsgf ? (u * s * g * f) : (u * s * g);
    }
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

// Ambil ujung terdalam (duri terkecil) dari cabang 5 Whys (Why 5 -> Why 1)
function getBranchDeepestWhy(branch) {
    if (!branch) return { level: 0, text: '' };
    var levels = ['w5', 'w4', 'w3', 'w2', 'w1'];
    for (var i = 0; i < levels.length; i++) {
        var txt = (branch[levels[i]] || '').trim();
        if (txt) {
            return { level: 5 - i, text: txt };
        }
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

function assignAutoBranchCode(branches, method, kategori) {
    var prefix = 'A';
    if (method === 'fishbone') {
        prefix = FISHBONE_CODE_PREFIX[kategori] || 'FB';
    } else if (method === 'tree') {
        prefix = 'PM';
    } else if (method === 'rca') {
        prefix = 'RC';
    }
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
// DERIVASI RELASIONAL: RUK FINAL -> RPK TAHUNAN -> RPK BULANAN
// ==========================================================================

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
// PRESET TUNGGAL LENGKAP: MASALAH MUTU (PMKP / INM)
// Terhubung 100% Relasional: RUK TQM -> RPK Tahunan -> RPK Bulanan -> Perubahan RPK
// ==========================================================================

function buildMutuPresetPackage() {
    var yr = getPlanningYear();
    var yrData = getBaseDataYear();
    var today = getTodayISO();

    // ID Relasional agar jejak dari Tahap 1 -> 9 saling terhubung
    var mp1 = nextUid('mp'), mp2 = nextUid('mp'), mp3 = nextUid('mp'), mp4 = nextUid('mp'), mp5 = nextUid('mp');
    var im1 = nextUid('im'), im2 = nextUid('im'), im3 = nextUid('im'), im4 = nextUid('im');
    var u1 = nextUid('usg'), u2 = nextUid('usg'), u3 = nextUid('usg'), u4 = nextUid('usg');
    var br1 = nextUid('br'), br2 = nextUid('br'), br3 = nextUid('br'), br4 = nextUid('br'), br5 = nextUid('br');
    var vf1 = nextUid('vf'), vf2 = nextUid('vf'), vf3 = nextUid('vf'), vf4 = nextUid('vf'), vf5 = nextUid('vf');
    var sol1 = nextUid('sol'), sol2 = nextUid('sol'), sol3 = nextUid('sol'), sol4 = nextUid('sol'), sol5 = nextUid('sol');
    var p1 = nextUid('p4'), p2 = nextUid('p4'), p3 = nextUid('p4'), p4 = nextUid('p4');

    var rukMatriksMutu = [
        {
            id: nextUid('ruk'),
            planId: p1,
            upaya: 'Klaster 1 — Mutu & PPI',
            kegiatan: 'Pengadaan & Pemasangan Media Visual Pengingat 5 Momen Cuci Tangan serta Penataan Ulang Titik Handrub Ergonomis di 14 Ruang Layanan',
            tujuan: 'Menyediakan pemicu visual mencolok tepat di dekat meja periksa/titik kontak pasien untuk menaikkan kepatuhan Momen 1 & 5',
            sasaran: '14 Ruang Pelayanan & 55 Pegawai UPTD Puskesmas Jambesari',
            targetSasaran: '14 Ruang Layanan (28 Poster Akrilik/Vinyl + 14 Bracket Handrub)',
            pj: 'Koordinator PPI & Bendahara BLUD',
            kebutuhanSD: 'Desain poster 5 Momen WHO kontras tinggi, bracket handrub, daftar titik ergonomis',
            mitra: 'Seluruh PJ Ruang Layanan (Klaster 1–4 & Lintas Klaster)',
            waktu: 'Feb & Jul ' + yr,
            lokasi: '14 Ruang Pelayanan UPTD Puskesmas Jambesari',
            months: [false,true,false,false,false,false,true,false,false,false,false,false],
            volume: 2, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Tahun', hargaSatuan: 650000,
            sumberDana: 'BLUD',
            kategoriAnggaran: 'Beranggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: '100% ruang layanan memiliki poster 5 Momen & dispenser handrub dalam jangkauan tangan'
        },
        {
            id: nextUid('ruk'),
            planId: p2,
            upaya: 'Klaster 1 — Mutu & PPI',
            kegiatan: 'Audit Kepatuhan Kebersihan Tangan (200 Peluang/Bulan) & Umpan Balik Terbuka Papan Skor Mutu per Ruangan',
            tujuan: 'Meningkatkan kesadaran individu petugas & mengendalikan kepatuhan kebersihan tangan stabil >= 88% setiap bulan',
            sasaran: '55 Pegawai pada 5 Struktur Klaster Layanan',
            targetSasaran: '12 Kali Audit Bulanan & 12 Kali Publikasi Papan Skor Mutu Ruang',
            pj: 'Koordinator PPI & Tim Mutu',
            kebutuhanSD: 'Formulir observasi 5 Momen WHO digital/spreadsheet, Papan Skor Mutu, SOP Audit PPI',
            mitra: 'PJ Klaster 1–4, PJ Lintas Klaster & PIC Data Unit',
            waktu: 'Jan–Des ' + yr,
            lokasi: 'Seluruh Ruang Layanan & Papan Informasi Mutu Puskesmas',
            months: [true,true,true,true,true,true,true,true,true,true,true,true],
            volume: 1, satuan: 'Kegiatan', frekuensi: 12, satuanFrek: 'Bulan', hargaSatuan: 0,
            sumberDana: 'Swadaya / Non-Anggaran',
            kategoriAnggaran: 'Non-Anggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: 'Kepatuhan kebersihan tangan INM meningkat dari 76,4% menjadi >= 88% (stabil >= 85%)'
        },
        {
            id: nextUid('ruk'),
            planId: p3,
            upaya: 'Klaster 1 — Audit Internal & RTM',
            kegiatan: 'Pelaksanaan Audit Internal Lintas Klaster & Rapat Tinjauan Manajemen (RTM) Semester I & II',
            tujuan: 'Memverifikasi kepatuhan SOP PPI/Keselamatan Pasien secara objektif dan menetapkan keputusan korektif pimpinan',
            sasaran: '5 Area Layanan (Klaster 1–4 & Lintas Klaster) melibatkan 30–35 Pegawai',
            targetSasaran: '2 Siklus Audit Internal (Mei & Nov) + 2 Kali RTM (Jun & Des)',
            pj: 'Ketua Tim Mutu & Ketua Tim Audit Internal',
            kebutuhanSD: '6 Auditor Internal independen, instrumen daftar tilik, LKS, konsumsi rapat BLUD',
            mitra: 'Kepala Puskesmas, Kasubbag TU & Seluruh PJ Klaster',
            waktu: 'Mei, Jun, Nov, Des ' + yr,
            lokasi: 'Aula & Ruang Layanan UPTD Puskesmas Jambesari',
            months: [false,false,false,false,true,true,false,false,false,false,true,true],
            volume: 30, satuan: 'Org', frekuensi: 4, satuanFrek: 'Kali', hargaSatuan: 35000,
            sumberDana: 'BLUD',
            kategoriAnggaran: 'Beranggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: '2 Laporan Audit Internal, penyelesaian RTL >= 90%, dan 2 Dokumen Rekomendasi RTM'
        },
        {
            id: nextUid('ruk'),
            planId: p4,
            upaya: 'Klaster 1 — Pembinaan SDM',
            kegiatan: 'Refresing Praktik 6 Langkah & 5 Momen Cuci Tangan serta Evaluasi Kepatuhan Terintegrasi Forum Lokmin Bulanan',
            tujuan: 'Menyegarkan keterampilan petugas lama/baru & menindaklanjuti ruang berkinerja rendah tanpa biaya rapat baru',
            sasaran: '55 Pegawai UPTD Puskesmas Jambesari',
            targetSasaran: '4 Kali Sesi Refresing Triwulanan (Terintegrasi Lokmin Bulanan)',
            pj: 'Koordinator PPI & Ketua Tim Mutu',
            kebutuhanSD: 'Handrub simulasi, daftar tilik 6 langkah, slide tren capaian INM bulanan',
            mitra: 'Klaster 1 Manajemen (Penyelenggara Lokmin Bulanan)',
            waktu: 'Mar, Jun, Sep, Des ' + yr,
            lokasi: 'Aula UPTD Puskesmas Jambesari (Terintegrasi Lokmin)',
            months: [false,false,true,false,false,true,false,false,true,false,false,true],
            volume: 1, satuan: 'Sesi', frekuensi: 4, satuanFrek: 'Triwulan', hargaSatuan: 0,
            sumberDana: 'Terintegrasi RUK Lokmin Bulanan',
            kategoriAnggaran: 'Terintegrasi',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: '100% pegawai lulus simulasi 6 langkah & 5 momen cuci tangan'
        },
        {
            id: nextUid('ruk'),
            planId: '',
            upaya: 'Klaster 1 — Sarpras PPI',
            kegiatan: 'Usulan Pengadaan 6 Unit Wastafel Pedal Otomatis Berbahan Stainless Steel untuk Ruang Tindakan & Rawat Inap',
            tujuan: 'Menambah fasilitas cuci tangan air mengalir non-sentuh sesuai standar PPI lanjutan',
            sasaran: 'IGD, Ruang Tindakan, KIA/VK, Laboratorium, dan Rawat Inap',
            targetSasaran: '6 Unit Wastafel Pedal Otomatis (Usulan APBD/DAK)',
            pj: 'Kasubbag TU & Koordinator PPI',
            kebutuhanSD: 'RAB Teknis Sarpras & Usulan ASPAK',
            mitra: 'Dinas Kesehatan Kabupaten Bondowoso',
            waktu: 'Triwulan III ' + yr,
            lokasi: 'UPTD Puskesmas Jambesari',
            months: [false,false,false,false,false,false,false,true,false,false,false,false],
            volume: 6, satuan: 'Unit', frekuensi: 1, satuanFrek: 'Tahun', hargaSatuan: 3500000,
            sumberDana: 'APBD / DAK',
            kategoriAnggaran: 'Beranggaran',
            statusFinal: 'Ditunda',
            indikatorKinerja: 'Masuk daftar usulan sarpras ASPAK tahun anggaran berikutnya'
        }
    ];

    var rpkThnRows = buildDerivedRpkTahunanRows(rukMatriksMutu);
    var rpkBlnDerived = buildDerivedRpkBulananData(rpkThnRows, yr);

    // Contoh Perubahan RPK Bulanan (Bulan Mei: index 4) agar pengguna langsung melihat jejak Semula vs Menjadi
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
            alasanPerubahan: 'Pada Minggu ke-2 Mei ' + yr + ' terdapat kegiatan verifikasi lapangan mendadak dari Dinas Kesehatan dan respon cepat surveilans kasus DBD sehingga sebagian besar PJ Klaster dan Auditor Internal bertugas di lapangan.',
            dampakTarget: 'Tidak mengurangi cakupan 5 area klaster yang diaudit; batas akhir penyerahan Laporan Hasil Audit bergeser 10 hari namun tetap selesai sebelum RTM Semester I pada Bulan Juni ' + yr + '.',
            tindakLanjut: 'Ditetapkan jadwal pengganti pada 25–29 Mei ' + yr + ' berdasarkan kesepakatan Lokakarya Mini Bulanan dan diterbitkan surat pemberitahuan revisi jadwal audit kepada seluruh PJ Klaster.'
        }
    ];

    return {
        ruk: {
            judul: 'RENCANA USULAN KEGIATAN (RUK) PROGRAM PENINGKATAN MUTU & KESELAMATAN PASIEN (PMKP) BERBASIS TQM TAHUN ' + yr,
            subjudul: 'Klaster 1 Manajemen — Percepatan Kepatuhan 5 Momen Kebersihan Tangan (INM), Audit Internal, dan Budaya Keselamatan Pasien',
            kodeDepan: '400.7', noUrut: '001', kodeUnit: '430.9.3.15', tahunNomor: yrData,
            nomorLengkap: assembleNomor('400.7', '001', '430.9.3.15', yrData),
            isManualNomor: false,
            tanggal: today,
            penyusun: 'Tim Mutu & Tim Perencanaan Tingkat Puskesmas (PTP)',
            showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
            showRingkasan: true, showTtdAkhir: true, showTtdDinkes: false, babNewPage: false, showFooter: true,
            orientasi: {
                masalah: 'landscape', usg: 'landscape', akar: 'landscape',
                verifikasi: 'landscape', solusi: 'landscape', plan4w2h: 'landscape', matriks: 'landscape'
            },
            pendahuluan: {
                latarBelakang: 'Program Peningkatan Mutu dan Keselamatan Pasien (PMKP) merupakan fondasi penyelenggaraan layanan kesehatan primer yang aman, bermutu, dan terstandar sebagaimana diamanatkan Permenkes Nomor 30 Tahun 2022 tentang Indikator Nasional Mutu (INM), Permenkes Nomor 34 Tahun 2022 tentang Akreditasi Puskesmas, serta Permenkes Nomor 19 Tahun 2024 tentang Penyelenggaraan Puskesmas berbasis Integrasi Layanan Primer (ILP).\n\nBerdasarkan evaluasi capaian INM, Penilaian Kinerja Puskesmas (PKP), Audit Internal, Survei Kepuasan Masyarakat (SKM), serta catatan keluhan pelanggan Tahun ' + yrData + ', masih ditemukan kesenjangan signifikan pada kepatuhan kebersihan tangan petugas (76,4% dari target >= 85%) dan ketepatan identifikasi pasien di ruang gawat darurat/rawat inap. Dokumen RUK Tahun ' + yr + ' ini disusun menggunakan siklus Total Quality Management (TQM) secara runtut dan berkesinambungan sebagai dasar penyusunan RPK Tahunan, RPK Bulanan, hingga pengendalian Perubahan RPK Bulanan.',
                tujuan: '1. Tujuan Umum: Menyusun Rencana Usulan Kegiatan (RUK) Program PMKP Tahun ' + yr + ' berbasis Total Quality Management (TQM) guna mewujudkan peningkatan mutu layanan dan budaya keselamatan pasien yang terukur di UPTD Puskesmas Jambesari.\n2. Tujuan Khusus:\n   a. Menghimpun daftar masalah potensial mutu dari berbagai sumber data dan menetapkan masalah prioritas utama menggunakan metode USGF.\n   b. Menggali akar penyebab masalah hingga kedalaman 5 Whys pada Diagram Fishbone 5M+1E dan memverifikasi penyebab dominan melalui uji fakta lapangan.\n   c. Menetapkan solusi terpilih (CARL), menjabarkan rencana perbaikan 4W+2H, dan menyusun Matriks RUK Final (Beranggaran, Non-Anggaran, dan Terintegrasi) sebagai dasar RPK Tahunan dan RPK Bulanan.',
                visiRegulasi: 'Visi: Terwujudnya Masyarakat Kecamatan Jambesari Darussholah yang Sehat, Mandiri, dan Bermutu.\nMisi: (1) Menyelenggarakan layanan primer berbasis ILP yang bermutu dan mengutamakan keselamatan pasien; (2) Memperkuat tata kelola manajemen mutu dan siklus perbaikan berkelanjutan PDCA/PDSA.\nDasar Hukum: UU No. 17/2023 tentang Kesehatan; Permenkes No. 44/2016 tentang Pedoman Manajemen Puskesmas; Permenkes No. 30/2022 tentang INM; Permenkes No. 34/2022 tentang Akreditasi Puskesmas; Permenkes No. 19/2024 tentang Penyelenggaraan Puskesmas.',
                profilSingkat: 'UPTD Puskesmas Jambesari melayani 9 desa di Kecamatan Jambesari Darussholah, Kabupaten Bondowoso, didukung oleh 55 pegawai yang tersebar pada 5 struktur layanan ILP (Klaster 1 Manajemen, Klaster 2 Ibu-Anak-Remaja, Klaster 3 Dewasa-Lansia, Klaster 4 P2M, dan Lintas Klaster termasuk IGD, Rawat Inap, Farmasi, dan Laboratorium) pada 14 ruang layanan dalam gedung.'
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
                    { id: u1, identId: im1, klaster: 'Klaster 1 (PPI)', masalah: 'Rendahnya kepatuhan kebersihan tangan petugas (5 Momen WHO) pada 14 ruang layanan (76,4% vs target >= 85%)', u: 5, s: 5, g: 5, f: 5, keterangan: 'Indikator INM wajib lintas seluruh 55 pegawai, berdampak langsung pada HAIs & sangat layak diintervensi cepat' },
                    { id: u2, identId: im2, klaster: 'Lintas Klaster', masalah: 'Belum tercapainya kepatuhan identifikasi pasien 100% di IGD & Rawat Inap (92,0% vs 100%)', u: 5, s: 5, g: 4, f: 4, keterangan: 'Sasaran Keselamatan Pasien (SKP 1) berisiko tinggi, lingkup ruang lebih terbatas dibanding PPI' },
                    { id: u3, identId: im3, klaster: 'Klaster 1 (Mutu)', masalah: 'Penyelesaian tindak lanjut temuan Audit Internal tepat waktu baru 78,0% (target >= 90%)', u: 4, s: 4, g: 4, f: 5, keterangan: 'Sangat menentukan efektivitas siklus PDSA dan RTM semesteran' },
                    { id: u4, identId: im4, klaster: 'Klaster 1 (Loket/Poli)', masalah: 'Skor unsur kecepatan pelayanan pada SKM sebesar 81,2 (target >= 85,0)', u: 4, s: 3, g: 4, f: 4, keterangan: 'Perlu penataan antrean RME bertahap bersama tim SIK' }
                ]
            },
            perumusan: {
                usgTopId: u1,
                rumusanMasalah: 'Masih rendahnya kepatuhan kebersihan tangan petugas (5 Momen WHO) di 14 ruang layanan UPTD Puskesmas Jambesari pada Tahun ' + yrData + ', yaitu baru mencapai 76,4% dari target Indikator Nasional Mutu (INM) >= 85% atau terdapat kesenjangan sebesar 8,6%, terutama pada Momen 1 (sebelum kontak pasien) dan Momen 5 (setelah kontak lingkungan sekitar pasien).',
                temaPerbaikan: 'Penguatan Budaya Pencegahan & Pengendalian Infeksi (PPI) Berbasis Umpan Balik Transparan',
                judulPerbaikan: 'GERAKAN TANGAN BERSIH TERPANTAU (GERTAK-5M) MELALUI PENATAAN MEDIA VISUAL ERGONOMIS, PAPAN SKOR MUTU BULANAN, DAN AUDIT INTERNAL TERINTEGRASI RTM',
                smart: {
                    s: 'Meningkatkan kepatuhan 5 Momen Kebersihan Tangan pada seluruh 55 pegawai di 14 ruang pelayanan dalam gedung',
                    m: 'Meningkat dari baseline 76,4% (' + yrData + ') menjadi minimal >= 88% (melampaui standar INM 85%)',
                    a: 'Didukung Koordinator PPI, Tim Mutu, Tim Audit Internal, pengadaan media BLUD, serta forum Lokmin Bulanan',
                    r: 'Selaras dengan pemenuhan 6 INM Kemenkes (Permenkes 30/2022) dan standar Akreditasi Paripurna Puskesmas',
                    t: 'Mencapai >= 85% pada Triwulan II dan stabil >= 88% hingga Desember Tahun ' + yr
                },
                smartNarasi: 'Meningkatkan kepatuhan kebersihan tangan (5 Momen WHO) 55 pegawai pada 14 ruang layanan UPTD Puskesmas Jambesari dari 76,4% (' + yrData + ') menjadi minimal >= 88% secara konsisten pada Desember Tahun ' + yr + '.'
            },
            akar: {
                method: 'fishbone', // 'fishbone' | 'tree' | 'rca' (PILIH SALAH SATU; 5 WHYS MENYATU DI DALAMNYA)
                head: 'Kepatuhan Kebersihan Tangan 76,4% (< Target INM 85%)',
                treeDampak: 'Meningkatnya risiko infeksi silang/HAIs pada pasien dan petugas\nTidak tercapainya target INM Kemenkes & penurunan mutu akreditasi',
                branches: [
                    {
                        id: br1, kode: 'MT1', kategori: 'Method', faktor: 'Sistem umpan balik hasil audit bulanan',
                        w1: 'Petugas tidak mengetahui capaian kepatuhan kebersihan tangan ruangannya setiap bulan',
                        w2: 'Hasil audit PPI bulanan tidak pernah dipublikasikan kembali ke tiap ruang layanan',
                        w3: 'Laporan observasi PPI selama ini hanya direkap untuk unggah portal Kemenkes dan laporan ke Kapus',
                        w4: 'Belum ditetapkan mekanisme papan skor mutu per ruangan dan pembahasan tren PPI di Lokmin/RTM',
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
                        w4: '',
                        w5: ''
                    }
                ]
            },
            verifikasi: {
                needTest: true,
                method: 'lapangan', // 'lapangan' | 'korelasi' (PILIH SALAH SATU, RINGKAS)
                rows: [
                    {
                        id: vf1, branchId: br1, kode: 'MT1', kategori: 'Method',
                        penyebabDiduga: 'Belum adanya sistem umpan balik terbuka papan skor kepatuhan PPI bulanan per ruang layanan',
                        kesimpulan: 'Terbukti di Lapangan',
                        faktaGap: 'Hasil cek arsip & wawancara 20 petugas menunjukkan 16 orang (80%) tidak mengetahui skor kepatuhan ruangannya pada 3 bulan terakhir (gap keterbukaan umpan balik 80%).',
                        terbuktiDominan: true
                    },
                    {
                        id: vf2, branchId: br2, kode: 'MR1', kategori: 'Material',
                        penyebabDiduga: 'Ketiadaan media pengingat visual 5 Momen yang mencolok dan terstandar di seluruh 14 ruang layanan',
                        kesimpulan: 'Terbukti di Lapangan',
                        faktaGap: 'Hasil inspeksi langsung 14 ruang layanan menemukan 6 ruang (42,9%) tidak memiliki poster 5 Momen yang jelas di dekat area periksa.',
                        terbuktiDominan: true
                    },
                    {
                        id: vf3, branchId: br3, kode: 'MC1', kategori: 'Machine',
                        penyebabDiduga: 'Penempatan dispenser handrub di sebagian ruang layanan belum berada pada jangkauan point of care',
                        kesimpulan: 'Terbukti di Lapangan',
                        faktaGap: 'Pada 5 dari 14 ruang layanan (35,7%), dispenser handrub berjarak > 1,5 meter dari meja periksa sehingga petugas melewatkan Momen 1 saat antrean padat.',
                        terbuktiDominan: true
                    },
                    {
                        id: vf4, branchId: br4, kode: 'MN1', kategori: 'Man',
                        penyebabDiduga: 'Belum terjadwalnya refresing praktik 5 Momen & 6 Langkah PPI secara berkala di forum Lokmin',
                        kesimpulan: 'Terbukti di Lapangan',
                        faktaGap: 'Catatan diklat/Lokmin Tahun ' + yrData + ' menunjukkan 0 sesi refresing praktik PPI dilaksanakan sepanjang semester II; 7 dari 12 pegawai baru belum pernah mengikuti simulasi ulang.',
                        terbuktiDominan: true
                    },
                    {
                        id: vf5, branchId: br5, kode: 'EN1', kategori: 'Environment',
                        penyebabDiduga: 'Kunjungan harian poli umum dan KIA menumpuk pada hari Senin dan Kamis',
                        kesimpulan: 'Tidak Terbukti',
                        faktaGap: 'Perbandingan observasi hari ramai (Senin) vs hari sedang (Rabu) menunjukkan selisih kepatuhan hanya 1,8% (75,5% vs 77,3%), sehingga kepadatan antrean bukan penyebab dominan.',
                        terbuktiDominan: false
                    }
                ],
                kesimpulan: 'Berdasarkan uji fakta lapangan pada 14 ruang layanan dan wawancara petugas, ditetapkan 4 Akar Penyebab Terbukti Dominan yaitu: (MT1) belum adanya sistem umpan balik terbuka papan skor kepatuhan PPI bulanan per ruang; (MR1) ketiadaan media visual 5 Momen yang mencolok di 42,9% ruang; (MC1) posisi handrub belum ergonomis di 35,7% ruang; serta (MN1) belum terjadwalnya refresing praktik PPI berkala di forum Lokmin.'
            },
            solusi: [
                {
                    id: sol1, verifId: vf2, kodeAkar: 'MR1 & MC1',
                    akarRef: 'Ketiadaan media visual 5 Momen & posisi handrub belum ergonomis',
                    alternatif: 'Pengadaan & pemasangan media visual 5 Momen kontras tinggi disertai penataan ulang bracket handrub tepat di titik point of care pada 14 ruang layanan',
                    c: 5, a: 5, r: 5, l: 5, terpilih: true,
                    alasan: 'Langsung menutup gap 42,9% ruang tanpa media & 35,7% posisi handrub tidak ergonomis dengan biaya BLUD terjangkau'
                },
                {
                    id: sol2, verifId: vf1, kodeAkar: 'MT1',
                    akarRef: 'Belum adanya umpan balik terbuka papan skor PPI bulanan per ruangan',
                    alternatif: 'Audit kepatuhan 200 peluang/bulan disertai publikasi terbuka Papan Skor Mutu per Ruangan (Non-Anggaran)',
                    c: 5, a: 5, r: 5, l: 5, terpilih: true,
                    alasan: 'Biaya nol, daya ungkit perilaku sangat tinggi karena setiap unit langsung melihat capaian bulanannya'
                },
                {
                    id: sol3, verifId: vf1, kodeAkar: 'MT1',
                    akarRef: 'Belum adanya umpan balik terbuka & pengawalan pimpinan atas tindak lanjut',
                    alternatif: 'Pengawalan kepatuhan SOP melalui Audit Internal Lintas Klaster & Rapat Tinjauan Manajemen (RTM) Semester I & II',
                    c: 5, a: 5, r: 5, l: 4, terpilih: true,
                    alasan: 'Mengikat komitmen Kepala Puskesmas & seluruh PJ Klaster untuk penyelesaian RTL >= 90%'
                },
                {
                    id: sol4, verifId: vf4, kodeAkar: 'MN1',
                    akarRef: 'Belum terjadwalnya refresing praktik 5 Momen & 6 Langkah PPI berkala',
                    alternatif: 'Refresing praktik 6 Langkah & 5 Momen Cuci Tangan setiap triwulan terintegrasi pada agenda Lokmin Bulanan',
                    c: 5, a: 5, r: 5, l: 4, terpilih: true,
                    alasan: 'Terintegrasi dengan agenda rutin Lokmin sehingga tanpa biaya tambahan dan menjangkau 100% pegawai'
                },
                {
                    id: sol5, verifId: vf3, kodeAkar: 'MC1',
                    akarRef: 'Penambahan fasilitas cuci tangan air mengalir non-sentuh',
                    alternatif: 'Pengadaan 6 Unit Wastafel Pedal Otomatis Stainless Steel (Usulan APBD/DAK)',
                    c: 2, a: 2, r: 3, l: 4, terpilih: false,
                    alasan: 'Membutuhkan biaya modal besar, diajukan jangka menengah melalui ASPAK'
                }
            ],
            // RENCANA PERBAIKAN 4W + 2H (What, Who, When, Where + How, How Much)
            plan4w2h: [
                {
                    id: p1, solusiId: sol1, kodeAkar: 'MR1 & MC1',
                    akarRef: 'Ketiadaan media visual 5 Momen & posisi handrub belum ergonomis',
                    solusiRef: 'Pemasangan media visual 5 Momen & penataan ulang handrub di 14 ruang',
                    what: 'Pengadaan & Pemasangan Media Visual 5 Momen serta Penataan Ulang Titik Handrub Ergonomis di 14 Ruang Layanan',
                    who: 'Koordinator PPI, Bendahara BLUD & PJ 14 Ruang Layanan',
                    when: 'Februari & Juli ' + yr + ' (2 Paket/Tahun)',
                    where: '14 Ruang Pelayanan Dalam Gedung UPTD Puskesmas Jambesari',
                    how: 'Pemetaan titik point of care tiap ruang, pengadaan 28 poster akrilik/vinyl & 14 bracket handrub sesuai SHBJ, pemasangan dan verifikasi kelengkapan',
                    howMuch: 'Rp 1.300.000 (BLUD: 2 Paket × Rp 650.000)',
                    estimasiBiaya: 1300000, sumberDana: 'BLUD', kategori: 'Beranggaran'
                },
                {
                    id: p2, solusiId: sol2, kodeAkar: 'MT1',
                    akarRef: 'Belum adanya umpan balik terbuka papan skor kepatuhan PPI bulanan',
                    solusiRef: 'Audit 200 peluang/bln & Publikasi Papan Skor Mutu per Ruangan',
                    what: 'Audit Kepatuhan Kebersihan Tangan (200 Peluang/Bulan) & Umpan Balik Terbuka Papan Skor Mutu per Ruangan',
                    who: 'Koordinator PPI, Tim Mutu & PIC Data Klaster 1–4',
                    when: 'Januari–Desember ' + yr + ' (12 Kali/Tahun, Minggu ke-2 tiap bulan)',
                    where: '14 Ruang Layanan & Papan Informasi Mutu Puskesmas',
                    how: 'Observasi langsung 200 peluang/bln memakai formulir 5 Momen WHO, rekap skor per ruang, pemasangan grafik tren pada Papan Skor Mutu setiap tanggal 5',
                    howMuch: 'Rp 0 (Non-Anggaran / Swadaya Tim Mutu)',
                    estimasiBiaya: 0, sumberDana: 'Swadaya / Non-Anggaran', kategori: 'Non-Anggaran'
                },
                {
                    id: p3, solusiId: sol3, kodeAkar: 'MT1',
                    akarRef: 'Pengawalan tindak lanjut kepatuhan SOP lintas klaster',
                    solusiRef: 'Audit Internal Lintas Klaster & RTM Semester I & II',
                    what: 'Pelaksanaan Audit Internal Lintas Klaster & Rapat Tinjauan Manajemen (RTM) Semester I & II',
                    who: 'Kepala Puskesmas, Ketua Tim Mutu, 6 Auditor Internal & PJ Klaster 1–4',
                    when: 'Mei & November (Audit Internal), Juni & Desember ' + yr + ' (RTM)',
                    where: 'Aula & Seluruh Area Klaster UPTD Puskesmas Jambesari',
                    how: 'Triangulasi bukti audit (dokumen, wawancara, observasi PPI/SKP), penerbitan LKS & RTL 30 hari, serta penetapan keputusan korektif pada forum RTM',
                    howMuch: 'Rp 4.200.000 (BLUD: 30 Org × 4 Kali × Rp 35.000)',
                    estimasiBiaya: 4200000, sumberDana: 'BLUD', kategori: 'Beranggaran'
                },
                {
                    id: p4, solusiId: sol4, kodeAkar: 'MN1',
                    akarRef: 'Belum terjadwalnya refresing praktik 5 Momen & 6 Langkah PPI',
                    solusiRef: 'Refresing praktik PPI triwulanan terintegrasi Lokmin Bulanan',
                    what: 'Refresing Praktik 6 Langkah & 5 Momen Cuci Tangan Terintegrasi Forum Lokmin Bulanan',
                    who: 'Koordinator PPI, Ketua Tim Mutu & 55 Pegawai Puskesmas',
                    when: 'Maret, Juni, September & Desember ' + yr + ' (4 Kali/Tahun)',
                    where: 'Aula UPTD Puskesmas Jambesari (Terintegrasi Lokmin Bulanan)',
                    how: 'Demonstrasi & uji praktik acak 6 langkah cuci tangan berdurasi 15 menit pada sesi pembinaan mutu di Lokmin Bulanan serta evaluasi ruang skor < 85%',
                    howMuch: 'Rp 0 (Terintegrasi RUK Lokmin Bulanan)',
                    estimasiBiaya: 0, sumberDana: 'Terintegrasi RUK Lokmin Bulanan', kategori: 'Terintegrasi'
                }
            ],
            matriks: rukMatriksMutu,
            penutup: 'Demikian dokumen Rencana Usulan Kegiatan (RUK) Program Peningkatan Mutu dan Keselamatan Pasien (PMKP) Berbasis Total Quality Management (TQM) Tahun ' + yr + ' ini disusun sebagai acuan resmi penyusunan RPK Tahunan, RPK Bulanan, serta pengendalian Perubahan RPK Bulanan di lingkungan UPTD Puskesmas Jambesari.',
            lampirans: [
                {
                    judul: 'MATRIKS INDIKATOR KEBERHASILAN PROGRAM PMKP & MONITORING SIKLUS PDSA TAHUN ' + yr,
                    intro: 'Lampiran ini menjadi instrumen pengendalian keberhasilan target Initial Goal (SMART) Program PMKP sepanjang Tahun ' + yr + '.',
                    outro: 'Capaian dievaluasi bulanan pada Lokmin Bulanan dan semesteran pada Rapat Tinjauan Manajemen (RTM).',
                    orientation: 'landscape',
                    tables: [
                        {
                            judul: 'Tabel Lampiran 1. Indikator Target Keberhasilan Program Mutu (PMKP) Tahun ' + yr,
                            cols: ['No', 'Indikator Keberhasilan', 'Baseline ' + yrData, 'Target ' + yr, 'Instrumen Verifikasi', 'Penanggung Jawab'],
                            rows: [
                                ['1', 'Kepatuhan Kebersihan Tangan Petugas (5 Momen WHO — INM)', '76,4%', '>= 88% (INM >= 85%)', 'Lembar Observasi 200 Peluang/Bln', 'Koordinator PPI'],
                                ['2', 'Kelengkapan Media Visual 5 Momen & Handrub Point of Care', '57,1% (8 Ruang)', '100% (14 Ruang)', 'Checklist Inspeksi Ruang Layanan', 'Koordinator PPI'],
                                ['3', 'Penyelesaian Tindak Lanjut Audit Internal (<= 30 Hari)', '78,0%', '>= 90%', 'Matriks RTL & Berita Acara Verifikasi', 'Ketua Tim Audit Internal'],
                                ['4', 'Pelaksanaan Rapat Tinjauan Manajemen (RTM) & Tindak Lanjut', '2 Kali (85% TL)', '2 Kali (100% TL)', 'UDNF & Dokumen Rekomendasi RTM', 'Ketua Tim Mutu']
                            ]
                        }
                    ]
                }
            ]
        },
        rpkTahunan: {
            judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) TAHUNAN PROGRAM PMKP TAHUN ' + yr,
            subjudul: 'Penjabaran Operasional RUK Final Disetujui & Pagu Definitif BLUD Tahun Anggaran ' + yr,
            kodeDepan: '400.7', noUrut: '002', kodeUnit: '430.9.3.15', tahunNomor: yr,
            nomorLengkap: assembleNomor('400.7', '002', '430.9.3.15', yr),
            isManualNomor: false,
            tanggal: today,
            orientasi: 'landscape',
            showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
            showRekap: true, showTtdAkhir: true, showTtdDinkes: false, showFooter: true,
            pengantar: 'Rencana Pelaksanaan Kegiatan (RPK) Tahunan Program PMKP Tahun ' + yr + ' ini disusun berdasarkan seluruh kegiatan berstatus Disetujui Final pada RUK Tahun ' + yr + '. Seluruh kegiatan Beranggaran (BLUD), Non-Anggaran, maupun Terintegrasi dijadwalkan selama 12 bulan untuk memastikan ketercapaian target Initial Goal kepatuhan kebersihan tangan >= 88% dan budaya keselamatan pasien.',
            rows: rpkThnRows,
            lampirans: []
        },
        rpkBulanan: {
            selectedMonth: 4, // Mei (langsung cocok dengan contoh Perubahan RPK Bulan Mei)
            printScope: 'active_month',
            judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN PROGRAM PMKP',
            kodeDepan: '400.7', noUrut: '003', kodeUnit: '430.9.3.15', tahunNomor: yr,
            nomorLengkap: assembleNomor('400.7', '003', '430.9.3.15', yr),
            isManualNomor: false,
            tanggal: today,
            orientasi: 'landscape',
            showCover: false, showKop: true, showTtdAkhir: true, showFooter: true,
            monthlyNotes: rpkBlnDerived.monthlyNotes,
            monthsData: rpkBlnDerived.monthsData,
            lampirans: []
        },
        perubahanRpk: {
            selectedMonth: 4, // Mei
            revisiKe: 'Revisi ke-1',
            judul: 'PERUBAHAN RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN PROGRAM PMKP',
            kodeDepan: '400.7', noUrut: '004', kodeUnit: '430.9.3.15', tahunNomor: yr,
            nomorLengkap: assembleNomor('400.7', '004', '430.9.3.15', yr),
            isManualNomor: false,
            tanggal: today,
            orientasi: 'landscape',
            showCover: false, showKop: true, showRekapBiaya: true, showTtdAkhir: true, showTtdDinkes: false, showFooter: true,
            dasar: 'Berdasarkan hasil evaluasi situasi operasional lapangan dan kesepakatan pada Lokakarya Mini Bulanan UPTD Puskesmas Jambesari, diperlukan penyesuaian pelaksanaan RPK Bulanan tanpa mengubah target indikator kinerja tahunan yang telah ditetapkan dalam RPK Tahunan.',
            monthsData: perubMonths,
            lampirans: []
        }
    };
}

// Inisialisasi State Global Utama
var state = buildMutuPresetPackage();
