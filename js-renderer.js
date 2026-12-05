// ==========================================================================
// RUK – RPK – Perubahan RPK Puskesmas Builder Pro v2.0 by Anwar Hidayat
// FILE 3/4: js-renderer.js
// Berisi: Mesin Paginasi Multi-Orientasi, Fishbone 5M+1E SVG Bertingkat
//         5 Whys (Duri Besar -> Duri Terkecil), Pohon Masalah & RCA,
//         Renderer 4 Dokumen, Zoom Preview Fit Lebar & Smart Auto-Focus
// ==========================================================================

function getIdentityData() {
    var logoSrc = customLogoDataUrl || 'Lambang_Bondowoso.jpg';
    function val(id, fallback) {
        var el = document.getElementById(id);
        return (el && el.value !== undefined) ? el.value.trim() : (fallback || '');
    }
    return {
        logoSrc: logoSrc,
        pemda: val('cfgPemda', 'PEMERINTAH KABUPATEN BONDOWOSO'),
        dinas: val('cfgDinas', 'DINAS KESEHATAN'),
        puskesmas: val('cfgPuskesmas', 'UPTD PUSKESMAS JAMBESARI'),
        alamat1: val('cfgAlamat1', ''),
        alamat2: val('cfgAlamat2', ''),
        kota: val('cfgKota', 'Bondowoso') || 'Bondowoso',
        klasterUtama: val('cfgKlasterUtama', 'Klaster 1 Manajemen (Tim Mutu / PMKP)'),
        tahunAnggaran: val('cfgTahunAnggaran', '2027') || '2027',
        tahunData: val('cfgTahunData', '2026') || '2026',
        kaPuskesmas: val('cfgKaPuskesmas', ''),
        nipKa: val('cfgNipKa', ''),
        pjJabatan: val('cfgPjJabatan', 'Ketua Tim Mutu / Tim PTP'),
        pjNama: val('cfgPjNama', 'Anwar Hidayat, Amd.Kep'),
        pjNip: val('cfgPjNip', '19811230 200312 1 002'),
        keuJabatan: val('cfgKeuJabatan', 'Pejabat Keuangan / Bendahara'),
        keuNama: val('cfgKeuNama', 'Anwar Hidayat, Amd.Kep'),
        keuNip: val('cfgKeuNip', '19811230 200312 1 002'),
        kaDinkes: val('cfgKaDinkes', ''),
        nipKaDinkes: val('cfgNipKaDinkes', '')
    };
}

function logoImgHtml(cssClass, logoSrc) {
    return '<img src="' + logoSrc + '" alt="Logo Daerah" class="' + cssClass + '" onerror="if(!this.dataset.tried){this.dataset.tried=1;this.src=\'Lambang_Bondowoso (1).jpg\';}else{this.style.visibility=\'hidden\';}" />';
}

// ==========================================================================
// PARSER PARAGRAF, DAFTAR BERNOMOR & TABEL MARKDOWN
// ==========================================================================

function parseRichTextToBlocks(rawText, useIndent, orientation) {
    if (!rawText || !rawText.trim()) return [];
    var orient = normalizeOrientation(orientation);
    var lines = rawText.replace(/\r\n/g, '\n').split('\n');
    var blocks = [];
    var i = 0;

    while (i < lines.length) {
        var line = lines[i].trim();
        if (!line) { i++; continue; }

        if (line.charAt(0) === '|' && line.charAt(line.length - 1) === '|') {
            var tableLines = [];
            while (i < lines.length) {
                var tl = lines[i].trim();
                if (tl.charAt(0) === '|' && tl.charAt(tl.length - 1) === '|') {
                    tableLines.push(tl);
                    i++;
                } else break;
            }
            var parsedRows = [];
            for (var t = 0; t < tableLines.length; t++) {
                var cells = tableLines[t].slice(1, -1).split('|').map(function (c) { return c.trim(); });
                var isSep = cells.every(function (c) { return /^[-:\s]+$/.test(c); });
                if (!isSep) parsedRows.push(cells);
            }
            if (parsedRows.length > 0) {
                blocks.push({
                    isTable: true, orientation: orient, tableTitle: '',
                    cols: parsedRows[0], rows: parsedRows.slice(1)
                });
            }
            continue;
        }

        var listMatch = line.match(/^(\d+\.|[a-zA-Z]\.|-|•)\s+(.*)$/);
        if (listMatch) {
            var marker = listMatch[1] === '-' ? '•' : listMatch[1];
            blocks.push({
                orientation: orient,
                html: '<div class="doc-list-item"><span class="doc-list-num">' + escapeHtml(marker) + '</span><div class="doc-list-text">' + escapeHtml(listMatch[2]) + '</div></div>',
                keepWithNext: false
            });
            i++;
            continue;
        }

        blocks.push({
            orientation: orient,
            html: '<p class="doc-para' + (useIndent ? ' doc-para-indent' : '') + '">' + escapeHtml(line) + '</p>',
            keepWithNext: false
        });
        i++;
    }
    return blocks;
}

// ==========================================================================
// MESIN PAGINASI MULTI-ORIENTASI (KEEP-WITH-TABLE & DATA-ANCHOR PER BARIS)
// ==========================================================================

function createDocPageShell(options) {
    options = options || {};
    var isLand = (options.orientation === 'landscape');
    var page = document.createElement('div');
    page.className = 'doc-page' +
        (options.isCover ? ' cover-page' : '') +
        (isLand ? ' is-landscape' : '');
    page.setAttribute('data-orientation', isLand ? 'landscape' : 'portrait');
    if (options.anchorId) page.setAttribute('data-anchor', options.anchorId);

    var innerHtml = '<div class="page-body"></div>';
    var bottomInner = '';
    if (options.footerHtml) {
        bottomInner += '<div class="page-running-footer' + (options.isBookFooter ? ' book-footer' : '') + '">' + options.footerHtml + '</div>';
    } else if (options.footerText) {
        bottomInner += '<div class="page-running-footer">' + escapeHtml(options.footerText) + '</div>';
    }
    if (bottomInner) {
        innerHtml += '<div class="page-bottom-meta">' + bottomInner + '</div>';
    }
    page.innerHTML = innerHtml;
    return page;
}

function getAvailableBodyHeight(pageEl) {
    var comp = window.getComputedStyle(pageEl);
    var padT = parseFloat(comp.paddingTop) || 0;
    var padB = parseFloat(comp.paddingBottom) || 0;
    var bottomMeta = pageEl.querySelector('.page-bottom-meta');
    var bottomH = bottomMeta ? Math.ceil(bottomMeta.getBoundingClientRect().height) : 0;
    return Math.floor(pageEl.clientHeight - padT - padB - bottomH) - 4;
}

function getCurrentBodyHeight(bodyEl) {
    return Math.ceil(bodyEl.getBoundingClientRect().height);
}

function createTableElementSkeleton(cols, tableClass, colClasses) {
    var tbl = document.createElement('table');
    tbl.className = 'doc-content-table' + (tableClass ? (' ' + tableClass) : '');
    var thead = '<thead><tr>';
    for (var c = 0; c < cols.length; c++) {
        var cls = (colClasses && colClasses[c]) ? (' class="' + colClasses[c] + '"') : '';
        thead += '<th' + cls + '>' + escapeHtml(cols[c]) + '</th>';
    }
    thead += '</tr></thead><tbody></tbody>';
    tbl.innerHTML = thead;
    return tbl;
}

function createTableRowElement(rowSpec, colCount) {
    var tr = document.createElement('tr');
    var cells = Array.isArray(rowSpec) ? rowSpec : (rowSpec.cells || []);
    if (!Array.isArray(rowSpec)) {
        if (rowSpec.rowClass) tr.className = rowSpec.rowClass;
        if (rowSpec.anchorId) tr.setAttribute('data-anchor', rowSpec.anchorId);
    }

    var html = '';
    if (Array.isArray(rowSpec)) {
        for (var c = 0; c < colCount; c++) {
            var val = (cells[c] !== undefined) ? cells[c] : '';
            var align = (c === 0) ? ' style="text-align:center;"' : '';
            html += '<td' + align + '>' + escapeHtmlWithBr(val) + '</td>';
        }
    } else {
        for (var i = 0; i < cells.length; i++) {
            var cell = cells[i];
            if (typeof cell === 'object' && cell !== null) {
                var attrs = '';
                if (cell.className) attrs += ' class="' + cell.className + '"';
                if (cell.colSpan && cell.colSpan > 1) attrs += ' colspan="' + cell.colSpan + '"';
                if (cell.style) attrs += ' style="' + cell.style + '"';
                var content = cell.rawHtml !== undefined ? cell.rawHtml : escapeHtmlWithBr(cell.text !== undefined ? cell.text : '');
                html += '<td' + attrs + '>' + content + '</td>';
            } else {
                html += '<td>' + escapeHtmlWithBr(cell !== undefined ? cell : '') + '</td>';
            }
        }
    }

    tr.innerHTML = html;
    return tr;
}

function setPageOrientationState(pageEl, orient) {
    var isLand = (orient === 'landscape');
    pageEl.classList.toggle('is-landscape', isLand);
    pageEl.setAttribute('data-orientation', isLand ? 'landscape' : 'portrait');
}

function markFirstOnPageClass(node) {
    if (!node || !node.classList) return;
    if (node.classList.contains('ka-sec-header') ||
        node.classList.contains('ka-sub-header') ||
        node.classList.contains('ka-exec-header') ||
        node.classList.contains('book-lamp-header')) {
        node.classList.add('is-first-on-page');
    }
}

function paginateFlowBlocks(container, blocks, pageFactory) {
    var pages = [];
    var currentPage = null;
    var currentBody = null;
    var maxH = 0;
    var currentOrient = (blocks.length > 0 && blocks[0].orientation === 'landscape') ? 'landscape' : 'portrait';
    var anchorPageMap = {};

    function openNewPage(orient) {
        currentOrient = (orient === 'landscape') ? 'landscape' : 'portrait';
        currentPage = pageFactory(pages.length, currentOrient);
        setPageOrientationState(currentPage, currentOrient);
        container.appendChild(currentPage);
        currentBody = currentPage.querySelector('.page-body');
        maxH = getAvailableBodyHeight(currentPage);
        pages.push(currentPage);
    }

    openNewPage(currentOrient);

    for (var i = 0; i < blocks.length; i++) {
        var blk = blocks[i];
        var blkOrient = (blk.orientation === 'landscape' || blk.orientation === 'portrait') ? blk.orientation : currentOrient;
        var orientChanged = (blkOrient !== currentOrient);

        if (blk.pageBreakBefore || orientChanged) {
            if (currentBody.children.length > 0) {
                openNewPage(blkOrient);
            } else {
                currentOrient = blkOrient;
                setPageOrientationState(currentPage, currentOrient);
                maxH = getAvailableBodyHeight(currentPage);
            }
        }

        if (blk.isTable) {
            var cols = blk.cols || [];
            var rows = blk.rows || [];
            if (cols.length === 0) continue;

            var capNode = null;
            if (blk.tableTitle) {
                capNode = document.createElement('div');
                capNode.className = 'doc-table-caption';
                capNode.textContent = blk.tableTitle;
                if (blk.anchorId) capNode.setAttribute('data-anchor', blk.anchorId);
                currentBody.appendChild(capNode);
            }

            var tblEl = createTableElementSkeleton(cols, blk.tableClass, blk.colClasses);
            if (!capNode && blk.anchorId) tblEl.setAttribute('data-anchor', blk.anchorId);
            var tbodyEl = tblEl.querySelector('tbody');
            currentBody.appendChild(tblEl);

            if (blk.anchorId) anchorPageMap[blk.anchorId] = pages.length;

            if (rows.length === 0) {
                if (getCurrentBodyHeight(currentBody) > maxH && currentBody.children.length > (capNode ? 2 : 1)) {
                    if (capNode) currentBody.removeChild(capNode);
                    currentBody.removeChild(tblEl);
                    openNewPage(currentOrient);
                    if (capNode) currentBody.appendChild(capNode);
                    currentBody.appendChild(tblEl);
                    if (blk.anchorId) anchorPageMap[blk.anchorId] = pages.length;
                }
                continue;
            }

            for (var r = 0; r < rows.length; r++) {
                var tr = createTableRowElement(rows[r], cols.length);
                tbodyEl.appendChild(tr);

                if (getCurrentBodyHeight(currentBody) > maxH) {
                    if (tbodyEl.children.length === 1) {
                        var prevSiblingCount = currentBody.children.length - (capNode ? 2 : 1);
                        if (prevSiblingCount > 0) {
                            if (capNode) currentBody.removeChild(capNode);
                            currentBody.removeChild(tblEl);
                            openNewPage(currentOrient);
                            if (capNode) currentBody.appendChild(capNode);
                            currentBody.appendChild(tblEl);
                            if (blk.anchorId) anchorPageMap[blk.anchorId] = pages.length;
                        }
                    } else {
                        tbodyEl.removeChild(tr);
                        openNewPage(currentOrient);
                        tblEl = createTableElementSkeleton(cols, blk.tableClass, blk.colClasses);
                        tbodyEl = tblEl.querySelector('tbody');
                        tbodyEl.appendChild(tr);
                        currentBody.appendChild(tblEl);
                    }
                }
            }
            continue;
        }

        // Kumpulkan grup keepWithNext (non-tabel) agar judul menyatu dengan konten/tabel di bawahnya
        var groupEnd = i;
        while (
            blocks[groupEnd].keepWithNext &&
            groupEnd + 1 < blocks.length &&
            !blocks[groupEnd + 1].pageBreakBefore &&
            !blocks[groupEnd + 1].isTable &&
            ((blocks[groupEnd + 1].orientation || currentOrient) === currentOrient)
        ) {
            groupEnd++;
            if (groupEnd - i >= 3) break;
        }

        var nextIdx = groupEnd + 1;
        var leadsIntoTable = (
            blocks[groupEnd].keepWithNext &&
            nextIdx < blocks.length &&
            blocks[nextIdx].isTable &&
            !blocks[nextIdx].pageBreakBefore &&
            ((blocks[nextIdx].orientation || currentOrient) === currentOrient)
        );

        var priorCount = currentBody.children.length;
        var insertedNodes = [];
        for (var g = i; g <= groupEnd; g++) {
            var wrap = document.createElement('div');
            wrap.innerHTML = blocks[g].html;
            var node = wrap.firstElementChild || wrap;
            if (blocks[g].anchorId) node.setAttribute('data-anchor', blocks[g].anchorId);
            if (priorCount === 0 && g === i) markFirstOnPageClass(node);
            currentBody.appendChild(node);
            insertedNodes.push({ node: node, blk: blocks[g] });
        }

        var probeNodes = [];
        if (leadsIntoTable) {
            var nextTbl = blocks[nextIdx];
            if (nextTbl.cols && nextTbl.cols.length > 0) {
                if (nextTbl.tableTitle) {
                    var pCap = document.createElement('div');
                    pCap.className = 'doc-table-caption';
                    pCap.textContent = nextTbl.tableTitle;
                    currentBody.appendChild(pCap);
                    probeNodes.push(pCap);
                }
                var pTbl = createTableElementSkeleton(nextTbl.cols, nextTbl.tableClass, nextTbl.colClasses);
                if (nextTbl.rows && nextTbl.rows.length > 0) {
                    pTbl.querySelector('tbody').appendChild(createTableRowElement(nextTbl.rows[0], nextTbl.cols.length));
                }
                currentBody.appendChild(pTbl);
                probeNodes.push(pTbl);
            }
        }

        var overflowed = getCurrentBodyHeight(currentBody) > maxH;
        for (var pn = 0; pn < probeNodes.length; pn++) currentBody.removeChild(probeNodes[pn]);

        if (overflowed && priorCount > 0) {
            for (var rm = 0; rm < insertedNodes.length; rm++) currentBody.removeChild(insertedNodes[rm].node);
            openNewPage(currentOrient);
            for (var ad = 0; ad < insertedNodes.length; ad++) {
                var n2 = insertedNodes[ad].node;
                if (ad === 0) markFirstOnPageClass(n2);
                currentBody.appendChild(n2);
            }
        }

        for (var k = 0; k < insertedNodes.length; k++) {
            if (insertedNodes[k].blk.anchorId) {
                anchorPageMap[insertedNodes[k].blk.anchorId] = pages.length;
            }
        }
        i = groupEnd;
    }

    return { pages: pages, anchorPageMap: anchorPageMap };
}

// ==========================================================================
// KOMPONEN UMUM: COVER, KOP, PENGESAHAN, TTD (+ OPSIONAL DINKES TITIK-TITIK)
// ==========================================================================

function buildCoverPage(opts, idData) {
    var page = createDocPageShell({ isCover: true, orientation: 'portrait', anchorId: 'anchor-cover' });
    var body = page.querySelector('.page-body');

    var subHtml = (opts.subjudul || '').trim()
        ? '<div class="cover-doc-subtitle">' + escapeHtml(opts.subjudul.trim()) + '</div>'
        : '';
    var penHtml = (opts.penyusun || '').trim()
        ? '<div class="cover-penyusun-lbl">Disusun Oleh :</div><div class="cover-penyusun-val">' + escapeHtml(opts.penyusun.trim()) + '</div>'
        : '';

    body.innerHTML =
        '<div class="book-cover-frame"><div class="book-cover-inner">' +
            '<div class="cover-top">' +
                '<div class="cover-doc-type">' + escapeHtml(opts.docKind || '') + '</div>' +
                '<div class="cover-doc-title">' + escapeHtml((opts.judul || '').trim().toUpperCase()) + '</div>' +
                subHtml +
                '<div class="cover-doc-nomor">Nomor : ' + escapeHtml(opts.nomor || '-') + '</div>' +
            '</div>' +
            '<div class="cover-middle">' +
                logoImgHtml('cover-logo', idData.logoSrc) +
                penHtml +
            '</div>' +
            '<div class="cover-bottom">' +
                '<div>' + escapeHtml(idData.pemda) + '</div>' +
                '<div>' + escapeHtml(idData.dinas) + '</div>' +
                '<div>' + escapeHtml(idData.puskesmas) + '</div>' +
                '<div class="cover-tahun">TAHUN ANGGARAN ' + escapeHtml(idData.tahunAnggaran) + '</div>' +
            '</div>' +
        '</div></div>';
    return page;
}

function buildKopHtml(idData) {
    var addrHtml = '';
    if (idData.alamat1) addrHtml += '<div class="ka-kop-addr">' + escapeHtml(idData.alamat1) + '</div>';
    if (idData.alamat2) addrHtml += '<div class="ka-kop-addr">' + escapeHtml(idData.alamat2) + '</div>';
    return '<div>' +
        '<div class="ka-kop-wrap">' +
            logoImgHtml('ka-kop-logo', idData.logoSrc) +
            '<div class="ka-kop-text">' +
                '<div class="ka-kop-pemda">' + escapeHtml(idData.pemda) + '</div>' +
                '<div class="ka-kop-dinas">' + escapeHtml(idData.dinas) + '</div>' +
                '<div class="ka-kop-pusk">' + escapeHtml(idData.puskesmas) + '</div>' +
                addrHtml +
            '</div>' +
        '</div>' +
        '<div class="ka-kop-double-line"></div>' +
    '</div>';
}

function buildSignatureGridHtml(leftRole, leftName, leftNip, rightRole, rightName, rightNip, kota, tanggal) {
    var lNameHtml = (leftName || '').trim()
        ? '<td class="pengesahan-sig-nama">' + escapeHtml(leftName) + '</td>'
        : '<td class="pengesahan-sig-blank">........................................</td>';
    var rNameHtml = (rightName || '').trim()
        ? '<td class="pengesahan-sig-nama">' + escapeHtml(rightName) + '</td>'
        : '<td class="pengesahan-sig-blank">........................................</td>';

    return '<table class="pengesahan-sig-grid">' +
        '<tr><td>Mengetahui,</td><td>' + escapeHtml(kota) + ', ' + escapeHtml(formatTanggalIndo(tanggal)) + '</td></tr>' +
        '<tr><td style="font-weight:bold;">' + escapeHtml(leftRole) + '</td><td style="font-weight:bold;">' + escapeHtml(rightRole) + '</td></tr>' +
        '<tr><td class="pengesahan-sig-space"></td><td class="pengesahan-sig-space"></td></tr>' +
        '<tr>' + lNameHtml + rNameHtml + '</tr>' +
        '<tr>' +
            '<td>' + ((leftNip || '').trim() ? 'NIP. ' + escapeHtml(leftNip) : 'NIP. ...................................') + '</td>' +
            '<td>' + ((rightNip || '').trim() ? 'NIP. ' + escapeHtml(rightNip) : 'NIP. ...................................') + '</td>' +
        '</tr>' +
    '</table>';
}

function buildOptionalDinkesSigHtml(idData) {
    var hasName = !!(idData.kaDinkes || '').trim();
    var hasNip = !!(idData.nipKaDinkes || '').trim();
    var nameHtml = hasName
        ? '<div class="pengesahan-sig-nama" style="font-size:10pt;">' + escapeHtml(idData.kaDinkes) + '</div>'
        : '<div class="pengesahan-sig-blank" style="font-size:10pt;">....................................................</div>';
    var nipHtml = hasNip
        ? '<div style="font-size:9.5pt;">NIP. ' + escapeHtml(idData.nipKaDinkes) + '</div>'
        : '<div style="font-size:9.5pt;">NIP. ...............................................</div>';

    return '<div class="dinkes-sig-wrap">' +
        '<div style="font-size:10pt;">Mengetahui / Mengesahkan,</div>' +
        '<div style="font-size:10pt; font-weight:bold;">Kepala ' + escapeHtml(idData.dinas) + ' Kabupaten ' + escapeHtml(idData.kota) + '</div>' +
        '<div style="height:18mm;"></div>' +
        nameHtml + nipHtml +
    '</div>';
}

function buildPengesahanPage(opts, idData, romanPageLabel) {
    var page = createDocPageShell({ orientation: 'portrait', footerText: romanPageLabel, anchorId: 'anchor-pengesahan' });
    var body = page.querySelector('.page-body');

    body.innerHTML =
        '<div class="front-section-title">LEMBAR PENGESAHAN</div>' +
        '<table class="pengesahan-meta-table">' +
            '<tr><td style="width:46mm; font-weight:bold;">Jenis Dokumen</td><td style="width:4mm;">:</td><td>' + escapeHtml(opts.docKind) + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Judul Dokumen</td><td>:</td><td style="font-weight:bold;">' + escapeHtml((opts.judul || '').trim().toUpperCase()) + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Nomor Dokumen</td><td>:</td><td>' + escapeHtml(opts.nomor || '-') + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Ruang Lingkup / Klaster</td><td>:</td><td>' + escapeHtml(idData.klasterUtama || '-') + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Rekapitulasi Anggaran</td><td>:</td><td style="font-weight:bold;">' + escapeHtml(opts.totalInfo || '-') + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Tahun Anggaran</td><td>:</td><td>' + escapeHtml(idData.tahunAnggaran) + ' (Data Dasar Tahun ' + escapeHtml(idData.tahunData) + ')</td></tr>' +
            '<tr><td style="font-weight:bold;">Tanggal Penetapan</td><td>:</td><td>' + escapeHtml(formatTanggalIndo(opts.tanggal)) + '</td></tr>' +
        '</table>' +
        '<p class="doc-para">' + escapeHtml(opts.statement || '') + '</p>' +
        buildSignatureGridHtml(
            'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
            idData.pjJabatan, idData.pjNama, idData.pjNip,
            idData.kota, opts.tanggal
        ) +
        (opts.showDinkes ? buildOptionalDinkesSigHtml(idData) : '');
    return page;
}

function insertPaginatedTOCPages(container, insertBeforeNode, tocEntries, startRomanNum) {
    var createdCount = 0;
    var currentPage = null;
    var currentBody = null;
    var currentTbody = null;
    var maxH = 0;

    function openTOCPage(isFirst) {
        var romLabel = toSmallRoman(startRomanNum + createdCount);
        currentPage = createDocPageShell({ orientation: 'portrait', footerText: romLabel, anchorId: isFirst ? 'anchor-toc' : '' });
        if (insertBeforeNode) container.insertBefore(currentPage, insertBeforeNode);
        else container.appendChild(currentPage);
        currentBody = currentPage.querySelector('.page-body');
        maxH = getAvailableBodyHeight(currentPage);

        if (isFirst) {
            var titleDiv = document.createElement('div');
            titleDiv.className = 'front-section-title';
            titleDiv.textContent = 'DAFTAR ISI';
            currentBody.appendChild(titleDiv);
        }

        var tbl = document.createElement('table');
        tbl.className = 'toc-table';
        tbl.innerHTML = '<tbody></tbody>';
        currentBody.appendChild(tbl);
        currentTbody = tbl.querySelector('tbody');
        createdCount++;
    }

    openTOCPage(true);

    for (var i = 0; i < tocEntries.length; i++) {
        var item = tocEntries[i];
        var tr = document.createElement('tr');
        tr.className = item.rowClass;
        tr.innerHTML = '<td>' + item.titleHtml + '</td><td class="toc-page-cell">' + escapeHtml(item.pageText) + '</td>';
        currentTbody.appendChild(tr);

        if (getCurrentBodyHeight(currentBody) > maxH && currentTbody.children.length > 1) {
            currentTbody.removeChild(tr);
            openTOCPage(false);
            currentTbody.appendChild(tr);
        }
    }
    return createdCount;
}

function appendLampiransToBlocks(blocks, lampirans, anchorPrefix) {
    var lamps = lampirans || [];
    for (var li = 0; li < lamps.length; li++) {
        var lp = lamps[li];
        var lpOrient = normalizeOrientation(lp.orientation);
        var lampLbl = lamps.length === 1 ? 'LAMPIRAN' : ('LAMPIRAN ' + getRoman(li));
        var lpTitle = (lp.judul || '').trim().toUpperCase();
        var lpHeaderHtml = lpTitle ? (lampLbl + '<br>' + escapeHtml(lpTitle)) : lampLbl;

        blocks.push({
            anchorId: (anchorPrefix || 'lamp') + '-' + li,
            orientation: lpOrient,
            pageBreakBefore: true,
            keepWithNext: true,
            html: '<div class="book-lamp-header">' + lpHeaderHtml + '</div>'
        });

        var lIntro = parseRichTextToBlocks(lp.intro, false, lpOrient);
        var hasTbl = (lp.tables && lp.tables.length > 0);
        if (hasTbl && lIntro.length > 0 && lIntro.length <= 2) {
            for (var k0 = 0; k0 < lIntro.length; k0++) lIntro[k0].keepWithNext = true;
        }
        for (var k = 0; k < lIntro.length; k++) blocks.push(lIntro[k]);

        var tbls = lp.tables || [];
        for (var t = 0; t < tbls.length; t++) {
            if (!tbls[t].cols || tbls[t].cols.length === 0) continue;
            blocks.push({
                isTable: true, orientation: lpOrient,
                tableTitle: (tbls[t].judul || '').trim(),
                cols: tbls[t].cols, rows: tbls[t].rows || []
            });
        }

        var lOutro = parseRichTextToBlocks(lp.outro, false, lpOrient);
        for (var k2 = 0; k2 < lOutro.length; k2++) blocks.push(lOutro[k2]);
    }
}

// ==========================================================================
// VISUAL GENERATOR AKAR PENYEBAB (1 METODE + 5 WHYS MENYATU)
// 1) Fishbone 5M+1E SVG (Duri Besar -> Duri Cabang Why 1-4 -> Duri Terkecil)
// 2) Pohon Masalah Bertingkat 5 Whys
// 3) Root Cause Analysis (RCA) Bertingkat 5 Whys
// ==========================================================================

function wrapSvgLines(str, maxChars, maxLines) {
    var words = String(str || '').trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return ['-'];
    var lines = [];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
        var test = cur ? (cur + ' ' + words[i]) : words[i];
        if (test.length <= maxChars) {
            cur = test;
        } else {
            if (cur) lines.push(cur);
            cur = words[i].length > maxChars ? words[i].slice(0, maxChars - 1) : words[i];
            if (lines.length >= maxLines - 1) break;
        }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 3) {
        lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(4, maxChars - 2)) + '..';
    }
    return lines;
}

function buildFishbone5WhySvgHtml(headText, branches) {
    var byCat = { Man: [], Method: [], Material: [], Machine: [], Money: [], Environment: [] };
    (branches || []).forEach(function (br) {
        var cat = byCat[br.kategori] ? br.kategori : 'Method';
        byCat[cat].push(br);
    });

    var topDefs = [
        { key: 'Man', label: 'MAN (SDM)', xEnd: 262, xOut: 218 },
        { key: 'Method', label: 'METHOD (METODE)', xEnd: 522, xOut: 478 },
        { key: 'Material', label: 'MATERIAL (BAHAN)', xEnd: 782, xOut: 738 }
    ];
    var botDefs = [
        { key: 'Machine', label: 'MACHINE (ALAT/IT)', xEnd: 262, xOut: 218 },
        { key: 'Money', label: 'MONEY (ANGGARAN)', xEnd: 522, xOut: 478 },
        { key: 'Environment', label: 'ENVIRONMENT', xEnd: 782, xOut: 738 }
    ];

    var svg = '<svg class="fishbone-svg" viewBox="0 0 980 470" xmlns="http://www.w3.org/2000/svg">';
    svg += '<rect x="0" y="0" width="980" height="470" fill="#ffffff"/>';

    // Tulang Belakang Utama (Spine)
    svg += '<line x1="18" y1="235" x2="788" y2="235" stroke="#000000" stroke-width="2.6"/>';
    svg += '<polygon points="786,229 802,235 786,241" fill="#000000"/>';

    // Kotak Kepala Ikan (Masalah Prioritas #1)
    svg += '<rect x="803" y="168" width="169" height="134" rx="5" fill="#e9ecef" stroke="#000000" stroke-width="2"/>';
    svg += '<text x="887" y="186" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#000000">MASALAH PRIORITAS #1:</text>';
    var headLines = wrapSvgLines(headText || 'Masalah Prioritas Utama', 22, 5);
    for (var hl = 0; hl < headLines.length; hl++) {
        svg += '<text x="887" y="' + (205 + hl * 16) + '" text-anchor="middle" font-size="10.2" font-weight="bold" fill="#000000">' + escapeHtml(headLines[hl]) + '</text>';
    }

    function drawCategoryZone(def, isTop) {
        var yOut = isTop ? 34 : 436;
        var ySpine = 235;
        // Duri Besar (Tulang Kategori)
        svg += '<line x1="' + def.xOut + '" y1="' + yOut + '" x2="' + def.xEnd + '" y2="' + ySpine + '" stroke="#000000" stroke-width="2"/>';
        var hdrY = isTop ? 8 : 438;
        svg += '<rect x="' + (def.xOut - 66) + '" y="' + hdrY + '" width="132" height="24" rx="3" fill="#e9ecef" stroke="#000000" stroke-width="1.2"/>';
        svg += '<text x="' + def.xOut + '" y="' + (hdrY + 15.5) + '" text-anchor="middle" font-size="9.5" font-weight="bold" fill="#000000">' + escapeHtml(def.label) + '</text>';

        var catBranches = (byCat[def.key] || []).slice(0, 2);
        if (catBranches.length === 0) {
            var emptyY = isTop ? 132 : 340;
            svg += '<text x="' + (def.xOut - 22) + '" y="' + emptyY + '" text-anchor="end" font-size="8.5" font-style="italic" fill="#666666">(Belum ada cabang)</text>';
            return;
        }

        var colLeft = def.xEnd - 252;
        var zoneYStart = isTop ? 44 : 248;
        var zoneHeight = 178;

        for (var bi = 0; bi < catBranches.length; bi++) {
            var br = catBranches[bi];
            var chain = getBranchWhyChain(br);
            var deep = getBranchDeepestWhy(br);
            var subH = zoneHeight / catBranches.length;
            var bandTop = zoneYStart + bi * subH;

            // Tentukan titik sambung ke duri besar
            var yMed = bandTop + (catBranches.length === 1 ? 26 : 18);
            var ratio = (yMed - yOut) / (ySpine - yOut);
            var xJoin = def.xOut + ratio * (def.xEnd - def.xOut);

            // 1. Duri Menengah (Why 1)
            svg += '<line x1="' + (colLeft + 6) + '" y1="' + yMed + '" x2="' + xJoin + '" y2="' + yMed + '" stroke="#000000" stroke-width="1.3"/>';
            var w1Txt = chain.length > 0 ? ('W1: ' + chain[0].text) : ('W1: ' + (br.faktor || '-'));
            var w1Lines = wrapSvgLines(w1Txt, 32, 2);
            for (var l1 = 0; l1 < w1Lines.length; l1++) {
                svg += '<text x="' + (xJoin - 6) + '" y="' + (yMed - 4 - (w1Lines.length - 1 - l1) * 10) + '" text-anchor="end" font-size="8" fill="#000000">' + escapeHtml(w1Lines[l1]) + '</text>';
            }

            // 2. Duri Cabang Menengah (Why 2 .. Why N-1) bila ada (khusus 1 cabang agar luas & jelas)
            var yPrev = yMed;
            var xBranchAnchor = colLeft + 26;
            if (catBranches.length === 1 && chain.length >= 3) {
                var midSteps = chain.slice(1, chain.length - 1).slice(0, 3);
                for (var ms = 0; ms < midSteps.length; ms++) {
                    var yStep = yMed + 26 + ms * 26;
                    svg += '<polyline points="' + (xBranchAnchor + 14) + ',' + yPrev + ' ' + xBranchAnchor + ',' + yStep + ' ' + (xJoin - 8) + ',' + yStep + '" fill="none" stroke="#333333" stroke-width="0.95"/>';
                    var midTxt = 'W' + midSteps[ms].level + ': ' + midSteps[ms].text;
                    var midL = wrapSvgLines(midTxt, 30, 1)[0];
                    svg += '<text x="' + (xJoin - 10) + '" y="' + (yStep - 3) + '" text-anchor="end" font-size="7.7" fill="#111111">' + escapeHtml(midL) + '</text>';
                    yPrev = yStep;
                }
            } else if (catBranches.length === 2 && chain.length >= 3) {
                var midStepCompact = chain[Math.floor((chain.length - 1) / 2)];
                var yComp = yMed + 16;
                svg += '<line x1="' + (xBranchAnchor + 10) + '" y1="' + yMed + '" x2="' + xBranchAnchor + '" y2="' + yComp + '" stroke="#444444" stroke-width="0.9"/>';
                svg += '<text x="' + (xJoin - 10) + '" y="' + (yComp + 1) + '" text-anchor="end" font-size="7.2" fill="#333333">' + escapeHtml(wrapSvgLines('W' + midStepCompact.level + ': ' + midStepCompact.text, 31, 1)[0]) + '</text>';
                yPrev = yComp;
            }

            // 3. DURI TERKECIL (Why Terdalam = Penyebab Diduga Dominan — Kotak Tegas + Kode)
            var boxW = Math.max(150, Math.floor(xJoin - colLeft - 14));
            var boxH = catBranches.length === 1 ? 46 : 36;
            var boxY = bandTop + subH - boxH - 4;
            var boxX = colLeft + 4;

            // Garis ranting halus penghubung ke duri terkecil
            svg += '<polyline points="' + (xBranchAnchor + 6) + ',' + yPrev + ' ' + (boxX + boxW + 6) + ',' + (boxY + boxH / 2) + ' ' + (boxX + boxW) + ',' + (boxY + boxH / 2) + '" fill="none" stroke="#000000" stroke-width="1.2" stroke-dasharray="3,2"/>';
            svg += '<rect x="' + boxX + '" y="' + boxY + '" width="' + boxW + '" height="' + boxH + '" rx="3" fill="#f3f4f6" stroke="#000000" stroke-width="1.35"/>';

            var leafTag = '[' + (br.kode || 'A') + ' | W' + (deep.level || 1) + '] ';
            var leafLines = wrapSvgLines(leafTag + (deep.text || '-'), 29, catBranches.length === 1 ? 3 : 2);
            for (var ll = 0; ll < leafLines.length; ll++) {
                svg += '<text x="' + (boxX + 5) + '" y="' + (boxY + 12 + ll * 11) + '" text-anchor="start" font-size="7.8" font-weight="bold" fill="#000000">' + escapeHtml(leafLines[ll]) + '</text>';
            }
        }
    }

    for (var t = 0; t < topDefs.length; t++) drawCategoryZone(topDefs[t], true);
    for (var b = 0; b < botDefs.length; b++) drawCategoryZone(botDefs[b], false);

    svg += '</svg>';
    return '<div class="fishbone-svg-wrap">' + svg +
        '<div class="fishbone-legend"><strong>Keterangan Hierarki 5 Whys:</strong> Duri Besar = Kategori 5M+1E &rarr; Duri Menengah = W1 s.d. W4 (pendalaman berjenjang) &rarr; <strong>Kotak Berbingkai Tebal [Kode | W-terdalam] = Duri Terkecil (Penyebab Diduga Dominan)</strong> yang otomatis diuji/ditetapkan pada Sub-Bab D.</div>' +
    '</div>';
}

function buildTreeOrRcaDiagramHtml(akarObj) {
    var isTree = (akarObj.method === 'tree');
    var branches = akarObj.branches || [];
    var html = '<div class="tree-rca-box">';

    if (isTree) {
        var dampakArr = String(akarObj.treeDampak || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (dampakArr.length === 0) dampakArr = ['-'];
        html += '<div class="tree-level"><div class="tree-level-label">1. DAMPAK / AKIBAT (TAJUK POHON MASALAH)</div><div class="tree-nodes-row">' +
            dampakArr.map(function (d) { return '<div class="tree-node" style="text-align:center;">' + escapeHtml(d) + '</div>'; }).join('') +
        '</div></div><div class="tree-arrow-down">&#8593; &nbsp; &#8593; &nbsp; &#8593;</div>';
    }

    html += '<div class="tree-level"><div class="tree-level-label">' + (isTree ? '2. MASALAH INTI (BATANG POHON)' : '1. KEJADIAN / MASALAH INTI (RCA)') + '</div>' +
        '<div class="tree-nodes-row"><div class="tree-node is-core">' + escapeHtml(akarObj.head || '-') + '</div></div></div>' +
        '<div class="tree-arrow-down">&#8593; &nbsp; &#8593; &nbsp; &#8593;</div>';

    html += '<div class="tree-level"><div class="tree-level-label">' + (isTree ? '3. PENELUSURAN AKAR BERJENJANG 5 WHYS HINGGA AKAR TERDALAM (DIDUGA DOMINAN)' : '2. FAKTOR KONTRIBUTOR &amp; PENDALAMAN 5 WHYS HINGGA ROOT CAUSE TERDALAM') + '</div><div class="tree-nodes-row">';
    if (branches.length === 0) {
        html += '<div class="tree-node">Belum ada cabang analisis.</div>';
    } else {
        for (var i = 0; i < branches.length; i++) {
            var br = branches[i];
            var chain = getBranchWhyChain(br);
            var deep = getBranchDeepestWhy(br);
            var stepsHtml = '';
            for (var s = 0; s < chain.length; s++) {
                var isLast = (s === chain.length - 1);
                stepsHtml += '<div style="margin-top:2px;' + (isLast ? 'font-weight:bold; background:#e9ecef; padding:2px 4px; border:0.6pt solid #000;' : '') + '">' +
                    (isLast ? ('[' + escapeHtml(br.kode) + ' | W' + chain[s].level + ' — Diduga Dominan]: ') : ('W' + chain[s].level + ': ')) +
                    escapeHtml(chain[s].text) +
                '</div>';
            }
            html += '<div class="tree-node is-root-leaf">' +
                '<div style="font-weight:bold; border-bottom:0.6pt solid #444; padding-bottom:2px; margin-bottom:2px;">' +
                    escapeHtml(br.kode || ('A' + (i + 1))) + ' — ' + escapeHtml(br.faktor || br.kategori || '-') +
                '</div>' +
                (stepsHtml || '<div>' + escapeHtml(deep.text || '-') + '</div>') +
            '</div>';
        }
    }
    html += '</div></div></div>';
    return html;
}

// ==========================================================================
// RENDERER 1: DOKUMEN RUK LENGKAP BERBASIS TQM
// ==========================================================================

function renderRukPreview(container, idData) {
    var ruk = state.ruk;
    var nomor = (ruk.nomorLengkap || '').trim() || assembleNomor(ruk.kodeDepan, ruk.noUrut, ruk.kodeUnit, ruk.tahunNomor);
    var pageCount = 0;
    var frontEntries = [];
    var romanCounter = 1;

    var rukRows = ruk.matriks || [];
    var totalUsulan = 0, totalFinal = 0, cntFinal = 0, cntNonBudget = 0, cntInteg = 0;
    for (var i = 0; i < rukRows.length; i++) {
        var amt = computeRowAmount(rukRows[i]);
        totalUsulan += amt;
        if (rukRows[i].statusFinal === 'Disetujui Final') {
            cntFinal++;
            totalFinal += amt;
        }
        if (rukRows[i].kategoriAnggaran === 'Non-Anggaran') cntNonBudget++;
        if (rukRows[i].kategoriAnggaran === 'Terintegrasi') cntInteg++;
    }

    if (ruk.showCover) {
        container.appendChild(buildCoverPage({
            docKind: 'RENCANA USULAN KEGIATAN (RUK)',
            judul: ruk.judul, subjudul: ruk.subjudul, nomor: nomor, penyusun: ruk.penyusun
        }, idData));
        pageCount++;
    }

    if (ruk.showPengesahan) {
        var pLbl = toSmallRoman(romanCounter++);
        container.appendChild(buildPengesahanPage({
            docKind: 'Rencana Usulan Kegiatan (RUK) Berbasis TQM',
            judul: ruk.judul, nomor: nomor, tanggal: ruk.tanggal,
            showDinkes: !!ruk.showTtdDinkes,
            totalInfo: formatRupiah(totalUsulan) + ' (Disetujui Final: ' + formatRupiah(totalFinal) + ' | ' + cntFinal + ' dari ' + rukRows.length + ' Kegiatan)',
            statement: 'Dokumen Rencana Usulan Kegiatan (RUK) Tahun Anggaran ' + idData.tahunAnggaran + ' ini disusun melalui tahapan siklus Total Quality Management (TQM) secara objektif dan disahkan sebagai dasar penyusunan RPK Tahunan, RPK Bulanan, dan pengendalian Perubahan RPK Bulanan di lingkungan ' + idData.puskesmas + '.'
        }, idData, pLbl));
        frontEntries.push({ rowClass: 'toc-row-bab', titleHtml: 'LEMBAR PENGESAHAN', pageText: pLbl });
        pageCount++;
    }

    var tocStartRoman = romanCounter;
    if (ruk.showDaftarIsi) {
        frontEntries.push({ rowClass: 'toc-row-bab', titleHtml: 'DAFTAR ISI', pageText: toSmallRoman(tocStartRoman) });
    }

    var blocks = [];
    var oMas  = normalizeOrientation(ruk.orientasi.masalah);
    var oUsg  = normalizeOrientation(ruk.orientasi.usg);
    var oAkar = normalizeOrientation(ruk.orientasi.akar);
    var oVer  = normalizeOrientation(ruk.orientasi.verifikasi);
    var oSol  = normalizeOrientation(ruk.orientasi.solusi);
    var o4w   = normalizeOrientation(ruk.orientasi.plan4w2h);
    var oMat  = normalizeOrientation(ruk.orientasi.matriks);

    // KOP & HEADER NASKAH
    if (ruk.showKop) {
        blocks.push({ anchorId: 'anchor-kop', orientation: 'portrait', keepWithNext: true, html: buildKopHtml(idData) });
    }
    if (ruk.showKop || !ruk.showCover) {
        blocks.push({
            anchorId: ruk.showKop ? '' : 'anchor-kop',
            orientation: 'portrait', keepWithNext: true,
            html: '<div class="ka-header-title-block">' +
                '<div class="ka-header-kind">RENCANA USULAN KEGIATAN (RUK) BERBASIS TQM</div>' +
                '<div class="ka-header-title">' + escapeHtml((ruk.judul || '').trim().toUpperCase()) + '</div>' +
                (ruk.subjudul ? '<div class="ka-header-sub">' + escapeHtml(ruk.subjudul) + '</div>' : '') +
                '<div class="ka-header-nomor">Nomor : ' + escapeHtml(nomor) + '</div>' +
            '</div>'
        });
        blocks.push({
            orientation: 'portrait', keepWithNext: !!ruk.showRingkasan,
            html: '<table class="ka-meta-strip"><tr>' +
                '<td style="width:55%;"><strong>Unit / Klaster:</strong> ' + escapeHtml(idData.klasterUtama) + '</td>' +
                '<td style="width:45%;"><strong>Tahun Perencanaan:</strong> ' + escapeHtml(idData.tahunAnggaran) + ' (Data ' + escapeHtml(idData.tahunData) + ')</td>' +
            '</tr><tr>' +
                '<td><strong>Usulan / Final ke RPK:</strong> ' + formatRupiah(totalUsulan) + ' / ' + formatRupiah(totalFinal) + '</td>' +
                '<td><strong>Tanggal Penetapan:</strong> ' + escapeHtml(formatTanggalIndo(ruk.tanggal)) + '</td>' +
            '</tr></table>'
        });
    }

    // RINGKASAN EKSEKUTIF TQM (SECTION TERPISAH SEBELUM BAB I)
    if (ruk.showRingkasan) {
        var usgMetaTop = getUsgRankedMeta(ruk.usg);
        var topProblemText = usgMetaTop.topIdx >= 0 ? ruk.usg.rows[usgMetaTop.topIdx].masalah : '-';
        var chosenSols = (ruk.solusi || []).filter(function (s) { return s.terpilih; }).map(function (s, idx) {
            return (idx + 1) + '. [' + (s.kodeAkar || '-') + '] ' + s.alternatif;
        }).join('\n') || '-';

        blocks.push({
            anchorId: 'ruk-ringkasan', orientation: 'portrait', keepWithNext: true,
            html: '<div class="ka-exec-header">RINGKASAN EKSEKUTIF PERENCANAAN RUK BERBASIS TQM</div>'
        });
        blocks.push({
            isTable: true, orientation: 'portrait', tableClass: 'ka-summary-table',
            cols: ['Tahap Siklus TQM', 'Ringkasan Hasil Analisis & Keputusan Perencanaan'],
            rows: [
                { cells: [{ text: '1. Masalah Prioritas (#1 ' + (ruk.usg.method === 'usgf' ? 'USGF' : 'USG') + ')', className: 'ka-sum-aspect' }, { text: topProblemText }] },
                { cells: [{ text: '2. Tema & Judul Perbaikan', className: 'ka-sum-aspect' }, { text: (ruk.perumusan.temaPerbaikan || '-') + '\nJudul: ' + (ruk.perumusan.judulPerbaikan || '-') }] },
                { cells: [{ text: '3. Target Initial Goal (SMART)', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smartNarasi || '-' }] },
                { cells: [{ text: '4. Akar Terbukti Dominan', className: 'ka-sum-aspect' }, { text: ruk.verifikasi.kesimpulan || '-' }] },
                { cells: [{ text: '5. Solusi Terpilih (CARL)', className: 'ka-sum-aspect' }, { text: chosenSols }] },
                { cells: [{ text: '6. Rekapitulasi Usulan RUK', className: 'ka-sum-aspect' }, { text: rukRows.length + ' Usulan Kegiatan (' + cntFinal + ' Disetujui Final ke RPK Tahunan; termasuk ' + cntNonBudget + ' Non-Anggaran & ' + cntInteg + ' Terintegrasi).\nTotal Usulan: ' + formatRupiah(totalUsulan) + ' | Pagu Final: ' + formatRupiah(totalFinal) + '.' }] }
            ]
        });
    }

    // BAB I. PENDAHULUAN
    blocks.push({
        anchorId: 'ruk-bab1', orientation: 'portrait', pageBreakBefore: !!ruk.showRingkasan, keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB I<br>PENDAHULUAN</div>'
    });
    var bab1Subs = [
        { id: 'ruk-b1a', title: 'A. Latar Belakang', text: ruk.pendahuluan.latarBelakang },
        { id: 'ruk-b1b', title: 'B. Tujuan Umum dan Tujuan Khusus', text: ruk.pendahuluan.tujuan },
        { id: 'ruk-b1c', title: 'C. Visi, Misi, Tata Nilai dan Dasar Hukum', text: ruk.pendahuluan.visiRegulasi },
        { id: 'ruk-b1d', title: 'D. Gambaran Umum Wilayah Kerja', text: ruk.pendahuluan.profilSingkat }
    ];
    for (var b1 = 0; b1 < bab1Subs.length; b1++) {
        blocks.push({ anchorId: bab1Subs[b1].id, orientation: 'portrait', keepWithNext: true, html: '<div class="ka-sub-header">' + bab1Subs[b1].title + '</div>' });
        var pBlks = parseRichTextToBlocks(bab1Subs[b1].text, true, 'portrait');
        for (var pb = 0; pb < pBlks.length; pb++) blocks.push(pBlks[pb]);
    }

    // BAB II. ANALISIS MASALAH & PENETAPAN PRIORITAS
    blocks.push({
        anchorId: 'ruk-bab2', orientation: oMas, pageBreakBefore: !!ruk.babNewPage, keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB II<br>ANALISIS MASALAH DAN PENETAPAN PRIORITAS</div>'
    });

    // II.A Daftar Masalah Potensial
    blocks.push({ anchorId: 'ruk-b2a', orientation: oMas, keepWithNext: true, html: '<div class="ka-sub-header">A. Daftar Masalah Potensial Multi-Sumber</div>' });
    var potRows = (ruk.potensial || []).map(function (p, idx) {
        return {
            anchorId: 'ruk-pot-' + idx,
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: p.sumber || '-' },
                { text: p.klaster || '-' },
                { text: p.uraian || '-' },
                { text: p.target || '-', className: 'center-cell' },
                { text: p.capaian || '-', className: 'center-cell' },
                { text: p.gap || '-', className: 'center-cell' },
                { text: p.masukIdentifikasi ? 'Masuk Identifikasi' : 'Dipantau Rutin', className: 'center-cell' }
            ]
        };
    });
    blocks.push({
        isTable: true, orientation: oMas, tableClass: 'dense-table',
        tableTitle: 'Tabel 2.1 Daftar Masalah Potensial Berdasarkan Capaian Kinerja dan Masukan Tahun ' + idData.tahunData,
        cols: ['No', 'Sumber Data / Masukan', 'Klaster / Unit', 'Uraian Masalah Potensial', 'Target', 'Capaian', 'Gap', 'Tindak Lanjut'],
        rows: potRows
    });

    // II.B Identifikasi Masalah
    blocks.push({ anchorId: 'ruk-b2b', orientation: oMas, keepWithNext: true, html: '<div class="ka-sub-header">B. Identifikasi Masalah (Kesenjangan Kinerja dan Dampak)</div>' });
    var idRows = (ruk.identifikasi || []).map(function (im, idx) {
        return {
            anchorId: 'ruk-ident-' + idx,
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: im.sumber || '-' },
                { text: im.klaster || '-' },
                { text: im.masalah || '-' },
                { text: im.target || '-', className: 'center-cell' },
                { text: im.capaian || '-', className: 'center-cell' },
                { text: im.gap || '-', className: 'center-cell' },
                { text: im.dampak || '-' }
            ]
        };
    });
    blocks.push({
        isTable: true, orientation: oMas, tableClass: 'dense-table',
        tableTitle: 'Tabel 2.2 Matriks Identifikasi Masalah Terpilih Tahun ' + idData.tahunData,
        cols: ['No', 'Sumber', 'Klaster / Unit', 'Pernyataan Masalah Teridentifikasi', 'Target', 'Capaian', 'Gap', 'Dampak Jika Tidak Ditangani'],
        rows: idRows
    });

    // II.C Prioritas Masalah (USG / USGF)
    var isUsgf = (ruk.usg.method === 'usgf');
    var usgMeta = getUsgRankedMeta(ruk.usg);
    blocks.push({
        anchorId: 'ruk-b2c', orientation: oUsg, keepWithNext: true,
        html: '<div class="ka-sub-header">C. Penetapan Prioritas Masalah (Metode ' + (isUsgf ? 'USGF' : 'USG') + ' — Skala 1–5, ' + (ruk.usg.formula === 'mul' ? 'Perkalian' : 'Penjumlahan') + ')</div>'
    });
    var usgCols = isUsgf
        ? ['No', 'Klaster / Unit', 'Uraian Masalah', 'U', 'S', 'G', 'F', 'Skor', 'Rank', 'Justifikasi Skoring']
        : ['No', 'Klaster / Unit', 'Uraian Masalah', 'U', 'S', 'G', 'Skor', 'Rank', 'Justifikasi Skoring'];
    var usgTableRows = (ruk.usg.rows || []).map(function (r, idx) {
        var rk = usgMeta.rankByIdx[idx];
        var sc = usgMeta.scoreByIdx[idx];
        var cells = [
            { text: String(idx + 1), className: 'center-cell' },
            { text: r.klaster || '-' },
            { text: r.masalah || '-' },
            { text: String(clampScore(r.u)), className: 'center-cell' },
            { text: String(clampScore(r.s)), className: 'center-cell' },
            { text: String(clampScore(r.g)), className: 'center-cell' }
        ];
        if (isUsgf) cells.push({ text: String(clampScore(r.f)), className: 'center-cell' });
        cells.push({ text: String(sc), className: 'center-cell' });
        cells.push({ text: 'Rank #' + rk, className: 'center-cell' });
        cells.push({ text: r.keterangan || '-' });
        return { anchorId: 'ruk-usg-' + idx, rowClass: rk === 1 ? 'rank-1-row' : '', cells: cells };
    });
    blocks.push({
        isTable: true, orientation: oUsg, tableClass: 'dense-table',
        tableTitle: 'Tabel 2.3 Matriks Penetapan Prioritas Masalah Metode ' + (isUsgf ? 'USGF' : 'USG') + ' (Peringkat #1 Ditetapkan Sebagai Masalah Prioritas)',
        cols: usgCols, rows: usgTableRows
    });

    // BAB III. PERUMUSAN MASALAH, SMART GOAL, AKAR PENYEBAB & VERIFIKASI
    blocks.push({
        anchorId: 'ruk-bab3', orientation: 'portrait', pageBreakBefore: !!ruk.babNewPage, keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB III<br>PERUMUSAN MASALAH, TARGET SMART DAN ANALISIS AKAR PENYEBAB</div>'
    });

    blocks.push({ anchorId: 'ruk-b3a', orientation: 'portrait', keepWithNext: true, html: '<div class="ka-sub-header">A. Perumusan Masalah Prioritas (#1), Tema dan Judul Perbaikan</div>' });
    blocks.push({
        orientation: 'portrait', keepWithNext: false,
        html: '<div class="tqm-highlight-box">' +
            '<div class="tqm-highlight-title">1. Rumusan Masalah Prioritas (4W + 1H)</div>' +
            '<div class="tqm-highlight-body">' + escapeHtml(ruk.perumusan.rumusanMasalah || '-') + '</div>' +
            '<div class="tqm-highlight-title" style="margin-top:2.5mm;">2. Topik / Tema dan Judul Proyek Perbaikan</div>' +
            '<div class="tqm-highlight-body"><strong>Tema Perbaikan:</strong> ' + escapeHtml(ruk.perumusan.temaPerbaikan || '-') + '\n<strong>Judul Perbaikan:</strong> ' + escapeHtml(ruk.perumusan.judulPerbaikan || '-') + '</div>' +
        '</div>'
    });

    blocks.push({ anchorId: 'ruk-b3b', orientation: 'portrait', keepWithNext: true, html: '<div class="ka-sub-header">B. Penetapan Target Initial Goal (Prinsip SMART)</div>' });
    blocks.push({
        isTable: true, orientation: 'portrait', tableClass: 'ka-summary-table',
        tableTitle: 'Tabel 3.1 Penjabaran Target Initial Goal Berdasarkan Prinsip SMART',
        cols: ['Kriteria SMART', 'Uraian Target Perbaikan Terukur'],
        rows: [
            { cells: [{ text: 'S — Specific (Spesifik)', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smart.s || '-' }] },
            { cells: [{ text: 'M — Measurable (Terukur)', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smart.m || '-' }] },
            { cells: [{ text: 'A — Achievable (Dapat Dicapai)', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smart.a || '-' }] },
            { cells: [{ text: 'R — Relevant (Relevan)', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smart.r || '-' }] },
            { cells: [{ text: 'T — Time-bound (Batas Waktu)', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smart.t || '-' }] },
            { rowClass: 'rank-1-row', cells: [{ text: 'Initial Goal (Ringkas)', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smartNarasi || '-' }] }
        ]
    });

    // III.C Analisis Akar Penyebab (1 METODE TERPILIH + PENDALAMAN 5 WHYS MENYATU)
    var akarMethod = ruk.akar.method || 'fishbone';
    var akarMethodLabel = akarMethod === 'tree'
        ? 'Pohon Masalah (Problem Tree) Menyatu 5 Whys'
        : (akarMethod === 'rca' ? 'Root Cause Analysis (RCA) Menyatu 5 Whys' : 'Diagram Fishbone (Ishikawa 5M + 1E) Menyatu 5 Whys');

    blocks.push({
        anchorId: 'ruk-b3c', orientation: oAkar, keepWithNext: true,
        html: '<div class="ka-sub-header">C. Analisis Akar Penyebab Masalah (' + akarMethodLabel + ')</div>'
    });
    blocks.push({
        orientation: oAkar, keepWithNext: true,
        html: '<div class="doc-table-caption">Gambar 3.1 Visualisasi ' + akarMethodLabel + ' (Duri Besar hingga Duri Terkecil / Penyebab Diduga Dominan)</div>'
    });
    blocks.push({
        orientation: oAkar, keepWithNext: false,
        html: akarMethod === 'fishbone'
            ? buildFishbone5WhySvgHtml(ruk.akar.head, ruk.akar.branches)
            : buildTreeOrRcaDiagramHtml(ruk.akar)
    });

    // Tabel Rinci Pendalaman 5 Whys yang Menyatu dengan Diagram
    var brRows = (ruk.akar.branches || []).map(function (br, idx) {
        var deep = getBranchDeepestWhy(br);
        return {
            anchorId: 'ruk-akar-' + idx,
            cells: [
                { text: br.kode || ('A' + (idx + 1)), className: 'center-cell', style: 'font-weight:bold;' },
                { text: akarMethod === 'fishbone' ? (br.kategori || '-') : (br.faktor || br.kategori || '-') },
                { text: br.w1 || '-' },
                { text: br.w2 || '-' },
                { text: br.w3 || '-' },
                { text: br.w4 || '-' },
                { text: br.w5 || '-' },
                { text: '[W' + (deep.level || 1) + '] ' + (deep.text || '-'), style: 'font-weight:bold; background:#f3f4f6;' }
            ]
        };
    });
    blocks.push({
        isTable: true, orientation: oAkar, tableClass: 'dense-table',
        tableTitle: 'Tabel 3.2 Matriks Pendalaman 5 Whys pada ' + akarMethodLabel + ' (Ujung Terdalam = Penyebab Diduga Dominan)',
        cols: ['Kode', akarMethod === 'fishbone' ? 'Kategori 5M+1E' : 'Faktor / Cabang', 'Why 1', 'Why 2', 'Why 3', 'Why 4', 'Why 5', 'Duri Terkecil (Diduga Dominan)'],
        rows: brRows
    });

    // III.D Verifikasi Akar Penyebab Diduga Dominan (Opsional — 1 Metode Ringkas)
    var vf = ruk.verifikasi;
    var vfMethodTitle = !vf.needTest
        ? 'Penetapan Langsung Akar Penyebab Dominan (Tanpa Uji Tambahan)'
        : (vf.method === 'korelasi' ? 'Hasil Uji Korelasi Akar Penyebab Diduga Dominan' : 'Hasil Uji Fakta Lapangan Akar Penyebab Diduga Dominan');

    blocks.push({
        anchorId: 'ruk-b3d', orientation: oVer, keepWithNext: true,
        html: '<div class="ka-sub-header">D. ' + vfMethodTitle + '</div>'
    });

    if (vf.needTest) {
        var isKor = (vf.method === 'korelasi');
        var vfRows = (vf.rows || []).map(function (r, idx) {
            return {
                anchorId: 'ruk-verif-' + idx,
                rowClass: r.terbuktiDominan ? 'rank-1-row' : '',
                cells: [
                    { text: r.kode || String(idx + 1), className: 'center-cell' },
                    { text: r.kategori || '-' },
                    { text: r.penyebabDiduga || '-' },
                    { text: r.kesimpulan || '-', className: 'center-cell' },
                    { text: r.faktaGap || '-' },
                    { text: r.terbuktiDominan ? 'TERBUKTI DOMINAN' : 'Bukan Dominan', className: 'center-cell' }
                ]
            };
        });
        blocks.push({
            isTable: true, orientation: oVer, tableClass: 'dense-table',
            tableTitle: 'Tabel 3.3 Ringkasan ' + (isKor ? 'Uji Korelasi' : 'Uji Fakta Lapangan') + ' Penyebab Diduga Dominan (Ditarik dari Duri Terkecil Tahap C)',
            cols: ['Kode', 'Faktor', 'Penyebab Diduga Dominan (Duri Terkecil)', isKor ? 'Hasil Korelasi' : 'Hasil Cek Fakta', 'Fakta Lapangan / Besaran Gap & Kondisi', 'Status Penetapan'],
            rows: vfRows
        });
    } else {
        var vfSimpleRows = (vf.rows || []).map(function (r, idx) {
            return {
                anchorId: 'ruk-verif-' + idx,
                rowClass: r.terbuktiDominan ? 'rank-1-row' : '',
                cells: [
                    { text: r.kode || String(idx + 1), className: 'center-cell' },
                    { text: r.kategori || '-' },
                    { text: r.penyebabDiduga || '-' },
                    { text: r.terbuktiDominan ? 'DITETAPKAN DOMINAN' : 'Tidak Dipilih', className: 'center-cell' }
                ]
            };
        });
        blocks.push({
            isTable: true, orientation: oVer, tableClass: 'dense-table',
            tableTitle: 'Tabel 3.3 Penetapan Akar Penyebab Dominan dari Duri Terkecil 5 Whys (Tanpa Uji Tambahan)',
            cols: ['Kode', 'Faktor', 'Penyebab Diduga Dominan (Duri Terkecil)', 'Status Penetapan'],
            rows: vfSimpleRows
        });
    }

    blocks.push({
        orientation: oVer, keepWithNext: false,
        html: '<div class="tqm-highlight-box">' +
            '<div class="tqm-highlight-title">Kesimpulan Akar Penyebab Terbukti Dominan Terpilih</div>' +
            '<div class="tqm-highlight-body">' + escapeHtml(vf.kesimpulan || '-') + '</div>' +
        '</div>'
    });

    // BAB IV. PEMILIHAN SOLUSI & PERENCANAAN PERBAIKAN 4W + 2H
    blocks.push({
        anchorId: 'ruk-bab4', orientation: oSol, pageBreakBefore: !!ruk.babNewPage, keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB IV<br>PEMILIHAN SOLUSI DAN PERENCANAAN PERBAIKAN (4W + 2H)</div>'
    });

    blocks.push({ anchorId: 'ruk-b4a', orientation: oSol, keepWithNext: true, html: '<div class="ka-sub-header">A. Evaluasi Alternatif Solusi dan Penetapan Solusi Terpilih (Matriks CARL)</div>' });
    var carlMeta = getCarlRankedMeta(ruk.solusi);
    var solRows = (ruk.solusi || []).map(function (s, idx) {
        return {
            anchorId: 'ruk-sol-' + idx,
            rowClass: s.terpilih ? 'rank-1-row' : '',
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: (s.kodeAkar ? '[' + s.kodeAkar + '] ' : '') + (s.akarRef || '-') },
                { text: s.alternatif || '-' },
                { text: String(clampScore(s.c)), className: 'center-cell' },
                { text: String(clampScore(s.a)), className: 'center-cell' },
                { text: String(clampScore(s.r)), className: 'center-cell' },
                { text: String(clampScore(s.l)), className: 'center-cell' },
                { text: String(carlMeta.scoreByIdx[idx]), className: 'center-cell' },
                { text: '#' + carlMeta.rankByIdx[idx], className: 'center-cell' },
                { text: s.terpilih ? 'TERPILIH' : 'Ditunda', className: 'center-cell' },
                { text: s.alasan || '-' }
            ]
        };
    });
    blocks.push({
        isTable: true, orientation: oSol, tableClass: 'dense-table',
        tableTitle: 'Tabel 4.1 Matriks Seleksi Alternatif Solusi Metode CARL (Mengacu Akar Penyebab Terbukti Dominan)',
        cols: ['No', 'Kode & Akar Terbukti Dominan', 'Alternatif Solusi', 'C', 'A', 'R', 'L', 'Skor', 'Rank', 'Status', 'Alasan Penetapan'],
        rows: solRows
    });

    // IV.B Rencana Perbaikan 4W + 2H
    blocks.push({ anchorId: 'ruk-b4b', orientation: o4w, keepWithNext: true, html: '<div class="ka-sub-header">B. Perencanaan Perbaikan Berbasis Prinsip 4W + 2H (Masing-Masing Solusi Terpilih)</div>' });
    var p4Rows = (ruk.plan4w2h || []).map(function (p, idx) {
        return {
            anchorId: 'ruk-4w2h-' + idx,
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: (p.kodeAkar ? '[' + p.kodeAkar + '] ' : '') + 'Akar: ' + (p.akarRef || '-') + '\nSolusi: ' + (p.solusiRef || '-') },
                { text: p.what || '-' },
                { text: p.who || '-' },
                { text: p.when || '-' },
                { text: p.where || '-' },
                { text: p.how || '-' },
                { text: (p.howMuch || '-') + '\n[' + (p.kategori || 'Beranggaran') + ']' }
            ]
        };
    });
    blocks.push({
        isTable: true, orientation: o4w, tableClass: 'dense-table',
        tableTitle: 'Tabel 4.2 Matriks Perencanaan Perbaikan 4W + 2H (What, Who, When, Where, How, How Much) Tahun ' + idData.tahunAnggaran,
        cols: ['No', 'Acuan Akar Dominan & Solusi (Why)', 'What (Kegiatan)', 'Who (PJ/Pelaksana)', 'When (Waktu)', 'Where (Lokasi)', 'How (Metode)', 'How Much (Biaya & Kategori)'],
        rows: p4Rows
    });

    // BAB V. MATRIKS RUK & PENUTUP
    blocks.push({
        anchorId: 'ruk-bab5', orientation: oMat, pageBreakBefore: !!ruk.babNewPage, keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB V<br>MATRIKS RENCANA USULAN KEGIATAN (RUK) TAHUN ' + escapeHtml(idData.tahunAnggaran) + '</div>'
    });
    blocks.push({
        anchorId: 'ruk-b5a', orientation: oMat, keepWithNext: true,
        html: '<div class="ka-sub-header">A. Matriks RUK (Beranggaran, Non-Anggaran, dan Terintegrasi)</div>'
    });

    var matRows = rukRows.map(function (r, idx) {
        var amt = computeRowAmount(r);
        var rincianHitung = r.kategoriAnggaran === 'Beranggaran'
            ? (formatNumberID(r.volume) + ' ' + (r.satuan || '') + ' × ' + formatNumberID(r.frekuensi) + ' ' + (r.satuanFrek || '') + ' × ' + formatRupiah(r.hargaSatuan))
            : ('[' + r.kategoriAnggaran + ']');
        return {
            anchorId: 'ruk-mat-' + idx,
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: r.upaya || '-' },
                { text: r.kegiatan || '-' },
                { text: r.tujuan || '-' },
                { text: (r.sasaran || '-') + '\nTarget: ' + (r.targetSasaran || '-') },
                { text: r.pj || '-' },
                { text: (r.kebutuhanSD || '-') + '\nMitra: ' + (r.mitra || '-') },
                { text: (r.waktu || formatMonthsSummary(r.months)) + '\n' + (r.lokasi || '') },
                { text: rincianHitung + '\n' + (r.kategoriAnggaran === 'Beranggaran' ? formatRupiah(amt) : 'Rp 0'), className: 'num-cell' },
                { text: (r.sumberDana || '-') + '\n(' + (r.kategoriAnggaran || 'Beranggaran') + ')', className: 'center-cell' },
                { text: (r.indikatorKinerja || '-') + '\n[Status: ' + (r.statusFinal || '-') + ']' }
            ]
        };
    });
    matRows.push({
        rowClass: 'total-row',
        cells: [
            { text: 'TOTAL USULAN ANGGARAN RUK (SELURUH USULAN)', colSpan: 8, style: 'text-align:right;' },
            { text: formatRupiah(totalUsulan), className: 'num-cell' },
            { text: 'Final ke RPK:\n' + formatRupiah(totalFinal), colSpan: 2, className: 'center-cell' }
        ]
    });
    matRows.push({
        cells: [{ text: 'Terbilang (Usulan Disetujui Final ke RPK Tahunan): ' + terbilangAngka(totalFinal) + ' Rupiah', colSpan: 11, style: 'font-style:italic; font-weight:bold;' }]
    });

    blocks.push({
        isTable: true, orientation: oMat, tableClass: 'dense-table',
        tableTitle: 'Tabel 5.1 Matriks Rencana Usulan Kegiatan (RUK) ' + idData.puskesmas + ' Tahun Anggaran ' + idData.tahunAnggaran,
        cols: ['No', 'Upaya / Klaster', 'Kegiatan', 'Tujuan', 'Sasaran & Target', 'PJ', 'Kebutuhan SD & Mitra', 'Waktu & Lokasi', 'Kebutuhan Anggaran', 'Sumber & Kategori', 'Indikator & Status Final'],
        rows: matRows
    });

    // V.B Penutup & Tanda Tangan
    blocks.push({ anchorId: 'ruk-b5b', orientation: 'portrait', keepWithNext: true, html: '<div class="ka-sub-header">B. Penutup</div>' });
    var penBlks = parseRichTextToBlocks(ruk.penutup, true, 'portrait');
    for (var pi = 0; pi < penBlks.length; pi++) blocks.push(penBlks[pi]);

    if (ruk.showTtdAkhir) {
        blocks.push({
            anchorId: 'anchor-ttd', orientation: 'portrait', keepWithNext: false,
            html: '<div class="ka-end-sig-wrap">' +
                buildSignatureGridHtml(
                    'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
                    idData.pjJabatan, idData.pjNama, idData.pjNip,
                    idData.kota, ruk.tanggal
                ) +
                (ruk.showTtdDinkes ? buildOptionalDinkesSigHtml(idData) : '') +
            '</div>'
        });
    }

    appendLampiransToBlocks(blocks, ruk.lampirans, 'ruk-lamp');

    var judulFooter = escapeHtml('RUK ' + idData.tahunAnggaran + ' — ' + (ruk.judul || '').trim().toUpperCase());
    var nomorSafe = escapeHtml(nomor);
    var bodyRes = paginateFlowBlocks(container, blocks, function (idx, orient) {
        if (ruk.showFooter) {
            return createDocPageShell({
                orientation: orient, isBookFooter: true,
                footerHtml: '<span class="footer-doc-title">' + judulFooter + '</span>' +
                    '<span class="footer-doc-right"><span class="footer-doc-nomor">No. ' + nomorSafe + '</span><span class="footer-page-num">' + (idx + 1) + '</span></span>'
            });
        }
        return createDocPageShell({ orientation: orient });
    });
    pageCount += bodyRes.pages.length;

    if (ruk.showDaftarIsi) {
        var toc = frontEntries.slice();
        var am = bodyRes.anchorPageMap;
        if (ruk.showRingkasan) toc.push({ rowClass: 'toc-row-bab', titleHtml: 'RINGKASAN EKSEKUTIF PERENCANAAN RUK BERBASIS TQM', pageText: String(am['ruk-ringkasan'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'BAB I &nbsp; PENDAHULUAN', pageText: String(am['ruk-bab1'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'A. Latar Belakang', pageText: String(am['ruk-b1a'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'B. Tujuan Umum dan Tujuan Khusus', pageText: String(am['ruk-b1b'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'C. Visi, Misi, Tata Nilai dan Dasar Hukum', pageText: String(am['ruk-b1c'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'D. Gambaran Umum Wilayah Kerja', pageText: String(am['ruk-b1d'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'BAB II &nbsp; ANALISIS MASALAH DAN PENETAPAN PRIORITAS', pageText: String(am['ruk-bab2'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'A. Daftar Masalah Potensial Multi-Sumber', pageText: String(am['ruk-b2a'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'B. Identifikasi Masalah', pageText: String(am['ruk-b2b'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'C. Penetapan Prioritas Masalah (' + (isUsgf ? 'USGF' : 'USG') + ')', pageText: String(am['ruk-b2c'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'BAB III &nbsp; PERUMUSAN MASALAH, SMART &amp; AKAR PENYEBAB', pageText: String(am['ruk-bab3'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'A. Rumusan Masalah Prioritas, Tema &amp; Judul Perbaikan', pageText: String(am['ruk-b3a'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'B. Penetapan Target Initial Goal (SMART)', pageText: String(am['ruk-b3b'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'C. Analisis Akar Penyebab (' + akarMethodLabel + ')', pageText: String(am['ruk-b3c'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'D. ' + vfMethodTitle, pageText: String(am['ruk-b3d'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'BAB IV &nbsp; PEMILIHAN SOLUSI DAN RENCANA PERBAIKAN (4W + 2H)', pageText: String(am['ruk-bab4'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'A. Seleksi Alternatif Solusi (CARL)', pageText: String(am['ruk-b4a'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'B. Perencanaan Perbaikan 4W + 2H', pageText: String(am['ruk-b4b'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'BAB V &nbsp; MATRIKS RUK &amp; PENUTUP', pageText: String(am['ruk-bab5'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'A. Matriks RUK (Beranggaran, Non-Anggaran &amp; Terintegrasi)', pageText: String(am['ruk-b5a'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'B. Penutup', pageText: String(am['ruk-b5b'] || 1) });

        var lamps = ruk.lampirans || [];
        for (var li = 0; li < lamps.length; li++) {
            var lbl = lamps.length === 1 ? 'LAMPIRAN' : ('LAMPIRAN ' + getRoman(li));
            toc.push({ rowClass: 'toc-row-bab', titleHtml: lbl + (lamps[li].judul ? ' &nbsp; ' + escapeHtml(lamps[li].judul.toUpperCase()) : ''), pageText: String(am['ruk-lamp-' + li] || 1) });
        }
        pageCount += insertPaginatedTOCPages(container, bodyRes.pages[0] || null, toc, tocStartRoman);
    }

    return pageCount;
}

// ==========================================================================
// RENDERER 2: DOKUMEN RPK TAHUNAN (BERDASARKAN RUK FINAL)
// ==========================================================================

function renderRpkTahunanPreview(container, idData) {
    var rpkt = state.rpkTahunan;
    var nomor = (rpkt.nomorLengkap || '').trim() || assembleNomor(rpkt.kodeDepan, rpkt.noUrut, rpkt.kodeUnit, rpkt.tahunNomor);
    var orient = normalizeOrientation(rpkt.orientasi);
    var rows = rpkt.rows || [];
    var pageCount = 0;
    var frontEntries = [];
    var romanCounter = 1;

    var totalPagu = 0, totalPaguRuk = 0;
    var bySumber = {};
    for (var i = 0; i < rows.length; i++) {
        var amt = computeRowAmount(rows[i]);
        totalPagu += amt;
        totalPaguRuk += (parseFloat(rows[i].paguRuk) || 0);
        var sd = rows[i].kategoriAnggaran === 'Beranggaran' ? (rows[i].sumberDana || 'Lainnya') : rows[i].kategoriAnggaran;
        if (!bySumber[sd]) bySumber[sd] = { cnt: 0, ruk: 0, rpk: 0 };
        bySumber[sd].cnt++;
        bySumber[sd].ruk += (parseFloat(rows[i].paguRuk) || 0);
        bySumber[sd].rpk += amt;
    }

    if (rpkt.showCover) {
        container.appendChild(buildCoverPage({
            docKind: 'RENCANA PELAKSANAAN KEGIATAN (RPK) TAHUNAN',
            judul: rpkt.judul, subjudul: rpkt.subjudul, nomor: nomor, penyusun: state.ruk.penyusun
        }, idData));
        pageCount++;
    }

    if (rpkt.showPengesahan) {
        var pLbl = toSmallRoman(romanCounter++);
        container.appendChild(buildPengesahanPage({
            docKind: 'Rencana Pelaksanaan Kegiatan (RPK) Tahunan',
            judul: rpkt.judul, nomor: nomor, tanggal: rpkt.tanggal,
            showDinkes: !!rpkt.showTtdDinkes,
            totalInfo: formatRupiah(totalPagu) + ' (' + rows.length + ' Kegiatan Final Terjadwal 12 Bulan)',
            statement: 'Rencana Pelaksanaan Kegiatan (RPK) Tahunan Tahun Anggaran ' + idData.tahunAnggaran + ' ini disusun berdasarkan RUK Final yang telah disetujui dan menjadi acuan resmi penjabaran RPK Bulanan di lingkungan ' + idData.puskesmas + '.'
        }, idData, pLbl));
        frontEntries.push({ rowClass: 'toc-row-bab', titleHtml: 'LEMBAR PENGESAHAN', pageText: pLbl });
        pageCount++;
    }

    var tocStartRoman = romanCounter;
    if (rpkt.showDaftarIsi) {
        frontEntries.push({ rowClass: 'toc-row-bab', titleHtml: 'DAFTAR ISI', pageText: toSmallRoman(tocStartRoman) });
    }

    var blocks = [];
    if (rpkt.showKop) blocks.push({ anchorId: 'anchor-kop', orientation: 'portrait', keepWithNext: true, html: buildKopHtml(idData) });
    if (rpkt.showKop || !rpkt.showCover) {
        blocks.push({
            anchorId: rpkt.showKop ? '' : 'anchor-kop',
            orientation: 'portrait', keepWithNext: true,
            html: '<div class="ka-header-title-block">' +
                '<div class="ka-header-kind">RENCANA PELAKSANAAN KEGIATAN (RPK) TAHUNAN</div>' +
                '<div class="ka-header-title">' + escapeHtml((rpkt.judul || '').trim().toUpperCase()) + '</div>' +
                (rpkt.subjudul ? '<div class="ka-header-sub">' + escapeHtml(rpkt.subjudul) + '</div>' : '') +
                '<div class="ka-header-nomor">Nomor : ' + escapeHtml(nomor) + '</div>' +
            '</div>'
        });
    }

    blocks.push({ anchorId: 'rpkt-intro', orientation: 'portrait', keepWithNext: true, html: '<div class="ka-sec-header">A. PENGANTAR DAN DASAR PENETAPAN RPK TAHUNAN</div>' });
    var introBlks = parseRichTextToBlocks(rpkt.pengantar, true, 'portrait');
    for (var ii = 0; ii < introBlks.length; ii++) blocks.push(introBlks[ii]);

    if (rpkt.showRekap) {
        blocks.push({ anchorId: 'rpkt-rekap', orientation: 'portrait', keepWithNext: true, html: '<div class="ka-sec-header">B. REKAPITULASI PENYESUAIAN PAGU RUK FINAL KE RPK TAHUNAN</div>' });
        var rekRows = [];
        var sdKeys = Object.keys(bySumber);
        for (var sk = 0; sk < sdKeys.length; sk++) {
            var k = sdKeys[sk];
            var diff = bySumber[k].rpk - bySumber[k].ruk;
            rekRows.push({
                cells: [
                    { text: String(sk + 1), className: 'center-cell' },
                    { text: k },
                    { text: String(bySumber[k].cnt) + ' Keg.', className: 'center-cell' },
                    { text: formatRupiah(bySumber[k].ruk), className: 'num-cell' },
                    { text: formatRupiah(bySumber[k].rpk), className: 'num-cell' },
                    { text: (diff >= 0 ? '+' : '') + formatRupiah(diff), className: 'num-cell' }
                ]
            });
        }
        rekRows.push({
            rowClass: 'total-row',
            cells: [
                { text: 'TOTAL KESELURUHAN', colSpan: 2, style: 'text-align:right;' },
                { text: rows.length + ' Keg.', className: 'center-cell' },
                { text: formatRupiah(totalPaguRuk), className: 'num-cell' },
                { text: formatRupiah(totalPagu), className: 'num-cell' },
                { text: (totalPagu - totalPaguRuk >= 0 ? '+' : '') + formatRupiah(totalPagu - totalPaguRuk), className: 'num-cell' }
            ]
        });
        blocks.push({
            isTable: true, orientation: 'portrait',
            tableTitle: 'Tabel 1. Perbandingan Pagu Usulan RUK Final terhadap Pagu Definitif RPK Tahunan ' + idData.tahunAnggaran,
            cols: ['No', 'Sumber Dana / Kategori', 'Jml Keg.', 'Pagu RUK Final', 'Pagu RPK Definitif', 'Selisih (+/-)'],
            rows: rekRows
        });
    }

    blocks.push({
        anchorId: 'rpkt-matriks', orientation: orient, keepWithNext: true,
        html: '<div class="ka-sec-header">' + (rpkt.showRekap ? 'C.' : 'B.') + ' MATRIKS RENCANA PELAKSANAAN KEGIATAN (RPK) TAHUNAN ' + escapeHtml(idData.tahunAnggaran) + '</div>'
    });

    var gCols = ['No', 'Upaya / Klaster', 'Kegiatan', 'Target & Vol.', 'PJ & Lokasi'].concat(MONTH_SHORT).concat(['Biaya (Rp)', 'Sumber']);
    var gColCls = ['', '', '', '', ''];
    for (var m = 0; m < 12; m++) gColCls.push('gantt-month-th');
    gColCls.push('', '');

    var gRows = rows.map(function (r, idx) {
        var amt = computeRowAmount(r);
        var cells = [
            { text: String(idx + 1), className: 'center-cell' },
            { text: r.upaya || '-' },
            { text: (r.kegiatan || '-') + (r.output ? '\nOutput: ' + r.output : '') },
            { text: (r.targetSasaran || '-') + '\n' + (r.volumeKegiatan || '') },
            { text: (r.pj || '-') + '\n' + (r.lokasi || '') }
        ];
        for (var m2 = 0; m2 < 12; m2++) {
            var act = !!(r.months && r.months[m2]);
            cells.push({ text: act ? 'v' : '', className: 'gantt-cell' + (act ? ' active-month' : '') });
        }
        cells.push({ text: r.kategoriAnggaran === 'Beranggaran' ? formatRupiah(amt) : 'Rp 0', className: 'num-cell' });
        cells.push({ text: r.kategoriAnggaran === 'Beranggaran' ? (r.sumberDana || '-') : r.kategoriAnggaran, className: 'center-cell' });
        return { anchorId: 'rpkt-row-' + idx, cells: cells };
    });

    gRows.push({
        rowClass: 'total-row',
        cells: [
            { text: 'TOTAL PAGU DEFINITIF RPK TAHUNAN ' + idData.tahunAnggaran, colSpan: 17, style: 'text-align:right;' },
            { text: formatRupiah(totalPagu), className: 'num-cell' },
            { text: '', className: 'center-cell' }
        ]
    });
    gRows.push({
        cells: [{ text: 'Terbilang: ' + terbilangAngka(totalPagu) + ' Rupiah', colSpan: 19, style: 'font-style:italic; font-weight:bold;' }]
    });

    blocks.push({
        isTable: true, orientation: orient, tableClass: 'gantt-table', colClasses: gColCls,
        tableTitle: 'Tabel 2. Matriks RPK Tahunan dan Jadwal Pelaksanaan 12 Bulan Tahun Anggaran ' + idData.tahunAnggaran,
        cols: gCols, rows: gRows
    });

    if (rpkt.showTtdAkhir) {
        blocks.push({
            anchorId: 'anchor-ttd', orientation: orient, keepWithNext: false,
            html: '<div class="ka-end-sig-wrap">' +
                buildSignatureGridHtml(
                    'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
                    idData.pjJabatan, idData.pjNama, idData.pjNip,
                    idData.kota, rpkt.tanggal
                ) +
                (rpkt.showTtdDinkes ? buildOptionalDinkesSigHtml(idData) : '') +
            '</div>'
        });
    }

    appendLampiransToBlocks(blocks, rpkt.lampirans, 'rpkt-lamp');

    var judulFooter = escapeHtml('RPK TAHUNAN ' + idData.tahunAnggaran + ' — ' + (rpkt.judul || '').trim().toUpperCase());
    var nomorSafe = escapeHtml(nomor);
    var bodyRes = paginateFlowBlocks(container, blocks, function (idx, o) {
        if (rpkt.showFooter) {
            return createDocPageShell({
                orientation: o, isBookFooter: true,
                footerHtml: '<span class="footer-doc-title">' + judulFooter + '</span>' +
                    '<span class="footer-doc-right"><span class="footer-doc-nomor">No. ' + nomorSafe + '</span><span class="footer-page-num">' + (idx + 1) + '</span></span>'
            });
        }
        return createDocPageShell({ orientation: o });
    });
    pageCount += bodyRes.pages.length;

    if (rpkt.showDaftarIsi) {
        var toc = frontEntries.slice();
        var am = bodyRes.anchorPageMap;
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'A. PENGANTAR DAN DASAR PENETAPAN RPK TAHUNAN', pageText: String(am['rpkt-intro'] || 1) });
        if (rpkt.showRekap) toc.push({ rowClass: 'toc-row-bab', titleHtml: 'B. REKAPITULASI PENYESUAIAN PAGU RUK FINAL KE RPK TAHUNAN', pageText: String(am['rpkt-rekap'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: (rpkt.showRekap ? 'C.' : 'B.') + ' MATRIKS RPK TAHUNAN (JADWAL 12 BULAN)', pageText: String(am['rpkt-matriks'] || 1) });
        var lamps = rpkt.lampirans || [];
        for (var li = 0; li < lamps.length; li++) {
            var lbl = lamps.length === 1 ? 'LAMPIRAN' : ('LAMPIRAN ' + getRoman(li));
            toc.push({ rowClass: 'toc-row-bab', titleHtml: lbl + (lamps[li].judul ? ' &nbsp; ' + escapeHtml(lamps[li].judul.toUpperCase()) : ''), pageText: String(am['rpkt-lamp-' + li] || 1) });
        }
        pageCount += insertPaginatedTOCPages(container, bodyRes.pages[0] || null, toc, tocStartRoman);
    }

    return pageCount;
}

// ==========================================================================
// RENDERER 3: DOKUMEN RPK BULANAN (BASELINE OPERASIONAL)
// ==========================================================================

function renderRpkBulananPreview(container, idData) {
    var rpkb = state.rpkBulanan;
    var nomor = (rpkb.nomorLengkap || '').trim() || assembleNomor(rpkb.kodeDepan, rpkb.noUrut, rpkb.kodeUnit, rpkb.tahunNomor);
    var orient = normalizeOrientation(rpkb.orientasi);
    var pageCount = 0;

    var monthIndices = [];
    if (rpkb.printScope === 'all_filled') {
        for (var m = 0; m < 12; m++) {
            if (rpkb.monthsData && rpkb.monthsData[m] && rpkb.monthsData[m].length > 0) monthIndices.push(m);
        }
        if (monthIndices.length === 0) monthIndices.push(rpkb.selectedMonth || 0);
    } else {
        monthIndices.push(rpkb.selectedMonth || 0);
    }

    if (rpkb.showCover) {
        var coverSub = rpkb.printScope === 'all_filled'
            ? ('Kompilasi RPK Bulanan (' + monthIndices.length + ' Bulan Terjadwal) Tahun Anggaran ' + idData.tahunAnggaran)
            : ('Bulan ' + MONTH_FULL[monthIndices[0]] + ' Tahun Anggaran ' + idData.tahunAnggaran);
        container.appendChild(buildCoverPage({
            docKind: 'RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN',
            judul: rpkb.judul, subjudul: coverSub, nomor: nomor, penyusun: state.ruk.penyusun
        }, idData));
        pageCount++;
    }

    var blocks = [];
    for (var mi = 0; mi < monthIndices.length; mi++) {
        var mIdx = monthIndices[mi];
        var mName = MONTH_FULL[mIdx];
        var mRows = (rpkb.monthsData && rpkb.monthsData[mIdx]) ? rpkb.monthsData[mIdx] : [];
        var mNote = (rpkb.monthlyNotes && rpkb.monthlyNotes[mIdx]) ? rpkb.monthlyNotes[mIdx] : '';
        var mTotal = 0;
        for (var r = 0; r < mRows.length; r++) mTotal += (parseFloat(mRows[r].biayaBulan) || 0);

        if (rpkb.showKop) {
            blocks.push({ anchorId: mi === 0 ? 'anchor-kop' : '', orientation: orient, pageBreakBefore: (mi > 0), keepWithNext: true, html: buildKopHtml(idData) });
        }
        blocks.push({
            anchorId: (!rpkb.showKop && mi === 0) ? 'anchor-kop' : '',
            orientation: orient, pageBreakBefore: (!rpkb.showKop && mi > 0), keepWithNext: true,
            html: '<div class="ka-header-title-block">' +
                '<div class="ka-header-kind">RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN</div>' +
                '<div class="ka-header-title">' + escapeHtml((rpkb.judul || '').trim().toUpperCase()) + ' — BULAN ' + mName.toUpperCase() + ' ' + escapeHtml(idData.tahunAnggaran) + '</div>' +
                '<div class="ka-header-nomor">Nomor : ' + escapeHtml(nomor) + '</div>' +
            '</div>'
        });

        if ((mNote || '').trim()) {
            blocks.push({
                anchorId: mi === 0 ? 'rpkb-note' : '', orientation: orient, keepWithNext: true,
                html: '<div class="tqm-highlight-box" style="margin-bottom:2mm;">' +
                    '<div class="tqm-highlight-title">Catatan Evaluasi Bulan Lalu &amp; Fokus Lokakarya Mini Bulan ' + mName + ' ' + escapeHtml(idData.tahunAnggaran) + '</div>' +
                    '<div class="tqm-highlight-body">' + escapeHtml(mNote) + '</div>' +
                '</div>'
            });
        }

        var tRows = mRows.map(function (row, idx) {
            return {
                anchorId: (mIdx === rpkb.selectedMonth) ? ('rpkb-row-' + idx) : '',
                cells: [
                    { text: String(idx + 1), className: 'center-cell' },
                    { text: row.upaya || '-' },
                    { text: row.kegiatan || '-' },
                    { text: (row.sasaran || '-') + '\nVol: ' + (row.volumeBulan || '-') },
                    { text: row.pj || '-' },
                    { text: row.tanggalPelaksanaan || '-' },
                    { text: row.lokasi || '-' },
                    { text: row.output || '-' },
                    { text: formatRupiah(row.biayaBulan || 0), className: 'num-cell' },
                    { text: row.sumberDana || '-', className: 'center-cell' }
                ]
            };
        });
        if (tRows.length === 0) {
            tRows.push({ cells: [{ text: 'Tidak ada kegiatan terjadwal pada Bulan ' + mName + ' ' + idData.tahunAnggaran + '.', colSpan: 10, className: 'center-cell' }] });
        } else {
            tRows.push({
                rowClass: 'total-row',
                cells: [
                    { text: 'TOTAL ESTIMASI BIAYA RPK BULAN ' + mName.toUpperCase() + ' ' + idData.tahunAnggaran, colSpan: 8, style: 'text-align:right;' },
                    { text: formatRupiah(mTotal), className: 'num-cell' },
                    { text: '', className: 'center-cell' }
                ]
            });
            tRows.push({
                cells: [{ text: 'Terbilang: ' + terbilangAngka(mTotal) + ' Rupiah', colSpan: 10, style: 'font-style:italic; font-weight:bold;' }]
            });
        }

        blocks.push({
            anchorId: mi === 0 ? 'rpkb-matriks' : '',
            isTable: true, orientation: orient, tableClass: 'dense-table',
            tableTitle: 'Matriks RPK Bulanan (Breakdown RPK Tahunan) — Bulan ' + mName + ' ' + idData.tahunAnggaran,
            cols: ['No', 'Upaya / Klaster', 'Kegiatan Operasional', 'Sasaran & Volume', 'Pelaksana / PJ', 'Jadwal / Tanggal', 'Lokasi', 'Target Output', 'Biaya (Rp)', 'Sumber'],
            rows: tRows
        });

        if (rpkb.showTtdAkhir) {
            blocks.push({
                anchorId: mi === 0 ? 'anchor-ttd' : '', orientation: orient, keepWithNext: false,
                html: '<div class="ka-end-sig-wrap">' + buildSignatureGridHtml(
                    'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
                    idData.pjJabatan, idData.pjNama, idData.pjNip,
                    idData.kota, rpkb.tanggal
                ) + '</div>'
            });
        }
    }

    appendLampiransToBlocks(blocks, rpkb.lampirans, 'rpkb-lamp');

    var footLabel = rpkb.printScope === 'all_filled'
        ? ('RPK BULANAN (KOMPILASI ' + idData.tahunAnggaran + ')')
        : ('RPK BULANAN — ' + MONTH_FULL[monthIndices[0]].toUpperCase() + ' ' + idData.tahunAnggaran);
    var nomorSafe = escapeHtml(nomor);

    var bodyRes = paginateFlowBlocks(container, blocks, function (idx, o) {
        if (rpkb.showFooter) {
            return createDocPageShell({
                orientation: o, isBookFooter: true,
                footerHtml: '<span class="footer-doc-title">' + escapeHtml(footLabel + ' — ' + idData.puskesmas) + '</span>' +
                    '<span class="footer-doc-right"><span class="footer-doc-nomor">No. ' + nomorSafe + '</span><span class="footer-page-num">' + (idx + 1) + '</span></span>'
            });
        }
        return createDocPageShell({ orientation: o });
    });
    pageCount += bodyRes.pages.length;
    return pageCount;
}

// ==========================================================================
// RENDERER 4: DOKUMEN PERUBAHAN RPK BULANAN (AUDIT TRAIL SEMULA VS MENJADI)
// ==========================================================================

function renderPerubahanRpkPreview(container, idData) {
    var prb = state.perubahanRpk;
    var mIdx = prb.selectedMonth || 0;
    var mName = MONTH_FULL[mIdx];
    var nomor = (prb.nomorLengkap || '').trim() || assembleNomor(prb.kodeDepan, prb.noUrut, prb.kodeUnit, prb.tahunNomor);
    var orient = normalizeOrientation(prb.orientasi);
    var rows = (prb.monthsData && prb.monthsData[mIdx]) ? prb.monthsData[mIdx] : [];
    var pageCount = 0;

    var totSemula = 0, totMenjadi = 0;
    for (var i = 0; i < rows.length; i++) {
        totSemula += (parseFloat(rows[i].semulaBiaya) || 0);
        totMenjadi += (parseFloat(rows[i].menjadiBiaya) || 0);
    }
    var selisih = totMenjadi - totSemula;

    if (prb.showCover) {
        container.appendChild(buildCoverPage({
            docKind: 'PERUBAHAN RPK BULANAN (' + (prb.revisiKe || 'REVISI') + ')',
            judul: prb.judul + ' — BULAN ' + mName.toUpperCase() + ' ' + idData.tahunAnggaran,
            subjudul: 'Rekam Jejak Penyesuaian Pelaksanaan Kegiatan (Semula vs Menjadi)',
            nomor: nomor,
            penyusun: state.ruk.penyusun
        }, idData));
        pageCount++;
    }

    var blocks = [];
    if (prb.showKop) blocks.push({ anchorId: 'anchor-kop', orientation: orient, keepWithNext: true, html: buildKopHtml(idData) });

    blocks.push({
        anchorId: prb.showKop ? '' : 'anchor-kop',
        orientation: orient, keepWithNext: true,
        html: '<div class="ka-header-title-block">' +
            '<div class="ka-header-kind">PERUBAHAN RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN</div>' +
            '<div class="ka-header-title">' + escapeHtml((prb.judul || '').trim().toUpperCase()) + ' — BULAN ' + mName.toUpperCase() + ' ' + escapeHtml(idData.tahunAnggaran) + ' (' + escapeHtml(prb.revisiKe || 'Revisi ke-1') + ')</div>' +
            '<div class="ka-header-nomor">Nomor : ' + escapeHtml(nomor) + '</div>' +
        '</div>'
    });

    if ((prb.dasar || '').trim()) {
        blocks.push({
            anchorId: 'perub-dasar', orientation: orient, keepWithNext: true,
            html: '<div class="tqm-highlight-box" style="margin-bottom:2.2mm;">' +
                '<div class="tqm-highlight-title">Dasar / Latar Belakang Kejadian Perubahan RPK Bulan ' + mName + ' ' + escapeHtml(idData.tahunAnggaran) + '</div>' +
                '<div class="tqm-highlight-body">' + escapeHtml(prb.dasar) + '</div>' +
            '</div>'
        });
    }

    if (prb.showRekapBiaya) {
        blocks.push({
            anchorId: 'perub-rekap', isTable: true, orientation: orient, tableClass: 'dense-table',
            tableTitle: '1. Ringkasan Dampak Perubahan Anggaran (Semula vs Menjadi)',
            cols: ['Jumlah Item Berubah', 'Total Biaya Semula (RPK Awal)', 'Total Biaya Menjadi (Revisi)', 'Selisih (+/-)', 'Status Pengendalian'],
            rows: [{
                rowClass: 'total-row',
                cells: [
                    { text: rows.length + ' Kegiatan', className: 'center-cell' },
                    { text: formatRupiah(totSemula), className: 'num-cell' },
                    { text: formatRupiah(totMenjadi), className: 'num-cell' },
                    { text: (selisih >= 0 ? '+' : '') + formatRupiah(selisih), className: 'num-cell' },
                    { text: selisih === 0 ? 'Tetap (Tanpa Perubahan Pagu)' : (selisih > 0 ? 'Penambahan / Pergeseran Anggaran' : 'Efisiensi / Pengurangan Biaya'), className: 'center-cell' }
                ]
            }]
        });
    }

    var pRows = rows.map(function (r, idx) {
        var semTxt = 'Jadwal: ' + (r.semulaJadwal || '-') +
            '\nLokasi: ' + (r.semulaLokasi || '-') +
            '\nVolume: ' + (r.semulaVolume || '-') +
            '\nBiaya: ' + formatRupiah(r.semulaBiaya || 0);
        var menTxt = 'Jadwal: ' + (r.menjadiJadwal || '-') +
            '\nLokasi: ' + (r.menjadiLokasi || '-') +
            '\nVolume: ' + (r.menjadiVolume || '-') +
            '\nBiaya: ' + formatRupiah(r.menjadiBiaya || 0);
        var dampTl = 'Dampak: ' + (r.dampakTarget || '-') + '\nTindak Lanjut: ' + (r.tindakLanjut || '-');

        return {
            anchorId: 'perub-row-' + idx,
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: (r.upaya ? '[' + r.upaya + ']\n' : '') + (r.kegiatan || '-') + '\n(' + (r.jenisPerubahan || '-') + ')' },
                { text: semTxt },
                { text: menTxt, style: 'font-weight:bold;' },
                { text: r.alasanPerubahan || '-' },
                { text: dampTl }
            ]
        };
    });

    if (pRows.length === 0) {
        pRows.push({ cells: [{ text: 'Belum ada catatan perubahan RPK pada Bulan ' + mName + ' ' + idData.tahunAnggaran + '.', colSpan: 6, className: 'center-cell' }] });
    }

    blocks.push({
        anchorId: 'perub-matriks', isTable: true, orientation: orient, tableClass: 'dense-table',
        tableTitle: (prb.showRekapBiaya ? '2. ' : '1. ') + 'Matriks Perubahan RPK Bulanan (Semula vs Menjadi) — Bulan ' + mName + ' ' + idData.tahunAnggaran,
        cols: ['No', 'Kegiatan & Jenis Perubahan', 'Rencana SEMULA (RPK Awal)', 'Rencana MENJADI (Revisi)', 'Alasan / Kejadian Faktual', 'Dampak & Tindak Lanjut Pengendalian'],
        rows: pRows
    });

    if (prb.showTtdAkhir) {
        blocks.push({
            anchorId: 'anchor-ttd', orientation: orient, keepWithNext: false,
            html: '<div class="ka-end-sig-wrap">' +
                buildSignatureGridHtml(
                    'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
                    idData.keuJabatan + ' / ' + idData.pjJabatan, idData.keuNama || idData.pjNama, idData.keuNip || idData.pjNip,
                    idData.kota, prb.tanggal
                ) +
                (prb.showTtdDinkes ? buildOptionalDinkesSigHtml(idData) : '') +
            '</div>'
        });
    }

    appendLampiransToBlocks(blocks, prb.lampirans, 'perub-lamp');

    var nomorSafe = escapeHtml(nomor);
    var bodyRes = paginateFlowBlocks(container, blocks, function (idx, o) {
        if (prb.showFooter) {
            return createDocPageShell({
                orientation: o, isBookFooter: true,
                footerHtml: '<span class="footer-doc-title">' + escapeHtml('PERUBAHAN RPK BULANAN (' + mName.toUpperCase() + ' ' + idData.tahunAnggaran + ') — ' + idData.puskesmas) + '</span>' +
                    '<span class="footer-doc-right"><span class="footer-doc-nomor">No. ' + nomorSafe + '</span><span class="footer-page-num">' + (idx + 1) + '</span></span>'
            });
        }
        return createDocPageShell({ orientation: o });
    });
    pageCount += bodyRes.pages.length;
    return pageCount;
}

// ==========================================================================
// ZOOM PREVIEW FIT-LEBAR (ANTI-TERPOTONG KIRI) & SMART AUTO-FOCUS HIGHLIGHT
// ==========================================================================

function wrapPagesForZoom(container) {
    var pages = Array.prototype.slice.call(container.querySelectorAll(':scope > .doc-page'));
    for (var i = 0; i < pages.length; i++) {
        var pg = pages[i];
        var wrap = document.createElement('div');
        wrap.className = 'page-scale-wrap';
        container.insertBefore(wrap, pg);
        wrap.appendChild(pg);
    }
}

function applyPreviewZoom() {
    var container = document.getElementById('previewAreaContainer');
    if (!container) return;
    var availW = Math.max(280, container.clientWidth - 46);
    var wraps = container.querySelectorAll('.page-scale-wrap');

    for (var i = 0; i < wraps.length; i++) {
        var wrap = wraps[i];
        var pg = wrap.querySelector('.doc-page');
        if (!pg) continue;
        var natW = pg.offsetWidth || 794;
        var natH = pg.offsetHeight || 1123;
        var scale = 1;
        if (currentPreviewZoom === 'fit') {
            scale = Math.min(1, availW / natW);
        } else {
            scale = parseFloat(currentPreviewZoom) || 1;
        }
        pg.style.transform = (Math.abs(scale - 1) < 0.002) ? '' : ('scale(' + scale.toFixed(4) + ')');
        wrap.style.width = Math.ceil(natW * scale) + 'px';
        wrap.style.height = Math.ceil(natH * scale) + 'px';
    }
}

function focusPreviewAnchor(anchorId, smooth) {
    if (!anchorId) return false;
    var container = document.getElementById('previewAreaContainer');
    if (!container) return false;
    var target = container.querySelector('[data-anchor="' + anchorId + '"]');
    if (!target) return false;

    var cRect = container.getBoundingClientRect();
    var tRect = target.getBoundingClientRect();
    var nextTop = Math.max(0, container.scrollTop + (tRect.top - cRect.top) - 68);

    if (smooth && typeof container.scrollTo === 'function') {
        container.scrollTo({ top: nextTop, behavior: 'smooth' });
    } else {
        container.scrollTop = nextTop;
    }

    target.classList.remove('preview-active-highlight');
    void target.offsetWidth;
    target.classList.add('preview-active-highlight');

    var hintEl = document.getElementById('previewFocusHint');
    if (hintEl) {
        var labelTxt = (target.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
        hintEl.innerHTML = '<i class="fa-solid fa-crosshairs"></i> Menyorot: <strong>' + escapeHtml(labelTxt || anchorId) + '</strong>';
    }
    return true;
}

// ==========================================================================
// DISPATCHER PRATINJAU UTAMA (ANTI LOMPAT KE HALAMAN ATAS)
// ==========================================================================

function updatePreview(focusAnchorId) {
    var container = document.getElementById('previewAreaContainer');
    if (!container) return;

    var prevTop = container.scrollTop;
    var prevLeft = container.scrollLeft;

    container.innerHTML = '';
    var idData = getIdentityData();

    if (currentDocMode === 'ruk') {
        totalRenderedPages = renderRukPreview(container, idData);
    } else if (currentDocMode === 'rpk_tahunan') {
        totalRenderedPages = renderRpkTahunanPreview(container, idData);
    } else if (currentDocMode === 'rpk_bulanan') {
        totalRenderedPages = renderRpkBulananPreview(container, idData);
    } else if (currentDocMode === 'perubahan_rpk') {
        totalRenderedPages = renderPerubahanRpkPreview(container, idData);
    }

    // Bungkus halaman & terapkan skala zoom layar (tidak memengaruhi @media print)
    wrapPagesForZoom(container);
    applyPreviewZoom();

    // Pertahankan posisi scroll atau langsung sorot poin yang baru diedit
    var targetAnchor = (typeof focusAnchorId === 'string' && focusAnchorId) ? focusAnchorId : '';
    if (targetAnchor) {
        if (!focusPreviewAnchor(targetAnchor, false)) {
            container.scrollTop = prevTop;
            container.scrollLeft = prevLeft;
        }
    } else {
        container.scrollTop = prevTop;
        container.scrollLeft = prevLeft;
    }

    var landCount = container.querySelectorAll('.doc-page.is-landscape').length;
    var badgeEl = document.getElementById('pageSummaryBadge');
    if (badgeEl) {
        var modeLabels = { ruk: 'RUK', rpk_tahunan: 'RPK Thn', rpk_bulanan: 'RPK Bln', perubahan_rpk: 'Perubahan RPK' };
        var fontInfo = (FONT_FAMILIES[currentFontFamily] || FONT_FAMILIES.arial).label + ' ' + currentFontSize + 'pt';
        var landInfo = landCount > 0 ? (' &bull; ' + landCount + ' Land.') : '';
        var spInfo = 'Spasi ' + (LINE_SPACINGS[currentLineSpacing] ? LINE_SPACINGS[currentLineSpacing].label : '1,15');
        badgeEl.innerHTML = '<i class="fa-solid fa-layer-group"></i> ' + totalRenderedPages +
            ' Hal. (' + (modeLabels[currentDocMode] || 'RUK') + ' &bull; ' + PAPER_SIZES[currentPaperSize].label + landInfo + ' &bull; ' + fontInfo + ' &bull; ' + spInfo + ')';
    }
}
