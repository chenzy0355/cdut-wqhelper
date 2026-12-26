(function() {
    window.__WQT = window.__WQT || {};

    function sleep(ms) {
        return new Promise(function(resolve) { setTimeout(resolve, ms); });
    }

    function escapeHtml(str) {
        return String(str === null || str === undefined ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeWqxtUrl(url) {
        if (!url || typeof url !== 'string') return '';
        var u = url.trim();
        if (u.indexOf('http://') === 0 && u.indexOf('wqxt.cdut.edu.cn') !== -1) {
            return 'https://' + u.slice(7);
        }
        return u;
    }

    function formatDuration(sec) {
        var n = parseInt(sec, 10);
        if (!n || n <= 0) return '';
        var h = Math.floor(n / 3600);
        var m = Math.floor((n % 3600) / 60);
        var s = n % 60;
        var hh = h > 0 ? (h < 10 ? '0' + h : '' + h) + ':' : '';
        var mm = (m < 10 ? '0' + m : '' + m) + ':';
        var ss = s < 10 ? '0' + s : '' + s;
        return hh + mm + ss;
    }

    function formatTimestampMs(ms) {
        var totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
        var h = Math.floor(totalSec / 3600);
        var m = Math.floor((totalSec % 3600) / 60);
        var s = totalSec % 60;
        return (h < 10 ? '0' + h : '' + h) + ':' +
               (m < 10 ? '0' + m : '' + m) + ':' +
               (s < 10 ? '0' + s : '' + s);
    }

    function formatSrtTime(ms) {
        var total = Math.max(0, Math.round(Number(ms) || 0));
        var h = Math.floor(total / 3600000);
        total %= 3600000;
        var m = Math.floor(total / 60000);
        total %= 60000;
        var s = Math.floor(total / 1000);
        var millis = total % 1000;
        var hh = h < 10 ? '0' + h : '' + h;
        var mm = m < 10 ? '0' + m : '' + m;
        var ss = s < 10 ? '0' + s : '' + s;
        var mmm = millis < 10 ? '00' + millis : (millis < 100 ? '0' + millis : '' + millis);
        return hh + ':' + mm + ':' + ss + ',' + mmm;
    }

    function getPageContext() {
        var urlParams = new URLSearchParams(window.location.search);
        return {
            courseId: urlParams.get('course_id'),
            subId: urlParams.get('sub_id'),
            tenantCode: urlParams.get('tenant_code') || '21',
            pageUrl: window.location.href,
            isCoursePage: window.location.href.indexOf('coursedetail') !== -1,
            isLessonPage: window.location.href.indexOf('livingroom') !== -1 || window.location.href.indexOf('videoroom') !== -1,
            isWqxtPage: window.location.href.indexOf('wqxt.cdut.edu.cn') !== -1
        };
    }

    // 统一瑞数 WAF 安全请求队列：并发 1 + 间隔 >=120ms + 400/429/5xx 退避重试
    var fetchQueue = Promise.resolve();
    var lastRequestEnd = 0;
    var MIN_REQUEST_GAP_MS = 120;

    function doFetchJsonWithRetry(url, options) {
        options = options || {};
        var maxRetries = options.maxRetries !== undefined ? options.maxRetries : 3;
        var credentials = options.credentials || 'include';
        var fetchOpts = {
            method: options.method || 'GET',
            credentials: credentials,
            headers: options.headers || undefined
        };

        return (async function() {
            var lastStatus = 0;
            var lastError = '';
            for (var attempt = 0; attempt <= maxRetries; attempt++) {
                try {
                    var gap = MIN_REQUEST_GAP_MS - (Date.now() - lastRequestEnd);
                    if (gap > 0) await sleep(gap);

                    var resp = await fetch(url, fetchOpts);
                    lastRequestEnd = Date.now();
                    lastStatus = resp.status;

                    if (resp.ok) {
                        var data = await resp.json();
                        return { ok: true, status: resp.status, data: data, error: '' };
                    }

                    lastError = 'HTTP ' + resp.status;
                    var shouldRetry = (resp.status === 400 || resp.status === 429 || resp.status >= 500);
                    if (!shouldRetry || attempt >= maxRetries) {
                        return { ok: false, status: resp.status, data: null, error: lastError };
                    }
                    await sleep(350 * (attempt + 1));
                } catch (e) {
                    lastRequestEnd = Date.now();
                    lastError = String(e && e.message ? e.message : e);
                    if (attempt >= maxRetries) {
                        return { ok: false, status: lastStatus, data: null, error: lastError };
                    }
                    await sleep(350 * (attempt + 1));
                }
            }
            return { ok: false, status: lastStatus, data: null, error: lastError };
        })();
    }

    function wqxtFetchJson(url, options) {
        var task = fetchQueue.then(function() {
            return doFetchJsonWithRetry(url, options);
        });
        fetchQueue = task.then(function() {}, function() {});
        return task;
    }

    // 跨 MAIN / ISOLATED world 下载桥
    var MAX_IPC_BLOB_BYTES = 35 * 1024 * 1024;

    function sendBridgeMessage(action, payload, timeoutMs) {
        return new Promise(function(resolve) {
            var reqId = 'wqt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
            var settled = false;
            function finish(res) {
                if (settled) return;
                settled = true;
                window.removeEventListener('message', onMsg);
                clearTimeout(timer);
                resolve(res);
            }
            function onMsg(event) {
                if (event.source !== window || !event.data || event.data.source !== 'wqt-bridge') return;
                if (event.data.reqId !== reqId) return;
                finish({ success: !!event.data.success, error: event.data.error || '' });
            }
            var timer = setTimeout(function() {
                finish({ success: false, error: 'bridge-timeout' });
            }, timeoutMs || 2500);

            window.addEventListener('message', onMsg);
            var msg = { source: 'wqt-main', action: action, reqId: reqId };
            if (payload) {
                for (var k in payload) {
                    if (payload.hasOwnProperty(k)) msg[k] = payload[k];
                }
            }
            window.postMessage(msg, '*');
        });
    }

    function fallbackDownload(blob, filename) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function() { URL.revokeObjectURL(url); }, 10000);
    }

    function triggerDownload(blob, filename) {
        if (!blob) return;
        if (blob.size > MAX_IPC_BLOB_BYTES) {
            fallbackDownload(blob, filename);
            return;
        }
        var reader = new FileReader();
        reader.onload = function() {
            var dataUrl = reader.result;
            sendBridgeMessage('download-pdf', {
                dataUrl: dataUrl,
                filename: filename
            }, 2000).then(function(res) {
                if (!res || !res.success) {
                    fallbackDownload(blob, filename);
                }
            });
        };
        reader.onerror = function() {
            fallbackDownload(blob, filename);
        };
        reader.readAsDataURL(blob);
    }

    function triggerDownloadAsync(blob, filename) {
        return new Promise(function(resolve) {
            if (!blob) { resolve(); return; }
            if (blob.size > MAX_IPC_BLOB_BYTES) {
                fallbackDownload(blob, filename);
                setTimeout(resolve, 1800);
                return;
            }
            var reader = new FileReader();
            reader.onload = function() {
                var dataUrl = reader.result;
                sendBridgeMessage('download-pdf', {
                    dataUrl: dataUrl,
                    filename: filename
                }, 2000).then(function(res) {
                    if (!res || !res.success) {
                        fallbackDownload(blob, filename);
                    }
                    setTimeout(resolve, 1200);
                });
            };
            reader.onerror = function() {
                fallbackDownload(blob, filename);
                setTimeout(resolve, 1200);
            };
            reader.readAsDataURL(blob);
        });
    }

    function downloadUrlDirect(url, filename) {
        sendBridgeMessage('download-url', {
            url: url,
            filename: filename || '视频.mp4',
            saveAs: true
        }, 2500).then(function(res) {
            if (!res || !res.success) {
                window.open(url, '_blank');
            }
        });
    }

    function fallbackCopyText(text) {
        try {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
            document.body.appendChild(ta);
            ta.select();
            var ok = document.execCommand('copy');
            document.body.removeChild(ta);
            return !!ok;
        } catch (e) {
            return false;
        }
    }

    function copyTextToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text).then(function() {
                return true;
            }).catch(function() {
                return fallbackCopyText(text);
            });
        }
        return Promise.resolve(fallbackCopyText(text));
    }

    function wqtMd5(str) {
        function rotateLeft(lValue, iShiftBits) {
            return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits));
        }
        function addUnsigned(lX, lY) {
            var lX8 = lX & 0x80000000;
            var lY8 = lY & 0x80000000;
            var lX4 = lX & 0x40000000;
            var lY4 = lY & 0x40000000;
            var lResult = (lX & 0x3FFFFFFF) + (lY & 0x3FFFFFFF);
            if (lX4 & lY4) return lResult ^ 0x80000000 ^ lX8 ^ lY8;
            if (lX4 | lY4) {
                if (lResult & 0x40000000) return lResult ^ 0xC0000000 ^ lX8 ^ lY8;
                return lResult ^ 0x40000000 ^ lX8 ^ lY8;
            }
            return lResult ^ lX8 ^ lY8;
        }
        function F(x, y, z) { return (x & y) | ((~x) & z); }
        function G(x, y, z) { return (x & z) | (y & (~z)); }
        function H(x, y, z) { return x ^ y ^ z; }
        function I(x, y, z) { return y ^ (x | (~z)); }
        function FF(a, b, c, d, x, s, ac) { a = addUnsigned(a, addUnsigned(addUnsigned(F(b, c, d), x), ac)); return addUnsigned(rotateLeft(a, s), b); }
        function GG(a, b, c, d, x, s, ac) { a = addUnsigned(a, addUnsigned(addUnsigned(G(b, c, d), x), ac)); return addUnsigned(rotateLeft(a, s), b); }
        function HH(a, b, c, d, x, s, ac) { a = addUnsigned(a, addUnsigned(addUnsigned(H(b, c, d), x), ac)); return addUnsigned(rotateLeft(a, s), b); }
        function II(a, b, c, d, x, s, ac) { a = addUnsigned(a, addUnsigned(addUnsigned(I(b, c, d), x), ac)); return addUnsigned(rotateLeft(a, s), b); }
        function utf8Encode(input) {
            return unescape(encodeURIComponent(String(input)));
        }
        function convertToWordArray(s) {
            var lMessageLength = s.length;
            var lNumberOfWordsTemp1 = lMessageLength + 8;
            var lNumberOfWordsTemp2 = (lNumberOfWordsTemp1 - (lNumberOfWordsTemp1 % 64)) / 64;
            var lNumberOfWords = (lNumberOfWordsTemp2 + 1) * 16;
            var lWordArray = new Array(lNumberOfWords - 1);
            var lBytePosition = 0;
            var lByteCount = 0;
            while (lByteCount < lMessageLength) {
                var lWordCount = (lByteCount - (lByteCount % 4)) / 4;
                lBytePosition = (lByteCount % 4) * 8;
                lWordArray[lWordCount] = (lWordArray[lWordCount] || 0) | (s.charCodeAt(lByteCount) << lBytePosition);
                lByteCount++;
            }
            var lWordCount2 = (lByteCount - (lByteCount % 4)) / 4;
            lBytePosition = (lByteCount % 4) * 8;
            lWordArray[lWordCount2] = (lWordArray[lWordCount2] || 0) | (0x80 << lBytePosition);
            lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
            lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
            return lWordArray;
        }
        function wordToHex(lValue) {
            var hex = '';
            for (var lCount = 0; lCount <= 3; lCount++) {
                var lByte = (lValue >>> (lCount * 8)) & 255;
                var tmp = '0' + lByte.toString(16);
                hex += tmp.substr(tmp.length - 2, 2);
            }
            return hex;
        }

        var x = convertToWordArray(utf8Encode(str));
        var a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
        for (var k = 0; k < x.length; k += 16) {
            var AA = a, BB = b, CC = c, DD = d;
            a = FF(a, b, c, d, x[k + 0] || 0, 7, 0xD76AA478);  d = FF(d, a, b, c, x[k + 1] || 0, 12, 0xE8C7B756);
            c = FF(c, d, a, b, x[k + 2] || 0, 17, 0x242070DB); b = FF(b, c, d, a, x[k + 3] || 0, 22, 0xC1BDCEEE);
            a = FF(a, b, c, d, x[k + 4] || 0, 7, 0xF57C0FAF);  d = FF(d, a, b, c, x[k + 5] || 0, 12, 0x4787C62A);
            c = FF(c, d, a, b, x[k + 6] || 0, 17, 0xA8304613); b = FF(b, c, d, a, x[k + 7] || 0, 22, 0xFD469501);
            a = FF(a, b, c, d, x[k + 8] || 0, 7, 0x698098D8);  d = FF(d, a, b, c, x[k + 9] || 0, 12, 0x8B44F7AF);
            c = FF(c, d, a, b, x[k + 10] || 0, 17, 0xFFFF5BB1); b = FF(b, c, d, a, x[k + 11] || 0, 22, 0x895CD7BE);
            a = FF(a, b, c, d, x[k + 12] || 0, 7, 0x6B901122); d = FF(d, a, b, c, x[k + 13] || 0, 12, 0xFD987193);
            c = FF(c, d, a, b, x[k + 14] || 0, 17, 0xA679438E); b = FF(b, c, d, a, x[k + 15] || 0, 22, 0x49B40821);

            a = GG(a, b, c, d, x[k + 1] || 0, 5, 0xF61E2562);  d = GG(d, a, b, c, x[k + 6] || 0, 9, 0xC040B340);
            c = GG(c, d, a, b, x[k + 11] || 0, 14, 0x265E5A51); b = GG(b, c, d, a, x[k + 0] || 0, 20, 0xE9B6C7AA);
            a = GG(a, b, c, d, x[k + 5] || 0, 5, 0xD62F105D);  d = GG(d, a, b, c, x[k + 10] || 0, 9, 0x02441453);
            c = GG(c, d, a, b, x[k + 15] || 0, 14, 0xD8A1E681); b = GG(b, c, d, a, x[k + 4] || 0, 20, 0xE7D3FBC8);
            a = GG(a, b, c, d, x[k + 9] || 0, 5, 0x21E1CDE6);  d = GG(d, a, b, c, x[k + 14] || 0, 9, 0xC33707D6);
            c = GG(c, d, a, b, x[k + 3] || 0, 14, 0xF4D50D87); b = GG(b, c, d, a, x[k + 8] || 0, 20, 0x455A14ED);
            a = GG(a, b, c, d, x[k + 13] || 0, 5, 0xA9E3E905); d = GG(d, a, b, c, x[k + 2] || 0, 9, 0xFCEFA3F8);
            c = GG(c, d, a, b, x[k + 7] || 0, 14, 0x676F02D9); b = GG(b, c, d, a, x[k + 12] || 0, 20, 0x8D2A4C8A);

            a = HH(a, b, c, d, x[k + 5] || 0, 4, 0xFFFA3942);  d = HH(d, a, b, c, x[k + 8] || 0, 11, 0x8771F681);
            c = HH(c, d, a, b, x[k + 11] || 0, 16, 0x6D9D6122); b = HH(b, c, d, a, x[k + 14] || 0, 23, 0xFDE5380C);
            a = HH(a, b, c, d, x[k + 1] || 0, 4, 0xA4BEEA44);  d = HH(d, a, b, c, x[k + 4] || 0, 11, 0x4BDECFA9);
            c = HH(c, d, a, b, x[k + 7] || 0, 16, 0xF6BB4B60); b = HH(b, c, d, a, x[k + 10] || 0, 23, 0xBEBFBC70);
            a = HH(a, b, c, d, x[k + 13] || 0, 4, 0x289B7EC6); d = HH(d, a, b, c, x[k + 0] || 0, 11, 0xEAA127FA);
            c = HH(c, d, a, b, x[k + 3] || 0, 16, 0xD4EF3085); b = HH(b, c, d, a, x[k + 6] || 0, 23, 0x04881D05);
            a = HH(a, b, c, d, x[k + 9] || 0, 4, 0xD9D4D039);  d = HH(d, a, b, c, x[k + 12] || 0, 11, 0xE6DB99E5);
            c = HH(c, d, a, b, x[k + 15] || 0, 16, 0x1FA27CF8); b = HH(b, c, d, a, x[k + 2] || 0, 23, 0xC4AC5665);

            a = II(a, b, c, d, x[k + 0] || 0, 6, 0xF4292244);  d = II(d, a, b, c, x[k + 7] || 0, 10, 0x432AFF97);
            c = II(c, d, a, b, x[k + 14] || 0, 15, 0xAB9423A7); b = II(b, c, d, a, x[k + 5] || 0, 21, 0xFC93A039);
            a = II(a, b, c, d, x[k + 12] || 0, 6, 0x655B59C3); d = II(d, a, b, c, x[k + 3] || 0, 10, 0x8F0CCC92);
            c = II(c, d, a, b, x[k + 10] || 0, 15, 0xFFEFF47D); b = II(b, c, d, a, x[k + 1] || 0, 21, 0x85845DD1);
            a = II(a, b, c, d, x[k + 8] || 0, 6, 0x6FA87E4F);  d = II(d, a, b, c, x[k + 15] || 0, 10, 0xFE2CE6E0);
            c = II(c, d, a, b, x[k + 6] || 0, 15, 0xA3014314); b = II(b, c, d, a, x[k + 13] || 0, 21, 0x4E0811A1);
            a = II(a, b, c, d, x[k + 4] || 0, 6, 0xF7537E82);  d = II(d, a, b, c, x[k + 11] || 0, 10, 0xBD3AF235);
            c = II(c, d, a, b, x[k + 2] || 0, 15, 0x2AD7D2BB); b = II(b, c, d, a, x[k + 9] || 0, 21, 0xEB86D391);

            a = addUnsigned(a, AA); b = addUnsigned(b, BB); c = addUnsigned(c, CC); d = addUnsigned(d, DD);
        }
        return (wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d)).toLowerCase();
    }

    function getPlayAuthUserInfo(tenantCode) {
        var fallbackTenant = tenantCode || '21';
        try {
            var appEl = document.querySelector('#app');
            if (appEl && appEl.__vue__ && appEl.__vue__.$store && appEl.__vue__.$store.state) {
                var ui = appEl.__vue__.$store.state.userinfo;
                if (ui && ui.id) {
                    return {
                        id: String(ui.id),
                        tenant_id: String(ui.tenant_id || fallbackTenant),
                        phone: String(ui.phone || '')
                    };
                }
            }
        } catch (e) {}

        try {
            var allEls = document.querySelectorAll('*');
            for (var i = 0; i < allEls.length; i++) {
                var vm = allEls[i].__vue__;
                if (!vm) continue;
                var candidate = (vm.$store && vm.$store.state && vm.$store.state.userinfo) || vm.userinfo;
                if (candidate && candidate.id) {
                    return {
                        id: String(candidate.id),
                        tenant_id: String(candidate.tenant_id || fallbackTenant),
                        phone: String(candidate.phone || '')
                    };
                }
            }
        } catch (e) {}

        return null;
    }

    function extractLiveInfoFromVue(targetSubId) {
        try {
            var allEls = document.querySelectorAll('*');
            for (var i = 0; i < allEls.length; i++) {
                var vm = allEls[i].__vue__;
                if (vm && vm.liveInfo && typeof vm.liveInfo === 'object') {
                    if (!targetSubId || String(vm.liveInfo.sub_id) === String(targetSubId)) {
                        return vm.liveInfo;
                    }
                }
            }
        } catch (e) {}
        return null;
    }

    function extractCourseName() {
        var title = (document.title || '').replace(/[_\-\s]*问渠学堂.*$/, '').trim();
        title = title.replace(/[_\-\s]*\d{4}-\d{2}-\d{2}第\d+-\d+节.*$/, '').trim();
        title = title.replace(/\s*回放\s*$/, '').trim();
        if (title) return title;

        var crumb = document.querySelector('.course-title, .breadcrumb span:last-child, h1, .title');
        if (crumb) {
            var t = crumb.textContent.trim();
            t = t.replace(/[_\-]\s*问渠学堂.*$/, '').replace(/\s*回放\s*$/, '').trim();
            if (t && t.length < 50) return t;
        }
        return '课件';
    }

    function makeSafeFilename(name, maxLen) {
        return String(name || '未命名')
            .replace(/[\\/:*?"<>|]/g, '_')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, maxLen || 110);
    }

    function makePdfFilename(lessonLabel) {
        var course = extractCourseName();
        var label = (lessonLabel || document.title || '课件')
            .replace(/回放\s*/g, '')
            .replace(/[_\-]\s*问渠学堂.*$/, '')
            .trim();
        var full;
        if (course && label.indexOf(course) === 0) {
            full = label;
        } else if (course && course !== '课件') {
            full = course + '_' + label;
        } else {
            full = label;
        }
        return makeSafeFilename(full, 120) + '.pdf';
    }

    function makeVideoFilename(courseTitle, lessonTitle, streamLabel, ext, multiCount) {
        var c = (courseTitle || extractCourseName() || '').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        var l = (lessonTitle || '').replace(/回放\s*/g, '').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        var base = (c && l && l.indexOf(c) !== 0 && c !== '课件') ? (c + '_' + l) : (l || c || '课程视频');
        if (multiCount > 1 && streamLabel) {
            base += '_' + streamLabel.replace(/\s+/g, '');
        }
        var fileExt = String(ext || 'mp4').toLowerCase();
        if (fileExt === 'video') fileExt = 'mp4';
        return makeSafeFilename(base, 110) + '.' + fileExt;
    }

    function runParallel(tasks, concurrency, onProgress, isActiveFn) {
        var results = new Array(tasks.length);
        var running = 0;
        var cursor = 0;
        var done = 0;
        var resolved = false;

        function isActive() {
            return isActiveFn ? !!isActiveFn() : true;
        }

        return new Promise(function(resolve) {
            function finish() {
                if (resolved) return;
                resolved = true;
                resolve(results);
            }
            function next() {
                if (!isActive()) {
                    finish();
                    return;
                }
                while (running < concurrency && cursor < tasks.length && isActive()) {
                    (function(idx) {
                        running++;
                        Promise.resolve().then(function() {
                            return tasks[idx]();
                        }).then(function(r) {
                            results[idx] = r;
                            done++;
                            if (onProgress) onProgress(done, tasks.length);
                            running--;
                            if (done >= tasks.length || !isActive()) {
                                finish();
                            } else {
                                next();
                            }
                        }).catch(function() {
                            results[idx] = null;
                            done++;
                            if (onProgress) onProgress(done, tasks.length);
                            running--;
                            if (done >= tasks.length || !isActive()) {
                                finish();
                            } else {
                                next();
                            }
                        });
                    })(cursor++);
                }
                if (cursor >= tasks.length && running === 0) finish();
            }
            next();
        });
    }

    window.__WQT.utils = {
        sleep: sleep,
        escapeHtml: escapeHtml,
        normalizeWqxtUrl: normalizeWqxtUrl,
        formatDuration: formatDuration,
        formatTimestampMs: formatTimestampMs,
        formatSrtTime: formatSrtTime,
        getPageContext: getPageContext,
        wqxtFetchJson: wqxtFetchJson,
        sendBridgeMessage: sendBridgeMessage,
        fallbackDownload: fallbackDownload,
        triggerDownload: triggerDownload,
        triggerDownloadAsync: triggerDownloadAsync,
        downloadUrlDirect: downloadUrlDirect,
        copyTextToClipboard: copyTextToClipboard,
        wqtMd5: wqtMd5,
        getPlayAuthUserInfo: getPlayAuthUserInfo,
        extractLiveInfoFromVue: extractLiveInfoFromVue,
        extractCourseName: extractCourseName,
        makeSafeFilename: makeSafeFilename,
        makePdfFilename: makePdfFilename,
        makeVideoFilename: makeVideoFilename,
        runParallel: runParallel
    };
})();
