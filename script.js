// ==========================================================================
// RUK – RPK – DPA Puskesmas Builder Pro v1.0 by Anwar Hidayat
// FILE 4/4: script.js
// Berisi: Inisialisasi Aplikasi, Kontrol Navbar (4 Mode, Kertas, Tipografi,
//         Logo, Cetak/PDF), serta Simpan & Upload 1 CSV Terpadu 4-in-1
// ==========================================================================

// Pastikan setiap pemanggilan updatePreview() juga menyelaraskan ringkasan keuangan & pipeline
if (typeof updatePreview === 'function') {
    var _origUpdatePreview = updatePreview;
    updatePreview = function () {
        if (typeof updateFinancialDisplays === 'function') updateFinancialDisplays();
        if (typeof updatePipelineStatus === 'function') updatePipelineStatus();
        return _origUpdatePreview();
    };
}

// ==========================================================================
// INISIALISASI HALAMAN
// ==========================================================================

window.addEventListener('DOMContentLoaded', function () {
    applyPaperSizeStyles(currentPaperSize);
    applyFontStyles();
    applyLineSpacingStyles(currentLineSpacing);

    if (typeof loadAllFormsFromState === 'function') {
        loadAllFormsFromState();
    }

    setDocMode(currentDocMode);
    if (typeof setRukSubtab === 'function') {
        setRukSubtab(currentRukSubtab);
    }

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
            updatePreview();
        });
    }
});

// ==========================================================================
// SWITCHER 4 MODE DOKUMEN, KERTAS (A4/F4), FONT, SPASI, LOGO & CETAK
// ==========================================================================

function setDocMode(mode) {
    var validModes = ['ruk', 'rpk_tahunan', 'rpk_bulanan', 'dpa'];
    if (validModes.indexOf(mode) < 0) return;
    currentDocMode = mode;

    var btns = document.querySelectorAll('.doc-btn');
    for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('active', btns[i].getAttribute('data-doc') === mode);
    }

    var panelMap = {
        ruk: 'panelRUK',
        rpk_tahunan: 'panelRPKTahunan',
        rpk_bulanan: 'panelRPKBulanan',
        dpa: 'panelDPA'
    };
    var panels = document.querySelectorAll('.doc-editor-panel');
    for (var p = 0; p < panels.length; p++) {
        panels[p].style.display = (panels[p].id === panelMap[mode]) ? 'block' : 'none';
    }

    var prevEl = document.getElementById('previewAreaContainer');
    if (prevEl) prevEl.scrollTop = 0;

    updatePreview();
}

function setPaperSize(sizeKey) {
    if (!PAPER_SIZES[sizeKey]) return;
    currentPaperSize = sizeKey;
    applyPaperSizeStyles(sizeKey);

    var buttons = document.querySelectorAll('.paper-btn');
    for (var i = 0; i < buttons.length; i++) {
        buttons[i].classList.toggle('active', buttons[i].getAttribute('data-size') === sizeKey);
    }
    updatePreview();
}

function applyPaperSizeStyles(sizeKey) {
    var cfg = PAPER_SIZES[sizeKey] || PAPER_SIZES.a4;
    document.documentElement.style.setProperty('--page-w', cfg.w);
    document.documentElement.style.setProperty('--page-h', cfg.h);

    var printStyleEl = document.getElementById('dynamicPagePrintStyle');
    if (printStyleEl) {
        printStyleEl.textContent =
            '@page { size: ' + cfg.w + ' ' + cfg.h + '; margin: 0; }\n' +
            '@page portrait-page { size: ' + cfg.w + ' ' + cfg.h + '; margin: 0; }\n' +
            '@page landscape-page { size: ' + cfg.h + ' ' + cfg.w + '; margin: 0; }';
    }
}

function setFontFamily(famKey) {
    if (!FONT_FAMILIES[famKey]) return;
    currentFontFamily = famKey;
    applyFontStyles();
    updatePreview();
}

function setFontSize(ptVal) {
    if (ptVal !== 10 && ptVal !== 11 && ptVal !== 12) return;
    currentFontSize = ptVal;
    applyFontStyles();
    updatePreview();
}

function applyFontStyles() {
    var fam = FONT_FAMILIES[currentFontFamily] || FONT_FAMILIES.arial;
    document.documentElement.style.setProperty('--doc-font-family', fam.css);
    document.documentElement.style.setProperty('--doc-font-size', currentFontSize + 'pt');

    var sel = document.getElementById('selFontFamily');
    if (sel) sel.value = currentFontFamily;

    var fBtns = document.querySelectorAll('.font-btn:not(.spacing-btn)');
    for (var i = 0; i < fBtns.length; i++) {
        fBtns[i].classList.toggle('active', parseInt(fBtns[i].getAttribute('data-font'), 10) === currentFontSize);
    }
}

function setLineSpacing(val) {
    if (!LINE_SPACINGS[val]) return;
    currentLineSpacing = val;
    applyLineSpacingStyles(val);
    updatePreview();
}

function applyLineSpacingStyles(val) {
    var sp = LINE_SPACINGS[val] || LINE_SPACINGS['1.15'];
    document.documentElement.style.setProperty('--doc-line-height', sp.css);

    var sBtns = document.querySelectorAll('.spacing-btn');
    for (var i = 0; i < sBtns.length; i++) {
        sBtns[i].classList.toggle('active', sBtns[i].getAttribute('data-spacing') === val);
    }
}

function handleLogoUpload(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (e) {
        customLogoDataUrl = e.target.result;
        updatePreview();
    };
    reader.readAsDataURL(file);
}

function printDocument() {
    updatePreview();
    requestAnimationFrame(function () {
        window.print();
    });
}

// ==========================================================================
// UTILITAS CSV TERSTRUKTUR 4-IN-1 (RUK + RPK TAHUNAN + RPK BULANAN + DPA)
// ==========================================================================

var IDENTITY_FIELD_IDS = [
    'cfgPemda', 'cfgDinas', 'cfgPuskesmas', 'cfgAlamat1', 'cfgAlamat2',
    'cfgKota', 'cfgKlasterUtama', 'cfgTahunAnggaran', 'cfgTahunData',
    'cfgKaPuskesmas', 'cfgNipKa', 'cfgPjJabatan', 'cfgPjNama', 'cfgPjNip',
    'cfgKeuJabatan', 'cfgKeuNama', 'cfgKeuNip', 'cfgKaDinkes', 'cfgNipKaDinkes'
];

function csvEscape(val) {
    var s = String(val === undefined || val === null ? '' : val);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
}

function csvRow(cols) {
    return cols.map(csvEscape).join(',');
}

function parseCSV(text) {
    if (!text) return [];
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var rows = [], row = [], cur = '', inQuotes = false;

    for (var i = 0; i < text.length; i++) {
        var ch = text[i], next = text[i + 1];
        if (inQuotes) {
            if (ch === '"' && next === '"') { cur += '"'; i++; }
            else if (ch === '"') { inQuotes = false; }
            else { cur += ch; }
        } else {
            if (ch === '"') { inQuotes = true; }
            else if (ch === ',') { row.push(cur); cur = ''; }
            else if (ch === '\r' && next === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; i++; }
            else if (ch === '\n' || ch === '\r') { row.push(cur); rows.push(row); row = []; cur = ''; }
            else { cur += ch; }
        }
    }
    if (cur.length > 0 || row.length > 0) { row.push(cur); rows.push(row); }
    return rows;
}

function encodeMonthMask(months) {
    var out = '';
    for (var i = 0; i < 12; i++) {
        out += (Array.isArray(months) && months[i]) ? '1' : '0';
    }
    return out;
}

function decodeMonthMask(mask) {
    var s = String(mask || '');
    var out = [];
    for (var i = 0; i < 12; i++) out.push(s.charAt(i) === '1');
    return out;
}

function trimTrailingEmpty(arr, minLen) {
    var out = arr.slice();
    while (out.length > minLen && out[out.length - 1] === '') out.pop();
    return out;
}

function sanitizeFilename(name) {
    return String(name || 'Paket_RUK_RPK_DPA')
        .replace(/[\\/:*?"<>|]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 120);
}

function saveToCSV() {
    var lines = [];
    lines.push(csvRow(['TIPE', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12']));

    // 1. META GLOBAL & IDENTITAS INSTANSI
    var metaPairs = [
        ['app', 'RUK_RPK_DPA_BuilderPro_v1.0'],
        ['docMode', currentDocMode],
        ['paperSize', currentPaperSize],
        ['fontFamily', currentFontFamily],
        ['fontSize', String(currentFontSize)],
        ['lineSpacing', currentLineSpacing]
    ];
    for (var idI = 0; idI < IDENTITY_FIELD_IDS.length; idI++) {
        var fid = IDENTITY_FIELD_IDS[idI];
        var el = document.getElementById(fid);
        metaPairs.push([fid, el ? el.value : '']);
    }
    for (var m = 0; m < metaPairs.length; m++) {
        lines.push(csvRow(['META', metaPairs[m][0], metaPairs[m][1]]));
    }

    // 2. DATA RUK (TQM LENGKAP)
    var ruk = state.ruk;
    var rukMeta = [
        ['judul', ruk.judul], ['subjudul', ruk.subjudul],
        ['kodeDepan', ruk.kodeDepan], ['noUrut', ruk.noUrut],
        ['kodeUnit', ruk.kodeUnit], ['tahunNomor', ruk.tahunNomor],
        ['nomorLengkap', ruk.nomorLengkap], ['isManualNomor', ruk.isManualNomor ? '1' : '0'],
        ['tanggal', ruk.tanggal], ['penyusun', ruk.penyusun],
        ['showCover', ruk.showCover ? '1' : '0'], ['showKop', ruk.showKop ? '1' : '0'],
        ['showPengesahan', ruk.showPengesahan ? '1' : '0'], ['showDaftarIsi', ruk.showDaftarIsi ? '1' : '0'],
        ['showRingkasan', ruk.showRingkasan ? '1' : '0'], ['showTtdAkhir', ruk.showTtdAkhir ? '1' : '0'],
        ['babNewPage', ruk.babNewPage ? '1' : '0'], ['showFooter', ruk.showFooter ? '1' : '0'],
        ['orient_masalah', ruk.orientasi.masalah], ['orient_usg', ruk.orientasi.usg],
        ['orient_fishbone', ruk.orientasi.fishbone], ['orient_ujiAkar', ruk.orientasi.ujiAkar],
        ['orient_solusi', ruk.orientasi.solusi], ['orient_plan5w2h', ruk.orientasi.plan5w2h],
        ['orient_matriks', ruk.orientasi.matriks],
        ['latarBelakang', ruk.pendahuluan.latarBelakang], ['tujuan', ruk.pendahuluan.tujuan],
        ['visiRegulasi', ruk.pendahuluan.visiRegulasi], ['profilSingkat', ruk.pendahuluan.profilSingkat],
        ['usg_method', ruk.usg.method], ['usg_formula', ruk.usg.formula],
        ['rumusanMasalah', ruk.perumusan.rumusanMasalah],
        ['temaPerbaikan', ruk.perumusan.temaPerbaikan],
        ['judulPerbaikan', ruk.perumusan.judulPerbaikan],
        ['smart_s', ruk.perumusan.smart.s], ['smart_m', ruk.perumusan.smart.m],
        ['smart_a', ruk.perumusan.smart.a], ['smart_r', ruk.perumusan.smart.r],
        ['smart_t', ruk.perumusan.smart.t], ['smartNarasi', ruk.perumusan.smartNarasi],
        ['useFishbone', ruk.akar.useFishbone ? '1' : '0'],
        ['useFiveWhys', ruk.akar.useFiveWhys ? '1' : '0'],
        ['useTreeRca', ruk.akar.useTreeRca ? '1' : '0'],
        ['fishboneHead', ruk.akar.fishboneHead],
        ['fb_man', ruk.akar.fishbone.man], ['fb_method', ruk.akar.fishbone.method],
        ['fb_material', ruk.akar.fishbone.material], ['fb_machine', ruk.akar.fishbone.machine],
        ['fb_money', ruk.akar.fishbone.money], ['fb_environment', ruk.akar.fishbone.environment],
        ['tree_dampak', ruk.akar.treeRca.dampak], ['tree_inti', ruk.akar.treeRca.inti],
        ['tree_langsung', ruk.akar.treeRca.langsung], ['tree_akar', ruk.akar.treeRca.akar],
        ['uji_enabled', ruk.ujiAkar.enabled ? '1' : '0'],
        ['uji_kesimpulan', ruk.ujiAkar.kesimpulan],
        ['penutup', ruk.penutup]
    ];
    for (var rm = 0; rm < rukMeta.length; rm++) lines.push(csvRow(['RUK_META', rukMeta[rm][0], rukMeta[rm][1]]));

    (ruk.potensial || []).forEach(function (r) {
        lines.push(csvRow(['RUK_POT', r.sumber, r.klaster, r.uraian, r.target, r.capaian, r.gap, r.masukIdentifikasi ? '1' : '0']));
    });
    (ruk.identifikasi || []).forEach(function (r) {
        lines.push(csvRow(['RUK_IDENT', r.sumber, r.klaster, r.masalah, r.target, r.capaian, r.gap, r.dampak]));
    });
    (ruk.usg.rows || []).forEach(function (r) {
        lines.push(csvRow(['RUK_USG', r.klaster, r.masalah, String(r.u), String(r.s), String(r.g), String(r.f), r.keterangan]));
    });
    (ruk.akar.fiveWhys || []).forEach(function (r) {
        lines.push(csvRow(['RUK_5WHY', r.kategori, r.gejala, r.w1, r.w2, r.w3, r.w4, r.w5]));
    });
    (ruk.ujiAkar.rows || []).forEach(function (r) {
        lines.push(csvRow(['RUK_UJI', r.kategori, r.penyebabDiduga, r.metodeUji, r.hasilUji, r.statusDominan]));
    });
    (ruk.solusi || []).forEach(function (r) {
        lines.push(csvRow(['RUK_SOL', r.akarRef, r.alternatif, String(r.c), String(r.a), String(r.r), String(r.l), r.terpilih ? '1' : '0', r.alasan]));
    });
    (ruk.plan5w2h || []).forEach(function (r) {
        lines.push(csvRow(['RUK_5W2H', r.akarRef, r.solusiRef, r.what, r.why, r.where, r.when, r.who, r.how, r.howMuch, r.sumberDana, r.kategori]));
    });
    (ruk.matriks || []).forEach(function (r) {
        lines.push(csvRow([
            'RUK_MAT', r.id, r.upaya, r.kegiatan, r.tujuan, r.sasaran, r.targetSasaran, r.pj,
            r.kebutuhanSD, r.mitra, r.waktu, r.lokasi, encodeMonthMask(r.months),
            String(r.volume || 0), r.satuan, String(r.frekuensi || 0), r.satuanFrek,
            String(r.hargaSatuan || 0), r.sumberDana, r.kategoriAnggaran, r.statusFinal,
            r.indikatorKinerja, r.kodeRekening
        ]));
    });

    // 3. DATA RPK TAHUNAN
    var rpkt = state.rpkTahunan;
    var rpktMeta = [
        ['judul', rpkt.judul], ['subjudul', rpkt.subjudul],
        ['kodeDepan', rpkt.kodeDepan], ['noUrut', rpkt.noUrut],
        ['kodeUnit', rpkt.kodeUnit], ['tahunNomor', rpkt.tahunNomor],
        ['nomorLengkap', rpkt.nomorLengkap], ['isManualNomor', rpkt.isManualNomor ? '1' : '0'],
        ['tanggal', rpkt.tanggal], ['orientasi', rpkt.orientasi],
        ['showCover', rpkt.showCover ? '1' : '0'], ['showKop', rpkt.showKop ? '1' : '0'],
        ['showPengesahan', rpkt.showPengesahan ? '1' : '0'], ['showDaftarIsi', rpkt.showDaftarIsi ? '1' : '0'],
        ['showRekap', rpkt.showRekap ? '1' : '0'], ['showTtdAkhir', rpkt.showTtdAkhir ? '1' : '0'],
        ['showFooter', rpkt.showFooter ? '1' : '0'], ['pengantar', rpkt.pengantar]
    ];
    for (var tm = 0; tm < rpktMeta.length; tm++) lines.push(csvRow(['RPKT_META', rpktMeta[tm][0], rpktMeta[tm][1]]));

    (rpkt.rows || []).forEach(function (r) {
        lines.push(csvRow([
            'RPKT_ROW', r.id, r.rukId, r.upaya, r.kegiatan, r.tujuan, r.sasaran, r.targetSasaran,
            r.pj, r.volumeKegiatan, r.lokasi, r.jadwalText, encodeMonthMask(r.months),
            String(r.volume || 0), r.satuan, String(r.frekuensi || 0), r.satuanFrek,
            String(r.hargaSatuan || 0), String(r.paguRuk || 0), r.sumberDana,
            r.kategoriAnggaran, r.kodeRekening, r.output
        ]));
    });

    // 4. DATA RPK BULANAN (12 BULAN)
    var rpkb = state.rpkBulanan;
    var rpkbMeta = [
        ['selectedMonth', String(rpkb.selectedMonth || 0)],
        ['printScope', rpkb.printScope || 'active_month'],
        ['judul', rpkb.judul],
        ['kodeDepan', rpkb.kodeDepan], ['noUrut', rpkb.noUrut],
        ['kodeUnit', rpkb.kodeUnit], ['tahunNomor', rpkb.tahunNomor],
        ['nomorLengkap', rpkb.nomorLengkap], ['isManualNomor', rpkb.isManualNomor ? '1' : '0'],
        ['tanggal', rpkb.tanggal], ['orientasi', rpkb.orientasi],
        ['showCover', rpkb.showCover ? '1' : '0'], ['showKop', rpkb.showKop ? '1' : '0'],
        ['showTtdAkhir', rpkb.showTtdAkhir ? '1' : '0'], ['showFooter', rpkb.showFooter ? '1' : '0']
    ];
    for (var bm = 0; bm < rpkbMeta.length; bm++) lines.push(csvRow(['RPKB_META', rpkbMeta[bm][0], rpkbMeta[bm][1]]));

    for (var mo = 0; mo < 12; mo++) {
        var note = (rpkb.monthlyNotes && rpkb.monthlyNotes[mo]) ? rpkb.monthlyNotes[mo] : '';
        lines.push(csvRow(['RPKB_NOTE', String(mo), note]));
        var mRows = (rpkb.monthsData && rpkb.monthsData[mo]) ? rpkb.monthsData[mo] : [];
        for (var mr = 0; mr < mRows.length; mr++) {
            var x = mRows[mr];
            lines.push(csvRow([
                'RPKB_ROW', String(mo), x.id, x.rpkThnId, x.upaya, x.kegiatan, x.tujuan,
                x.sasaran, x.targetSasaran, x.pj, x.volumeBulan, x.tanggalPelaksanaan,
                x.lokasi, x.rincianBiaya, String(x.biayaBulan || 0), x.sumberDana, x.output
            ]));
        }
    }

    // 5. DATA DRAFT DPA
    var dpa = state.dpa;
    var dpaMeta = [
        ['jenis', dpa.jenis], ['filterSumber', dpa.filterSumber],
        ['nomor', dpa.nomor], ['tanggal', dpa.tanggal], ['orientasi', dpa.orientasi],
        ['showCover', dpa.showCover ? '1' : '0'], ['showKop', dpa.showKop ? '1' : '0'],
        ['showIndikator', dpa.showIndikator ? '1' : '0'], ['showTriwulan', dpa.showTriwulan ? '1' : '0'],
        ['showPengesahanDinkes', dpa.showPengesahanDinkes ? '1' : '0'],
        ['showFooter', dpa.showFooter ? '1' : '0'],
        ['urusan', dpa.klasifikasi.urusan], ['program', dpa.klasifikasi.program],
        ['kegiatan', dpa.klasifikasi.kegiatan], ['subKegiatan', dpa.klasifikasi.subKegiatan],
        ['lokasiSasaran', dpa.klasifikasi.lokasiSasaran],
        ['ind_capaian', dpa.indikator.capaian], ['ind_keluaran', dpa.indikator.keluaran],
        ['ind_hasil', dpa.indikator.hasil], ['catatan', dpa.catatan]
    ];
    for (var dm = 0; dm < dpaMeta.length; dm++) lines.push(csvRow(['DPA_META', dpaMeta[dm][0], dpaMeta[dm][1]]));

    (dpa.rows || []).forEach(function (r) {
        lines.push(csvRow([
            'DPA_ROW', r.id, r.rpkThnId, r.kodeRekening, r.namaRekening, r.uraianBelanja,
            r.spesifikasi, String(r.volume || 0), r.satuan, String(r.frekuensi || 0),
            r.satuanFrek, String(r.hargaSatuan || 0), r.sumberDana,
            String(r.tw1 || 0), String(r.tw2 || 0), String(r.tw3 || 0), String(r.tw4 || 0)
        ]));
    });

    // 6. MULTI-LAMPIRAN KE-4 DOKUMEN
    var docKeys = ['ruk', 'rpkTahunan', 'rpkBulanan', 'dpa'];
    for (var dk = 0; dk < docKeys.length; dk++) {
        var key = docKeys[dk];
        var lamps = (state[key] && state[key].lampirans) ? state[key].lampirans : [];
        for (var li = 0; li < lamps.length; li++) {
            var lp = lamps[li];
            lines.push(csvRow(['DOC_LAMP', key, String(li), lp.judul, lp.intro, lp.outro, normalizeOrientation(lp.orientation)]));
            var tbls = lp.tables || [];
            for (var ti = 0; ti < tbls.length; ti++) {
                var tb = tbls[ti];
                lines.push(csvRow(['DOC_LAMP_TBL_HEAD', key, String(li), String(ti), tb.judul || ''].concat(tb.cols || [])));
                var tRows = tb.rows || [];
                for (var tr = 0; tr < tRows.length; tr++) {
                    lines.push(csvRow(['DOC_LAMP_TBL_ROW', key, String(li), String(ti), ''].concat(tRows[tr] || [])));
                }
            }
        }
    }

    var yr = getPlanningYear();
    var pusk = (document.getElementById('cfgPuskesmas') && document.getElementById('cfgPuskesmas').value) || 'Puskesmas';
    var filenameBase = 'Paket RUK-RPK-DPA ' + yr + ' - ' + pusk;
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = sanitizeFilename(filenameBase) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function uploadFromCSV(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;

    var reader = new FileReader();
    reader.onload = function (e) {
        try {
            var rows = parseCSV(e.target.result);
            if (!rows || rows.length < 2) {
                alert('Berkas CSV kosong atau tidak valid.');
                return;
            }

            var meta = {}, rukM = {}, rpktM = {}, rpkbM = {}, dpaM = {};
            var pot = [], ident = [], usgRows = [], fiveWhys = [], ujiRows = [], solRows = [], p5Rows = [], rukMat = [];
            var rpktRows = [], dpaRows = [];
            var rpkbNotes = new Array(12).fill('');
            var rpkbMonths = [];
            for (var m0 = 0; m0 < 12; m0++) rpkbMonths.push([]);

            var lampStore = { ruk: {}, rpkTahunan: {}, rpkBulanan: {}, dpa: {} };
            var lampOrder = { ruk: [], rpkTahunan: [], rpkBulanan: [], dpa: [] };
            var valid = false;

            function ensureLamp(docKey, idxKey) {
                if (!lampStore[docKey]) return null;
                if (!lampStore[docKey][idxKey]) {
                    lampStore[docKey][idxKey] = { judul: '', intro: '', outro: '', orientation: 'portrait', tablesMap: {}, tablesOrder: [] };
                    lampOrder[docKey].push(idxKey);
                }
                return lampStore[docKey][idxKey];
            }

            function ensureLampTbl(lpObj, tKey) {
                if (!lpObj.tablesMap[tKey]) {
                    lpObj.tablesMap[tKey] = { judul: '', cols: [], rows: [] };
                    lpObj.tablesOrder.push(tKey);
                }
                return lpObj.tablesMap[tKey];
            }

            for (var r = 0; r < rows.length; r++) {
                var c = rows[r];
                var tipe = (c[0] || '').trim().toUpperCase();

                if (tipe === 'META' && c[1]) { meta[c[1]] = c[2] !== undefined ? c[2] : ''; valid = true; }
                else if (tipe === 'RUK_META' && c[1]) { rukM[c[1]] = c[2] !== undefined ? c[2] : ''; valid = true; }
                else if (tipe === 'RPKT_META' && c[1]) { rpktM[c[1]] = c[2] !== undefined ? c[2] : ''; valid = true; }
                else if (tipe === 'RPKB_META' && c[1]) { rpkbM[c[1]] = c[2] !== undefined ? c[2] : ''; valid = true; }
                else if (tipe === 'DPA_META' && c[1]) { dpaM[c[1]] = c[2] !== undefined ? c[2] : ''; valid = true; }
                else if (tipe === 'RUK_POT') {
                    pot.push({ id: nextUid('mp'), sumber: c[1] || '', klaster: c[2] || '', uraian: c[3] || '', target: c[4] || '', capaian: c[5] || '', gap: c[6] || '', masukIdentifikasi: c[7] !== '0' });
                    valid = true;
                }
                else if (tipe === 'RUK_IDENT') {
                    ident.push({ id: nextUid('im'), sumber: c[1] || '', klaster: c[2] || '', masalah: c[3] || '', target: c[4] || '', capaian: c[5] || '', gap: c[6] || '', dampak: c[7] || '' });
                    valid = true;
                }
                else if (tipe === 'RUK_USG') {
                    usgRows.push({ id: nextUid('usg'), klaster: c[1] || '', masalah: c[2] || '', u: clampScore(c[3]), s: clampScore(c[4]), g: clampScore(c[5]), f: clampScore(c[6]), keterangan: c[7] || '' });
                    valid = true;
                }
                else if (tipe === 'RUK_5WHY') {
                    fiveWhys.push({ kategori: c[1] || '', gejala: c[2] || '', w1: c[3] || '', w2: c[4] || '', w3: c[5] || '', w4: c[6] || '', w5: c[7] || '' });
                    valid = true;
                }
                else if (tipe === 'RUK_UJI') {
                    ujiRows.push({ kategori: c[1] || '', penyebabDiduga: c[2] || '', metodeUji: c[3] || '', hasilUji: c[4] || '', statusDominan: c[5] || 'Dominan (Terbukti)' });
                    valid = true;
                }
                else if (tipe === 'RUK_SOL') {
                    solRows.push({ id: nextUid('sol'), akarRef: c[1] || '', alternatif: c[2] || '', c: clampScore(c[3]), a: clampScore(c[4]), r: clampScore(c[5]), l: clampScore(c[6]), terpilih: c[7] === '1', alasan: c[8] || '' });
                    valid = true;
                }
                else if (tipe === 'RUK_5W2H') {
                    p5Rows.push({ id: nextUid('p5'), akarRef: c[1] || '', solusiRef: c[2] || '', what: c[3] || '', why: c[4] || '', where: c[5] || '', when: c[6] || '', who: c[7] || '', how: c[8] || '', howMuch: c[9] || '', sumberDana: c[10] || 'BOK', kategori: c[11] || 'Beranggaran' });
                    valid = true;
                }
                else if (tipe === 'RUK_MAT') {
                    rukMat.push({
                        id: c[1] || nextUid('ruk'), upaya: c[2] || '', kegiatan: c[3] || '', tujuan: c[4] || '',
                        sasaran: c[5] || '', targetSasaran: c[6] || '', pj: c[7] || '', kebutuhanSD: c[8] || '',
                        mitra: c[9] || '', waktu: c[10] || '', lokasi: c[11] || '', months: decodeMonthMask(c[12]),
                        volume: parseFloat(c[13]) || 0, satuan: c[14] || '', frekuensi: parseFloat(c[15]) || 0,
                        satuanFrek: c[16] || '', hargaSatuan: parseFloat(c[17]) || 0, sumberDana: c[18] || '',
                        kategoriAnggaran: c[19] || 'Beranggaran', statusFinal: c[20] || 'Disetujui Final',
                        indikatorKinerja: c[21] || '', kodeRekening: c[22] || ''
                    });
                    valid = true;
                }
                else if (tipe === 'RPKT_ROW') {
                    rpktRows.push({
                        id: c[1] || nextUid('rpkt'), rukId: c[2] || '', upaya: c[3] || '', kegiatan: c[4] || '',
                        tujuan: c[5] || '', sasaran: c[6] || '', targetSasaran: c[7] || '', pj: c[8] || '',
                        volumeKegiatan: c[9] || '', lokasi: c[10] || '', jadwalText: c[11] || '', months: decodeMonthMask(c[12]),
                        volume: parseFloat(c[13]) || 0, satuan: c[14] || '', frekuensi: parseFloat(c[15]) || 0,
                        satuanFrek: c[16] || '', hargaSatuan: parseFloat(c[17]) || 0, paguRuk: parseFloat(c[18]) || 0,
                        sumberDana: c[19] || '', kategoriAnggaran: c[20] || 'Beranggaran',
                        kodeRekening: c[21] || '', output: c[22] || ''
                    });
                    valid = true;
                }
                else if (tipe === 'RPKB_NOTE') {
                    var mn = parseInt(c[1], 10);
                    if (!isNaN(mn) && mn >= 0 && mn < 12) rpkbNotes[mn] = c[2] || '';
                    valid = true;
                }
                else if (tipe === 'RPKB_ROW') {
                    var mrIdx = parseInt(c[1], 10);
                    if (!isNaN(mrIdx) && mrIdx >= 0 && mrIdx < 12) {
                        rpkbMonths[mrIdx].push({
                            id: c[2] || nextUid('rpkb'), rpkThnId: c[3] || '', upaya: c[4] || '', kegiatan: c[5] || '',
                            tujuan: c[6] || '', sasaran: c[7] || '', targetSasaran: c[8] || '', pj: c[9] || '',
                            volumeBulan: c[10] || '', tanggalPelaksanaan: c[11] || '', lokasi: c[12] || '',
                            rincianBiaya: c[13] || '', biayaBulan: parseFloat(c[14]) || 0,
                            sumberDana: c[15] || '', output: c[16] || ''
                        });
                    }
                    valid = true;
                }
                else if (tipe === 'DPA_ROW') {
                    dpaRows.push({
                        id: c[1] || nextUid('dpa'), rpkThnId: c[2] || '', kodeRekening: c[3] || '', namaRekening: c[4] || '',
                        uraianBelanja: c[5] || '', spesifikasi: c[6] || '', volume: parseFloat(c[7]) || 0,
                        satuan: c[8] || '', frekuensi: parseFloat(c[9]) || 0, satuanFrek: c[10] || '',
                        hargaSatuan: parseFloat(c[11]) || 0, sumberDana: c[12] || 'BOK',
                        tw1: parseFloat(c[13]) || 0, tw2: parseFloat(c[14]) || 0,
                        tw3: parseFloat(c[15]) || 0, tw4: parseFloat(c[16]) || 0
                    });
                    valid = true;
                }
                else if (tipe === 'DOC_LAMP') {
                    var lpObj = ensureLamp(c[1], c[2] || '0');
                    if (lpObj) {
                        lpObj.judul = c[3] || '';
                        lpObj.intro = c[4] || '';
                        lpObj.outro = c[5] || '';
                        lpObj.orientation = normalizeOrientation(c[6]);
                    }
                    valid = true;
                }
                else if (tipe === 'DOC_LAMP_TBL_HEAD') {
                    var lpH = ensureLamp(c[1], c[2] || '0');
                    if (lpH) {
                        var tbH = ensureLampTbl(lpH, c[3] || '0');
                        tbH.judul = c[4] || '';
                        tbH.cols = trimTrailingEmpty(c.slice(5), 1);
                    }
                    valid = true;
                }
                else if (tipe === 'DOC_LAMP_TBL_ROW') {
                    var lpR = ensureLamp(c[1], c[2] || '0');
                    if (lpR) {
                        var tbR = ensureLampTbl(lpR, c[3] || '0');
                        var colLen = Math.max(1, tbR.cols.length);
                        tbR.rows.push(c.slice(5, 5 + colLen));
                    }
                    valid = true;
                }
            }

            if (!valid) {
                alert('Berkas CSV bukan format ekspor RUK – RPK – DPA Builder Pro.');
                return;
            }

            // Pulihkan Identitas Instansi
            for (var ii = 0; ii < IDENTITY_FIELD_IDS.length; ii++) {
                var idf = IDENTITY_FIELD_IDS[ii];
                if (meta[idf] !== undefined) setVal(idf, meta[idf]);
            }

            // Pulihkan Pengaturan Tampilan
            if (meta.paperSize && PAPER_SIZES[meta.paperSize]) {
                currentPaperSize = meta.paperSize;
                applyPaperSizeStyles(currentPaperSize);
                var pBtns = document.querySelectorAll('.paper-btn');
                for (var pb = 0; pb < pBtns.length; pb++) {
                    pBtns[pb].classList.toggle('active', pBtns[pb].getAttribute('data-size') === currentPaperSize);
                }
            }
            if (meta.fontFamily && FONT_FAMILIES[meta.fontFamily]) currentFontFamily = meta.fontFamily;
            if (meta.fontSize) currentFontSize = parseInt(meta.fontSize, 10) || 11;
            applyFontStyles();
            if (meta.lineSpacing && LINE_SPACINGS[meta.lineSpacing]) currentLineSpacing = meta.lineSpacing;
            applyLineSpacingStyles(currentLineSpacing);

            function extractLamps(docKey) {
                return (lampOrder[docKey] || []).map(function (k) {
                    var o = lampStore[docKey][k];
                    return {
                        judul: o.judul, intro: o.intro, outro: o.outro, orientation: o.orientation,
                        tables: o.tablesOrder.map(function (tk) { return o.tablesMap[tk]; })
                    };
                });
            }

            // Susun ulang seluruh State 4 Dokumen
            state = {
                presetId: 'imported_csv',
                ruk: {
                    judul: rukM.judul || '', subjudul: rukM.subjudul || '',
                    kodeDepan: rukM.kodeDepan || '400.7', noUrut: rukM.noUrut || '001',
                    kodeUnit: rukM.kodeUnit || '430.9.3.15', tahunNomor: rukM.tahunNomor || getBaseDataYear(),
                    nomorLengkap: rukM.nomorLengkap || '', isManualNomor: rukM.isManualNomor === '1',
                    tanggal: rukM.tanggal || getTodayISO(), penyusun: rukM.penyusun || '',
                    showCover: rukM.showCover !== '0', showKop: rukM.showKop !== '0',
                    showPengesahan: rukM.showPengesahan !== '0', showDaftarIsi: rukM.showDaftarIsi !== '0',
                    showRingkasan: rukM.showRingkasan !== '0', showTtdAkhir: rukM.showTtdAkhir !== '0',
                    babNewPage: rukM.babNewPage === '1', showFooter: rukM.showFooter !== '0',
                    orientasi: {
                        masalah: normalizeOrientation(rukM.orient_masalah || 'landscape'),
                        usg: normalizeOrientation(rukM.orient_usg || 'landscape'),
                        fishbone: normalizeOrientation(rukM.orient_fishbone || 'landscape'),
                        ujiAkar: normalizeOrientation(rukM.orient_ujiAkar || 'landscape'),
                        solusi: normalizeOrientation(rukM.orient_solusi || 'landscape'),
                        plan5w2h: normalizeOrientation(rukM.orient_plan5w2h || 'landscape'),
                        matriks: normalizeOrientation(rukM.orient_matriks || 'landscape')
                    },
                    pendahuluan: {
                        latarBelakang: rukM.latarBelakang || '', tujuan: rukM.tujuan || '',
                        visiRegulasi: rukM.visiRegulasi || '', profilSingkat: rukM.profilSingkat || ''
                    },
                    potensial: pot,
                    identifikasi: ident,
                    usg: { method: rukM.usg_method === 'usg' ? 'usg' : 'usgf', formula: rukM.usg_formula === 'mul' ? 'mul' : 'sum', rows: usgRows },
                    perumusan: {
                        rumusanMasalah: rukM.rumusanMasalah || '', temaPerbaikan: rukM.temaPerbaikan || '',
                        judulPerbaikan: rukM.judulPerbaikan || '',
                        smart: { s: rukM.smart_s || '', m: rukM.smart_m || '', a: rukM.smart_a || '', r: rukM.smart_r || '', t: rukM.smart_t || '' },
                        smartNarasi: rukM.smartNarasi || ''
                    },
                    akar: {
                        useFishbone: rukM.useFishbone !== '0', useFiveWhys: rukM.useFiveWhys !== '0', useTreeRca: rukM.useTreeRca === '1',
                        fishboneHead: rukM.fishboneHead || '',
                        fishbone: {
                            man: rukM.fb_man || '', method: rukM.fb_method || '', material: rukM.fb_material || '',
                            machine: rukM.fb_machine || '', money: rukM.fb_money || '', environment: rukM.fb_environment || ''
                        },
                        fiveWhys: fiveWhys,
                        treeRca: { dampak: rukM.tree_dampak || '', inti: rukM.tree_inti || '', langsung: rukM.tree_langsung || '', akar: rukM.tree_akar || '' }
                    },
                    ujiAkar: { enabled: rukM.uji_enabled !== '0', rows: ujiRows, kesimpulan: rukM.uji_kesimpulan || '' },
                    solusi: solRows,
                    plan5w2h: p5Rows,
                    matriks: rukMat,
                    penutup: rukM.penutup || '',
                    lampirans: extractLamps('ruk')
                },
                rpkTahunan: {
                    judul: rpktM.judul || '', subjudul: rpktM.subjudul || '',
                    kodeDepan: rpktM.kodeDepan || '400.7', noUrut: rpktM.noUrut || '002',
                    kodeUnit: rpktM.kodeUnit || '430.9.3.15', tahunNomor: rpktM.tahunNomor || getPlanningYear(),
                    nomorLengkap: rpktM.nomorLengkap || '', isManualNomor: rpktM.isManualNomor === '1',
                    tanggal: rpktM.tanggal || getTodayISO(), orientasi: normalizeOrientation(rpktM.orientasi || 'landscape'),
                    showCover: rpktM.showCover !== '0', showKop: rpktM.showKop !== '0',
                    showPengesahan: rpktM.showPengesahan !== '0', showDaftarIsi: rpktM.showDaftarIsi !== '0',
                    showRekap: rpktM.showRekap !== '0', showTtdAkhir: rpktM.showTtdAkhir !== '0',
                    showFooter: rpktM.showFooter !== '0', pengantar: rpktM.pengantar || '',
                    rows: rpktRows,
                    lampirans: extractLamps('rpkTahunan')
                },
                rpkBulanan: {
                    selectedMonth: parseInt(rpkbM.selectedMonth, 10) || 0,
                    printScope: rpkbM.printScope === 'all_filled' ? 'all_filled' : 'active_month',
                    judul: rpkbM.judul || '',
                    kodeDepan: rpkbM.kodeDepan || '400.7', noUrut: rpkbM.noUrut || '003',
                    kodeUnit: rpkbM.kodeUnit || '430.9.3.15', tahunNomor: rpkbM.tahunNomor || getPlanningYear(),
                    nomorLengkap: rpkbM.nomorLengkap || '', isManualNomor: rpkbM.isManualNomor === '1',
                    tanggal: rpkbM.tanggal || getTodayISO(), orientasi: normalizeOrientation(rpkbM.orientasi || 'landscape'),
                    showCover: rpkbM.showCover === '1', showKop: rpkbM.showKop !== '0',
                    showTtdAkhir: rpkbM.showTtdAkhir !== '0', showFooter: rpkbM.showFooter !== '0',
                    monthlyNotes: rpkbNotes,
                    monthsData: rpkbMonths,
                    lampirans: extractLamps('rpkBulanan')
                },
                dpa: {
                    jenis: dpaM.jenis || 'DPA-SKPD / RBA BLUD TERPADU',
                    filterSumber: dpaM.filterSumber || 'ALL',
                    nomor: dpaM.nomor || '', tanggal: dpaM.tanggal || getTodayISO(),
                    orientasi: normalizeOrientation(dpaM.orientasi || 'landscape'),
                    showCover: dpaM.showCover !== '0', showKop: dpaM.showKop !== '0',
                    showIndikator: dpaM.showIndikator !== '0', showTriwulan: dpaM.showTriwulan !== '0',
                    showPengesahanDinkes: dpaM.showPengesahanDinkes !== '0', showFooter: dpaM.showFooter !== '0',
                    klasifikasi: {
                        urusan: dpaM.urusan || '', program: dpaM.program || '',
                        kegiatan: dpaM.kegiatan || '', subKegiatan: dpaM.subKegiatan || '',
                        lokasiSasaran: dpaM.lokasiSasaran || ''
                    },
                    indikator: { capaian: dpaM.ind_capaian || '', keluaran: dpaM.ind_keluaran || '', hasil: dpaM.ind_hasil || '' },
                    rows: dpaRows,
                    catatan: dpaM.catatan || '',
                    lampirans: extractLamps('dpa')
                }
            };

            loadAllFormsFromState();
            setDocMode(meta.docMode && ['ruk', 'rpk_tahunan', 'rpk_bulanan', 'dpa'].indexOf(meta.docMode) >= 0 ? meta.docMode : 'ruk');
        } catch (err) {
            alert('Gagal membaca berkas CSV: ' + err.message);
        }
    };
    reader.readAsText(file, 'UTF-8');
    event.target.value = '';
}
