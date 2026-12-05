// ==========================================================================
// RUK – RPK – Perubahan RPK Puskesmas Builder Pro v2.0 by Anwar Hidayat
// FILE 4/4: script.js
// Berisi: Inisialisasi Aplikasi, Kontrol Navbar & Zoom Preview,
//         Cetak/PDF, serta Simpan & Upload 1 CSV Terpadu v2.0
// ==========================================================================

// Bungkus updatePreview agar setiap render ulang juga menyelaraskan ringkasan
// keuangan & pipeline status tanpa kehilangan parameter focusAnchorId
if (typeof updatePreview === 'function') {
    var _origUpdatePreview = updatePreview;
    updatePreview = function (focusAnchorId) {
        if (typeof updateFinancialDisplays === 'function') updateFinancialDisplays();
        if (typeof updatePipelineStatus === 'function') updatePipelineStatus();
        return _origUpdatePreview(focusAnchorId);
    };
}

var _resizeZoomTimer = null;

// ==========================================================================
// INISIALISASI HALAMAN
// ==========================================================================

window.addEventListener('DOMContentLoaded', function () {
    applyPaperSizeStyles(currentPaperSize);
    applyFontStyles();
    applyLineSpacingStyles(currentLineSpacing);

    if (typeof loadAiConfigFromStorage === 'function') {
        loadAiConfigFromStorage();
    }

    if (typeof loadAllFormsFromState === 'function') {
        loadAllFormsFromState();
    }

    // Aktifkan tab RUK Sub-Tab I tanpa memaksa lompat scroll saat pertama kali dibuka
    var subBtns = document.querySelectorAll('#rukSubtabBar .subtab-btn');
    for (var i = 0; i < subBtns.length; i++) {
        subBtns[i].classList.toggle('active', subBtns[i].getAttribute('data-subtab') === currentRukSubtab);
    }
    var panes = document.querySelectorAll('.ruk-subtab-pane');
    for (var j = 0; j < panes.length; j++) {
        panes[j].style.display = (panes[j].id === 'pane_' + currentRukSubtab) ? 'block' : 'none';
    }

    setDocMode(currentDocMode);
    syncZoomButtonsUI();

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
            updatePreview();
        });
    }
});

// Responsif otomatis saat ukuran layar berubah pada mode Zoom "Fit Lebar"
window.addEventListener('resize', function () {
    if (_resizeZoomTimer) clearTimeout(_resizeZoomTimer);
    _resizeZoomTimer = setTimeout(function () {
        if (typeof applyPreviewZoom === 'function') {
            applyPreviewZoom();
        }
    }, 120);
});

// ==========================================================================
// SWITCHER 4 MODE DOKUMEN, KERTAS (A4/F4), FONT, SPASI, ZOOM, LOGO & CETAK
// ==========================================================================

function setDocMode(mode) {
    var validModes = ['ruk', 'rpk_tahunan', 'rpk_bulanan', 'perubahan_rpk'];
    if (validModes.indexOf(mode) < 0) return;
    currentDocMode = mode;
    lastFocusAnchor = '';

    var btns = document.querySelectorAll('.doc-btn');
    for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('active', btns[i].getAttribute('data-doc') === mode);
    }

    var panelMap = {
        ruk: 'panelRUK',
        rpk_tahunan: 'panelRPKTahunan',
        rpk_bulanan: 'panelRPKBulanan',
        perubahan_rpk: 'panelPerubahanRPK'
    };
    var panels = document.querySelectorAll('.doc-editor-panel');
    for (var p = 0; p < panels.length; p++) {
        panels[p].style.display = (panels[p].id === panelMap[mode]) ? 'block' : 'none';
    }

    if (mode === 'perubahan_rpk' && typeof populatePerubahanSourceSelect === 'function') {
        populatePerubahanSourceSelect();
    }

    var prevEl = document.getElementById('previewAreaContainer');
    if (prevEl) {
        prevEl.scrollTop = 0;
        prevEl.scrollLeft = 0;
    }

    var hintEl = document.getElementById('previewFocusHint');
    if (hintEl) {
        hintEl.innerHTML = '<i class="fa-solid fa-crosshairs"></i> Sorot otomatis ke bagian yang diedit aktif';
    }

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
    updatePreview(lastFocusAnchor);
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
    updatePreview(lastFocusAnchor);
}

function setFontSize(ptVal) {
    if (ptVal !== 10 && ptVal !== 11 && ptVal !== 12) return;
    currentFontSize = ptVal;
    applyFontStyles();
    updatePreview(lastFocusAnchor);
}

function applyFontStyles() {
    var fam = FONT_FAMILIES[currentFontFamily] || FONT_FAMILIES.arial;
    document.documentElement.style.setProperty('--doc-font-family', fam.css);
    document.documentElement.style.setProperty('--doc-font-size', currentFontSize + 'pt');

    var sel = document.getElementById('selFontFamily');
    if (sel) sel.value = currentFontFamily;

    var fBtns = document.querySelectorAll('.font-btn:not(.spacing-btn):not(.zoom-btn)');
    for (var i = 0; i < fBtns.length; i++) {
        fBtns[i].classList.toggle('active', parseInt(fBtns[i].getAttribute('data-font'), 10) === currentFontSize);
    }
}

function setLineSpacing(val) {
    if (!LINE_SPACINGS[val]) return;
    currentLineSpacing = val;
    applyLineSpacingStyles(val);
    updatePreview(lastFocusAnchor);
}

function applyLineSpacingStyles(val) {
    var sp = LINE_SPACINGS[val] || LINE_SPACINGS['1.15'];
    document.documentElement.style.setProperty('--doc-line-height', sp.css);

    var sBtns = document.querySelectorAll('.spacing-btn');
    for (var i = 0; i < sBtns.length; i++) {
        sBtns[i].classList.toggle('active', sBtns[i].getAttribute('data-spacing') === val);
    }
}

function syncZoomButtonsUI() {
    var zBtns = document.querySelectorAll('.zoom-btn');
    for (var i = 0; i < zBtns.length; i++) {
        zBtns[i].classList.toggle('active', zBtns[i].getAttribute('data-zoom') === String(currentPreviewZoom));
    }
}

function setPreviewZoom(zoomVal) {
    var allowed = ['fit', '0.75', '0.85', '1'];
    var v = String(zoomVal || 'fit');
    if (allowed.indexOf(v) < 0) v = 'fit';
    currentPreviewZoom = v;
    syncZoomButtonsUI();
    if (typeof applyPreviewZoom === 'function') {
        applyPreviewZoom();
    }
}

function handleLogoUpload(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (e) {
        customLogoDataUrl = e.target.result;
        updatePreview('anchor-kop');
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
// SIMPAN & UPLOAD 1 CSV TERPADU v2.0 (RUK + RPK THN + RPK BLN + PERUBAHAN)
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
    return String(name || 'Paket_RUK_RPK_Perubahan')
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
        ['app', 'RUK_RPK_PERUBAHAN_BuilderPro_v2.0'],
        ['docMode', currentDocMode],
        ['paperSize', currentPaperSize],
        ['fontFamily', currentFontFamily],
        ['fontSize', String(currentFontSize)],
        ['lineSpacing', currentLineSpacing],
        ['previewZoom', String(currentPreviewZoom)]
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
        ['showTtdDinkes', ruk.showTtdDinkes ? '1' : '0'],
        ['babNewPage', ruk.babNewPage ? '1' : '0'], ['showFooter', ruk.showFooter ? '1' : '0'],
        ['orient_masalah', ruk.orientasi.masalah], ['orient_usg', ruk.orientasi.usg],
        ['orient_akar', ruk.orientasi.akar], ['orient_verifikasi', ruk.orientasi.verifikasi],
        ['orient_solusi', ruk.orientasi.solusi], ['orient_plan4w2h', ruk.orientasi.plan4w2h],
        ['orient_matriks', ruk.orientasi.matriks],
        ['latarBelakang', ruk.pendahuluan.latarBelakang], ['tujuan', ruk.pendahuluan.tujuan],
        ['visiRegulasi', ruk.pendahuluan.visiRegulasi], ['profilSingkat', ruk.pendahuluan.profilSingkat],
        ['usg_method', ruk.usg.method], ['usg_formula', ruk.usg.formula],
        ['usgTopId', ruk.perumusan.usgTopId || ''],
        ['rumusanMasalah', ruk.perumusan.rumusanMasalah],
        ['temaPerbaikan', ruk.perumusan.temaPerbaikan],
        ['judulPerbaikan', ruk.perumusan.judulPerbaikan],
        ['smart_s', ruk.perumusan.smart.s], ['smart_m', ruk.perumusan.smart.m],
        ['smart_a', ruk.perumusan.smart.a], ['smart_r', ruk.perumusan.smart.r],
        ['smart_t', ruk.perumusan.smart.t], ['smartNarasi', ruk.perumusan.smartNarasi],
        ['akar_method', ruk.akar.method || 'fishbone'],
        ['akar_head', ruk.akar.head || ''],
        ['akar_treeDampak', ruk.akar.treeDampak || ''],
        ['verif_needTest', ruk.verifikasi.needTest ? '1' : '0'],
        ['verif_method', ruk.verifikasi.method || 'lapangan'],
        ['verif_kesimpulan', ruk.verifikasi.kesimpulan || ''],
        ['penutup', ruk.penutup || '']
    ];
    for (var rm = 0; rm < rukMeta.length; rm++) lines.push(csvRow(['RUK_META', rukMeta[rm][0], rukMeta[rm][1]]));

    (ruk.potensial || []).forEach(function (r) {
        lines.push(csvRow(['RUK_POT', r.id, r.sumber, r.klaster, r.uraian, r.target, r.capaian, r.gap, r.masukIdentifikasi ? '1' : '0']));
    });
    (ruk.identifikasi || []).forEach(function (r) {
        lines.push(csvRow(['RUK_IDENT', r.id, r.potensialId || '', r.sumber, r.klaster, r.masalah, r.target, r.capaian, r.gap, r.dampak]));
    });
    (ruk.usg.rows || []).forEach(function (r) {
        lines.push(csvRow(['RUK_USG', r.id, r.identId || '', r.klaster, r.masalah, String(r.u), String(r.s), String(r.g), String(r.f), r.keterangan]));
    });
    (ruk.akar.branches || []).forEach(function (r) {
        lines.push(csvRow(['RUK_AKAR_BR', r.id, r.kode, r.kategori, r.faktor || '', r.w1 || '', r.w2 || '', r.w3 || '', r.w4 || '', r.w5 || '']));
    });
    (ruk.verifikasi.rows || []).forEach(function (r) {
        lines.push(csvRow(['RUK_VERIF', r.id, r.branchId || '', r.kode, r.kategori, r.penyebabDiduga, r.kesimpulan, r.faktaGap, r.terbuktiDominan ? '1' : '0']));
    });
    (ruk.solusi || []).forEach(function (r) {
        lines.push(csvRow(['RUK_SOL', r.id, r.verifId || '', r.kodeAkar || '', r.akarRef, r.alternatif, String(r.c), String(r.a), String(r.r), String(r.l), r.terpilih ? '1' : '0', r.alasan]));
    });
    (ruk.plan4w2h || []).forEach(function (r) {
        lines.push(csvRow([
            'RUK_4W2H', r.id, r.solusiId || '', r.kodeAkar || '', r.akarRef, r.solusiRef,
            r.what, r.who, r.when, r.where, r.how, r.howMuch,
            String(r.estimasiBiaya || 0), r.sumberDana || '', r.kategori || 'Beranggaran'
        ]));
    });
    (ruk.matriks || []).forEach(function (r) {
        lines.push(csvRow([
            'RUK_MAT', r.id, r.planId || '', r.upaya, r.kegiatan, r.tujuan, r.sasaran, r.targetSasaran, r.pj,
            r.kebutuhanSD, r.mitra, r.waktu, r.lokasi, encodeMonthMask(r.months),
            String(r.volume || 0), r.satuan, String(r.frekuensi || 0), r.satuanFrek,
            String(r.hargaSatuan || 0), r.sumberDana, r.kategoriAnggaran, r.statusFinal, r.indikatorKinerja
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
        ['showTtdDinkes', rpkt.showTtdDinkes ? '1' : '0'],
        ['showFooter', rpkt.showFooter ? '1' : '0'], ['pengantar', rpkt.pengantar]
    ];
    for (var tm = 0; tm < rpktMeta.length; tm++) lines.push(csvRow(['RPKT_META', rpktMeta[tm][0], rpktMeta[tm][1]]));

    (rpkt.rows || []).forEach(function (r) {
        lines.push(csvRow([
            'RPKT_ROW', r.id, r.rukId || '', r.upaya, r.kegiatan, r.tujuan, r.sasaran, r.targetSasaran,
            r.pj, r.volumeKegiatan, r.lokasi, r.jadwalText, encodeMonthMask(r.months),
            String(r.volume || 0), r.satuan, String(r.frekuensi || 0), r.satuanFrek,
            String(r.hargaSatuan || 0), String(r.paguRuk || 0), r.sumberDana, r.kategoriAnggaran, r.output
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
                'RPKB_ROW', String(mo), x.id, x.rpkThnId || '', x.upaya, x.kegiatan, x.tujuan,
                x.sasaran, x.targetSasaran, x.pj, x.volumeBulan, x.tanggalPelaksanaan,
                x.lokasi, String(x.biayaBulan || 0), x.sumberDana, x.output
            ]));
        }
    }

    // 5. DATA PERUBAHAN RPK BULANAN (12 BULAN)
    var prb = state.perubahanRpk;
    var prbMeta = [
        ['selectedMonth', String(prb.selectedMonth || 0)],
        ['revisiKe', prb.revisiKe || 'Revisi ke-1'],
        ['judul', prb.judul],
        ['kodeDepan', prb.kodeDepan], ['noUrut', prb.noUrut],
        ['kodeUnit', prb.kodeUnit], ['tahunNomor', prb.tahunNomor],
        ['nomorLengkap', prb.nomorLengkap], ['isManualNomor', prb.isManualNomor ? '1' : '0'],
        ['tanggal', prb.tanggal], ['orientasi', prb.orientasi],
        ['showCover', prb.showCover ? '1' : '0'], ['showKop', prb.showKop ? '1' : '0'],
        ['showRekapBiaya', prb.showRekapBiaya ? '1' : '0'],
        ['showTtdAkhir', prb.showTtdAkhir ? '1' : '0'],
        ['showTtdDinkes', prb.showTtdDinkes ? '1' : '0'],
        ['showFooter', prb.showFooter ? '1' : '0'],
        ['dasar', prb.dasar || '']
    ];
    for (var pm = 0; pm < prbMeta.length; pm++) lines.push(csvRow(['PERUB_META', prbMeta[pm][0], prbMeta[pm][1]]));

    for (var pmo = 0; pmo < 12; pmo++) {
        var pRows = (prb.monthsData && prb.monthsData[pmo]) ? prb.monthsData[pmo] : [];
        for (var pr = 0; pr < pRows.length; pr++) {
            var y = pRows[pr];
            lines.push(csvRow([
                'PERUB_ROW', String(pmo), y.id, y.sourceRpkId || '', y.isIncidental ? '1' : '0',
                y.upaya, y.kegiatan, y.jenisPerubahan,
                y.semulaJadwal, y.semulaLokasi, y.semulaVolume, String(y.semulaBiaya || 0),
                y.menjadiJadwal, y.menjadiLokasi, y.menjadiVolume, String(y.menjadiBiaya || 0),
                y.alasanPerubahan, y.dampakTarget, y.tindakLanjut
            ]));
        }
    }

    // 6. MULTI-LAMPIRAN KE-4 DOKUMEN
    var docKeys = ['ruk', 'rpkTahunan', 'rpkBulanan', 'perubahanRpk'];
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
    var filenameBase = 'Paket RUK-RPK-Perubahan ' + yr + ' - ' + pusk;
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
                alert('Berkas CSV kosong atau format tidak valid.');
                return;
            }

            var meta = {}, rukM = {}, rpktM = {}, rpkbM = {}, perubM = {};
            var pot = [], ident = [], usgRows = [], akarBranches = [], verifRows = [], solRows = [], p4Rows = [], rukMat = [];
            var rpktRows = [];
            var rpkbNotes = new Array(12).fill('');
            var rpkbMonths = [];
            var perubMonths = [];
            for (var m0 = 0; m0 < 12; m0++) { rpkbMonths.push([]); perubMonths.push([]); }

            var lampStore = { ruk: {}, rpkTahunan: {}, rpkBulanan: {}, perubahanRpk: {} };
            var lampOrder = { ruk: [], rpkTahunan: [], rpkBulanan: [], perubahanRpk: [] };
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
                else if (tipe === 'PERUB_META' && c[1]) { perubM[c[1]] = c[2] !== undefined ? c[2] : ''; valid = true; }
                else if (tipe === 'RUK_POT') {
                    pot.push({ id: c[1] || nextUid('mp'), sumber: c[2] || '', klaster: c[3] || '', uraian: c[4] || '', target: c[5] || '', capaian: c[6] || '', gap: c[7] || '', masukIdentifikasi: c[8] !== '0' });
                    valid = true;
                }
                else if (tipe === 'RUK_IDENT') {
                    ident.push({ id: c[1] || nextUid('im'), potensialId: c[2] || '', sumber: c[3] || '', klaster: c[4] || '', masalah: c[5] || '', target: c[6] || '', capaian: c[7] || '', gap: c[8] || '', dampak: c[9] || '' });
                    valid = true;
                }
                else if (tipe === 'RUK_USG') {
                    usgRows.push({ id: c[1] || nextUid('usg'), identId: c[2] || '', klaster: c[3] || '', masalah: c[4] || '', u: clampScore(c[5]), s: clampScore(c[6]), g: clampScore(c[7]), f: clampScore(c[8]), keterangan: c[9] || '' });
                    valid = true;
                }
                else if (tipe === 'RUK_AKAR_BR') {
                    akarBranches.push({ id: c[1] || nextUid('br'), kode: c[2] || '', kategori: c[3] || 'Method', faktor: c[4] || '', w1: c[5] || '', w2: c[6] || '', w3: c[7] || '', w4: c[8] || '', w5: c[9] || '' });
                    valid = true;
                }
                else if (tipe === 'RUK_VERIF') {
                    verifRows.push({ id: c[1] || nextUid('vf'), branchId: c[2] || '', kode: c[3] || '', kategori: c[4] || '', penyebabDiduga: c[5] || '', kesimpulan: c[6] || '', faktaGap: c[7] || '', terbuktiDominan: c[8] === '1' });
                    valid = true;
                }
                else if (tipe === 'RUK_SOL') {
                    solRows.push({ id: c[1] || nextUid('sol'), verifId: c[2] || '', kodeAkar: c[3] || '', akarRef: c[4] || '', alternatif: c[5] || '', c: clampScore(c[6]), a: clampScore(c[7]), r: clampScore(c[8]), l: clampScore(c[9]), terpilih: c[10] === '1', alasan: c[11] || '' });
                    valid = true;
                }
                else if (tipe === 'RUK_4W2H') {
                    p4Rows.push({
                        id: c[1] || nextUid('p4'), solusiId: c[2] || '', kodeAkar: c[3] || '', akarRef: c[4] || '', solusiRef: c[5] || '',
                        what: c[6] || '', who: c[7] || '', when: c[8] || '', where: c[9] || '', how: c[10] || '', howMuch: c[11] || '',
                        estimasiBiaya: parseFloat(c[12]) || 0, sumberDana: c[13] || 'BLUD', kategori: c[14] || 'Beranggaran'
                    });
                    valid = true;
                }
                else if (tipe === 'RUK_MAT') {
                    rukMat.push({
                        id: c[1] || nextUid('ruk'), planId: c[2] || '', upaya: c[3] || '', kegiatan: c[4] || '', tujuan: c[5] || '',
                        sasaran: c[6] || '', targetSasaran: c[7] || '', pj: c[8] || '', kebutuhanSD: c[9] || '',
                        mitra: c[10] || '', waktu: c[11] || '', lokasi: c[12] || '', months: decodeMonthMask(c[13]),
                        volume: parseFloat(c[14]) || 0, satuan: c[15] || '', frekuensi: parseFloat(c[16]) || 0,
                        satuanFrek: c[17] || '', hargaSatuan: parseFloat(c[18]) || 0, sumberDana: c[19] || '',
                        kategoriAnggaran: c[20] || 'Beranggaran', statusFinal: c[21] || 'Disetujui Final',
                        indikatorKinerja: c[22] || ''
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
                        sumberDana: c[19] || '', kategoriAnggaran: c[20] || 'Beranggaran', output: c[21] || ''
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
                            biayaBulan: parseFloat(c[13]) || 0, sumberDana: c[14] || '', output: c[15] || ''
                        });
                    }
                    valid = true;
                }
                else if (tipe === 'PERUB_ROW') {
                    var pmIdx = parseInt(c[1], 10);
                    if (!isNaN(pmIdx) && pmIdx >= 0 && pmIdx < 12) {
                        perubMonths[pmIdx].push({
                            id: c[2] || nextUid('prb'), sourceRpkId: c[3] || '', isIncidental: c[4] === '1',
                            upaya: c[5] || '', kegiatan: c[6] || '', jenisPerubahan: c[7] || 'Pergeseran Jadwal',
                            semulaJadwal: c[8] || '', semulaLokasi: c[9] || '', semulaVolume: c[10] || '', semulaBiaya: parseFloat(c[11]) || 0,
                            menjadiJadwal: c[12] || '', menjadiLokasi: c[13] || '', menjadiVolume: c[14] || '', menjadiBiaya: parseFloat(c[15]) || 0,
                            alasanPerubahan: c[16] || '', dampakTarget: c[17] || '', tindakLanjut: c[18] || ''
                        });
                    }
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
                alert('Berkas CSV bukan format ekspor RUK – RPK – Perubahan RPK Builder Pro v2.0.');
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
            if (meta.previewZoom) currentPreviewZoom = meta.previewZoom;
            syncZoomButtonsUI();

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
                ruk: {
                    judul: rukM.judul || '', subjudul: rukM.subjudul || '',
                    kodeDepan: rukM.kodeDepan || '400.7', noUrut: rukM.noUrut || '001',
                    kodeUnit: rukM.kodeUnit || '430.9.3.15', tahunNomor: rukM.tahunNomor || getBaseDataYear(),
                    nomorLengkap: rukM.nomorLengkap || '', isManualNomor: rukM.isManualNomor === '1',
                    tanggal: rukM.tanggal || getTodayISO(), penyusun: rukM.penyusun || '',
                    showCover: rukM.showCover !== '0', showKop: rukM.showKop !== '0',
                    showPengesahan: rukM.showPengesahan !== '0', showDaftarIsi: rukM.showDaftarIsi !== '0',
                    showRingkasan: rukM.showRingkasan !== '0', showTtdAkhir: rukM.showTtdAkhir !== '0',
                    showTtdDinkes: rukM.showTtdDinkes === '1',
                    babNewPage: rukM.babNewPage === '1', showFooter: rukM.showFooter !== '0',
                    orientasi: {
                        masalah: normalizeOrientation(rukM.orient_masalah || 'landscape'),
                        usg: normalizeOrientation(rukM.orient_usg || 'landscape'),
                        akar: normalizeOrientation(rukM.orient_akar || 'landscape'),
                        verifikasi: normalizeOrientation(rukM.orient_verifikasi || 'landscape'),
                        solusi: normalizeOrientation(rukM.orient_solusi || 'landscape'),
                        plan4w2h: normalizeOrientation(rukM.orient_plan4w2h || 'landscape'),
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
                        usgTopId: rukM.usgTopId || '',
                        rumusanMasalah: rukM.rumusanMasalah || '', temaPerbaikan: rukM.temaPerbaikan || '',
                        judulPerbaikan: rukM.judulPerbaikan || '',
                        smart: { s: rukM.smart_s || '', m: rukM.smart_m || '', a: rukM.smart_a || '', r: rukM.smart_r || '', t: rukM.smart_t || '' },
                        smartNarasi: rukM.smartNarasi || ''
                    },
                    akar: {
                        method: (rukM.akar_method === 'tree' || rukM.akar_method === 'rca') ? rukM.akar_method : 'fishbone',
                        head: rukM.akar_head || '',
                        treeDampak: rukM.akar_treeDampak || '',
                        branches: akarBranches
                    },
                    verifikasi: {
                        needTest: rukM.verif_needTest !== '0',
                        method: rukM.verif_method === 'korelasi' ? 'korelasi' : 'lapangan',
                        rows: verifRows,
                        kesimpulan: rukM.verif_kesimpulan || ''
                    },
                    solusi: solRows,
                    plan4w2h: p4Rows,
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
                    showTtdDinkes: rpktM.showTtdDinkes === '1',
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
                perubahanRpk: {
                    selectedMonth: parseInt(perubM.selectedMonth, 10) || 0,
                    revisiKe: perubM.revisiKe || 'Revisi ke-1',
                    judul: perubM.judul || '',
                    kodeDepan: perubM.kodeDepan || '400.7', noUrut: perubM.noUrut || '004',
                    kodeUnit: perubM.kodeUnit || '430.9.3.15', tahunNomor: perubM.tahunNomor || getPlanningYear(),
                    nomorLengkap: perubM.nomorLengkap || '', isManualNomor: perubM.isManualNomor === '1',
                    tanggal: perubM.tanggal || getTodayISO(), orientasi: normalizeOrientation(perubM.orientasi || 'landscape'),
                    showCover: perubM.showCover === '1', showKop: perubM.showKop !== '0',
                    showRekapBiaya: perubM.showRekapBiaya !== '0',
                    showTtdAkhir: perubM.showTtdAkhir !== '0',
                    showTtdDinkes: perubM.showTtdDinkes === '1',
                    showFooter: perubM.showFooter !== '0',
                    dasar: perubM.dasar || '',
                    monthsData: perubMonths,
                    lampirans: extractLamps('perubahanRpk')
                }
            };

            loadAllFormsFromState();
            var nextMode = (meta.docMode && ['ruk', 'rpk_tahunan', 'rpk_bulanan', 'perubahan_rpk'].indexOf(meta.docMode) >= 0)
                ? meta.docMode
                : 'ruk';
            setDocMode(nextMode);
        } catch (err) {
            alert('Gagal membaca berkas CSV: ' + err.message);
        }
    };
    reader.readAsText(file, 'UTF-8');
    event.target.value = '';
}
