// ==========================================================================
// RUK – RPK – DPA Puskesmas Builder Pro v1.0 by Anwar Hidayat
// FILE 2/4: js-editors.js
// Berisi: Pengelola Form Sidebar (4 Dokumen & 5 Sub-Tab TQM RUK),
//         Sinkronisasi Berjenjang RUK -> RPK Tahunan -> RPK Bulanan -> DPA,
//         serta Builder Multi-Lampiran & Tabel Dinamis
// ==========================================================================

function triggerPreviewRefresh() {
    updateFinancialDisplays();
    updatePipelineStatus();
    if (typeof updatePreview === 'function') {
        updatePreview();
    }
}

function toggleCardBody(bodyId, headerEl) {
    var body = document.getElementById(bodyId);
    if (!body) return;
    var isHidden = (body.style.display === 'none');
    body.style.display = isHidden ? 'block' : 'none';
    if (headerEl) headerEl.classList.toggle('is-collapsed', !isHidden);
}

function setRukSubtab(subtabId) {
    currentRukSubtab = subtabId;
    var btns = document.querySelectorAll('#rukSubtabBar .subtab-btn');
    for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('active', btns[i].getAttribute('data-subtab') === subtabId);
    }
    var panes = document.querySelectorAll('.ruk-subtab-pane');
    for (var j = 0; j < panes.length; j++) {
        panes[j].style.display = (panes[j].id === 'pane_' + subtabId) ? 'block' : 'none';
    }
}

function onGlobalYearChange() {
    var yr = getPlanningYear();
    var yrData = getBaseDataYear();
    if (state && state.ruk && !state.ruk.isManualNomor) {
        state.ruk.tahunNomor = yrData;
        state.ruk.nomorLengkap = assembleNomor(state.ruk.kodeDepan, state.ruk.noUrut, state.ruk.kodeUnit, state.ruk.tahunNomor);
        var e1 = document.getElementById('rukTahunNomor');
        var e2 = document.getElementById('rukNomorLengkap');
        if (e1) e1.value = state.ruk.tahunNomor;
        if (e2) e2.value = state.ruk.nomorLengkap;
    }
    if (state && state.rpkTahunan && !state.rpkTahunan.isManualNomor) {
        state.rpkTahunan.tahunNomor = yr;
        state.rpkTahunan.nomorLengkap = assembleNomor(state.rpkTahunan.kodeDepan, state.rpkTahunan.noUrut, state.rpkTahunan.kodeUnit, yr);
        var e3 = document.getElementById('rpkThnTahunNomor');
        var e4 = document.getElementById('rpkThnNomorLengkap');
        if (e3) e3.value = yr;
        if (e4) e4.value = state.rpkTahunan.nomorLengkap;
    }
    if (state && state.rpkBulanan && !state.rpkBulanan.isManualNomor) {
        state.rpkBulanan.tahunNomor = yr;
        state.rpkBulanan.nomorLengkap = assembleNomor(state.rpkBulanan.kodeDepan, state.rpkBulanan.noUrut, state.rpkBulanan.kodeUnit, yr);
        var e5 = document.getElementById('rpkBlnTahunNomor');
        var e6 = document.getElementById('rpkBlnNomorLengkap');
        if (e5) e5.value = yr;
        if (e6) e6.value = state.rpkBulanan.nomorLengkap;
    }
    triggerPreviewRefresh();
}

function applyUnifiedPreset(presetKey) {
    if (!confirm('Muat preset paket lengkap 4-in-1 ini? Seluruh isian RUK, RPK Tahunan, RPK Bulanan, dan Draft DPA saat ini akan diganti sesuai preset.')) {
        return;
    }
    state = buildPresetPackage(presetKey);
    loadAllFormsFromState();
    triggerPreviewRefresh();
}

// ==========================================================================
// PENGATURAN NOMOR DOKUMEN (RUK, RPK TAHUNAN, RPK BULANAN)
// ==========================================================================

function getNomorDomPrefix(docKey) {
    if (docKey === 'ruk') return 'ruk';
    if (docKey === 'rpkTahunan') return 'rpkThn';
    if (docKey === 'rpkBulanan') return 'rpkBln';
    return '';
}

function syncDocNomorFromParts(docKey) {
    var doc = state[docKey];
    var p = getNomorDomPrefix(docKey);
    if (!doc || !p) return;
    doc.kodeDepan = document.getElementById(p + 'KodeDepan').value;
    doc.noUrut = document.getElementById(p + 'NoUrut').value;
    doc.kodeUnit = document.getElementById(p + 'KodeUnit').value;
    doc.tahunNomor = document.getElementById(p + 'TahunNomor').value;
    doc.isManualNomor = false;
    doc.nomorLengkap = assembleNomor(doc.kodeDepan, doc.noUrut, doc.kodeUnit, doc.tahunNomor);
    document.getElementById(p + 'NomorLengkap').value = doc.nomorLengkap;
    triggerPreviewRefresh();
}

function onManualDocNomorInput(docKey) {
    var doc = state[docKey];
    var p = getNomorDomPrefix(docKey);
    if (!doc || !p) return;
    doc.isManualNomor = true;
    doc.nomorLengkap = document.getElementById(p + 'NomorLengkap').value;
    triggerPreviewRefresh();
}

function resetDocNomorAuto(docKey) {
    var doc = state[docKey];
    var p = getNomorDomPrefix(docKey);
    if (!doc || !p) return;
    if (!(doc.tahunNomor || '').trim()) {
        doc.tahunNomor = (docKey === 'ruk') ? getBaseDataYear() : getPlanningYear();
        document.getElementById(p + 'TahunNomor').value = doc.tahunNomor;
    }
    syncDocNomorFromParts(docKey);
}

// ==========================================================================
// SINKRONISASI NILAI FORM SIDEBAR DARI STATE GLOBAL
// ==========================================================================

function setVal(id, val) {
    var el = document.getElementById(id);
    if (el) el.value = (val !== undefined && val !== null) ? val : '';
}

function setChk(id, val) {
    var el = document.getElementById(id);
    if (el) el.checked = !!val;
}

function loadAllFormsFromState() {
    var ruk = state.ruk;
    var rpkt = state.rpkTahunan;
    var rpkb = state.rpkBulanan;
    var dpa = state.dpa;

    // --- 1. RUK UMUM & BAB I ---
    setVal('rukJudul', ruk.judul);
    setVal('rukSubjudul', ruk.subjudul);
    setVal('rukKodeDepan', ruk.kodeDepan);
    setVal('rukNoUrut', ruk.noUrut);
    setVal('rukKodeUnit', ruk.kodeUnit);
    setVal('rukTahunNomor', ruk.tahunNomor);
    setVal('rukNomorLengkap', ruk.nomorLengkap || assembleNomor(ruk.kodeDepan, ruk.noUrut, ruk.kodeUnit, ruk.tahunNomor));
    setVal('rukTanggal', ruk.tanggal);
    setVal('rukPenyusun', ruk.penyusun);

    setChk('rukShowCover', ruk.showCover);
    setChk('rukShowKop', ruk.showKop);
    setChk('rukShowPengesahan', ruk.showPengesahan);
    setChk('rukShowDaftarIsi', ruk.showDaftarIsi);
    setChk('rukShowRingkasan', ruk.showRingkasan);
    setChk('rukShowTtdAkhir', ruk.showTtdAkhir);
    setChk('rukBabNewPage', ruk.babNewPage);
    setChk('rukShowFooter', ruk.showFooter);

    setVal('rukLatarBelakang', ruk.pendahuluan.latarBelakang);
    setVal('rukTujuan', ruk.pendahuluan.tujuan);
    setVal('rukVisiRegulasi', ruk.pendahuluan.visiRegulasi);
    setVal('rukProfilSingkat', ruk.pendahuluan.profilSingkat);

    // --- 2. RUK MASALAH & USG ---
    setVal('rukOrientMasalah', normalizeOrientation(ruk.orientasi.masalah));
    setVal('rukUsgMethod', ruk.usg.method || 'usgf');
    setVal('rukUsgFormula', ruk.usg.formula || 'sum');
    setVal('rukOrientUsg', normalizeOrientation(ruk.orientasi.usg));

    // --- 3. RUK SMART & AKAR ---
    setVal('rukRumusanMasalah', ruk.perumusan.rumusanMasalah);
    setVal('rukTemaPerbaikan', ruk.perumusan.temaPerbaikan);
    setVal('rukJudulPerbaikan', ruk.perumusan.judulPerbaikan);
    setVal('rukSmartS', ruk.perumusan.smart.s);
    setVal('rukSmartM', ruk.perumusan.smart.m);
    setVal('rukSmartA', ruk.perumusan.smart.a);
    setVal('rukSmartR', ruk.perumusan.smart.r);
    setVal('rukSmartT', ruk.perumusan.smart.t);
    setVal('rukSmartNarasi', ruk.perumusan.smartNarasi);

    setChk('rukUseFishbone', ruk.akar.useFishbone);
    setChk('rukUseFiveWhys', ruk.akar.useFiveWhys);
    setChk('rukUseTreeRca', ruk.akar.useTreeRca);
    setVal('rukOrientFishbone', normalizeOrientation(ruk.orientasi.fishbone));
    setVal('rukFishboneHead', ruk.akar.fishboneHead);
    setVal('fbMan', ruk.akar.fishbone.man);
    setVal('fbMethod', ruk.akar.fishbone.method);
    setVal('fbMaterial', ruk.akar.fishbone.material);
    setVal('fbMachine', ruk.akar.fishbone.machine);
    setVal('fbMoney', ruk.akar.fishbone.money);
    setVal('fbEnv', ruk.akar.fishbone.environment);

    setVal('rcaDampak', ruk.akar.treeRca.dampak);
    setVal('rcaInti', ruk.akar.treeRca.inti);
    setVal('rcaLangsung', ruk.akar.treeRca.langsung);
    setVal('rcaAkar', ruk.akar.treeRca.akar);

    setChk('rukShowUjiKorelasi', ruk.ujiAkar.enabled);
    setVal('rukOrientUji', normalizeOrientation(ruk.orientasi.ujiAkar));
    setVal('rukKesimpulanAkar', ruk.ujiAkar.kesimpulan);
    toggleAkarTools();

    // --- 4. RUK SOLUSI & 5W+2H ---
    setVal('rukOrientSolusi', normalizeOrientation(ruk.orientasi.solusi));
    setVal('rukOrient5w2h', normalizeOrientation(ruk.orientasi.plan5w2h));

    // --- 5. RUK MATRIKS ---
    setVal('rukOrientMatrix', normalizeOrientation(ruk.orientasi.matriks));
    setVal('rukPenutup', ruk.penutup);

    // --- 6. RPK TAHUNAN ---
    setVal('rpkThnJudul', rpkt.judul);
    setVal('rpkThnSubjudul', rpkt.subjudul);
    setVal('rpkThnKodeDepan', rpkt.kodeDepan);
    setVal('rpkThnNoUrut', rpkt.noUrut);
    setVal('rpkThnKodeUnit', rpkt.kodeUnit);
    setVal('rpkThnTahunNomor', rpkt.tahunNomor);
    setVal('rpkThnNomorLengkap', rpkt.nomorLengkap || assembleNomor(rpkt.kodeDepan, rpkt.noUrut, rpkt.kodeUnit, rpkt.tahunNomor));
    setVal('rpkThnTanggal', rpkt.tanggal);
    setVal('rpkThnOrient', normalizeOrientation(rpkt.orientasi));
    setChk('rpkThnShowCover', rpkt.showCover);
    setChk('rpkThnShowKop', rpkt.showKop);
    setChk('rpkThnShowPengesahan', rpkt.showPengesahan);
    setChk('rpkThnShowDaftarIsi', rpkt.showDaftarIsi);
    setChk('rpkThnShowRekap', rpkt.showRekap);
    setChk('rpkThnShowTtdAkhir', rpkt.showTtdAkhir);
    setChk('rpkThnShowFooter', rpkt.showFooter);
    setVal('rpkThnPengantar', rpkt.pengantar);

    // --- 7. RPK BULANAN ---
    var selM = parseInt(rpkb.selectedMonth, 10);
    if (isNaN(selM) || selM < 0 || selM > 11) selM = 0;
    rpkb.selectedMonth = selM;
    setVal('rpkBlnSelectedMonth', String(selM));
    setVal('rpkBlnPrintScope', rpkb.printScope || 'active_month');
    setVal('rpkBlnJudul', rpkb.judul);
    setVal('rpkBlnKodeDepan', rpkb.kodeDepan);
    setVal('rpkBlnNoUrut', rpkb.noUrut);
    setVal('rpkBlnKodeUnit', rpkb.kodeUnit);
    setVal('rpkBlnTahunNomor', rpkb.tahunNomor);
    setVal('rpkBlnNomorLengkap', rpkb.nomorLengkap || assembleNomor(rpkb.kodeDepan, rpkb.noUrut, rpkb.kodeUnit, rpkb.tahunNomor));
    setVal('rpkBlnTanggal', rpkb.tanggal);
    setVal('rpkBlnOrient', normalizeOrientation(rpkb.orientasi));
    setChk('rpkBlnShowCover', rpkb.showCover);
    setChk('rpkBlnShowKop', rpkb.showKop);
    setChk('rpkBlnShowTtdAkhir', rpkb.showTtdAkhir);
    setChk('rpkBlnShowFooter', rpkb.showFooter);
    setVal('rpkBlnCatatanLokmin', (rpkb.monthlyNotes && rpkb.monthlyNotes[selM]) || '');

    // --- 8. DRAFT DPA ---
    setVal('dpaJenis', dpa.jenis);
    setVal('dpaFilterSumber', dpa.filterSumber || 'ALL');
    setVal('dpaNomor', dpa.nomor);
    setVal('dpaTanggal', dpa.tanggal);
    setVal('dpaOrient', normalizeOrientation(dpa.orientasi));
    setChk('dpaShowCover', dpa.showCover);
    setChk('dpaShowKop', dpa.showKop);
    setChk('dpaShowIndikator', dpa.showIndikator);
    setChk('dpaShowTriwulan', dpa.showTriwulan);
    setChk('dpaShowPengesahanDinkes', dpa.showPengesahanDinkes);
    setChk('dpaShowFooter', dpa.showFooter);
    setVal('dpaUrusan', dpa.klasifikasi.urusan);
    setVal('dpaProgram', dpa.klasifikasi.program);
    setVal('dpaKegiatan', dpa.klasifikasi.kegiatan);
    setVal('dpaSubKegiatan', dpa.klasifikasi.subKegiatan);
    setVal('dpaLokasiSasaran', dpa.klasifikasi.lokasiSasaran);
    setVal('dpaIndCapaian', dpa.indikator.capaian);
    setVal('dpaIndKeluaran', dpa.indikator.keluaran);
    setVal('dpaIndHasil', dpa.indikator.hasil);
    setVal('dpaCatatan', dpa.catatan);

    // Render seluruh daftar dinamis sidebar
    renderPotensialBuilder();
    renderIdentifikasiBuilder();
    renderUsgBuilder();
    renderFiveWhysBuilder();
    renderUjiAkarBuilder();
    renderSolusiBuilder();
    render5W2HBuilder();
    renderRukMatrixBuilder();
    renderRpkTahunanBuilder();
    renderRpkBulananBuilder();
    renderDpaBuilder();

    renderDocLampiransBuilder('ruk');
    renderDocLampiransBuilder('rpkTahunan');
    renderDocLampiransBuilder('rpkBulanan');
    renderDocLampiransBuilder('dpa');

    updateFinancialDisplays();
    updatePipelineStatus();
}

function updateFinancialDisplays() {
    var rukTotal = 0;
    var rukRows = state.ruk.matriks || [];
    for (var i = 0; i < rukRows.length; i++) {
        rukTotal += computeRowAmount(rukRows[i]);
    }
    setVal('rukGrandTotalDisplay', formatRupiah(rukTotal));

    var rpktTotal = 0;
    var rpktRows = state.rpkTahunan.rows || [];
    for (var j = 0; j < rpktRows.length; j++) {
        rpktTotal += computeRowAmount(rpktRows[j]);
    }
    setVal('rpkThnGrandTotalDisplay', formatRupiah(rpktTotal));

    var selM = state.rpkBulanan.selectedMonth || 0;
    var rpkbRows = (state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[selM]) ? state.rpkBulanan.monthsData[selM] : [];
    var rpkbTotal = 0;
    for (var k = 0; k < rpkbRows.length; k++) {
        rpkbTotal += (parseFloat(rpkbRows[k].biayaBulan) || 0);
    }
    setVal('rpkBlnGrandTotalDisplay', formatRupiah(rpkbTotal));

    var dpaRows = getFilteredDpaRows();
    var dpaTotal = 0, tw1 = 0, tw2 = 0, tw3 = 0, tw4 = 0;
    for (var d = 0; d < dpaRows.length; d++) {
        dpaTotal += computeDpaRowAmount(dpaRows[d]);
        tw1 += (parseFloat(dpaRows[d].tw1) || 0);
        tw2 += (parseFloat(dpaRows[d].tw2) || 0);
        tw3 += (parseFloat(dpaRows[d].tw3) || 0);
        tw4 += (parseFloat(dpaRows[d].tw4) || 0);
    }
    setVal('dpaIndMasukan', formatRupiah(dpaTotal) + ' (' + terbilangAngka(dpaTotal) + ' Rupiah)');
    var el1 = document.getElementById('dpaSumTw1'); if (el1) el1.textContent = formatRupiah(tw1);
    var el2 = document.getElementById('dpaSumTw2'); if (el2) el2.textContent = formatRupiah(tw2);
    var el3 = document.getElementById('dpaSumTw3'); if (el3) el3.textContent = formatRupiah(tw3);
    var el4 = document.getElementById('dpaSumTw4'); if (el4) el4.textContent = formatRupiah(tw4);
}

function updatePipelineStatus() {
    var rukRows = state.ruk.matriks || [];
    var rukFinalCnt = rukRows.filter(function (r) { return r.statusFinal === 'Disetujui Final'; }).length;
    var rpktCnt = (state.rpkTahunan.rows || []).length;
    var selM = state.rpkBulanan.selectedMonth || 0;
    var rpkbCnt = (state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[selM]) ? state.rpkBulanan.monthsData[selM].length : 0;
    var dpaRows = getFilteredDpaRows();
    var dpaSum = 0;
    for (var i = 0; i < dpaRows.length; i++) dpaSum += computeDpaRowAmount(dpaRows[i]);

    var s1 = document.getElementById('pipeStatRuk');
    var s2 = document.getElementById('pipeStatRpkThn');
    var s3 = document.getElementById('pipeStatRpkBln');
    var s4 = document.getElementById('pipeStatDpa');
    if (s1) s1.textContent = rukFinalCnt + ' / ' + rukRows.length + ' Keg.';
    if (s2) s2.textContent = rpktCnt + ' Keg.';
    if (s3) s3.textContent = rpkbCnt + ' (' + MONTH_SHORT[selM] + ')';
    if (s4) s4.textContent = formatRupiah(dpaSum);

    var items = document.querySelectorAll('#pipelineStatusBox .pipeline-item');
    var order = ['ruk', 'rpk_tahunan', 'rpk_bulanan', 'dpa'];
    for (var idx = 0; idx < items.length; idx++) {
        items[idx].classList.toggle('is-active', order[idx] === currentDocMode);
    }
}

// ==========================================================================
// BUILDER RUK TAHAP II: DAFTAR MASALAH POTENSIAL, IDENTIFIKASI, & USG/USGF
// ==========================================================================

function addMasalahPotensial() {
    state.ruk.potensial.push({
        id: nextUid('mp'),
        sumber: SUMBER_MASALAH_OPTS[0],
        klaster: '',
        uraian: '',
        target: '',
        capaian: '',
        gap: '',
        masukIdentifikasi: true
    });
    renderPotensialBuilder();
    triggerPreviewRefresh();
}

function removeMasalahPotensial(idx) {
    state.ruk.potensial.splice(idx, 1);
    renderPotensialBuilder();
    triggerPreviewRefresh();
}

function moveMasalahPotensial(idx, delta) {
    var arr = state.ruk.potensial;
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderPotensialBuilder();
    triggerPreviewRefresh();
}

function renderPotensialBuilder() {
    var el = document.getElementById('rukPotensialContainer');
    if (!el) return;
    var arr = state.ruk.potensial || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada daftar masalah potensial. Klik "+ Tambah".</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var optsHtml = '';
        var matched = false;
        for (var o = 0; o < SUMBER_MASALAH_OPTS.length; o++) {
            var isSel = (r.sumber === SUMBER_MASALAH_OPTS[o]);
            if (isSel) matched = true;
            optsHtml += '<option value="' + escapeHtml(SUMBER_MASALAH_OPTS[o]) + '"' + (isSel ? ' selected' : '') + '>' + escapeHtml(SUMBER_MASALAH_OPTS[o]) + '</option>';
        }
        if (!matched && r.sumber) {
            optsHtml = '<option value="' + escapeHtml(r.sumber) + '" selected>' + escapeHtml(r.sumber) + '</option>' + optsHtml;
        }

        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Potensial #' + (i + 1) + '</span><div class="builder-actions">';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveMasalahPotensial(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveMasalahPotensial(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeMasalahPotensial(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Data / Masukan</label><select onchange="state.ruk.potensial[' + i + '].sumber=this.value; triggerPreviewRefresh()">' + optsHtml + '</select></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Klaster / Program</label><input type="text" value="' + escapeHtml(r.klaster) + '" oninput="state.ruk.potensial[' + i + '].klaster=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Uraian Temuan / Masalah Potensial</label><textarea rows="2" oninput="state.ruk.potensial[' + i + '].uraian=this.value; triggerPreviewRefresh()">' + escapeHtml(r.uraian) + '</textarea></div>';
        html += '<div class="form-row-3" style="margin-bottom:5px;">' +
            '<div><label style="font-size:0.68rem;font-weight:600;">Target</label><input type="text" value="' + escapeHtml(r.target) + '" oninput="state.ruk.potensial[' + i + '].target=this.value; triggerPreviewRefresh()"></div>' +
            '<div><label style="font-size:0.68rem;font-weight:600;">Capaian</label><input type="text" value="' + escapeHtml(r.capaian) + '" oninput="state.ruk.potensial[' + i + '].capaian=this.value; triggerPreviewRefresh()"></div>' +
            '<div><label style="font-size:0.68rem;font-weight:600;">Gap / Selisih</label><input type="text" value="' + escapeHtml(r.gap) + '" oninput="state.ruk.potensial[' + i + '].gap=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<label class="check-option"><input type="checkbox"' + (r.masukIdentifikasi ? ' checked' : '') + ' onchange="state.ruk.potensial[' + i + '].masukIdentifikasi=this.checked; triggerPreviewRefresh()"><span>Masuk Tahap Identifikasi Masalah</span></label>';
        html += '</div>';
    }
    el.innerHTML = html;
}

function syncIdentifikasiFromPotensial() {
    var selected = (state.ruk.potensial || []).filter(function (p) { return p.masukIdentifikasi && (p.uraian || '').trim(); });
    if (selected.length === 0) {
        alert('Tidak ada masalah potensial yang dicentang "Masuk Tahap Identifikasi Masalah".');
        return;
    }
    if (!confirm('Tarik ' + selected.length + ' masalah potensial tercentang ke tabel Identifikasi Masalah? Daftar identifikasi saat ini akan diperbarui.')) return;
    state.ruk.identifikasi = selected.map(function (p) {
        return {
            id: nextUid('im'),
            sumber: p.sumber || '',
            klaster: p.klaster || '',
            masalah: p.uraian || '',
            target: p.target || '-',
            capaian: p.capaian || '-',
            gap: p.gap || '-',
            dampak: 'Berpotensi menghambat pencapaian standar pelayanan/SPM dan mutu layanan'
        };
    });
    renderIdentifikasiBuilder();
    triggerPreviewRefresh();
}

function addIdentifikasiMasalah() {
    state.ruk.identifikasi.push({
        id: nextUid('im'), sumber: 'SPM / PKP', klaster: '', masalah: '', target: '', capaian: '', gap: '', dampak: ''
    });
    renderIdentifikasiBuilder();
    triggerPreviewRefresh();
}

function removeIdentifikasiMasalah(idx) {
    state.ruk.identifikasi.splice(idx, 1);
    renderIdentifikasiBuilder();
    triggerPreviewRefresh();
}

function renderIdentifikasiBuilder() {
    var el = document.getElementById('rukIdentifikasiContainer');
    if (!el) return;
    var arr = state.ruk.identifikasi || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada baris identifikasi masalah.</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Identifikasi #' + (i + 1) + '</span><button type="button" class="btn btn-xs btn-danger" onclick="removeIdentifikasiMasalah(' + i + ')"><i class="fa-solid fa-trash"></i></button></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber</label><input type="text" value="' + escapeHtml(r.sumber) + '" oninput="state.ruk.identifikasi[' + i + '].sumber=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Klaster / Upaya</label><input type="text" value="' + escapeHtml(r.klaster) + '" oninput="state.ruk.identifikasi[' + i + '].klaster=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Pernyataan Masalah Teridentifikasi</label><textarea rows="2" oninput="state.ruk.identifikasi[' + i + '].masalah=this.value; triggerPreviewRefresh()">' + escapeHtml(r.masalah) + '</textarea></div>';
        html += '<div class="form-row-3" style="margin-bottom:5px;">' +
            '<div><label style="font-size:0.68rem;font-weight:600;">Target</label><input type="text" value="' + escapeHtml(r.target) + '" oninput="state.ruk.identifikasi[' + i + '].target=this.value; triggerPreviewRefresh()"></div>' +
            '<div><label style="font-size:0.68rem;font-weight:600;">Capaian</label><input type="text" value="' + escapeHtml(r.capaian) + '" oninput="state.ruk.identifikasi[' + i + '].capaian=this.value; triggerPreviewRefresh()"></div>' +
            '<div><label style="font-size:0.68rem;font-weight:600;">Gap</label><input type="text" value="' + escapeHtml(r.gap) + '" oninput="state.ruk.identifikasi[' + i + '].gap=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:0;"><label>Dampak Jika Tidak Ditangani</label><input type="text" value="' + escapeHtml(r.dampak) + '" oninput="state.ruk.identifikasi[' + i + '].dampak=this.value; triggerPreviewRefresh()"></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

function setUsgMethod(val) {
    state.ruk.usg.method = (val === 'usg') ? 'usg' : 'usgf';
    renderUsgBuilder();
    triggerPreviewRefresh();
}

function syncUsgFromIdentifikasi() {
    var src = state.ruk.identifikasi || [];
    if (src.length === 0) {
        alert('Daftar Identifikasi Masalah masih kosong.');
        return;
    }
    if (!confirm('Tarik ' + src.length + ' masalah dari Identifikasi ke matriks USG/USGF? Skor awal akan diset 4 dan dapat disesuaikan.')) return;
    state.ruk.usg.rows = src.map(function (im) {
        return {
            id: nextUid('usg'),
            klaster: im.klaster || '',
            masalah: (im.masalah || '') + (im.capaian && im.target ? ' (' + im.capaian + ' vs ' + im.target + ')' : ''),
            u: 4, s: 4, g: 4, f: 4,
            keterangan: im.dampak || ''
        };
    });
    renderUsgBuilder();
    triggerPreviewRefresh();
}

function addUsgRow() {
    state.ruk.usg.rows.push({ id: nextUid('usg'), klaster: '', masalah: '', u: 4, s: 4, g: 4, f: 4, keterangan: '' });
    renderUsgBuilder();
    triggerPreviewRefresh();
}

function removeUsgRow(idx) {
    state.ruk.usg.rows.splice(idx, 1);
    renderUsgBuilder();
    triggerPreviewRefresh();
}

function updateUsgScoreField(idx, field, val) {
    var row = state.ruk.usg.rows[idx];
    if (!row) return;
    row[field] = clampScore(val);
    var meta = getUsgRankedMeta(state.ruk.usg);
    for (var i = 0; i < state.ruk.usg.rows.length; i++) {
        var pill = document.getElementById('usgPill_' + i);
        if (pill) {
            var rk = meta.rankByIdx[i];
            pill.textContent = 'Skor: ' + meta.scoreByIdx[i] + ' | Rank #' + rk;
            pill.classList.toggle('is-top', rk === 1);
        }
    }
    triggerPreviewRefresh();
}

function renderUsgBuilder() {
    var el = document.getElementById('rukUsgContainer');
    if (!el) return;
    var usg = state.ruk.usg;
    var rows = usg.rows || [];
    var isUsgf = (usg.method === 'usgf');
    var meta = getUsgRankedMeta(usg);

    if (rows.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada baris pada matriks prioritas USG/USGF.</div>';
        return;
    }

    var html = '';
    for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var rk = meta.rankByIdx[i];
        var sc = meta.scoreByIdx[i];
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header">' +
            '<span>Masalah #' + (i + 1) + '</span>' +
            '<div class="builder-actions">' +
                '<span id="usgPill_' + i + '" class="score-total-pill' + (rk === 1 ? ' is-top' : '') + '">Skor: ' + sc + ' | Rank #' + rk + '</span>' +
                '<button type="button" class="btn btn-xs btn-danger" onclick="removeUsgRow(' + i + ')"><i class="fa-solid fa-trash"></i></button>' +
            '</div></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Klaster / Program</label><input type="text" value="' + escapeHtml(r.klaster) + '" oninput="state.ruk.usg.rows[' + i + '].klaster=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Uraian Masalah</label><textarea rows="2" oninput="state.ruk.usg.rows[' + i + '].masalah=this.value; triggerPreviewRefresh()">' + escapeHtml(r.masalah) + '</textarea></div>';

        html += '<div class="' + (isUsgf ? 'score-grid-4' : 'form-row-3') + '">' +
            '<div class="score-box"><label>U (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.u) + '" oninput="updateUsgScoreField(' + i + ',\'u\',this.value)"></div>' +
            '<div class="score-box"><label>S (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.s) + '" oninput="updateUsgScoreField(' + i + ',\'s\',this.value)"></div>' +
            '<div class="score-box"><label>G (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.g) + '" oninput="updateUsgScoreField(' + i + ',\'g\',this.value)"></div>' +
            (isUsgf ? '<div class="score-box"><label>F (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.f) + '" oninput="updateUsgScoreField(' + i + ',\'f\',this.value)"></div>' : '') +
        '</div>';

        html += '<div class="form-group" style="margin-top:5px; margin-bottom:0;"><label>Justifikasi / Keterangan Skoring</label><input type="text" value="' + escapeHtml(r.keterangan) + '" oninput="state.ruk.usg.rows[' + i + '].keterangan=this.value; triggerPreviewRefresh()"></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// BUILDER RUK TAHAP III: RUMUSAN, SMART GOAL, FISHBONE, 5 WHYS, TREE & UJI
// ==========================================================================

function pullTopUsgToPerumusan() {
    var meta = getUsgRankedMeta(state.ruk.usg);
    if (meta.topIdx < 0) {
        alert('Matriks USG/USGF masih kosong.');
        return;
    }
    var top = state.ruk.usg.rows[meta.topIdx];
    var yrData = getBaseDataYear();
    state.ruk.perumusan.rumusanMasalah =
        top.masalah + ' pada unit ' + (top.klaster || 'UPTD Puskesmas') + ' di wilayah kerja Tahun ' + yrData +
        ' (Peringkat #1 Prioritas ' + (state.ruk.usg.method === 'usgf' ? 'USGF' : 'USG') + ' dengan skor ' + meta.scoreByIdx[meta.topIdx] + ').';
    state.ruk.akar.fishboneHead = top.masalah.slice(0, 75);
    state.ruk.akar.treeRca.inti = top.masalah;

    setVal('rukRumusanMasalah', state.ruk.perumusan.rumusanMasalah);
    setVal('rukFishboneHead', state.ruk.akar.fishboneHead);
    setVal('rcaInti', state.ruk.akar.treeRca.inti);
    triggerPreviewRefresh();
}

function toggleAkarTools() {
    var a = state.ruk.akar;
    var w1 = document.getElementById('wrapFishbone'); if (w1) w1.style.display = a.useFishbone ? 'block' : 'none';
    var w2 = document.getElementById('wrapFiveWhys'); if (w2) w2.style.display = a.useFiveWhys ? 'block' : 'none';
    var w3 = document.getElementById('wrapTreeRca');  if (w3) w3.style.display = a.useTreeRca  ? 'block' : 'none';
}

function addFiveWhyChain() {
    state.ruk.akar.fiveWhys.push({
        kategori: 'Method / Man', gejala: '', w1: '', w2: '', w3: '', w4: '', w5: ''
    });
    renderFiveWhysBuilder();
    triggerPreviewRefresh();
}

function removeFiveWhyChain(idx) {
    state.ruk.akar.fiveWhys.splice(idx, 1);
    renderFiveWhysBuilder();
    triggerPreviewRefresh();
}

function renderFiveWhysBuilder() {
    var el = document.getElementById('rukFiveWhysContainer');
    if (!el) return;
    var arr = state.ruk.akar.fiveWhys || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada jalur 5 Whys. Klik "+ Jalur Why".</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var c = arr[i];
        html += '<div class="why-chain-box">';
        html += '<div class="builder-item-header"><span>Jalur 5 Whys #' + (i + 1) + '</span><button type="button" class="btn btn-xs btn-danger" onclick="removeFiveWhyChain(' + i + ')"><i class="fa-solid fa-trash"></i></button></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Unsur 5M+1E</label><input type="text" value="' + escapeHtml(c.kategori) + '" oninput="state.ruk.akar.fiveWhys[' + i + '].kategori=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Masalah / Gejala Awal</label><input type="text" value="' + escapeHtml(c.gejala) + '" oninput="state.ruk.akar.fiveWhys[' + i + '].gejala=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        for (var w = 1; w <= 5; w++) {
            var fld = 'w' + w;
            html += '<div class="why-step-row">' +
                '<div class="why-step-lbl">Why ' + w + '</div>' +
                '<input type="text" value="' + escapeHtml(c[fld] || '') + '" placeholder="Mengapa ke-' + w + (w === 5 ? ' (Akar Penyebab)...' : '...') + '" oninput="state.ruk.akar.fiveWhys[' + i + '].' + fld + '=this.value; triggerPreviewRefresh()">' +
            '</div>';
        }
        html += '</div>';
    }
    el.innerHTML = html;
}

function addUjiAkarRow() {
    state.ruk.ujiAkar.rows.push({
        kategori: 'Method', penyebabDiduga: '', metodeUji: 'Observasi / Audit Lapangan', hasilUji: '', statusDominan: 'Dominan (Terbukti)'
    });
    renderUjiAkarBuilder();
    triggerPreviewRefresh();
}

function removeUjiAkarRow(idx) {
    state.ruk.ujiAkar.rows.splice(idx, 1);
    renderUjiAkarBuilder();
    triggerPreviewRefresh();
}

function renderUjiAkarBuilder() {
    var el = document.getElementById('rukUjiAkarContainer');
    if (!el) return;
    var arr = state.ruk.ujiAkar.rows || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada baris uji verifikasi/korelasi.</div>';
        return;
    }
    var opts = ['Dominan (Terbukti)', 'Pendukung', 'Tidak Terbukti'];
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var oHtml = opts.map(function (o) {
            return '<option value="' + o + '"' + (r.statusDominan === o ? ' selected' : '') + '>' + o + '</option>';
        }).join('');
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Uji Penyebab #' + (i + 1) + '</span><button type="button" class="btn btn-xs btn-danger" onclick="removeUjiAkarRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Faktor (5M+1E)</label><input type="text" value="' + escapeHtml(r.kategori) + '" oninput="state.ruk.ujiAkar.rows[' + i + '].kategori=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Status Hasil Uji</label><select onchange="state.ruk.ujiAkar.rows[' + i + '].statusDominan=this.value; triggerPreviewRefresh()">' + oHtml + '</select></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Akar Penyebab Diduga Dominan</label><textarea rows="2" oninput="state.ruk.ujiAkar.rows[' + i + '].penyebabDiduga=this.value; triggerPreviewRefresh()">' + escapeHtml(r.penyebabDiduga) + '</textarea></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Metode Uji (Uji Korelasi Statistik / Audit Berkas / Observasi Lapangan)</label><input type="text" value="' + escapeHtml(r.metodeUji) + '" oninput="state.ruk.ujiAkar.rows[' + i + '].metodeUji=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-group" style="margin-bottom:0;"><label>Hasil Uji Fakta / Nilai Korelasi &amp; Signifikansi</label><textarea rows="2" oninput="state.ruk.ujiAkar.rows[' + i + '].hasilUji=this.value; triggerPreviewRefresh()">' + escapeHtml(r.hasilUji) + '</textarea></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// BUILDER RUK TAHAP IV: SELEKSI SOLUSI (CARL) & RENCANA PERBAIKAN 5W + 2H
// ==========================================================================

function addSolusiRow() {
    state.ruk.solusi.push({
        id: nextUid('sol'), akarRef: '', alternatif: '', c: 4, a: 4, r: 4, l: 4, terpilih: true, alasan: ''
    });
    renderSolusiBuilder();
    triggerPreviewRefresh();
}

function removeSolusiRow(idx) {
    state.ruk.solusi.splice(idx, 1);
    renderSolusiBuilder();
    triggerPreviewRefresh();
}

function updateCarlField(idx, field, val) {
    var row = state.ruk.solusi[idx];
    if (!row) return;
    row[field] = clampScore(val);
    var meta = getCarlRankedMeta(state.ruk.solusi);
    for (var i = 0; i < state.ruk.solusi.length; i++) {
        var pill = document.getElementById('carlPill_' + i);
        if (pill) {
            var rk = meta.rankByIdx[i];
            pill.textContent = 'CARL: ' + meta.scoreByIdx[i] + ' | #' + rk;
            pill.classList.toggle('is-top', rk === 1);
        }
    }
    triggerPreviewRefresh();
}

function renderSolusiBuilder() {
    var el = document.getElementById('rukSolusiContainer');
    if (!el) return;
    var arr = state.ruk.solusi || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada alternatif solusi.</div>';
        return;
    }
    var meta = getCarlRankedMeta(arr);
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var rk = meta.rankByIdx[i];
        var sc = meta.scoreByIdx[i];
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header">' +
            '<span>Solusi #' + (i + 1) + '</span>' +
            '<div class="builder-actions">' +
                '<span id="carlPill_' + i + '" class="score-total-pill' + (rk === 1 ? ' is-top' : '') + '">CARL: ' + sc + ' | #' + rk + '</span>' +
                '<button type="button" class="btn btn-xs btn-danger" onclick="removeSolusiRow(' + i + ')"><i class="fa-solid fa-trash"></i></button>' +
            '</div></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Mengacu Akar Penyebab Dominan</label><input type="text" value="' + escapeHtml(r.akarRef) + '" oninput="state.ruk.solusi[' + i + '].akarRef=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Uraian Alternatif Solusi</label><textarea rows="2" oninput="state.ruk.solusi[' + i + '].alternatif=this.value; triggerPreviewRefresh()">' + escapeHtml(r.alternatif) + '</textarea></div>';
        html += '<div class="score-grid-4">' +
            '<div class="score-box"><label>C (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.c) + '" oninput="updateCarlField(' + i + ',\'c\',this.value)"></div>' +
            '<div class="score-box"><label>A (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.a) + '" oninput="updateCarlField(' + i + ',\'a\',this.value)"></div>' +
            '<div class="score-box"><label>R (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.r) + '" oninput="updateCarlField(' + i + ',\'r\',this.value)"></div>' +
            '<div class="score-box"><label>L (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.l) + '" oninput="updateCarlField(' + i + ',\'l\',this.value)"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-top:5px; margin-bottom:5px;"><label>Catatan / Alasan Penetapan</label><input type="text" value="' + escapeHtml(r.alasan) + '" oninput="state.ruk.solusi[' + i + '].alasan=this.value; triggerPreviewRefresh()"></div>';
        html += '<label class="check-option"><input type="checkbox"' + (r.terpilih ? ' checked' : '') + ' onchange="state.ruk.solusi[' + i + '].terpilih=this.checked; triggerPreviewRefresh()"><span><strong>Ditetapkan sebagai Solusi Terpilih</strong></span></label>';
        html += '</div>';
    }
    el.innerHTML = html;
}

function sync5W2HFromSolusi() {
    var chosen = (state.ruk.solusi || []).filter(function (s) { return s.terpilih && (s.alternatif || '').trim(); });
    if (chosen.length === 0) {
        alert('Belum ada solusi yang dicentang "Ditetapkan sebagai Solusi Terpilih".');
        return;
    }
    if (!confirm('Buat draf ' + chosen.length + ' baris rencana 5W+2H dari Solusi Terpilih? Tabel 5W+2H saat ini akan diperbarui.')) return;
    var yr = getPlanningYear();
    state.ruk.plan5w2h = chosen.map(function (s) {
        return {
            id: nextUid('p5'),
            akarRef: s.akarRef || '',
            solusiRef: s.alternatif || '',
            what: s.alternatif || '',
            why: 'Menyelesaikan akar penyebab: ' + (s.akarRef || 'masalah prioritas'),
            where: 'UPTD Puskesmas & Wilayah Kerja',
            when: 'Jan–Des ' + yr,
            who: 'PJ Klaster / Tim Pelaksana',
            how: 'Pelaksanaan terstruktur sesuai SOP & siklus PDCA/PDSA',
            howMuch: 'Rp 0 (Sesuaikan rincian biaya di Matriks RUK)',
            sumberDana: 'BOK / BLUD',
            kategori: 'Beranggaran'
        };
    });
    render5W2HBuilder();
    triggerPreviewRefresh();
}

function add5W2HRow() {
    state.ruk.plan5w2h.push({
        id: nextUid('p5'), akarRef: '', solusiRef: '', what: '', why: '', where: '', when: '', who: '', how: '', howMuch: '', sumberDana: 'BOK', kategori: 'Beranggaran'
    });
    render5W2HBuilder();
    triggerPreviewRefresh();
}

function remove5W2HRow(idx) {
    state.ruk.plan5w2h.splice(idx, 1);
    render5W2HBuilder();
    triggerPreviewRefresh();
}

function render5W2HBuilder() {
    var el = document.getElementById('ruk5W2HContainer');
    if (!el) return;
    var arr = state.ruk.plan5w2h || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada baris rencana 5W+2H.</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var katOpts = KATEGORI_RUK_OPTS.map(function (k) {
            return '<option value="' + k + '"' + (r.kategori === k ? ' selected' : '') + '>' + k + '</option>';
        }).join('');
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Rencana 5W+2H #' + (i + 1) + '</span><button type="button" class="btn btn-xs btn-danger" onclick="remove5W2HRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Akar Penyebab Acuan</label><input type="text" value="' + escapeHtml(r.akarRef) + '" oninput="state.ruk.plan5w2h[' + i + '].akarRef=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Solusi Terpilih Acuan</label><input type="text" value="' + escapeHtml(r.solusiRef) + '" oninput="state.ruk.plan5w2h[' + i + '].solusiRef=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>What (Apa Kegiatan Perbaikannya)</label><input type="text" value="' + escapeHtml(r.what) + '" oninput="state.ruk.plan5w2h[' + i + '].what=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Why (Mengapa &amp; Target Outputnya)</label><input type="text" value="' + escapeHtml(r.why) + '" oninput="state.ruk.plan5w2h[' + i + '].why=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Where (Lokasi)</label><input type="text" value="' + escapeHtml(r.where) + '" oninput="state.ruk.plan5w2h[' + i + '].where=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>When (Waktu &amp; Frek.)</label><input type="text" value="' + escapeHtml(r.when) + '" oninput="state.ruk.plan5w2h[' + i + '].when=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Who (PJ, Pelaksana &amp; Mitra)</label><input type="text" value="' + escapeHtml(r.who) + '" oninput="state.ruk.plan5w2h[' + i + '].who=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>How (Metode / Cara Pelaksanaan)</label><textarea rows="2" oninput="state.ruk.plan5w2h[' + i + '].how=this.value; triggerPreviewRefresh()">' + escapeHtml(r.how) + '</textarea></div>';
        html += '<div class="form-row" style="margin-bottom:0;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>How Much (Estimasi Biaya)</label><input type="text" value="' + escapeHtml(r.howMuch) + '" oninput="state.ruk.plan5w2h[' + i + '].howMuch=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kategori RUK</label><select onchange="state.ruk.plan5w2h[' + i + '].kategori=this.value; triggerPreviewRefresh()">' + katOpts + '</select></div>' +
        '</div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

function push5W2HToRukMatrix() {
    var src = state.ruk.plan5w2h || [];
    if (src.length === 0) {
        alert('Tabel Rencana 5W+2H masih kosong.');
        return;
    }
    if (!confirm('Tambahkan ' + src.length + ' item Rencana 5W+2H ke Matriks RUK (Tahap V)? Item lama yang sudah ada di Matriks RUK tetap dipertahankan.')) return;
    for (var i = 0; i < src.length; i++) {
        var p = src[i];
        var isNon = (p.kategori && p.kategori !== 'Beranggaran');
        var rek = isNon ? { kode: '-' } : guessKodeRekening(p.what, p.sumberDana);
        state.ruk.matriks.push({
            id: nextUid('ruk'),
            upaya: 'Perbaikan TQM',
            kegiatan: p.what || '',
            tujuan: p.why || '',
            sasaran: 'Sasaran sesuai target SMART',
            targetSasaran: '100% Sasaran',
            pj: p.who || '',
            kebutuhanSD: p.how || '',
            mitra: 'Lintas Program & Lintas Sektor',
            waktu: p.when || ('Jan–Des ' + getPlanningYear()),
            lokasi: p.where || 'UPTD Puskesmas & Wilayah Kerja',
            months: [true,true,true,true,true,true,true,true,true,true,true,true],
            volume: 1, satuan: 'Paket', frekuensi: isNon ? 12 : 1, satuanFrek: isNon ? 'Bulan' : 'Kali',
            hargaSatuan: 0,
            sumberDana: isNon ? p.kategori : (p.sumberDana || 'BOK'),
            kategoriAnggaran: p.kategori || 'Beranggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: p.why || '',
            kodeRekening: rek.kode
        });
    }
    renderRukMatrixBuilder();
    setRukSubtab('ruk_matriks');
    triggerPreviewRefresh();
}

// ==========================================================================
// BUILDER RUK TAHAP V: MATRIKS RUK & SINKRONISASI KE RPK TAHUNAN
// ==========================================================================

function addRukMatrixRow() {
    state.ruk.matriks.push({
        id: nextUid('ruk'),
        upaya: 'Klaster / Upaya',
        kegiatan: '',
        tujuan: '',
        sasaran: '',
        targetSasaran: '',
        pj: '',
        kebutuhanSD: '',
        mitra: '',
        waktu: 'Jan–Des ' + getPlanningYear(),
        lokasi: 'UPTD Puskesmas & Wilayah Kerja',
        months: [true,true,true,true,true,true,true,true,true,true,true,true],
        volume: 1, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Kali', hargaSatuan: 0,
        sumberDana: 'BOK',
        kategoriAnggaran: 'Beranggaran',
        statusFinal: 'Disetujui Final',
        indikatorKinerja: '',
        kodeRekening: '5.1.02.01.01.0036'
    });
    renderRukMatrixBuilder();
    triggerPreviewRefresh();
}

function removeRukMatrixRow(idx) {
    state.ruk.matriks.splice(idx, 1);
    renderRukMatrixBuilder();
    triggerPreviewRefresh();
}

function moveRukMatrixRow(idx, delta) {
    var arr = state.ruk.matriks;
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderRukMatrixBuilder();
    triggerPreviewRefresh();
}

function updateRukMatrixCalcField(idx, field, val) {
    var r = state.ruk.matriks[idx];
    if (!r) return;
    if (field === 'volume' || field === 'frekuensi' || field === 'hargaSatuan') {
        r[field] = parseFloat(val) || 0;
    } else {
        r[field] = val;
    }
    var subEl = document.getElementById('rukMatSub_' + idx);
    if (subEl) {
        subEl.textContent = r.kategoriAnggaran === 'Beranggaran'
            ? formatRupiah(computeRowAmount(r))
            : ('Rp 0 (' + r.kategoriAnggaran + ')');
    }
    triggerPreviewRefresh();
}

function toggleRukMonth(rowIdx, mIdx, checked) {
    var r = state.ruk.matriks[rowIdx];
    if (!r) return;
    if (!Array.isArray(r.months) || r.months.length !== 12) {
        r.months = [false,false,false,false,false,false,false,false,false,false,false,false];
    }
    r.months[mIdx] = !!checked;
    r.waktu = formatMonthsSummary(r.months) + ' ' + getPlanningYear();
    var pill = document.getElementById('rukMPill_' + rowIdx + '_' + mIdx);
    if (pill) pill.classList.toggle('checked', !!checked);
    triggerPreviewRefresh();
}

function renderRukMatrixBuilder() {
    var el = document.getElementById('rukMatrixContainer');
    if (!el) return;
    var arr = state.ruk.matriks || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada usulan kegiatan di Matriks RUK.</div>';
        return;
    }

    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        if (!Array.isArray(r.months) || r.months.length !== 12) {
            r.months = [true,true,true,true,true,true,true,true,true,true,true,true];
        }
        var chipCls = r.statusFinal === 'Disetujui Final' ? 'is-final' : (r.statusFinal === 'Ditunda' ? 'is-tunda' : 'is-draft');
        var katOpts = KATEGORI_RUK_OPTS.map(function (k) {
            return '<option value="' + k + '"' + (r.kategoriAnggaran === k ? ' selected' : '') + '>' + k + '</option>';
        }).join('');
        var stOpts = STATUS_RUK_OPTS.map(function (s) {
            return '<option value="' + s + '"' + (r.statusFinal === s ? ' selected' : '') + '>' + s + '</option>';
        }).join('');

        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header">' +
            '<span>Usulan #' + (i + 1) + ' <span class="status-chip ' + chipCls + '">' + escapeHtml(r.statusFinal) + '</span></span>' +
            '<div class="builder-actions">';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRukMatrixRow(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRukMatrixRow(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeRukMatrixRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Upaya / Klaster</label><input type="text" value="' + escapeHtml(r.upaya) + '" oninput="state.ruk.matriks[' + i + '].upaya=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Status Persetujuan Final</label><select onchange="state.ruk.matriks[' + i + '].statusFinal=this.value; renderRukMatrixBuilder(); triggerPreviewRefresh()">' + stOpts + '</select></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Kegiatan Usulan</label><textarea rows="2" oninput="state.ruk.matriks[' + i + '].kegiatan=this.value; triggerPreviewRefresh()">' + escapeHtml(r.kegiatan) + '</textarea></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Tujuan Kegiatan</label><input type="text" value="' + escapeHtml(r.tujuan) + '" oninput="state.ruk.matriks[' + i + '].tujuan=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sasaran</label><input type="text" value="' + escapeHtml(r.sasaran) + '" oninput="state.ruk.matriks[' + i + '].sasaran=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Target Sasaran</label><input type="text" value="' + escapeHtml(r.targetSasaran) + '" oninput="state.ruk.matriks[' + i + '].targetSasaran=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Penanggung Jawab</label><input type="text" value="' + escapeHtml(r.pj) + '" oninput="state.ruk.matriks[' + i + '].pj=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Lokasi Pelaksanaan</label><input type="text" value="' + escapeHtml(r.lokasi) + '" oninput="state.ruk.matriks[' + i + '].lokasi=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kebutuhan Sumber Daya</label><input type="text" value="' + escapeHtml(r.kebutuhanSD) + '" oninput="state.ruk.matriks[' + i + '].kebutuhanSD=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Mitra Kerja</label><input type="text" value="' + escapeHtml(r.mitra) + '" oninput="state.ruk.matriks[' + i + '].mitra=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kategori Pembiayaan</label><select onchange="state.ruk.matriks[' + i + '].kategoriAnggaran=this.value; renderRukMatrixBuilder(); triggerPreviewRefresh()">' + katOpts + '</select></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Dana / Integrasi</label><input type="text" value="' + escapeHtml(r.sumberDana) + '" oninput="state.ruk.matriks[' + i + '].sumberDana=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';

        if (r.kategoriAnggaran === 'Beranggaran') {
            html += '<div class="rab-calc-grid">' +
                '<div><label style="font-size:0.66rem;font-weight:600;">Vol.</label><input type="number" min="0" step="any" value="' + (r.volume || 0) + '" oninput="updateRukMatrixCalcField(' + i + ',\'volume\',this.value)"></div>' +
                '<div><label style="font-size:0.66rem;font-weight:600;">Satuan</label><input type="text" value="' + escapeHtml(r.satuan) + '" oninput="updateRukMatrixCalcField(' + i + ',\'satuan\',this.value)"></div>' +
                '<div><label style="font-size:0.66rem;font-weight:600;">Frek.</label><input type="number" min="0" step="any" value="' + (r.frekuensi || 0) + '" oninput="updateRukMatrixCalcField(' + i + ',\'frekuensi\',this.value)"></div>' +
                '<div><label style="font-size:0.66rem;font-weight:600;">Sat. Frek.</label><input type="text" value="' + escapeHtml(r.satuanFrek) + '" oninput="updateRukMatrixCalcField(' + i + ',\'satuanFrek\',this.value)"></div>' +
            '</div>';
            html += '<div class="form-row" style="margin-top:5px;">' +
                '<div class="form-group" style="margin-bottom:0;"><label>Harga Satuan (Rp)</label><input type="number" min="0" step="500" value="' + (r.hargaSatuan || 0) + '" oninput="updateRukMatrixCalcField(' + i + ',\'hargaSatuan\',this.value)"></div>' +
                '<div class="form-group" style="margin-bottom:0;"><label>Kode Rekening DPA (Acuan)</label><input type="text" value="' + escapeHtml(r.kodeRekening || '') + '" oninput="state.ruk.matriks[' + i + '].kodeRekening=this.value; triggerPreviewRefresh()"></div>' +
            '</div>';
        }

        html += '<div class="form-group" style="margin-top:5px; margin-bottom:5px;"><label>Indikator Kinerja / Output</label><input type="text" value="' + escapeHtml(r.indikatorKinerja) + '" oninput="state.ruk.matriks[' + i + '].indikatorKinerja=this.value; triggerPreviewRefresh()"></div>';

        html += '<label style="font-size:0.68rem;font-weight:600;color:#334155;">Rencana Bulan Pelaksanaan (Sinkron ke RPK Tahunan):</label>';
        html += '<div class="gantt-month-grid">';
        for (var m = 0; m < 12; m++) {
            var chk = !!r.months[m];
            html += '<label id="rukMPill_' + i + '_' + m + '" class="gantt-month-pill' + (chk ? ' checked' : '') + '">' +
                '<input type="checkbox"' + (chk ? ' checked' : '') + ' onchange="toggleRukMonth(' + i + ',' + m + ',this.checked)">' +
                '<span>' + MONTH_SHORT[m] + '</span></label>';
        }
        html += '</div>';

        html += '<div class="rab-subtotal-bar"><span>Estimasi Biaya RUK:</span><span id="rukMatSub_' + i + '">' +
            (r.kategoriAnggaran === 'Beranggaran' ? formatRupiah(computeRowAmount(r)) : ('Rp 0 (' + escapeHtml(r.kategoriAnggaran) + ')')) +
            '</span></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// SINKRONISASI PIPELINE: RUK FINAL -> RPK TAHUNAN -> RPK BULANAN -> DRAFT DPA
// ==========================================================================

function syncRukFinalToRpkTahunan() {
    var finals = (state.ruk.matriks || []).filter(function (r) { return r.statusFinal === 'Disetujui Final'; });
    if (finals.length === 0) {
        alert('Tidak ada kegiatan pada Matriks RUK yang berstatus "Disetujui Final". Ubah minimal satu kegiatan menjadi "Disetujui Final" terlebih dahulu.');
        return;
    }
    if (!confirm('Sinkronkan ' + finals.length + ' kegiatan berstatus "Disetujui Final" dari RUK ke RPK Tahunan? Baris RPK Tahunan akan diperbarui mengikuti RUK Final.')) return;

    state.rpkTahunan.rows = buildDerivedRpkTahunanRows(state.ruk.matriks);
    renderRpkTahunanBuilder();
    if (typeof setDocMode === 'function') setDocMode('rpk_tahunan');
    triggerPreviewRefresh();
}

function breakdownRpkTahunanToBulanan() {
    var src = state.rpkTahunan.rows || [];
    if (src.length === 0) {
        alert('Matriks RPK Tahunan masih kosong. Tarik data dari RUK Final terlebih dahulu.');
        return;
    }
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    var yr = getPlanningYear();
    if (!confirm('Breakdown kegiatan RPK Tahunan yang terjadwal pada Bulan ' + MONTH_FULL[mIdx] + ' ' + yr + ' ke RPK Bulanan?')) return;

    var allDerived = buildDerivedRpkBulananData(src, yr);
    state.rpkBulanan.monthsData[mIdx] = allDerived.monthsData[mIdx];
    renderRpkBulananBuilder();
    if (typeof setDocMode === 'function') setDocMode('rpk_bulanan');
    triggerPreviewRefresh();
}

function breakdownAllMonthsFromRpkTahunan() {
    var src = state.rpkTahunan.rows || [];
    if (src.length === 0) {
        alert('Matriks RPK Tahunan masih kosong.');
        return;
    }
    var yr = getPlanningYear();
    if (!confirm('Breakdown otomatis seluruh 12 bulan (Januari–Desember ' + yr + ') dari RPK Tahunan ke RPK Bulanan?')) return;

    var allDerived = buildDerivedRpkBulananData(src, yr);
    state.rpkBulanan.monthsData = allDerived.monthsData;
    renderRpkBulananBuilder();
    triggerPreviewRefresh();
}

function generateDpaFromRpkTahunan() {
    var src = state.rpkTahunan.rows || [];
    var derived = buildDerivedDpaRows(src);
    if (derived.length === 0) {
        alert('Tidak ada kegiatan Beranggaran dengan nilai > Rp 0 pada RPK Tahunan Final.');
        return;
    }
    if (!confirm('Generate Draft DPA berdasarkan ' + derived.length + ' kegiatan beranggaran pada RPK Tahunan Final beserta rencana penarikan Triwulan I–IV otomatis?')) return;

    state.dpa.rows = derived;
    renderDpaBuilder();
    if (typeof setDocMode === 'function') setDocMode('dpa');
    triggerPreviewRefresh();
}

// ==========================================================================
// BUILDER PANEL 2: RPK TAHUNAN (GANTT 12 BULAN & PAGU DEFINITIF)
// ==========================================================================

function addRpkTahunanRow() {
    state.rpkTahunan.rows.push({
        id: nextUid('rpkt'), rukId: '', upaya: '', kegiatan: '', tujuan: '', sasaran: '', targetSasaran: '',
        pj: '', volumeKegiatan: '', lokasi: '', jadwalText: 'Jan–Des',
        months: [true,true,true,true,true,true,true,true,true,true,true,true],
        volume: 1, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Kali', hargaSatuan: 0, paguRuk: 0,
        sumberDana: 'BOK', kategoriAnggaran: 'Beranggaran', kodeRekening: '5.1.02.01.01.0036', output: ''
    });
    renderRpkTahunanBuilder();
    triggerPreviewRefresh();
}

function removeRpkTahunanRow(idx) {
    state.rpkTahunan.rows.splice(idx, 1);
    renderRpkTahunanBuilder();
    triggerPreviewRefresh();
}

function moveRpkTahunanRow(idx, delta) {
    var arr = state.rpkTahunan.rows;
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderRpkTahunanBuilder();
    triggerPreviewRefresh();
}

function updateRpkThnCalcField(idx, field, val) {
    var r = state.rpkTahunan.rows[idx];
    if (!r) return;
    if (field === 'volume' || field === 'frekuensi' || field === 'hargaSatuan') {
        r[field] = parseFloat(val) || 0;
    } else {
        r[field] = val;
    }
    r.volumeKegiatan = (r.frekuensi || 1) + ' ' + (r.satuanFrek || 'Kali') + ' (' + (r.volume || 1) + ' ' + (r.satuan || 'Paket') + ')';
    var subEl = document.getElementById('rpkThnSub_' + idx);
    if (subEl) {
        subEl.textContent = r.kategoriAnggaran === 'Beranggaran'
            ? formatRupiah(computeRowAmount(r))
            : ('Rp 0 (' + r.kategoriAnggaran + ')');
    }
    triggerPreviewRefresh();
}

function toggleRpkThnMonth(rowIdx, mIdx, checked) {
    var r = state.rpkTahunan.rows[rowIdx];
    if (!r) return;
    if (!Array.isArray(r.months) || r.months.length !== 12) {
        r.months = [false,false,false,false,false,false,false,false,false,false,false,false];
    }
    r.months[mIdx] = !!checked;
    r.jadwalText = formatMonthsSummary(r.months);
    var pill = document.getElementById('rpktMPill_' + rowIdx + '_' + mIdx);
    if (pill) pill.classList.toggle('checked', !!checked);
    triggerPreviewRefresh();
}

function renderRpkTahunanBuilder() {
    var el = document.getElementById('rpkTahunanRowsContainer');
    if (!el) return;
    var arr = state.rpkTahunan.rows || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada kegiatan RPK Tahunan. Klik "Tarik dari RUK Final" di atas.</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var katOpts = KATEGORI_RUK_OPTS.map(function (k) {
            return '<option value="' + k + '"' + (r.kategoriAnggaran === k ? ' selected' : '') + '>' + k + '</option>';
        }).join('');
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>RPK Thn #' + (i + 1) + '</span><div class="builder-actions">';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRpkTahunanRow(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRpkTahunanRow(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeRpkTahunanRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Upaya / Klaster</label><input type="text" value="' + escapeHtml(r.upaya) + '" oninput="state.rpkTahunan.rows[' + i + '].upaya=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Penanggung Jawab</label><input type="text" value="' + escapeHtml(r.pj) + '" oninput="state.rpkTahunan.rows[' + i + '].pj=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Kegiatan RPK Tahunan</label><textarea rows="2" oninput="state.rpkTahunan.rows[' + i + '].kegiatan=this.value; triggerPreviewRefresh()">' + escapeHtml(r.kegiatan) + '</textarea></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sasaran &amp; Target</label><input type="text" value="' + escapeHtml(r.targetSasaran) + '" oninput="state.rpkTahunan.rows[' + i + '].targetSasaran=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Lokasi</label><input type="text" value="' + escapeHtml(r.lokasi) + '" oninput="state.rpkTahunan.rows[' + i + '].lokasi=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kategori</label><select onchange="state.rpkTahunan.rows[' + i + '].kategoriAnggaran=this.value; renderRpkTahunanBuilder(); triggerPreviewRefresh()">' + katOpts + '</select></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Dana</label><input type="text" value="' + escapeHtml(r.sumberDana) + '" oninput="state.rpkTahunan.rows[' + i + '].sumberDana=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';

        if (r.kategoriAnggaran === 'Beranggaran') {
            html += '<div class="rab-calc-grid">' +
                '<div><label style="font-size:0.66rem;font-weight:600;">Vol.</label><input type="number" min="0" step="any" value="' + (r.volume || 0) + '" oninput="updateRpkThnCalcField(' + i + ',\'volume\',this.value)"></div>' +
                '<div><label style="font-size:0.66rem;font-weight:600;">Satuan</label><input type="text" value="' + escapeHtml(r.satuan) + '" oninput="updateRpkThnCalcField(' + i + ',\'satuan\',this.value)"></div>' +
                '<div><label style="font-size:0.66rem;font-weight:600;">Frek.</label><input type="number" min="0" step="any" value="' + (r.frekuensi || 0) + '" oninput="updateRpkThnCalcField(' + i + ',\'frekuensi\',this.value)"></div>' +
                '<div><label style="font-size:0.66rem;font-weight:600;">Sat. Frek.</label><input type="text" value="' + escapeHtml(r.satuanFrek) + '" oninput="updateRpkThnCalcField(' + i + ',\'satuanFrek\',this.value)"></div>' +
            '</div>';
            html += '<div class="form-row" style="margin-top:5px;">' +
                '<div class="form-group" style="margin-bottom:0;"><label>Harga Satuan Definitif (Rp)</label><input type="number" min="0" step="500" value="' + (r.hargaSatuan || 0) + '" oninput="updateRpkThnCalcField(' + i + ',\'hargaSatuan\',this.value)"></div>' +
                '<div class="form-group" style="margin-bottom:0;"><label>Kode Rekening DPA</label><input type="text" value="' + escapeHtml(r.kodeRekening || '') + '" oninput="state.rpkTahunan.rows[' + i + '].kodeRekening=this.value; triggerPreviewRefresh()"></div>' +
            '</div>';
        }

        html += '<label style="font-size:0.68rem;font-weight:600;color:#334155;margin-top:5px;">Jadwal 12 Bulan (Dasar Breakdown RPK Bulanan &amp; Triwulan DPA):</label>';
        html += '<div class="gantt-month-grid">';
        for (var m = 0; m < 12; m++) {
            var chk = !!(r.months && r.months[m]);
            html += '<label id="rpktMPill_' + i + '_' + m + '" class="gantt-month-pill' + (chk ? ' checked' : '') + '">' +
                '<input type="checkbox"' + (chk ? ' checked' : '') + ' onchange="toggleRpkThnMonth(' + i + ',' + m + ',this.checked)">' +
                '<span>' + MONTH_SHORT[m] + '</span></label>';
        }
        html += '</div>';

        html += '<div class="rab-subtotal-bar"><span>Pagu Definitif RPK:</span><span id="rpkThnSub_' + i + '">' +
            (r.kategoriAnggaran === 'Beranggaran' ? formatRupiah(computeRowAmount(r)) : ('Rp 0 (' + escapeHtml(r.kategoriAnggaran) + ')')) +
            '</span></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// BUILDER PANEL 3: RPK BULANAN (PER BULAN JAN–DES)
// ==========================================================================

function onRpkBulanChange(val) {
    var mIdx = parseInt(val, 10);
    if (isNaN(mIdx) || mIdx < 0 || mIdx > 11) mIdx = 0;
    state.rpkBulanan.selectedMonth = mIdx;
    setVal('rpkBlnCatatanLokmin', (state.rpkBulanan.monthlyNotes && state.rpkBulanan.monthlyNotes[mIdx]) || '');
    renderRpkBulananBuilder();
    triggerPreviewRefresh();
}

function setActiveMonthNote(val) {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    if (!Array.isArray(state.rpkBulanan.monthlyNotes)) state.rpkBulanan.monthlyNotes = new Array(12).fill('');
    state.rpkBulanan.monthlyNotes[mIdx] = val;
    triggerPreviewRefresh();
}

function addRpkBulananRow() {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    if (!state.rpkBulanan.monthsData[mIdx]) state.rpkBulanan.monthsData[mIdx] = [];
    state.rpkBulanan.monthsData[mIdx].push({
        id: nextUid('rpkb'), rpkThnId: '', upaya: '', kegiatan: '', tujuan: '', sasaran: '', targetSasaran: '',
        pj: '', volumeBulan: '1 Kali', tanggalPelaksanaan: 'Minggu ke-2 ' + MONTH_FULL[mIdx] + ' ' + getPlanningYear(),
        lokasi: 'Wilayah Kerja Puskesmas', rincianBiaya: '', biayaBulan: 0, sumberDana: 'BOK', output: ''
    });
    renderRpkBulananBuilder();
    triggerPreviewRefresh();
}

function removeRpkBulananRow(idx) {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    state.rpkBulanan.monthsData[mIdx].splice(idx, 1);
    renderRpkBulananBuilder();
    triggerPreviewRefresh();
}

function moveRpkBulananRow(idx, delta) {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    var arr = state.rpkBulanan.monthsData[mIdx];
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderRpkBulananBuilder();
    triggerPreviewRefresh();
}

function renderRpkBulananBuilder() {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    var lbl = document.getElementById('lblRpkBlnList');
    if (lbl) lbl.innerHTML = '<i class="fa-solid fa-list-check"></i> Rincian Kegiatan Bulan ' + MONTH_FULL[mIdx];

    var el = document.getElementById('rpkBulananRowsContainer');
    if (!el) return;
    var arr = (state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[mIdx]) ? state.rpkBulanan.monthsData[mIdx] : [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada kegiatan terjadwal pada Bulan ' + MONTH_FULL[mIdx] + '. Klik "Breakdown Bulan Ini" atau "+ Tambah".</div>';
        return;
    }

    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Keg. ' + MONTH_SHORT[mIdx] + ' #' + (i + 1) + '</span><div class="builder-actions">';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRpkBulananRow(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRpkBulananRow(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeRpkBulananRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-group" style="margin-bottom:5px;"><label>Kegiatan Operasional Bulan ' + MONTH_FULL[mIdx] + '</label><textarea rows="2" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].kegiatan=this.value; triggerPreviewRefresh()">' + escapeHtml(r.kegiatan) + '</textarea></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Hari / Tanggal / Minggu</label><input type="text" value="' + escapeHtml(r.tanggalPelaksanaan) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].tanggalPelaksanaan=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Lokasi Spesifik</label><input type="text" value="' + escapeHtml(r.lokasi) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].lokasi=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Volume &amp; Sasaran Bulan Ini</label><input type="text" value="' + escapeHtml(r.volumeBulan) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].volumeBulan=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Pelaksana / PJ</label><input type="text" value="' + escapeHtml(r.pj) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].pj=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Estimasi Biaya Bulan Ini (Rp)</label><input type="number" min="0" step="500" value="' + (r.biayaBulan || 0) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].biayaBulan=parseFloat(this.value)||0; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Dana</label><input type="text" value="' + escapeHtml(r.sumberDana) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].sumberDana=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:0;"><label>Output / Target Bulanan</label><input type="text" value="' + escapeHtml(r.output) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].output=this.value; triggerPreviewRefresh()"></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// BUILDER PANEL 4: DRAFT DPA (KODE REKENING & PENARIKAN DANA TRIWULAN I–IV)
// ==========================================================================

function addDpaRow() {
    state.dpa.rows.push({
        id: nextUid('dpa'), rpkThnId: '',
        kodeRekening: '5.1.02.01.01.0052',
        namaRekening: 'Belanja Makanan dan Minuman Rapat / Kegiatan',
        uraianBelanja: '', spesifikasi: '',
        volume: 1, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Kali', hargaSatuan: 0,
        sumberDana: 'BOK', tw1: 0, tw2: 0, tw3: 0, tw4: 0
    });
    renderDpaBuilder();
    triggerPreviewRefresh();
}

function removeDpaRow(idx) {
    state.dpa.rows.splice(idx, 1);
    renderDpaBuilder();
    triggerPreviewRefresh();
}

function moveDpaRow(idx, delta) {
    var arr = state.dpa.rows;
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderDpaBuilder();
    triggerPreviewRefresh();
}

function autoDistributeDpaRowTw(idx) {
    var r = state.dpa.rows[idx];
    if (!r) return;
    var total = computeDpaRowAmount(r);
    // Coba cocokkan jadwal bulan dari RPK Tahunan jika masih terhubung
    var matchedMonths = null;
    if (r.rpkThnId) {
        var rpkt = state.rpkTahunan.rows || [];
        for (var i = 0; i < rpkt.length; i++) {
            if (rpkt[i].id === r.rpkThnId) { matchedMonths = rpkt[i].months; break; }
        }
    }
    var tw = distributeToTriwulan(total, matchedMonths);
    r.tw1 = tw[0]; r.tw2 = tw[1]; r.tw3 = tw[2]; r.tw4 = tw[3];
    setVal('dpaTw1_' + idx, r.tw1);
    setVal('dpaTw2_' + idx, r.tw2);
    setVal('dpaTw3_' + idx, r.tw3);
    setVal('dpaTw4_' + idx, r.tw4);
    triggerPreviewRefresh();
}

function updateDpaRowCalcField(idx, field, val) {
    var r = state.dpa.rows[idx];
    if (!r) return;
    if (field === 'volume' || field === 'frekuensi' || field === 'hargaSatuan' || field === 'tw1' || field === 'tw2' || field === 'tw3' || field === 'tw4') {
        r[field] = parseFloat(val) || 0;
    } else {
        r[field] = val;
    }
    if (field === 'volume' || field === 'frekuensi' || field === 'hargaSatuan') {
        var sub = computeDpaRowAmount(r);
        var subEl = document.getElementById('dpaSub_' + idx);
        if (subEl) subEl.textContent = formatRupiah(sub);
    }
    triggerPreviewRefresh();
}

function renderDpaBuilder() {
    var el = document.getElementById('dpaRowsContainer');
    if (!el) return;
    var arr = state.dpa.rows || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada rincian rekening DPA. Klik "Tarik dari RPK Final" di atas.</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var sub = computeDpaRowAmount(r);
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Rekening #' + (i + 1) + '</span><div class="builder-actions">';
        html += '<button type="button" class="btn btn-xs btn-outline" style="width:auto;" onclick="autoDistributeDpaRowTw(' + i + ')" title="Bagi otomatis ke TW I–IV"><i class="fa-solid fa-wand-magic-sparkles"></i> Bagi TW</button>';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveDpaRow(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveDpaRow(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeDpaRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kode Rekening</label><input type="text" value="' + escapeHtml(r.kodeRekening) + '" oninput="state.dpa.rows[' + i + '].kodeRekening=this.value; triggerPreviewRefresh()"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Dana</label><input type="text" value="' + escapeHtml(r.sumberDana) + '" oninput="state.dpa.rows[' + i + '].sumberDana=this.value; triggerPreviewRefresh()"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Nama Akun / Objek Belanja</label><input type="text" value="' + escapeHtml(r.namaRekening) + '" oninput="state.dpa.rows[' + i + '].namaRekening=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Uraian Rincian Belanja (Dari RPK Final)</label><textarea rows="2" oninput="state.dpa.rows[' + i + '].uraianBelanja=this.value; triggerPreviewRefresh()">' + escapeHtml(r.uraianBelanja) + '</textarea></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Spesifikasi / Keterangan</label><input type="text" value="' + escapeHtml(r.spesifikasi) + '" oninput="state.dpa.rows[' + i + '].spesifikasi=this.value; triggerPreviewRefresh()"></div>';

        html += '<div class="rab-calc-grid">' +
            '<div><label style="font-size:0.66rem;font-weight:600;">Vol.</label><input type="number" min="0" step="any" value="' + (r.volume || 0) + '" oninput="updateDpaRowCalcField(' + i + ',\'volume\',this.value)"></div>' +
            '<div><label style="font-size:0.66rem;font-weight:600;">Satuan</label><input type="text" value="' + escapeHtml(r.satuan) + '" oninput="updateDpaRowCalcField(' + i + ',\'satuan\',this.value)"></div>' +
            '<div><label style="font-size:0.66rem;font-weight:600;">Frek.</label><input type="number" min="0" step="any" value="' + (r.frekuensi || 0) + '" oninput="updateDpaRowCalcField(' + i + ',\'frekuensi\',this.value)"></div>' +
            '<div><label style="font-size:0.66rem;font-weight:600;">Sat. Frek.</label><input type="text" value="' + escapeHtml(r.satuanFrek) + '" oninput="updateDpaRowCalcField(' + i + ',\'satuanFrek\',this.value)"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-top:5px; margin-bottom:4px;"><label>Harga Satuan (Rp)</label><input type="number" min="0" step="500" value="' + (r.hargaSatuan || 0) + '" oninput="updateDpaRowCalcField(' + i + ',\'hargaSatuan\',this.value)"></div>';

        html += '<div class="dpa-tw-grid">' +
            '<div><label>TW I (Rp)</label><input id="dpaTw1_' + i + '" type="number" min="0" step="500" value="' + (r.tw1 || 0) + '" oninput="updateDpaRowCalcField(' + i + ',\'tw1\',this.value)"></div>' +
            '<div><label>TW II (Rp)</label><input id="dpaTw2_' + i + '" type="number" min="0" step="500" value="' + (r.tw2 || 0) + '" oninput="updateDpaRowCalcField(' + i + ',\'tw2\',this.value)"></div>' +
            '<div><label>TW III (Rp)</label><input id="dpaTw3_' + i + '" type="number" min="0" step="500" value="' + (r.tw3 || 0) + '" oninput="updateDpaRowCalcField(' + i + ',\'tw3\',this.value)"></div>' +
            '<div><label>TW IV (Rp)</label><input id="dpaTw4_' + i + '" type="number" min="0" step="500" value="' + (r.tw4 || 0) + '" oninput="updateDpaRowCalcField(' + i + ',\'tw4\',this.value)"></div>' +
        '</div>';

        html += '<div class="rab-subtotal-bar"><span>Jumlah Belanja:</span><span id="dpaSub_' + i + '">' + formatRupiah(sub) + '</span></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// BUILDER MULTI-LAMPIRAN & TABEL DINAMIS (BERLAKU UNTUK KE-4 DOKUMEN)
// ==========================================================================

function getLampContainerId(docKey) {
    if (docKey === 'ruk') return 'rukLampiransContainer';
    if (docKey === 'rpkTahunan') return 'rpkTahunanLampiransContainer';
    if (docKey === 'rpkBulanan') return 'rpkBulananLampiransContainer';
    if (docKey === 'dpa') return 'dpaLampiransContainer';
    return '';
}

function addDocLampiran(docKey) {
    if (!state[docKey].lampirans) state[docKey].lampirans = [];
    state[docKey].lampirans.push({
        judul: 'LAMPIRAN TAMBAHAN ' + (state[docKey].lampirans.length + 1),
        intro: '', outro: '', orientation: 'portrait', tables: []
    });
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function removeDocLampiran(docKey, idx) {
    if (!confirm('Hapus Lampiran ini?')) return;
    state[docKey].lampirans.splice(idx, 1);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function moveDocLampiran(docKey, idx, delta) {
    var arr = state[docKey].lampirans;
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function setDocLampiranOrient(docKey, idx, val) {
    state[docKey].lampirans[idx].orientation = normalizeOrientation(val);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function addLampTable(docKey, lpIdx) {
    var lp = state[docKey].lampirans[lpIdx];
    if (!lp.tables) lp.tables = [];
    lp.tables.push({ judul: '', cols: ['No', 'Uraian', 'Target', 'Keterangan'], rows: [['1', '', '', '']] });
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function removeLampTable(docKey, lpIdx, tIdx) {
    state[docKey].lampirans[lpIdx].tables.splice(tIdx, 1);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function addLampTableCol(docKey, lpIdx, tIdx) {
    var tbl = state[docKey].lampirans[lpIdx].tables[tIdx];
    tbl.cols.push('Kolom ' + (tbl.cols.length + 1));
    for (var r = 0; r < tbl.rows.length; r++) tbl.rows[r].push('');
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function removeLampTableCol(docKey, lpIdx, tIdx, cIdx) {
    var tbl = state[docKey].lampirans[lpIdx].tables[tIdx];
    if (tbl.cols.length <= 1) return;
    tbl.cols.splice(cIdx, 1);
    for (var r = 0; r < tbl.rows.length; r++) tbl.rows[r].splice(cIdx, 1);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function addLampTableRow(docKey, lpIdx, tIdx) {
    var tbl = state[docKey].lampirans[lpIdx].tables[tIdx];
    tbl.rows.push(tbl.cols.map(function (_, i) { return i === 0 ? String(tbl.rows.length + 1) : ''; }));
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function removeLampTableRow(docKey, lpIdx, tIdx, rIdx) {
    state[docKey].lampirans[lpIdx].tables[tIdx].rows.splice(rIdx, 1);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh();
}

function renderDocLampiransBuilder(docKey) {
    var el = document.getElementById(getLampContainerId(docKey));
    if (!el) return;
    var lamps = (state[docKey] && state[docKey].lampirans) ? state[docKey].lampirans : [];
    if (lamps.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic; margin-bottom:6px;">Belum ada lampiran. Klik "+ Tambah Lampiran" bila diperlukan.</div>';
        return;
    }

    var html = '';
    for (var i = 0; i < lamps.length; i++) {
        var lp = lamps[i];
        var orient = normalizeOrientation(lp.orientation);
        var lbl = lamps.length === 1 ? 'LAMPIRAN' : ('LAMPIRAN ' + getRoman(i));
        html += '<div class="builder-item">';
        html += '<div class="builder-item-header"><span>' + lbl + '</span><div class="builder-actions">';
        html += '<select class="orient-select' + (orient === 'landscape' ? ' is-land' : '') + '" onchange="setDocLampiranOrient(\'' + docKey + '\',' + i + ',this.value)">' +
            '<option value="portrait"' + (orient === 'portrait' ? ' selected' : '') + '>Portrait</option>' +
            '<option value="landscape"' + (orient === 'landscape' ? ' selected' : '') + '>Landscape</option>' +
        '</select>';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveDocLampiran(\'' + docKey + '\',' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < lamps.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveDocLampiran(\'' + docKey + '\',' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeDocLampiran(\'' + docKey + '\',' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-group" style="margin-bottom:5px;"><label>Judul ' + lbl + ' (Rata Kiri)</label><input type="text" value="' + escapeHtml(lp.judul) + '" oninput="state.' + docKey + '.lampirans[' + i + '].judul=this.value; triggerPreviewRefresh()"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Narasi Pengantar Lampiran</label><textarea rows="2" oninput="state.' + docKey + '.lampirans[' + i + '].intro=this.value; triggerPreviewRefresh()">' + escapeHtml(lp.intro) + '</textarea></div>';

        var tbls = lp.tables || [];
        for (var t = 0; t < tbls.length; t++) {
            var tb = tbls[t];
            html += '<div class="tbl-builder-card">';
            html += '<div class="builder-item-header" style="margin-bottom:4px;"><span style="color:#0369a1;">Tabel #' + (t + 1) + '</span><div class="builder-actions">' +
                '<button type="button" class="btn btn-xs btn-primary" style="width:auto;" onclick="addLampTableCol(\'' + docKey + '\',' + i + ',' + t + ')">+ Kolom</button>' +
                '<button type="button" class="btn btn-xs btn-primary" style="width:auto;" onclick="addLampTableRow(\'' + docKey + '\',' + i + ',' + t + ')">+ Baris</button>' +
                '<button type="button" class="btn btn-xs btn-danger" onclick="removeLampTable(\'' + docKey + '\',' + i + ',' + t + ')"><i class="fa-solid fa-trash"></i></button>' +
            '</div></div>';
            html += '<input type="text" value="' + escapeHtml(tb.judul || '') + '" placeholder="Judul Tabel..." oninput="state.' + docKey + '.lampirans[' + i + '].tables[' + t + '].judul=this.value; triggerPreviewRefresh()">';
            html += '<div class="tbl-builder-scroll"><table class="tbl-editor-grid"><thead><tr>';
            for (var c = 0; c < tb.cols.length; c++) {
                html += '<th><div class="tbl-col-head-wrap"><input type="text" value="' + escapeHtml(tb.cols[c]) + '" oninput="state.' + docKey + '.lampirans[' + i + '].tables[' + t + '].cols[' + c + ']=this.value; triggerPreviewRefresh()">' +
                    '<button type="button" class="btn btn-xs btn-danger" onclick="removeLampTableCol(\'' + docKey + '\',' + i + ',' + t + ',' + c + ')"><i class="fa-solid fa-xmark"></i></button></div></th>';
            }
            html += '<th>Aksi</th></tr></thead><tbody>';
            for (var r = 0; r < tb.rows.length; r++) {
                html += '<tr>';
                for (var c2 = 0; c2 < tb.cols.length; c2++) {
                    var cv = (tb.rows[r] && tb.rows[r][c2] !== undefined) ? tb.rows[r][c2] : '';
                    html += '<td><input type="text" value="' + escapeHtml(cv) + '" oninput="state.' + docKey + '.lampirans[' + i + '].tables[' + t + '].rows[' + r + '][' + c2 + ']=this.value; triggerPreviewRefresh()"></td>';
                }
                html += '<td style="text-align:center;"><button type="button" class="btn btn-xs btn-danger" onclick="removeLampTableRow(\'' + docKey + '\',' + i + ',' + t + ',' + r + ')"><i class="fa-solid fa-trash"></i></button></td></tr>';
            }
            html += '</tbody></table></div></div>';
        }

        html += '<button type="button" class="btn btn-xs btn-outline" style="width:100%; margin-top:5px;" onclick="addLampTable(\'' + docKey + '\',' + i + ')"><i class="fa-solid fa-table"></i> + Tambah Tabel di ' + lbl + '</button>';
        html += '<div class="form-group" style="margin-top:5px; margin-bottom:0;"><label>Catatan Penutup Lampiran</label><textarea rows="2" oninput="state.' + docKey + '.lampirans[' + i + '].outro=this.value; triggerPreviewRefresh()">' + escapeHtml(lp.outro) + '</textarea></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}
