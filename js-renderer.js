// ==========================================================================
// RUK – RPK – DPA Puskesmas Builder Pro v1.0 by Anwar Hidayat
// FILE 3/4: js-renderer.js
// Berisi: Mesin Paginasi Multi-Orientasi, Diagram Fishbone 5M+1E (SVG),
//         Pohon Masalah & RCA, serta Renderer Pratinjau Cetak 4 Dokumen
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
        klasterUtama: val('cfgKlasterUtama', 'Seluruh Klaster ILP'),
        tahunAnggaran: val('cfgTahunAnggaran', '2027') || '2027',
        tahunData: val('cfgTahunData', '2026') || '2026',
        kaPuskesmas: val('cfgKaPuskesmas', ''),
        nipKa: val('cfgNipKa', ''),
        pjJabatan: val('cfgPjJabatan', 'Ketua Tim PTP'),
        pjNama: val('cfgPjNama', ''),
        pjNip: val('cfgPjNip', ''),
        keuJabatan: val('cfgKeuJabatan', 'Pejabat Keuangan'),
        keuNama: val('cfgKeuNama', ''),
        keuNip: val('cfgKeuNip', ''),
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
                    isTable: true,
                    orientation: orient,
                    tableTitle: '',
                    cols: parsedRows[0],
                    rows: parsedRows.slice(1)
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
// MESIN PAGINASI MULTI-ORIENTASI (KEEP-WITH-TABLE ANTI-TERPISAH JUDUL)
// ==========================================================================

function createDocPageShell(options) {
    options = options || {};
    var isLand = (options.orientation === 'landscape');
    var page = document.createElement('div');
    page.className = 'doc-page' +
        (options.isCover ? ' cover-page' : '') +
        (isLand ? ' is-landscape' : '');
    page.setAttribute('data-orientation', isLand ? 'landscape' : 'portrait');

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
    if (!Array.isArray(rowSpec) && rowSpec.rowClass) {
        tr.className = rowSpec.rowClass;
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
                currentBody.appendChild(capNode);
            }

            var tblEl = createTableElementSkeleton(cols, blk.tableClass, blk.colClasses);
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

        // Kumpulkan grup keepWithNext agar judul & pengantar menyatu dengan tabel/konten di bawahnya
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
// KOMPONEN UMUM DOKUMEN: COVER, KOP, PENGESAHAN, TTD, DAFTAR ISI & LAMPIRAN
// ==========================================================================

function buildCoverPage(opts, idData) {
    var page = createDocPageShell({ isCover: true, orientation: 'portrait' });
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
    return '<table class="pengesahan-sig-grid">' +
        '<tr>' +
            '<td>Mengetahui,</td>' +
            '<td>' + escapeHtml(kota) + ', ' + escapeHtml(formatTanggalIndo(tanggal)) + '</td>' +
        '</tr>' +
        '<tr>' +
            '<td style="font-weight:bold;">' + escapeHtml(leftRole) + '</td>' +
            '<td style="font-weight:bold;">' + escapeHtml(rightRole) + '</td>' +
        '</tr>' +
        '<tr><td class="pengesahan-sig-space"></td><td class="pengesahan-sig-space"></td></tr>' +
        '<tr>' +
            '<td class="pengesahan-sig-nama">' + escapeHtml(leftName || '-') + '</td>' +
            '<td class="pengesahan-sig-nama">' + escapeHtml(rightName || '-') + '</td>' +
        '</tr>' +
        '<tr>' +
            '<td>' + (leftNip ? 'NIP. ' + escapeHtml(leftNip) : '') + '</td>' +
            '<td>' + (rightNip ? 'NIP. ' + escapeHtml(rightNip) : '') + '</td>' +
        '</tr>' +
    '</table>';
}

function buildPengesahanPage(opts, idData, romanPageLabel) {
    var page = createDocPageShell({ orientation: 'portrait', footerText: romanPageLabel });
    var body = page.querySelector('.page-body');

    body.innerHTML =
        '<div class="front-section-title">LEMBAR PENGESAHAN</div>' +
        '<table class="pengesahan-meta-table">' +
            '<tr><td style="width:46mm; font-weight:bold;">Jenis Dokumen</td><td style="width:4mm;">:</td><td>' + escapeHtml(opts.docKind) + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Judul Dokumen</td><td>:</td><td style="font-weight:bold;">' + escapeHtml((opts.judul || '').trim().toUpperCase()) + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Nomor Dokumen</td><td>:</td><td>' + escapeHtml(opts.nomor || '-') + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Ruang Lingkup / Klaster</td><td>:</td><td>' + escapeHtml(idData.klasterUtama || '-') + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Total Nilai Anggaran</td><td>:</td><td style="font-weight:bold;">' + escapeHtml(opts.totalInfo || '-') + '</td></tr>' +
            '<tr><td style="font-weight:bold;">Tahun Anggaran</td><td>:</td><td>' + escapeHtml(idData.tahunAnggaran) + ' (Data Dasar Tahun ' + escapeHtml(idData.tahunData) + ')</td></tr>' +
            '<tr><td style="font-weight:bold;">Tanggal Penetapan</td><td>:</td><td>' + escapeHtml(formatTanggalIndo(opts.tanggal)) + '</td></tr>' +
        '</table>' +
        '<p class="doc-para">' + escapeHtml(opts.statement || '') + '</p>' +
        buildSignatureGridHtml(
            'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
            idData.pjJabatan, idData.pjNama, idData.pjNip,
            idData.kota, opts.tanggal
        );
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
        currentPage = createDocPageShell({ orientation: 'portrait', footerText: romLabel });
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
                isTable: true,
                orientation: lpOrient,
                tableTitle: (tbls[t].judul || '').trim(),
                cols: tbls[t].cols,
                rows: tbls[t].rows || []
            });
        }

        var lOutro = parseRichTextToBlocks(lp.outro, false, lpOrient);
        for (var k2 = 0; k2 < lOutro.length; k2++) blocks.push(lOutro[k2]);
    }
}

// ==========================================================================
// VISUAL GENERATOR TQM: DIAGRAM FISHBONE 5M+1E (SVG) & POHON MASALAH / RCA
// ==========================================================================

function wrapSvgLines(str, maxChars, maxLines) {
    var words = String(str || '').trim().split(/\s+/);
    var lines = [];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
        var test = cur ? (cur + ' ' + words[i]) : words[i];
        if (test.length <= maxChars) {
            cur = test;
        } else {
            if (cur) lines.push(cur);
            cur = words[i];
            if (lines.length >= maxLines - 1) break;
        }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 2) {
        lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(4, maxChars - 2)) + '..';
    }
    return lines;
}

function buildFishboneSvgHtml(headText, fbObj) {
    fbObj = fbObj || {};
    var topBones = [
        { label: 'MAN (SDM)', items: (fbObj.man || '').split('\n').filter(Boolean), xEnd: 240 },
        { label: 'METHOD (METODE)', items: (fbObj.method || '').split('\n').filter(Boolean), xEnd: 465 },
        { label: 'MATERIAL (BAHAN)', items: (fbObj.material || '').split('\n').filter(Boolean), xEnd: 690 }
    ];
    var botBones = [
        { label: 'MACHINE (ALAT/IT)', items: (fbObj.machine || '').split('\n').filter(Boolean), xEnd: 240 },
        { label: 'MONEY (ANGGARAN)', items: (fbObj.money || '').split('\n').filter(Boolean), xEnd: 465 },
        { label: 'ENVIRONMENT', items: (fbObj.environment || '').split('\n').filter(Boolean), xEnd: 690 }
    ];

    var svg = '<svg class="fishbone-svg" viewBox="0 0 920 390" xmlns="http://www.w3.org/2000/svg">';
    svg += '<rect x="0" y="0" width="920" height="390" fill="#ffffff"/>';

    // Tulang belakang utama (spine)
    svg += '<line x1="25" y1="195" x2="735" y2="195" stroke="#000000" stroke-width="2.5"/>';
    svg += '<polygon points="735,189 749,195 735,201" fill="#000000"/>';

    // Kotak Kepala Ikan (Akibat / Masalah Utama)
    svg += '<rect x="750" y="142" width="160" height="106" rx="5" fill="#f1f5f9" stroke="#000000" stroke-width="2"/>';
    svg += '<text x="830" y="160" text-anchor="middle" font-size="10" font-weight="bold" fill="#000000">AKIBAT / MASALAH:</text>';
    var headLines = wrapSvgLines(headText || 'Masalah Prioritas Utama', 22, 4);
    for (var hl = 0; hl < headLines.length; hl++) {
        svg += '<text x="830" y="' + (178 + hl * 15) + '" text-anchor="middle" font-size="10.5" font-weight="bold" fill="#000000">' + escapeHtml(headLines[hl]) + '</text>';
    }

    // Tulang Atas (Man, Method, Material)
    for (var t = 0; t < topBones.length; t++) {
        var tb = topBones[t];
        var xTop = tb.xEnd - 85;
        svg += '<line x1="' + xTop + '" y1="36" x2="' + tb.xEnd + '" y2="195" stroke="#000000" stroke-width="1.8"/>';
        svg += '<rect x="' + (xTop - 65) + '" y="10" width="130" height="24" rx="3" fill="#e9ecef" stroke="#000000" stroke-width="1.2"/>';
        svg += '<text x="' + xTop + '" y="26" text-anchor="middle" font-size="10" font-weight="bold" fill="#000000">' + escapeHtml(tb.label) + '</text>';

        var itemsTop = tb.items.slice(0, 3);
        for (var k = 0; k < itemsTop.length; k++) {
            var yPos = 66 + k * 46;
            var ratio = (yPos - 36) / (195 - 36);
            var xJoin = xTop + ratio * (tb.xEnd - xTop);
            svg += '<line x1="' + (xJoin - 16) + '" y1="' + yPos + '" x2="' + xJoin + '" y2="' + yPos + '" stroke="#000000" stroke-width="1.1"/>';
            var lines = wrapSvgLines(itemsTop[k], 24, 2);
            for (var li = 0; li < lines.length; li++) {
                svg += '<text x="' + (xJoin - 19) + '" y="' + (yPos - 3 + li * 12) + '" text-anchor="end" font-size="9.2" fill="#000000">' + escapeHtml(lines[li]) + '</text>';
            }
        }
    }

    // Tulang Bawah (Machine, Money, Environment)
    for (var b = 0; b < botBones.length; b++) {
        var bb = botBones[b];
        var xBot = bb.xEnd - 85;
        svg += '<line x1="' + xBot + '" y1="354" x2="' + bb.xEnd + '" y2="195" stroke="#000000" stroke-width="1.8"/>';
        svg += '<rect x="' + (xBot - 65) + '" y="356" width="130" height="24" rx="3" fill="#e9ecef" stroke="#000000" stroke-width="1.2"/>';
        svg += '<text x="' + xBot + '" y="372" text-anchor="middle" font-size="10" font-weight="bold" fill="#000000">' + escapeHtml(bb.label) + '</text>';

        var itemsBot = bb.items.slice(0, 3);
        for (var k2 = 0; k2 < itemsBot.length; k2++) {
            var yPosB = 232 + k2 * 46;
            var ratioB = (354 - yPosB) / (354 - 195);
            var xJoinB = xBot + ratioB * (bb.xEnd - xBot);
            svg += '<line x1="' + (xJoinB - 16) + '" y1="' + yPosB + '" x2="' + xJoinB + '" y2="' + yPosB + '" stroke="#000000" stroke-width="1.1"/>';
            var linesB = wrapSvgLines(itemsBot[k2], 24, 2);
            for (var li2 = 0; li2 < linesB.length; li2++) {
                svg += '<text x="' + (xJoinB - 19) + '" y="' + (yPosB - 3 + li2 * 12) + '" text-anchor="end" font-size="9.2" fill="#000000">' + escapeHtml(linesB[li2]) + '</text>';
            }
        }
    }

    svg += '</svg>';
    return '<div class="fishbone-svg-wrap">' + svg + '</div>';
}

function buildTreeRcaHtml(treeObj) {
    treeObj = treeObj || {};
    function makeNodes(raw, isCore) {
        var arr = String(raw || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (arr.length === 0) arr = ['-'];
        return arr.map(function (txt) {
            return '<div class="tree-node' + (isCore ? ' is-core' : '') + '">' + escapeHtml(txt) + '</div>';
        }).join('');
    }
    return '<div class="tree-rca-box">' +
        '<div class="tree-level">' +
            '<div class="tree-level-label">1. DAMPAK / AKIBAT (TAJUK POHON MASALAH)</div>' +
            '<div class="tree-nodes-row">' + makeNodes(treeObj.dampak, false) + '</div>' +
        '</div>' +
        '<div class="tree-arrow-down">&#8593; &nbsp; &#8593; &nbsp; &#8593;</div>' +
        '<div class="tree-level">' +
            '<div class="tree-level-label">2. MASALAH INTI (BATANG POHON)</div>' +
            '<div class="tree-nodes-row">' + makeNodes(treeObj.inti, true) + '</div>' +
        '</div>' +
        '<div class="tree-arrow-down">&#8593; &nbsp; &#8593; &nbsp; &#8593;</div>' +
        '<div class="tree-level">' +
            '<div class="tree-level-label">3. PENYEBAB LANGSUNG / FAKTOR KONTRIBUTOR RCA</div>' +
            '<div class="tree-nodes-row">' + makeNodes(treeObj.langsung, false) + '</div>' +
        '</div>' +
        '<div class="tree-arrow-down">&#8593; &nbsp; &#8593; &nbsp; &#8593;</div>' +
        '<div class="tree-level">' +
            '<div class="tree-level-label">4. AKAR PENYEBAB SISTEMIK (AKAR POHON / ROOT CAUSE)</div>' +
            '<div class="tree-nodes-row">' + makeNodes(treeObj.akar, false) + '</div>' +
        '</div>' +
    '</div>';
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
            judul: ruk.judul,
            subjudul: ruk.subjudul,
            nomor: nomor,
            penyusun: ruk.penyusun
        }, idData));
        pageCount++;
    }

    if (ruk.showPengesahan) {
        var pLbl = toSmallRoman(romanCounter++);
        container.appendChild(buildPengesahanPage({
            docKind: 'Rencana Usulan Kegiatan (RUK) Berbasis TQM',
            judul: ruk.judul,
            nomor: nomor,
            tanggal: ruk.tanggal,
            totalInfo: formatRupiah(totalUsulan) + ' (Disetujui Final: ' + formatRupiah(totalFinal) + ' | ' + cntFinal + ' dari ' + rukRows.length + ' Kegiatan)',
            statement: 'Dokumen Rencana Usulan Kegiatan (RUK) Tahun Anggaran ' + idData.tahunAnggaran + ' ini telah disusun melalui tahapan analisis Total Quality Management (TQM) secara objektif dan disahkan sebagai dasar pembahasan anggaran serta penyusunan RPK Tahunan, RPK Bulanan, dan Draft DPA di lingkungan ' + idData.puskesmas + '.'
        }, idData, pLbl));
        frontEntries.push({ rowClass: 'toc-row-bab', titleHtml: 'LEMBAR PENGESAHAN', pageText: pLbl });
        pageCount++;
    }

    var tocStartRoman = romanCounter;
    if (ruk.showDaftarIsi) {
        frontEntries.push({ rowClass: 'toc-row-bab', titleHtml: 'DAFTAR ISI', pageText: toSmallRoman(tocStartRoman) });
    }

    var blocks = [];
    var oMas = normalizeOrientation(ruk.orientasi.masalah);
    var oUsg = normalizeOrientation(ruk.orientasi.usg);
    var oFb  = normalizeOrientation(ruk.orientasi.fishbone);
    var oUji = normalizeOrientation(ruk.orientasi.ujiAkar);
    var oSol = normalizeOrientation(ruk.orientasi.solusi);
    var o5w  = normalizeOrientation(ruk.orientasi.plan5w2h);
    var oMat = normalizeOrientation(ruk.orientasi.matriks);

    // KOP & HEADER NASKAH
    if (ruk.showKop) {
        blocks.push({ orientation: 'portrait', keepWithNext: true, html: buildKopHtml(idData) });
    }
    if (ruk.showKop || !ruk.showCover) {
        blocks.push({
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
                '<td><strong>Total Usulan / Final:</strong> ' + formatRupiah(totalUsulan) + ' / ' + formatRupiah(totalFinal) + '</td>' +
                '<td><strong>Tanggal Penetapan:</strong> ' + escapeHtml(formatTanggalIndo(ruk.tanggal)) + '</td>' +
            '</tr></table>'
        });
    }

    // RINGKASAN EKSEKUTIF TQM (SECTION TERPISAH SEBELUM BAB I)
    if (ruk.showRingkasan) {
        var usgMetaTop = getUsgRankedMeta(ruk.usg);
        var topProblemText = usgMetaTop.topIdx >= 0 ? ruk.usg.rows[usgMetaTop.topIdx].masalah : '-';
        var chosenSols = (ruk.solusi || []).filter(function (s) { return s.terpilih; }).map(function (s, idx) { return (idx + 1) + '. ' + s.alternatif; }).join('\n') || '-';

        blocks.push({
            anchorId: 'ruk-ringkasan',
            orientation: 'portrait',
            keepWithNext: true,
            html: '<div class="ka-exec-header">RINGKASAN EKSEKUTIF PERENCANAAN RUK BERBASIS TQM</div>'
        });
        blocks.push({
            isTable: true,
            orientation: 'portrait',
            tableClass: 'ka-summary-table',
            cols: ['Tahap Siklus TQM', 'Ringkasan Hasil Analisis & Keputusan Perencanaan'],
            rows: [
                { cells: [{ text: '1. Masalah Prioritas (#1 ' + (ruk.usg.method === 'usgf' ? 'USGF' : 'USG') + ')', className: 'ka-sum-aspect' }, { text: topProblemText }] },
                { cells: [{ text: '2. Tema & Judul Perbaikan', className: 'ka-sum-aspect' }, { text: (ruk.perumusan.temaPerbaikan || '-') + '\nJudul: ' + (ruk.perumusan.judulPerbaikan || '-') }] },
                { cells: [{ text: '3. Target Initial Goal (SMART)', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smartNarasi || '-' }] },
                { cells: [{ text: '4. Akar Penyebab Dominan', className: 'ka-sum-aspect' }, { text: ruk.ujiAkar.kesimpulan || '-' }] },
                { cells: [{ text: '5. Solusi Terpilih (CARL)', className: 'ka-sum-aspect' }, { text: chosenSols }] },
                { cells: [{ text: '6. Rekapitulasi Usulan RUK', className: 'ka-sum-aspect' }, { text: rukRows.length + ' Usulan Kegiatan (' + cntFinal + ' Disetujui Final untuk RPK Tahunan; termasuk ' + cntNonBudget + ' Non-Anggaran & ' + cntInteg + ' Terintegrasi).\nTotal Usulan: ' + formatRupiah(totalUsulan) + ' | Pagu Final ke RPK: ' + formatRupiah(totalFinal) + '.' }] }
            ]
        });
    }

    // BAB I. PENDAHULUAN
    blocks.push({
        anchorId: 'ruk-bab1',
        orientation: 'portrait',
        pageBreakBefore: !!ruk.showRingkasan,
        keepWithNext: true,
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

    // BAB II. ANALISIS SITUASI, IDENTIFIKASI & PRIORITAS MASALAH
    blocks.push({
        anchorId: 'ruk-bab2',
        orientation: oMas,
        pageBreakBefore: !!ruk.babNewPage,
        keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB II<br>ANALISIS MASALAH DAN PENETAPAN PRIORITAS</div>'
    });

    // II.A Daftar Masalah Potensial
    blocks.push({ anchorId: 'ruk-b2a', orientation: oMas, keepWithNext: true, html: '<div class="ka-sub-header">A. Daftar Masalah Potensial Multi-Sumber (SPM, PKP, Mutu, Keluhan, SKM, SMD/MMD, Regulasi &amp; Lokmin)</div>' });
    var potRows = (ruk.potensial || []).map(function (p, idx) {
        return {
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
        cols: ['No', 'Sumber Data / Masukan', 'Klaster / Program', 'Uraian Masalah Potensial', 'Target', 'Capaian', 'Gap', 'Tindak Lanjut'],
        rows: potRows
    });

    // II.B Identifikasi Masalah
    blocks.push({ anchorId: 'ruk-b2b', orientation: oMas, keepWithNext: true, html: '<div class="ka-sub-header">B. Identifikasi Masalah (Kesenjangan Kinerja dan Dampak)</div>' });
    var idRows = (ruk.identifikasi || []).map(function (im, idx) {
        return {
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
        tableTitle: 'Tabel 2.2 Matriks Identifikasi Masalah UPTD Puskesmas Tahun ' + idData.tahunData,
        cols: ['No', 'Sumber', 'Klaster / Upaya', 'Pernyataan Masalah Teridentifikasi', 'Target', 'Capaian', 'Gap / Selisih', 'Dampak Jika Tidak Ditangani'],
        rows: idRows
    });

    // II.C Penetapan Prioritas Masalah (USG / USGF)
    var isUsgf = (ruk.usg.method === 'usgf');
    var usgMeta = getUsgRankedMeta(ruk.usg);
    blocks.push({
        anchorId: 'ruk-b2c', orientation: oUsg, keepWithNext: true,
        html: '<div class="ka-sub-header">C. Penetapan Prioritas Masalah (Metode ' + (isUsgf ? 'USGF' : 'USG') + ' — Skala 1–5, ' + (ruk.usg.formula === 'mul' ? 'Perkalian' : 'Penjumlahan') + ')</div>'
    });
    var usgCols = isUsgf
        ? ['No', 'Klaster / Program', 'Uraian Masalah', 'U', 'S', 'G', 'F', 'Total Skor', 'Peringkat', 'Justifikasi Skoring']
        : ['No', 'Klaster / Program', 'Uraian Masalah', 'U', 'S', 'G', 'Total Skor', 'Peringkat', 'Justifikasi Skoring'];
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
        return { rowClass: rk === 1 ? 'rank-1-row' : '', cells: cells };
    });
    blocks.push({
        isTable: true, orientation: oUsg, tableClass: 'dense-table',
        tableTitle: 'Tabel 2.3 Matriks Penetapan Prioritas Masalah Metode ' + (isUsgf ? 'USGF (Urgency, Seriousness, Growth, Feasibility)' : 'USG (Urgency, Seriousness, Growth)'),
        cols: usgCols,
        rows: usgTableRows
    });

    // BAB III. PERUMUSAN MASALAH, SMART GOAL & ANALISIS AKAR PENYEBAB
    blocks.push({
        anchorId: 'ruk-bab3',
        orientation: 'portrait',
        pageBreakBefore: !!ruk.babNewPage,
        keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB III<br>PERUMUSAN MASALAH, TARGET SMART DAN ANALISIS AKAR PENYEBAB</div>'
    });

    blocks.push({ anchorId: 'ruk-b3a', orientation: 'portrait', keepWithNext: true, html: '<div class="ka-sub-header">A. Perumusan Masalah Prioritas, Tema dan Judul Perbaikan (TQM)</div>' });
    blocks.push({
        orientation: 'portrait', keepWithNext: false,
        html: '<div class="tqm-highlight-box">' +
            '<div class="tqm-highlight-title">1. Rumusan Masalah Prioritas (4W + 1H)</div>' +
            '<div class="tqm-highlight-body">' + escapeHtml(ruk.perumusan.rumusanMasalah || '-') + '</div>' +
            '<div class="tqm-highlight-title" style="margin-top:2.5mm;">2. Topik / Tema dan Judul Perbaikan</div>' +
            '<div class="tqm-highlight-body"><strong>Tema Perbaikan:</strong> ' + escapeHtml(ruk.perumusan.temaPerbaikan || '-') + '\n<strong>Judul Proyek Perbaikan:</strong> ' + escapeHtml(ruk.perumusan.judulPerbaikan || '-') + '</div>' +
        '</div>'
    });

    // III.B Target Initial Goal (SMART)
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
            { rowClass: 'rank-1-row', cells: [{ text: 'Pernyataan Initial Goal', className: 'ka-sum-aspect' }, { text: ruk.perumusan.smartNarasi || '-' }] }
        ]
    });

    // III.C Analisis Akar Penyebab (Fishbone 5M+1E, 5 Whys, Pohon Masalah/RCA)
    blocks.push({ anchorId: 'ruk-b3c', orientation: oFb, keepWithNext: true, html: '<div class="ka-sub-header">C. Analisis Akar Penyebab Masalah</div>' });

    if (ruk.akar.useFishbone) {
        blocks.push({
            orientation: oFb, keepWithNext: true,
            html: '<div class="doc-table-caption">Gambar 3.1 Diagram Fishbone (Ishikawa 5M + 1E) Analisis Akar Penyebab Masalah</div>'
        });
        blocks.push({
            orientation: oFb, keepWithNext: false,
            html: buildFishboneSvgHtml(ruk.akar.fishboneHead, ruk.akar.fishbone)
        });
        blocks.push({
            isTable: true, orientation: oFb, tableClass: 'dense-table',
            tableTitle: 'Tabel 3.2 Rincian Faktor Penyebab Masalah Berdasarkan Kategori 5M + 1E',
            cols: ['No', 'Kategori 5M + 1E', 'Rincian Potensi Penyebab Masalah'],
            rows: [
                ['1', 'Man (SDM / Petugas / Sasaran)', ruk.akar.fishbone.man || '-'],
                ['2', 'Method (Metode / SOP / Alur)', ruk.akar.fishbone.method || '-'],
                ['3', 'Material (Bahan / Media / Logistik)', ruk.akar.fishbone.material || '-'],
                ['4', 'Machine (Alat / Sarpras / Aplikasi)', ruk.akar.fishbone.machine || '-'],
                ['5', 'Money (Anggaran / Pendanaan)', ruk.akar.fishbone.money || '-'],
                ['6', 'Environment (Lingkungan / Sosbud / Geografis)', ruk.akar.fishbone.environment || '-']
            ]
        });
    }

    if (ruk.akar.useFiveWhys && (ruk.akar.fiveWhys || []).length > 0) {
        var fwRows = ruk.akar.fiveWhys.map(function (c, idx) {
            return {
                cells: [
                    { text: String(idx + 1), className: 'center-cell' },
                    { text: (c.kategori || '-') + '\n(' + (c.gejala || '-') + ')' },
                    { text: c.w1 || '-' },
                    { text: c.w2 || '-' },
                    { text: c.w3 || '-' },
                    { text: c.w4 || '-' },
                    { text: c.w5 || '-', style: 'font-weight:bold;' }
                ]
            };
        });
        blocks.push({
            isTable: true, orientation: oFb, tableClass: 'dense-table',
            tableTitle: 'Tabel 3.3 Analisis 5 Whys (Penelusuran Berjenjang Menuju Akar Penyebab)',
            cols: ['No', 'Faktor & Gejala Awal', 'Why 1', 'Why 2', 'Why 3', 'Why 4', 'Why 5 (Akar Penyebab)'],
            rows: fwRows
        });
    }

    if (ruk.akar.useTreeRca) {
        blocks.push({
            orientation: oFb, keepWithNext: true,
            html: '<div class="doc-table-caption">Gambar 3.2 Pohon Masalah (Problem Tree) dan Analisis Akar Masalah (RCA)</div>'
        });
        blocks.push({
            orientation: oFb, keepWithNext: false,
            html: buildTreeRcaHtml(ruk.akar.treeRca)
        });
    }

    // III.D Uji Verifikasi / Korelasi & Akar Penyebab Dominan
    blocks.push({ anchorId: 'ruk-b3d', orientation: oUji, keepWithNext: true, html: '<div class="ka-sub-header">D. Uji Verifikasi Fakta Lapangan / Uji Korelasi dan Penetapan Akar Penyebab Dominan</div>' });
    if (ruk.ujiAkar.enabled && (ruk.ujiAkar.rows || []).length > 0) {
        var ujiRows = ruk.ujiAkar.rows.map(function (u, idx) {
            var isDom = String(u.statusDominan || '').indexOf('Dominan') >= 0;
            return {
                rowClass: isDom ? 'rank-1-row' : '',
                cells: [
                    { text: String(idx + 1), className: 'center-cell' },
                    { text: u.kategori || '-' },
                    { text: u.penyebabDiduga || '-' },
                    { text: u.metodeUji || '-' },
                    { text: u.hasilUji || '-' },
                    { text: u.statusDominan || '-', className: 'center-cell' }
                ]
            };
        });
        blocks.push({
            isTable: true, orientation: oUji, tableClass: 'dense-table',
            tableTitle: 'Tabel 3.4 Hasil Uji Korelasi / Uji Verifikasi Fakta Lapangan Penyebab Diduga Dominan',
            cols: ['No', 'Faktor', 'Akar Penyebab Diduga Dominan', 'Metode Uji (Korelasi / Audit / Observasi)', 'Hasil Uji Fakta / Nilai Statistik', 'Kesimpulan Uji'],
            rows: ujiRows
        });
    }
    blocks.push({
        orientation: oUji, keepWithNext: false,
        html: '<div class="tqm-highlight-box">' +
            '<div class="tqm-highlight-title">Rumusan Akar Penyebab Masalah Dominan Terpilih</div>' +
            '<div class="tqm-highlight-body">' + escapeHtml(ruk.ujiAkar.kesimpulan || '-') + '</div>' +
        '</div>'
    });

    // BAB IV. PEMILIHAN SOLUSI & RENCANA PERBAIKAN 5W + 2H
    blocks.push({
        anchorId: 'ruk-bab4',
        orientation: oSol,
        pageBreakBefore: !!ruk.babNewPage,
        keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB IV<br>PEMILIHAN SOLUSI DAN PERENCANAAN PERBAIKAN (5W + 2H)</div>'
    });

    blocks.push({ anchorId: 'ruk-b4a', orientation: oSol, keepWithNext: true, html: '<div class="ka-sub-header">A. Evaluasi Alternatif Solusi dan Penetapan Solusi Terpilih (Matriks CARL)</div>' });
    var carlMeta = getCarlRankedMeta(ruk.solusi);
    var solRows = (ruk.solusi || []).map(function (s, idx) {
        return {
            rowClass: s.terpilih ? 'rank-1-row' : '',
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: s.akarRef || '-' },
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
        tableTitle: 'Tabel 4.1 Matriks Seleksi Alternatif Solusi Metode CARL (Capability, Accessibility, Readiness, Leverage)',
        cols: ['No', 'Akar Penyebab Acuan', 'Alternatif Solusi', 'C', 'A', 'R', 'L', 'Skor', 'Rank', 'Keputusan', 'Keterangan / Alasan'],
        rows: solRows
    });

    // IV.B Rencana Perbaikan 5W + 2H
    blocks.push({ anchorId: 'ruk-b4b', orientation: o5w, keepWithNext: true, html: '<div class="ka-sub-header">B. Perencanaan Perbaikan Berbasis Prinsip 5W + 2H (Berkorelasi Akar Dominan &amp; Solusi Terpilih)</div>' });
    var p5Rows = (ruk.plan5w2h || []).map(function (p, idx) {
        return {
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: 'Akar: ' + (p.akarRef || '-') + '\nSolusi: ' + (p.solusiRef || '-') },
                { text: p.what || '-' },
                { text: p.why || '-' },
                { text: p.where || '-' },
                { text: p.when || '-' },
                { text: p.who || '-' },
                { text: p.how || '-' },
                { text: (p.howMuch || '-') + '\n[' + (p.kategori || 'Beranggaran') + ']' }
            ]
        };
    });
    blocks.push({
        isTable: true, orientation: o5w, tableClass: 'dense-table',
        tableTitle: 'Tabel 4.2 Matriks Rencana Perbaikan Operasional 5W + 2H Tahun ' + idData.tahunAnggaran,
        cols: ['No', 'Acuan Akar & Solusi', 'What (Kegiatan)', 'Why (Tujuan/Target)', 'Where (Lokasi)', 'When (Waktu)', 'Who (PJ/Pelaksana)', 'How (Metode)', 'How Much (Biaya & Kategori)'],
        rows: p5Rows
    });

    // BAB V. MATRIKS RENCANA USULAN KEGIATAN (RUK) & PENUTUP
    blocks.push({
        anchorId: 'ruk-bab5',
        orientation: oMat,
        pageBreakBefore: !!ruk.babNewPage,
        keepWithNext: true,
        html: '<div class="ka-sec-header is-bab-style">BAB V<br>MATRIKS RENCANA USULAN KEGIATAN (RUK) TAHUN ' + escapeHtml(idData.tahunAnggaran) + '</div>'
    });
    blocks.push({
        anchorId: 'ruk-b5a', orientation: oMat, keepWithNext: true,
        html: '<div class="ka-sub-header">A. Matriks Rencana Usulan Kegiatan (Beranggaran, Non-Anggaran, dan Terintegrasi)</div>'
    });

    var matRows = rukRows.map(function (r, idx) {
        var amt = computeRowAmount(r);
        var rincianHitung = r.kategoriAnggaran === 'Beranggaran'
            ? (formatNumberID(r.volume) + ' ' + (r.satuan || '') + ' × ' + formatNumberID(r.frekuensi) + ' ' + (r.satuanFrek || '') + ' × ' + formatRupiah(r.hargaSatuan))
            : ('[' + r.kategoriAnggaran + ']');
        return {
            rowClass: r.statusFinal === 'Disetujui Final' ? '' : '',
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
        cells: [
            { text: 'Terbilang (Usulan Final ke RPK Tahunan): ' + terbilangAngka(totalFinal) + ' Rupiah', colSpan: 11, style: 'font-style:italic; font-weight:bold;' }
        ]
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
            orientation: 'portrait', keepWithNext: false,
            html: '<div class="ka-end-sig-wrap">' + buildSignatureGridHtml(
                'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
                idData.pjJabatan, idData.pjNama, idData.pjNip,
                idData.kota, ruk.tanggal
            ) + '</div>'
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
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'B. Identifikasi Masalah (Kesenjangan / Gap)', pageText: String(am['ruk-b2b'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'C. Penetapan Prioritas Masalah (' + (isUsgf ? 'USGF' : 'USG') + ')', pageText: String(am['ruk-b2c'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'BAB III &nbsp; PERUMUSAN MASALAH, TARGET SMART &amp; AKAR PENYEBAB', pageText: String(am['ruk-bab3'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'A. Perumusan Masalah Prioritas, Tema &amp; Judul Perbaikan', pageText: String(am['ruk-b3a'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'B. Penetapan Target Initial Goal (SMART)', pageText: String(am['ruk-b3b'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'C. Analisis Akar Penyebab (Fishbone / 5 Whys / Pohon Masalah)', pageText: String(am['ruk-b3c'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'D. Uji Verifikasi / Korelasi &amp; Akar Penyebab Dominan', pageText: String(am['ruk-b3d'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'BAB IV &nbsp; PEMILIHAN SOLUSI DAN RENCANA PERBAIKAN (5W + 2H)', pageText: String(am['ruk-bab4'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'A. Seleksi Alternatif Solusi (CARL)', pageText: String(am['ruk-b4a'] || 1) });
        toc.push({ rowClass: 'toc-row-sub', titleHtml: 'B. Perencanaan Perbaikan 5W + 2H', pageText: String(am['ruk-b4b'] || 1) });
        toc.push({ rowClass: 'toc-row-bab', titleHtml: 'BAB V &nbsp; MATRIKS RENCANA USULAN KEGIATAN (RUK) &amp; PENUTUP', pageText: String(am['ruk-bab5'] || 1) });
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
            judul: rpkt.judul,
            subjudul: rpkt.subjudul,
            nomor: nomor,
            penyusun: state.ruk.penyusun
        }, idData));
        pageCount++;
    }

    if (rpkt.showPengesahan) {
        var pLbl = toSmallRoman(romanCounter++);
        container.appendChild(buildPengesahanPage({
            docKind: 'Rencana Pelaksanaan Kegiatan (RPK) Tahunan',
            judul: rpkt.judul,
            nomor: nomor,
            tanggal: rpkt.tanggal,
            totalInfo: formatRupiah(totalPagu) + ' (' + rows.length + ' Kegiatan Final Terjadwal 12 Bulan)',
            statement: 'Rencana Pelaksanaan Kegiatan (RPK) Tahunan Tahun Anggaran ' + idData.tahunAnggaran + ' ini disusun berdasarkan RUK Final yang telah disetujui dan menjadi acuan resmi penjabaran RPK Bulanan serta penyusunan Draft DPA di lingkungan ' + idData.puskesmas + '.'
        }, idData, pLbl));
        frontEntries.push({ rowClass: 'toc-row-bab', titleHtml: 'LEMBAR PENGESAHAN', pageText: pLbl });
        pageCount++;
    }

    var tocStartRoman = romanCounter;
    if (rpkt.showDaftarIsi) {
        frontEntries.push({ rowClass: 'toc-row-bab', titleHtml: 'DAFTAR ISI', pageText: toSmallRoman(tocStartRoman) });
    }

    var blocks = [];
    if (rpkt.showKop) blocks.push({ orientation: 'portrait', keepWithNext: true, html: buildKopHtml(idData) });
    if (rpkt.showKop || !rpkt.showCover) {
        blocks.push({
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

    // Tabel Rekap Perbandingan RUK Final vs RPK Definitif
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

    // Matriks RPK Tahunan (Gantt 12 Bulan)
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
        return { cells: cells };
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
        cells: [
            { text: 'Terbilang: ' + terbilangAngka(totalPagu) + ' Rupiah', colSpan: 19, style: 'font-style:italic; font-weight:bold;' }
        ]
    });

    blocks.push({
        isTable: true, orientation: orient, tableClass: 'gantt-table', colClasses: gColCls,
        tableTitle: 'Tabel 2. Matriks RPK Tahunan dan Jadwal Pelaksanaan 12 Bulan Tahun Anggaran ' + idData.tahunAnggaran,
        cols: gCols, rows: gRows
    });

    if (rpkt.showTtdAkhir) {
        blocks.push({
            orientation: orient, keepWithNext: false,
            html: '<div class="ka-end-sig-wrap">' + buildSignatureGridHtml(
                'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
                idData.pjJabatan, idData.pjNama, idData.pjNip,
                idData.kota, rpkt.tanggal
            ) + '</div>'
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
// RENDERER 3: DOKUMEN RPK BULANAN (BREAKDOWN OPERASIONAL RPK TAHUNAN)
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
            judul: rpkb.judul,
            subjudul: coverSub,
            nomor: nomor,
            penyusun: state.ruk.penyusun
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
            blocks.push({ orientation: orient, pageBreakBefore: (mi > 0), keepWithNext: true, html: buildKopHtml(idData) });
        }
        blocks.push({
            orientation: orient,
            pageBreakBefore: (!rpkb.showKop && mi > 0),
            keepWithNext: true,
            html: '<div class="ka-header-title-block">' +
                '<div class="ka-header-kind">RENCANA PELAKSANAAN KEGIATAN (RPK) BULANAN</div>' +
                '<div class="ka-header-title">' + escapeHtml((rpkb.judul || '').trim().toUpperCase()) + ' — BULAN ' + mName.toUpperCase() + ' ' + escapeHtml(idData.tahunAnggaran) + '</div>' +
                '<div class="ka-header-nomor">Nomor : ' + escapeHtml(nomor) + '</div>' +
            '</div>'
        });

        if ((mNote || '').trim()) {
            blocks.push({
                orientation: orient, keepWithNext: true,
                html: '<div class="tqm-highlight-box" style="margin-bottom:2mm;">' +
                    '<div class="tqm-highlight-title">Catatan Evaluasi Bulan Lalu &amp; Fokus Lokakarya Mini Bulan ' + mName + ' ' + escapeHtml(idData.tahunAnggaran) + '</div>' +
                    '<div class="tqm-highlight-body">' + escapeHtml(mNote) + '</div>' +
                '</div>'
            });
        }

        var tRows = mRows.map(function (row, idx) {
            return {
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
                cells: [
                    { text: 'Terbilang: ' + terbilangAngka(mTotal) + ' Rupiah', colSpan: 10, style: 'font-style:italic; font-weight:bold;' }
                ]
            });
        }

        blocks.push({
            isTable: true, orientation: orient, tableClass: 'dense-table',
            tableTitle: 'Matriks RPK Bulanan (Breakdown RPK Tahunan) — Bulan ' + mName + ' ' + idData.tahunAnggaran,
            cols: ['No', 'Upaya / Klaster', 'Kegiatan Operasional', 'Sasaran & Volume', 'Pelaksana / PJ', 'Jadwal / Tanggal', 'Lokasi', 'Target Output', 'Biaya (Rp)', 'Sumber'],
            rows: tRows
        });

        if (rpkb.showTtdAkhir) {
            blocks.push({
                orientation: orient, keepWithNext: false,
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
// RENDERER 4: DRAFT DPA (DOKUMEN PELAKSANAAN ANGGARAN — PERMENDAGRI 77/2020)
// ==========================================================================

function renderDpaPreview(container, idData) {
    var dpa = state.dpa;
    var orient = normalizeOrientation(dpa.orientasi);
    var rows = getFilteredDpaRows();
    var pageCount = 0;

    var grandTotal = 0, tw1 = 0, tw2 = 0, tw3 = 0, tw4 = 0;
    for (var i = 0; i < rows.length; i++) {
        grandTotal += computeDpaRowAmount(rows[i]);
        tw1 += (parseFloat(rows[i].tw1) || 0);
        tw2 += (parseFloat(rows[i].tw2) || 0);
        tw3 += (parseFloat(rows[i].tw3) || 0);
        tw4 += (parseFloat(rows[i].tw4) || 0);
    }

    if (dpa.showCover) {
        container.appendChild(buildCoverPage({
            docKind: 'DRAFT DOKUMEN PELAKSANAAN ANGGARAN (DPA)',
            judul: (dpa.jenis || 'DRAFT DPA') + ' — ' + idData.puskesmas,
            subjudul: (dpa.klasifikasi.subKegiatan || '') + (dpa.filterSumber !== 'ALL' ? (' (Filter Sumber Dana: ' + dpa.filterSumber + ')') : ''),
            nomor: dpa.nomor || '-',
            penyusun: 'Tim Anggaran & Pejabat Keuangan ' + idData.puskesmas
        }, idData));
        pageCount++;
    }

    var blocks = [];
    if (dpa.showKop) blocks.push({ orientation: orient, keepWithNext: true, html: buildKopHtml(idData) });

    // Header Formulir Resmi DPA
    blocks.push({
        orientation: orient, keepWithNext: true,
        html: '<table class="dpa-form-header"><tr>' +
            '<td class="dpa-form-title">' +
                'DOKUMEN PELAKSANAAN ANGGARAN SATUAN KERJA PERANGKAT DAERAH<br>' +
                escapeHtml(dpa.jenis || 'DRAFT DPA') + ' — TAHUN ANGGARAN ' + escapeHtml(idData.tahunAnggaran) +
                '<div style="font-size:9pt; font-weight:normal; margin-top:2px;">Nomor: ' + escapeHtml(dpa.nomor || '-') +
                (dpa.filterSumber !== 'ALL' ? (' &nbsp;|&nbsp; Sumber Dana: ' + escapeHtml(dpa.filterSumber)) : '') + '</div>' +
            '</td>' +
            '<td class="dpa-form-code">FORMULIR<br>DRAFT DPA-BELANJA<br>TA ' + escapeHtml(idData.tahunAnggaran) + '</td>' +
        '</tr></table>'
    });

    // Klasifikasi Program & Sub-Kegiatan
    var kl = dpa.klasifikasi || {};
    blocks.push({
        orientation: orient, keepWithNext: true,
        html: '<table class="dpa-klasifikasi-table">' +
            '<tr><td class="dpa-k-lbl">Urusan Pemerintahan</td><td class="dpa-k-sep">:</td><td>' + escapeHtml(kl.urusan || '-') + '</td></tr>' +
            '<tr><td class="dpa-k-lbl">Organisasi / Unit Kerja</td><td class="dpa-k-sep">:</td><td>' + escapeHtml(idData.dinas + ' — ' + idData.puskesmas) + '</td></tr>' +
            '<tr><td class="dpa-k-lbl">Program</td><td class="dpa-k-sep">:</td><td>' + escapeHtml(kl.program || '-') + '</td></tr>' +
            '<tr><td class="dpa-k-lbl">Kegiatan</td><td class="dpa-k-sep">:</td><td>' + escapeHtml(kl.kegiatan || '-') + '</td></tr>' +
            '<tr><td class="dpa-k-lbl">Sub-Kegiatan</td><td class="dpa-k-sep">:</td><td style="font-weight:bold;">' + escapeHtml(kl.subKegiatan || '-') + '</td></tr>' +
            '<tr><td class="dpa-k-lbl">Lokasi &amp; Sasaran</td><td class="dpa-k-sep">:</td><td>' + escapeHtml(kl.lokasiSasaran || '-') + '</td></tr>' +
            '<tr><td class="dpa-k-lbl">Alokasi Anggaran</td><td class="dpa-k-sep">:</td><td style="font-weight:bold;">' + formatRupiah(grandTotal) + ' (' + terbilangAngka(grandTotal) + ' Rupiah)</td></tr>' +
        '</table>'
    });

    // Tabel Indikator & Tolok Ukur Kinerja Belanja
    if (dpa.showIndikator) {
        blocks.push({
            isTable: true, orientation: orient, tableClass: 'dense-table',
            tableTitle: '1. Indikator dan Tolok Ukur Kinerja Belanja Langsung / Operasional',
            cols: ['Indikator', 'Tolok Ukur & Target Kinerja (Sinkron RUK & RPK Final)'],
            rows: [
                { cells: [{ text: 'Capaian Program', style: 'font-weight:bold; width:38mm;' }, { text: dpa.indikator.capaian || '-' }] },
                { cells: [{ text: 'Masukan (Input Dana)', style: 'font-weight:bold;' }, { text: formatRupiah(grandTotal) + ' (' + terbilangAngka(grandTotal) + ' Rupiah)' }] },
                { cells: [{ text: 'Keluaran (Output)', style: 'font-weight:bold;' }, { text: dpa.indikator.keluaran || '-' }] },
                { cells: [{ text: 'Hasil (Outcome)', style: 'font-weight:bold;' }, { text: dpa.indikator.hasil || '-' }] }
            ]
        });
    }

    // Tabel Rincian Belanja per Kode Rekening
    var dpaTableRows = rows.map(function (r, idx) {
        var sub = computeDpaRowAmount(r);
        var volTxt = formatNumberID(r.volume) + ' ' + (r.satuan || '') + ' × ' + formatNumberID(r.frekuensi) + ' ' + (r.satuanFrek || '');
        return {
            cells: [
                { text: String(idx + 1), className: 'center-cell' },
                { text: (r.kodeRekening || '-') + '\n' + (r.namaRekening || ''), style: 'font-weight:bold;' },
                { text: (r.uraianBelanja || '-') + (r.spesifikasi ? '\nSpesifikasi: ' + r.spesifikasi : '') },
                { text: volTxt, className: 'center-cell' },
                { text: formatRupiah(r.hargaSatuan || 0), className: 'num-cell' },
                { text: formatRupiah(sub), className: 'num-cell', style: 'font-weight:bold;' },
                { text: r.sumberDana || '-', className: 'center-cell' }
            ]
        };
    });
    if (dpaTableRows.length === 0) {
        dpaTableRows.push({ cells: [{ text: 'Belum ada rincian belanja untuk filter sumber dana ini.', colSpan: 7, className: 'center-cell' }] });
    } else {
        dpaTableRows.push({
            rowClass: 'total-row',
            cells: [
                { text: 'JUMLAH TOTAL ANGGARAN DRAFT DPA', colSpan: 5, style: 'text-align:right;' },
                { text: formatRupiah(grandTotal), className: 'num-cell' },
                { text: '', className: 'center-cell' }
            ]
        });
        dpaTableRows.push({
            cells: [{ text: 'Terbilang: ' + terbilangAngka(grandTotal) + ' Rupiah', colSpan: 7, style: 'font-style:italic; font-weight:bold;' }]
        });
    }

    blocks.push({
        isTable: true, orientation: orient, tableClass: 'dense-table',
        tableTitle: '2. Rincian Dokumen Pelaksanaan Anggaran Belanja per Kode Rekening',
        cols: ['No', 'Kode & Nama Rekening', 'Uraian Belanja & Spesifikasi', 'Koefisien (Vol × Frek)', 'Harga Satuan', 'Jumlah (Rp)', 'Sumber'],
        rows: dpaTableRows
    });

    if ((dpa.catatan || '').trim()) {
        blocks.push({
            orientation: orient, keepWithNext: false,
            html: '<div class="rab-note">Catatan: ' + escapeHtml(dpa.catatan.trim()) + '</div>'
        });
    }

    // Tabel Rencana Penarikan Dana per Triwulan (TW I–IV)
    if (dpa.showTriwulan && rows.length > 0) {
        var twRows = rows.map(function (r, idx) {
            var rSum = (parseFloat(r.tw1) || 0) + (parseFloat(r.tw2) || 0) + (parseFloat(r.tw3) || 0) + (parseFloat(r.tw4) || 0);
            return {
                cells: [
                    { text: String(idx + 1), className: 'center-cell' },
                    { text: r.kodeRekening || '-', className: 'nowrap-cell' },
                    { text: r.uraianBelanja || '-' },
                    { text: formatRupiah(r.tw1 || 0), className: 'num-cell' },
                    { text: formatRupiah(r.tw2 || 0), className: 'num-cell' },
                    { text: formatRupiah(r.tw3 || 0), className: 'num-cell' },
                    { text: formatRupiah(r.tw4 || 0), className: 'num-cell' },
                    { text: formatRupiah(rSum), className: 'num-cell', style: 'font-weight:bold;' }
                ]
            };
        });
        twRows.push({
            rowClass: 'total-row',
            cells: [
                { text: 'TOTAL PENARIKAN DANA PER TRIWULAN', colSpan: 3, style: 'text-align:right;' },
                { text: formatRupiah(tw1), className: 'num-cell' },
                { text: formatRupiah(tw2), className: 'num-cell' },
                { text: formatRupiah(tw3), className: 'num-cell' },
                { text: formatRupiah(tw4), className: 'num-cell' },
                { text: formatRupiah(tw1 + tw2 + tw3 + tw4), className: 'num-cell' }
            ]
        });

        blocks.push({
            isTable: true, orientation: orient, tableClass: 'dense-table',
            tableTitle: '3. Rencana Penarikan Dana (Cash Budget) per Triwulan Tahun Anggaran ' + idData.tahunAnggaran,
            cols: ['No', 'Kode Rekening', 'Uraian Belanja', 'Triwulan I', 'Triwulan II', 'Triwulan III', 'Triwulan IV', 'Total (Rp)'],
            rows: twRows
        });
    }

    // Pengesahan Draft DPA
    var sigDpaHtml = '<div class="ka-end-sig-wrap">' + buildSignatureGridHtml(
        'Kepala ' + idData.puskesmas, idData.kaPuskesmas, idData.nipKa,
        idData.keuJabatan, idData.keuNama, idData.keuNip,
        idData.kota, dpa.tanggal
    );
    if (dpa.showPengesahanDinkes) {
        sigDpaHtml += '<div class="dpa-dinkes-sig-wrap">' +
            '<div style="font-size:10pt;">Mengesahkan / Menyetujui,</div>' +
            '<div style="font-size:10pt; font-weight:bold;">Kepala ' + escapeHtml(idData.dinas) + ' Kabupaten ' + escapeHtml(idData.kota) + '</div>' +
            '<div style="height:18mm;"></div>' +
            '<div style="font-size:10pt; font-weight:bold; text-decoration:underline;">' + escapeHtml(idData.kaDinkes || '-') + '</div>' +
            '<div style="font-size:9.5pt;">' + (idData.nipKaDinkes ? 'NIP. ' + escapeHtml(idData.nipKaDinkes) : '') + '</div>' +
        '</div>';
    }
    sigDpaHtml += '</div>';
    blocks.push({ orientation: orient, keepWithNext: false, html: sigDpaHtml });

    appendLampiransToBlocks(blocks, dpa.lampirans, 'dpa-lamp');

    var bodyRes = paginateFlowBlocks(container, blocks, function (idx, o) {
        if (dpa.showFooter) {
            return createDocPageShell({
                orientation: o, isBookFooter: true,
                footerHtml: '<span class="footer-doc-title">' + escapeHtml('DRAFT DPA ' + idData.tahunAnggaran + ' — ' + idData.puskesmas) + '</span>' +
                    '<span class="footer-doc-right"><span class="footer-doc-nomor">' + escapeHtml(dpa.nomor || '') + '</span><span class="footer-page-num">' + (idx + 1) + '</span></span>'
            });
        }
        return createDocPageShell({ orientation: o });
    });
    pageCount += bodyRes.pages.length;
    return pageCount;
}

// ==========================================================================
// DISPATCHER PRATINJAU UTAMA & PEMBARUAN BADGE NAVBAR
// ==========================================================================

function updatePreview() {
    var container = document.getElementById('previewAreaContainer');
    if (!container) return;
    container.innerHTML = '';
    var idData = getIdentityData();

    if (currentDocMode === 'ruk') {
        totalRenderedPages = renderRukPreview(container, idData);
    } else if (currentDocMode === 'rpk_tahunan') {
        totalRenderedPages = renderRpkTahunanPreview(container, idData);
    } else if (currentDocMode === 'rpk_bulanan') {
        totalRenderedPages = renderRpkBulananPreview(container, idData);
    } else if (currentDocMode === 'dpa') {
        totalRenderedPages = renderDpaPreview(container, idData);
    }

    var landCount = container.querySelectorAll('.doc-page.is-landscape').length;
    var badgeEl = document.getElementById('pageSummaryBadge');
    if (badgeEl) {
        var modeLabels = { ruk: 'RUK', rpk_tahunan: 'RPK Thn', rpk_bulanan: 'RPK Bln', dpa: 'Draft DPA' };
        var fontInfo = (FONT_FAMILIES[currentFontFamily] || FONT_FAMILIES.arial).label + ' ' + currentFontSize + 'pt';
        var landInfo = landCount > 0 ? (' &bull; ' + landCount + ' Land.') : '';
        var spInfo = 'Spasi ' + (LINE_SPACINGS[currentLineSpacing] ? LINE_SPACINGS[currentLineSpacing].label : '1,15');
        badgeEl.innerHTML = '<i class="fa-solid fa-layer-group"></i> ' + totalRenderedPages +
            ' Hal. (' + (modeLabels[currentDocMode] || 'RUK') + ' &bull; ' + PAPER_SIZES[currentPaperSize].label + landInfo + ' &bull; ' + fontInfo + ' &bull; ' + spInfo + ')';
    }
}
