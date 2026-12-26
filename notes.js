(function() {
    window.__WQT = window.__WQT || {};
    var utils = window.__WQT.utils;

    function formatMindMapMarkdown(nodes, depth) {
        if (!Array.isArray(nodes) || nodes.length === 0) return '';
        var out = [];
        var indent = '';
        for (var d = 0; d < depth; d++) indent += '  ';
        for (var i = 0; i < nodes.length; i++) {
            var n = nodes[i];
            if (!n || typeof n !== 'object') continue;
            var title = String(n.title || '').trim();
            if (title) {
                var ts = '';
                var startVal = Number(n.start);
                if (!isNaN(startVal) && startVal >= 0 && n.start !== '' && n.start !== '-1') {
                    ts = ' `[' + utils.formatTimestampMs(startVal) + ']`';
                }
                out.push(indent + '- ' + title + ts);
                var sub = formatMindMapMarkdown(n.topic, depth + 1);
                if (sub) out.push(sub);
            } else {
                var childOnly = formatMindMapMarkdown(n.topic, depth);
                if (childOnly) out.push(childOnly);
            }
        }
        return out.join('\n');
    }

    function hasAnyContent(notes) {
        if (!notes) return false;
        var s = notes.summary || {};
        if (s.contentSummary || s.keywords || s.paragraphSummary || s.keyReview || s.mindMap) return true;
        if (s.paragraphs && s.paragraphs.length > 0) return true;
        if (s.qaList && s.qaList.length > 0) return true;
        if (notes.voice && notes.voice.trim()) return true;
        if (notes.voiceSegments && notes.voiceSegments.length > 0) return true;
        if (notes.srtSegments && notes.srtSegments.length > 0) return true;
        if (notes.words && notes.words.trim()) return true;
        return false;
    }

    async function fetchLessonNotesByApi(courseId, subId, options) {
        options = options || {};
        var includeVoice = options.includeVoice !== undefined
            ? !!options.includeVoice
            : (localStorage.getItem('wqt_notes_voice') !== 'false');
        var preferVue = !!options.preferVue;

        var notes = {
            courseTitle: utils.extractCourseName(),
            title: '',
            summary: {
                contentSummary: '',
                keywords: '',
                paragraphSummary: '',
                paragraphs: [],
                keyReview: '',
                qaList: [],
                mindMap: ''
            },
            voice: '',
            voiceSegments: [],
            srtSegments: [],
            words: '',
            wordList: [],
            hasSummary: false,
            hasVoice: false,
            hasWords: false,
            hasContent: false,
            source: 'api'
        };

        var guid = '';
        var startAtSec = 0;

        // 1. 获取 resource_guid 与 start_at
        var subData = preferVue ? utils.extractLiveInfoFromVue(subId) : null;
        if (!subData && courseId && subId) {
            var infoUrl = '/courseapi/v3/portal-home-setting/get-sub-info?course_id=' +
                          encodeURIComponent(courseId) + '&sub_id=' + encodeURIComponent(subId);
            var infoRes = await utils.wqxtFetchJson(infoUrl, { maxRetries: 2 });
            if (infoRes.ok && infoRes.data && infoRes.data.code === 0 && infoRes.data.data) {
                subData = infoRes.data.data;
            }
        }
        if (subData) {
            notes.courseTitle = subData.course_title || notes.courseTitle;
            notes.title = subData.sub_title || notes.title;
            guid = subData.resource_guid || '';
            startAtSec = Number(subData.start_at) || 0;
        }

        // 2. 智能摘要（含毫秒级 Asr / Chapters / QA / Keywords / MindMap）
        var asrSegments = [];
        var sumUrl = '/courseapi/v2/intelligent-summary/detail?sub_id=' + encodeURIComponent(subId) +
                     (guid ? '&resource_guid=' + encodeURIComponent(guid) : '');
        var sumRes = await utils.wqxtFetchJson(sumUrl, { maxRetries: 2 });
        if (sumRes.ok && sumRes.data && sumRes.data.result && Array.isArray(sumRes.data.result.data)) {
            var items = sumRes.data.result.data;
            var qaHandled = false;
            for (var i = 0; i < items.length; i++) {
                var entry = items[i];
                if (!entry || !entry.type) continue;
                var type = entry.type;
                var content = entry.content;

                if (type === 'Summarization' && typeof content === 'string') {
                    notes.summary.contentSummary = content.trim();
                } else if (type === 'Keywords' && Array.isArray(content)) {
                    var cleanKws = [];
                    for (var ki = 0; ki < content.length; ki++) {
                        var kw = String(content[ki] || '').trim();
                        if (kw) cleanKws.push(kw);
                    }
                    notes.summary.keywords = cleanKws.join('、');
                } else if (type === 'AutoChapters' && Array.isArray(content)) {
                    var chapters = [];
                    for (var ci = 0; ci < content.length; ci++) {
                        var ch = content[ci];
                        if (!ch || typeof ch !== 'object') continue;
                        var chStart = ch.start !== undefined ? Number(ch.start) : (ch.Start !== undefined ? Number(ch.Start) : 0);
                        var headline = String(ch.headline || ch.Headline || '').trim();
                        var chSum = String(ch.summary || ch.Summary || '').trim();
                        if (headline || chSum) {
                            chapters.push({
                                startMs: chStart || 0,
                                headline: headline,
                                summary: chSum
                            });
                        }
                    }
                    notes.summary.paragraphs = chapters;
                } else if ((type === 'Q&A' || type === 'QA') && !qaHandled && Array.isArray(content)) {
                    qaHandled = true;
                    var qas = [];
                    for (var qi = 0; qi < content.length; qi++) {
                        var qa = content[qi];
                        if (!qa || typeof qa !== 'object') continue;
                        var qText = String(qa.question || qa.Question || '').trim();
                        var aText = String(qa.answer || qa.Answer || '').trim();
                        var qaStart = qa.start !== undefined ? Number(qa.start) : 0;
                        if (qText || aText) {
                            qas.push({ startMs: qaStart || 0, question: qText, answer: aText });
                        }
                    }
                    notes.summary.qaList = qas;
                } else if (type === 'MindMapSummary' && Array.isArray(content)) {
                    notes.summary.mindMap = formatMindMapMarkdown(content, 0);
                } else if (type === 'Asr' && Array.isArray(content)) {
                    for (var ai = 0; ai < content.length; ai++) {
                        var seg = content[ai];
                        if (!seg || typeof seg !== 'object') continue;
                        var text = String(seg.statement || '').trim();
                        if (!text) continue;
                        var sMs = Number(seg.start) || 0;
                        var eMs = Number(seg.end) || (sMs + 2000);
                        asrSegments.push({
                            startMs: sMs,
                            endMs: eMs > sMs ? eMs : (sMs + 2000),
                            text: text,
                            transText: String(seg.translation || '').trim()
                        });
                    }
                }
            }
        }

        // 3. 语音转写（兜底字幕源 & 更完整的语音记录）
        var transSegments = [];
        var transUrl = '/courseapi/v3/web-socket/search-trans-result?sub_id=' + encodeURIComponent(subId) + '&format=json';
        var transRes = await utils.wqxtFetchJson(transUrl, { maxRetries: 2 });
        if (transRes.ok && transRes.data && transRes.data.list && transRes.data.list[0]) {
            var tItem = transRes.data.list[0];
            var allContent = Array.isArray(tItem.all_content) ? tItem.all_content : [];
            var videoDelay = (window.CONFIG && Number(window.CONFIG.VIDEO_DELAY)) || 0;

            if (tItem.trans_type === 'ai') {
                for (var ti = 0; ti < allContent.length; ti++) {
                    var row = allContent[ti];
                    if (!row || !row.time) continue;
                    var zh = String(row.zhtext || '').trim();
                    if (!zh) continue;
                    var nextRow = allContent[ti + 1];
                    var startSec = Math.max(0, new Date(String(row.time).trim()).getTime() / 1000 - startAtSec + videoDelay);
                    var endSec = nextRow && nextRow.time
                        ? Math.max(startSec + 1, new Date(String(nextRow.time).trim()).getTime() / 1000 - startAtSec + videoDelay)
                        : (startSec + 3);
                    transSegments.push({
                        startMs: Math.round(startSec * 1000),
                        endMs: Math.round(endSec * 1000),
                        text: zh,
                        transText: String(row.entext || '').trim()
                    });
                }
            } else {
                for (var ti2 = 0; ti2 < allContent.length; ti2++) {
                    var row2 = allContent[ti2];
                    if (!row2 || !row2.Text) continue;
                    var txt = String(row2.Text).trim();
                    if (!txt) continue;
                    var bMs = Math.max(0, (Number(row2.BeginSec) || 0) * 1000);
                    var eMs2 = (Number(row2.EndSec) || 0) * 1000;
                    transSegments.push({
                        startMs: Math.round(bMs),
                        endMs: eMs2 > bMs ? Math.round(eMs2) : Math.round(bMs + 2000),
                        text: txt,
                        transText: String(row2.TransText || '').trim()
                    });
                }
            }
        }

        // 字幕段优先使用智能摘要 Asr（毫秒级），为空时回退 search-trans-result
        notes.srtSegments = asrSegments.length > 0 ? asrSegments : transSegments;
        notes.voiceSegments = includeVoice ? notes.srtSegments : [];

        // 4. 热词云
        var kwUrl = '/courseapi/v2/web-socket/search-keywords?sub_id=' + encodeURIComponent(subId);
        var kwRes = await utils.wqxtFetchJson(kwUrl, { maxRetries: 1 });
        if (kwRes.ok && kwRes.data && kwRes.data.list && kwRes.data.list[0] && Array.isArray(kwRes.data.list[0].keywords)) {
            var kwRaw = kwRes.data.list[0].keywords;
            var wordItems = [];
            var wordLines = [];
            for (var wi = 0; wi < kwRaw.length; wi++) {
                var wObj = kwRaw[wi];
                if (!wObj || !wObj.attribute) continue;
                var attr = String(wObj.attribute).trim();
                var count = Array.isArray(wObj.time) ? wObj.time.length : 0;
                wordItems.push({ word: attr, count: count });
                wordLines.push(count > 0 ? (attr + '（' + count + '次）') : attr);
            }
            notes.wordList = wordItems;
            notes.words = wordLines.join('、');
        }

        notes.hasSummary = !!(
            notes.summary.contentSummary ||
            notes.summary.keywords ||
            notes.summary.paragraphs.length > 0 ||
            notes.summary.qaList.length > 0 ||
            notes.summary.mindMap
        );
        notes.hasVoice = notes.srtSegments.length > 0;
        notes.hasWords = !!notes.words;
        notes.hasContent = hasAnyContent(notes);

        return notes;
    }

    function formatNotesAsMarkdown(notes, title, includeVoice) {
        var showVoice = includeVoice !== undefined
            ? !!includeVoice
            : (localStorage.getItem('wqt_notes_voice') !== 'false');

        var md = '# ' + (title || '课堂笔记') + '\n\n';
        var s = (notes && notes.summary) || {};

        var hasSum = s.contentSummary || s.keywords || s.paragraphSummary ||
                     (s.paragraphs && s.paragraphs.length > 0) ||
                     s.keyReview || (s.qaList && s.qaList.length > 0) || s.mindMap;

        if (hasSum) {
            md += '## 📝 智能摘要\n\n';
            if (s.contentSummary) {
                md += '### 内容摘要\n\n' + s.contentSummary + '\n\n';
            }
            if (s.keywords) {
                md += '### 内容关键字\n\n' + s.keywords + '\n\n';
            }
            if (s.paragraphs && s.paragraphs.length > 0) {
                md += '### 段落总结\n\n';
                for (var pi = 0; pi < s.paragraphs.length; pi++) {
                    var ch = s.paragraphs[pi];
                    var ts = utils.formatTimestampMs(ch.startMs);
                    md += '- **[' + ts + '] ' + (ch.headline || ('第 ' + (pi + 1) + ' 段')) + '**\n';
                    if (ch.summary) md += '  ' + ch.summary + '\n';
                }
                md += '\n';
            } else if (s.paragraphSummary) {
                md += '### 段落总结\n\n' + s.paragraphSummary + '\n\n';
            }
            if (s.qaList && s.qaList.length > 0) {
                md += '### 重点回顾\n\n';
                for (var qi = 0; qi < s.qaList.length; qi++) {
                    var qa = s.qaList[qi];
                    var qts = utils.formatTimestampMs(qa.startMs);
                    md += '- **Q' + (qi + 1) + ' [' + qts + ']**：' + qa.question + '\n';
                    if (qa.answer) md += '  - **A**：' + qa.answer + '\n';
                }
                md += '\n';
            } else if (s.keyReview) {
                md += '### 重点回顾\n\n' + s.keyReview + '\n\n';
            }
            if (s.mindMap) {
                md += '### 知识导图\n\n' + s.mindMap + '\n\n';
            }
        }

        if (showVoice) {
            if (notes.voiceSegments && notes.voiceSegments.length > 0) {
                md += '## 🎤 语音识别\n\n';
                for (var vi = 0; vi < notes.voiceSegments.length; vi++) {
                    var vseg = notes.voiceSegments[vi];
                    md += '- `[' + utils.formatTimestampMs(vseg.startMs) + ']` ' + vseg.text + '\n';
                }
                md += '\n';
            } else if (notes.voice) {
                md += '## 🎤 语音识别\n\n' + notes.voice + '\n\n';
            }
        }

        if (notes.words) {
            md += '## ☁️ 热词云\n\n' + notes.words + '\n\n';
        }

        return md;
    }

    function formatNotesAsSrt(segments) {
        if (!Array.isArray(segments) || segments.length === 0) return '';
        var blocks = [];
        var idx = 1;
        for (var i = 0; i < segments.length; i++) {
            var seg = segments[i];
            if (!seg) continue;
            var text = String(seg.text || '').trim();
            if (!text) continue;
            var startMs = Math.max(0, Math.round(Number(seg.startMs) || 0));
            var endMs = Math.round(Number(seg.endMs) || 0);
            if (endMs <= startMs) endMs = startMs + 2000;
            blocks.push(
                idx + '\n' +
                utils.formatSrtTime(startMs) + ' --> ' + utils.formatSrtTime(endMs) + '\n' +
                text
            );
            idx++;
        }
        return blocks.join('\n\n') + (blocks.length > 0 ? '\n' : '');
    }

    // ========== Legacy DOM / iframe 提取兜底 ==========
    function extractVisibleText(container) {
        if (!container) return '';
        var empty = container.querySelector('.empty-ppt-wrapper, .keywords-empty, [class*="empty"]');
        if (empty) {
            var img = empty.querySelector('img');
            if (img && img.src && img.src.indexOf('base64') !== -1) return '';
        }
        var text = container.textContent || '';
        return text.replace(/\n{3,}/g, '\n\n').trim();
    }

    async function extractNotesFromPage(doc, win) {
        var notes = { summary: {}, voice: '', words: '', voiceSegments: [], srtSegments: [] };
        var tabs = doc.querySelectorAll('.side_tab .tab_span');

        for (var i = 0; i < tabs.length; i++) {
            var name = tabs[i].textContent.trim();
            var li = tabs[i].closest('li');
            if (!li) continue;
            try {
                var evt = new MouseEvent('click', { bubbles: true, cancelable: true, view: win });
                li.dispatchEvent(evt);
            } catch (e) {}
            await utils.sleep(2000);

            var wrap = doc.querySelector('.component_wrap');
            if (!wrap) continue;

            function getVisibleContent() {
                var children = wrap.children;
                for (var c = 0; c < children.length; c++) {
                    var child = children[c];
                    if (child.style.display !== 'none' && win.getComputedStyle(child).display !== 'none') return child;
                }
                for (var c2 = 0; c2 < children.length; c2++) {
                    if (children[c2].textContent.trim().length > 10) return children[c2];
                }
                return wrap;
            }

            if (name === '智能摘要') {
                var subTabs = wrap.querySelectorAll('.title-list span');
                var subNames = ['内容摘要', '内容关键字', '段落总结', '重点回顾'];
                var subKeys = ['contentSummary', 'keywords', 'paragraphSummary', 'keyReview'];
                for (var s = 0; s < subTabs.length && s < subNames.length; s++) {
                    var target = null;
                    for (var st = 0; st < subTabs.length; st++) {
                        if (subTabs[st].textContent.trim().indexOf(subNames[s]) !== -1) {
                            target = subTabs[st]; break;
                        }
                    }
                    if (!target) target = subTabs[s];
                    try {
                        var evt2 = new MouseEvent('click', { bubbles: true, cancelable: true, view: win });
                        target.dispatchEvent(evt2);
                    } catch (e) {}
                    await utils.sleep(1000);
                    var scrollWrap = wrap.querySelector('.intelligence-abstract-scrollbar-wrapper');
                    notes.summary[subKeys[s]] = scrollWrap ? extractVisibleText(scrollWrap) : '';
                }
            } else if (name === '语音识别') {
                if (localStorage.getItem('wqt_notes_voice') !== 'false') {
                    notes.voice = extractVisibleText(getVisibleContent());
                }
            } else if (name === '热词云') {
                notes.words = extractVisibleText(getVisibleContent());
            }
        }
        notes.hasContent = hasAnyContent(notes);
        return notes;
    }

    function loadLessonInIframeForNotes(url) {
        return new Promise(function(resolve) {
            var iframe = document.createElement('iframe');
            iframe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;border:none;visibility:hidden;';
            iframe.src = url;

            var resolved = false;
            var hardTimeout = setTimeout(function() {
                if (!resolved) { resolved = true; resolve({ notes: null }); try { iframe.remove(); } catch (e) {} }
            }, 45000);

            iframe.onload = async function() {
                clearTimeout(hardTimeout);
                if (resolved) return;
                try {
                    var doc = iframe.contentDocument || iframe.contentWindow.document;
                    if (!doc || !doc.body || doc.body.innerHTML.trim().length < 100) {
                        resolved = true; resolve({ notes: null });
                        try { iframe.remove(); } catch (e) {}
                        return;
                    }
                    await utils.sleep(5000);
                    if (resolved) return;
                    var notes = await extractNotesFromPage(doc, iframe.contentWindow);
                    resolved = true;
                    resolve({ notes: notes });
                } catch (e) {
                    resolved = true; resolve({ notes: null });
                }
                try { iframe.remove(); } catch (e) {}
            };

            iframe.onerror = function() {
                clearTimeout(hardTimeout);
                if (!resolved) { resolved = true; resolve({ notes: null }); }
            };

            document.body.appendChild(iframe);
        });
    }

    window.__WQT.notes = {
        fetchLessonNotesByApi: fetchLessonNotesByApi,
        formatNotesAsMarkdown: formatNotesAsMarkdown,
        formatNotesAsSrt: formatNotesAsSrt,
        extractNotesFromPage: extractNotesFromPage,
        loadLessonInIframeForNotes: loadLessonInIframeForNotes
    };
})();
