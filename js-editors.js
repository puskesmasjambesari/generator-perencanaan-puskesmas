// ==========================================================================
// RUK – RPK – Perubahan RPK Puskesmas Builder Pro v2.2 by Anwar Hidayat
// FILE 2/4: js-editors.js
// Berisi: Pengelola Form Sidebar 4 Dokumen (Tanpa Nomor Surat), Alur TQM
//         (>=2 Solusi/Akar Dominan, Reset Tarik 4W+2H -> RUK), Pembaca Excel
//         RAB/TOR & Cache Lintas Tab, serta 13 Titik Asisten AI Gemini 3.5
// ==========================================================================

var _previewDebounceTimer = null;

function triggerPreviewRefresh(anchorId) {
    if (anchorId) lastFocusAnchor = anchorId;
    updateFinancialDisplays();
    updatePipelineStatus();
    if (typeof updatePreview === 'function') {
        updatePreview(anchorId || lastFocusAnchor);
    }
}

function schedulePreviewUpdate(anchorId) {
    if (anchorId) lastFocusAnchor = anchorId;
    updateFinancialDisplays();
    updatePipelineStatus();
    if (_previewDebounceTimer) clearTimeout(_previewDebounceTimer);
    _previewDebounceTimer = setTimeout(function () {
        if (typeof updatePreview === 'function') {
            updatePreview(anchorId || lastFocusAnchor);
        }
    }, 180);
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
    var anchorMap = {
        ruk_umum: 'ruk-bab1',
        ruk_masalah: 'ruk-b2a',
        ruk_akar: 'ruk-b3a',
        ruk_solusi: 'ruk-b4a',
        ruk_matriks: 'ruk-b5a'
    };
    if (anchorMap[subtabId] && typeof focusPreviewAnchor === 'function') {
        focusPreviewAnchor(anchorMap[subtabId], true);
    }
}

function resetToMutuPreset() {
    if (!confirm('Muat ulang Preset Lengkap Masalah Mutu (PMKP / INM)? Seluruh isian RUK, RPK Tahunan, RPK Bulanan, dan Perubahan RPK saat ini akan dikembalikan ke preset.')) {
        return;
    }
    state = buildMutuPresetPackage();
    loadAllFormsFromState();
    triggerPreviewRefresh('anchor-kop');
}

function onGlobalYearChange() {
    schedulePreviewUpdate('anchor-kop');
}

// ==========================================================================
// UTILITAS FORM & SINKRONISASI STATE -> SIDEBAR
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
    var prb = state.perubahanRpk;

    // 1. RUK UMUM & BAB I
    setVal('rukJudul', ruk.judul);
    setVal('rukSubjudul', ruk.subjudul);
    setVal('rukTanggal', ruk.tanggal);
    setVal('rukPenyusun', ruk.penyusun);

    setChk('rukShowCover', ruk.showCover);
    setChk('rukShowKop', ruk.showKop);
    setChk('rukShowPengesahan', ruk.showPengesahan);
    setChk('rukShowDaftarIsi', ruk.showDaftarIsi);
    setChk('rukShowRingkasan', ruk.showRingkasan);
    setChk('rukShowTtdAkhir', ruk.showTtdAkhir);
    setChk('rukShowTtdDinkes', ruk.showTtdDinkes);
    setChk('rukBabNewPage', ruk.babNewPage);
    setChk('rukShowFooter', ruk.showFooter);

    setVal('rukLatarBelakang', ruk.pendahuluan.latarBelakang);
    setVal('rukTujuan', ruk.pendahuluan.tujuan);
    setVal('rukVisiRegulasi', ruk.pendahuluan.visiRegulasi);
    setVal('rukProfilSingkat', ruk.pendahuluan.profilSingkat);

    // 2. RUK MASALAH & USG
    setVal('rukOrientMasalah', normalizeOrientation(ruk.orientasi.masalah));
    setVal('rukUsgMethod', ruk.usg.method || 'usgf');
    setVal('rukUsgFormula', ruk.usg.formula || 'sum');
    setVal('rukOrientUsg', normalizeOrientation(ruk.orientasi.usg));

    // 3. RUK SMART, AKAR & VERIFIKASI
    setVal('rukRumusanMasalah', ruk.perumusan.rumusanMasalah);
    setVal('rukTemaPerbaikan', ruk.perumusan.temaPerbaikan);
    setVal('rukJudulPerbaikan', ruk.perumusan.judulPerbaikan);
    setVal('rukSmartS', ruk.perumusan.smart.s);
    setVal('rukSmartM', ruk.perumusan.smart.m);
    setVal('rukSmartA', ruk.perumusan.smart.a);
    setVal('rukSmartR', ruk.perumusan.smart.r);
    setVal('rukSmartT', ruk.perumusan.smart.t);
    setVal('rukSmartNarasi', ruk.perumusan.smartNarasi);

    setVal('rukAkarMethod', ruk.akar.method || 'fishbone');
    setVal('rukOrientAkar', normalizeOrientation(ruk.orientasi.akar));
    setVal('rukAkarHead', ruk.akar.head);
    setVal('rukTreeDampak', ruk.akar.treeDampak);
    updateAkarMethodUiLabels();

    setChk('rukVerifNeedTest', ruk.verifikasi.needTest);
    setVal('rukVerifMethod', ruk.verifikasi.method || 'lapangan');
    setVal('rukOrientVerif', normalizeOrientation(ruk.orientasi.verifikasi));
    setVal('rukKesimpulanAkar', ruk.verifikasi.kesimpulan);
    var wmRow = document.getElementById('wrapVerifMethodRow');
    if (wmRow) wmRow.style.display = ruk.verifikasi.needTest ? 'grid' : 'none';

    // 4. RUK SOLUSI & 4W+2H
    setVal('rukOrientSolusi', normalizeOrientation(ruk.orientasi.solusi));
    setVal('rukOrient4w2h', normalizeOrientation(ruk.orientasi.plan4w2h));

    // 5. RUK MATRIKS
    setVal('rukOrientMatrix', normalizeOrientation(ruk.orientasi.matriks));
    setVal('rukPenutup', ruk.penutup);

    // 6. RPK TAHUNAN
    setVal('rpkThnJudul', rpkt.judul);
    setVal('rpkThnSubjudul', rpkt.subjudul);
    setVal('rpkThnTanggal', rpkt.tanggal);
    setVal('rpkThnOrient', normalizeOrientation(rpkt.orientasi));
    setChk('rpkThnShowCover', rpkt.showCover);
    setChk('rpkThnShowKop', rpkt.showKop);
    setChk('rpkThnShowPengesahan', rpkt.showPengesahan);
    setChk('rpkThnShowDaftarIsi', rpkt.showDaftarIsi);
    setChk('rpkThnShowRekap', rpkt.showRekap);
    setChk('rpkThnShowTtdAkhir', rpkt.showTtdAkhir);
    setChk('rpkThnShowTtdDinkes', rpkt.showTtdDinkes);
    setChk('rpkThnShowFooter', rpkt.showFooter);
    setVal('rpkThnPengantar', rpkt.pengantar);

    // 7. RPK BULANAN (DEFAULT: all_filled)
    var selM = parseInt(rpkb.selectedMonth, 10);
    if (isNaN(selM) || selM < 0 || selM > 11) selM = 0;
    rpkb.selectedMonth = selM;
    setVal('rpkBlnSelectedMonth', String(selM));
    setVal('rpkBlnPrintScope', rpkb.printScope || 'all_filled');
    setVal('rpkBlnJudul', rpkb.judul);
    setVal('rpkBlnTanggal', rpkb.tanggal);
    setVal('rpkBlnOrient', normalizeOrientation(rpkb.orientasi));
    setChk('rpkBlnShowCover', rpkb.showCover);
    setChk('rpkBlnShowKop', rpkb.showKop);
    setChk('rpkBlnShowTtdAkhir', rpkb.showTtdAkhir);
    setChk('rpkBlnShowFooter', rpkb.showFooter);
    setVal('rpkBlnCatatanLokmin', (rpkb.monthlyNotes && rpkb.monthlyNotes[selM]) || '');

    // 8. PERUBAHAN RPK BULANAN
    var selPM = parseInt(prb.selectedMonth, 10);
    if (isNaN(selPM) || selPM < 0 || selPM > 11) selPM = selM;
    prb.selectedMonth = selPM;
    setVal('perubMonth', String(selPM));
    setVal('perubRevisiKe', prb.revisiKe || 'Revisi ke-1');
    setVal('perubJudul', prb.judul);
    setVal('perubTanggal', prb.tanggal);
    setVal('perubOrient', normalizeOrientation(prb.orientasi));
    setChk('perubShowCover', prb.showCover);
    setChk('perubShowKop', prb.showKop);
    setChk('perubShowRekapBiaya', prb.showRekapBiaya);
    setChk('perubShowTtdAkhir', prb.showTtdAkhir);
    setChk('perubShowTtdDinkes', prb.showTtdDinkes);
    setChk('perubShowFooter', prb.showFooter);
    setVal('perubDasar', prb.dasar);

    renderPotensialBuilder();
    renderIdentifikasiBuilder();
    renderUsgBuilder();
    updateRank1Banner();
    renderAkarBranchesBuilder();
    renderVerifikasiBuilder();
    renderSolusiBuilder();
    render4W2HBuilder();
    renderRukMatrixBuilder();
    renderRpkTahunanBuilder();
    renderRpkBulananBuilder();
    populatePerubahanSourceSelect();
    renderPerubahanBuilder();

    renderDocLampiransBuilder('ruk');
    renderDocLampiransBuilder('rpkTahunan');
    renderDocLampiransBuilder('rpkBulanan');
    renderDocLampiransBuilder('perubahanRpk');

    updateRefCacheLabels();
    updateFinancialDisplays();
    updatePipelineStatus();
}

function updateFinancialDisplays() {
    var rukTotal = 0;
    (state.ruk.matriks || []).forEach(function (r) { rukTotal += computeRowAmount(r); });
    setVal('rukGrandTotalDisplay', formatRupiah(rukTotal));

    var rpktTotal = 0;
    (state.rpkTahunan.rows || []).forEach(function (r) { rpktTotal += computeRowAmount(r); });
    setVal('rpkThnGrandTotalDisplay', formatRupiah(rpktTotal));

    var selM = state.rpkBulanan.selectedMonth || 0;
    var rpkbTotal = 0;
    ((state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[selM]) || []).forEach(function (r) {
        rpkbTotal += (parseFloat(r.biayaBulan) || 0);
    });
    setVal('rpkBlnGrandTotalDisplay', formatRupiah(rpkbTotal));

    var selPM = state.perubahanRpk.selectedMonth || 0;
    var pRows = (state.perubahanRpk.monthsData && state.perubahanRpk.monthsData[selPM]) ? state.perubahanRpk.monthsData[selPM] : [];
    var totSemula = 0, totMenjadi = 0;
    for (var i = 0; i < pRows.length; i++) {
        totSemula += (parseFloat(pRows[i].semulaBiaya) || 0);
        totMenjadi += (parseFloat(pRows[i].menjadiBiaya) || 0);
    }
    setVal('perubTotalSemulaDisplay', formatRupiah(totSemula));
    setVal('perubTotalMenjadiDisplay', formatRupiah(totMenjadi));
}

function updatePipelineStatus() {
    var rukRows = state.ruk.matriks || [];
    var rukFinalCnt = rukRows.filter(function (r) { return r.statusFinal === 'Disetujui Final'; }).length;
    var rpktCnt = (state.rpkTahunan.rows || []).length;

    var filledMonthsCnt = 0;
    for (var m = 0; m < 12; m++) {
        if (state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[m] && state.rpkBulanan.monthsData[m].length > 0) {
            filledMonthsCnt++;
        }
    }
    var selPM = state.perubahanRpk.selectedMonth || 0;
    var perubCnt = (state.perubahanRpk.monthsData && state.perubahanRpk.monthsData[selPM]) ? state.perubahanRpk.monthsData[selPM].length : 0;

    var s1 = document.getElementById('pipeStatRuk');
    var s2 = document.getElementById('pipeStatRpkThn');
    var s3 = document.getElementById('pipeStatRpkBln');
    var s4 = document.getElementById('pipeStatPerubahan');
    if (s1) s1.textContent = rukFinalCnt + ' / ' + rukRows.length + ' Keg.';
    if (s2) s2.textContent = rpktCnt + ' Keg.';
    if (s3) s3.textContent = filledMonthsCnt + ' Bln Terisi';
    if (s4) s4.textContent = perubCnt + ' (' + MONTH_SHORT[selPM] + ')';

    var items = document.querySelectorAll('#pipelineStatusBox .pipeline-item');
    var order = ['ruk', 'rpk_tahunan', 'rpk_bulanan', 'perubahan_rpk'];
    for (var idx = 0; idx < items.length; idx++) {
        items[idx].classList.toggle('is-active', order[idx] === currentDocMode);
    }
}

// ==========================================================================
// RUK SUB-TAB II: MASALAH POTENSIAL, IDENTIFIKASI & USG/USGF
// ==========================================================================

function addMasalahPotensial() {
    var idx = state.ruk.potensial.length;
    state.ruk.potensial.push({
        id: nextUid('mp'), sumber: SUMBER_MASALAH_OPTS[2], klaster: '', uraian: '',
        target: '', capaian: '', gap: '', masukIdentifikasi: true
    });
    renderPotensialBuilder();
    triggerPreviewRefresh('ruk-pot-' + idx);
}

function removeMasalahPotensial(idx) {
    state.ruk.potensial.splice(idx, 1);
    renderPotensialBuilder();
    triggerPreviewRefresh('ruk-b2a');
}

function moveMasalahPotensial(idx, delta) {
    var arr = state.ruk.potensial;
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderPotensialBuilder();
    triggerPreviewRefresh('ruk-pot-' + t);
}

function renderPotensialBuilder() {
    var el = document.getElementById('rukPotensialContainer');
    if (!el) return;
    var arr = state.ruk.potensial || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada daftar masalah potensial. Tambah manual atau gunakan AI di atas.</div>';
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
        var anc = 'ruk-pot-' + i;
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Potensial #' + (i + 1) + '</span><div class="builder-actions">';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveMasalahPotensial(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveMasalahPotensial(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeMasalahPotensial(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Data</label><select onchange="state.ruk.potensial[' + i + '].sumber=this.value; triggerPreviewRefresh(\'' + anc + '\')">' + optsHtml + '</select></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Klaster / Unit</label><input type="text" value="' + escapeHtml(r.klaster) + '" oninput="state.ruk.potensial[' + i + '].klaster=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Uraian Masalah Potensial</label><textarea rows="2" oninput="state.ruk.potensial[' + i + '].uraian=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.uraian) + '</textarea></div>';
        html += '<div class="form-row-3" style="margin-bottom:5px;">' +
            '<div><label style="font-size:0.67rem;font-weight:600;">Target</label><input type="text" value="' + escapeHtml(r.target) + '" oninput="state.ruk.potensial[' + i + '].target=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div><label style="font-size:0.67rem;font-weight:600;">Capaian</label><input type="text" value="' + escapeHtml(r.capaian) + '" oninput="state.ruk.potensial[' + i + '].capaian=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div><label style="font-size:0.67rem;font-weight:600;">Gap</label><input type="text" value="' + escapeHtml(r.gap) + '" oninput="state.ruk.potensial[' + i + '].gap=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<label class="check-option"><input type="checkbox"' + (r.masukIdentifikasi ? ' checked' : '') + ' onchange="state.ruk.potensial[' + i + '].masukIdentifikasi=this.checked; triggerPreviewRefresh(\'' + anc + '\')"><span>Masuk Tahap Identifikasi &amp; Prioritas USG/USGF</span></label>';
        html += '</div>';
    }
    el.innerHTML = html;
}

function syncIdentifikasiFromPotensial() {
    var selected = (state.ruk.potensial || []).filter(function (p) { return p.masukIdentifikasi && (p.uraian || '').trim(); });
    if (selected.length === 0) {
        alert('Tidak ada masalah potensial yang dicentang untuk masuk Identifikasi.');
        return;
    }
    if (!confirm('Tarik ' + selected.length + ' masalah potensial terpilih ke tabel Identifikasi Masalah?')) return;
    state.ruk.identifikasi = selected.map(function (p) {
        return {
            id: nextUid('im'), potensialId: p.id, sumber: p.sumber || '', klaster: p.klaster || '',
            masalah: p.uraian || '', target: p.target || '-', capaian: p.capaian || '-', gap: p.gap || '-',
            dampak: 'Berpotensi menurunkan mutu layanan, keselamatan pasien, atau capaian indikator standar'
        };
    });
    renderIdentifikasiBuilder();
    triggerPreviewRefresh('ruk-b2b');
}

function addIdentifikasiMasalah() {
    var idx = state.ruk.identifikasi.length;
    state.ruk.identifikasi.push({
        id: nextUid('im'), potensialId: '', sumber: 'Mutu / INM', klaster: '', masalah: '', target: '', capaian: '', gap: '', dampak: ''
    });
    renderIdentifikasiBuilder();
    triggerPreviewRefresh('ruk-ident-' + idx);
}

function removeIdentifikasiMasalah(idx) {
    state.ruk.identifikasi.splice(idx, 1);
    renderIdentifikasiBuilder();
    triggerPreviewRefresh('ruk-b2b');
}

function renderIdentifikasiBuilder() {
    var el = document.getElementById('rukIdentifikasiContainer');
    if (!el) return;
    var arr = state.ruk.identifikasi || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada identifikasi masalah. Klik "Tarik Potensial".</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var anc = 'ruk-ident-' + i;
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Identifikasi #' + (i + 1) + '</span><button type="button" class="btn btn-xs btn-danger" onclick="removeIdentifikasiMasalah(' + i + ')"><i class="fa-solid fa-trash"></i></button></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber</label><input type="text" value="' + escapeHtml(r.sumber) + '" oninput="state.ruk.identifikasi[' + i + '].sumber=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Klaster / Unit</label><input type="text" value="' + escapeHtml(r.klaster) + '" oninput="state.ruk.identifikasi[' + i + '].klaster=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Pernyataan Masalah Teridentifikasi</label><textarea rows="2" oninput="state.ruk.identifikasi[' + i + '].masalah=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.masalah) + '</textarea></div>';
        html += '<div class="form-row-3" style="margin-bottom:5px;">' +
            '<div><label style="font-size:0.67rem;font-weight:600;">Target</label><input type="text" value="' + escapeHtml(r.target) + '" oninput="state.ruk.identifikasi[' + i + '].target=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div><label style="font-size:0.67rem;font-weight:600;">Capaian</label><input type="text" value="' + escapeHtml(r.capaian) + '" oninput="state.ruk.identifikasi[' + i + '].capaian=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div><label style="font-size:0.67rem;font-weight:600;">Gap</label><input type="text" value="' + escapeHtml(r.gap) + '" oninput="state.ruk.identifikasi[' + i + '].gap=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:0;"><label>Dampak Jika Tidak Ditangani</label><input type="text" value="' + escapeHtml(r.dampak) + '" oninput="state.ruk.identifikasi[' + i + '].dampak=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

function setUsgMethod(val) {
    state.ruk.usg.method = (val === 'usg') ? 'usg' : 'usgf';
    renderUsgBuilder();
    updateRank1Banner();
    triggerPreviewRefresh('ruk-b2c');
}

function syncUsgFromIdentifikasi() {
    var src = state.ruk.identifikasi || [];
    if (src.length === 0) {
        alert('Daftar Identifikasi Masalah masih kosong.');
        return;
    }
    if (!confirm('Tarik ' + src.length + ' masalah dari Identifikasi ke Matriks Prioritas USG/USGF? Setelah ditarik, Anda dapat mengisi skor manual atau klik "AI Hitung USG/F".')) return;
    state.ruk.usg.rows = src.map(function (im) {
        return {
            id: nextUid('usg'), identId: im.id, klaster: im.klaster || '',
            masalah: (im.masalah || '') + (im.capaian && im.target ? ' (' + im.capaian + ' vs ' + im.target + ')' : ''),
            u: 4, s: 4, g: 4, f: 4, keterangan: im.dampak || ''
        };
    });
    renderUsgBuilder();
    updateRank1Banner();
    triggerPreviewRefresh('ruk-b2c');
}

function addUsgRow() {
    var idx = state.ruk.usg.rows.length;
    state.ruk.usg.rows.push({ id: nextUid('usg'), identId: '', klaster: '', masalah: '', u: 4, s: 4, g: 4, f: 4, keterangan: '' });
    renderUsgBuilder();
    updateRank1Banner();
    triggerPreviewRefresh('ruk-usg-' + idx);
}

function removeUsgRow(idx) {
    state.ruk.usg.rows.splice(idx, 1);
    renderUsgBuilder();
    updateRank1Banner();
    triggerPreviewRefresh('ruk-b2c');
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
    updateRank1Banner();
    triggerPreviewRefresh('ruk-usg-' + idx);
}

function renderUsgBuilder() {
    var el = document.getElementById('rukUsgContainer');
    if (!el) return;
    var usg = state.ruk.usg;
    var rows = usg.rows || [];
    var isUsgf = (usg.method === 'usgf');
    var meta = getUsgRankedMeta(usg);

    if (rows.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada baris pada matriks USG/USGF.</div>';
        return;
    }

    var html = '';
    for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var rk = meta.rankByIdx[i];
        var sc = meta.scoreByIdx[i];
        var anc = 'ruk-usg-' + i;
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header">' +
            '<span>Masalah #' + (i + 1) + '</span>' +
            '<div class="builder-actions">' +
                '<span id="usgPill_' + i + '" class="score-total-pill' + (rk === 1 ? ' is-top' : '') + '">Skor: ' + sc + ' | Rank #' + rk + '</span>' +
                '<button type="button" class="btn btn-xs btn-danger" onclick="removeUsgRow(' + i + ')"><i class="fa-solid fa-trash"></i></button>' +
            '</div></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Klaster / Unit</label><input type="text" value="' + escapeHtml(r.klaster) + '" oninput="state.ruk.usg.rows[' + i + '].klaster=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Uraian Masalah</label><textarea rows="2" oninput="state.ruk.usg.rows[' + i + '].masalah=this.value; updateRank1Banner(); schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.masalah) + '</textarea></div>';

        html += '<div class="' + (isUsgf ? 'score-grid-4' : 'form-row-3') + '">' +
            '<div class="score-box"><label>U (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.u) + '" oninput="updateUsgScoreField(' + i + ',\'u\',this.value)"></div>' +
            '<div class="score-box"><label>S (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.s) + '" oninput="updateUsgScoreField(' + i + ',\'s\',this.value)"></div>' +
            '<div class="score-box"><label>G (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.g) + '" oninput="updateUsgScoreField(' + i + ',\'g\',this.value)"></div>' +
            (isUsgf ? '<div class="score-box"><label>F (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.f) + '" oninput="updateUsgScoreField(' + i + ',\'f\',this.value)"></div>' : '') +
        '</div>';

        html += '<div class="form-group" style="margin-top:5px; margin-bottom:0;"><label>Justifikasi Skoring</label><input type="text" value="' + escapeHtml(r.keterangan) + '" oninput="state.ruk.usg.rows[' + i + '].keterangan=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// RUK SUB-TAB III: RANK #1 -> SMART -> 1 METODE AKAR (5 WHYS) -> VERIFIKASI
// ==========================================================================

function updateRank1Banner() {
    var el = document.getElementById('rukRank1Banner');
    if (!el) return;
    var meta = getUsgRankedMeta(state.ruk.usg);
    if (meta.topIdx < 0) {
        el.innerHTML = '<strong>Peringkat #1 belum tersedia.</strong> Isi Matriks USG/USGF di Sub-Tab II terlebih dahulu.';
        return;
    }
    var top = state.ruk.usg.rows[meta.topIdx];
    var mLbl = state.ruk.usg.method === 'usgf' ? 'USGF' : 'USG';
    el.innerHTML = '<strong><i class="fa-solid fa-crown"></i> Peringkat #1 ' + mLbl + ' (Skor ' + meta.scoreByIdx[meta.topIdx] + '):</strong> ' + escapeHtml(top.masalah);
}

function pullTopUsgToPerumusan() {
    var meta = getUsgRankedMeta(state.ruk.usg);
    if (meta.topIdx < 0) {
        alert('Matriks USG/USGF masih kosong.');
        return;
    }
    var top = state.ruk.usg.rows[meta.topIdx];
    var yrData = getBaseDataYear();
    state.ruk.perumusan.usgTopId = top.id;
    state.ruk.perumusan.rumusanMasalah =
        top.masalah + ' pada unit ' + (top.klaster || 'UPTD Puskesmas') + ' Tahun ' + yrData +
        ' (Peringkat #1 ' + (state.ruk.usg.method === 'usgf' ? 'USGF' : 'USG') + ' dengan skor ' + meta.scoreByIdx[meta.topIdx] + ').';
    state.ruk.akar.head = top.masalah.slice(0, 80);

    setVal('rukRumusanMasalah', state.ruk.perumusan.rumusanMasalah);
    setVal('rukAkarHead', state.ruk.akar.head);
    updateRank1Banner();
    triggerPreviewRefresh('ruk-b3a');
}

function updateAkarMethodUiLabels() {
    var m = state.ruk.akar.method || 'fishbone';
    var lbl = document.getElementById('lblAkarHead');
    var treeWrap = document.getElementById('wrapTreeDampak');
    if (m === 'fishbone') {
        if (lbl) lbl.textContent = 'Kepala Ikan (Akibat / Masalah Prioritas #1)';
        if (treeWrap) treeWrap.style.display = 'none';
    } else if (m === 'tree') {
        if (lbl) lbl.textContent = 'Masalah Inti / Batang Pohon (Prioritas #1)';
        if (treeWrap) treeWrap.style.display = 'block';
    } else {
        if (lbl) lbl.textContent = 'Kejadian / Masalah Inti RCA (Prioritas #1)';
        if (treeWrap) treeWrap.style.display = 'none';
    }
}

function setAkarMethod(val) {
    if (val !== 'fishbone' && val !== 'tree' && val !== 'rca') val = 'fishbone';
    state.ruk.akar.method = val;
    updateAkarMethodUiLabels();
    renderAkarBranchesBuilder();
    triggerPreviewRefresh('ruk-b3c');
}

function addAkarBranch() {
    var m = state.ruk.akar.method || 'fishbone';
    var defCat = (m === 'fishbone') ? 'Method' : (m === 'tree' ? 'Penyebab Langsung' : 'Faktor Kontributor');
    var code = assignAutoBranchCode(state.ruk.akar.branches, m, defCat);
    var idx = state.ruk.akar.branches.length;
    state.ruk.akar.branches.push({
        id: nextUid('br'), kode: code, kategori: defCat, faktor: '',
        w1: '', w2: '', w3: '', w4: '', w5: ''
    });
    renderAkarBranchesBuilder();
    triggerPreviewRefresh('ruk-akar-' + idx);
}

function removeAkarBranch(idx) {
    state.ruk.akar.branches.splice(idx, 1);
    renderAkarBranchesBuilder();
    triggerPreviewRefresh('ruk-b3c');
}

function updateAkarWhyInput(idx, field, val) {
    var br = state.ruk.akar.branches[idx];
    if (!br) return;
    br[field] = val;
    var deep = getBranchDeepestWhy(br);
    var prevEl = document.getElementById('duriPrev_' + idx);
    if (prevEl) {
        prevEl.innerHTML = '<strong>Duri Terkecil (Why ' + (deep.level || '-') + ' — Diduga Dominan [' + escapeHtml(br.kode) + ']):</strong> ' + escapeHtml(deep.text || 'Belum diisi');
    }
    schedulePreviewUpdate('ruk-akar-' + idx);
}

function renderAkarBranchesBuilder() {
    var el = document.getElementById('rukAkarBranchesContainer');
    if (!el) return;
    var m = state.ruk.akar.method || 'fishbone';
    var branches = state.ruk.akar.branches || [];
    if (branches.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada cabang analisis akar penyebab. Klik "+ Tambah Cabang Pendalaman 5 Whys" atau gunakan tombol AI.</div>';
        return;
    }

    var html = '';
    for (var i = 0; i < branches.length; i++) {
        var br = branches[i];
        var deep = getBranchDeepestWhy(br);
        var anc = 'ruk-akar-' + i;

        html += '<div class="akar-branch-card">';
        html += '<div class="builder-item-header">' +
            '<span><span class="status-chip is-code">' + escapeHtml(br.kode || ('A' + (i + 1))) + '</span> Cabang 5 Whys #' + (i + 1) + '</span>' +
            '<div class="builder-actions"><button type="button" class="btn btn-xs btn-danger" onclick="removeAkarBranch(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        if (m === 'fishbone') {
            var catOpts = FISHBONE_CATS.map(function (c) {
                return '<option value="' + c + '"' + (br.kategori === c ? ' selected' : '') + '>' + c + '</option>';
            }).join('');
            html += '<div class="form-row" style="margin-bottom:5px;">' +
                '<div class="form-group" style="margin-bottom:0;"><label>Kategori 5M+1E (Duri Besar)</label><select onchange="state.ruk.akar.branches[' + i + '].kategori=this.value; triggerPreviewRefresh(\'' + anc + '\')">' + catOpts + '</select></div>' +
                '<div class="form-group" style="margin-bottom:0;"><label>Kode Duri Terkecil</label><input type="text" value="' + escapeHtml(br.kode) + '" oninput="state.ruk.akar.branches[' + i + '].kode=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '</div>';
        } else {
            var lblKat = (m === 'tree') ? 'Penyebab Langsung (Cabang Akar)' : 'Faktor Kontributor (RCA)';
            html += '<div class="form-row" style="margin-bottom:5px;">' +
                '<div class="form-group" style="margin-bottom:0;"><label>' + lblKat + '</label><input type="text" value="' + escapeHtml(br.faktor || br.kategori || '') + '" oninput="state.ruk.akar.branches[' + i + '].faktor=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
                '<div class="form-group" style="margin-bottom:0;"><label>Kode Akar</label><input type="text" value="' + escapeHtml(br.kode) + '" oninput="state.ruk.akar.branches[' + i + '].kode=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '</div>';
        }

        for (var w = 1; w <= 5; w++) {
            var fld = 'w' + w;
            var isDeepest = (deep.level === w);
            html += '<div class="why-step-row">' +
                '<div class="why-step-lbl' + (isDeepest ? ' is-deepest' : '') + '">Why ' + w + '</div>' +
                '<input type="text" value="' + escapeHtml(br[fld] || '') + '" placeholder="Mengapa ke-' + w + (w === 1 ? ' (gejala cabang)...' : (w === 5 ? ' (duri terkecil / akar terdalam)...' : '...')) + '" oninput="updateAkarWhyInput(' + i + ',\'' + fld + '\',this.value)">' +
            '</div>';
        }

        html += '<div id="duriPrev_' + i + '" class="duri-terkecil-preview">' +
            '<strong>Duri Terkecil (Why ' + (deep.level || '-') + ' — Diduga Dominan [' + escapeHtml(br.kode) + ']):</strong> ' + escapeHtml(deep.text || 'Belum diisi') +
        '</div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// TAHAP 6: VERIFIKASI AKAR PENYEBAB DIDUGA DOMINAN

function setVerifNeedTest(checked) {
    state.ruk.verifikasi.needTest = !!checked;
    var wmRow = document.getElementById('wrapVerifMethodRow');
    if (wmRow) wmRow.style.display = state.ruk.verifikasi.needTest ? 'grid' : 'none';
    renderVerifikasiBuilder();
    triggerPreviewRefresh('ruk-b3d');
}

function setVerifMethod(val) {
    var m = (val === 'korelasi') ? 'korelasi' : 'lapangan';
    state.ruk.verifikasi.method = m;
    var opts = VERIF_KESIMPULAN_OPTS[m];
    var rows = state.ruk.verifikasi.rows || [];
    for (var i = 0; i < rows.length; i++) {
        rows[i].kesimpulan = rows[i].terbuktiDominan ? opts[0] : opts[1];
    }
    renderVerifikasiBuilder();
    triggerPreviewRefresh('ruk-b3d');
}

function syncVerifikasiFromAkar() {
    var branches = state.ruk.akar.branches || [];
    if (branches.length === 0) {
        alert('Belum ada cabang analisis akar penyebab di Tahap 5.');
        return;
    }
    var m = state.ruk.verifikasi.method || 'lapangan';
    var defPos = VERIF_KESIMPULAN_OPTS[m][0];

    var existingByBranch = {};
    (state.ruk.verifikasi.rows || []).forEach(function (vr) {
        if (vr.branchId) existingByBranch[vr.branchId] = vr;
    });

    state.ruk.verifikasi.rows = branches.map(function (br) {
        var deep = getBranchDeepestWhy(br);
        var prev = existingByBranch[br.id];
        return {
            id: prev ? prev.id : nextUid('vf'),
            branchId: br.id,
            kode: br.kode || '',
            kategori: (state.ruk.akar.method === 'fishbone') ? (br.kategori || 'Method') : (br.faktor || br.kategori || '-'),
            penyebabDiduga: deep.text || '(Belum diisi di Tahap 5)',
            kesimpulan: prev ? prev.kesimpulan : defPos,
            faktaGap: prev ? prev.faktaGap : '',
            terbuktiDominan: prev ? !!prev.terbuktiDominan : true
        };
    });

    renderVerifikasiBuilder();
    renderSolusiCoverageBox();
    triggerPreviewRefresh('ruk-b3d');
}

function onVerifKesimpulanChange(idx, val) {
    var r = state.ruk.verifikasi.rows[idx];
    if (!r) return;
    r.kesimpulan = val;
    r.terbuktiDominan = (val === 'Terbukti di Lapangan' || val === 'Ada Korelasi');
    renderVerifikasiBuilder();
    renderSolusiCoverageBox();
    triggerPreviewRefresh('ruk-verif-' + idx);
}

function renderVerifikasiBuilder() {
    var el = document.getElementById('rukVerifikasiContainer');
    if (!el) return;
    var vf = state.ruk.verifikasi;
    var rows = vf.rows || [];
    if (rows.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Klik "Tarik Duri Terkecil" untuk menarik otomatis ujung terdalam 5 Whys dari Tahap 5.</div>';
        return;
    }

    var m = vf.method || 'lapangan';
    var opts = VERIF_KESIMPULAN_OPTS[m] || VERIF_KESIMPULAN_OPTS.lapangan;
    var html = '';

    for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var anc = 'ruk-verif-' + i;
        var chipCls = r.terbuktiDominan ? 'is-final' : 'is-tunda';
        var chipTxt = r.terbuktiDominan ? 'Terpilih Dominan' : 'Tidak Dominan';

        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header">' +
            '<span><span class="status-chip is-code">' + escapeHtml(r.kode || ('#' + (i + 1))) + '</span> ' + escapeHtml(r.kategori) + '</span>' +
            '<span class="status-chip ' + chipCls + '">' + chipTxt + '</span></div>';

        html += '<div class="form-group" style="margin-bottom:5px;"><label>Penyebab Diduga Dominan (Duri Terkecil)</label>' +
            '<textarea rows="2" oninput="state.ruk.verifikasi.rows[' + i + '].penyebabDiduga=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.penyebabDiduga) + '</textarea></div>';

        if (vf.needTest) {
            var optHtml = opts.map(function (o) {
                return '<option value="' + o + '"' + (r.kesimpulan === o ? ' selected' : '') + '>' + o + '</option>';
            }).join('');
            html += '<div class="form-group" style="margin-bottom:5px;"><label>Kesimpulan ' + (m === 'korelasi' ? 'Uji Korelasi' : 'Uji Fakta Lapangan') + '</label>' +
                '<select onchange="onVerifKesimpulanChange(' + i + ',this.value)">' + optHtml + '</select></div>';
            html += '<div class="form-group" style="margin-bottom:0;"><label>Fakta Kejadian di Lapangan / Besaran Gap &amp; Kondisinya</label>' +
                '<textarea rows="2" placeholder="Ringkasan fakta lapangan, gap angka/persentase, atau kondisi nyatanya..." oninput="state.ruk.verifikasi.rows[' + i + '].faktaGap=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.faktaGap) + '</textarea></div>';
        } else {
            html += '<label class="check-option"><input type="checkbox"' + (r.terbuktiDominan ? ' checked' : '') + ' onchange="state.ruk.verifikasi.rows[' + i + '].terbuktiDominan=this.checked; renderVerifikasiBuilder(); renderSolusiCoverageBox(); triggerPreviewRefresh(\'' + anc + '\')"><span><strong>Tetapkan sebagai Akar Penyebab Dominan</strong> (Tanpa Uji Tambahan)</span></label>';
        }
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// RUK SUB-TAB IV: SOLUSI (>=2 PER AKAR DOMINAN) & RENCANA 4W + 2H
// ==========================================================================

function renderSolusiCoverageBox() {
    var el = document.getElementById('rukSolusiCoverageBox');
    if (!el) return;
    var cov = getSolusiCoverageSummary(state.ruk.verifikasi.rows, state.ruk.solusi);
    if (cov.length === 0) {
        el.innerHTML = '';
        return;
    }
    var html = '<div class="rank1-info-banner" style="background:#f8fafc; border-color:#cbd5e1; border-left-color:#2563eb; color:#0f172a; margin-bottom:7px;">' +
        '<div style="font-weight:700; margin-bottom:4px;">Status Cakupan Alternatif Solusi per Akar Dominan (Wajib &ge; 2 Alt. &amp; &ge; 1 Terpilih):</div>';
    for (var i = 0; i < cov.length; i++) {
        var c = cov[i];
        var cls = c.ok ? 'is-final' : (c.selectedCount === 0 ? 'is-tunda' : 'is-draft');
        var stText = c.ok
            ? (c.altCount + ' Alt, ' + c.selectedCount + ' Terpilih')
            : (c.altCount + ' Alt, ' + c.selectedCount + ' Terpilih (Lengkapi)');
        html += '<div style="display:flex; justify-content:space-between; align-items:center; gap:5px; margin-bottom:3px; flex-wrap:wrap;">' +
            '<span><span class="status-chip is-code">' + escapeHtml(c.kode) + '</span> ' + escapeHtml(c.penyebab.slice(0, 46)) + (c.penyebab.length > 46 ? '..' : '') + '</span>' +
            '<span style="display:inline-flex; gap:4px; align-items:center;">' +
                '<span class="status-chip ' + cls + '">' + stText + '</span>' +
                '<button type="button" class="btn btn-xs btn-outline" style="padding:1px 5px;" onclick="addSolusiForAkar(\'' + escapeHtml(c.verifId) + '\')">+ Alt</button>' +
            '</span></div>';
    }
    html += '</div>';
    el.innerHTML = html;
}

function addSolusiForAkar(verifId) {
    var vf = (state.ruk.verifikasi.rows || []).find(function (v) { return v.id === verifId; });
    if (!vf) return;
    var idx = state.ruk.solusi.length;
    state.ruk.solusi.push({
        id: nextUid('sol'), verifId: vf.id, kodeAkar: vf.kode || '', akarRef: vf.penyebabDiduga || '',
        alternatif: '', c: 4, a: 4, r: 4, l: 4, terpilih: false, alasan: ''
    });
    renderSolusiBuilder();
    triggerPreviewRefresh('ruk-sol-' + idx);
}

function syncSolusiFromDominan() {
    var doms = (state.ruk.verifikasi.rows || []).filter(function (r) { return r.terbuktiDominan; });
    if (doms.length === 0) {
        alert('Belum ada Akar Penyebab yang berstatus "Terpilih Dominan" di Tahap 6.');
        return;
    }
    if (!confirm('Tarik ' + doms.length + ' Akar Penyebab Terbukti Dominan dan siapkan masing-masing 2 slot alternatif solusi pembanding (1 Terpilih + 1 Pembanding)?\n\nAnda dapat mengisinya manual atau langsung klik "AI Solusi".')) return;

    var out = [];
    for (var i = 0; i < doms.length; i++) {
        var d = doms[i];
        out.push({
            id: nextUid('sol'), verifId: d.id, kodeAkar: d.kode || '', akarRef: d.penyebabDiduga || '',
            alternatif: 'Alternatif 1 (Prioritas) untuk mengatasi [' + (d.kode || '') + ']: ',
            c: 5, a: 4, r: 5, l: 5, terpilih: true, alasan: 'Solusi paling aplikatif dengan daya ungkit tinggi'
        });
        out.push({
            id: nextUid('sol'), verifId: d.id, kodeAkar: d.kode || '', akarRef: d.penyebabDiduga || '',
            alternatif: 'Alternatif 2 (Pembanding) untuk mengatasi [' + (d.kode || '') + ']: ',
            c: 3, a: 3, r: 3, l: 4, terpilih: false, alasan: 'Alternatif pembanding (memerlukan sumber daya/waktu lebih besar)'
        });
    }
    state.ruk.solusi = out;
    renderSolusiBuilder();
    triggerPreviewRefresh('ruk-b4a');
}

function addSolusiRow() {
    var idx = state.ruk.solusi.length;
    state.ruk.solusi.push({
        id: nextUid('sol'), verifId: '', kodeAkar: '', akarRef: '', alternatif: '',
        c: 4, a: 4, r: 4, l: 4, terpilih: false, alasan: ''
    });
    renderSolusiBuilder();
    triggerPreviewRefresh('ruk-sol-' + idx);
}

function removeSolusiRow(idx) {
    state.ruk.solusi.splice(idx, 1);
    renderSolusiBuilder();
    triggerPreviewRefresh('ruk-b4a');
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
    triggerPreviewRefresh('ruk-sol-' + idx);
}

function renderSolusiBuilder() {
    renderSolusiCoverageBox();
    var el = document.getElementById('rukSolusiContainer');
    if (!el) return;
    var arr = state.ruk.solusi || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada alternatif solusi. Klik "Tarik Akar Dominan" atau "AI Solusi".</div>';
        return;
    }
    var meta = getCarlRankedMeta(arr);
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var rk = meta.rankByIdx[i];
        var sc = meta.scoreByIdx[i];
        var anc = 'ruk-sol-' + i;
        html += '<div class="builder-item-white" style="' + (r.terpilih ? 'border-left:3px solid #10b981;' : '') + '">';
        html += '<div class="builder-item-header">' +
            '<span>Alt. #' + (i + 1) + (r.kodeAkar ? ' <span class="status-chip is-code">' + escapeHtml(r.kodeAkar) + '</span>' : '') +
            ' <span class="status-chip ' + (r.terpilih ? 'is-final' : 'is-draft') + '">' + (r.terpilih ? 'TERPILIH' : 'Pembanding') + '</span></span>' +
            '<div class="builder-actions">' +
                '<span id="carlPill_' + i + '" class="score-total-pill' + (rk === 1 ? ' is-top' : '') + '">CARL: ' + sc + ' | #' + rk + '</span>' +
                '<button type="button" class="btn btn-xs btn-danger" onclick="removeSolusiRow(' + i + ')"><i class="fa-solid fa-trash"></i></button>' +
            '</div></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kode Akar</label><input type="text" value="' + escapeHtml(r.kodeAkar) + '" oninput="state.ruk.solusi[' + i + '].kodeAkar=this.value; renderSolusiCoverageBox(); schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Akar Terbukti Dominan Acuan</label><input type="text" value="' + escapeHtml(r.akarRef) + '" oninput="state.ruk.solusi[' + i + '].akarRef=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Uraian Alternatif Solusi</label><textarea rows="2" oninput="state.ruk.solusi[' + i + '].alternatif=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.alternatif) + '</textarea></div>';
        html += '<div class="score-grid-4">' +
            '<div class="score-box"><label>C (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.c) + '" oninput="updateCarlField(' + i + ',\'c\',this.value)"></div>' +
            '<div class="score-box"><label>A (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.a) + '" oninput="updateCarlField(' + i + ',\'a\',this.value)"></div>' +
            '<div class="score-box"><label>R (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.r) + '" oninput="updateCarlField(' + i + ',\'r\',this.value)"></div>' +
            '<div class="score-box"><label>L (1–5)</label><input type="number" min="1" max="5" value="' + clampScore(r.l) + '" oninput="updateCarlField(' + i + ',\'l\',this.value)"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-top:5px; margin-bottom:5px;"><label>Alasan Penetapan / Pertimbangan</label><input type="text" value="' + escapeHtml(r.alasan) + '" oninput="state.ruk.solusi[' + i + '].alasan=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';
        html += '<label class="check-option"><input type="checkbox"' + (r.terpilih ? ' checked' : '') + ' onchange="state.ruk.solusi[' + i + '].terpilih=this.checked; renderSolusiBuilder(); triggerPreviewRefresh(\'' + anc + '\')"><span><strong>Tetapkan sebagai Solusi Terpilih</strong> (Naik ke Rencana 4W+2H)</span></label>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// TAHAP 8: RENCANA PERBAIKAN 4W + 2H

function sync4W2HFromSolusi() {
    var chosen = (state.ruk.solusi || []).filter(function (s) { return s.terpilih && (s.alternatif || '').trim(); });
    if (chosen.length === 0) {
        alert('Belum ada solusi yang dicentang "Tetapkan sebagai Solusi Terpilih".');
        return;
    }
    // Peringatan lembut jika ada akar dominan yang belum punya solusi terpilih
    var cov = getSolusiCoverageSummary(state.ruk.verifikasi.rows, state.ruk.solusi);
    var uncovered = cov.filter(function (c) { return c.selectedCount === 0; });
    if (uncovered.length > 0) {
        var codes = uncovered.map(function (u) { return u.kode; }).join(', ');
        if (!confirm('Perhatian: Akar penyebab dominan [' + codes + '] belum memiliki Solusi Terpilih.\nTetap lanjut menarik ' + chosen.length + ' solusi yang terpilih ke 4W+2H?')) return;
    } else {
        if (!confirm('Buat draf ' + chosen.length + ' baris rencana perbaikan 4W+2H dari seluruh Solusi Terpilih?')) return;
    }

    var yr = getPlanningYear();
    state.ruk.plan4w2h = chosen.map(function (s) {
        var isNon = /non[-\s]?anggaran|swadaya/i.test(s.alternatif);
        var isInt = /terintegrasi|lokmin/i.test(s.alternatif);
        var kat = isInt ? 'Terintegrasi' : (isNon ? 'Non-Anggaran' : 'Beranggaran');
        return {
            id: nextUid('p4'), solusiId: s.id, kodeAkar: s.kodeAkar || '',
            akarRef: s.akarRef || '', solusiRef: s.alternatif || '',
            what: s.alternatif || '', who: 'Ketua Tim Mutu / PJ Terkait',
            when: 'Januari–Desember ' + yr, where: 'UPTD Puskesmas Jambesari',
            how: 'Pelaksanaan terstruktur sesuai SOP dan evaluasi berkala siklus PDSA',
            howMuch: kat === 'Beranggaran' ? 'Rp 0 (Lengkapi di kolom estimasi biaya / Matriks RUK)' : ('Rp 0 (' + kat + ')'),
            estimasiBiaya: 0,
            sumberDana: kat === 'Beranggaran' ? 'BLUD' : kat,
            kategori: kat
        };
    });
    render4W2HBuilder();
    triggerPreviewRefresh('ruk-b4b');
}

function add4W2HRow() {
    var idx = state.ruk.plan4w2h.length;
    state.ruk.plan4w2h.push({
        id: nextUid('p4'), solusiId: '', kodeAkar: '', akarRef: '', solusiRef: '',
        what: '', who: '', when: '', where: '', how: '', howMuch: '',
        estimasiBiaya: 0, sumberDana: 'BLUD', kategori: 'Beranggaran'
    });
    render4W2HBuilder();
    triggerPreviewRefresh('ruk-4w2h-' + idx);
}

function remove4W2HRow(idx) {
    state.ruk.plan4w2h.splice(idx, 1);
    render4W2HBuilder();
    triggerPreviewRefresh('ruk-b4b');
}

function render4W2HBuilder() {
    var el = document.getElementById('ruk4W2HContainer');
    if (!el) return;
    var arr = state.ruk.plan4w2h || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada rencana perbaikan 4W+2H. Klik "Tarik Solusi" atau "AI 4W+2H".</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var anc = 'ruk-4w2h-' + i;
        var katOpts = KATEGORI_RUK_OPTS.map(function (k) {
            return '<option value="' + k + '"' + (r.kategori === k ? ' selected' : '') + '>' + k + '</option>';
        }).join('');
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>4W+2H #' + (i + 1) + (r.kodeAkar ? ' <span class="status-chip is-code">' + escapeHtml(r.kodeAkar) + '</span>' : '') + '</span>' +
            '<button type="button" class="btn btn-xs btn-danger" onclick="remove4W2HRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Akar Dominan Acuan (Why)</label><input type="text" value="' + escapeHtml(r.akarRef) + '" oninput="state.ruk.plan4w2h[' + i + '].akarRef=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Solusi Terpilih Acuan</label><input type="text" value="' + escapeHtml(r.solusiRef) + '" oninput="state.ruk.plan4w2h[' + i + '].solusiRef=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>1. What (Apa Kegiatan Perbaikannya)</label><textarea rows="2" oninput="state.ruk.plan4w2h[' + i + '].what=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.what) + '</textarea></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>2. Who (PJ &amp; Pelaksana)</label><input type="text" value="' + escapeHtml(r.who) + '" oninput="state.ruk.plan4w2h[' + i + '].who=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>3. When (Waktu &amp; Frekuensi)</label><input type="text" value="' + escapeHtml(r.when) + '" oninput="state.ruk.plan4w2h[' + i + '].when=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>4. Where (Lokasi Pelaksanaan)</label><input type="text" value="' + escapeHtml(r.where) + '" oninput="state.ruk.plan4w2h[' + i + '].where=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>5. How (Metode / Langkah Pelaksanaan)</label><textarea rows="2" oninput="state.ruk.plan4w2h[' + i + '].how=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.how) + '</textarea></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>6. How Much (Uraian Biaya)</label><input type="text" value="' + escapeHtml(r.howMuch) + '" oninput="state.ruk.plan4w2h[' + i + '].howMuch=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kategori RUK</label><select onchange="state.ruk.plan4w2h[' + i + '].kategori=this.value; triggerPreviewRefresh(\'' + anc + '\')">' + katOpts + '</select></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:0;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Estimasi Angka Biaya (Rp)</label><input type="number" min="0" step="500" value="' + (r.estimasiBiaya || 0) + '" oninput="state.ruk.plan4w2h[' + i + '].estimasiBiaya=parseFloat(this.value)||0; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Dana / Integrasi</label><input type="text" value="' + escapeHtml(r.sumberDana) + '" oninput="state.ruk.plan4w2h[' + i + '].sumberDana=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// PERBAIKAN: MERESET MATRIKS RUK AGAR BENAR-BENAR MENGIKUTI RENCANA 4W+2H DARI SOLUSI TERPILIH
function push4W2HToRukMatrix() {
    var src = state.ruk.plan4w2h || [];
    if (src.length === 0) {
        alert('Tabel Rencana 4W+2H masih kosong. Tarik Solusi Terpilih terlebih dahulu.');
        return;
    }
    if (!confirm('Matriks RUK akan DIRESET dan diisi ulang dengan ' + src.length + ' kegiatan sesuai Rencana 4W+2H (Solusi Terpilih) saat ini.\n(Kegiatan tambahan lain seperti RAB/TOR BOK dapat ditambahkan setelahnya di Tahap V). Lanjutkan?')) {
        return;
    }

    var yr = getPlanningYear();
    var klasterDef = (document.getElementById('cfgKlasterUtama') && document.getElementById('cfgKlasterUtama').value) || 'Program Perbaikan TQM';
    var smartDef = (state.ruk.perumusan && state.ruk.perumusan.smartNarasi) ? state.ruk.perumusan.smartNarasi : 'Tercapainya target Initial Goal SMART';

    state.ruk.matriks = src.map(function (p) {
        var isNon = (p.kategori && p.kategori !== 'Beranggaran');
        var est = isNon ? 0 : (parseFloat(p.estimasiBiaya) || 0);
        return {
            id: nextUid('ruk'),
            planId: p.id,
            asalKegiatan: 'Hasil TQM (4W+2H)',
            upaya: klasterDef,
            kegiatan: p.what || p.solusiRef || '',
            tujuan: 'Menyelesaikan akar penyebab [' + (p.kodeAkar || 'Dominan') + ']: ' + (p.akarRef || ''),
            sasaran: 'Seluruh unit/sasaran sesuai Target SMART',
            targetSasaran: '100% Sasaran Terjangkau',
            pj: p.who || 'PJ Terkait',
            kebutuhanSD: p.how || '',
            mitra: 'Lintas Klaster / Lintas Sektor Terkait',
            waktu: p.when || ('Jan–Des ' + yr),
            lokasi: p.where || 'UPTD Puskesmas Jambesari',
            months: [true,true,true,true,true,true,true,true,true,true,true,true],
            volume: 1,
            satuan: 'Paket',
            frekuensi: isNon ? 12 : 1,
            satuanFrek: isNon ? 'Bulan' : 'Tahun',
            hargaSatuan: est,
            sumberDana: isNon ? (p.sumberDana || p.kategori) : (p.sumberDana || 'BLUD'),
            kategoriAnggaran: p.kategori || 'Beranggaran',
            statusFinal: 'Disetujui Final',
            indikatorKinerja: smartDef
        };
    });

    // Ikut sinkronkan Lampiran 1 RUK agar langsung mengikuti hasil terbaru
    syncLampiranRukFromAnalysis(true);

    renderRukMatrixBuilder();
    setRukSubtab('ruk_matriks');
    triggerPreviewRefresh('ruk-b5a');
}

// ==========================================================================
// RUK SUB-TAB V: MATRIKS RUK, SINKRON LAMPIRAN & INTEGRASI KE RPK TAHUNAN
// ==========================================================================

function syncLampiranRukFromAnalysis(silent) {
    var synced = buildSyncedLampiranRuk(state.ruk, getPlanningYear(), getBaseDataYear());
    if (!state.ruk.lampirans || state.ruk.lampirans.length === 0) {
        state.ruk.lampirans = [synced];
    } else {
        state.ruk.lampirans[0] = synced;
    }
    renderDocLampiransBuilder('ruk');
    if (!silent) {
        triggerPreviewRefresh('ruk-lamp-0');
    }
}

function addRukMatrixRow() {
    var idx = state.ruk.matriks.length;
    state.ruk.matriks.push({
        id: nextUid('ruk'), planId: '', asalKegiatan: 'Tambahan Manual', upaya: 'Klaster / Program',
        kegiatan: '', tujuan: '', sasaran: '', targetSasaran: '', pj: '', kebutuhanSD: '', mitra: '',
        waktu: 'Jan–Des ' + getPlanningYear(), lokasi: 'UPTD Puskesmas Jambesari',
        months: [true,true,true,true,true,true,true,true,true,true,true,true],
        volume: 1, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Kali', hargaSatuan: 0,
        sumberDana: 'BOK', kategoriAnggaran: 'Beranggaran', statusFinal: 'Disetujui Final', indikatorKinerja: ''
    });
    renderRukMatrixBuilder();
    triggerPreviewRefresh('ruk-mat-' + idx);
}

function removeRukMatrixRow(idx) {
    state.ruk.matriks.splice(idx, 1);
    renderRukMatrixBuilder();
    triggerPreviewRefresh('ruk-b5a');
}

function moveRukMatrixRow(idx, delta) {
    var arr = state.ruk.matriks;
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderRukMatrixBuilder();
    triggerPreviewRefresh('ruk-mat-' + t);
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
    schedulePreviewUpdate('ruk-mat-' + idx);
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
    triggerPreviewRefresh('ruk-mat-' + rowIdx);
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
        var anc = 'ruk-mat-' + i;
        if (!Array.isArray(r.months) || r.months.length !== 12) {
            r.months = [true,true,true,true,true,true,true,true,true,true,true,true];
        }
        var chipCls = r.statusFinal === 'Disetujui Final' ? 'is-final' : (r.statusFinal === 'Ditunda' ? 'is-tunda' : 'is-draft');
        var asalLbl = r.asalKegiatan || (r.planId ? 'Hasil TQM (4W+2H)' : 'Tambahan');
        var katOpts = KATEGORI_RUK_OPTS.map(function (k) {
            return '<option value="' + k + '"' + (r.kategoriAnggaran === k ? ' selected' : '') + '>' + k + '</option>';
        }).join('');
        var stOpts = STATUS_RUK_OPTS.map(function (s) {
            return '<option value="' + s + '"' + (r.statusFinal === s ? ' selected' : '') + '>' + s + '</option>';
        }).join('');

        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header">' +
            '<span>Usulan #' + (i + 1) + ' <span class="status-chip is-code">' + escapeHtml(asalLbl) + '</span> <span class="status-chip ' + chipCls + '">' + escapeHtml(r.statusFinal) + '</span></span>' +
            '<div class="builder-actions">';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRukMatrixRow(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRukMatrixRow(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeRukMatrixRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Upaya / Klaster</label><input type="text" value="' + escapeHtml(r.upaya) + '" oninput="state.ruk.matriks[' + i + '].upaya=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Status Persetujuan Final</label><select onchange="state.ruk.matriks[' + i + '].statusFinal=this.value; renderRukMatrixBuilder(); triggerPreviewRefresh(\'' + anc + '\')">' + stOpts + '</select></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Kegiatan Usulan</label><textarea rows="2" oninput="state.ruk.matriks[' + i + '].kegiatan=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.kegiatan) + '</textarea></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Tujuan Kegiatan</label><input type="text" value="' + escapeHtml(r.tujuan) + '" oninput="state.ruk.matriks[' + i + '].tujuan=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sasaran</label><input type="text" value="' + escapeHtml(r.sasaran) + '" oninput="state.ruk.matriks[' + i + '].sasaran=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Target Sasaran</label><input type="text" value="' + escapeHtml(r.targetSasaran) + '" oninput="state.ruk.matriks[' + i + '].targetSasaran=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Penanggung Jawab</label><input type="text" value="' + escapeHtml(r.pj) + '" oninput="state.ruk.matriks[' + i + '].pj=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Lokasi Pelaksanaan</label><input type="text" value="' + escapeHtml(r.lokasi) + '" oninput="state.ruk.matriks[' + i + '].lokasi=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kebutuhan Sumber Daya</label><input type="text" value="' + escapeHtml(r.kebutuhanSD) + '" oninput="state.ruk.matriks[' + i + '].kebutuhanSD=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Mitra Kerja</label><input type="text" value="' + escapeHtml(r.mitra) + '" oninput="state.ruk.matriks[' + i + '].mitra=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kategori Pembiayaan</label><select onchange="state.ruk.matriks[' + i + '].kategoriAnggaran=this.value; renderRukMatrixBuilder(); triggerPreviewRefresh(\'' + anc + '\')">' + katOpts + '</select></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Dana / Integrasi</label><input type="text" value="' + escapeHtml(r.sumberDana) + '" oninput="state.ruk.matriks[' + i + '].sumberDana=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';

        if (r.kategoriAnggaran === 'Beranggaran') {
            html += '<div class="rab-calc-grid">' +
                '<div><label style="font-size:0.65rem;font-weight:600;">Vol.</label><input type="number" min="0" step="any" value="' + (r.volume || 0) + '" oninput="updateRukMatrixCalcField(' + i + ',\'volume\',this.value)"></div>' +
                '<div><label style="font-size:0.65rem;font-weight:600;">Satuan</label><input type="text" value="' + escapeHtml(r.satuan) + '" oninput="updateRukMatrixCalcField(' + i + ',\'satuan\',this.value)"></div>' +
                '<div><label style="font-size:0.65rem;font-weight:600;">Frek.</label><input type="number" min="0" step="any" value="' + (r.frekuensi || 0) + '" oninput="updateRukMatrixCalcField(' + i + ',\'frekuensi\',this.value)"></div>' +
                '<div><label style="font-size:0.65rem;font-weight:600;">Sat. Frek.</label><input type="text" value="' + escapeHtml(r.satuanFrek) + '" oninput="updateRukMatrixCalcField(' + i + ',\'satuanFrek\',this.value)"></div>' +
            '</div>';
            html += '<div class="form-group" style="margin-top:5px; margin-bottom:5px;"><label>Harga Satuan (Rp)</label><input type="number" min="0" step="500" value="' + (r.hargaSatuan || 0) + '" oninput="updateRukMatrixCalcField(' + i + ',\'hargaSatuan\',this.value)"></div>';
        }

        html += '<div class="form-group" style="margin-bottom:5px;"><label>Indikator Kinerja / Output</label><input type="text" value="' + escapeHtml(r.indikatorKinerja) + '" oninput="state.ruk.matriks[' + i + '].indikatorKinerja=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';

        html += '<label style="font-size:0.67rem;font-weight:600;color:#334155;">Rencana Bulan Pelaksanaan:</label>';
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
// SINKRONISASI PIPELINE: RUK FINAL -> RPK TAHUNAN -> RPK BULANAN -> PERUBAHAN
// ==========================================================================

function syncRukFinalToRpkTahunan() {
    var finals = (state.ruk.matriks || []).filter(function (r) { return r.statusFinal === 'Disetujui Final'; });
    if (finals.length === 0) {
        alert('Tidak ada kegiatan pada Matriks RUK yang berstatus "Disetujui Final".');
        return;
    }
    if (!confirm('Sinkronkan ' + finals.length + ' kegiatan berstatus "Disetujui Final" dari RUK ke RPK Tahunan?')) return;
    state.rpkTahunan.rows = buildDerivedRpkTahunanRows(state.ruk.matriks);
    renderRpkTahunanBuilder();
    if (typeof setDocMode === 'function') setDocMode('rpk_tahunan');
    triggerPreviewRefresh('rpkt-matriks');
}

function breakdownRpkTahunanToBulanan() {
    var src = state.rpkTahunan.rows || [];
    if (src.length === 0) {
        alert('Matriks RPK Tahunan masih kosong.');
        return;
    }
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    var yr = getPlanningYear();
    if (!confirm('Breakdown kegiatan RPK Tahunan untuk Bulan ' + MONTH_FULL[mIdx] + ' ' + yr + ' ke RPK Bulanan?')) return;
    var allDerived = buildDerivedRpkBulananData(src, yr);
    state.rpkBulanan.monthsData[mIdx] = allDerived.monthsData[mIdx];
    renderRpkBulananBuilder();
    populatePerubahanSourceSelect();
    if (typeof setDocMode === 'function') setDocMode('rpk_bulanan');
    triggerPreviewRefresh('rpkb-matriks');
}

function breakdownAllMonthsFromRpkTahunan(goToTab) {
    var src = state.rpkTahunan.rows || [];
    if (src.length === 0) {
        alert('Matriks RPK Tahunan masih kosong.');
        return;
    }
    var yr = getPlanningYear();
    if (!confirm('Breakdown otomatis seluruh 12 bulan (Januari–Desember ' + yr + ') dari RPK Tahunan ke RPK Bulanan?')) return;
    var allDerived = buildDerivedRpkBulananData(src, yr);
    state.rpkBulanan.monthsData = allDerived.monthsData;
    state.rpkBulanan.printScope = 'all_filled';
    setVal('rpkBlnPrintScope', 'all_filled');
    renderRpkBulananBuilder();
    populatePerubahanSourceSelect();
    if (goToTab && typeof setDocMode === 'function') setDocMode('rpk_bulanan');
    triggerPreviewRefresh('rpkb-matriks');
}

function openPerubahanForActiveMonth() {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    state.perubahanRpk.selectedMonth = mIdx;
    setVal('perubMonth', String(mIdx));
    populatePerubahanSourceSelect();
    renderPerubahanBuilder();
    if (typeof setDocMode === 'function') setDocMode('perubahan_rpk');
    triggerPreviewRefresh('perub-matriks');
}

// ==========================================================================
// BUILDER PANEL 2: RPK TAHUNAN
// ==========================================================================

function addRpkTahunanRow() {
    var idx = state.rpkTahunan.rows.length;
    state.rpkTahunan.rows.push({
        id: nextUid('rpkt'), rukId: '', upaya: '', kegiatan: '', tujuan: '', sasaran: '', targetSasaran: '',
        pj: '', volumeKegiatan: '', lokasi: '', jadwalText: 'Jan–Des',
        months: [true,true,true,true,true,true,true,true,true,true,true,true],
        volume: 1, satuan: 'Paket', frekuensi: 1, satuanFrek: 'Kali', hargaSatuan: 0, paguRuk: 0,
        sumberDana: 'BLUD', kategoriAnggaran: 'Beranggaran', output: ''
    });
    renderRpkTahunanBuilder();
    triggerPreviewRefresh('rpkt-row-' + idx);
}

function removeRpkTahunanRow(idx) {
    state.rpkTahunan.rows.splice(idx, 1);
    renderRpkTahunanBuilder();
    triggerPreviewRefresh('rpkt-matriks');
}

function moveRpkTahunanRow(idx, delta) {
    var arr = state.rpkTahunan.rows;
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderRpkTahunanBuilder();
    triggerPreviewRefresh('rpkt-row-' + t);
}

function updateRpkThnCalcField(idx, field, val) {
    var r = state.rpkTahunan.rows[idx];
    if (!r) return;
    if (field === 'volume' || field === 'frekuensi' || field === 'hargaSatuan') {
        r[field] = parseFloat(val) || 0;
    } else {
        r[field] = val;
    }
    r.volumeKegiatan = formatNumberID(r.volume) + ' ' + (r.satuan || 'Paket') + ' × ' + formatNumberID(r.frekuensi) + ' ' + (r.satuanFrek || 'Kali');
    var subEl = document.getElementById('rpkThnSub_' + idx);
    if (subEl) {
        subEl.textContent = r.kategoriAnggaran === 'Beranggaran'
            ? formatRupiah(computeRowAmount(r))
            : ('Rp 0 (' + r.kategoriAnggaran + ')');
    }
    schedulePreviewUpdate('rpkt-row-' + idx);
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
    triggerPreviewRefresh('rpkt-row-' + rowIdx);
}

function renderRpkTahunanBuilder() {
    var el = document.getElementById('rpkTahunanRowsContainer');
    if (!el) return;
    var arr = state.rpkTahunan.rows || [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada kegiatan RPK Tahunan. Klik "Tarik RUK Final" atau gunakan AI di atas.</div>';
        return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var anc = 'rpkt-row-' + i;
        var katOpts = KATEGORI_RUK_OPTS.map(function (k) {
            return '<option value="' + k + '"' + (r.kategoriAnggaran === k ? ' selected' : '') + '>' + k + '</option>';
        }).join('');
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>RPK Thn #' + (i + 1) + '</span><div class="builder-actions">';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRpkTahunanRow(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRpkTahunanRow(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeRpkTahunanRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Upaya / Klaster</label><input type="text" value="' + escapeHtml(r.upaya) + '" oninput="state.rpkTahunan.rows[' + i + '].upaya=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Penanggung Jawab</label><input type="text" value="' + escapeHtml(r.pj) + '" oninput="state.rpkTahunan.rows[' + i + '].pj=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Kegiatan RPK Tahunan</label><textarea rows="2" oninput="state.rpkTahunan.rows[' + i + '].kegiatan=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.kegiatan) + '</textarea></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Target Sasaran</label><input type="text" value="' + escapeHtml(r.targetSasaran) + '" oninput="state.rpkTahunan.rows[' + i + '].targetSasaran=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Lokasi</label><input type="text" value="' + escapeHtml(r.lokasi) + '" oninput="state.rpkTahunan.rows[' + i + '].lokasi=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Kategori</label><select onchange="state.rpkTahunan.rows[' + i + '].kategoriAnggaran=this.value; renderRpkTahunanBuilder(); triggerPreviewRefresh(\'' + anc + '\')">' + katOpts + '</select></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Dana</label><input type="text" value="' + escapeHtml(r.sumberDana) + '" oninput="state.rpkTahunan.rows[' + i + '].sumberDana=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';

        if (r.kategoriAnggaran === 'Beranggaran') {
            html += '<div class="rab-calc-grid">' +
                '<div><label style="font-size:0.65rem;font-weight:600;">Vol.</label><input type="number" min="0" step="any" value="' + (r.volume || 0) + '" oninput="updateRpkThnCalcField(' + i + ',\'volume\',this.value)"></div>' +
                '<div><label style="font-size:0.65rem;font-weight:600;">Satuan</label><input type="text" value="' + escapeHtml(r.satuan) + '" oninput="updateRpkThnCalcField(' + i + ',\'satuan\',this.value)"></div>' +
                '<div><label style="font-size:0.65rem;font-weight:600;">Frek.</label><input type="number" min="0" step="any" value="' + (r.frekuensi || 0) + '" oninput="updateRpkThnCalcField(' + i + ',\'frekuensi\',this.value)"></div>' +
                '<div><label style="font-size:0.65rem;font-weight:600;">Sat. Frek.</label><input type="text" value="' + escapeHtml(r.satuanFrek) + '" oninput="updateRpkThnCalcField(' + i + ',\'satuanFrek\',this.value)"></div>' +
            '</div>';
            html += '<div class="form-group" style="margin-top:5px; margin-bottom:5px;"><label>Harga Satuan Definitif (Rp)</label><input type="number" min="0" step="500" value="' + (r.hargaSatuan || 0) + '" oninput="updateRpkThnCalcField(' + i + ',\'hargaSatuan\',this.value)"></div>';
        }

        html += '<label style="font-size:0.67rem;font-weight:600;color:#334155;">Jadwal 12 Bulan (Dasar Breakdown RPK Bulanan):</label>';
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
// BUILDER PANEL 3: RPK BULANAN
// ==========================================================================

function onRpkBulanChange(val) {
    var mIdx = parseInt(val, 10);
    if (isNaN(mIdx) || mIdx < 0 || mIdx > 11) mIdx = 0;
    state.rpkBulanan.selectedMonth = mIdx;
    setVal('rpkBlnCatatanLokmin', (state.rpkBulanan.monthlyNotes && state.rpkBulanan.monthlyNotes[mIdx]) || '');
    renderRpkBulananBuilder();
    triggerPreviewRefresh('rpkb-month-' + mIdx);
}

function setActiveMonthNote(val) {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    if (!Array.isArray(state.rpkBulanan.monthlyNotes)) state.rpkBulanan.monthlyNotes = new Array(12).fill('');
    state.rpkBulanan.monthlyNotes[mIdx] = val;
    schedulePreviewUpdate('rpkb-note-' + mIdx);
}

function addRpkBulananRow() {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    if (!state.rpkBulanan.monthsData[mIdx]) state.rpkBulanan.monthsData[mIdx] = [];
    var idx = state.rpkBulanan.monthsData[mIdx].length;
    state.rpkBulanan.monthsData[mIdx].push({
        id: nextUid('rpkb'), rpkThnId: '', upaya: '', kegiatan: '', tujuan: '', sasaran: '', targetSasaran: '',
        pj: '', volumeBulan: '1 Kali', tanggalPelaksanaan: 'Minggu ke-2 ' + MONTH_FULL[mIdx] + ' ' + getPlanningYear(),
        lokasi: 'UPTD Puskesmas Jambesari', biayaBulan: 0, sumberDana: 'BLUD', output: ''
    });
    renderRpkBulananBuilder();
    populatePerubahanSourceSelect();
    triggerPreviewRefresh('rpkb-row-' + mIdx + '-' + idx);
}

function removeRpkBulananRow(idx) {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    state.rpkBulanan.monthsData[mIdx].splice(idx, 1);
    renderRpkBulananBuilder();
    populatePerubahanSourceSelect();
    triggerPreviewRefresh('rpkb-month-' + mIdx);
}

function moveRpkBulananRow(idx, delta) {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    var arr = state.rpkBulanan.monthsData[mIdx];
    var t = idx + delta;
    if (t < 0 || t >= arr.length) return;
    var tmp = arr[idx]; arr[idx] = arr[t]; arr[t] = tmp;
    renderRpkBulananBuilder();
    triggerPreviewRefresh('rpkb-row-' + mIdx + '-' + t);
}

function renderRpkBulananBuilder() {
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    var lbl = document.getElementById('lblRpkBlnList');
    if (lbl) lbl.innerHTML = '<i class="fa-solid fa-list-check"></i> Rincian Kegiatan Bulan ' + MONTH_FULL[mIdx];

    var el = document.getElementById('rpkBulananRowsContainer');
    if (!el) return;
    var arr = (state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[mIdx]) ? state.rpkBulanan.monthsData[mIdx] : [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada kegiatan terjadwal pada Bulan ' + MONTH_FULL[mIdx] + '. Klik "Breakdown", "AI Bulan Aktif", atau "+ Tambah".</div>';
        return;
    }

    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var anc = 'rpkb-row-' + mIdx + '-' + i;
        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header"><span>Keg. ' + MONTH_SHORT[mIdx] + ' #' + (i + 1) + '</span><div class="builder-actions">';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRpkBulananRow(' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < arr.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveRpkBulananRow(' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeRpkBulananRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-group" style="margin-bottom:5px;"><label>Kegiatan Operasional</label><textarea rows="2" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].kegiatan=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.kegiatan) + '</textarea></div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Hari / Tanggal / Minggu</label><input type="text" value="' + escapeHtml(r.tanggalPelaksanaan) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].tanggalPelaksanaan=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Lokasi Spesifik</label><input type="text" value="' + escapeHtml(r.lokasi) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].lokasi=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Volume Bulan Ini</label><input type="text" value="' + escapeHtml(r.volumeBulan) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].volumeBulan=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Pelaksana / PJ</label><input type="text" value="' + escapeHtml(r.pj) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].pj=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Biaya Bulan Ini (Rp)</label><input type="number" min="0" step="500" value="' + (r.biayaBulan || 0) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].biayaBulan=parseFloat(this.value)||0; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Sumber Dana</label><input type="text" value="' + escapeHtml(r.sumberDana) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].sumberDana=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:0;"><label>Target Output Bulanan</label><input type="text" value="' + escapeHtml(r.output) + '" oninput="state.rpkBulanan.monthsData[' + mIdx + '][' + i + '].output=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// BUILDER PANEL 4: PERUBAHAN RPK BULANAN (AUDIT TRAIL SEMULA VS MENJADI)
// ==========================================================================

function onPerubahanMonthChange(val) {
    var mIdx = parseInt(val, 10);
    if (isNaN(mIdx) || mIdx < 0 || mIdx > 11) mIdx = 0;
    state.perubahanRpk.selectedMonth = mIdx;
    populatePerubahanSourceSelect();
    renderPerubahanBuilder();
    triggerPreviewRefresh('perub-matriks');
}

function populatePerubahanSourceSelect() {
    var sel = document.getElementById('perubSourceActivitySelect');
    if (!sel) return;
    var mIdx = state.perubahanRpk.selectedMonth || 0;
    var srcRows = (state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[mIdx]) ? state.rpkBulanan.monthsData[mIdx] : [];
    if (srcRows.length === 0) {
        sel.innerHTML = '<option value="">-- Tidak ada kegiatan di RPK Bulan ' + MONTH_FULL[mIdx] + ' --</option>';
        return;
    }
    var html = '<option value="">-- Pilih kegiatan RPK Bulan ' + MONTH_FULL[mIdx] + ' yang mengalami perubahan --</option>';
    for (var i = 0; i < srcRows.length; i++) {
        var r = srcRows[i];
        html += '<option value="' + escapeHtml(r.id) + '">' + (i + 1) + '. ' + escapeHtml((r.kegiatan || '').slice(0, 75)) + ' (' + formatRupiah(r.biayaBulan || 0) + ')</option>';
    }
    sel.innerHTML = html;
}

function pullSelectedRpkToPerubahan() {
    var sel = document.getElementById('perubSourceActivitySelect');
    var srcId = sel ? sel.value : '';
    var mIdx = state.perubahanRpk.selectedMonth || 0;
    var srcRows = (state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[mIdx]) ? state.rpkBulanan.monthsData[mIdx] : [];
    var found = null;
    for (var i = 0; i < srcRows.length; i++) {
        if (srcRows[i].id === srcId) { found = srcRows[i]; break; }
    }
    if (!found) {
        alert('Pilih terlebih dahulu kegiatan dari dropdown RPK Bulan ' + MONTH_FULL[mIdx] + '.');
        return;
    }
    if (!state.perubahanRpk.monthsData[mIdx]) state.perubahanRpk.monthsData[mIdx] = [];
    var idx = state.perubahanRpk.monthsData[mIdx].length;
    state.perubahanRpk.monthsData[mIdx].push({
        id: nextUid('prb'), sourceRpkId: found.id, isIncidental: false,
        upaya: found.upaya || '', kegiatan: found.kegiatan || '', jenisPerubahan: 'Pergeseran Jadwal',
        semulaJadwal: found.tanggalPelaksanaan || '-', semulaLokasi: found.lokasi || '-',
        semulaVolume: found.volumeBulan || '-', semulaBiaya: parseFloat(found.biayaBulan) || 0,
        menjadiJadwal: found.tanggalPelaksanaan || '-', menjadiLokasi: found.lokasi || '-',
        menjadiVolume: found.volumeBulan || '-', menjadiBiaya: parseFloat(found.biayaBulan) || 0,
        alasanPerubahan: '', dampakTarget: '', tindakLanjut: ''
    });
    renderPerubahanBuilder();
    triggerPreviewRefresh('perub-row-' + idx);
}

function addIncidentalPerubahanRow() {
    var mIdx = state.perubahanRpk.selectedMonth || 0;
    if (!state.perubahanRpk.monthsData[mIdx]) state.perubahanRpk.monthsData[mIdx] = [];
    var idx = state.perubahanRpk.monthsData[mIdx].length;
    state.perubahanRpk.monthsData[mIdx].push({
        id: nextUid('prb'), sourceRpkId: '', isIncidental: true,
        upaya: 'Kegiatan Insidentil / Respon Cepat', kegiatan: '', jenisPerubahan: 'Kegiatan Baru Insidentil',
        semulaJadwal: 'Tidak terjadwal di RPK Awal', semulaLokasi: '-', semulaVolume: '-', semulaBiaya: 0,
        menjadiJadwal: 'Minggu ke-3 ' + MONTH_FULL[mIdx] + ' ' + getPlanningYear(),
        menjadiLokasi: 'Wilayah Kerja Puskesmas', menjadiVolume: '1 Kegiatan', menjadiBiaya: 0,
        alasanPerubahan: '', dampakTarget: '', tindakLanjut: ''
    });
    renderPerubahanBuilder();
    triggerPreviewRefresh('perub-row-' + idx);
}

function removePerubahanRow(idx) {
    var mIdx = state.perubahanRpk.selectedMonth || 0;
    state.perubahanRpk.monthsData[mIdx].splice(idx, 1);
    renderPerubahanBuilder();
    triggerPreviewRefresh('perub-matriks');
}

function renderPerubahanBuilder() {
    var el = document.getElementById('perubRowsContainer');
    if (!el) return;
    var mIdx = state.perubahanRpk.selectedMonth || 0;
    var arr = (state.perubahanRpk.monthsData && state.perubahanRpk.monthsData[mIdx]) ? state.perubahanRpk.monthsData[mIdx] : [];
    if (arr.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic;">Belum ada catatan perubahan untuk Bulan ' + MONTH_FULL[mIdx] + '.</div>';
        return;
    }

    var html = '';
    for (var i = 0; i < arr.length; i++) {
        var r = arr[i];
        var anc = 'perub-row-' + i;
        var jenisOpts = JENIS_PERUBAHAN_OPTS.map(function (j) {
            return '<option value="' + j + '"' + (r.jenisPerubahan === j ? ' selected' : '') + '>' + j + '</option>';
        }).join('');

        html += '<div class="builder-item-white">';
        html += '<div class="builder-item-header">' +
            '<span>Perubahan #' + (i + 1) + (r.isIncidental ? ' <span class="status-chip is-draft">Insidentil Baru</span>' : ' <span class="status-chip is-final">Dari RPK Bulanan</span>') + '</span>' +
            '<button type="button" class="btn btn-xs btn-danger" onclick="removePerubahanRow(' + i + ')"><i class="fa-solid fa-trash"></i></button></div>';

        html += '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group" style="margin-bottom:0;"><label>Jenis Perubahan</label><select onchange="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].jenisPerubahan=this.value; triggerPreviewRefresh(\'' + anc + '\')">' + jenisOpts + '</select></div>' +
            '<div class="form-group" style="margin-bottom:0;"><label>Upaya / Klaster</label><input type="text" value="' + escapeHtml(r.upaya) + '" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].upaya=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
        '</div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Nama Kegiatan</label><textarea rows="2" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].kegiatan=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.kegiatan) + '</textarea></div>';

        html += '<div class="perub-semula-box">' +
            '<strong>Rencana SEMULA (Arsip RPK Bulanan):</strong><br>' +
            'Jadwal: ' + escapeHtml(r.semulaJadwal) + ' &bull; Lokasi: ' + escapeHtml(r.semulaLokasi) + '<br>' +
            'Volume: ' + escapeHtml(r.semulaVolume) + ' &bull; Biaya: <strong>' + formatRupiah(r.semulaBiaya || 0) + '</strong>' +
        '</div>';

        html += '<div class="perub-menjadi-box">' +
            '<label style="font-size:0.71rem;font-weight:700;color:#166534;margin-bottom:4px;display:block;">Rencana MENJADI (Setelah Perubahan):</label>' +
            '<div class="form-row" style="margin-bottom:4px;">' +
                '<div><label style="font-size:0.67rem;font-weight:600;">Jadwal Menjadi</label><input type="text" value="' + escapeHtml(r.menjadiJadwal) + '" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].menjadiJadwal=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
                '<div><label style="font-size:0.67rem;font-weight:600;">Lokasi Menjadi</label><input type="text" value="' + escapeHtml(r.menjadiLokasi) + '" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].menjadiLokasi=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '</div>' +
            '<div class="form-row">' +
                '<div><label style="font-size:0.67rem;font-weight:600;">Volume / Sasaran Menjadi</label><input type="text" value="' + escapeHtml(r.menjadiVolume) + '" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].menjadiVolume=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
                '<div><label style="font-size:0.67rem;font-weight:600;">Biaya Menjadi (Rp)</label><input type="number" min="0" step="500" value="' + (r.menjadiBiaya || 0) + '" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].menjadiBiaya=parseFloat(this.value)||0; schedulePreviewUpdate(\'' + anc + '\')"></div>' +
            '</div>' +
        '</div>';

        html += '<div class="form-group" style="margin-bottom:5px;"><label>Alasan / Kejadian Faktual Penyebab Perubahan</label><textarea rows="2" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].alasanPerubahan=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.alasanPerubahan) + '</textarea></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Dampak terhadap Target Bulanan / Tahunan</label><textarea rows="2" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].dampakTarget=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.dampakTarget) + '</textarea></div>';
        html += '<div class="form-group" style="margin-bottom:0;"><label>Tindak Lanjut Pengendalian / Kompensasi</label><textarea rows="2" oninput="state.perubahanRpk.monthsData[' + mIdx + '][' + i + '].tindakLanjut=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(r.tindakLanjut) + '</textarea></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// BUILDER MULTI-LAMPIRAN & TABEL DINAMIS (4 DOKUMEN)
// ==========================================================================

function getLampContainerId(docKey) {
    if (docKey === 'ruk') return 'rukLampiransContainer';
    if (docKey === 'rpkTahunan') return 'rpkTahunanLampiransContainer';
    if (docKey === 'rpkBulanan') return 'rpkBulananLampiransContainer';
    if (docKey === 'perubahanRpk') return 'perubLampiransContainer';
    return '';
}

function getLampAnchorPrefix(docKey) {
    if (docKey === 'ruk') return 'ruk-lamp';
    if (docKey === 'rpkTahunan') return 'rpkt-lamp';
    if (docKey === 'rpkBulanan') return 'rpkb-lamp';
    return 'perub-lamp';
}

function addDocLampiran(docKey) {
    if (!state[docKey].lampirans) state[docKey].lampirans = [];
    var idx = state[docKey].lampirans.length;
    state[docKey].lampirans.push({
        judul: 'LAMPIRAN TAMBAHAN ' + (idx + 1),
        intro: '', outro: '', orientation: 'portrait', tables: []
    });
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + idx);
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
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + t);
}

function setDocLampiranOrient(docKey, idx, val) {
    state[docKey].lampirans[idx].orientation = normalizeOrientation(val);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + idx);
}

function addLampTable(docKey, lpIdx) {
    var lp = state[docKey].lampirans[lpIdx];
    if (!lp.tables) lp.tables = [];
    lp.tables.push({ judul: '', cols: ['No', 'Uraian', 'Target', 'Keterangan'], rows: [['1', '', '', '']] });
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + lpIdx);
}

function removeLampTable(docKey, lpIdx, tIdx) {
    state[docKey].lampirans[lpIdx].tables.splice(tIdx, 1);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + lpIdx);
}

function addLampTableCol(docKey, lpIdx, tIdx) {
    var tbl = state[docKey].lampirans[lpIdx].tables[tIdx];
    tbl.cols.push('Kolom ' + (tbl.cols.length + 1));
    for (var r = 0; r < tbl.rows.length; r++) tbl.rows[r].push('');
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + lpIdx);
}

function removeLampTableCol(docKey, lpIdx, tIdx, cIdx) {
    var tbl = state[docKey].lampirans[lpIdx].tables[tIdx];
    if (tbl.cols.length <= 1) return;
    tbl.cols.splice(cIdx, 1);
    for (var r = 0; r < tbl.rows.length; r++) tbl.rows[r].splice(cIdx, 1);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + lpIdx);
}

function addLampTableRow(docKey, lpIdx, tIdx) {
    var tbl = state[docKey].lampirans[lpIdx].tables[tIdx];
    tbl.rows.push(tbl.cols.map(function (_, i) { return i === 0 ? String(tbl.rows.length + 1) : ''; }));
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + lpIdx);
}

function removeLampTableRow(docKey, lpIdx, tIdx, rIdx) {
    state[docKey].lampirans[lpIdx].tables[tIdx].rows.splice(rIdx, 1);
    renderDocLampiransBuilder(docKey);
    triggerPreviewRefresh(getLampAnchorPrefix(docKey) + '-' + lpIdx);
}

function renderDocLampiransBuilder(docKey) {
    var el = document.getElementById(getLampContainerId(docKey));
    if (!el) return;
    var lamps = (state[docKey] && state[docKey].lampirans) ? state[docKey].lampirans : [];
    if (lamps.length === 0) {
        el.innerHTML = '<div class="help-text" style="font-style:italic; margin-bottom:6px;">Belum ada lampiran. Klik "+ Tambah" bila diperlukan.</div>';
        return;
    }

    var pfx = getLampAnchorPrefix(docKey);
    var html = '';
    for (var i = 0; i < lamps.length; i++) {
        var lp = lamps[i];
        var orient = normalizeOrientation(lp.orientation);
        var lbl = lamps.length === 1 ? 'LAMPIRAN' : ('LAMPIRAN ' + getRoman(i));
        var anc = pfx + '-' + i;
        html += '<div class="builder-item">';
        html += '<div class="builder-item-header"><span>' + lbl + '</span><div class="builder-actions">';
        html += '<select class="orient-select' + (orient === 'landscape' ? ' is-land' : '') + '" onchange="setDocLampiranOrient(\'' + docKey + '\',' + i + ',this.value)">' +
            '<option value="portrait"' + (orient === 'portrait' ? ' selected' : '') + '>Portrait</option>' +
            '<option value="landscape"' + (orient === 'landscape' ? ' selected' : '') + '>Landscape</option>' +
        '</select>';
        if (i > 0) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveDocLampiran(\'' + docKey + '\',' + i + ',-1)"><i class="fa-solid fa-arrow-up"></i></button>';
        if (i < lamps.length - 1) html += '<button type="button" class="btn btn-xs btn-ghost" onclick="moveDocLampiran(\'' + docKey + '\',' + i + ',1)"><i class="fa-solid fa-arrow-down"></i></button>';
        html += '<button type="button" class="btn btn-xs btn-danger" onclick="removeDocLampiran(\'' + docKey + '\',' + i + ')"><i class="fa-solid fa-trash"></i></button></div></div>';

        html += '<div class="form-group" style="margin-bottom:5px;"><label>Judul ' + lbl + ' (Rata Kiri)</label><input type="text" value="' + escapeHtml(lp.judul) + '" oninput="state.' + docKey + '.lampirans[' + i + '].judul=this.value; schedulePreviewUpdate(\'' + anc + '\')"></div>';
        html += '<div class="form-group" style="margin-bottom:5px;"><label>Narasi Pengantar Lampiran</label><textarea rows="2" oninput="state.' + docKey + '.lampirans[' + i + '].intro=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(lp.intro) + '</textarea></div>';

        var tbls = lp.tables || [];
        for (var t = 0; t < tbls.length; t++) {
            var tb = tbls[t];
            html += '<div class="tbl-builder-card">';
            html += '<div class="builder-item-header" style="margin-bottom:4px;"><span style="color:#0369a1;">Tabel #' + (t + 1) + '</span><div class="builder-actions">' +
                '<button type="button" class="btn btn-xs btn-primary" style="width:auto;" onclick="addLampTableCol(\'' + docKey + '\',' + i + ',' + t + ')">+ Kolom</button>' +
                '<button type="button" class="btn btn-xs btn-primary" style="width:auto;" onclick="addLampTableRow(\'' + docKey + '\',' + i + ',' + t + ')">+ Baris</button>' +
                '<button type="button" class="btn btn-xs btn-danger" onclick="removeLampTable(\'' + docKey + '\',' + i + ',' + t + ')"><i class="fa-solid fa-trash"></i></button>' +
            '</div></div>';
            html += '<input type="text" value="' + escapeHtml(tb.judul || '') + '" placeholder="Judul Tabel..." oninput="state.' + docKey + '.lampirans[' + i + '].tables[' + t + '].judul=this.value; schedulePreviewUpdate(\'' + anc + '\')">';
            html += '<div class="tbl-builder-scroll"><table class="tbl-editor-grid"><thead><tr>';
            for (var c = 0; c < tb.cols.length; c++) {
                html += '<th><div class="tbl-col-head-wrap"><input type="text" value="' + escapeHtml(tb.cols[c]) + '" oninput="state.' + docKey + '.lampirans[' + i + '].tables[' + t + '].cols[' + c + ']=this.value; schedulePreviewUpdate(\'' + anc + '\')">' +
                    '<button type="button" class="btn btn-xs btn-danger" onclick="removeLampTableCol(\'' + docKey + '\',' + i + ',' + t + ',' + c + ')"><i class="fa-solid fa-xmark"></i></button></div></th>';
            }
            html += '<th>Aksi</th></tr></thead><tbody>';
            for (var r = 0; r < tb.rows.length; r++) {
                html += '<tr>';
                for (var c2 = 0; c2 < tb.cols.length; c2++) {
                    var cv = (tb.rows[r] && tb.rows[r][c2] !== undefined) ? tb.rows[r][c2] : '';
                    html += '<td><input type="text" value="' + escapeHtml(cv) + '" oninput="state.' + docKey + '.lampirans[' + i + '].tables[' + t + '].rows[' + r + '][' + c2 + ']=this.value; schedulePreviewUpdate(\'' + anc + '\')"></td>';
                }
                html += '<td style="text-align:center;"><button type="button" class="btn btn-xs btn-danger" onclick="removeLampTableRow(\'' + docKey + '\',' + i + ',' + t + ',' + r + ')"><i class="fa-solid fa-trash"></i></button></td></tr>';
            }
            html += '</tbody></table></div></div>';
        }

        html += '<button type="button" class="btn btn-xs btn-outline" style="width:100%; margin-top:5px;" onclick="addLampTable(\'' + docKey + '\',' + i + ')"><i class="fa-solid fa-table"></i> + Tambah Tabel di ' + lbl + '</button>';
        html += '<div class="form-group" style="margin-top:5px; margin-bottom:0;"><label>Catatan Penutup Lampiran</label><textarea rows="2" oninput="state.' + docKey + '.lampirans[' + i + '].outro=this.value; schedulePreviewUpdate(\'' + anc + '\')">' + escapeHtml(lp.outro) + '</textarea></div>';
        html += '</div>';
    }
    el.innerHTML = html;
}

// ==========================================================================
// INTEGRASI ASISTEN AI GEMINI 3.5 VIA CLOUDFLARE WORKERS (13 TITIK)
// ==========================================================================

var AI_STORAGE_URL_KEY = 'pusk_tqm_worker_url_v2';
var AI_STORAGE_TOKEN_KEY = 'pusk_tqm_worker_token_v2';
var DEFAULT_WORKER_URL = 'https://puskesmas-tqm-ai.sip-puskesmas-jambesari.workers.dev';
var DEFAULT_WORKER_TOKEN = 'Jambesari2027!';
var MAX_AI_FILE_BYTES = 4 * 1024 * 1024; // 4 MB tegas per file
var _aiToastTimer = null;

// Pembersih URL agar tidak pernah rusak jika sempat tersimpan format markdown [url](url)
function sanitizeWorkerUrl(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    var mdMatch = s.match(/\((https?:\/\/[^)\s]+)\)/i);
    if (mdMatch && mdMatch[1]) s = mdMatch[1];
    s = s.replace(/^\[|\]$/g, '').trim();
    return s;
}

function showAiToast(message, mode, autoHideMs) {
    var box = document.getElementById('aiToast');
    var icon = document.getElementById('aiToastIcon');
    var txt = document.getElementById('aiToastText');
    if (!box || !txt) return;
    if (_aiToastTimer) clearTimeout(_aiToastTimer);
    box.className = 'ai-toast no-print' + (mode === 'success' ? ' is-success' : (mode === 'error' ? ' is-error' : ''));
    if (icon) {
        icon.className = mode === 'success'
            ? 'fa-solid fa-circle-check'
            : (mode === 'error' ? 'fa-solid fa-triangle-exclamation' : 'fa-solid fa-spinner fa-spin');
    }
    txt.textContent = message;
    box.style.display = 'flex';
    if (autoHideMs && autoHideMs > 0) {
        _aiToastTimer = setTimeout(function () { box.style.display = 'none'; }, autoHideMs);
    }
}

function loadAiConfigFromStorage() {
    var url = DEFAULT_WORKER_URL;
    var tok = DEFAULT_WORKER_TOKEN;
    try {
        var savedUrl = sanitizeWorkerUrl(localStorage.getItem(AI_STORAGE_URL_KEY));
        var savedTok = (localStorage.getItem(AI_STORAGE_TOKEN_KEY) || '').trim();
        if (savedUrl && /^https?:\/\//i.test(savedUrl)) {
            url = savedUrl;
            localStorage.setItem(AI_STORAGE_URL_KEY, url);
        }
        if (savedTok) tok = savedTok;
    } catch (e) {}
    setVal('cfgWorkerUrl', url);
    setVal('cfgWorkerToken', tok);
    updateAiStatusChip(Boolean(url), url === DEFAULT_WORKER_URL ? 'Siap (Default)' : 'Tersimpan');
}

function saveAiConfigSilent() {
    try {
        var url = sanitizeWorkerUrl(document.getElementById('cfgWorkerUrl').value);
        var tok = (document.getElementById('cfgWorkerToken').value || '').trim();
        localStorage.setItem(AI_STORAGE_URL_KEY, url);
        localStorage.setItem(AI_STORAGE_TOKEN_KEY, tok);
        updateAiStatusChip(Boolean(url), url ? 'Tersimpan' : 'Belum Disetel');
    } catch (e) {}
}

function resetAiConfigToDefault() {
    try {
        localStorage.removeItem(AI_STORAGE_URL_KEY);
        localStorage.removeItem(AI_STORAGE_TOKEN_KEY);
    } catch (e) {}
    setVal('cfgWorkerUrl', DEFAULT_WORKER_URL);
    setVal('cfgWorkerToken', DEFAULT_WORKER_TOKEN);
    updateAiStatusChip(true, 'Siap (Default)');
    var msg = document.getElementById('aiConnectionMsg');
    if (msg) msg.textContent = 'Setelan AI dikembalikan ke URL default: ' + DEFAULT_WORKER_URL;
}

function updateAiStatusChip(isReady, label) {
    var chip = document.getElementById('aiStatusChip');
    if (!chip) return;
    chip.textContent = label || (isReady ? 'Siap' : 'Belum Disetel');
    chip.className = 'status-chip ' + (isReady ? 'is-final' : 'is-draft');
}

async function testAiWorkerConnection() {
    var url = sanitizeWorkerUrl(document.getElementById('cfgWorkerUrl').value) || DEFAULT_WORKER_URL;
    setVal('cfgWorkerUrl', url);
    saveAiConfigSilent();
    var msg = document.getElementById('aiConnectionMsg');
    showAiToast('Menguji koneksi ke Cloudflare Worker...', 'loading');
    try {
        var resp = await fetch(url, { method: 'GET' });
        var data = await resp.json();
        if (resp.ok && data && data.ok && data.apiKeyConfigured) {
            updateAiStatusChip(true, 'Aktif (' + (data.model || 'Gemini') + ')');
            if (msg) msg.textContent = 'Terhubung ke ' + (data.service || 'Cloudflare Worker') + ' | Model: ' + (data.model || '-') + ' | API Key aktif.';
            showAiToast('Koneksi Cloudflare Worker + ' + (data.model || 'Gemini') + ' berhasil!', 'success', 3200);
        } else {
            updateAiStatusChip(false, 'Cek Secret');
            if (msg) msg.textContent = 'Worker merespons tetapi GEMINI_API_KEY belum terpasang atau bermasalah.';
            showAiToast('Worker aktif, namun GEMINI_API_KEY belum terkonfigurasi.', 'error', 4200);
        }
    } catch (err) {
        updateAiStatusChip(false, 'Gagal');
        if (msg) msg.textContent = 'Gagal terhubung: ' + err.message + '. Pastikan URL benar & ALLOWED_ORIGINS mengizinkan domain ini.';
        showAiToast('Gagal terhubung ke Cloudflare Worker.', 'error', 4200);
    }
}

function formatFileSizeID(bytes) {
    if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2).replace('.', ',') + ' MB';
    return Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

function updateRefCacheLabels() {
    var labels = document.querySelectorAll('.ref-cache-label');
    var cnt = sharedAiRefFiles.length;
    var names = sharedAiRefFiles.map(function (f) { return f.name; }).join(', ');
    var txt = cnt > 0
        ? ('Sertakan ' + cnt + ' file RAB/TOR tersimpan (' + names.slice(0, 60) + (names.length > 60 ? '..' : '') + ')')
        : 'Sertakan file RAB/TOR yang sudah diunggah sebelumnya (Belum ada file tersimpan)';
    for (var i = 0; i < labels.length; i++) {
        labels[i].textContent = txt;
    }
}

// Pembaca Excel .xlsx murni Vanilla JS (Zero-CDN, anti error "pustaka belum termuat")
function colLettersToIndex(letters) {
    var col = 0;
    for (var i = 0; i < letters.length; i++) {
        col = col * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, col - 1);
}

async function inflateRawBytesToText(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
        throw new Error('Browser tidak mendukung dekompresi bawaan untuk .xlsx.');
    }
    var stream = new Blob([compressedBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return await new Response(stream).text();
}

async function parseXlsxNative(arrayBuffer) {
    var bytes = new Uint8Array(arrayBuffer);
    var dv = new DataView(arrayBuffer);

    // Cari End of Central Directory (EOCD: 0x06054b50)
    var eocdOffset = -1;
    var minOff = Math.max(0, bytes.length - 65557);
    for (var p = bytes.length - 22; p >= minOff; p--) {
        if (dv.getUint32(p, true) === 0x06054b50) {
            eocdOffset = p;
            break;
        }
    }
    if (eocdOffset < 0) {
        throw new Error('Format file bukan arsip .xlsx yang valid.');
    }

    var totalEntries = dv.getUint16(eocdOffset + 10, true);
    var cdOffset = dv.getUint32(eocdOffset + 16, true);
    var decoder = new TextDecoder('utf-8');
    var entries = {};
    var ptr = cdOffset;

    for (var i = 0; i < totalEntries; i++) {
        if (dv.getUint32(ptr, true) !== 0x02014b50) break;
        var method = dv.getUint16(ptr + 10, true);
        var compSize = dv.getUint32(ptr + 20, true);
        var nameLen = dv.getUint16(ptr + 28, true);
        var extraLen = dv.getUint16(ptr + 30, true);
        var commentLen = dv.getUint16(ptr + 32, true);
        var localOff = dv.getUint32(ptr + 42, true);
        var name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
        entries[name] = { method: method, compSize: compSize, localOff: localOff };
        ptr += 46 + nameLen + extraLen + commentLen;
    }

    async function readEntryText(name) {
        var meta = entries[name];
        if (!meta) return '';
        var lo = meta.localOff;
        var lNameLen = dv.getUint16(lo + 26, true);
        var lExtraLen = dv.getUint16(lo + 28, true);
        var start = lo + 30 + lNameLen + lExtraLen;
        var slice = bytes.subarray(start, start + meta.compSize);
        if (meta.method === 0) return decoder.decode(slice);
        if (meta.method === 8) return await inflateRawBytesToText(slice);
        return '';
    }

    var xmlParser = new DOMParser();

    // 1. Baca Shared Strings (teks sel Excel)
    var sharedStrings = [];
    if (entries['xl/sharedStrings.xml']) {
        var ssXml = await readEntryText('xl/sharedStrings.xml');
        var ssDoc = xmlParser.parseFromString(ssXml, 'application/xml');
        var siNodes = ssDoc.getElementsByTagName('si');
        for (var si = 0; si < siNodes.length; si++) {
            var tNodes = siNodes[si].getElementsByTagName('t');
            var combined = '';
            for (var tn = 0; tn < tNodes.length; tn++) combined += (tNodes[tn].textContent || '');
            sharedStrings.push(combined);
        }
    }

    // 2. Baca nama-nama sheet dari xl/workbook.xml (opsional)
    var sheetNames = [];
    if (entries['xl/workbook.xml']) {
        var wbXml = await readEntryText('xl/workbook.xml');
        var wbDoc = xmlParser.parseFromString(wbXml, 'application/xml');
        var sNodes = wbDoc.getElementsByTagName('sheet');
        for (var sn = 0; sn < sNodes.length; sn++) {
            sheetNames.push(sNodes[sn].getAttribute('name') || ('Sheet' + (sn + 1)));
        }
    }

    // 3. Kumpulkan seluruh worksheet xl/worksheets/sheet*.xml
    var sheetKeys = Object.keys(entries).filter(function (k) {
        return /^xl\/worksheets\/sheet\d+\.xml$/i.test(k);
    }).sort(function (a, b) {
        var na = parseInt(a.replace(/\D+/g, ''), 10) || 0;
        var nb = parseInt(b.replace(/\D+/g, ''), 10) || 0;
        return na - nb;
    });

    function csvCell(v) {
        var s = String(v === undefined || v === null ? '' : v).trim();
        if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
        return s;
    }

    var chunks = [];
    for (var sk = 0; sk < sheetKeys.length; sk++) {
        var xmlStr = await readEntryText(sheetKeys[sk]);
        var doc = xmlParser.parseFromString(xmlStr, 'application/xml');
        var rowNodes = doc.getElementsByTagName('row');
        var csvLines = [];

        for (var r = 0; r < rowNodes.length; r++) {
            var cNodes = rowNodes[r].getElementsByTagName('c');
            var rowArr = [];
            for (var c = 0; c < cNodes.length; c++) {
                var cell = cNodes[c];
                var ref = cell.getAttribute('r') || '';
                var colMatch = ref.match(/^([A-Z]+)/i);
                var colIdx = colMatch ? colLettersToIndex(colMatch[1].toUpperCase()) : c;
                var type = cell.getAttribute('t') || '';
                var val = '';

                if (type === 's') {
                    var vEl = cell.getElementsByTagName('v')[0];
                    var sIdx = vEl ? parseInt(vEl.textContent, 10) : -1;
                    val = (sIdx >= 0 && sharedStrings[sIdx] !== undefined) ? sharedStrings[sIdx] : '';
                } else if (type === 'inlineStr') {
                    var itNodes = cell.getElementsByTagName('t');
                    for (var it = 0; it < itNodes.length; it++) val += (itNodes[it].textContent || '');
                } else {
                    var vEl2 = cell.getElementsByTagName('v')[0];
                    val = vEl2 ? (vEl2.textContent || '') : '';
                }
                rowArr[colIdx] = val;
            }
            var hasVal = rowArr.some(function (x) { return x && String(x).trim() !== ''; });
            if (hasVal) {
                for (var fi = 0; fi < rowArr.length; fi++) {
                    if (rowArr[fi] === undefined) rowArr[fi] = '';
                }
                csvLines.push(rowArr.map(csvCell).join(','));
            }
        }

        if (csvLines.length > 0) {
            var title = sheetNames[sk] || ('Sheet' + (sk + 1));
            chunks.push('[SHEET: ' + title + ']\n' + csvLines.join('\n'));
        }
    }

    if (chunks.length === 0) {
        throw new Error('Tidak ditemukan data tabel pada file Excel .xlsx.');
    }
    return chunks.join('\n\n');
}

function readSingleFileForAi(file) {
    return new Promise(function (resolve, reject) {
        if (file.size > MAX_AI_FILE_BYTES) {
            reject(new Error('File "' + file.name + '" (' + formatFileSizeID(file.size) + ') ditolak karena melebihi batas maksimal 4 MB.'));
            return;
        }
        var lower = String(file.name || '').toLowerCase();
        var isXlsx = /\.xlsx$/.test(lower);
        var isXlsOld = /\.xls$/.test(lower);
        var isExcel = isXlsx || isXlsOld;
        var isText = (file.type === 'text/plain' || file.type === 'text/csv' || /\.(txt|csv)$/.test(lower));
        var reader = new FileReader();

        reader.onload = async function (ev) {
            if (isExcel) {
                // 1) Jika pustaka SheetJS CDN berhasil termuat, gunakan untuk .xlsx maupun .xls
                if (typeof XLSX !== 'undefined') {
                    try {
                        var wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
                        var chunks = [];
                        for (var s = 0; s < wb.SheetNames.length; s++) {
                            var sName = wb.SheetNames[s];
                            var csvText = XLSX.utils.sheet_to_csv(wb.Sheets[sName], { blankrows: false });
                            if (csvText && csvText.trim()) {
                                chunks.push('[SHEET: ' + sName + ']\n' + csvText);
                            }
                        }
                        resolve({ name: file.name, mimeType: 'text/plain', textContent: chunks.join('\n\n') });
                        return;
                    } catch (ex) {
                        if (!isXlsx) {
                            reject(new Error('Gagal membaca file Excel "' + file.name + '": ' + ex.message));
                            return;
                        }
                    }
                }
                // 2) Fallback Native Vanilla JS untuk .xlsx (100% bebas CDN)
                if (isXlsx) {
                    try {
                        var nativeText = await parseXlsxNative(ev.target.result);
                        resolve({ name: file.name, mimeType: 'text/plain', textContent: nativeText });
                    } catch (errNative) {
                        reject(new Error('Gagal membaca file .xlsx "' + file.name + '": ' + errNative.message));
                    }
                    return;
                }
                reject(new Error('Format lama .xls membutuhkan pustaka CDN. Silakan simpan ulang (Save As) file Excel Anda menjadi format .xlsx atau .csv lalu unggah kembali.'));
            } else if (isText) {
                resolve({ name: file.name, mimeType: 'text/plain', textContent: String(ev.target.result || '') });
            } else {
                var dataUrl = String(ev.target.result || '');
                var b64 = dataUrl.indexOf(',') >= 0 ? dataUrl.split(',')[1] : dataUrl;
                resolve({ name: file.name, mimeType: file.type || 'application/pdf', base64: b64 });
            }
        };
        reader.onerror = function () { reject(new Error('Gagal membaca file ' + file.name)); };

        if (isExcel) reader.readAsArrayBuffer(file);
        else if (isText) reader.readAsText(file, 'UTF-8');
        else reader.readAsDataURL(file);
    });
}

async function validateAiFileInput(inputId, infoId, cacheAsRef) {
    var inp = document.getElementById(inputId);
    var infoEl = document.getElementById(infoId);
    if (!inp) return true;
    var files = inp.files ? Array.from(inp.files) : [];
    if (files.length === 0) {
        if (infoEl) { infoEl.textContent = ''; infoEl.className = 'file-info-text'; }
        return true;
    }
    if (files.length > 3) {
        alert('Maksimal 3 file sekaligus agar pemrosesan AI tetap stabil.');
        inp.value = '';
        if (infoEl) { infoEl.textContent = 'Ditolak: maksimal 3 file sekaligus.'; infoEl.className = 'file-info-text is-error'; }
        return false;
    }

    var rejected = [];
    var labels = [];
    for (var i = 0; i < files.length; i++) {
        var f = files[i];
        if (f.size > MAX_AI_FILE_BYTES) {
            rejected.push(f.name + ' (' + formatFileSizeID(f.size) + ')');
        } else {
            labels.push(f.name + ' (' + formatFileSizeID(f.size) + ')');
        }
    }

    if (rejected.length > 0) {
        alert('Upload ditolak karena ukuran file melebihi batas maksimal 4 MB:\n- ' + rejected.join('\n- '));
        inp.value = '';
        if (infoEl) { infoEl.textContent = 'Ditolak (> 4 MB): ' + rejected.join(', '); infoEl.className = 'file-info-text is-error'; }
        return false;
    }

    if (infoEl) {
        infoEl.textContent = 'File siap diproses AI: ' + labels.join(' | ');
        infoEl.className = 'file-info-text is-valid';
    }

    // Jika ini file RAB/TOR BOK, simpan otomatis ke cache sesi agar bisa dipakai ulang di RPK Tahunan/Bulanan/Lampiran
    if (cacheAsRef) {
        try {
            var parsed = await Promise.all(files.map(readSingleFileForAi));
            for (var p = 0; p < parsed.length; p++) {
                var existIdx = sharedAiRefFiles.findIndex(function (x) { return x.name === parsed[p].name; });
                if (existIdx >= 0) sharedAiRefFiles[existIdx] = parsed[p];
                else sharedAiRefFiles.push(parsed[p]);
            }
            if (sharedAiRefFiles.length > 4) sharedAiRefFiles = sharedAiRefFiles.slice(-4);
            updateRefCacheLabels();
        } catch (err) {
            alert(err.message);
        }
    }
    return true;
}

function resetAiFileInput(inputId, infoId, clearRefCache) {
    var inp = document.getElementById(inputId);
    var infoEl = document.getElementById(infoId);
    if (inp) inp.value = '';
    if (infoEl) { infoEl.textContent = ''; infoEl.className = 'file-info-text'; }
    if (clearRefCache) {
        sharedAiRefFiles = [];
        updateRefCacheLabels();
    }
}

async function collectFilesForAi(fileInputId, reuseRefCheckboxId) {
    var list = [];
    if (fileInputId) {
        var inp = document.getElementById(fileInputId);
        var files = (inp && inp.files) ? Array.from(inp.files).slice(0, 3) : [];
        if (files.length > 0) {
            var parsed = await Promise.all(files.map(readSingleFileForAi));
            list = list.concat(parsed);
        }
    }
    if (reuseRefCheckboxId) {
        var chk = document.getElementById(reuseRefCheckboxId);
        if (chk && chk.checked && sharedAiRefFiles.length > 0) {
            for (var i = 0; i < sharedAiRefFiles.length; i++) {
                var rf = sharedAiRefFiles[i];
                var dup = list.some(function (x) { return x.name === rf.name; });
                if (!dup) list.push(rf);
            }
        }
    }
    return list.slice(0, 4);
}

async function callAiWorker(task, payload, fileInputId, loadingMsg, reuseRefCheckboxId) {
    var url = sanitizeWorkerUrl(document.getElementById('cfgWorkerUrl') && document.getElementById('cfgWorkerUrl').value) || DEFAULT_WORKER_URL;
    var tok = ((document.getElementById('cfgWorkerToken') && document.getElementById('cfgWorkerToken').value) || '').trim() || DEFAULT_WORKER_TOKEN;

    showAiToast(loadingMsg || 'AI Gemini sedang menganalisis data...', 'loading');
    try {
        var files = await collectFilesForAi(fileInputId, reuseRefCheckboxId);
        var headers = { 'Content-Type': 'application/json' };
        if (tok) headers['X-App-Token'] = tok;

        var resp = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify({ task: task, payload: payload, files: files })
        });
        var json = await resp.json();
        if (!resp.ok || !json.ok) {
            throw new Error((json && json.error) || ('HTTP ' + resp.status));
        }
        showAiToast('AI Gemini (' + (json.model || '3.5-flash-lite') + ') selesai memproses!', 'success', 2800);
        return json.data;
    } catch (err) {
        showAiToast('Gagal AI: ' + err.message, 'error', 5000);
        alert('Gagal memproses AI Gemini:\n' + err.message);
        return null;
    }
}

// 0. AI: Generate BAB I Pendahuluan (Validasi found:false -> tidak ubah isian default)
async function aiGenerateBab1Pendahuluan() {
    var narasi = (document.getElementById('aiInputBab1Narasi').value || '').trim();
    var fileInp = document.getElementById('aiFileBab1');
    var hasFile = fileInp && fileInp.files && fileInp.files.length > 0;
    if (!narasi && !hasFile) {
        alert('Isi narasi singkat atau unggah dokumen pendukung (maks 4 MB) terlebih dahulu untuk menyusun BAB I Pendahuluan.');
        return;
    }
    var data = await callAiWorker('pendahuluan_bab1', {
        pemda: document.getElementById('cfgPemda').value,
        puskesmas: document.getElementById('cfgPuskesmas').value,
        klasterUtama: document.getElementById('cfgKlasterUtama').value,
        judulRuk: state.ruk.judul,
        tahunData: getBaseDataYear(),
        tahunPerencanaan: getPlanningYear(),
        narasi: narasi
    }, 'aiFileBab1', 'AI membaca dokumen & menyusun BAB I Pendahuluan...');

    if (!data) return;
    if (data.found === false) {
        var fb = data.feedback || 'Informasi yang dicari untuk menyusun BAB I Pendahuluan tidak ditemukan pada dokumen atau narasi yang diberikan.';
        showAiToast('Info tidak ditemukan pada dokumen — isian BAB I tidak diubah.', 'error', 4800);
        alert('Informasi Tidak Ditemukan oleh AI:\n\n' + fb + '\n\nIsian BAB I saat ini tetap dipertahankan tanpa perubahan.');
        return;
    }

    if ((data.latarBelakang || '').trim()) state.ruk.pendahuluan.latarBelakang = data.latarBelakang;
    if ((data.tujuan || '').trim()) state.ruk.pendahuluan.tujuan = data.tujuan;
    if ((data.visiRegulasi || '').trim()) state.ruk.pendahuluan.visiRegulasi = data.visiRegulasi;
    if ((data.profilSingkat || '').trim()) state.ruk.pendahuluan.profilSingkat = data.profilSingkat;

    setVal('rukLatarBelakang', state.ruk.pendahuluan.latarBelakang);
    setVal('rukTujuan', state.ruk.pendahuluan.tujuan);
    setVal('rukVisiRegulasi', state.ruk.pendahuluan.visiRegulasi);
    setVal('rukProfilSingkat', state.ruk.pendahuluan.profilSingkat);
    triggerPreviewRefresh('ruk-bab1');
}

// 1. AI: Ekstrak Daftar Masalah Potensial dari Narasi & Upload Dokumen
async function aiExtractMasalahPotensial() {
    var narasi = (document.getElementById('aiInputMasalahNarasi').value || '').trim();
    var fileInp = document.getElementById('aiFileMasalah');
    var hasFile = fileInp && fileInp.files && fileInp.files.length > 0;
    if (!narasi && !hasFile) {
        alert('Isi narasi temuan masalah atau unggah minimal satu dokumen (maks 4 MB) terlebih dahulu.');
        return;
    }
    var data = await callAiWorker('masalah_potensial', {
        puskesmas: document.getElementById('cfgPuskesmas').value,
        tahunData: getBaseDataYear(),
        narasi: narasi
    }, 'aiFileMasalah', 'AI membaca narasi & dokumen untuk mengekstrak Masalah Potensial...');

    if (!data) return;
    if (data.found === false || !Array.isArray(data.items) || data.items.length === 0) {
        alert('Tidak ditemukan potensi masalah pada dokumen/narasi:\n' + (data.feedback || 'Silakan unggah dokumen data capaian atau lengkapi narasi.'));
        return;
    }

    var replace = state.ruk.potensial.length > 0
        ? confirm('Ditemukan ' + data.items.length + ' masalah potensial dari AI.\nKlik OK untuk MENGGANTI daftar saat ini, atau Cancel untuk MENAMBAHKAN di bawahnya.')
        : true;
    var mapped = data.items.map(function (it) {
        return {
            id: nextUid('mp'), sumber: it.sumber || SUMBER_MASALAH_OPTS[2], klaster: it.klaster || '',
            uraian: it.uraian || '', target: it.target || '-', capaian: it.capaian || '-',
            gap: it.gap || '-', masukIdentifikasi: it.masukIdentifikasi !== false
        };
    });
    state.ruk.potensial = replace ? mapped : state.ruk.potensial.concat(mapped);
    renderPotensialBuilder();
    triggerPreviewRefresh('ruk-b2a');
}

// 2. AI: Susun Identifikasi & Saran Skoring USG/USGF
async function aiGenerateIdentifikasiAndUsg() {
    var selected = (state.ruk.potensial || []).filter(function (p) { return p.masukIdentifikasi && (p.uraian || '').trim(); });
    if (selected.length === 0) {
        alert('Belum ada Masalah Potensial yang dicentang masuk identifikasi.');
        return;
    }
    var data = await callAiWorker('identifikasi_usg', {
        usgMethod: state.ruk.usg.method, tahunData: getBaseDataYear(), potensialTerpilih: selected
    }, null, 'AI menyusun Identifikasi Masalah & skoring ' + state.ruk.usg.method.toUpperCase() + '...');

    if (!data) return;
    if (Array.isArray(data.identifikasi) && data.identifikasi.length > 0) {
        state.ruk.identifikasi = data.identifikasi.map(function (im) {
            return {
                id: nextUid('im'), potensialId: '', sumber: im.sumber || '', klaster: im.klaster || '',
                masalah: im.masalah || '', target: im.target || '-', capaian: im.capaian || '-',
                gap: im.gap || '-', dampak: im.dampak || ''
            };
        });
    }
    if (Array.isArray(data.usg) && data.usg.length > 0) {
        state.ruk.usg.rows = data.usg.map(function (u) {
            return {
                id: nextUid('usg'), identId: '', klaster: u.klaster || '', masalah: u.masalah || '',
                u: clampScore(u.u), s: clampScore(u.s), g: clampScore(u.g), f: clampScore(u.f),
                keterangan: u.keterangan || ''
            };
        });
    }
    renderIdentifikasiBuilder();
    renderUsgBuilder();
    updateRank1Banner();
    triggerPreviewRefresh('ruk-b2c');
}

// 2B. AI KHUSUS HITUNG SKOR USG / USGF (SETELAH TARIK KE USG/F)
async function aiScoreUsgOnly() {
    var rows = state.ruk.usg.rows || [];
    if (rows.length === 0) {
        alert('Matriks USG/USGF masih kosong. Klik "Tarik ke USG/F" terlebih dahulu.');
        return;
    }
    var data = await callAiWorker('usg_score', {
        usgMethod: state.ruk.usg.method,
        formula: state.ruk.usg.formula,
        rows: rows.map(function (r, idx) {
            return { index: idx, klaster: r.klaster, masalah: r.masalah, dampakSebelumnya: r.keterangan };
        })
    }, null, 'AI menghitung skor prioritas ' + state.ruk.usg.method.toUpperCase() + ' untuk ' + rows.length + ' masalah...');

    if (!data || !Array.isArray(data.rows)) return;
    for (var i = 0; i < data.rows.length; i++) {
        var item = data.rows[i];
        var tIdx = (typeof item.index === 'number' && rows[item.index]) ? item.index : i;
        if (!rows[tIdx]) continue;
        rows[tIdx].u = clampScore(item.u);
        rows[tIdx].s = clampScore(item.s);
        rows[tIdx].g = clampScore(item.g);
        if (item.f !== undefined) rows[tIdx].f = clampScore(item.f);
        if (item.keterangan) rows[tIdx].keterangan = item.keterangan;
    }
    renderUsgBuilder();
    updateRank1Banner();
    triggerPreviewRefresh('ruk-b2c');
}

// 3. AI: Susun Perumusan Masalah, SMART Goal, Tema & Judul dari Peringkat #1
async function aiGeneratePerumusanSmart() {
    var meta = getUsgRankedMeta(state.ruk.usg);
    if (meta.topIdx < 0) {
        alert('Matriks USG/USGF masih kosong.');
        return;
    }
    var top = state.ruk.usg.rows[meta.topIdx];
    var data = await callAiWorker('perumusan_smart', {
        puskesmas: document.getElementById('cfgPuskesmas').value,
        tahunData: getBaseDataYear(),
        tahunPerencanaan: getPlanningYear(),
        masalahPrioritas1: top
    }, null, 'AI menyusun Rumusan 4W+1H, Target SMART, Tema & Judul Perbaikan...');

    if (!data) return;
    state.ruk.perumusan.usgTopId = top.id;
    state.ruk.perumusan.rumusanMasalah = data.rumusanMasalah || state.ruk.perumusan.rumusanMasalah;
    state.ruk.perumusan.temaPerbaikan = data.temaPerbaikan || state.ruk.perumusan.temaPerbaikan;
    state.ruk.perumusan.judulPerbaikan = data.judulPerbaikan || state.ruk.perumusan.judulPerbaikan;
    if (data.smart) {
        state.ruk.perumusan.smart = {
            s: data.smart.s || '', m: data.smart.m || '', a: data.smart.a || '',
            r: data.smart.r || '', t: data.smart.t || ''
        };
    }
    state.ruk.perumusan.smartNarasi = data.smartNarasi || state.ruk.perumusan.smartNarasi;
    state.ruk.akar.head = top.masalah.slice(0, 80);

    loadAllFormsFromState();
    triggerPreviewRefresh('ruk-b3a');
}

// 4. AI: Gali Akar Penyebab + 5 Whys Menyatu
async function aiGenerateAkarPenyebab() {
    var m = state.ruk.akar.method || 'fishbone';
    var data = await callAiWorker('akar_penyebab', {
        method: m,
        rumusanMasalah: state.ruk.perumusan.rumusanMasalah,
        targetSmart: state.ruk.perumusan.smartNarasi,
        tema: state.ruk.perumusan.temaPerbaikan
    }, null, 'AI menggali pendalaman 5 Whys hingga duri terkecil (' + m.toUpperCase() + ')...');

    if (!data || !Array.isArray(data.branches) || data.branches.length === 0) return;

    if (m === 'fishbone') {
        if (data.head) state.ruk.akar.head = data.head;
        state.ruk.akar.branches = data.branches.map(function (b, idx) {
            var cat = FISHBONE_CATS.indexOf(b.kategori) >= 0 ? b.kategori : 'Method';
            return {
                id: nextUid('br'), kode: b.kode || ((FISHBONE_CODE_PREFIX[cat] || 'FB') + (idx + 1)),
                kategori: cat, faktor: b.w1 || '',
                w1: b.w1 || '', w2: b.w2 || '', w3: b.w3 || '', w4: b.w4 || '', w5: b.w5 || ''
            };
        });
    } else if (m === 'tree') {
        if (data.inti) state.ruk.akar.head = data.inti;
        if (Array.isArray(data.dampak)) state.ruk.akar.treeDampak = data.dampak.join('\n');
        state.ruk.akar.branches = data.branches.map(function (b, idx) {
            return {
                id: nextUid('br'), kode: b.kode || ('PM' + (idx + 1)), kategori: 'Pohon Masalah',
                faktor: b.penyebabLangsung || b.w1 || '',
                w1: b.w1 || '', w2: b.w2 || '', w3: b.w3 || '', w4: b.w4 || '', w5: b.w5 || ''
            };
        });
    } else {
        if (data.kejadianInti) state.ruk.akar.head = data.kejadianInti;
        state.ruk.akar.branches = data.branches.map(function (b, idx) {
            return {
                id: nextUid('br'), kode: b.kode || ('RC' + (idx + 1)), kategori: 'RCA',
                faktor: b.faktorKontributor || b.w1 || '',
                w1: b.w1 || '', w2: b.w2 || '', w3: b.w3 || '', w4: b.w4 || '', w5: b.w5 || ''
            };
        });
    }

    setVal('rukAkarHead', state.ruk.akar.head);
    setVal('rukTreeDampak', state.ruk.akar.treeDampak);
    renderAkarBranchesBuilder();
    triggerPreviewRefresh('ruk-b3c');
}

// 5. AI: Bantu Susun Draf Verifikasi Akar Penyebab
async function aiGenerateVerifikasiAkar() {
    if ((state.ruk.verifikasi.rows || []).length === 0) syncVerifikasiFromAkar();
    var rows = state.ruk.verifikasi.rows || [];
    if (rows.length === 0) return;

    var verifMethod = state.ruk.verifikasi.method || 'lapangan';
    var data = await callAiWorker('verifikasi_akar', {
        verifMethod: verifMethod,
        rumusanMasalah: state.ruk.perumusan.rumusanMasalah,
        penyebabDidugaDominan: rows.map(function (r) {
            return { kode: r.kode, kategori: r.kategori, penyebabDiduga: r.penyebabDiduga };
        })
    }, null, 'AI menyusun draf verifikasi penyebab diduga dominan...');

    if (!data) return;
    if (Array.isArray(data.rows)) {
        var byCode = {};
        data.rows.forEach(function (x) { if (x.kode) byCode[x.kode] = x; });
        var opts = VERIF_KESIMPULAN_OPTS[verifMethod];
        for (var i = 0; i < rows.length; i++) {
            var mObj = byCode[rows[i].kode] || data.rows[i];
            if (mObj) {
                rows[i].terbuktiDominan = mObj.terbuktiDominan !== false;
                rows[i].kesimpulan = mObj.kesimpulan || (rows[i].terbuktiDominan ? opts[0] : opts[1]);
                rows[i].faktaGap = mObj.faktaGap || rows[i].faktaGap;
            }
        }
    }
    if (data.ringkasanDominan) {
        state.ruk.verifikasi.kesimpulan = data.ringkasanDominan;
        setVal('rukKesimpulanAkar', data.ringkasanDominan);
    }
    renderVerifikasiBuilder();
    renderSolusiCoverageBox();
    triggerPreviewRefresh('ruk-b3d');
}

// 6. AI: Susun >= 2 Alternatif Solusi & Skor CARL untuk SETIAP Akar Dominan
async function aiGenerateSolusiCarl() {
    var doms = (state.ruk.verifikasi.rows || []).filter(function (r) { return r.terbuktiDominan; });
    if (doms.length === 0) {
        alert('Belum ada Akar Penyebab Terbukti Dominan di Tahap 6.');
        return;
    }
    var data = await callAiWorker('solusi_carl', {
        rumusanMasalah: state.ruk.perumusan.rumusanMasalah,
        targetSmart: state.ruk.perumusan.smartNarasi,
        akarTerbuktiDominan: doms.map(function (d) {
            return { kode: d.kode, kategori: d.kategori, penyebab: d.penyebabDiduga, faktaGap: d.faktaGap };
        })
    }, null, 'AI menyusun minimal 2 alternatif solusi (CARL) per akar penyebab dominan...');

    if (!data || !Array.isArray(data.items) || data.items.length === 0) return;
    var domByCode = {};
    doms.forEach(function (d) { domByCode[String(d.kode || '').toUpperCase()] = d; });

    state.ruk.solusi = data.items.map(function (it) {
        var matchedDom = domByCode[String(it.kodeAkar || '').toUpperCase()];
        return {
            id: nextUid('sol'),
            verifId: matchedDom ? matchedDom.id : '',
            kodeAkar: it.kodeAkar || (matchedDom ? matchedDom.kode : ''),
            akarRef: it.akarRef || (matchedDom ? matchedDom.penyebabDiduga : ''),
            alternatif: it.alternatif || '',
            c: clampScore(it.c), a: clampScore(it.a), r: clampScore(it.r), l: clampScore(it.l),
            terpilih: !!it.terpilih,
            alasan: it.alasan || ''
        };
    });
    renderSolusiBuilder();
    triggerPreviewRefresh('ruk-b4a');
}

// 7. AI: Jabarkan Solusi Terpilih menjadi Rencana Perbaikan 4W + 2H
async function aiGenerateRencana4W2H() {
    var chosen = (state.ruk.solusi || []).filter(function (s) { return s.terpilih && (s.alternatif || '').trim(); });
    if (chosen.length === 0) {
        alert('Belum ada Solusi Terpilih di Tahap 7.');
        return;
    }
    var data = await callAiWorker('rencana_4w2h', {
        puskesmas: document.getElementById('cfgPuskesmas').value,
        tahunPerencanaan: getPlanningYear(),
        solusiTerpilih: chosen.map(function (s) {
            return { kodeAkar: s.kodeAkar, akarRef: s.akarRef, solusi: s.alternatif };
        })
    }, null, 'AI menjabarkan ' + chosen.length + ' Solusi Terpilih ke format 4W + 2H...');

    if (!data || !Array.isArray(data.items) || data.items.length === 0) return;
    state.ruk.plan4w2h = data.items.map(function (it) {
        return {
            id: nextUid('p4'), solusiId: '', kodeAkar: it.kodeAkar || '',
            akarRef: it.akarRef || '', solusiRef: it.solusiRef || '',
            what: it.what || '', who: it.who || '', when: it.when || '',
            where: it.where || '', how: it.how || '', howMuch: it.howMuch || '',
            estimasiBiaya: parseFloat(it.estimasiBiaya) || 0,
            sumberDana: it.sumberDana || 'BLUD',
            kategori: KATEGORI_RUK_OPTS.indexOf(it.kategori) >= 0 ? it.kategori : 'Beranggaran'
        };
    });
    render4W2HBuilder();
    triggerPreviewRefresh('ruk-b4b');
}

// 8A. AI: Lengkapi Kolom Matriks RUK Saat Ini
async function aiCompleteRukMatrix() {
    var rows = state.ruk.matriks || [];
    if (rows.length === 0) {
        alert('Matriks RUK masih kosong. Tarik dari 4W+2H atau tambah usulan terlebih dahulu.');
        return;
    }
    var narasi = (document.getElementById('aiInputRukExtraNarasi').value || '').trim();
    var data = await callAiWorker('ruk_complete_matrix', {
        puskesmas: document.getElementById('cfgPuskesmas').value,
        tahunPerencanaan: getPlanningYear(),
        targetSmart: state.ruk.perumusan.smartNarasi,
        catatanUser: narasi,
        matriksSaatIni: rows.map(function (r, idx) {
            return {
                index: idx, upaya: r.upaya, kegiatan: r.kegiatan, tujuan: r.tujuan,
                sasaran: r.sasaran, pj: r.pj, lokasi: r.lokasi, kategoriAnggaran: r.kategoriAnggaran,
                sumberDana: r.sumberDana, volume: r.volume, satuan: r.satuan, frekuensi: r.frekuensi,
                satuanFrek: r.satuanFrek, hargaSatuan: r.hargaSatuan
            };
        })
    }, 'aiFileRukExtra', 'AI melengkapi rincian sasaran, sumber daya, jadwal & RAB Matriks RUK...');

    if (!data || !Array.isArray(data.rows)) return;
    for (var i = 0; i < data.rows.length; i++) {
        var it = data.rows[i];
        var tIdx = (typeof it.index === 'number' && rows[it.index]) ? it.index : i;
        if (!rows[tIdx]) continue;
        var tgt = rows[tIdx];
        if (it.upaya) tgt.upaya = it.upaya;
        if (it.kegiatan) tgt.kegiatan = it.kegiatan;
        if (it.tujuan) tgt.tujuan = it.tujuan;
        if (it.sasaran) tgt.sasaran = it.sasaran;
        if (it.targetSasaran) tgt.targetSasaran = it.targetSasaran;
        if (it.pj) tgt.pj = it.pj;
        if (it.kebutuhanSD) tgt.kebutuhanSD = it.kebutuhanSD;
        if (it.mitra) tgt.mitra = it.mitra;
        if (it.lokasi) tgt.lokasi = it.lokasi;
        if (Array.isArray(it.months) && it.months.length === 12) {
            tgt.months = it.months.map(Boolean);
            tgt.waktu = formatMonthsSummary(tgt.months) + ' ' + getPlanningYear();
        }
        if (it.kategoriAnggaran && KATEGORI_RUK_OPTS.indexOf(it.kategoriAnggaran) >= 0) tgt.kategoriAnggaran = it.kategoriAnggaran;
        if (it.sumberDana) tgt.sumberDana = it.sumberDana;
        if (it.volume !== undefined) tgt.volume = parseFloat(it.volume) || tgt.volume;
        if (it.satuan) tgt.satuan = it.satuan;
        if (it.frekuensi !== undefined) tgt.frekuensi = parseFloat(it.frekuensi) || tgt.frekuensi;
        if (it.satuanFrek) tgt.satuanFrek = it.satuanFrek;
        if (it.hargaSatuan !== undefined) tgt.hargaSatuan = parseFloat(it.hargaSatuan) || 0;
        if (it.statusFinal && STATUS_RUK_OPTS.indexOf(it.statusFinal) >= 0) tgt.statusFinal = it.statusFinal;
        if (it.indikatorKinerja) tgt.indikatorKinerja = it.indikatorKinerja;
    }

    syncLampiranRukFromAnalysis(true);
    renderRukMatrixBuilder();
    triggerPreviewRefresh('ruk-b5a');
}

// 8B. AI: Tambah Kegiatan Lain ke Matriks RUK dari Narasi & Upload File (Excel RAB/TOR BOK, PDF, dll)
async function aiAddExtraRukActivities() {
    var narasi = (document.getElementById('aiInputRukExtraNarasi').value || '').trim();
    var fileInp = document.getElementById('aiFileRukExtra');
    var hasFile = fileInp && fileInp.files && fileInp.files.length > 0;
    if (!narasi && !hasFile) {
        alert('Isi narasi kegiatan tambahan atau unggah file RAB/TOR BOK (Excel/PDF/CSV/Gambar, maks 4 MB) terlebih dahulu.');
        return;
    }
    var data = await callAiWorker('ruk_extra_activities', {
        puskesmas: document.getElementById('cfgPuskesmas').value,
        tahunPerencanaan: getPlanningYear(),
        narasiTambahan: narasi
    }, 'aiFileRukExtra', 'AI mengekstrak kegiatan tambahan dari narasi & file RAB/TOR...');

    if (!data) return;
    if (data.found === false || !Array.isArray(data.rows) || data.rows.length === 0) {
        alert('Tidak ditemukan kegiatan tambahan pada narasi/file:\n' + (data.feedback || 'Periksa kembali isi dokumen RAB/TOR yang diunggah.'));
        return;
    }

    var yr = getPlanningYear();
    for (var i = 0; i < data.rows.length; i++) {
        var it = data.rows[i];
        var mArr = (Array.isArray(it.months) && it.months.length === 12)
            ? it.months.map(Boolean)
            : [true,true,true,true,true,true,true,true,true,true,true,true];
        state.ruk.matriks.push({
            id: nextUid('ruk'), planId: '',
            asalKegiatan: 'Tambahan (RAB/ Lainnya)',
            upaya: it.upaya || 'Kegiatan Tambahan / BOK',
            kegiatan: it.kegiatan || '',
            tujuan: it.tujuan || '',
            sasaran: it.sasaran || '',
            targetSasaran: it.targetSasaran || '',
            pj: it.pj || '',
            kebutuhanSD: it.kebutuhanSD || '',
            mitra: it.mitra || '',
            waktu: formatMonthsSummary(mArr) + ' ' + yr,
            lokasi: it.lokasi || 'UPTD Puskesmas & Wilayah Kerja',
            months: mArr,
            volume: parseFloat(it.volume) || 1,
            satuan: it.satuan || 'Paket',
            frekuensi: parseFloat(it.frekuensi) || 1,
            satuanFrek: it.satuanFrek || 'Kali',
            hargaSatuan: parseFloat(it.hargaSatuan) || 0,
            sumberDana: it.sumberDana || 'BOK',
            kategoriAnggaran: KATEGORI_RUK_OPTS.indexOf(it.kategoriAnggaran) >= 0 ? it.kategoriAnggaran : 'Beranggaran',
            statusFinal: STATUS_RUK_OPTS.indexOf(it.statusFinal) >= 0 ? it.statusFinal : 'Disetujui Final',
            indikatorKinerja: it.indikatorKinerja || ''
        });
    }

    syncLampiranRukFromAnalysis(true);
    renderRukMatrixBuilder();
    triggerPreviewRefresh('ruk-b5a');
}

// 9. AI: Susun Lampiran RUK Mengacu Hasil Analisis Lengkap & File Upload
async function aiGenerateLampiranRuk() {
    var narasi = (document.getElementById('aiInputLampRukNarasi').value || '').trim();
    var meta = getUsgRankedMeta(state.ruk.usg);
    var topProblem = meta.topIdx >= 0 ? state.ruk.usg.rows[meta.topIdx].masalah : '';
    var doms = (state.ruk.verifikasi.rows || []).filter(function (v) { return v.terbuktiDominan; });

    var data = await callAiWorker('lampiran_ruk_ai', {
        puskesmas: document.getElementById('cfgPuskesmas').value,
        tahunData: getBaseDataYear(),
        tahunPerencanaan: getPlanningYear(),
        masalahPrioritas1: topProblem,
        tema: state.ruk.perumusan.temaPerbaikan,
        targetSmart: state.ruk.perumusan.smartNarasi,
        akarTerbuktiDominan: doms.map(function (d) { return d.kode + ': ' + d.penyebabDiduga; }),
        kegiatanRukFinal: (state.ruk.matriks || []).map(function (m) {
            return { kegiatan: m.kegiatan, sasaran: m.targetSasaran, pj: m.pj, indikator: m.indikatorKinerja, biaya: computeRowAmount(m), sumber: m.sumberDana };
        }),
        instruksiTambahan: narasi
    }, 'aiFileLampRuk', 'AI menyusun Lampiran RUK sinkron hasil analisis...', 'chkLampRukReuseRef');

    if (!data || !Array.isArray(data.lampirans) || data.lampirans.length === 0) return;
    state.ruk.lampirans = data.lampirans.map(function (lp) {
        return {
            judul: lp.judul || 'LAMPIRAN RUK',
            intro: lp.intro || '',
            outro: lp.outro || '',
            orientation: normalizeOrientation(lp.orientation || 'landscape'),
            tables: Array.isArray(lp.tables) ? lp.tables : []
        };
    });
    renderDocLampiransBuilder('ruk');
    triggerPreviewRefresh('ruk-lamp-0');
}

// 10. AI: Susun & Optimalkan RPK Tahunan (Memanfaatkan RUK Final + RAB/TOR Sebelumnya + Feedback)
async function aiGenerateRpkTahunan() {
    var finals = (state.ruk.matriks || []).filter(function (r) { return r.statusFinal === 'Disetujui Final'; });
    if (finals.length === 0 && (state.rpkTahunan.rows || []).length === 0) {
        alert('Belum ada kegiatan Disetujui Final pada RUK ataupun baris di RPK Tahunan.');
        return;
    }
    var narasi = (document.getElementById('aiInputRpkThnNarasi').value || '').trim();
    var data = await callAiWorker('rpk_tahunan_ai', {
        puskesmas: document.getElementById('cfgPuskesmas').value,
        tahunPerencanaan: getPlanningYear(),
        feedbackUser: narasi,
        kegiatanRukFinal: finals.map(function (r) {
            return {
                upaya: r.upaya, kegiatan: r.kegiatan, tujuan: r.tujuan, sasaran: r.sasaran,
                targetSasaran: r.targetSasaran, pj: r.pj, lokasi: r.lokasi, months: r.months,
                volume: r.volume, satuan: r.satuan, frekuensi: r.frekuensi, satuanFrek: r.satuanFrek,
                hargaSatuan: r.hargaSatuan, paguRuk: computeRowAmount(r), sumberDana: r.sumberDana,
                kategoriAnggaran: r.kategoriAnggaran, indikator: r.indikatorKinerja
            };
        })
    }, 'aiFileRpkThn', 'AI menyusun RPK Tahunan (12 bulan) berdasarkan RUK Final & RAB/TOR...', 'chkRpkThnReuseRef');

    if (!data || !Array.isArray(data.rows) || data.rows.length === 0) return;
    if ((data.pengantar || '').trim()) {
        state.rpkTahunan.pengantar = data.pengantar;
        setVal('rpkThnPengantar', data.pengantar);
    }
    state.rpkTahunan.rows = data.rows.map(function (r) {
        var mArr = (Array.isArray(r.months) && r.months.length === 12)
            ? r.months.map(Boolean)
            : [true,true,true,true,true,true,true,true,true,true,true,true];
        var vol = parseFloat(r.volume) || 1;
        var frek = parseFloat(r.frekuensi) || 1;
        var kat = KATEGORI_RUK_OPTS.indexOf(r.kategoriAnggaran) >= 0 ? r.kategoriAnggaran : 'Beranggaran';
        return {
            id: nextUid('rpkt'), rukId: '',
            upaya: r.upaya || '', kegiatan: r.kegiatan || '', tujuan: r.tujuan || '',
            sasaran: r.sasaran || '', targetSasaran: r.targetSasaran || '', pj: r.pj || '',
            volumeKegiatan: kat === 'Beranggaran'
                ? (formatNumberID(vol) + ' ' + (r.satuan || 'Paket') + ' × ' + formatNumberID(frek) + ' ' + (r.satuanFrek || 'Kali'))
                : (formatNumberID(frek) + ' ' + (r.satuanFrek || 'Kali') + ' (' + kat + ')'),
            lokasi: r.lokasi || 'UPTD Puskesmas Jambesari',
            jadwalText: formatMonthsSummary(mArr),
            months: mArr,
            volume: vol, satuan: r.satuan || 'Paket',
            frekuensi: frek, satuanFrek: r.satuanFrek || 'Kali',
            hargaSatuan: parseFloat(r.hargaSatuan) || 0,
            paguRuk: parseFloat(r.paguRuk) || 0,
            sumberDana: r.sumberDana || (kat === 'Beranggaran' ? 'BLUD' : kat),
            kategoriAnggaran: kat,
            output: r.output || ''
        };
    });

    renderRpkTahunanBuilder();
    triggerPreviewRefresh('rpkt-matriks');
}

// 11. AI: Breakdown RPK Bulanan (Single Month atau All Months, Memanfaatkan RAB/TOR & Feedback)
async function aiBreakdownRpkBulanan(scope) {
    var rpktRows = state.rpkTahunan.rows || [];
    if (rpktRows.length === 0) {
        alert('Matriks RPK Tahunan masih kosong. Tarik dari RUK Final terlebih dahulu.');
        return;
    }
    var mIdx = state.rpkBulanan.selectedMonth || 0;
    var narasi = (document.getElementById('aiInputRpkBlnNarasi').value || '').trim();
    var isAll = (scope === 'all_months');

    var data = await callAiWorker('rpk_bulanan_ai', {
        puskesmas: document.getElementById('cfgPuskesmas').value,
        tahunPerencanaan: getPlanningYear(),
        scope: isAll ? 'all_months' : 'single_month',
        monthIndex: mIdx,
        monthName: MONTH_FULL[mIdx],
        feedbackUser: narasi,
        rpkTahunan: rpktRows.map(function (r) {
            return {
                upaya: r.upaya, kegiatan: r.kegiatan, tujuan: r.tujuan, sasaran: r.sasaran,
                targetSasaran: r.targetSasaran, pj: r.pj, lokasi: r.lokasi, months: r.months,
                volumeKegiatan: r.volumeKegiatan, totalBiayaSetahun: computeRowAmount(r),
                sumberDana: r.sumberDana, kategoriAnggaran: r.kategoriAnggaran, output: r.output
            };
        })
    }, 'aiFileRpkBln', 'AI melakukan breakdown RPK Bulanan (' + (isAll ? 'Semua Bulan Terjadwal' : MONTH_FULL[mIdx]) + ')...', 'chkRpkBlnReuseRef');

    if (!data || !Array.isArray(data.months)) return;
    if (isAll) {
        for (var m0 = 0; m0 < 12; m0++) state.rpkBulanan.monthsData[m0] = [];
    }

    for (var i = 0; i < data.months.length; i++) {
        var mObj = data.months[i];
        var targetM = parseInt(mObj.monthIndex, 10);
        if (isNaN(targetM) || targetM < 0 || targetM > 11) continue;
        if (!isAll && targetM !== mIdx) continue;
        if (mObj.note) state.rpkBulanan.monthlyNotes[targetM] = mObj.note;
        state.rpkBulanan.monthsData[targetM] = (Array.isArray(mObj.rows) ? mObj.rows : []).map(function (r) {
            return {
                id: nextUid('rpkb'), rpkThnId: '',
                upaya: r.upaya || '', kegiatan: r.kegiatan || '', tujuan: r.tujuan || '',
                sasaran: r.sasaran || '', targetSasaran: r.targetSasaran || '', pj: r.pj || '',
                volumeBulan: r.volumeBulan || '1 Kali',
                tanggalPelaksanaan: r.tanggalPelaksanaan || ('Minggu ke-2 ' + MONTH_FULL[targetM] + ' ' + getPlanningYear()),
                lokasi: r.lokasi || 'UPTD Puskesmas Jambesari',
                biayaBulan: parseFloat(r.biayaBulan) || 0,
                sumberDana: r.sumberDana || 'BLUD',
                output: r.output || ''
            };
        });
    }

    setVal('rpkBlnCatatanLokmin', state.rpkBulanan.monthlyNotes[mIdx] || '');
    renderRpkBulananBuilder();
    populatePerubahanSourceSelect();
    triggerPreviewRefresh('rpkb-month-' + mIdx);
}

// 12. AI: Bantu Susun Draf Perubahan RPK Bulanan
async function aiDraftPerubahanRpk() {
    var narasi = (document.getElementById('aiInputPerubahanNarasi').value || '').trim();
    var fileInp = document.getElementById('aiFilePerubahan');
    var hasFile = fileInp && fileInp.files && fileInp.files.length > 0;
    if (!narasi && !hasFile) {
        alert('Ceritakan singkat kejadian/alasan perubahan atau unggah surat edaran/notulensi terlebih dahulu.');
        return;
    }

    var mIdx = state.perubahanRpk.selectedMonth || 0;
    var sel = document.getElementById('perubSourceActivitySelect');
    var srcId = sel ? sel.value : '';
    var srcRows = (state.rpkBulanan.monthsData && state.rpkBulanan.monthsData[mIdx]) ? state.rpkBulanan.monthsData[mIdx] : [];
    var found = null;
    for (var i = 0; i < srcRows.length; i++) {
        if (srcRows[i].id === srcId) { found = srcRows[i]; break; }
    }

    var data = await callAiWorker('perubahan_rpk', {
        bulan: MONTH_FULL[mIdx],
        tahun: getPlanningYear(),
        kegiatanSemula: found || { keterangan: 'Kegiatan baru insidentil (belum ada di RPK Bulanan awal)' },
        kejadianNarasi: narasi
    }, 'aiFilePerubahan', 'AI menyusun draf Perubahan RPK Bulanan (Semula vs Menjadi)...');

    if (!data) return;
    if (!state.perubahanRpk.monthsData[mIdx]) state.perubahanRpk.monthsData[mIdx] = [];
    var newIdx = state.perubahanRpk.monthsData[mIdx].length;
    state.perubahanRpk.monthsData[mIdx].push({
        id: nextUid('prb'),
        sourceRpkId: found ? found.id : '',
        isIncidental: !found,
        upaya: found ? found.upaya : 'Kegiatan Insidentil / Respon Lapangan',
        kegiatan: found ? found.kegiatan : (narasi.slice(0, 90) || 'Kegiatan Penyesuaian Lapangan'),
        jenisPerubahan: JENIS_PERUBAHAN_OPTS.indexOf(data.jenisPerubahan) >= 0 ? data.jenisPerubahan : 'Pergeseran Jadwal',
        semulaJadwal: found ? found.tanggalPelaksanaan : 'Tidak terjadwal di RPK Awal',
        semulaLokasi: found ? found.lokasi : '-',
        semulaVolume: found ? found.volumeBulan : '-',
        semulaBiaya: found ? (parseFloat(found.biayaBulan) || 0) : 0,
        menjadiJadwal: data.menjadiJadwal || (found ? found.tanggalPelaksanaan : '-'),
        menjadiLokasi: data.menjadiLokasi || (found ? found.lokasi : '-'),
        menjadiVolume: data.menjadiVolume || (found ? found.volumeBulan : '-'),
        menjadiBiaya: (data.menjadiBiaya !== undefined && data.menjadiBiaya !== null) ? (parseFloat(data.menjadiBiaya) || 0) : (found ? (parseFloat(found.biayaBulan) || 0) : 0),
        alasanPerubahan: data.alasanPerubahan || narasi,
        dampakTarget: data.dampakTarget || '',
        tindakLanjut: data.tindakLanjut || ''
    });
    renderPerubahanBuilder();
    triggerPreviewRefresh('perub-row-' + newIdx);
}

// ==========================================================================
// IKON SVG NATIVE UNTUK TOMBOL URUTAN (PANAH) & HAPUS (KERANJANG SAMPAH)
// ==========================================================================
(function initActionButtonSvgIcons() {
    var SVG_MAP = {
        'fa-arrow-up': '<svg class="btn-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>',
        'fa-arrow-down': '<svg class="btn-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M19 12l-7 7-7-7"/></svg>',
        'fa-trash': '<svg class="btn-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
        'fa-xmark': '<svg class="btn-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg>'
    };

    function upgradeIcons(root) {
        if (!root || !root.querySelectorAll) return;
        var icons = root.querySelectorAll('button i.fa-arrow-up, button i.fa-arrow-down, button i.fa-trash, button i.fa-xmark');
        for (var i = 0; i < icons.length; i++) {
            var el = icons[i];
            var keys = Object.keys(SVG_MAP);
            for (var k = 0; k < keys.length; k++) {
                if (el.classList.contains(keys[k])) {
                    var wrap = document.createElement('span');
                    wrap.innerHTML = SVG_MAP[keys[k]];
                    if (el.parentNode && wrap.firstChild) {
                        el.parentNode.replaceChild(wrap.firstChild, el);
                    }
                    break;
                }
            }
        }
    }

    function startObserver() {
        var sidebar = document.querySelector('.sidebar');
        if (!sidebar) return;
        upgradeIcons(sidebar);
        var obs = new MutationObserver(function () {
            upgradeIcons(sidebar);
        });
        obs.observe(sidebar, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startObserver);
    } else {
        startObserver();
    }
})();
