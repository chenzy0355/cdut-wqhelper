(function() {
    window.__WQT = window.__WQT || {};
    var utils = window.__WQT.utils;

    function detectVideoFormat(url) {
        var clean = String(url || '').split('?')[0].toLowerCase();
        if (/\.mp4$/.test(clean)) return 'MP4';
        if (/\.m3u8$/.test(clean)) return 'M3U8';
        if (/\.flv$/.test(clean)) return 'FLV';
        if (/^rtmp:\/\//.test(clean)) return 'RTMP';
        return 'VIDEO';
    }

    function stripVideoAuthParams(url) {
        try {
            var parsed = new URL(url);
            parsed.searchParams.delete('t');
            parsed.searchParams.delete('clientUUID');
            return parsed.toString();
        } catch (e) {
            return String(url || '')
                .replace(/([?&])(t|clientUUID)=[^&]*(&|$)/g, '$1')
                .replace(/[?&]+$/, '');
        }
    }

    function signVideoUrl(rawUrl, userInfo, tenantCode) {
        var u = utils.normalizeWqxtUrl(rawUrl);
        if (!u) return '';
        if (/[?&]t=/.test(u)) return u;
        var needAuth = window.CONFIG ? (window.CONFIG.OPEN_PLAY_AUTH !== false) : true;
        if (!needAuth) return u;
        if (!userInfo || !userInfo.id) return u;
        try {
            var parsed = new URL(u);
            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return u;
            if (parsed.searchParams.has('auth_key')) return u;
            var ts = Math.floor(Date.now() / 1000) - 5;
            var uid = String(userInfo.id);
            var tid = String(userInfo.tenant_id || tenantCode || '21');
            var revPhone = String(userInfo.phone || '').split('').reverse().join('');
            var sig = utils.wqtMd5(parsed.pathname + uid + tid + revPhone + ts);
            return u + (u.indexOf('?') !== -1 ? '&' : '?') + 't=' + uid + '-' + ts + '-' + sig;
        } catch (e) {
            return u;
        }
    }

    function extractStreamsFromSubInfo(data, userInfo, tenantCode) {
        var streams = [];
        var seenKey = {};

        function addStream(rawUrl, label, isLive) {
            if (!rawUrl || typeof rawUrl !== 'string') return;
            var normalized = utils.normalizeWqxtUrl(rawUrl);
            if (!/^https?:\/\//i.test(normalized)) return;
            var baseNoQuery = normalized.split('?')[0];
            var fileName = baseNoQuery.split('/').pop() || baseNoQuery;
            var dedupKey = (/\.mp4$/i.test(fileName) && fileName.length > 16)
                ? ('file:' + fileName)
                : ('url:' + baseNoQuery);
            if (seenKey[dedupKey]) return;
            seenKey[dedupKey] = true;
            var format = detectVideoFormat(normalized);
            streams.push({
                label: label || '视频流',
                format: format,
                rawUrl: normalized,
                url: signVideoUrl(normalized, userInfo, tenantCode),
                isLive: !!isLive
            });
        }

        function toArray(val) {
            if (!val) return [];
            if (Array.isArray(val)) return val;
            if (typeof val === 'object') {
                return Object.keys(val).map(function(k) { return val[k]; });
            }
            return [];
        }

        if (!data || typeof data !== 'object') return streams;

        var content = data.content || {};
        var sp = content.save_playback || {};

        if (sp.play_addres_arr && typeof sp.play_addres_arr === 'object') {
            var rateKeys = Object.keys(sp.play_addres_arr);
            for (var rk = 0; rk < rateKeys.length; rk++) {
                addStream(sp.play_addres_arr[rateKeys[rk]], '主画面 (' + rateKeys[rk] + ')', false);
            }
        }
        if (sp.contents) addStream(sp.contents, '教师主画面', false);
        if (sp.mpc) addStream(sp.mpc, '教师主画面 (MPC)', false);
        if (sp.pgc) addStream(sp.pgc, '教师主画面 (PGC)', false);
        if (content.playback && content.playback.url) {
            addStream(content.playback.url, '教师主画面', false);
        }

        var vList = toArray(data.video_list);
        for (var vi = 0; vi < vList.length; vi++) {
            var vItem = vList[vi];
            if (!vItem || typeof vItem !== 'object' || !vItem.preview_url) continue;
            var vType = String(vItem.type || '');
            var vLabel = vType === '3' ? '教师主画面' : (vType === '4' ? '学生机位' : '视频画面');
            addStream(vItem.preview_url, vLabel, false);
        }

        var segList = toArray(data.segment_video_list);
        for (var si = 0; si < segList.length; si++) {
            var seg = segList[si];
            if (!seg || typeof seg !== 'object') continue;
            var suffix = segList.length > 1 ? (' #' + (si + 1)) : '';
            if (seg.teacher_list && seg.teacher_list.preview_url) {
                addStream(seg.teacher_list.preview_url, '教师主画面' + suffix, false);
            }
            if (seg.student_list && seg.student_list.preview_url) {
                addStream(seg.student_list.preview_url, '学生机位' + suffix, false);
            }
            if (seg.ppt_list && seg.ppt_list.preview_url) {
                addStream(seg.ppt_list.preview_url, 'PPT 录屏画面' + suffix, false);
            }
        }

        if (content.relation_data && content.relation_data.path) {
            addStream(content.relation_data.path, '辅画面', false);
        }

        var fileList = toArray(content.file_list);
        for (var fi = 0; fi < fileList.length; fi++) {
            var fItem = fileList[fi];
            if (fItem && fItem.file_name && /\.mp4(\?|$)/i.test(fItem.file_name)) {
                var is1080 = /1920_1080/i.test(fItem.file_name);
                addStream(fItem.file_name, is1080 ? '合成画面 (1080P)' : '合成画面', false);
            }
        }

        var playUrls = toArray(data.playurl);
        for (var pi = 0; pi < playUrls.length; pi++) {
            if (typeof playUrls[pi] === 'string' && playUrls[pi]) {
                var is1080p = /1920_1080/i.test(playUrls[pi]);
                addStream(playUrls[pi], is1080p ? '合成画面 (1080P)' : '播放直链', false);
            }
        }

        if (streams.length === 0 && data.live_url && data.live_url.output) {
            var out = data.live_url.output;
            if (typeof out === 'string') {
                addStream(out, '直播流', true);
            } else if (typeof out === 'object') {
                if (out.m3u8) addStream(out.m3u8, '教师直播流 (超清 M3U8)', true);
                if (out.flv) addStream(out.flv, '教师直播流 (FLV)', true);
            }
            var outStu = data.live_url.output_student;
            if (outStu && typeof outStu === 'object') {
                if (outStu.m3u8) addStream(outStu.m3u8, '学生机位直播流 (M3U8)', true);
            }
        }

        return streams;
    }

    function extractStreamsFromDom(userInfo, tenantCode) {
        var streams = [];
        var seen = {};
        function pushUrl(raw, label) {
            if (!raw || typeof raw !== 'string') return;
            var u = utils.normalizeWqxtUrl(raw);
            if (!/^https?:\/\//i.test(u)) return;
            var key = u.split('?')[0];
            if (seen[key]) return;
            seen[key] = true;
            var cleanRaw = stripVideoAuthParams(u);
            var fmt = detectVideoFormat(cleanRaw);
            streams.push({
                label: label || '当前播放视频',
                format: fmt,
                rawUrl: cleanRaw,
                url: signVideoUrl(cleanRaw, userInfo, tenantCode),
                isLive: fmt === 'M3U8' || fmt === 'FLV'
            });
        }
        try {
            var videos = document.querySelectorAll('video');
            for (var i = 0; i < videos.length; i++) {
                var src = videos[i].currentSrc || videos[i].src;
                if (src && src.indexOf('blob:') !== 0) {
                    pushUrl(src, i === 0 ? '主播放器视频' : ('辅播放器视频 #' + (i + 1)));
                }
            }
        } catch (e) {}
        return streams;
    }

    async function fetchLessonVideos(cId, sId, includeDomFallback, tenantCode) {
        var tCode = tenantCode || utils.getPageContext().tenantCode;
        var userInfo = utils.getPlayAuthUserInfo(tCode);
        var result = {
            ok: false,
            msg: '',
            courseTitle: utils.extractCourseName(),
            title: '',
            duration: '',
            durationSec: 0,
            streams: [],
            userInfo: userInfo
        };

        function fillFromSubData(d) {
            if (!d || typeof d !== 'object') return false;
            result.courseTitle = d.course_title || result.courseTitle;
            result.title = d.sub_title || result.title;
            result.durationSec = parseInt(d.duration, 10) || 0;
            result.duration = utils.formatDuration(result.durationSec) || result.duration;
            result.streams = extractStreamsFromSubInfo(d, userInfo, tCode);
            result.ok = result.streams.length > 0;
            if (!result.ok) {
                result.msg = String(d.sub_status) === '5' ? '该课节暂无录播视频' : '未检测到可用视频地址';
            }
            return result.ok;
        }

        if (includeDomFallback) {
            var vueLiveInfo = utils.extractLiveInfoFromVue(sId);
            if (vueLiveInfo && fillFromSubData(vueLiveInfo)) {
                return result;
            }
        }

        if (cId && sId) {
            var api = '/courseapi/v3/portal-home-setting/get-sub-info?course_id=' +
                      encodeURIComponent(cId) + '&sub_id=' + encodeURIComponent(sId);
            var res = await utils.wqxtFetchJson(api, { maxRetries: 3 });
            if (res.ok && res.data && res.data.code === 0 && res.data.data) {
                fillFromSubData(res.data.data);
            } else if (res.data && res.data.msg) {
                result.msg = res.data.msg;
            } else if (!res.ok) {
                result.msg = res.error || ('接口返回 HTTP ' + res.status);
            }
        }

        if (result.streams.length === 0 && includeDomFallback) {
            var domStreams = extractStreamsFromDom(userInfo, tCode);
            if (domStreams.length > 0) {
                result.streams = domStreams;
                result.ok = true;
                result.msg = '';
            }
        }

        return result;
    }

    function resignStreams(streams, tenantCode) {
        var tCode = tenantCode || utils.getPageContext().tenantCode;
        var userInfo = utils.getPlayAuthUserInfo(tCode);
        for (var i = 0; i < streams.length; i++) {
            if (streams[i].rawUrl) {
                streams[i].url = signVideoUrl(streams[i].rawUrl, userInfo, tCode);
            }
        }
        return userInfo;
    }

    function pickPreferredStream(streams, pref) {
        if (!streams || streams.length === 0) return null;
        if (pref === 'composite') {
            for (var i = 0; i < streams.length; i++) {
                var s = streams[i];
                if (/合成|1080P/i.test(s.label || '') || /1920_1080/.test(s.rawUrl || '')) {
                    return s;
                }
            }
            return streams[0];
        }
        // 默认优先教师主画面
        for (var j = 0; j < streams.length; j++) {
            var s2 = streams[j];
            if (/教师/.test(s2.label || '') && !/合成/.test(s2.label || '')) {
                return s2;
            }
        }
        return streams[0];
    }

    function buildVideoTxt(validResults, courseTitle) {
        var lines = ['# ' + courseTitle + ' — 视频直链列表（导出时间: ' + new Date().toLocaleString() + '）', ''];
        for (var k = 0; k < validResults.length; k++) {
            var it = validResults[k];
            lines.push('【' + it.label + (it.teacher ? ' — ' + it.teacher : '') + (it.duration ? ' (' + it.duration + ')' : '') + '】');
            for (var s = 0; s < it.streams.length; s++) {
                lines.push('  [' + it.streams[s].format + ' / ' + it.streams[s].label + '] ' + it.streams[s].url);
            }
            lines.push('');
        }
        return '\ufeff' + lines.join('\r\n');
    }

    function buildVideoAria2(validResults, courseTitle, pref) {
        var lines = [];
        for (var k = 0; k < validResults.length; k++) {
            var it = validResults[k];
            var primary = pickPreferredStream(it.streams, pref);
            if (!primary) continue;
            var fname = utils.makeVideoFilename(courseTitle, it.label, primary.label, primary.format, 1);
            lines.push(primary.url);
            lines.push('  out=' + fname);
        }
        return lines.join('\n') + '\n';
    }

    function buildVideoM3u(validResults, courseTitle, pref) {
        var lines = ['#EXTM3U'];
        for (var k = 0; k < validResults.length; k++) {
            var it = validResults[k];
            var primary = pickPreferredStream(it.streams, pref);
            if (!primary) continue;
            var dur = (it.durationSec && it.durationSec > 0) ? it.durationSec : -1;
            var displayTitle = courseTitle + ' - ' + it.label + (it.teacher ? ' (' + it.teacher + ')' : '');
            lines.push('#EXTINF:' + dur + ',' + displayTitle);
            lines.push(primary.url);
        }
        return '\ufeff' + lines.join('\n') + '\n';
    }

    function buildFfmpegCmd(url, filename) {
        var safeOut = String(filename || 'output.mp4').replace(/\.m3u8$/i, '.mp4').replace(/\.flv$/i, '.mp4');
        return 'ffmpeg -i "' + url + '" -c copy "' + safeOut + '"';
    }

    window.__WQT.video = {
        detectVideoFormat: detectVideoFormat,
        stripVideoAuthParams: stripVideoAuthParams,
        signVideoUrl: signVideoUrl,
        extractStreamsFromSubInfo: extractStreamsFromSubInfo,
        extractStreamsFromDom: extractStreamsFromDom,
        fetchLessonVideos: fetchLessonVideos,
        resignStreams: resignStreams,
        pickPreferredStream: pickPreferredStream,
        buildVideoTxt: buildVideoTxt,
        buildVideoAria2: buildVideoAria2,
        buildVideoM3u: buildVideoM3u,
        buildFfmpegCmd: buildFfmpegCmd
    };
})();
