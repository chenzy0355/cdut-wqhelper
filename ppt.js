(function() {
    window.__WQT = window.__WQT || {};
    var utils = window.__WQT.utils;

    var QUALITY_PRESETS = {
        original: { key: 'original', maxWidth: 0, quality: 0.92, label: '原画 (0.92)' },
        balanced: { key: 'balanced', maxWidth: 1920, quality: 0.80, label: '均衡 (0.80·推荐)' },
        compact: { key: 'compact', maxWidth: 1280, quality: 0.72, label: '轻量 (720P)' }
    };

    function getQualityConfig(presetKey) {
        var key = presetKey || localStorage.getItem('wqt_ppt_quality') || 'balanced';
        return QUALITY_PRESETS[key] || QUALITY_PRESETS.balanced;
    }

    function isDedupEnabled() {
        return localStorage.getItem('wqt_ppt_dedup') !== 'false';
    }

    // 复用离屏 16x9 canvas 计算 dHash + 缩略灰度 MAD
    var fpCanvas = null;
    var fpCtx = null;

    function computeFingerprint(img) {
        try {
            if (!fpCanvas) {
                fpCanvas = document.createElement('canvas');
                fpCanvas.width = 16;
                fpCanvas.height = 9;
                fpCtx = fpCanvas.getContext('2d', { willReadFrequently: true });
            }
            fpCtx.drawImage(img, 0, 0, 16, 9);
            var pixels = fpCtx.getImageData(0, 0, 16, 9).data;
            var gray = new Array(144);
            for (var i = 0; i < 144; i++) {
                var o = i * 4;
                gray[i] = pixels[o] * 0.299 + pixels[o + 1] * 0.587 + pixels[o + 2] * 0.114;
            }
            var bits = new Array(135);
            var bi = 0;
            for (var y = 0; y < 9; y++) {
                var row = y * 16;
                for (var x = 0; x < 15; x++) {
                    bits[bi++] = gray[row + x] > gray[row + x + 1] ? 1 : 0;
                }
            }
            return { gray: gray, bits: bits };
        } catch (e) {
            return null;
        }
    }

    // 保守阈值：仅当 dHash 汉明距离 <= 4 且平均灰度差 <= 3.5 时判定为重复帧
    function isDuplicateSlide(prevFp, curFp) {
        if (!prevFp || !curFp) return false;
        var dist = 0;
        for (var i = 0; i < 135; i++) {
            if (prevFp.bits[i] !== curFp.bits[i]) dist++;
            if (dist > 4) return false;
        }
        var sumDiff = 0;
        for (var j = 0; j < 144; j++) {
            sumDiff += Math.abs(prevFp.gray[j] - curFp.gray[j]);
        }
        var mad = sumDiff / 144;
        return mad <= 3.5;
    }

    async function fetchPptUrlsByApi(subId) {
        var perPage = 100;
        var maxPages = 50;
        var allItems = [];
        var seenItemKey = {};
        var total = 0;

        try {
            for (var page = 1; page <= maxPages; page++) {
                var api = '/pptnote/v1/schedule/search-ppt?sub_id=' + encodeURIComponent(subId) +
                          '&page=' + page + '&per_page=' + perPage;
                var res = await utils.wqxtFetchJson(api, { maxRetries: 2 });
                if (!res.ok) {
                    if (page === 1) return null;
                    break;
                }
                var data = res.data;
                var list = (data && Array.isArray(data.list)) ? data.list : [];
                if (data && data.total !== undefined && data.total !== null) {
                    var parsedTotal = parseInt(data.total, 10);
                    if (!isNaN(parsedTotal) && parsedTotal > total) total = parsedTotal;
                }
                if (list.length === 0) break;

                var addedThisPage = 0;
                for (var i = 0; i < list.length; i++) {
                    var item = list[i];
                    var itemKey = item.id !== undefined && item.id !== null
                        ? 'id:' + item.id
                        : 'raw:' + (item.created_sec || 0) + ':' + (item.content || '');
                    if (!seenItemKey[itemKey]) {
                        seenItemKey[itemKey] = true;
                        allItems.push(item);
                        addedThisPage++;
                    }
                }

                if (list.length < perPage) break;
                if (total > 0 && allItems.length >= total) break;
                if (addedThisPage === 0) break;
            }

            allItems.sort(function(a, b) {
                var secDiff = (Number(a.created_sec) || 0) - (Number(b.created_sec) || 0);
                if (secDiff !== 0) return secDiff;
                return (Number(a.id) || 0) - (Number(b.id) || 0);
            });

            var urls = [];
            var seenUrl = {};
            for (var j = 0; j < allItems.length; j++) {
                try {
                    var content = JSON.parse(allItems[j].content || '{}');
                    var u = utils.normalizeWqxtUrl(content.pptimgurl);
                    if (u && !seenUrl[u]) {
                        seenUrl[u] = true;
                        urls.push(u);
                    }
                } catch (e) {}
            }
            return urls;
        } catch (e) {
            console.warn('[wqxt] search-ppt API 失败，回退 DOM 提取:', e);
            return null;
        }
    }

    async function fetchSubTitle(subId, courseId) {
        var cid = courseId || utils.getPageContext().courseId;
        if (!cid || !subId) return '';
        var api = '/courseapi/v3/multi-search/get-course-detail?course_id=' + encodeURIComponent(cid);
        var res = await utils.wqxtFetchJson(api, { maxRetries: 2 });
        if (!res.ok || !res.data || !res.data.data) return '';
        var subList = res.data.data.sub_list;
        var found = '';
        (function walk(o) {
            if (!o || typeof o !== 'object' || found) return;
            if (Array.isArray(o)) {
                for (var i = 0; i < o.length; i++) walk(o[i]);
            } else {
                if (o.id && String(o.id) === String(subId) && o.sub_title) {
                    found = o.sub_title;
                    return;
                }
                for (var k in o) {
                    if (o.hasOwnProperty(k)) walk(o[k]);
                }
            }
        })(subList);
        return found;
    }

    function imageUrlToSlide(url, qualityCfg, needFingerprint) {
        var qCfg = qualityCfg || getQualityConfig();
        return new Promise(function(resolve) {
            var settled = false;
            function done(v) { if (!settled) { settled = true; resolve(v); } }

            var timeout = setTimeout(function() { done(null); }, 15000);
            function finish(v) { clearTimeout(timeout); done(v); }

            var img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = function() {
                try {
                    if (!img.naturalWidth || !img.naturalHeight) { finish(null); return; }
                    var w = img.naturalWidth;
                    var h = img.naturalHeight;
                    if (qCfg.maxWidth && qCfg.maxWidth > 0 && w > qCfg.maxWidth) {
                        h = Math.round(h * (qCfg.maxWidth / w));
                        w = qCfg.maxWidth;
                    }
                    var canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    var ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    var dataUrl = canvas.toDataURL('image/jpeg', qCfg.quality);
                    var fp = needFingerprint ? computeFingerprint(img) : null;
                    finish({ dataUrl: dataUrl, fp: fp });
                } catch (e) {
                    finish(null);
                }
            };
            img.onerror = function() { finish(null); };
            img.src = utils.normalizeWqxtUrl(url);
        });
    }

    function imageUrlToDataUrl(url, qualityCfg) {
        return imageUrlToSlide(url, qualityCfg || QUALITY_PRESETS.original, false).then(function(slide) {
            return slide ? slide.dataUrl : null;
        });
    }

    function imageUrlToDataUrlWithRetry(url, maxRetry) {
        maxRetry = maxRetry || 6;
        return new Promise(function(resolve) {
            var attempt = 0;
            function tryOnce() {
                imageUrlToDataUrl(url, getQualityConfig()).then(function(dataUrl) {
                    if (dataUrl) { resolve(dataUrl); return; }
                    attempt++;
                    if (attempt >= maxRetry) { resolve(null); return; }
                    setTimeout(tryOnce, 1000 * attempt);
                });
            }
            tryOnce();
        });
    }

    function downloadWithProbe(urls, onProgress, options) {
        options = options || {};
        var cancelToken = options.cancelToken || { cancelled: false };
        var qualityCfg = options.qualityCfg || getQualityConfig();
        var needFp = options.dedup !== undefined ? !!options.dedup : isDedupEnabled();

        return new Promise(function(resolve) {
            var result = new Array(urls.length);
            for (var initI = 0; initI < urls.length; initI++) result[initI] = null;

            var pendingIdx = [];
            for (var uI = 0; uI < urls.length; uI++) {
                if (urls[uI]) pendingIdx.push(uI);
            }

            var concurrency = 24;
            var maxTotalMs = Math.max(120000, urls.length * 1500);
            var startTime = Date.now();
            var failCount = {};
            var failRounds = 0;
            var stallRounds = 0;
            var timerId = null;
            var finished = false;

            function finish(cancelled) {
                if (finished) return;
                finished = true;
                if (timerId) { clearTimeout(timerId); timerId = null; }
                resolve({ results: result, cancelled: !!cancelled });
            }

            function runRound() {
                if (cancelToken.cancelled) { finish(true); return; }
                if (pendingIdx.length === 0) { finish(false); return; }
                if (Date.now() - startTime >= maxTotalMs) { finish(false); return; }

                var batch = pendingIdx.splice(0, concurrency);
                var done = 0;
                var succeededInBatch = 0;
                var stillPending = [];

                batch.forEach(function(idx) {
                    imageUrlToSlide(urls[idx], qualityCfg, needFp).then(function(slide) {
                        if (finished) return;
                        if (cancelToken.cancelled) { finish(true); return; }
                        if (slide) {
                            result[idx] = slide;
                            succeededInBatch++;
                        } else {
                            failCount[idx] = (failCount[idx] || 0) + 1;
                            if (failCount[idx] <= 3) {
                                stillPending.push(idx);
                            }
                        }
                        done++;
                        if (done >= batch.length) {
                            if (cancelToken.cancelled) { finish(true); return; }
                            pendingIdx = pendingIdx.concat(stillPending);
                            if (succeededInBatch === 0 && stillPending.length > 0) {
                                stallRounds++;
                            } else {
                                stallRounds = 0;
                            }

                            if (onProgress) {
                                var okCount = 0;
                                for (var oc = 0; oc < result.length; oc++) {
                                    if (result[oc]) okCount++;
                                }
                                onProgress(okCount, pendingIdx.length);
                            }

                            if (pendingIdx.length === 0 || Date.now() - startTime >= maxTotalMs || stallRounds >= 4) {
                                finish(false);
                                return;
                            }

                            var delay;
                            if (stillPending.length === 0) {
                                delay = 150;
                            } else {
                                failRounds++;
                                delay = Math.min(800 + failRounds * 400, 3000);
                            }
                            timerId = setTimeout(runRound, delay);
                        }
                    });
                });
            }

            runRound();
        });
    }

    async function generatePdfResult(imageUrls, onProgress, options) {
        options = options || {};
        if (!window.jspdf) {
            alert('PDF 库未加载，请刷新页面重试。');
            return null;
        }
        var dedup = options.dedup !== undefined ? !!options.dedup : isDedupEnabled();
        var qualityCfg = options.qualityCfg || getQualityConfig();
        var cancelToken = options.cancelToken || { cancelled: false };

        var probe = await downloadWithProbe(imageUrls, onProgress, {
            cancelToken: cancelToken,
            qualityCfg: qualityCfg,
            dedup: dedup
        });

        if (probe.cancelled || cancelToken.cancelled) {
            return { blob: null, added: 0, total: imageUrls.length, skippedDedup: 0, failed: 0, cancelled: true };
        }

        var slides = probe.results;
        var jsPDF = window.jspdf.jsPDF;
        var doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [256, 144] });

        var added = 0;
        var skippedDedup = 0;
        var failed = 0;
        var lastKeptFp = null;

        for (var i = 0; i < slides.length; i++) {
            var s = slides[i];
            if (!s || !s.dataUrl) {
                failed++;
                continue;
            }
            if (dedup && lastKeptFp && s.fp && isDuplicateSlide(lastKeptFp, s.fp)) {
                skippedDedup++;
                continue;
            }
            if (added > 0) doc.addPage([256, 144], 'landscape');
            doc.addImage(s.dataUrl, 'JPEG', 0, 0, 256, 144);
            lastKeptFp = s.fp;
            added++;
        }

        if (added === 0) {
            return { blob: null, added: 0, total: imageUrls.length, skippedDedup: skippedDedup, failed: failed, cancelled: false };
        }
        return {
            blob: doc.output('blob'),
            added: added,
            total: imageUrls.length,
            skippedDedup: skippedDedup,
            failed: failed,
            cancelled: false
        };
    }

    function extractPptFromDoc(doc, win, alreadyTriedClick) {
        var imgs = doc.querySelectorAll('img[data-src*="/ppt/"]');
        var urlSet = {};
        for (var i = 0; i < imgs.length; i++) {
            var src = utils.normalizeWqxtUrl(imgs[i].getAttribute('data-src'));
            if (src && /\/ppt\/.*\.jpg$/.test(src)) { urlSet[src] = true; }
        }
        var urls = Object.keys(urlSet);

        if (urls.length === 0 && !alreadyTriedClick) {
            var tabSpans = doc.querySelectorAll('.side_tab .tab_span, .side_tab_wrap li span, .side_tab_wrap .tab_span');
            for (var t = 0; t < tabSpans.length; t++) {
                if (tabSpans[t].textContent.trim() === 'PPT') {
                    var clickTarget = tabSpans[t].closest('li') || tabSpans[t];
                    try {
                        var evt = new MouseEvent('click', { bubbles: true, cancelable: true, view: win });
                        clickTarget.dispatchEvent(evt);
                    } catch (e) {}
                    break;
                }
            }
            return { urls: [], clickedTab: true };
        }

        if (urls.length === 0) return { urls: [], clickedTab: alreadyTriedClick || false };

        urls.sort(function(a, b) {
            var matchA = a.match(/(\d+)\.jpg$/);
            var matchB = b.match(/(\d+)\.jpg$/);
            var numA = matchA ? parseInt(matchA[1], 10) : 0;
            var numB = matchB ? parseInt(matchB[1], 10) : 0;
            return numA - numB;
        });
        return { urls: urls, clickedTab: alreadyTriedClick || false };
    }

    function extractPptFromCurrentPage(alreadyTriedClick) {
        return extractPptFromDoc(document, window, alreadyTriedClick);
    }

    var clickerCollectedMap = {};

    function resetClickerBuffer() {
        clickerCollectedMap = {};
        if (window.performance && window.performance.setResourceTimingBufferSize) {
            try { window.performance.setResourceTimingBufferSize(5000); } catch (e) {}
        }
    }

    function collectClickerUrls() {
        var allResources = window.performance.getEntriesByType('resource').map(function(r) { return r.name; });
        for (var i = 0; i < allResources.length; i++) {
            var url = utils.normalizeWqxtUrl(allResources[i]);
            if (url.indexOf('/ppt/') !== -1 && /\/(\d+)\.jpg$/.test(url)) {
                clickerCollectedMap[url] = true;
            }
        }
        var domImgs = document.querySelectorAll('img[src*="/ppt/"], img[data-src*="/ppt/"]');
        for (var j = 0; j < domImgs.length; j++) {
            var s1 = utils.normalizeWqxtUrl(domImgs[j].getAttribute('src'));
            var s2 = utils.normalizeWqxtUrl(domImgs[j].getAttribute('data-src'));
            if (s1 && s1.indexOf('/ppt/') !== -1 && /\/(\d+)\.jpg$/.test(s1)) clickerCollectedMap[s1] = true;
            if (s2 && s2.indexOf('/ppt/') !== -1 && /\/(\d+)\.jpg$/.test(s2)) clickerCollectedMap[s2] = true;
        }
        return Object.keys(clickerCollectedMap);
    }

    function diagnoseIframe(iframe) {
        try {
            var doc = iframe.contentDocument || iframe.contentWindow.document;
            if (!doc) return { ok: false, reason: 'blocked', doc: null, detail: 'contentDocument 为 null，可能被拦截' };
            var body = doc.body;
            if (!body || body.innerHTML.trim().length < 100) {
                return { ok: false, reason: 'loaded', doc: doc, detail: '页面内容极少，可能为空白页或重定向' };
            }
            return { ok: true, reason: 'loaded', doc: doc, detail: '页面已加载' };
        } catch (e) {
            return { ok: false, reason: 'cross-origin', doc: null, detail: '跨域错误: ' + e.message };
        }
    }

    function loadLessonInIframe(url, isActiveFn) {
        return new Promise(function(resolve) {
            var startTime = Date.now();
            var iframe = document.createElement('iframe');
            iframe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;border:none;visibility:hidden;';
            iframe.src = url;

            var resolved = false;
            var clickedPptTab = false;
            var lastStatus = '';

            function done(result, status) {
                if (resolved) return;
                resolved = true;
                clearTimeout(hardTimeout);
                try { iframe.remove(); } catch (e) {}
                resolve({ urls: result, status: status || lastStatus });
            }

            var hardTimeout = setTimeout(function() {
                lastStatus = '超时(30s未加载)';
                done([], lastStatus);
            }, 30000);

            iframe.onload = function() {
                clearTimeout(hardTimeout);
                var renderTimeout = setTimeout(function() {
                    lastStatus = '超时(页面已加载但未找到PPT)';
                    done([], lastStatus);
                }, 20000);

                var diag = diagnoseIframe(iframe);
                if (!diag.ok) {
                    clearTimeout(renderTimeout);
                    lastStatus = 'iframe诊断: ' + diag.detail;
                    done([], lastStatus);
                    return;
                }

                function pollForPpt() {
                    if (resolved || (isActiveFn && !isActiveFn())) {
                        clearTimeout(renderTimeout);
                        if (!resolved) done([], '用户取消');
                        return;
                    }
                    var result = extractPptFromDoc(diag.doc, iframe.contentWindow, clickedPptTab);
                    if (result.clickedTab && !clickedPptTab) {
                        clickedPptTab = true;
                        lastStatus = '已点击PPT标签页，等待渲染...';
                        setTimeout(pollForPpt, 1500);
                        return;
                    }
                    if (result.urls.length > 0) {
                        clearTimeout(renderTimeout);
                        lastStatus = '成功提取 ' + result.urls.length + ' 页';
                        done(result.urls, lastStatus);
                        return;
                    }
                    if (Date.now() - startTime > 25000) {
                        clearTimeout(renderTimeout);
                        lastStatus = '未找到PPT';
                        done([], lastStatus);
                        return;
                    }
                    setTimeout(pollForPpt, 800);
                }
                setTimeout(pollForPpt, 3000);
            };

            iframe.onerror = function() {
                lastStatus = '网络错误(iframe onerror)';
                done([], lastStatus);
            };

            document.body.appendChild(iframe);
        });
    }

    function buildPdfPage(pptUrls) {
        var sorted = pptUrls.slice().sort(function(a, b) {
            var timeA = parseInt((a.match(/\/(\d+)\.jpg$/) || [0, 0])[1], 10);
            var timeB = parseInt((b.match(/\/(\d+)\.jpg$/) || [0, 0])[1], 10);
            return timeA - timeB;
        });

        if (sorted.length === 0) {
            alert('提取异常：未检测到有效幻灯片图像。');
            return;
        }

        var pageTitle = document.title.replace(/回放\s*/g, '').trim() || '问渠学堂导出课件';
        var printWindow = window.open('', '_blank');
        if (!printWindow) {
            alert('新标签页被浏览器拦截，请在地址栏右侧允许本站点的弹窗！');
            return;
        }

        var html = '<!DOCTYPE html><html><head>' +
            '<meta charset="UTF-8"><title>' + utils.escapeHtml(pageTitle) + '</title>' +
            '<style>' +
            '@page { size: 256mm 144mm; margin: 0; }' +
            '@media print { body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }' +
            '  #wqt-print-btn { display: none !important; } }' +
            'body { margin: 0; padding: 0; background: #2b2b2b; font-family: sans-serif; }' +
            '.ppt-page { width: 100vw; height: 100vh; page-break-after: always; display: flex;' +
            '  justify-content: center; align-items: center; margin: 0; padding: 0; }' +
            '.ppt-page img { width: 100%; height: 100%; object-fit: contain; display: block; }' +
            '.ppt-page .placeholder { color: #999; font-size: 20px; }' +
            '#wqt-print-btn { position: fixed; top: 20px; right: 30px; z-index: 99999; padding: 10px 24px;' +
            '  font-size: 15px; color: white; background-color: #1890ff; border: none; border-radius: 4px;' +
            '  cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.15); }' +
            '</style></head><body>' +
            '<button id="wqt-print-btn" onclick="window.print()">调用系统打印 (共 ' + sorted.length + ' 页)</button>';

        for (var i = 0; i < sorted.length; i++) {
            html += '<div class="ppt-page" id="wqt-page-' + i + '">' +
                '<span class="placeholder">加载中 ' + (i + 1) + '/' + sorted.length + '…</span></div>';
        }
        html += '</body></html>';

        printWindow.document.write(html);
        printWindow.document.close();

        function fillOne(idx) {
            if (idx >= sorted.length) return;
            imageUrlToDataUrlWithRetry(sorted[idx]).then(function(dataUrl) {
                var pageEl = printWindow.document.getElementById('wqt-page-' + idx);
                if (pageEl && dataUrl) {
                    pageEl.innerHTML = '<img src="' + dataUrl + '" />';
                } else if (pageEl) {
                    pageEl.innerHTML = '<span class="placeholder" style="color:#ff7875;">加载失败 ' + (idx + 1) + '</span>';
                }
                fillOne(idx + 1);
            });
        }
        fillOne(0);
    }

    function buildCombinedPreview(allLessons, courseTitle) {
        var validLessons = allLessons.filter(function(l) { return l.pptUrls.length > 0; });
        if (validLessons.length === 0) {
            alert('未提取到任何课件图片。');
            return;
        }
        var printWindow = window.open('', '_blank');
        if (!printWindow) {
            alert('新标签页被浏览器拦截，请在地址栏右侧允许本站点的弹窗后重试！');
            return;
        }
        var totalSlides = 0;
        for (var i = 0; i < validLessons.length; i++) totalSlides += validLessons[i].pptUrls.length;

        var html = '<!DOCTYPE html><html><head><meta charset="UTF-8">' +
            '<title>' + utils.escapeHtml(courseTitle) + ' - 全部课件 (' + validLessons.length + '节课, ' + totalSlides + '页)</title>' +
            '<style>' +
            '@page { size: 256mm 144mm; margin: 0; }' +
            '@media print { body { background: #fff !important; margin: 0 !important; padding: 0 !important; }' +
            '  .lesson-header, #wqt-print-btn { display: none !important; } .lesson-section { page-break-after: always; } }' +
            'body { margin: 0; padding: 0; background: #2b2b2b; font-family: "Microsoft YaHei", sans-serif; }' +
            '.lesson-header { background: #1890ff; color: #fff; padding: 12px 24px; font-size: 16px; font-weight: bold;' +
            '  display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 10; }' +
            '.ppt-page { width: 100vw; height: 100vh; display: flex; justify-content: center; align-items: center; background: #000; }' +
            '.ppt-page img { width: 100%; height: 100%; object-fit: contain; display: block; }' +
            '#wqt-print-btn { position: fixed; top: 20px; right: 30px; z-index: 99999; padding: 10px 24px; font-size: 15px;' +
            '  color: #fff; background: #1890ff; border: none; border-radius: 4px; cursor: pointer; }' +
            '</style></head><body>' +
            '<button id="wqt-print-btn" onclick="window.print()">调用系统打印 (' + totalSlides + ' 页 / ' + validLessons.length + ' 节课)</button>';

        for (var li = 0; li < validLessons.length; li++) {
            var lesson = validLessons[li];
            html += '<div class="lesson-section"><div class="lesson-header"><span>' + utils.escapeHtml(lesson.label) +
                '</span><span style="font-weight:normal;font-size:14px;">共 ' + lesson.pptUrls.length + ' 页</span></div>';
            for (var si = 0; si < lesson.pptUrls.length; si++) {
                html += '<div class="ppt-page"><img src="' + utils.escapeHtml(lesson.pptUrls[si]) + '" /></div>';
            }
            html += '</div>';
        }
        html += '</body></html>';
        printWindow.document.write(html);
        printWindow.document.close();
    }

    window.__WQT.ppt = {
        QUALITY_PRESETS: QUALITY_PRESETS,
        getQualityConfig: getQualityConfig,
        isDedupEnabled: isDedupEnabled,
        computeFingerprint: computeFingerprint,
        isDuplicateSlide: isDuplicateSlide,
        fetchPptUrlsByApi: fetchPptUrlsByApi,
        fetchSubTitle: fetchSubTitle,
        imageUrlToSlide: imageUrlToSlide,
        imageUrlToDataUrl: imageUrlToDataUrl,
        imageUrlToDataUrlWithRetry: imageUrlToDataUrlWithRetry,
        downloadWithProbe: downloadWithProbe,
        generatePdfResult: generatePdfResult,
        extractPptFromDoc: extractPptFromDoc,
        extractPptFromCurrentPage: extractPptFromCurrentPage,
        resetClickerBuffer: resetClickerBuffer,
        collectClickerUrls: collectClickerUrls,
        loadLessonInIframe: loadLessonInIframe,
        buildPdfPage: buildPdfPage,
        buildCombinedPreview: buildCombinedPreview
    };
})();
