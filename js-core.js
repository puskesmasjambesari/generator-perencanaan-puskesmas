// ==========================================================================
// RUK – RPK – DPA Puskesmas Builder Pro v1.0 by Anwar Hidayat
// FILE 1/4: js-core.js
// Berisi: Konstanta, Utilitas Format & Kalkulasi TQM/Keuangan, State Global,
//         dan 3 Preset Lengkap 4-in-1 (RUK -> RPK Tahunan -> RPK Bulanan -> DPA)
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

var KATEGORI_RUK_OPTS = ['Beranggaran', 'Non-Anggaran', 'Terintegrasi'];
var STATUS_RUK_OPTS = ['Disetujui Final', 'Draft Usulan', 'Ditunda'];

// Variabel global aplikasi
var currentDocMode = 'ruk';        // 'ruk' | 'rpk_tahunan' | 'rpk_bulanan' | 'dpa'
var currentRukSubtab = 'ruk_umum'; // 'ruk_umum' | 'ruk_masalah' | 'ruk_akar' | 'ruk_solusi' | 'ruk_matriks'
var currentPaperSize = 'a4';
var currentFontFamily = 'arial';
var currentFontSize = 11;
var currentLineSpacing = '1.15';
var customLogoDataUrl = '';
var totalRenderedPages = 1;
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
// KALKULASI SKOR TQM (USG / USGF / CARL) & KEUANGAN (RUK / RPK / DPA)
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

function computeDpaRowAmount(row) {
    if (!row) return 0;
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

function distributeToTriwulan(totalAmount, months) {
    var total = Math.round(Number(totalAmount) || 0);
    if (total <= 0) return [0, 0, 0, 0];
    var mArr = Array.isArray(months) && months.length === 12 ? months : [true,true,true,true,true,true,true,true,true,true,true,true];
    var qCounts = [0, 0, 0, 0];
    var totalActive = 0;
    for (var m = 0; m < 12; m++) {
        if (mArr[m]) {
            qCounts[Math.floor(m / 3)]++;
            totalActive++;
        }
    }
    if (totalActive === 0) {
        var eq = Math.floor(total / 4);
        return [eq, eq, eq, total - eq * 3];
    }
    var tw = [0, 0, 0, 0];
    var allocated = 0;
    var lastActiveQ = 3;
    for (var q = 0; q < 4; q++) {
        if (qCounts[q] > 0) {
            tw[q] = Math.round((total * qCounts[q]) / totalActive);
            allocated += tw[q];
            lastActiveQ = q;
        }
    }
    tw[lastActiveQ] += (total - allocated);
    return tw;
}

function guessKodeRekening(uraian, sumberDana) {
    var u = String(uraian || '').toLowerCase();
    if (u.indexOf('makan') >= 0 || u.indexOf('snack') >= 0 || u.indexOf('konsumsi') >= 0 || u.indexOf('pmt') >= 0) {
        return { kode: '5.1.02.01.01.0052', nama: 'Belanja Makanan dan Minuman Rapat / Kegiatan' };
    }
    if (u.indexOf('transport') >= 0 || u.indexOf('perjalanan') >= 0 || u.indexOf('kunjungan') >= 0 || u.indexOf('pelacakan') >= 0 || u.indexOf('investigasi') >= 0) {
        return { kode: '5.1.02.04.01.0003', nama: 'Belanja Perjalanan Dinas Dalam Kota / Transport Petugas' };
    }
    if (u.indexOf('cetak') >= 0 || u.indexOf('penggandaan') >= 0 || u.indexOf('modul') >= 0 || u.indexOf('poster') >= 0 || u.indexOf('leaflet') >= 0 || u.indexOf('stiker') >= 0) {
        return { kode: '5.1.02.01.01.0026', nama: 'Belanja Alat/Bahan untuk Kegiatan Kantor – Bahan Cetak & Penggandaan' };
    }
    if (u.indexOf('apd') >= 0 || u.indexOf('reagen') >= 0 || u.indexOf('pot dahak') >= 0 || u.indexOf('obat') >= 0 || u.indexOf('bahan medis') >= 0 || u.indexOf('bmhp') >= 0) {
        return { kode: '5.1.02.01.01.0037', nama: 'Belanja Obat-Obatan & Bahan Medis Habis Pakai (BMHP)' };
    }
    if (u.indexOf('atk') >= 0 || u.indexOf('kertas') >= 0 || u.indexOf('penjilidan') >= 0) {
        return { kode: '5.1.02.01.01.0024', nama: 'Belanja Alat/Bahan untuk Kegiatan Kantor – Alat Tulis Kantor' };
    }
    if (String(sumberDana || '').toUpperCase().indexOf('BLUD') >= 0) {
        return { kode: '5.1.02.99.99.9999', nama: 'Belanja Barang dan Jasa Operasional BLUD' };
    }
    return { kode: '5.1.02.01.01.0036', nama: 'Belanja Bahan Operasional Kegiatan Layanan Kesehatan' };
}

function getFilteredDpaRows() {
    var rows = (state && state.dpa && state.dpa.rows) ? state.dpa.rows : [];
    var flt = (state && state.dpa && state.dpa.filterSumber) ? state.dpa.filterSumber : 'ALL';
    if (flt === 'ALL') return rows;
    return rows.filter(function (r) {
        return String(r.sumberDana || '').toUpperCase().indexOf(flt) >= 0;
    });
}

// ==========================================================================
// DERIVASI OTOMATIS RPK TAHUNAN, RPK BULANAN & DRAFT DPA DARI RUK FINAL
// (Dipakai untuk menginisialisasi preset agar 4 dokumen langsung sinkron)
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
            volumeKegiatan: (r.frekuensi || 1) + ' ' + (r.satuanFrek || 'Kali') + ' (' + (r.volume || 1) + ' ' + (r.satuan || 'Paket') + ')',
            lokasi: r.lokasi || 'UPTD Puskesmas Jambesari & Wilayah Kerja',
            jadwalText: formatMonthsSummary(months),
            months: months,
            volume: r.volume || 0,
            satuan: r.satuan || 'Paket',
            frekuensi: r.frekuensi || 0,
            satuanFrek: r.satuanFrek || 'Kali',
            hargaSatuan: r.hargaSatuan || 0,
            paguRuk: pagu,
            sumberDana: r.sumberDana || 'BOK',
            kategoriAnggaran: r.kategoriAnggaran || 'Beranggaran',
            kodeRekening: r.kodeRekening || guessKodeRekening(r.kegiatan, r.sumberDana).kode,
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
                : '1 Kali / Sesuai Jadwal (' + r.kategoriAnggaran + ')';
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
                tanggalPelaksanaan: 'Minggu ke-2 s.d. ke-3 ' + MONTH_FULL[m] + ' ' + yr,
                lokasi: r.lokasi || 'Wilayah Kerja Puskesmas',
                rincianBiaya: r.kategoriAnggaran === 'Beranggaran'
                    ? ('Proporsi 1/' + activeCnt + ' dari RPK Tahunan (' + (r.sumberDana || '-') + ')')
                    : (r.kategoriAnggaran + ' — Tanpa Beban Biaya Tambahan'),
                biayaBulan: biayaBln,
                sumberDana: r.kategoriAnggaran === 'Beranggaran' ? (r.sumberDana || 'BOK') : r.kategoriAnggaran,
                output: r.output || ''
            });
        }
        monthsData.push(mRows);
        monthlyNotes.push(
            'Hasil evaluasi capaian bulan sebelumnya pada Lokakarya Mini (Lokmin) Bulanan menjadi dasar penjadwalan rinci pelaksanaan kegiatan Bulan ' +
            MONTH_FULL[m] + ' ' + yr + ' secara terpadu lintas klaster dan lintas sektor.'
        );
    }
    return { monthsData: monthsData, monthlyNotes: monthlyNotes };
}

function buildDerivedDpaRows(rpkThnRows) {
    var out = [];
    for (var i = 0; i < (rpkThnRows || []).length; i++) {
        var r = rpkThnRows[i];
        if (r.kategoriAnggaran && r.kategoriAnggaran !== 'Beranggaran') continue;
        var total = computeRowAmount(r);
        if (total <= 0) continue;
        var rek = guessKodeRekening(r.kegiatan, r.sumberDana);
        var tw = distributeToTriwulan(total, r.months);
        out.push({
            id: nextUid('dpa'),
            rpkThnId: r.id,
            kodeRekening: r.kodeRekening || rek.kode,
            namaRekening: rek.nama,
            uraianBelanja: r.kegiatan || '',
            spesifikasi: (r.upaya ? '[' + r.upaya + '] ' : '') + (r.sasaran || 'Sesuai Standar Harga Satuan Daerah'),
            volume: r.volume || 1,
            satuan: r.satuan || 'Paket',
            frekuensi: r.frekuensi || 1,
            satuanFrek: r.satuanFrek || 'Kali',
            hargaSatuan: r.hargaSatuan || 0,
            sumberDana: r.sumberDana || 'BOK',
            tw1: tw[0],
            tw2: tw[1],
            tw3: tw[2],
            tw4: tw[3]
        });
    }
    return out;
}

// ==========================================================================
// 3 PRESET PAKET LENGKAP 4-IN-1 (BERBASIS TQM PUSKESMAS BONDOWOSO)
// ==========================================================================

function buildPresetPackage(presetKey) {
    var yr = getPlanningYear();
    var yrData = getBaseDataYear();
    var today = getTodayISO();

    // ----------------------------------------------------------------------
    // PRESET 1: KLASTER 2 — KIA, GIZI & PENCEGAHAN STUNTING (DEFAULT)
    // ----------------------------------------------------------------------
    if (presetKey === 'klaster2_kia' || !presetKey) {
        var rukMatriksK2 = [
            {
                id: nextUid('ruk'),
                upaya: 'Klaster 2 — KIA',
                kegiatan: 'Pelaksanaan Kelas Ibu Hamil Terpadu & Pemasangan Stiker P4K di 9 Desa',
                tujuan: 'Meningkatkan pengetahuan tanda bahaya kehamilan & cakupan ANC K6 mencapai 100%',
                sasaran: 'Ibu hamil Trimester I–III di 9 desa wilayah kerja',
                targetSasaran: '135 Bumil (9 Desa × 4 Pertemuan = 36 Sesi)',
                pj: 'Bidan Koordinator & 9 Bidan Desa',
                kebutuhanSD: 'Bidan, Nutrisionis, Promkes, Lembar Balik KIA, Stiker P4K, Matras Senam',
                mitra: 'Kepala Desa, TP PKK Desa, Kader Posyandu (9 Desa)',
                waktu: 'Feb–Okt ' + yr,
                lokasi: '9 Balai Desa Kec. Jambesari Darussholah',
                months: [false,true,true,true,true,true,true,true,true,true,false,false],
                volume: 15, satuan: 'Org', frekuensi: 36, satuanFrek: 'Sesi', hargaSatuan: 15000,
                sumberDana: 'BOK',
                kategoriAnggaran: 'Beranggaran',
                statusFinal: 'Disetujui Final',
                indikatorKinerja: 'Cakupan ANC K6 >= 95%, skor post-test Kelas Bumil >= 85% meningkat',
                kodeRekening: '5.1.02.01.01.0052'
            },
            {
                id: nextUid('ruk'),
                upaya: 'Klaster 2 — KIA',
                kegiatan: 'Kunjungan Rumah & Pendampingan Ibu Hamil Risiko Tinggi (KEK/Anemia/Mangkir K6)',
                tujuan: 'Menjamin 100% ibu hamil Risti dan mangkir ANC terdeteksi dini serta dirujuk tepat waktu',
                sasaran: 'Ibu hamil KEK, anemia, hipertensi, dan belum K6 di 9 desa',
                targetSasaran: '48 Kunjungan (2 Petugas × 24 Kali/Tahun)',
                pj: 'PJ Klaster 2 & Bidan Desa',
                kebutuhanSD: 'Dokter/Bidan/Gizi, Tensimeter, Pita LiLA, Buku KIA, Aplikasi Kohort',
                mitra: 'Kader Pustu/Posyandu, RT/RW, Keluarga Sasaran',
                waktu: 'Jan–Des ' + yr,
                lokasi: 'Rumah Sasaran di 9 Desa',
                months: [true,true,true,true,true,true,true,true,true,true,true,true],
                volume: 2, satuan: 'Org', frekuensi: 24, satuanFrek: 'Kali', hargaSatuan: 50000,
                sumberDana: 'BOK',
                kategoriAnggaran: 'Beranggaran',
                statusFinal: 'Disetujui Final',
                indikatorKinerja: '100% Bumil Risti/KEK terpantau dan bersalin di Fasyankes',
                kodeRekening: '5.1.02.04.01.0003'
            },
            {
                id: nextUid('ruk'),
                upaya: 'Klaster 2 — Gizi & Balita',
                kegiatan: 'Pendampingan Posyandu Siklus Hidup, Pemantauan Balita T/Stunting & Edukasi PMBA',
                tujuan: 'Meningkatkan partisipasi penimbangan D/S >= 85% dan intervensi dini balita berat badan tidak naik (T)',
                sasaran: 'Balita 0–59 bulan & Kader pada 45 Posyandu binaan',
                targetSasaran: '1.850 Balita / 45 Posyandu (36 Kali Kunjungan Supervisi)',
                pj: 'Nutrisionis & Tim Gizi Klaster 2',
                kebutuhanSD: 'Antropometri kit terkalibrasi, Food Model PMBA, Aplikasi e-PPGBM',
                mitra: '225 Kader Posyandu, Perangkat Desa, TP PKK',
                waktu: 'Jan–Des ' + yr,
                lokasi: '45 Posyandu di 9 Desa',
                months: [true,true,true,true,true,true,true,true,true,true,true,true],
                volume: 2, satuan: 'Org', frekuensi: 36, satuanFrek: 'Kali', hargaSatuan: 50000,
                sumberDana: 'BOK',
                kategoriAnggaran: 'Beranggaran',
                statusFinal: 'Disetujui Final',
                indikatorKinerja: 'Cakupan D/S >= 85%, 100% balita T mendapat konseling/PMT',
                kodeRekening: '5.1.02.04.01.0003'
            },
            {
                id: nextUid('ruk'),
                upaya: 'Klaster 2 — KIA & Lab',
                kegiatan: 'Pengadaan Stiker P4K, Form Skrining Triple Eliminasi & Media Edukasi PWS KIA',
                tujuan: 'Menyediakan media pencatatan & edukasi terstandar di seluruh Pustu dan Posyandu',
                sasaran: '9 Pustu/Polindes & 420 Ibu Hamil Sasaran',
                targetSasaran: '1 Paket Cetak Tahunan (450 Set)',
                pj: 'Bidan Koordinator & Bendahara BLUD',
                kebutuhanSD: 'Desain baku Kemenkes, Percetakan lokal sesuai SHBJ',
                mitra: 'Unit Farmasi, Laboratorium, Bagian Pengadaan BLUD',
                waktu: 'Feb & Jul ' + yr,
                lokasi: 'UPTD Puskesmas Jambesari',
                months: [false,true,false,false,false,false,true,false,false,false,false,false],
                volume: 2, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Tahun', hargaSatuan: 750000,
                sumberDana: 'BLUD',
                kategoriAnggaran: 'Beranggaran',
                statusFinal: 'Disetujui Final',
                indikatorKinerja: '100% Bumil terpasang stiker P4K & memiliki hasil skrining lab lengkap',
                kodeRekening: '5.1.02.01.01.0026'
            },
            {
                id: nextUid('ruk'),
                upaya: 'Klaster 2 — Tata Kelola Digital',
                kegiatan: 'Penerapan Sistem Pengingat WhatsApp Jadwal K6 & Validasi Kohort PWS KIA Bulanan',
                tujuan: 'Mencegah lupa jadwal pemeriksaan ANC K6 & sinkronisasi data 9 desa tanpa biaya cetak tambahan',
                sasaran: '9 Bidan Desa & 420 Ibu Hamil Terdaftar',
                targetSasaran: '12 Kali Evaluasi Kohort & Broadcast Pengingat Bulanan',
                pj: 'PJ Klaster 2 & Tim SIK/IT Puskesmas',
                kebutuhanSD: 'Spreadsheet Kohort PWS KIA, Grup WA Bidan–Kader, SOP Pemantauan PWS',
                mitra: 'Klaster 1 Manajemen (Tim SIK & Mutu)',
                waktu: 'Jan–Des ' + yr,
                lokasi: 'Ruang Klaster 2 UPTD Puskesmas Jambesari',
                months: [true,true,true,true,true,true,true,true,true,true,true,true],
                volume: 1, satuan: 'Kegiatan', frekuensi: 12, satuanFrek: 'Bulan', hargaSatuan: 0,
                sumberDana: 'Swadaya / Non-Anggaran',
                kategoriAnggaran: 'Non-Anggaran',
                statusFinal: 'Disetujui Final',
                indikatorKinerja: '100% ketepatan laporan PWS KIA tgl 5 & penurunan drop-out K1–K6 < 5%',
                kodeRekening: '-'
            },
            {
                id: nextUid('ruk'),
                upaya: 'Klaster 2 — Lintas Sektor',
                kegiatan: 'Advokasi PMT Lokal Berbasis Dana Desa pada Lokakarya Mini Lintas Sektor Triwulanan',
                tujuan: 'Mengintegrasikan dukungan anggaran PMT lokal balita gizi kurang & bumil KEK melalui APBDes',
                sasaran: '9 Kepala Desa, Camat, & TP PKK Kecamatan',
                targetSasaran: '4 Kali Paparan Terintegrasi Forum Lokmin Lintas Sektor',
                pj: 'Kepala Puskesmas & PJ Klaster 2',
                kebutuhanSD: 'Bahan paparan peta desa merah/kuning PWS KIA & e-PPGBM',
                mitra: 'Kecamatan Jambesari Darussholah & 9 Pemerintah Desa',
                waktu: 'Mar, Jun, Sep, Des ' + yr,
                lokasi: 'Aula Kecamatan / Aula Puskesmas (Terintegrasi Lokmin Linsek)',
                months: [false,false,true,false,false,true,false,false,true,false,false,true],
                volume: 1, satuan: 'Forum', frekuensi: 4, satuanFrek: 'Triwulan', hargaSatuan: 0,
                sumberDana: 'Terintegrasi RUK Klaster 1 (Lokmin)',
                kategoriAnggaran: 'Terintegrasi',
                statusFinal: 'Disetujui Final',
                indikatorKinerja: 'Minimal 7 dari 9 desa mengalokasikan PMT lokal dalam APBDes',
                kodeRekening: '-'
            },
            {
                id: nextUid('ruk'),
                upaya: 'Klaster 2 — Sarpras',
                kegiatan: 'Usulan Pengadaan 1 Unit USG Portabel Tambahan untuk Layanan Keliling Pustu',
                tujuan: 'Memperluas akses skrining USG dokter pada wilayah desa terjauh',
                sasaran: '3 Desa dengan akses geografis terjauh',
                targetSasaran: '1 Unit USG Portabel (Usulan DAK Fisik / APBD Kabupaten)',
                pj: 'Kasubbag TU & PJ Klaster 2',
                kebutuhanSD: 'Proposal teknis alat kesehatan ASPAK',
                mitra: 'Dinas Kesehatan Kabupaten Bondowoso',
                waktu: 'Triwulan II ' + yr,
                lokasi: 'Pustu Wilayah Kerja',
                months: [false,false,false,true,false,false,false,false,false,false,false,false],
                volume: 1, satuan: 'Unit', frekuensi: 1, satuanFrek: 'Tahun', hargaSatuan: 65000000,
                sumberDana: 'APBD / DAK Fisik',
                kategoriAnggaran: 'Beranggaran',
                statusFinal: 'Ditunda',
                indikatorKinerja: 'Tercatat pada usulan ASPAK & Renja Dinkes tahun berikutnya',
                kodeRekening: '5.2.02.07.01.0001'
            }
        ];

        var rpkThnRows = buildDerivedRpkTahunanRows(rukMatriksK2);
        var rpkBlnDerived = buildDerivedRpkBulananData(rpkThnRows, yr);
        var dpaRows = buildDerivedDpaRows(rpkThnRows);

        return {
            presetId: 'klaster2_kia',
            ruk: {
                judul: 'RENCANA USULAN KEGIATAN (RUK) KLASTER 2 (IBU, ANAK & REMAJA) BERBASIS TOTAL QUALITY MANAGEMENT (TQM) TAHUN ' + yr,
                subjudul: 'Integrasi Layanan Primer (ILP) — Percepatan Cakupan ANC K6, Penurunan Anemia/KEK & Pencegahan Stunting',
                kodeDepan: '400.7', noUrut: '001', kodeUnit: '430.9.3.15', tahunNomor: yrData,
                nomorLengkap: assembleNomor('400.7', '001', '430.9.3.15', yrData),
                isManualNomor: false,
                tanggal: today,
                penyusun: 'Tim Perencanaan Tingkat Puskesmas (PTP) & Klaster 2',
                showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
                showRingkasan: true, showTtdAkhir: true, babNewPage: false, showFooter: true,
                orientasi: {
                    masalah: 'landscape', usg: 'landscape', fishbone: 'landscape',
                    ujiAkar: 'landscape', solusi: 'landscape', plan5w2h: 'landscape', matriks: 'landscape'
                },
                pendahuluan: {
                    latarBelakang: 'Perencanaan Tingkat Puskesmas (PTP) merupakan tahapan strategis dalam siklus manajemen Puskesmas (P1–P2–P3) sebagaimana diamanatkan Permenkes Nomor 44 Tahun 2016 dan Permenkes Nomor 19 Tahun 2024 tentang Penyelenggaraan Puskesmas berbasis Integrasi Layanan Primer (ILP). Penyusunan Rencana Usulan Kegiatan (RUK) Tahun ' + yr + ' dilaksanakan menggunakan pendekatan Total Quality Management (TQM) berbasis bukti (evidence-based planning) yang mengintegrasikan hasil capaian SPM, PKP, Indikator Mutu, survei SKM, SMD/MMD, serta masukan lintas sektor.\n\nBerdasarkan evaluasi kinerja Tahun ' + yrData + ', masih ditemukan kesenjangan signifikan pada layanan Klaster 2 (Kesehatan Ibu, Anak, dan Remaja), khususnya cakupan pelayanan antenatal terpadu K6, partisipasi penimbangan balita (D/S), serta kepatuhan konsumsi Tablet Tambah Darah (TTD) remaja putri. Dokumen RUK ini merumuskan analisis akar masalah secara terstruktur hingga rencana perbaikan 5W+2H dan matriks usulan anggaran yang siap ditindaklanjuti menjadi RPK Tahunan, RPK Bulanan, dan Draft DPA.',
                    tujuan: '1. Tujuan Umum: Menyusun Rencana Usulan Kegiatan (RUK) Tahun ' + yr + ' yang objektif, terukur, terintegrasi lintas klaster/sektor, dan berbasis TQM untuk meningkatkan derajat kesehatan ibu, anak, dan remaja di wilayah kerja UPTD Puskesmas Jambesari.\n2. Tujuan Khusus:\n   a. Mengidentifikasi dan memprioritaskan seluruh masalah kesehatan berdasarkan SPM, PKP, Mutu, SKM, SMD/MMD, dan usulan lintas sektor.\n   b. Menetapkan target Initial Goal (SMART), akar penyebab dominan terverifikasi, serta solusi terpilih berdaya ungkit tinggi.\n   c. Menyusun rencana operasional 5W+2H dan Matriks RUK (Beranggaran, Non-Anggaran, dan Terintegrasi) sebagai dasar penyusunan RPK Tahunan, RPK Bulanan, dan Draft DPA Tahun ' + yr + '.',
                    visiRegulasi: 'Visi: Terwujudnya Masyarakat Kecamatan Jambesari Darussholah yang Sehat, Mandiri, dan Bermutu.\nMisi: (1) Menyelenggarakan layanan primer berbasis siklus hidup (ILP) yang bermutu dan berorientasi keselamatan pasien; (2) Mendorong kemandirian masyarakat dan kolaborasi lintas sektor; (3) Mewujudkan tata kelola keuangan BLUD dan perencanaan yang akuntabel.\nDasar Hukum: UU No. 17/2023 tentang Kesehatan; Permenkes No. 44/2016 tentang Pedoman Manajemen Puskesmas; Permenkes No. 34/2022 tentang Akreditasi Puskesmas; Permenkes No. 19/2024 tentang Penyelenggaraan Puskesmas; Permendagri No. 77/2020 tentang Pedoman Teknis Pengelolaan Keuangan Daerah.',
                    profilSingkat: 'UPTD Puskesmas Jambesari melayani wilayah kerja Kecamatan Jambesari Darussholah Kabupaten Bondowoso yang terdiri atas 9 desa dengan dukungan 9 Pustu/Polindes dan 45 Posyandu Siklus Hidup. Sasaran riil Klaster 2 meliputi 420 ibu hamil, 405 ibu bersalin/nifas, 1.850 bayi/balita, dan 2.100 anak usia sekolah/remaja yang ditangani oleh tim multidisiplin (Dokter, Bidan, Nutrisionis, Perawat, Promkes, Analis Lab) bersama 225 kader Posyandu aktif.'
                },
                potensial: [
                    { id: nextUid('mp'), sumber: 'SPM (Standar Pelayanan Minimal)', klaster: 'Klaster 2 (KIA)', uraian: 'Cakupan pelayanan kesehatan ibu hamil sesuai standar (ANC K6 termasuk USG dokter)', target: '100%', capaian: '84,5%', gap: '-15,5%', masukIdentifikasi: true },
                    { id: nextUid('mp'), sumber: 'PKP (Penilaian Kinerja Puskesmas)', klaster: 'Klaster 2 (Gizi)', uraian: 'Cakupan partisipasi penimbangan balita di Posyandu (D/S)', target: '85%', capaian: '76,2%', gap: '-8,8%', masukIdentifikasi: true },
                    { id: nextUid('mp'), sumber: 'SMD & MMD', klaster: 'Klaster 2 (KIA/Gizi)', uraian: 'Tingginya proporsi ibu hamil KEK/anemia (14,2%) & balita berat badan tidak naik (T) di 4 desa', target: '< 10%', capaian: '14,2%', gap: '+4,2%', masukIdentifikasi: true },
                    { id: nextUid('mp'), sumber: 'PKP (Penilaian Kinerja Puskesmas)', klaster: 'Klaster 2 (Remaja)', uraian: 'Cakupan kepatuhan minum Tablet Tambah Darah (TTD) remaja putri di 12 sekolah', target: '80%', capaian: '64,0%', gap: '-16,0%', masukIdentifikasi: true },
                    { id: nextUid('mp'), sumber: 'Survei Kepuasan Masyarakat (SKM)', klaster: 'Klaster 2 (Poli KIA)', uraian: 'Keluhan waktu tunggu pelayanan USG/ANC terpadu pada hari layanan padat', target: 'IKM >= 85', capaian: '81,5', gap: '-3,5 poin', masukIdentifikasi: false },
                    { id: nextUid('mp'), sumber: 'Usulan Lintas Sektor / Lokmin', klaster: 'Klaster 2 (Lintas Sektor)', uraian: 'Usulan Kepala Desa & PKK agar Kelas Ibu Hamil & edukasi PMBA diperluas ke seluruh 9 desa', target: '9 Desa', capaian: '5 Desa', gap: '-4 Desa', masukIdentifikasi: true }
                ],
                identifikasi: [
                    { id: nextUid('im'), sumber: 'SPM & PKP', klaster: 'Klaster 2 (KIA)', masalah: 'Rendahnya cakupan pelayanan antenatal terpadu K6 pada ibu hamil di wilayah kerja UPTD Puskesmas Jambesari Tahun ' + yrData, target: '100%', capaian: '84,5%', gap: '-15,5% (65 Bumil)', dampak: 'Keterlambatan deteksi preeklampsia, anemia berat & komplikasi persalinan' },
                    { id: nextUid('im'), sumber: 'PKP & e-PPGBM', klaster: 'Klaster 2 (Gizi)', masalah: 'Belum tercapainya cakupan balita ditimbang (D/S) pada 45 Posyandu binaan Tahun ' + yrData, target: '85%', capaian: '76,2%', gap: '-8,8% (163 Balita)', dampak: 'Balita weight faltering (T) tidak terdeteksi dini dan berisiko stunting' },
                    { id: nextUid('im'), sumber: 'SMD & MMD', klaster: 'Klaster 2 (KIA/Gizi)', masalah: 'Masih tingginya kejadian ibu hamil KEK/anemia di 4 desa prioritas Tahun ' + yrData, target: '< 10%', capaian: '14,2%', gap: '+4,2% (60 Bumil)', dampak: 'Meningkatkan risiko BBLR, perdarahan persalinan, dan stunting 1.000 HPK' },
                    { id: nextUid('im'), sumber: 'PKP & UKS', klaster: 'Klaster 2 (Remaja)', masalah: 'Rendahnya kepatuhan konsumsi TTD mingguan remaja putri pada 12 sekolah Tahun ' + yrData, target: '80%', capaian: '64,0%', gap: '-16,0% (109 Siswi)', dampak: 'Anemia remaja putri berlanjut hingga calon pengantin dan masa kehamilan' }
                ],
                usg: {
                    method: 'usgf',
                    formula: 'sum',
                    rows: [
                        { id: nextUid('usg'), klaster: 'Klaster 2 (KIA)', masalah: 'Rendahnya cakupan pelayanan antenatal terpadu K6 pada ibu hamil (84,5% vs target 100%)', u: 5, s: 5, g: 5, f: 4, keterangan: 'Indikator SPM wajib 100%, berdampak langsung pada keselamatan ibu & bayi' },
                        { id: nextUid('usg'), klaster: 'Klaster 2 (KIA/Gizi)', masalah: 'Masih tingginya kejadian ibu hamil KEK/anemia di 4 desa prioritas (14,2% vs <10%)', u: 5, s: 4, g: 4, f: 4, keterangan: 'Berhubungan erat dengan keterlambatan ANC & gizi 1.000 HPK' },
                        { id: nextUid('usg'), klaster: 'Klaster 2 (Gizi)', masalah: 'Belum tercapainya cakupan penimbangan balita D/S di Posyandu (76,2% vs >=85%)', u: 4, s: 4, g: 4, f: 4, keterangan: 'Penting untuk deteksi dini balita T dan pencegahan stunting' },
                        { id: nextUid('usg'), klaster: 'Klaster 2 (Remaja)', masalah: 'Rendahnya kepatuhan konsumsi TTD remaja putri di 12 sekolah (64,0% vs >=80%)', u: 3, s: 4, g: 3, f: 4, keterangan: 'Intervensi hulu jangka menengah bersama guru UKS' }
                    ]
                },
                perumusan: {
                    rumusanMasalah: 'Masih rendahnya cakupan pelayanan antenatal terpadu sesuai standar (K6) pada ibu hamil di 9 desa wilayah kerja UPTD Puskesmas Jambesari Tahun ' + yrData + ', yaitu baru mencapai 84,5% (355 dari 420 sasaran) atau terdapat kesenjangan sebesar 15,5% (65 ibu hamil) dari target SPM 100%.',
                    temaPerbaikan: 'Akselerasi Layanan Antenatal Terpadu (K6) & Pendampingan 1.000 HPK Berbasis ILP',
                    judulPerbaikan: 'GERAKAN PANTAU K6 TERPADU (GEPAK-6) MELALUI KELAS IBU HAMIL 9 DESA, KUNJUNGAN RUMAH RISTI, DAN PENGINGAT KOHORT DIGITAL',
                    smart: {
                        s: 'Meningkatkan cakupan pemeriksaan antenatal terpadu K6 (termasuk USG dokter & skrining lab) bagi seluruh ibu hamil di 9 desa',
                        m: 'Meningkat dari baseline 84,5% pada Tahun ' + yrData + ' menjadi minimal >= 96% (target SPM 100%)',
                        a: 'Didukung 9 Bidan Desa, Dokter, Nutrisionis, 225 Kader Posyandu, alokasi BOK/BLUD, dan sistem pengingat kohort digital',
                        r: 'Selaras dengan target SPM Bidang Kesehatan Kab. Bondowoso, Transformasi ILP Klaster 2, dan Percepatan Penurunan Stunting',
                        t: 'Tercapai secara bertahap per triwulan dan tuntas pada Desember Tahun ' + yr
                    },
                    smartNarasi: 'Meningkatkan cakupan pelayanan antenatal terpadu K6 ibu hamil di 9 desa wilayah kerja UPTD Puskesmas Jambesari dari 84,5% (' + yrData + ') menjadi minimal >= 96% hingga 100% pada akhir Desember Tahun ' + yr + ' melalui penguatan Kelas Ibu Hamil, kunjungan rumah Risti, dan validasi kohort digital.'
                },
                akar: {
                    useFishbone: true,
                    useFiveWhys: true,
                    useTreeRca: true,
                    fishboneHead: 'Cakupan ANC K6 Ibu Hamil Rendah (84,5% vs 100%)',
                    fishbone: {
                        man: 'Sebagian ibu hamil merasa sehat sehingga enggan periksa 6 kali\nPelacakan bumil mangkir oleh kader belum merata di 4 desa',
                        method: 'Belum ada sistem pengingat jadwal K6 & pelacakan drop-out kohort real-time\nKelas Ibu Hamil baru menjangkau 5 dari 9 desa',
                        material: 'Stiker P4K & media edukasi tanda bahaya kehamilan belum terpasang merata\nFormulir pantau kunjungan rumah kader belum terstandar',
                        machine: 'Jadwal layanan USG di Puskesmas masih terpusat pada 2 hari tertentu\nRekapitulasi kohort PWS KIA desa belum terhubung dasbor pengingat',
                        money: 'Alokasi transport kunjungan rumah Risti & konsumsi Kelas Bumil tahun lalu terbatas pada 5 desa',
                        environment: 'Jarak geografis 3 desa terjauh & mobilitas ibu hamil ke Puskesmas tinggi\nMitos kehamilan sebagian keluarga masih mengandalkan pemeriksaan non-standar'
                    },
                    fiveWhys: [
                        {
                            kategori: 'Method / Sistem',
                            gejala: '65 ibu hamil tidak menyelesaikan kunjungan ANC K6 (drop-out K1–K6)',
                            w1: 'Ibu hamil lupa jadwal kunjungan lanjutan trimester II & III (termasuk jadwal USG dokter)',
                            w2: 'Tidak ada mekanisme pengingat aktif H-7 sebelum jadwal pemeriksaan',
                            w3: 'Kohort PWS KIA di 9 desa baru direkap manual di akhir bulan sehingga mangkir terlambat diketahui',
                            w4: 'Belum ditetapkan SOP pemantauan drop-out mingguan & pengingat WhatsApp terhubung kader desa',
                            w5: 'Belum diintegrasikannya sistem pengingat kohort digital ke dalam alur kerja rutin Klaster 2'
                        },
                        {
                            kategori: 'Man & Method (Edukasi)',
                            gejala: 'Ibu hamil & keluarga menganggap pemeriksaan 2–3 kali sudah cukup bila tidak ada keluhan',
                            w1: 'Pemahaman tentang risiko preeklampsia, anemia, dan pentingnya 2x USG dokter masih rendah',
                            w2: 'Edukasi di ruang periksa singkat dan Kelas Ibu Hamil baru berjalan di 5 dari 9 desa',
                            w3: 'Cakupan usulan kegiatan Kelas Ibu Hamil tahun sebelumnya belum mencakup 4 desa lainnya',
                            w4: 'Keterbatasan koordinasi jadwal antara bidan desa, kader PKK, dan pemerintah desa',
                            w5: 'Belum ada perencanaan menyeluruh 9 desa terintegrasi BOK & dukungan desa'
                        }
                    ],
                    treeRca: {
                        dampak: 'Keterlambatan deteksi komplikasi kehamilan (preeklampsia, anemia berat, KEK)\nMeningkatnya risiko persalinan tidak aman, BBLR, dan stunting 1.000 HPK\nTidak tercapainya target SPM Kesehatan Ibu Kabupaten Bondowoso',
                        inti: 'Rendahnya Cakupan Pelayanan Antenatal Terpadu K6 (84,5% vs Target 100%)',
                        langsung: 'Tingginya angka drop-out kunjungan trimester II–III (65 Bumil)\nCakupan Kelas Ibu Hamil & P4K baru menjangkau 55% desa\nPelacakan kunjungan rumah bumil Risti/mangkir belum rutin',
                        akar: 'Belum ada sistem pengingat kohort digital & validasi drop-out bulanan\nBelum meratanya alokasi Kelas Ibu Hamil & kunjungan rumah pada seluruh 9 desa\nBelum optimalnya integrasi dukungan PMT & mobilisasi sasaran bersama desa'
                    }
                },
                ujiAkar: {
                    enabled: true,
                    rows: [
                        { kategori: 'Method', penyebabDiduga: 'Tidak adanya sistem pengingat jadwal & terlambatnya deteksi drop-out kohort PWS KIA', metodeUji: 'Audit 65 berkas kohort bumil tidak K6 & Uji Korelasi Spearman (keterlambatan kontak vs status K6)', hasilUji: '51 dari 65 bumil (78,5%) tidak mendapat pengingat H-7; korelasi r = 0,74 (p < 0,001, signifikan kuat)', statusDominan: 'Dominan (Terbukti)' },
                        { kategori: 'Man & Method', penyebabDiduga: 'Belum meratanya pelaksanaan Kelas Ibu Hamil (hanya 5 dari 9 desa)', metodeUji: 'Uji Chi-Square perbandingan cakupan K6 antara 5 desa ber-Kelas Bumil vs 4 desa tanpa Kelas Bumil', hasilUji: 'Desa ber-Kelas Bumil K6 = 91,8% vs tanpa Kelas Bumil = 74,2% (p = 0,004, signifikan)', statusDominan: 'Dominan (Terbukti)' },
                        { kategori: 'Environment & Money', penyebabDiduga: 'Kurangnya frekuensi kunjungan rumah bagi bumil Risti & kendala jarak 3 desa terjauh', metodeUji: 'Observasi lapangan & wawancara 30 bumil mangkir (SMD Desa)', hasilUji: '63% bumil mangkir terkendala transportasi & belum dikunjungi pasca-mangkir > 2 minggu', statusDominan: 'Dominan (Terbukti)' },
                        { kategori: 'Material', penyebabDiduga: 'Kekurangan stiker P4K & media edukasi tanda bahaya di Pustu', metodeUji: 'Cek stok logistik KIA pada 9 Pustu', hasilUji: '4 dari 9 Pustu kehabisan stiker P4K pada Semester II Tahun ' + yrData, statusDominan: 'Pendukung' }
                    ],
                    kesimpulan: 'Berdasarkan uji verifikasi lapangan dan uji statistik kohort, ditetapkan 3 Akar Penyebab Dominan: (1) Belum tersedianya sistem pengingat jadwal K6 & deteksi drop-out kohort terstruktur (78,5% kasus; r = 0,74); (2) Belum meratanya Kelas Ibu Hamil & edukasi P4K pada seluruh 9 desa (selisih capaian 17,6%); serta (3) Belum optimalnya kunjungan rumah pendampingan bumil Risti/mangkir dan integrasi dukungan lintas sektor desa.'
                },
                solusi: [
                    { id: nextUid('sol'), akarRef: 'Belum meratanya Kelas Ibu Hamil di 9 desa', alternatif: 'Perluasan Kelas Ibu Hamil Terpadu & Pemasangan Stiker P4K serentak di 9 Desa (4 sesi/desa)', c: 5, a: 5, r: 5, l: 5, terpilih: true, alasan: 'Skor CARL tertinggi, langsung mengatasi 4 desa tanpa kelas bumil' },
                    { id: nextUid('sol'), akarRef: 'Tidak ada pengingat jadwal & deteksi drop-out kohort', alternatif: 'Sistem Pengingat WhatsApp H-7 & Validasi Kohort PWS KIA Bulanan Berbasis Spreadsheet (Non-Anggaran)', c: 5, a: 5, r: 5, l: 4, terpilih: true, alasan: 'Tanpa biaya tambahan, daya ungkit cepat mencegah drop-out K6' },
                    { id: nextUid('sol'), akarRef: 'Kunjungan rumah Risti/mangkir & jarak geografis', alternatif: 'Penjadwalan Kunjungan Rumah Rutin Bumil Risti/Mangkir & Pendampingan Posyandu 45 Titik bersama Kader', c: 4, a: 4, r: 5, l: 5, terpilih: true, alasan: 'Menjangkau langsung sasaran rentan di desa terjauh' },
                    { id: nextUid('sol'), akarRef: 'Keterbatasan dukungan PMT & mobilisasi desa', alternatif: 'Advokasi PMT Lokal APBDes Terintegrasi Lokmin Lintas Sektor & Pengadaan Media P4K BLUD', c: 4, a: 4, r: 4, l: 4, terpilih: true, alasan: 'Memperkuat keberlanjutan lintas sektor dan ketersediaan logistik P4K' },
                    { id: nextUid('sol'), akarRef: 'Layanan USG terpusat di Puskesmas', alternatif: 'Pengadaan 1 Unit USG Portabel Keliling (DAK Fisik / APBD)', c: 2, a: 2, r: 3, l: 4, terpilih: false, alasan: 'Biaya investasi tinggi, diajukan jangka menengah via ASPAK' }
                ],
                plan5w2h: [
                    { id: nextUid('p5'), akarRef: 'Kelas Bumil baru di 5/9 desa', solusiRef: 'Perluasan Kelas Ibu Hamil di 9 Desa', what: 'Pelaksanaan Kelas Ibu Hamil Terpadu & P4K 9 Desa (36 sesi)', why: 'Meningkatkan pengetahuan tanda bahaya & kepatuhan K6 dari 84,5% menjadi >=96%', where: '9 Balai Desa Kec. Jambesari Darussholah', when: 'Feb–Okt ' + yr + ' (4 pertemuan/desa)', who: 'Bidan Koordinator, 9 Bidan Desa, Gizi, Promkes, Kader', how: 'Tatap muka kelompok interaktif, Buku KIA, pre/post-test, senam hamil, pasang P4K', howMuch: 'Rp 8.100.000 (BOK: 15 Org × 36 Sesi × Rp 15.000)', sumberDana: 'BOK', kategori: 'Beranggaran' },
                    { id: nextUid('p5'), akarRef: 'Bumil Risti/mangkir belum dikunjungi rutin', solusiRef: 'Kunjungan Rumah Bumil Risti & Posyandu', what: 'Kunjungan Rumah Bumil Risti/Mangkir & Supervisi 45 Posyandu', why: 'Mendeteksi dini komplikasi bumil & balita T agar tidak jatuh ke stunting', where: 'Rumah sasaran & 45 Posyandu di 9 Desa', when: 'Jan–Des ' + yr + ' (Rutin Bulanan)', who: 'Tim Klaster 2 (Bidan, Nutrisionis) & 225 Kader', how: 'Sweeping sasaran mangkir, pemeriksaan TD/LiLA/antropometri, konseling PMBA & rujukan', howMuch: 'Rp 6.000.000 (BOK: Transport 24 Kunj. Risti + 36 Posyandu)', sumberDana: 'BOK', kategori: 'Beranggaran' },
                    { id: nextUid('p5'), akarRef: 'Kekurangan stiker P4K & form skrining', solusiRef: 'Pengadaan Media P4K BLUD', what: 'Pengadaan Stiker P4K, Form Triple Eliminasi & Media PWS KIA', why: 'Menjamin ketersediaan logistik edukasi di 9 Pustu sepanjang tahun', where: 'UPTD Puskesmas Jambesari & 9 Pustu', when: 'Feb & Jul ' + yr, who: 'Bidan Koordinator & Pejabat Pengadaan BLUD', how: 'Pengadaan cetak sesuai SHBJ & distribusi terkendali per triwulan', howMuch: 'Rp 1.500.000 (BLUD: 2 Paket × Rp 750.000)', sumberDana: 'BLUD', kategori: 'Beranggaran' },
                    { id: nextUid('p5'), akarRef: 'Belum ada sistem pengingat jadwal K6', solusiRef: 'Pengingat WA & Validasi Kohort Digital', what: 'Sistem Pengingat WA H-7 & Validasi Kohort PWS KIA Bulanan', why: 'Menekan angka drop-out K1–K6 secara cepat tanpa beban anggaran baru', where: 'Ruang Klaster 2 Puskesmas', when: 'Setiap Bulan (Jan–Des ' + yr + ')', who: 'PJ Klaster 2, 9 Bidan Desa & Tim SIK', how: 'Pemutakhiran spreadsheet kohort tgl 1–5 & broadcast pengingat via kader', howMuch: 'Rp 0 (Non-Anggaran / Swadaya Digital)', sumberDana: 'Swadaya / Non-Anggaran', kategori: 'Non-Anggaran' },
                    { id: nextUid('p5'), akarRef: 'Dukungan PMT APBDes belum merata', solusiRef: 'Advokasi PMT Lokal via Lokmin Linsek', what: 'Advokasi PMT Lokal APBDes Terintegrasi Lokmin Lintas Sektor', why: 'Menggalang komitmen 9 Kepala Desa untuk intervensi gizi sensitif/spesifik', where: 'Aula Kecamatan / Aula Puskesmas', when: 'Triwulan I–IV (Mar, Jun, Sep, Des ' + yr + ')', who: 'Kepala Puskesmas & PJ Klaster 2', how: 'Paparan peta status gizi desa & penandatanganan komitmen dukungan APBDes', howMuch: 'Rp 0 (Terintegrasi RUK Lokmin Klaster 1)', sumberDana: 'Terintegrasi RUK Klaster 1', kategori: 'Terintegrasi' }
                ],
                matriks: rukMatriksK2,
                penutup: 'Demikian dokumen Rencana Usulan Kegiatan (RUK) Berbasis Total Quality Management (TQM) Tahun ' + yr + ' ini disusun sebagai bahan pembahasan bersama Dinas Kesehatan Kabupaten Bondowoso serta dasar penyusunan Rencana Pelaksanaan Kegiatan (RPK) Tahunan, RPK Bulanan, dan Draft DPA Tahun Anggaran ' + yr + '. Seluruh kegiatan berstatus Disetujui Final menjadi komitmen bersama lintas klaster dan lintas sektor di lingkungan UPTD Puskesmas Jambesari.',
                lampirans: [
                    {
                        judul: 'MATRIKS INDIKATOR KINERJA KEBERHASILAN RUK & MONITORING SIKLUS PDSA TAHUN ' + yr,
                        intro: 'Lampiran ini memuat indikator keberhasilan utama yang mengikat keterkaitan antara target Initial Goal (SMART) pada RUK dengan evaluasi pelaksanaan pada RPK Bulanan dan serapan DPA.',
                        outro: 'Evaluasi capaian dilakukan setiap bulan pada Lokakarya Mini Bulanan dan setiap semester pada Rapat Tinjauan Manajemen (RTM).',
                        orientation: 'landscape',
                        tables: [
                            {
                                judul: 'Tabel Lampiran 1. Indikator Keberhasilan Program Klaster 2 Tahun ' + yr,
                                cols: ['No', 'Indikator Kinerja', 'Baseline ' + yrData, 'Target ' + yr, 'Sumber Data / Verifikasi', 'Penanggung Jawab'],
                                rows: [
                                    ['1', 'Cakupan Pelayanan Antenatal Terpadu (ANC K6)', '84,5%', '>= 96% (SPM 100%)', 'Kohort Ibu & PWS KIA Bulanan', 'Bidan Koordinator'],
                                    ['2', 'Persentase Desa Melaksanakan Kelas Ibu Hamil (4 Sesi)', '55,6% (5 Desa)', '100% (9 Desa)', 'Laporan UDNF & Pre/Post-Test', 'PJ Klaster 2'],
                                    ['3', 'Cakupan Partisipasi Penimbangan Balita (D/S)', '76,2%', '>= 85%', 'Aplikasi e-PPGBM & Rekap 45 Posyandu', 'Nutrisionis'],
                                    ['4', 'Persentase Bumil Risti/KEK Terkunjungi & Tertangani', '82,0%', '100%', 'Register Risti & Kartu Kunjungan Rumah', '9 Bidan Desa'],
                                    ['5', 'Ketepatan Serapan Anggaran BOK & BLUD Sesuai DPA', '88,0%', '>= 95%', 'Laporan Realisasi DPA per Triwulan', 'Pejabat Keuangan']
                                ]
                            }
                        ]
                    }
                ]
            },
            rpkTahunan: {
                judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) TAHUNAN KLASTER 2 (IBU, ANAK & REMAJA) TAHUN ' + yr,
                subjudul: 'Penjabaran Operasional RUK Final Disetujui & Pagu Definitif BOK / BLUD Tahun Anggaran ' + yr,
                kodeDepan: '400.7', noUrut: '002', kodeUnit: '430.9.3.15', tahunNomor: yr,
                nomorLengkap: assembleNomor('400.7', '002', '430.9.3.15', yr),
                isManualNomor: false,
                tanggal: today,
                orientasi: 'landscape',
                showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
                showRekap: true, showTtdAkhir: true, showFooter: true,
                pengantar: 'Rencana Pelaksanaan Kegiatan (RPK) Tahunan Tahun ' + yr + ' ini disusun berdasarkan Rencana Usulan Kegiatan (RUK) Final yang telah disetujui dan disesuaikan dengan alokasi pagu anggaran definitif (BOK dan BLUD) UPTD Puskesmas Jambesari. Kegiatan yang bersifat Non-Anggaran dan Terintegrasi tetap dimuat secara utuh untuk menjamin keterpaduan pencapaian target Initial Goal (SMART) sepanjang 12 bulan pelaksanaan.',
                rows: rpkThnRows,
                lampirans: []
            },
            rpkBulanan: {
                selectedMonth: 1, // Februari
                printScope: 'active_month',
                judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN UPTD PUSKESMAS JAMBESARI',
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
            dpa: {
                jenis: 'DPA-SKPD / RBA BLUD TERPADU',
                filterSumber: 'ALL',
                nomor: 'DPA/A.1/1.02.0.00.0.00.01.0000/001/' + yr,
                tanggal: today,
                orientasi: 'landscape',
                showCover: true, showKop: true, showIndikator: true, showTriwulan: true,
                showPengesahanDinkes: true, showFooter: true,
                klasifikasi: {
                    urusan: '1.02 — URUSAN PEMERINTAHAN BIDANG KESEHATAN',
                    program: '1.02.02 — PROGRAM PEMENUHAN UPAYA KESEHATAN PERORANGAN DAN UPAYA KESEHATAN MASYARAKAT',
                    kegiatan: '1.02.02.2.02 — Penyediaan Layanan Kesehatan untuk UKM dan UKP Rujukan Tingkat Daerah Kabupaten/Kota',
                    subKegiatan: '1.02.02.2.02.0001 — Pengelolaan Pelayanan Kesehatan Ibu Hamil, Bersalin, Bayi Baru Lahir, Balita & Gizi (Klaster 2 ILP)',
                    lokasiSasaran: 'Kecamatan Jambesari Darussholah (9 Desa, 45 Posyandu) — 420 Ibu Hamil & 1.850 Balita'
                },
                indikator: {
                    capaian: 'Meningkatnya Cakupan Pelayanan Kesehatan Ibu Hamil (ANC K6 >= 96%–100%) dan Penimbangan Balita (D/S >= 85%)',
                    keluaran: 'Terlaksananya 36 Sesi Kelas Ibu Hamil, 24 Kunjungan Rumah Risti, 36 Supervisi Posyandu, & 2 Paket Media P4K',
                    hasil: 'Menurunnya risiko komplikasi kehamilan, anemia/KEK, dan balita bermasalah gizi di Kec. Jambesari Darussholah'
                },
                rows: dpaRows,
                catatan: 'Rincian harga satuan mengacu pada Standar Harga Satuan (SHS) / Standar Harga Barang dan Jasa (SHBJ) Pemerintah Kabupaten Bondowoso serta Juknis BOK dan Pedoman Pengelolaan Keuangan BLUD Tahun Anggaran ' + yr + '.',
                lampirans: []
            }
        };
    }

    // ----------------------------------------------------------------------
    // PRESET 2: KLASTER 1 — MUTU & KESELAMATAN PASIEN (PMKP)
    // ----------------------------------------------------------------------
    if (presetKey === 'klaster1_mutu') {
        var rukMatriksM = [
            {
                id: nextUid('ruk'), upaya: 'Klaster 1 — Mutu & PPI',
                kegiatan: 'Audit Kepatuhan Kebersihan Tangan (5 Momen WHO), APD & Sosialisasi Keselamatan Pasien',
                tujuan: 'Meningkatkan kepatuhan cuci tangan INM dari 76% menjadi >= 85% dan identifikasi pasien 100%',
                sasaran: '55 pegawai pada seluruh ruang layanan (Klaster 1–4, IGD, Ranap, Farmasi, Lab)',
                targetSasaran: '55 Pegawai (12 Kali Audit Bulanan & 2 Sesi Refresing)',
                pj: 'Koordinator PPI & Koordinator KP',
                kebutuhanSD: 'Form observasi 5 momen WHO, poster/media edukasi, handrub berbasis alkohol',
                mitra: 'Seluruh PJ Klaster 1–4 & Lintas Klaster',
                waktu: 'Jan–Des ' + yr, lokasi: 'Seluruh Ruang Layanan UPTD Puskesmas Jambesari',
                months: [true,true,true,true,true,true,true,true,true,true,true,true],
                volume: 2, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Tahun', hargaSatuan: 650000,
                sumberDana: 'BLUD', kategoriAnggaran: 'Beranggaran', statusFinal: 'Disetujui Final',
                indikatorKinerja: 'Kepatuhan kebersihan tangan >= 85% & APD 100% setiap bulan',
                kodeRekening: '5.1.02.01.01.0026'
            },
            {
                id: nextUid('ruk'), upaya: 'Klaster 1 — Audit Internal',
                kegiatan: 'Pelaksanaan Audit Internal Lintas Klaster Semester I & II (Opening & Closing Meeting)',
                tujuan: 'Menilai kesesuaian pelaksanaan SOP terhadap standar akreditasi & menyelesaikan >= 90% temuan',
                sasaran: '5 Area Layanan (Klaster 1–4 & Lintas Klaster) melibatkan 30 auditor & auditee',
                targetSasaran: '2 Kali Audit Internal (Mei & November)',
                pj: 'Ketua Tim Audit Internal',
                kebutuhanSD: '6 Auditor Internal independen, daftar tilik audit, formulir LKS, konsumsi rapat',
                mitra: 'Kepala Puskesmas, Seluruh PJ Klaster & Unit Layanan',
                waktu: 'Mei & Nov ' + yr, lokasi: 'Aula & Ruang Layanan Puskesmas',
                months: [false,false,false,false,true,false,false,false,false,false,true,false],
                volume: 30, satuan: 'Org', frekuensi: 4, satuanFrek: 'Kali', hargaSatuan: 20000,
                sumberDana: 'BLUD', kategoriAnggaran: 'Beranggaran', statusFinal: 'Disetujui Final',
                indikatorKinerja: '2 Laporan Audit Internal & penyelesaian RTL >= 90%',
                kodeRekening: '5.1.02.01.01.0052'
            },
            {
                id: nextUid('ruk'), upaya: 'Klaster 1 — Tinjauan Manajemen',
                kegiatan: 'Penyelenggaraan Rapat Tinjauan Manajemen (RTM) Semester I & II',
                tujuan: 'Menetapkan keputusan korektif & preventif (Act) atas capaian mutu, audit internal, dan SKM',
                sasaran: '35 Pimpinan, PJ Klaster, Bendahara, dan Tim Mutu',
                targetSasaran: '2 Kali RTM (Juni & Desember)',
                pj: 'Ketua Tim Mutu & Kepala Puskesmas',
                kebutuhanSD: 'Materi paparan INM/IMPP/Audit/SKM, konsumsi rapat, buku notulensi RTM',
                mitra: 'Seluruh Struktur Manajemen & Unit Pelayanan',
                waktu: 'Jun & Des ' + yr, lokasi: 'Aula UPTD Puskesmas Jambesari',
                months: [false,false,false,false,false,true,false,false,false,false,false,true],
                volume: 35, satuan: 'Org', frekuensi: 2, satuanFrek: 'Kali', hargaSatuan: 50000,
                sumberDana: 'BLUD', kategoriAnggaran: 'Beranggaran', statusFinal: 'Disetujui Final',
                indikatorKinerja: '2 Dokumen Rekomendasi RTM ditindaklanjuti 100%',
                kodeRekening: '5.1.02.01.01.0052'
            },
            {
                id: nextUid('ruk'), upaya: 'Klaster 1 — Digitalisasi Mutu',
                kegiatan: 'Validasi Data INM/IMPP Bulanan & Pelaporan Portal Mutu Fasyankes Kemenkes',
                tujuan: 'Menjamin akurasi validasi data dan ketepatan unggah INM 100% sebelum tanggal 10 tiap bulan',
                sasaran: 'PIC Data pada 5 unit klaster',
                targetSasaran: '12 Laporan Bulanan Tervalidasi',
                pj: 'Ketua Tim Mutu & PIC Data',
                kebutuhanSD: 'Komputer, akses internet Puskesmas, instrumen validasi profil indikator',
                mitra: 'Seluruh PIC Data Klaster 1–4 & Lintas Klaster',
                waktu: 'Jan–Des ' + yr, lokasi: 'Ruang Sekretariat Mutu',
                months: [true,true,true,true,true,true,true,true,true,true,true,true],
                volume: 1, satuan: 'Kegiatan', frekuensi: 12, satuanFrek: 'Bulan', hargaSatuan: 0,
                sumberDana: 'Swadaya / Non-Anggaran', kategoriAnggaran: 'Non-Anggaran', statusFinal: 'Disetujui Final',
                indikatorKinerja: '100% ketepatan waktu pelaporan INM & 12 grafik tren PDSA',
                kodeRekening: '-'
            }
        ];

        var rpkThnM = buildDerivedRpkTahunanRows(rukMatriksM);
        var rpkBlnM = buildDerivedRpkBulananData(rpkThnM, yr);
        var dpaM = buildDerivedDpaRows(rpkThnM);

        return {
            presetId: 'klaster1_mutu',
            ruk: {
                judul: 'RENCANA USULAN KEGIATAN (RUK) PROGRAM PENINGKATAN MUTU & KESELAMATAN PASIEN (PMKP) BERBASIS TQM TAHUN ' + yr,
                subjudul: 'Klaster 1 Manajemen — Pemenuhan INM, Audit Internal, RTM, Manajemen Risiko & Budaya Keselamatan Pasien',
                kodeDepan: '400.7', noUrut: '004', kodeUnit: '430.9.3.15', tahunNomor: yrData,
                nomorLengkap: assembleNomor('400.7', '004', '430.9.3.15', yrData),
                isManualNomor: false, tanggal: today, penyusun: 'Tim Mutu & Perencanaan Tingkat Puskesmas (PTP)',
                showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
                showRingkasan: true, showTtdAkhir: true, babNewPage: false, showFooter: true,
                orientasi: { masalah: 'landscape', usg: 'landscape', fishbone: 'landscape', ujiAkar: 'landscape', solusi: 'landscape', plan5w2h: 'landscape', matriks: 'landscape' },
                pendahuluan: {
                    latarBelakang: 'Penyelenggaraan Program Peningkatan Mutu dan Keselamatan Pasien (PMKP) di UPTD Puskesmas Jambesari merupakan mandat Permenkes No. 34 Tahun 2022 tentang Akreditasi Puskesmas. Evaluasi capaian Indikator Nasional Mutu (INM) dan audit internal Tahun ' + yrData + ' menunjukkan masih adanya kesenjangan pada kepatuhan kebersihan tangan (76,4% vs target >=85%), ketepatan identifikasi pasien rawat inap/IGD (92% vs 100%), serta perlunya penguatan tindak lanjut rekomendasi RTM.',
                    tujuan: '1. Tujuan Umum: Mewujudkan budaya mutu dan keselamatan pasien berkesinambungan melalui siklus TQM/PDCA di seluruh klaster layanan Tahun ' + yr + '.\n2. Tujuan Khusus: Mencapai seluruh target 6 INM Kemenkes, melaksanakan 2 siklus Audit Internal & RTM, serta menjaga Indeks Kepuasan Masyarakat (IKM) >= 85,00.',
                    visiRegulasi: 'Dasar Hukum: UU No. 17/2023 tentang Kesehatan; Permenkes No. 30/2022 tentang INM; Permenkes No. 34/2022 tentang Akreditasi Puskesmas; Permenkes No. 19/2024 tentang Penyelenggaraan Puskesmas (ILP).',
                    profilSingkat: 'Tim Mutu UPTD Puskesmas Jambesari membawahi Koordinator Keselamatan Pasien, Koordinator PPI, Tim Audit Internal, Tim Manajemen Risiko, dan Tim Pengaduan/SKM yang mengawal 55 orang pegawai pada seluruh klaster layanan dalam dan luar gedung.'
                },
                potensial: [
                    { id: nextUid('mp'), sumber: 'Mutu (INM / IMPP / Audit / IKP)', klaster: 'Klaster 1 (PPI)', uraian: 'Kepatuhan kebersihan tangan petugas (5 Momen WHO)', target: '>= 85%', capaian: '76,4%', gap: '-8,6%', masukIdentifikasi: true },
                    { id: nextUid('mp'), sumber: 'Mutu (INM / IMPP / Audit / IKP)', klaster: 'Lintas Klaster (IGD/Ranap)', uraian: 'Kepatuhan identifikasi pasien sebelum tindakan & pemberian obat', target: '100%', capaian: '92,0%', gap: '-8,0%', masukIdentifikasi: true },
                    { id: nextUid('mp'), sumber: 'Survei Kepuasan Masyarakat (SKM)', klaster: 'Klaster 1 (Pengaduan)', uraian: 'Nilai unsur kecepatan waktu pelayanan pada SKM Semester II', target: '>= 85', capaian: '81,2', gap: '-3,8', masukIdentifikasi: true }
                ],
                identifikasi: [
                    { id: nextUid('im'), sumber: 'INM Kemenkes', klaster: 'Klaster 1 (PPI)', masalah: 'Belum tercapainya kepatuhan kebersihan tangan petugas (5 Momen WHO) pada ruang pelayanan Tahun ' + yrData, target: '>= 85%', capaian: '76,4%', gap: '-8,6%', dampak: 'Meningkatkan risiko infeksi terkait layanan kesehatan (HAIs)' },
                    { id: nextUid('im'), sumber: 'Audit Internal', klaster: 'Lintas Klaster', masalah: 'Belum optimalnya kepatuhan identifikasi pasien (2 identitas aktif) di IGD & Rawat Inap Tahun ' + yrData, target: '100%', capaian: '92,0%', gap: '-8,0%', dampak: 'Risiko insiden salah pasien/obat (IKP)' },
                    { id: nextUid('im'), sumber: 'SKM', klaster: 'Klaster 1 (Manajemen)', masalah: 'Skor unsur kecepatan waktu pelayanan pada SKM masih di bawah standar mutu prima', target: '>= 85', capaian: '81,2', gap: '-3,8 poin', dampak: 'Menurunkan kepuasan & kepercayaan masyarakat' }
                ],
                usg: {
                    method: 'usg', formula: 'sum',
                    rows: [
                        { id: nextUid('usg'), klaster: 'Klaster 1 (PPI)', masalah: 'Belum tercapainya kepatuhan kebersihan tangan petugas (76,4% vs >=85%)', u: 5, s: 5, g: 4, f: 5, keterangan: 'INM wajib Kemenkes, risiko langsung HAIs' },
                        { id: nextUid('usg'), klaster: 'Lintas Klaster', masalah: 'Belum optimalnya kepatuhan identifikasi pasien (92% vs 100%)', u: 5, s: 5, g: 3, f: 5, keterangan: 'Sasaran Keselamatan Pasien (SKP 1)' },
                        { id: nextUid('usg'), klaster: 'Klaster 1', masalah: 'Skor unsur kecepatan pelayanan SKM belum optimal (81,2 vs >=85)', u: 4, s: 3, g: 4, f: 4, keterangan: 'Perlu evaluasi alur antrean RME' }
                    ]
                },
                perumusan: {
                    rumusanMasalah: 'Belum tercapainya kepatuhan kebersihan tangan (5 Momen WHO) petugas pada ruang pelayanan UPTD Puskesmas Jambesari Tahun ' + yrData + ', yaitu baru sebesar 76,4% dari target INM >= 85% (kesenjangan 8,6%).',
                    temaPerbaikan: 'Penguatan Budaya Keselamatan Pasien & Pencegahan Infeksi (PPI)',
                    judulPerbaikan: 'OPTIMALISASI KEPATUHAN 5 MOMEN KEBERSIHAN TANGAN MELALUI AUDIT REAL-TIME, MEDIA PENGINGAT VISUAL, DAN UMPAN BALIK RTM',
                    smart: {
                        s: 'Meningkatkan kepatuhan 5 Momen Kebersihan Tangan pada 55 pegawai di seluruh ruang layanan',
                        m: 'Meningkat dari 76,4% (' + yrData + ') menjadi minimal >= 88% (melampaui target INM 85%)',
                        a: 'Dilaksanakan Tim PPI, Tim Audit Internal, dan dukungan pengadaan media BLUD',
                        r: 'Mendukung capaian INM Kemenkes & standar Akreditasi Paripurna Puskesmas',
                        t: 'Tercapai stabil >= 85% sejak Triwulan II dan dipertahankan hingga Desember ' + yr
                    },
                    smartNarasi: 'Meningkatkan kepatuhan kebersihan tangan petugas UPTD Puskesmas Jambesari dari 76,4% menjadi >= 88% pada Desember ' + yr + ' melalui audit bulanan tervalidasi, penempatan media visual 5 momen, dan tindak lanjut RTM.'
                },
                akar: {
                    useFishbone: true, useFiveWhys: true, useTreeRca: false,
                    fishboneHead: 'Kepatuhan Kebersihan Tangan 76,4% (< 85%)',
                    fishbone: {
                        man: 'Petugas sering melewatkan Momen 1 (sebelum kontak pasien) saat jam sibuk\nBelum semua petugas baru mendapat orientasi PPI praktik langsung',
                        method: 'Umpan balik hasil audit bulanan belum dipajang per unit secara terbuka\nSupervisi kepatuhan SOP antar shift belum merata',
                        material: 'Poster 5 Momen di beberapa meja periksa pudar & kurang mencolok',
                        machine: 'Penempatan dispenser handrub di beberapa titik belum pada jangkauan tangan',
                        money: 'Belum ada anggaran cetak ulang media pengingat visual & konsumsi RTM terprogram',
                        environment: 'Beban antrean poli pagi tinggi sehingga petugas tergesa-gesa'
                    },
                    fiveWhys: [
                        { kategori: 'Man & Method', gejala: 'Kepatuhan Momen 1 & Momen 5 paling rendah (68%)', w1: 'Petugas lupa mencuci tangan sebelum menyentuh pasien pada antrean padat', w2: 'Tidak ada pemicu visual jelas di meja layanan dan umpan balik capaian unit tidak rutin dibahas', w3: 'Audit PPI sebelumnya hanya dilaporkan ke Kapus tanpa feedback individual ke ruang layanan', w4: 'Mekanisme tindak lanjut audit internal dan RTM belum mengikat papan skor kepatuhan ruang', w5: 'Belum diintegrasikannya siklus PDSA PPI ke jadwal Audit Internal & RTM berkala' }
                    ],
                    treeRca: { dampak: 'Risiko HAIs & tidak tercapainya INM', inti: 'Kepatuhan Kebersihan Tangan 76,4%', langsung: 'Lupa momen 1 & 5 saat jam sibuk', akar: 'Minimnya feedback visual & audit berkala' }
                },
                ujiAkar: {
                    enabled: true,
                    rows: [
                        { kategori: 'Method', penyebabDiduga: 'Kurangnya feedback bulanan & audit kepatuhan lintas klaster', metodeUji: 'Observasi 200 peluang/bulan pada 5 unit & wawancara 20 petugas', hasilUji: '80% petugas tidak mengetahui skor kepatuhan ruangannya pada bulan berjalan', statusDominan: 'Dominan (Terbukti)' },
                        { kategori: 'Material', penyebabDiduga: 'Media visual 5 momen tidak mencolok & penempatan handrub kurang ergonomis', metodeUji: 'Inspeksi langsung 14 ruang layanan', hasilUji: '6 dari 14 ruang tidak memiliki poster 5 momen tepat di dekat dispenser handrub', statusDominan: 'Dominan (Terbukti)' }
                    ],
                    kesimpulan: 'Akar penyebab dominan adalah belum adanya umpan balik terbuka hasil audit PPI/Audit Internal per ruangan serta kurang optimalnya penempatan media visual 5 momen di titik layanan.'
                },
                solusi: [
                    { id: nextUid('sol'), akarRef: 'Minimnya media visual & audit berkala', alternatif: 'Audit 5 Momen Bulanan, Pembaruan Media Poster & Sosialisasi PPI (BLUD)', c: 5, a: 5, r: 5, l: 5, terpilih: true, alasan: 'Murah, cepat diterapkan, dan langsung mengingatkan petugas di titik layanan' },
                    { id: nextUid('sol'), akarRef: 'Tindak lanjut kepatuhan belum terikat RTM', alternatif: 'Audit Internal Semesteran & Rapat Tinjauan Manajemen (RTM) Terjadwal', c: 5, a: 5, r: 5, l: 4, terpilih: true, alasan: 'Menjamin komitmen pimpinan & penyelesaian RTL >= 90%' }
                ],
                plan5w2h: [
                    { id: nextUid('p5'), akarRef: 'Media visual & audit PPI', solusiRef: 'Audit 5 Momen & Media Poster', what: 'Audit PPI Bulanan & Pengadaan Media Edukasi 5 Momen', why: 'Menaikkan kepatuhan cuci tangan >= 88%', where: 'Seluruh Ruang Layanan Puskesmas', when: 'Jan–Des ' + yr, who: 'Koordinator PPI & Tim Mutu', how: 'Observasi 200 peluang/bln, pemasangan poster baru & papan skor mutu', howMuch: 'Rp 1.300.000 (BLUD)', sumberDana: 'BLUD', kategori: 'Beranggaran' },
                    { id: nextUid('p5'), akarRef: 'Evaluasi kepatuhan lintas klaster', solusiRef: 'Audit Internal & RTM Semesteran', what: 'Audit Internal & RTM Semester I & II', why: 'Memastikan penyelesaian temuan SOP >= 90%', where: 'Aula & 5 Area Klaster', when: 'Mei–Jun & Nov–Des ' + yr, who: 'Tim Audit Internal, Tim Mutu & Kapus', how: 'Triangulasi audit, LKS, dan penetapan keputusan korektif pada RTM', howMuch: 'Rp 5.900.000 (BLUD)', sumberDana: 'BLUD', kategori: 'Beranggaran' }
                ],
                matriks: rukMatriksM,
                penutup: 'Dokumen RUK PMKP Tahun ' + yr + ' ini menjadi acuan pelaksanaan RPK Tahunan, RPK Bulanan, dan Draft DPA BLUD untuk menjaga standar akreditasi paripurna UPTD Puskesmas Jambesari.',
                lampirans: []
            },
            rpkTahunan: {
                judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) TAHUNAN PROGRAM PMKP TAHUN ' + yr,
                subjudul: 'Klaster 1 Manajemen — Pagu Definitif Operasional BLUD Tahun Anggaran ' + yr,
                kodeDepan: '400.7', noUrut: '005', kodeUnit: '430.9.3.15', tahunNomor: yr,
                nomorLengkap: assembleNomor('400.7', '005', '430.9.3.15', yr),
                isManualNomor: false, tanggal: today, orientasi: 'landscape',
                showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true, showRekap: true, showTtdAkhir: true, showFooter: true,
                pengantar: 'RPK Tahunan Program PMKP Tahun ' + yr + ' menjabarkan seluruh kegiatan mutu yang telah disetujui pada RUK Final ke dalam jadwal 12 bulan terukur.',
                rows: rpkThnM, lampirans: []
            },
            rpkBulanan: {
                selectedMonth: 4, printScope: 'active_month',
                judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN PROGRAM PMKP',
                kodeDepan: '400.7', noUrut: '006', kodeUnit: '430.9.3.15', tahunNomor: yr,
                nomorLengkap: assembleNomor('400.7', '006', '430.9.3.15', yr),
                isManualNomor: false, tanggal: today, orientasi: 'landscape',
                showCover: false, showKop: true, showTtdAkhir: true, showFooter: true,
                monthlyNotes: rpkBlnM.monthlyNotes, monthsData: rpkBlnM.monthsData, lampirans: []
            },
            dpa: {
                jenis: 'DPA-BLUD / RBA PUSKESMAS', filterSumber: 'ALL',
                nomor: 'DPA-BLUD/1.02.0.00.0.00.01.0000/002/' + yr,
                tanggal: today, orientasi: 'landscape',
                showCover: true, showKop: true, showIndikator: true, showTriwulan: true, showPengesahanDinkes: true, showFooter: true,
                klasifikasi: {
                    urusan: '1.02 — URUSAN PEMERINTAHAN BIDANG KESEHATAN',
                    program: '1.02.02 — PROGRAM PEMENUHAN UPAYA KESEHATAN PERORANGAN DAN UKM',
                    kegiatan: '1.02.02.2.02 — Penyediaan Layanan Kesehatan dan Peningkatan Mutu Fasyankes',
                    subKegiatan: '1.02.02.2.02.0033 — Operasional Pelayanan Puskesmas & Peningkatan Mutu (BLUD)',
                    lokasiSasaran: 'UPTD Puskesmas Jambesari — 55 Pegawai & Seluruh Pengguna Layanan'
                },
                indikator: {
                    capaian: 'Terpenuhinya 6 Indikator Nasional Mutu (INM) >= target Kemenkes & IKM >= 85',
                    keluaran: '12 Audit PPI, 2 Siklus Audit Internal, 2 Dokumen RTM & 12 Laporan INM Tervalidasi',
                    hasil: 'Terjaganya budaya keselamatan pasien & mutu layanan akreditasi paripurna'
                },
                rows: dpaM,
                catatan: 'Sumber pembiayaan berasal dari Pendapatan Operasional BLUD UPTD Puskesmas Jambesari Tahun Anggaran ' + yr + '.',
                lampirans: []
            }
        };
    }

    // ----------------------------------------------------------------------
    // PRESET 3: KLASTER 4 — PENANGGULANGAN P2 TB & SURVEILANS
    // ----------------------------------------------------------------------
    var rukMatriksTB = [
        {
            id: nextUid('ruk'), upaya: 'Klaster 4 — P2 TB',
            kegiatan: 'Investigasi Kontak (IK) Serumah/Erat Pasien TB & Edukasi Terapi Pencegahan TB (TPT)',
            tujuan: 'Meningkatkan penemuan terduga TB sesuai standar SPM (100%) dan cakupan TPT kontak serumah >= 60%',
            sasaran: 'Kontak serumah dan kontak erat kasus indeks TB di 9 desa',
            targetSasaran: '40 Kasus Indeks (Minimal 400 Kontak Terskrining)',
            pj: 'PJ Program P2 TB & Tim Klaster 4',
            kebutuhanSD: 'Form IK TB, pot dahak steril, masker N95/bedah, media edukasi TPT, SITB',
            mitra: 'Kader TB Desa, Perangkat Desa, Analis Laboratorium TCM',
            waktu: 'Jan–Des ' + yr, lokasi: 'Rumah Kasus Indeks di 9 Desa',
            months: [true,true,true,true,true,true,true,true,true,true,true,true],
            volume: 2, satuan: 'Org', frekuensi: 40, satuanFrek: 'Kali', hargaSatuan: 50000,
            sumberDana: 'BOK', kategoriAnggaran: 'Beranggaran', statusFinal: 'Disetujui Final',
            indikatorKinerja: '100% kasus indeks di-IK, penemuan terduga TB >= 100% SPM, TPT >= 60%',
            kodeRekening: '5.1.02.04.01.0003'
        },
        {
            id: nextUid('ruk'), upaya: 'Klaster 4 — P2 TB',
            kegiatan: 'Pelacakan Pasien TB Mangkir Pengobatan & Pendampingan PMO (Pengawas Menelan Obat)',
            tujuan: 'Menekan angka putus berobat (loss to follow-up < 5%) dan mencapai Treatment Success Rate >= 90%',
            sasaran: 'Pasien TB sensitif obat (SO) & PMO di wilayah kerja',
            targetSasaran: '24 Kali Kunjungan Pelacakan & Evaluasi PMO',
            pj: 'PJ P2 TB & Bidan/Perawat Desa',
            kebutuhanSD: 'Register TB.01/SITB, kartu kontrol PMO, transport petugas',
            mitra: 'Keluarga PMO, Kader TB, Farmasi Puskesmas',
            waktu: 'Jan–Des ' + yr, lokasi: 'Rumah Pasien TB (9 Desa)',
            months: [true,true,true,true,true,true,true,true,true,true,true,true],
            volume: 2, satuan: 'Org', frekuensi: 24, satuanFrek: 'Kali', hargaSatuan: 50000,
            sumberDana: 'BOK', kategoriAnggaran: 'Beranggaran', statusFinal: 'Disetujui Final',
            indikatorKinerja: 'Angka keberhasilan pengobatan (TSR) >= 90%, LTFU < 5%',
            kodeRekening: '5.1.02.04.01.0003'
        },
        {
            id: nextUid('ruk'), upaya: 'Klaster 4 — Lab & Logistik',
            kegiatan: 'Pengadaan Pot Dahak Steril, Media Leaflet Etika Batuk & Pengiriman Spesimen TCM',
            tujuan: 'Mempercepat penegakan diagnosis bakteriologis TB melalui pemeriksaan TCM',
            sasaran: 'Seluruh terduga TB yang terjaring di dalam & luar gedung',
            targetSasaran: '12 Bulan Pengiriman Spesimen & 1 Paket Bahan Edukasi',
            pj: 'PJ P2 TB & Analis Laboratorium',
            kebutuhanSD: 'Coolbox spesimen standar, pot dahak, formulir TB.05',
            mitra: 'Laboratorium Rujukan TCM RSUD / Puskesmas Rujukan',
            waktu: 'Jan–Des ' + yr, lokasi: 'Laboratorium Puskesmas & Fasyankes TCM',
            months: [true,true,true,true,true,true,true,true,true,true,true,true],
            volume: 1, satuan: 'Paket', frekuensi: 12, satuanFrek: 'Bulan', hargaSatuan: 150000,
            sumberDana: 'BOK', kategoriAnggaran: 'Beranggaran', statusFinal: 'Disetujui Final',
            indikatorKinerja: '100% terduga TB diperiksa dahak/TCM sesuai standar',
            kodeRekening: '5.1.02.01.01.0037'
        },
        {
            id: nextUid('ruk'), upaya: 'Klaster 4 — Surveilans SITB',
            kegiatan: 'Skrining Batuk Terintegrasi di Loket/Poli Umum & Validasi Entri SITB Mingguan',
            tujuan: 'Menjaring terduga TB dari kunjungan dalam gedung secara real-time tanpa biaya tambahan',
            sasaran: 'Seluruh pengunjung poli dewasa, lansia, DM, dan KIA dengan gejala batuk',
            targetSasaran: '100% Pengunjung Bergejala Terskrining & Terentri SITB',
            pj: 'PJ Klaster 4, Perawat Poli & Petugas SITB',
            kebutuhanSD: 'Formulir skrining terintegrasi RME & aplikasi SITB Kemenkes',
            mitra: 'Klaster 2, Klaster 3 (Poli Umum/DM), & Rekam Medis',
            waktu: 'Jan–Des ' + yr, lokasi: 'Loket & Ruang Layanan Dalam Gedung',
            months: [true,true,true,true,true,true,true,true,true,true,true,true],
            volume: 1, satuan: 'Kegiatan', frekuensi: 12, satuanFrek: 'Bulan', hargaSatuan: 0,
            sumberDana: 'Swadaya / Non-Anggaran', kategoriAnggaran: 'Non-Anggaran', statusFinal: 'Disetujui Final',
            indikatorKinerja: 'Kontribusi penjaringan terduga dalam gedung meningkat >= 35%',
            kodeRekening: '-'
        }
    ];

    var rpkThnTB = buildDerivedRpkTahunanRows(rukMatriksTB);
    var rpkBlnTB = buildDerivedRpkBulananData(rpkThnTB, yr);
    var dpaTB = buildDerivedDpaRows(rpkThnTB);

    return {
        presetId: 'klaster4_tb',
        ruk: {
            judul: 'RENCANA USULAN KEGIATAN (RUK) PENANGGULANGAN TUBERKULOSIS (P2 TB) & SURVEILANS BERBASIS TQM TAHUN ' + yr,
            subjudul: 'Klaster 4 Penanggulangan Penyakit Menular — Akselerasi Penemuan Terduga TB (SPM), Investigasi Kontak & TPT',
            kodeDepan: '400.7', noUrut: '007', kodeUnit: '430.9.3.15', tahunNomor: yrData,
            nomorLengkap: assembleNomor('400.7', '007', '430.9.3.15', yrData),
            isManualNomor: false, tanggal: today, penyusun: 'Tim PTP & Klaster 4 (P2M) UPTD Puskesmas Jambesari',
            showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true,
            showRingkasan: true, showTtdAkhir: true, babNewPage: false, showFooter: true,
            orientasi: { masalah: 'landscape', usg: 'landscape', fishbone: 'landscape', ujiAkar: 'landscape', solusi: 'landscape', plan5w2h: 'landscape', matriks: 'landscape' },
            pendahuluan: {
                latarBelakang: 'Tuberkulosis (TB) merupakan salah satu indikator Standar Pelayanan Minimal (SPM) bidang kesehatan dan prioritas eliminasi nasional 2030. Berdasarkan evaluasi SITB dan PKP Tahun ' + yrData + ', cakupan penemuan terduga TB sesuai standar baru mencapai 74,0% dari target SPM 100%, serta cakupan pemberian Terapi Pencegahan TB (TPT) pada kontak serumah baru mencapai 28%. Diperlukan perencanaan RUK berbasis TQM untuk mengakselerasi investigasi kontak, skrining dalam gedung, dan kepatuhan pengobatan.',
                tujuan: '1. Tujuan Umum: Menurunkan penularan TB dan mencapai target eliminasi TB di wilayah kerja UPTD Puskesmas Jambesari Tahun ' + yr + '.\n2. Tujuan Khusus: Mencapai cakupan pelayanan terduga TB 100% SPM, Investigasi Kontak 100% kasus indeks, TPT kontak serumah >= 60%, dan Treatment Success Rate (TSR) >= 90%.',
                visiRegulasi: 'Dasar Hukum: Perpres No. 67/2021 tentang Penanggulangan Tuberkulosis; Permenkes No. 6/2024 tentang Standar Teknis Pemenuhan Mutu Pelayanan Dasar pada SPM Kesehatan; Permenkes No. 19/2024 tentang Penyelenggaraan Puskesmas (ILP).',
                profilSingkat: 'Klaster 4 UPTD Puskesmas Jambesari mengoordinasikan surveilans epidemiologi, penanggulangan P2 TB, imunisasi respon KLB, serta kolaborasi jejaring kader TB di 9 desa dan layanan laboratorium rujukan TCM.'
            },
            potensial: [
                { id: nextUid('mp'), sumber: 'SPM (Standar Pelayanan Minimal)', klaster: 'Klaster 4 (P2 TB)', uraian: 'Cakupan pelayanan orang terduga TB mendapatkan pemeriksaan sesuai standar', target: '100%', capaian: '74,0%', gap: '-26,0%', masukIdentifikasi: true },
                { id: nextUid('mp'), sumber: 'PKP (Penilaian Kinerja Puskesmas)', klaster: 'Klaster 4 (P2 TB)', uraian: 'Cakupan pemberian Terapi Pencegahan TB (TPT) pada kontak serumah', target: '60%', capaian: '28,0%', gap: '-32,0%', masukIdentifikasi: true },
                { id: nextUid('mp'), sumber: 'PKP (Penilaian Kinerja Puskesmas)', klaster: 'Klaster 4 (P2 TB)', uraian: 'Angka keberhasilan pengobatan TB (Treatment Success Rate)', target: '>= 90%', capaian: '85,5%', gap: '-4,5%', masukIdentifikasi: true }
            ],
            identifikasi: [
                { id: nextUid('im'), sumber: 'SPM & SITB', klaster: 'Klaster 4 (P2 TB)', masalah: 'Rendahnya cakupan penemuan dan pemeriksaan terduga TB sesuai standar di wilayah kerja Tahun ' + yrData, target: '100%', capaian: '74,0%', gap: '-26,0%', dampak: 'Sumber penularan TB di masyarakat tidak terputus (missing cases)' },
                { id: nextUid('im'), sumber: 'PKP & SITB', klaster: 'Klaster 4 (P2 TB)', masalah: 'Rendahnya cakupan pemberian TPT pada kontak serumah kasus indeks TB Tahun ' + yrData, target: '60%', capaian: '28,0%', gap: '-32,0%', dampak: 'Infeksi laten TB berpotensi berkembang menjadi TB aktif' },
                { id: nextUid('im'), sumber: 'SITB', klaster: 'Klaster 4 (P2 TB)', masalah: 'Treatment Success Rate (TSR) belum mencapai target >= 90%', target: '>= 90%', capaian: '85,5%', gap: '-4,5%', dampak: 'Risiko TB Resisten Obat (TB RO)' }
            ],
            usg: {
                method: 'usgf', formula: 'sum',
                rows: [
                    { id: nextUid('usg'), klaster: 'Klaster 4 (P2 TB)', masalah: 'Rendahnya cakupan penemuan & pemeriksaan terduga TB (74% vs SPM 100%)', u: 5, s: 5, g: 5, f: 4, keterangan: 'Indikator SPM utama, penularan cepat jika tidak ditemukan' },
                    { id: nextUid('usg'), klaster: 'Klaster 4 (P2 TB)', masalah: 'Rendahnya cakupan TPT kontak serumah (28% vs 60%)', u: 4, s: 4, g: 4, f: 4, keterangan: 'Sangat erat terkait pelaksanaan Investigasi Kontak (IK)' },
                    { id: nextUid('usg'), klaster: 'Klaster 4 (P2 TB)', masalah: 'TSR belum mencapai >= 90% (85,5%)', u: 5, s: 5, g: 3, f: 4, keterangan: 'Memerlukan pendampingan PMO & pelacakan mangkir' }
                ]
            },
            perumusan: {
                rumusanMasalah: 'Masih rendahnya cakupan penemuan dan pemeriksaan orang terduga TB sesuai standar di wilayah kerja UPTD Puskesmas Jambesari Tahun ' + yrData + ', yakni baru mencapai 74,0% dari target SPM 100% (kesenjangan 26,0%).',
                temaPerbaikan: 'Akselerasi Penemuan Kasus TB Aktif-Pasif & Terapi Pencegahan TB (TPT)',
                judulPerbaikan: 'GERAKAN TEMUKAN OBATI SAMPAI SEMBUH (TOSS-TB JAMBESARI) MELALUI INVESTIGASI KONTAK 100%, SKRINING BATUK RME, DAN RUJUKAN TCM CEPAT',
                smart: {
                    s: 'Meningkatkan penjaringan terduga TB melalui Investigasi Kontak 100% kasus indeks & skrining batuk di seluruh poli',
                    m: 'Meningkat dari 74,0% (' + yrData + ') menjadi 100% SPM serta TPT kontak serumah >= 60%',
                    a: 'Didukung Tim Klaster 4, kader TB 9 desa, jejaring lab TCM, dan dana BOK',
                    r: 'Memenuhi target SPM Kesehatan Kab. Bondowoso & Perpres 67/2021',
                    t: 'Tercapai penuh pada Desember Tahun ' + yr
                },
                smartNarasi: 'Meningkatkan cakupan pelayanan terduga TB sesuai standar dari 74,0% menjadi 100% SPM dan TPT kontak serumah menjadi >= 60% pada akhir Desember ' + yr + '.'
            },
            akar: {
                useFishbone: true, useFiveWhys: true, useTreeRca: false,
                fishboneHead: 'Penemuan Terduga TB Rendah (74% vs 100%)',
                fishbone: {
                    man: 'Stigma masyarakat masih takut memeriksakan dahak\nBelum semua petugas poli aktif menanyakan skrining batuk',
                    method: 'Investigasi kontak (IK) belum menjangkau 100% kontak serumah/erat\nBelum ada skema rujukan spesimen dahak rutin mingguan ke lab TCM',
                    material: 'Pot dahak & leaflet edukasi etika batuk/TPT terbatas di desa',
                    machine: 'Notifikasi skrining terduga TB belum terintegrasi di entri RME harian',
                    money: 'Transport petugas IK dan pengiriman spesimen TCM belum mencukupi 12 bulan penuh',
                    environment: 'Rumah kontak serumah padat ventilasi & jarak jauh dari fasyankes TCM'
                },
                fiveWhys: [
                    { kategori: 'Method & Environment', gejala: 'Banyak terduga TB di lingkungan keluarga pasien tidak memeriksakan dahak', w1: 'Kontak serumah tidak datang ke Puskesmas karena merasa sehat dan terkendala biaya/jarak ke TCM', w2: 'Investigasi Kontak baru mencakup 60% kasus indeks & pengambilan spesimen belum jemput bola', w3: 'Jadwal transport IK dan pengiriman spesimen TCM tahun lalu belum teranggarkan rutin setiap bulan', w4: 'Koordinasi kader TB desa dengan petugas Klaster 4 belum terjadwal tetap', w5: 'Belum disusunnya rencana RUK/RPK P2 TB 12 bulan terpadu BOK & skrining dalam gedung' }
                ],
                treeRca: { dampak: 'Penularan TB meluas', inti: 'Penemuan Terduga TB 74%', langsung: 'IK tidak lengkap & skrining poli pasif', akar: 'Belum terjadwalnya IK 100% & pengiriman spesimen TCM rutin' }
            },
            ujiAkar: {
                enabled: true,
                rows: [
                    { kategori: 'Method', penyebabDiduga: 'Cakupan Investigasi Kontak (IK) baru 60% dari total kasus indeks', metodeUji: 'Audit data SITB & wawancara kader TB 9 desa', hasilUji: '40% kasus indeks belum dilakukan IK tuntas minimal 10 kontak/kasus', statusDominan: 'Dominan (Terbukti)' },
                    { kategori: 'Man & Method', penyebabDiduga: 'Skrining batuk pada kunjungan Poli Umum/DM/KIA belum terstandar', metodeUji: 'Audit 100 sampel RME pasien keluhan batuk/DM', hasilUji: 'Hanya 38% pasien bergejala batuk > 2 minggu yang dirujuk cek dahak/TCM', statusDominan: 'Dominan (Terbukti)' }
                ],
                kesimpulan: 'Akar penyebab dominan adalah belum tuntasnya Investigasi Kontak (IK) 100% kasus indeks disertai transportasi spesimen TCM dan belum optimalnya skrining batuk terintegrasi di layanan dalam gedung.'
            },
            solusi: [
                { id: nextUid('sol'), akarRef: 'IK belum 100% & kendala akses TCM', alternatif: 'Investigasi Kontak (IK) 100% Kasus Indeks, Edukasi TPT & Pengiriman Spesimen TCM Bulanan (BOK)', c: 5, a: 5, r: 5, l: 5, terpilih: true, alasan: 'Langsung memutus rantai penularan dan menaikkan capaian SPM' },
                { id: nextUid('sol'), akarRef: 'Skrining poli dalam gedung belum optimal', alternatif: 'Skrining Batuk Terintegrasi RME & Validasi SITB Mingguan (Non-Anggaran)', c: 5, a: 5, r: 5, l: 4, terpilih: true, alasan: 'Biaya nol, langsung meningkatkan penjaringan terduga dari kunjungan poli' }
            ],
            plan5w2h: [
                { id: nextUid('p5'), akarRef: 'IK belum 100%', solusiRef: 'IK 100% & Edukasi TPT', what: 'Investigasi Kontak (IK) & Edukasi TPT 40 Kasus Indeks', why: 'Mencapai 100% terduga TB SPM & TPT >= 60%', where: 'Rumah Kasus Indeks di 9 Desa', when: 'Jan–Des ' + yr, who: 'PJ P2 TB, Perawat Desa & Kader TB', how: 'Kunjungan rumah, skrining gejala, pembagian pot dahak & edukasi TPT', howMuch: 'Rp 4.000.000 (BOK)', sumberDana: 'BOK', kategori: 'Beranggaran' },
                { id: nextUid('p5'), akarRef: 'Risiko mangkir & akses TCM', solusiRef: 'Pelacakan Mangkir & Kirim Spesimen TCM', what: 'Pelacakan Mangkir/PMO & Pengiriman Spesimen TCM Bulanan', why: 'Mencapai TSR >= 90% & diagnosis cepat', where: '9 Desa & Lab Rujukan TCM', when: 'Jan–Des ' + yr, who: 'PJ P2 TB & Analis Lab', how: 'Kunjungan PMO & pengiriman spesimen dahak terjadwal tiap bulan', howMuch: 'Rp 4.200.000 (BOK)', sumberDana: 'BOK', kategori: 'Beranggaran' }
            ],
            matriks: rukMatriksTB,
            penutup: 'Dokumen RUK P2 TB Tahun ' + yr + ' ini disusun sebagai acuan penyusunan RPK Tahunan, RPK Bulanan, dan Draft DPA BOK untuk percepatan eliminasi TB di wilayah kerja UPTD Puskesmas Jambesari.',
            lampirans: []
        },
        rpkTahunan: {
            judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) TAHUNAN PROGRAM P2 TB TAHUN ' + yr,
            subjudul: 'Klaster 4 Penanggulangan Penyakit Menular — Pagu Definitif BOK Tahun Anggaran ' + yr,
            kodeDepan: '400.7', noUrut: '008', kodeUnit: '430.9.3.15', tahunNomor: yr,
            nomorLengkap: assembleNomor('400.7', '008', '430.9.3.15', yr),
            isManualNomor: false, tanggal: today, orientasi: 'landscape',
            showCover: true, showKop: true, showPengesahan: true, showDaftarIsi: true, showRekap: true, showTtdAkhir: true, showFooter: true,
            pengantar: 'RPK Tahunan Program P2 TB Tahun ' + yr + ' memuat rincian jadwal 12 bulan atas seluruh usulan RUK Final yang disetujui.',
            rows: rpkThnTB, lampirans: []
        },
        rpkBulanan: {
            selectedMonth: 0, printScope: 'active_month',
            judul: 'RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN PROGRAM P2 TB',
            kodeDepan: '400.7', noUrut: '009', kodeUnit: '430.9.3.15', tahunNomor: yr,
            nomorLengkap: assembleNomor('400.7', '009', '430.9.3.15', yr),
            isManualNomor: false, tanggal: today, orientasi: 'landscape',
            showCover: false, showKop: true, showTtdAkhir: true, showFooter: true,
            monthlyNotes: rpkBlnTB.monthlyNotes, monthsData: rpkBlnTB.monthsData, lampirans: []
        },
        dpa: {
            jenis: 'DPA-SKPD (BOK / APBD)', filterSumber: 'ALL',
            nomor: 'DPA/A.1/1.02.0.00.0.00.01.0000/003/' + yr,
            tanggal: today, orientasi: 'landscape',
            showCover: true, showKop: true, showIndikator: true, showTriwulan: true, showPengesahanDinkes: true, showFooter: true,
            klasifikasi: {
                urusan: '1.02 — URUSAN PEMERINTAHAN BIDANG KESEHATAN',
                program: '1.02.02 — PROGRAM PEMENUHAN UPAYA KESEHATAN PERORANGAN DAN UKM',
                kegiatan: '1.02.02.2.02 — Penyediaan Layanan Kesehatan untuk UKM & Pengendalian Penyakit Menular',
                subKegiatan: '1.02.02.2.02.0011 — Pengelolaan Pelayanan Kesehatan Orang Terduga Tuberkulosis (Klaster 4)',
                lokasiSasaran: 'Kecamatan Jambesari Darussholah (9 Desa) — Terduga TB & Kontak Serumah'
            },
            indikator: {
                capaian: 'Tercapainya SPM Pelayanan Orang Terduga TB sebesar 100% & TSR >= 90%',
                keluaran: '40 Kali Investigasi Kontak, 24 Pelacakan PMO/Mangkir & 12 Paket Pengiriman Spesimen TCM',
                hasil: 'Menurunnya angka penularan TB aktif & meningkatnya kesembuhan pasien di masyarakat'
            },
            rows: dpaTB,
            catatan: 'Rincian anggaran dibebankan pada Dana BOK Puskesmas Tahun Anggaran ' + yr + ' sesuai Juknis Kemenkes dan SHBJ Kabupaten Bondowoso.',
            lampirans: []
        }
    };
}

// Inisialisasi State Global Utama (4 Dokumen Terintegrasi)
var state = buildPresetPackage('klaster2_kia');
