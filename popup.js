(function() {
    
    
    
    

    
    if (window.__wqt_popup_running) {
        alert('cdut-wqhelper 已运行中。如需重新打开，请先关闭当前窗口。');
        return;
    }
    window.__wqt_popup_running = true;

    
    var urlParams = new URLSearchParams(window.location.search);
    var courseId = urlParams.get('course_id');
    var subId = urlParams.get('sub_id');
    var tenantCode = urlParams.get('tenant_code') || '21';
    var pageUrl = window.location.href;
    var isCoursePage = pageUrl.indexOf('coursedetail') !== -1;
    var isLessonPage = pageUrl.indexOf('livingroom') !== -1 || pageUrl.indexOf('videoroom') !== -1;
    var activeTab = isLessonPage ? 'single' : 'batch';  

    

    
    var backdrop = document.createElement('div');
    backdrop.id = 'wqt-backdrop';
    backdrop.style.cssText =
        'position:fixed;inset:0;background:rgba(0,0,0,0.35);z-index:999998;' +
        'transition:opacity 0.2s;pointer-events:none;';

    
    var popup = document.createElement('div');
    popup.id = 'wqt-popup';
    popup.style.cssText =
        'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);' +
        'width:660px;max-width:95vw;max-height:85vh;' +
        'background:#fff;border-radius:12px;box-shadow:0 8px 40px rgba(0,0,0,0.25);' +
        'z-index:999999;display:flex;flex-direction:column;' +
        'font-family:"Microsoft YaHei","PingFang SC",sans-serif;font-size:14px;color:#333;' +
        'overflow:hidden;';

    
    var titleBar = document.createElement('div');
    titleBar.id = 'wqt-titlebar';
    titleBar.style.cssText =
        'padding:12px 18px;background:#1890ff;color:#fff;' +
        'display:flex;justify-content:space-between;align-items:center;' +
        'cursor:move;user-select:none;flex-shrink:0;border-radius:12px 12px 0 0;';
    titleBar.innerHTML =
        '<span style="display:flex;align-items:center;gap:10px;">' +
        '<span style="font-size:16px;font-weight:bold;">📚 cdut-wqhelper</span>' +
        '<a href="https://github.com/chenzy0355/cdut-wqhelper" target="_blank" title="GitHub 项目" ' +
        'style="color:#fff;text-decoration:none;opacity:0.85;font-size:14px;">' +
        '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="vertical-align:-2px;">' +
        '<path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>' +
        '</a>' +
        '<a href="https://gitee.com/chenzy1/cdut-wqhelper" target="_blank" title="Gitee 项目" ' +
        'style="color:#fff;text-decoration:none;opacity:0.85;font-size:12px;">Gitee</a>' +
        '</span>' +
        '<span style="display:flex;gap:6px;">' +
        '<button id="wqt-settings-btn" title="设置" style="width:28px;height:28px;border:none;background:rgba(255,255,255,0.2);color:#fff;border-radius:4px;cursor:pointer;font-size:16px;line-height:1;">⚙</button>' +
        '<button id="wqt-min-btn" title="最小化" style="width:28px;height:28px;border:none;background:rgba(255,255,255,0.2);color:#fff;border-radius:4px;cursor:pointer;font-size:18px;line-height:1;">−</button>' +
        '<button id="wqt-close-btn" title="关闭" style="width:28px;height:28px;border:none;background:rgba(255,255,255,0.2);color:#fff;border-radius:4px;cursor:pointer;font-size:16px;line-height:1;">✕</button>' +
        '</span>';

    
    var tabBar = document.createElement('div');
    tabBar.id = 'wqt-tabbar';
    tabBar.style.cssText =
        'display:flex;border-bottom:2px solid #f0f0f0;flex-shrink:0;padding:0 18px;';

    var batchTabBtn = document.createElement('button');
    batchTabBtn.id = 'wqt-tab-batch';
    batchTabBtn.textContent = '📦 批量下载';
    batchTabBtn.style.cssText =
        'padding:10px 20px;border:none;background:none;font-size:14px;cursor:pointer;' +
        'color:#999;border-bottom:2px solid transparent;margin-bottom:-2px;' +
        'transition:color 0.2s,border-color 0.2s;outline:none;';

    var singleTabBtn = document.createElement('button');
    singleTabBtn.id = 'wqt-tab-single';
    singleTabBtn.textContent = '📄 单节下载';
    singleTabBtn.style.cssText = batchTabBtn.style.cssText;

    tabBar.appendChild(batchTabBtn);
    tabBar.appendChild(singleTabBtn);

    
    var settingsPanel = document.createElement('div');
    settingsPanel.id = 'wqt-settings';
    settingsPanel.style.cssText =
        'display:none;padding:14px 18px;border-bottom:1px solid #f0f0f0;background:#fafafa;flex-shrink:0;';
    settingsPanel.innerHTML =
        '<div style="display:flex;gap:16px;">' +
        
        '<div style="flex:1;min-width:0;">' +
        '<div style="font-weight:bold;margin-bottom:6px;color:#333;font-size:13px;">📥 课件下载方式</div>' +
        '<div style="background:#fff;border:1px solid #f0f0f0;border-radius:6px;padding:8px 10px;">' +
        '<label style="display:flex;align-items:flex-start;padding:4px 0;cursor:pointer;font-size:13px;">' +
        '<input type="radio" name="wqt-single-method" value="silent" style="margin-top:2px;margin-right:6px;">' +
        '<div>🚀 一键提取<span style="font-size:11px;color:#52c41a;"> 推荐</span>' +
        '<div style="font-size:11px;color:#999;margin-top:2px;">直接获取 PPT 原图</div></div></label>' +
        '<label style="display:flex;align-items:flex-start;padding:4px 0;cursor:pointer;font-size:13px;">' +
        '<input type="radio" name="wqt-single-method" value="clicker" style="margin-top:2px;margin-right:6px;">' +
        '<div>🖱 翻页提取' +
        '<div style="font-size:11px;color:#999;margin-top:2px;">从页面缓存提取</div></div></label>' +
        '</div></div>' +
        
        '<div style="flex:1;min-width:0;">' +
        '<div style="font-weight:bold;margin-bottom:6px;color:#333;font-size:13px;">📝 笔记导出</div>' +
        '<div style="background:#fff;border:1px solid #f0f0f0;border-radius:6px;padding:8px 10px;">' +
        '<label style="display:flex;align-items:center;padding:4px 0;cursor:pointer;font-size:13px;">' +
        '<input type="checkbox" id="wqt-notes-voice" style="margin-right:6px;">' +
        '<div>🎤 包含语音识别</div></label>' +
        '</div></div>' +
        '</div>' +
        '<div style="margin-top:10px;padding-top:10px;border-top:1px solid #f0f0f0;' +
        'font-size:12px;color:#999;text-align:center;">' +
        '<div style="margin-bottom:8px;">' +
        '<a href="https://qun.qq.com/universal-share/share?ac=1&authKey=uimlA%2BL1FwMtbHqRkhzDY5F4E2m1M89Ymqd7fyk7%2FjMyXujBhPy3EdSnPeaFIBp%2B&busi_data=eyJncm91cENvZGUiOiIxMDgzNDI1NzYxIiwidG9rZW4iOiJHS24wU0NEYzlrK2hhcllqam1GQlBERU1jZG80REJSUU5zRzhyYkZ6NDNRdnFDZHp6YUIvcFR2dnB3QmZHcmwwIiwidWluIjoiMjM4ODkzMDM4NyJ9&data=QfHaf1AOP4ZCfT-KNwXZcFSrda2rbYJU9WaRHRUt2bqnRvWUmo2LALuf5JrsYb3J5WAz-tBYyjCrFBE8ptAPHA&svctype=4&tempid=h5_group_info" target="_blank" ' +
        'style="color:#1890ff;text-decoration:none;">反馈群</a>' +
        '</div>' +
        '<a href="mailto:chenzy0355@gmail.com?subject=cdut-wqhelper%20%E5%8F%8D%E9%A6%88' +
        '&body=%E9%97%AE%E9%A2%98%E6%8F%8F%E8%BF%B0%EF%BC%9A%0A%0A%E9%A1%B5%E9%9D%A2%E5%9C%B0%E5%9D%80%EF%BC%9A%0A%0A%E5%A4%8D%E7%8E%B0%E6%AD%A5%E9%AA%A4%EF%BC%9A" ' +
        'style="color:#1890ff;text-decoration:none;">问题反馈 · chenzy0355@gmail.com</a></div>';

    
    var savedMethod = localStorage.getItem('wqt_single_method') || 'silent';
    var methodRadios = settingsPanel.querySelectorAll('input[name="wqt-single-method"]');
    for (var mi = 0; mi < methodRadios.length; mi++) {
        if (methodRadios[mi].value === savedMethod) methodRadios[mi].checked = true;
        methodRadios[mi].addEventListener('change', function() {
            localStorage.setItem('wqt_single_method', this.value);
        });
    }

    var voiceCb = settingsPanel.querySelector('#wqt-notes-voice');
    if (voiceCb) {
        voiceCb.checked = localStorage.getItem('wqt_notes_voice') !== 'false';
        voiceCb.addEventListener('change', function() {
            localStorage.setItem('wqt_notes_voice', this.checked ? 'true' : 'false');
        });
    }

    
    var contentArea = document.createElement('div');
    contentArea.id = 'wqt-content';
    contentArea.style.cssText =
        'flex:1;overflow-y:auto;padding:16px 18px;min-height:200px;max-height:55vh;';

    
    var footer = document.createElement('div');
    footer.id = 'wqt-footer';
    footer.style.cssText =
        'padding:10px 18px;border-top:1px solid #f0f0f0;display:flex;gap:10px;' +
        'justify-content:flex-end;align-items:center;flex-shrink:0;flex-wrap:wrap;';

    
    popup.appendChild(titleBar);
    popup.appendChild(tabBar);
    popup.appendChild(settingsPanel);
    popup.appendChild(contentArea);
    popup.appendChild(footer);
    document.body.appendChild(backdrop);
    document.body.appendChild(popup);

    
    var isDragging = false;
    var dragStartX, dragStartY, popupStartX, popupStartY;

    titleBar.addEventListener('mousedown', function(e) {
        if (e.target.tagName === 'BUTTON') return;  
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        var rect = popup.getBoundingClientRect();
        popupStartX = rect.left;
        popupStartY = rect.top;
        popup.style.transition = 'none';
        e.preventDefault();
    });

    document.addEventListener('mousemove', function(e) {
        if (!isDragging) return;
        var dx = e.clientX - dragStartX;
        var dy = e.clientY - dragStartY;
        popup.style.left = (popupStartX + dx) + 'px';
        popup.style.top = (popupStartY + dy) + 'px';
        popup.style.transform = 'none';
    });

    document.addEventListener('mouseup', function() {
        if (isDragging) {
            isDragging = false;
            popup.style.transition = '';
        }
    });

    
    var isMinimized = false;
    var savedHeight;
    var settingsWasVisible = false;

    document.getElementById('wqt-min-btn').addEventListener('click', function() {
        if (isMinimized) {
            
            backdrop.style.display = '';
            popup.style.pointerEvents = '';
            popup.style.width = '660px';
            popup.style.right = '';
            popup.style.top = '50%'; popup.style.left = '50%';
            popup.style.transform = 'translate(-50%,-50%)';
            tabBar.style.display = 'flex';
            if (settingsWasVisible) settingsPanel.style.display = 'block';
            contentArea.style.display = '';
            footer.style.display = 'flex';
            popup.style.height = savedHeight || '';
            popup.style.maxHeight = '85vh';
            popup.style.borderRadius = '12px';
            document.getElementById('wqt-min-btn').textContent = '−';
            isMinimized = false;
        } else {
            
            savedHeight = popup.style.height || popup.offsetHeight + 'px';
            settingsWasVisible = settingsPanel.style.display !== 'none';
            backdrop.style.display = 'none';
            tabBar.style.display = 'none';
            settingsPanel.style.display = 'none';
            contentArea.style.display = 'none';
            footer.style.display = 'none';
            popup.style.width = 'auto';
            popup.style.height = 'auto';
            popup.style.maxHeight = 'none';
            popup.style.top = '8px'; popup.style.left = ''; popup.style.right = '8px';
            popup.style.transform = 'none';
            popup.style.borderRadius = '8px';
            popup.style.pointerEvents = 'auto';
            document.getElementById('wqt-min-btn').textContent = '+';
            isMinimized = true;
        }
    });

    
    function closePopup() {
        window.__wqt_popup_running = false;
        
        if (window.__wqt_single_active) {
            document.removeEventListener('click', clickHandler, true);
            window.__wqt_single_active = false;
        }
        
        window.__wqt_batch_active = false;
        
        if (window.__wqt_auto_timer) {
            clearInterval(window.__wqt_auto_timer);
            window.__wqt_auto_timer = null;
        }
        popup.remove();
        backdrop.remove();
    }

    document.getElementById('wqt-close-btn').addEventListener('click', closePopup);

    
    document.getElementById('wqt-settings-btn').addEventListener('click', function() {
        if (settingsPanel.style.display === 'none') {
            settingsPanel.style.display = 'block';
        } else {
            settingsPanel.style.display = 'none';
        }
    });

    
    function switchTab(tab) {
        
        if (activeTab === 'single' && tab !== 'single') {
            document.removeEventListener('click', clickHandler, true);
            window.__wqt_single_active = false;
            if (autoClickerTimer) {
                clearInterval(autoClickerTimer);
                autoClickerTimer = null;
            }
            pendingTarget = null;
        }
        activeTab = tab;
        if (tab === 'batch') {
            batchTabBtn.style.color = '#1890ff';
            batchTabBtn.style.borderBottomColor = '#1890ff';
            batchTabBtn.style.fontWeight = 'bold';
            singleTabBtn.style.color = '#999';
            singleTabBtn.style.borderBottomColor = 'transparent';
            singleTabBtn.style.fontWeight = 'normal';
            renderBatchTab();
        } else {
            singleTabBtn.style.color = '#1890ff';
            singleTabBtn.style.borderBottomColor = '#1890ff';
            singleTabBtn.style.fontWeight = 'bold';
            batchTabBtn.style.color = '#999';
            batchTabBtn.style.borderBottomColor = 'transparent';
            batchTabBtn.style.fontWeight = 'normal';
            renderSingleTab();
        }
    }

    batchTabBtn.addEventListener('click', function() { switchTab('batch'); });
    singleTabBtn.addEventListener('click', function() { switchTab('single'); });

    
    function escapeHtml(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function setFooter(html) {
        footer.innerHTML = html;
    }

    // ====================================================================
    //  PDF 直接保存模块
    // ====================================================================

    function getSingleMethodName() {
        return (localStorage.getItem('wqt_single_method') || 'silent') === 'silent' ? '一键提取' : '翻页提取';
    }

    // 从页面提取课程名称
    function extractCourseName() {
        var title = (document.title || '').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        // 去掉日期模式 "2025-10-13第5-6节" 及其后面的内容，留下课程名
        title = title.replace(/[_\-]\s*\d{4}-\d{2}-\d{2}第\d+-\d+节.*$/, '').trim();
        title = title.replace(/\s*回放\s*$/, '').trim();
        if (title) return title;

        // 尝试从 DOM 中查找面包屑或课程标题
        var crumb = document.querySelector('.course-title, .breadcrumb span:last-child, h1, .title');
        if (crumb) {
            var t = crumb.textContent.trim();
            t = t.replace(/[_\-]\s*问渠学堂.*$/, '').replace(/\s*回放\s*$/, '').trim();
            if (t && t.length < 50) return t;
        }

        return '课件';
    }

    // 生成 PDF 文件名：课程名_课节标题.pdf
    function makePdfFilename(lessonLabel) {
        var course = extractCourseName();
        var label = (lessonLabel || document.title || '课件')
            .replace(/回放\s*/g, '')
            .replace(/[_\-]\s*问渠学堂.*$/, '')
            .trim();
        // 避免课程名重复：如果 label 已经以课程名开头就不重复
        var full;
        if (course && label.indexOf(course) === 0) {
            full = label;
        } else if (course && course !== '课件') {
            full = course + '_' + label;
        } else {
            full = label;
        }
        full = full.replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').substring(0, 120);
        return full + '.pdf';
    }

    
    
    
    
    
    
    

    
    
    
    function normalizeWqxtUrl(url) {
        if (!url || typeof url !== 'string') return '';
        var u = url.trim();
        if (u.indexOf('http://') === 0 && u.indexOf('wqxt.cdut.edu.cn') !== -1) {
            return 'https://' + u.slice(7);
        }
        return u;
    }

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
            for (var k in payload) {
                if (payload.hasOwnProperty(k)) msg[k] = payload[k];
            }
            window.postMessage(msg, '*');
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

    function fetchPptUrlsByApi(subId) {
        return (async function() {
            var perPage = 100;
            var maxPages = 50;
            var allItems = [];
            var seenItemKey = {};
            var total = 0;

            try {
                for (var page = 1; page <= maxPages; page++) {
                    var api = '/pptnote/v1/schedule/search-ppt?sub_id=' + subId + '&page=' + page + '&per_page=' + perPage;
                    var resp = null;
                    for (var attempt = 0; attempt < 2; attempt++) {
                        resp = await fetch(api, { credentials: 'include' });
                        if (resp.ok) break;
                        await sleep(300);
                    }
                    if (!resp || !resp.ok) {
                        if (page === 1) return null;
                        break;
                    }
                    var data = await resp.json();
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
                        var u = normalizeWqxtUrl(content.pptimgurl);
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
        })();
    }

    
    function fetchSubTitle(subId) {
        return new Promise(function(resolve) {
            var courseId = (new URLSearchParams(window.location.search)).get('course_id');
            var api = '/courseapi/v3/multi-search/get-course-detail?course_id=' + courseId;
            fetch(api, { credentials: 'include' })
                .then(function(r) { return r.json(); })
                .then(function(data) {
                    var subList = data && data.data ? data.data.sub_list : null;
                    var found = '';
                    
                    (function walk(o) {
                        if (!o || typeof o !== 'object') return;
                        if (Array.isArray(o)) {
                            for (var i = 0; i < o.length; i++) walk(o[i]);
                        } else {
                            if (o.id && String(o.id) === String(subId) && o.sub_title) {
                                found = o.sub_title;
                                return;
                            }
                            for (var k in o) if (o.hasOwnProperty(k)) walk(o[k]);
                        }
                    })(subList);
                    resolve(found);
                })
                .catch(function() { resolve(''); });
        });
    }

    
    
    function imageUrlToDataUrlWithRetry(url, maxRetry) {
        maxRetry = maxRetry || 6;
        return new Promise(function(resolve) {
            var attempt = 0;
            function tryOnce() {
                imageUrlToDataUrl(url).then(function(dataUrl) {
                    if (dataUrl) { resolve(dataUrl); return; }
                    attempt++;
                    if (attempt >= maxRetry) { resolve(null); return; }
                    
                    setTimeout(tryOnce, 1000 * attempt);
                });
            }
            tryOnce();
        });
    }

    
    
    
    
    
    
    function downloadWithProbe(urls, onProgress, mode) {
        
        return new Promise(function(resolve) {
            var result = new Array(urls.length).fill(null);  
            var pendingIdx = [];  
            urls.forEach(function(u, i) { if (u) pendingIdx.push(i); });

            var concurrency = 24;
            var maxTotalMs = Math.max(120000, urls.length * 1500);
            var startTime = Date.now();
            var failCount = {};
            var failRounds = 0;
            var stallRounds = 0;

            function runRound() {
                if (pendingIdx.length === 0) { resolve(result); return; }
                if (Date.now() - startTime >= maxTotalMs) { resolve(result); return; }

                var batch = pendingIdx.splice(0, concurrency);
                var done = 0;
                var succeededInBatch = 0;
                var stillPending = [];

                batch.forEach(function(idx) {
                    var dlPromise = imageUrlToDataUrl(urls[idx]);

                    dlPromise.then(function(data) {
                        if (data) {
                            result[idx] = data;
                            succeededInBatch++;
                        } else {
                            failCount[idx] = (failCount[idx] || 0) + 1;
                            if (failCount[idx] <= 3) {
                                stillPending.push(idx);
                            }
                        }
                        done++;
                        if (done >= batch.length) {
                            pendingIdx = pendingIdx.concat(stillPending);
                            if (succeededInBatch === 0 && stillPending.length > 0) {
                                stallRounds++;
                            } else {
                                stallRounds = 0;
                            }

                            if (onProgress) {
                                var okCount = result.filter(function(x) { return !!x; }).length;
                                onProgress(okCount, pendingIdx.length);
                            }

                            if (pendingIdx.length === 0 || Date.now() - startTime >= maxTotalMs || stallRounds >= 4) {
                                resolve(result);
                                return;
                            }

                            var delay;
                            if (stillPending.length === 0) {
                                delay = 150;
                            } else {
                                failRounds++;
                                delay = Math.min(800 + failRounds * 400, 3000);
                            }
                            setTimeout(runRound, delay);
                        }
                    });
                });
            }

            runRound();
        });
    }

    
    
    
    
    
    function imageUrlToDataUrl(url) {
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
                    var canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth;
                    canvas.height = img.naturalHeight;
                    var ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    finish(canvas.toDataURL('image/jpeg', 0.92));
                } catch (e) { finish(null); }
            };
            img.onerror = function() { finish(null); };
            img.src = normalizeWqxtUrl(url);
        });
    }

    
    async function generatePdfResult(imageUrls, onProgress) {
        if (!window.jspdf) { alert('PDF 库未加载，请刷新页面重试。'); return null; }
        var jsPDF = window.jspdf.jsPDF;
        var doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [256, 144] });

        
        var dataUrls = await downloadWithProbe(imageUrls, onProgress, 'dataUrl');

        
        var added = 0;
        for (var i = 0; i < dataUrls.length; i++) {
            if (!dataUrls[i]) continue;  
            if (added > 0) doc.addPage([256, 144], 'landscape');
            doc.addImage(dataUrls[i], 'JPEG', 0, 0, 256, 144);
            added++;
        }

        if (added === 0) return { blob: null, added: 0, total: imageUrls.length };
        return { blob: doc.output('blob'), added: added, total: imageUrls.length };
    }

    async function generatePdfBlob(imageUrls, onProgress) {
        var res = await generatePdfResult(imageUrls, onProgress);
        return res ? res.blob : null;
    }

    
    function fallbackDownload(pdfBlob, filename) {
        var url = URL.createObjectURL(pdfBlob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function() { URL.revokeObjectURL(url); }, 10000);
    }

    var MAX_IPC_BLOB_BYTES = 35 * 1024 * 1024;

    function triggerDownload(pdfBlob, filename) {
        if (pdfBlob.size > MAX_IPC_BLOB_BYTES) {
            fallbackDownload(pdfBlob, filename);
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
                    fallbackDownload(pdfBlob, filename);
                }
            });
        };
        reader.onerror = function() {
            fallbackDownload(pdfBlob, filename);
        };
        reader.readAsDataURL(pdfBlob);
    }

    
    function triggerDownloadAsync(pdfBlob, filename) {
        return new Promise(function(resolve) {
            if (pdfBlob.size > MAX_IPC_BLOB_BYTES) {
                fallbackDownload(pdfBlob, filename);
                setTimeout(resolve, 2000);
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
                        fallbackDownload(pdfBlob, filename);
                    }
                    setTimeout(resolve, 1500);
                });
            };
            reader.onerror = function() {
                fallbackDownload(pdfBlob, filename);
                setTimeout(resolve, 1500);
            };
            reader.readAsDataURL(pdfBlob);
        });
    }

    
    async function generateAndSavePdf(imageUrls, filename) {
        var total = imageUrls.length;
        setFooter(
            '<span style="flex:1;font-size:13px;color:#faad14;">⏳ 正在下载（共 ' + total + ' 页）...</span>' +
            '<span style="font-size:12px;color:#999;">请稍候</span>'
        );

        var pdfRes = await generatePdfResult(imageUrls, function(readyCount, pendingCount) {
            setFooter(
                '<span style="flex:1;font-size:13px;color:#faad14;">⏳ 已下载 ' + readyCount + '/' + total +
                ' 页' + (pendingCount > 0 ? '（剩余 ' + pendingCount + ' 页…）' : '') + '</span>'
            );
        });

        if (!pdfRes || !pdfRes.blob) {
            setFooter('<span style="flex:1;font-size:13px;color:#ff4d4f;">❌ PDF 生成失败</span>');
            return;
        }

        triggerDownload(pdfRes.blob, filename);
        var failedCount = pdfRes.total - pdfRes.added;
        var summaryText = failedCount > 0
            ? '✅ 已下载 (' + pdfRes.added + '/' + pdfRes.total + ' 页，' + failedCount + ' 页加载失败): '
            : '✅ 已下载 (' + pdfRes.added + ' 页): ';
        setFooter(
            '<span style="flex:1;font-size:13px;color:' + (failedCount > 0 ? '#fa8c16' : '#52c41a') + ';">' +
            summaryText + escapeHtml(filename) + '</span>'
        );
    }

    
    async function batchGenerateAndSave(allLessons, courseTitle) {
        var validLessons = allLessons.filter(function(l) { return l.pptUrls.length > 0; });
        if (validLessons.length === 0) {
            alert('未提取到任何课件图片。');
            return;
        }

        
        var shouldMerge = (window.__wqt_merge_mode || 'merge') === 'merge';

        if (shouldMerge) {
            
            var allUrls = [];
            for (var i = 0; i < validLessons.length; i++) {
                allUrls = allUrls.concat(validLessons[i].pptUrls);
            }
            var safeName = courseTitle.replace(/[\\/:*?"<>|]/g, '_').substring(0, 80);
            await generateAndSavePdf(allUrls, safeName + '.pdf');
        } else {
            // 逐节保存 — 必须串行等待，否则浏览器会丢弃后续下载
            for (var i = 0; i < validLessons.length; i++) {
                var lesson = validLessons[i];
                var safeName = makePdfFilename(lesson.label).replace(/\.pdf$/, '');
                setFooter(
                    '<span style="flex:1;font-size:13px;color:#faad14;">' +
                    '⏳ [' + (i + 1) + '/' + validLessons.length + '] 正在生成: ' + escapeHtml(safeName) + '</span>'
                );

                var blob = await generatePdfBlob(lesson.pptUrls);
                if (blob) {
                    setFooter(
                        '<span style="flex:1;font-size:13px;color:#faad14;">' +
                        '⏳ [' + (i + 1) + '/' + validLessons.length + '] 正在保存: ' + escapeHtml(safeName) + '</span>'
                    );
                    // 同步等待本次下载完成再继续下一个
                    await triggerDownloadAsync(blob, safeName + '.pdf');
                }
            }
            setFooter(
                '<span style="flex:1;font-size:13px;color:#52c41a;">' +
                '✅ 已下载 ' + validLessons.length + ' 个文件</span>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" ' +
                'style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
        }
    }

    
    
    

    
    // ====================================================================
    //  视频直链提取模块（支持 OPEN_PLAY_AUTH 签名鉴权）
    // ====================================================================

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

    function getPlayAuthUserInfo() {
        try {
            var appEl = document.querySelector('#app');
            if (appEl && appEl.__vue__ && appEl.__vue__.$store && appEl.__vue__.$store.state) {
                var ui = appEl.__vue__.$store.state.userinfo;
                if (ui && ui.id) {
                    return { id: String(ui.id), tenant_id: String(ui.tenant_id || tenantCode || '21'), phone: String(ui.phone || '') };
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
                        tenant_id: String(candidate.tenant_id || tenantCode || '21'),
                        phone: String(candidate.phone || '')
                    };
                }
            }
        } catch (e) {}

        return null;
    }

    function signVideoUrl(rawUrl, userInfo) {
        var u = normalizeWqxtUrl(rawUrl);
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
            var sig = wqtMd5(parsed.pathname + uid + tid + revPhone + ts);
            return u + (u.indexOf('?') !== -1 ? '&' : '?') + 't=' + uid + '-' + ts + '-' + sig;
        } catch (e) {
            return u;
        }
    }

    function formatVideoDuration(sec) {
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

    function detectVideoFormat(url) {
        var clean = String(url || '').split('?')[0].toLowerCase();
        if (/\.mp4$/.test(clean)) return 'MP4';
        if (/\.m3u8$/.test(clean)) return 'M3U8';
        if (/\.flv$/.test(clean)) return 'FLV';
        if (/^rtmp:\/\//.test(clean)) return 'RTMP';
        return 'VIDEO';
    }

    function makeVideoFilename(courseTitle, lessonTitle, streamLabel, ext, multiCount) {
        var base = '';
        var c = (courseTitle || extractCourseName() || '').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        var l = (lessonTitle || '').replace(/回放\s*/g, '').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        if (c && l && l.indexOf(c) !== 0 && c !== '课件') base = c + '_' + l;
        else base = l || c || '课程视频';
        if (multiCount > 1 && streamLabel) {
            base += '_' + streamLabel.replace(/\s+/g, '');
        }
        base = base.replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').substring(0, 110);
        var fileExt = (ext || 'mp4').toLowerCase();
        if (fileExt === 'video') fileExt = 'mp4';
        return base + '.' + fileExt;
    }

    function extractStreamsFromSubInfo(data, userInfo) {
        var streams = [];
        var seenKey = {};

        function addStream(rawUrl, label, isLive) {
            if (!rawUrl || typeof rawUrl !== 'string') return;
            var normalized = normalizeWqxtUrl(rawUrl);
            if (!/^https?:\/\//i.test(normalized)) return;
            var baseNoQuery = normalized.split('?')[0];
            var fileName = baseNoQuery.split('/').pop() || baseNoQuery;
            // 同一个 mp4 文件可能同时出现在 resource.wqxt 和 play.wqxt，按文件名去重
            var dedupKey = (/\.mp4$/i.test(fileName) && fileName.length > 16) ? ('file:' + fileName) : ('url:' + baseNoQuery);
            if (seenKey[dedupKey]) return;
            seenKey[dedupKey] = true;
            var format = detectVideoFormat(normalized);
            streams.push({
                label: label || '视频流',
                format: format,
                rawUrl: normalized,
                url: signVideoUrl(normalized, userInfo),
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

        // 1. 回放主画面（save_playback / playback）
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

        // 2. video_list（type=3 教师主画面, type=4 学生机位）
        var vList = toArray(data.video_list);
        for (var vi = 0; vi < vList.length; vi++) {
            var vItem = vList[vi];
            if (!vItem || typeof vItem !== 'object' || !vItem.preview_url) continue;
            var vType = String(vItem.type || '');
            var vLabel = vType === '3' ? '教师主画面' : (vType === '4' ? '学生机位' : '视频画面');
            addStream(vItem.preview_url, vLabel, false);
        }

        // 3. segment_video_list（教师/学生/PPT 录屏分轨）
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

        // 4. relation_data.path（辅画面）
        if (content.relation_data && content.relation_data.path) {
            addStream(content.relation_data.path, '辅画面', false);
        }

        // 5. content.file_list & playurl（通常为 1080P 合成画面）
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

        // 6. 仅当无回放视频时，提取直播流（M3U8 / FLV）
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

    function extractStreamsFromDom(userInfo) {
        var streams = [];
        var seen = {};
        function pushUrl(raw, label) {
            if (!raw || typeof raw !== 'string') return;
            var u = normalizeWqxtUrl(raw);
            if (!/^https?:\/\//i.test(u)) return;
            var key = u.split('?')[0];
            if (seen[key]) return;
            seen[key] = true;
            var cleanRaw = stripVideoAuthParams(u);
            streams.push({
                label: label || '当前播放视频',
                format: detectVideoFormat(cleanRaw),
                rawUrl: cleanRaw,
                url: signVideoUrl(cleanRaw, userInfo),
                isLive: detectVideoFormat(cleanRaw) === 'M3U8' || detectVideoFormat(cleanRaw) === 'FLV'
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

    async function fetchLessonVideos(cId, sId, includeDomFallback) {
        var userInfo = getPlayAuthUserInfo();
        var result = {
            ok: false,
            msg: '',
            courseTitle: extractCourseName(),
            title: '',
            duration: '',
            streams: [],
            userInfo: userInfo
        };

        function fillFromSubData(d) {
            if (!d || typeof d !== 'object') return false;
            result.courseTitle = d.course_title || result.courseTitle;
            result.title = d.sub_title || result.title;
            result.duration = formatVideoDuration(d.duration) || result.duration;
            result.streams = extractStreamsFromSubInfo(d, userInfo);
            result.ok = result.streams.length > 0;
            if (!result.ok) {
                result.msg = String(d.sub_status) === '5' ? '该课节暂无录播视频' : '未检测到可用视频地址';
            }
            return result.ok;
        }

        // 单节播放页优先直接复用页面已加载的 Vue liveInfo（0 延迟且不触发额外请求）
        if (includeDomFallback) {
            var vueLiveInfo = extractLiveInfoFromVue(sId);
            if (vueLiveInfo && fillFromSubData(vueLiveInfo)) {
                return result;
            }
        }

        try {
            if (cId && sId) {
                var api = '/courseapi/v3/portal-home-setting/get-sub-info?course_id=' + encodeURIComponent(cId) + '&sub_id=' + encodeURIComponent(sId);
                var resp = null;
                for (var attempt = 0; attempt < 3; attempt++) {
                    resp = await fetch(api, { credentials: 'include' });
                    if (resp.ok) break;
                    await sleep(350 * (attempt + 1));
                }
                if (resp && resp.ok) {
                    var json = await resp.json();
                    if (json && json.code === 0 && json.data) {
                        fillFromSubData(json.data);
                    } else if (json && json.msg) {
                        result.msg = json.msg;
                    }
                } else if (resp) {
                    result.msg = '接口返回 HTTP ' + resp.status;
                }
            }
        } catch (e) {
            result.msg = '接口请求失败: ' + e.message;
        }

        if (result.streams.length === 0 && includeDomFallback) {
            var domStreams = extractStreamsFromDom(userInfo);
            if (domStreams.length > 0) {
                result.streams = domStreams;
                result.ok = true;
                result.msg = '';
            }
        }

        return result;
    }

    function resignStreams(streams) {
        var userInfo = getPlayAuthUserInfo();
        for (var i = 0; i < streams.length; i++) {
            if (streams[i].rawUrl) {
                streams[i].url = signVideoUrl(streams[i].rawUrl, userInfo);
            }
        }
        return userInfo;
    }

    function startSingleVideoExtract() {
        var curCourseId = courseId || (new URLSearchParams(window.location.search)).get('course_id');
        var curSubId = subId || (new URLSearchParams(window.location.search)).get('sub_id');

        contentArea.innerHTML =
            '<div style="text-align:center;padding:30px;color:#722ed1;">' +
            '<div style="font-size:32px;margin-bottom:8px;">⏳</div>正在提取视频直链...</div>';
        setFooter(
            '<span style="flex:1;font-size:13px;color:#999;">获取中...</span>' +
            '<button id="wqt-video-back-loading" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">返回</button>'
        );
        document.getElementById('wqt-video-back-loading').onclick = renderSingleTab;

        fetchLessonVideos(curCourseId, curSubId, true).then(function(res) {
            renderSingleVideoResult(res);
        });
    }

    function renderSingleVideoResult(res) {
        if (!res || !res.streams || res.streams.length === 0) {
            contentArea.innerHTML =
                '<div style="text-align:center;padding:36px 20px;color:#ff4d4f;">' +
                '<div style="font-size:36px;margin-bottom:10px;">🎬</div>' +
                '<p style="font-size:15px;margin-bottom:6px;">未获取到视频直链</p>' +
                '<p style="font-size:12px;color:#999;">' + escapeHtml((res && res.msg) || '该课节可能尚未生成回放或暂不可访问') + '</p>' +
                '</div>';
            setFooter(
                '<button id="wqt-video-retry" style="padding:6px 16px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;">重试</button>' +
                '<button id="wqt-video-back" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">返回</button>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 14px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            document.getElementById('wqt-video-retry').onclick = startSingleVideoExtract;
            document.getElementById('wqt-video-back').onclick = renderSingleTab;
            return;
        }

        var titleLine = (res.courseTitle ? res.courseTitle + ' · ' : '') + (res.title || document.title.replace(/[_\-]\s*问渠学堂.*$/, '').trim());
        var cards = '';
        for (var i = 0; i < res.streams.length; i++) {
            var st = res.streams[i];
            var badgeColor = st.isLive ? '#fa8c16' : '#722ed1';
            cards +=
                '<div style="border:1px solid #f0f0f0;border-radius:8px;padding:12px;margin-bottom:10px;background:#fafafa;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;">' +
                '  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '    <span style="padding:2px 8px;border-radius:4px;background:' + badgeColor + ';color:#fff;font-size:12px;font-weight:bold;">' + escapeHtml(st.format) + '</span>' +
                '    <span style="font-weight:bold;color:#333;font-size:14px;">' + escapeHtml(st.label) + '</span>' +
                '  </div>' +
                '  <div style="display:flex;gap:6px;flex-shrink:0;">' +
                '    <button class="wqt-copy-video-btn" data-vidx="' + i + '" style="padding:4px 12px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;font-size:12px;">📋 复制直链</button>' +
                (st.format === 'MP4'
                    ? '<button class="wqt-dl-video-btn" data-vidx="' + i + '" style="padding:4px 12px;cursor:pointer;color:#fff;background:#52c41a;border:none;border-radius:4px;font-size:12px;">⬇️ 直接下载</button>'
                    : '') +
                '    <a href="' + escapeHtml(st.url) + '" target="_blank" rel="noreferrer" style="padding:4px 10px;color:#1890ff;background:#fff;border:1px solid #1890ff;border-radius:4px;font-size:12px;text-decoration:none;">▶️ 打开</a>' +
                '  </div>' +
                '</div>' +
                '<input type="text" readonly class="wqt-video-url-input" data-vidx="' + i + '" value="' + escapeHtml(st.url) + '" ' +
                '  style="width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;color:#555;background:#fff;font-family:Consolas,monospace;" />' +
                '</div>';
        }

        var authTip = res.userInfo
            ? '💡 直链已附带鉴权签名（约 2 小时有效，无需 Cookie），可直接粘贴至 IDM / aria2 / PotPlayer / 浏览器下载或播放。'
            : '⚠️ 未读取到当前用户鉴权信息，若直链提示 500/403 请刷新页面后重试。';

        contentArea.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">' +
            '<span style="font-weight:bold;color:#333;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🎬 ' + escapeHtml(titleLine) + '</span>' +
            (res.duration ? '<span style="font-size:12px;color:#999;white-space:nowrap;">时长 ' + escapeHtml(res.duration) + '</span>' : '') +
            '</div>' +
            cards +
            '<div style="font-size:12px;color:#888;line-height:1.6;padding:4px 2px;">' + authTip + '</div>';

        setFooter(
            '<span id="wqt-video-footer-msg" style="flex:1;font-size:13px;color:#52c41a;">✅ 共提取 ' + res.streams.length + ' 条视频直链</span>' +
            '<button id="wqt-video-refresh" style="padding:6px 12px;cursor:pointer;color:#722ed1;background:#fff;border:1px solid #722ed1;border-radius:4px;font-size:13px;">🔄 刷新签名</button>' +
            '<button id="wqt-video-back" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;">← 返回</button>' +
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 14px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;">关闭</button>'
        );

        var copyBtns = contentArea.querySelectorAll('.wqt-copy-video-btn');
        for (var ci = 0; ci < copyBtns.length; ci++) {
            copyBtns[ci].onclick = function() {
                var btn = this;
                var idx = parseInt(btn.getAttribute('data-vidx'), 10);
                var st = res.streams[idx];
                if (!st) return;
                copyTextToClipboard(st.url).then(function(ok) {
                    btn.textContent = ok ? '✅ 已复制' : '⚠️ 请手动复制';
                    setTimeout(function() { btn.textContent = '📋 复制直链'; }, 1800);
                });
            };
        }

        var dlBtns = contentArea.querySelectorAll('.wqt-dl-video-btn');
        for (var di = 0; di < dlBtns.length; di++) {
            dlBtns[di].onclick = function() {
                var idx = parseInt(this.getAttribute('data-vidx'), 10);
                var st = res.streams[idx];
                if (!st) return;
                var fname = makeVideoFilename(res.courseTitle, res.title, st.label, st.format, res.streams.length);
                downloadUrlDirect(st.url, fname);
                var msgEl = document.getElementById('wqt-video-footer-msg');
                if (msgEl) msgEl.textContent = '⬇️ 已发起下载: ' + fname;
            };
        }

        var urlInputs = contentArea.querySelectorAll('.wqt-video-url-input');
        for (var uiIdx = 0; uiIdx < urlInputs.length; uiIdx++) {
            urlInputs[uiIdx].onclick = function() { this.select(); };
        }

        document.getElementById('wqt-video-refresh').onclick = function() {
            res.userInfo = resignStreams(res.streams);
            renderSingleVideoResult(res);
            var msgEl = document.getElementById('wqt-video-footer-msg');
            if (msgEl) msgEl.textContent = '✅ 已刷新直链签名（新 2 小时有效期）';
        };
        document.getElementById('wqt-video-back').onclick = renderSingleTab;
    }

    async function batchExportVideos(lessonItems) {
        var selected = getSelectedLessons(lessonItems);
        if (selected.length === 0) { alert('请至少选择一节课。'); return; }

        var valid = selected.filter(function(s) { return s.item.id; });
        if (valid.length === 0) { alert('所选课节缺少 ID，无法提取视频直链。'); return; }

        disableBatchButtons();
        window.__wqt_batch_active = true;

        var tasks = valid.map(function(s) {
            return async function() {
                updateBatchStatus(s.idx, '🔄 提取视频...', '#722ed1');
                var label = s.item.sub_title || ('课节 #' + s.item.id);
                var vRes = await fetchLessonVideos(courseId, s.item.id, false);
                var count = vRes.streams ? vRes.streams.length : 0;
                if (count > 0) {
                    var hasMp4 = vRes.streams.some(function(x) { return x.format === 'MP4'; });
                    updateBatchStatus(s.idx, (hasMp4 ? '✅ ' : '📡 ') + count + ' 条直链', hasMp4 ? '#52c41a' : '#fa8c16');
                } else {
                    updateBatchStatus(s.idx, '⚠️ ' + (vRes.msg || '无视频'), '#ff7875');
                }
                return {
                    subId: s.item.id,
                    label: label,
                    teacher: s.item.lecturer_name || '',
                    duration: vRes.duration || '',
                    courseTitle: vRes.courseTitle || extractCourseName(),
                    streams: vRes.streams || [],
                    msg: vRes.msg || ''
                };
            };
        });

        var results = await runParallel(tasks, 1, function(done, total) {
            setFooter('<span style="flex:1;font-size:13px;color:#722ed1;">⏳ 正在提取视频直链: ' + done + '/' + total + ' 节</span>');
        });

        window.__wqt_batch_active = false;
        var courseTitle = (document.title || '问渠学堂课程').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        renderBatchVideoResults(results, courseTitle, lessonItems);
    }

    function renderBatchVideoResults(results, courseTitle, lessonItems) {
        var validResults = (results || []).filter(function(r) { return r && r.streams && r.streams.length > 0; });
        var totalStreams = 0;
        for (var i = 0; i < validResults.length; i++) totalStreams += validResults[i].streams.length;

        if (validResults.length === 0) {
            contentArea.innerHTML =
                '<div style="text-align:center;padding:36px 20px;color:#ff4d4f;">' +
                '<div style="font-size:36px;margin-bottom:10px;">🎬</div>' +
                '<p style="font-size:15px;margin-bottom:6px;">所选课节均未提取到可用视频直链</p>' +
                '<p style="font-size:12px;color:#999;">请确认课节已结束并生成回放，或刷新页面后重试</p></div>';
            setFooter(
                '<button id="wqt-bv-back" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">← 返回列表</button>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 14px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            document.getElementById('wqt-bv-back').onclick = function() { renderLessonList(lessonItems); };
            return;
        }

        var rowsHtml = '';
        for (var ri = 0; ri < validResults.length; ri++) {
            var item = validResults[ri];
            var streamLines = '';
            for (var si = 0; si < item.streams.length; si++) {
                var st = item.streams[si];
                var badgeBg = st.isLive ? '#fa8c16' : '#722ed1';
                streamLines +=
                    '<div style="display:flex;align-items:center;gap:6px;margin-top:6px;">' +
                    '<span style="padding:1px 6px;border-radius:3px;background:' + badgeBg + ';color:#fff;font-size:11px;white-space:nowrap;">' + escapeHtml(st.format) + '</span>' +
                    '<span style="font-size:12px;color:#666;white-space:nowrap;">' + escapeHtml(st.label) + '</span>' +
                    '<input type="text" readonly class="wqt-bv-input" value="' + escapeHtml(st.url) + '" ' +
                    '  style="flex:1;min-width:0;padding:4px 6px;border:1px solid #e8e8e8;border-radius:4px;font-size:11px;color:#555;background:#fff;font-family:Consolas,monospace;" />' +
                    '<button class="wqt-bv-copy" data-ri="' + ri + '" data-si="' + si + '" style="padding:3px 8px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;font-size:11px;white-space:nowrap;">复制</button>' +
                    (st.format === 'MP4'
                        ? '<button class="wqt-bv-dl" data-ri="' + ri + '" data-si="' + si + '" style="padding:3px 8px;cursor:pointer;color:#fff;background:#52c41a;border:none;border-radius:4px;font-size:11px;white-space:nowrap;">下载</button>'
                        : '') +
                    '</div>';
            }
            rowsHtml +=
                '<div style="padding:10px 12px;border-bottom:1px solid #f0f0f0;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                '  <span style="font-weight:bold;color:#333;font-size:13px;">' + escapeHtml(item.label) +
                (item.teacher ? ' <span style="font-weight:normal;color:#999;">— ' + escapeHtml(item.teacher) + '</span>' : '') + '</span>' +
                (item.duration ? '<span style="font-size:11px;color:#999;white-space:nowrap;">' + escapeHtml(item.duration) + '</span>' : '') +
                '</div>' +
                streamLines +
                '</div>';
        }

        contentArea.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<span style="font-weight:bold;color:#333;">🎬 已提取 ' + validResults.length + ' 节课（共 ' + totalStreams + ' 条直链）</span>' +
            '<span style="font-size:11px;color:#999;">已签名，约 2 小时有效</span>' +
            '</div>' +
            '<div style="max-height:310px;overflow-y:auto;border:1px solid #f0f0f0;border-radius:6px;background:#fff;">' +
            rowsHtml +
            '</div>' +
            '<div style="margin-top:8px;font-size:12px;color:#888;">💡 「复制全部」可直接粘贴至 IDM 批量下载；「导出 aria2」可用 <code>aria2c -i 文件名.txt</code> 按课节名批量下载。</div>';

        setFooter(
            '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;">' +
            '<button id="wqt-bv-back" style="padding:5px 10px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;">← 返回列表</button>' +
            '<button id="wqt-bv-refresh" style="padding:5px 10px;cursor:pointer;color:#722ed1;background:#fff;border:1px solid #722ed1;border-radius:4px;font-size:12px;">🔄 刷新签名</button>' +
            '<span style="flex:1;"></span>' +
            '<button id="wqt-bv-copy-all" style="padding:6px 12px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;font-size:13px;font-weight:bold;">📋 复制全部</button>' +
            '<button id="wqt-bv-export-txt" style="padding:6px 12px;cursor:pointer;color:#fff;background:#1890ff;border:none;border-radius:4px;font-size:13px;">📄 导出TXT</button>' +
            '<button id="wqt-bv-export-aria2" style="padding:6px 12px;cursor:pointer;color:#fff;background:#52c41a;border:none;border-radius:4px;font-size:13px;">📦 导出aria2</button>' +
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 10px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;">关闭</button>' +
            '</div>'
        );

        var inputs = contentArea.querySelectorAll('.wqt-bv-input');
        for (var ii = 0; ii < inputs.length; ii++) {
            inputs[ii].onclick = function() { this.select(); };
        }

        var copyBtns = contentArea.querySelectorAll('.wqt-bv-copy');
        for (var cb = 0; cb < copyBtns.length; cb++) {
            copyBtns[cb].onclick = function() {
                var btn = this;
                var ri = parseInt(btn.getAttribute('data-ri'), 10);
                var si = parseInt(btn.getAttribute('data-si'), 10);
                var st = validResults[ri] && validResults[ri].streams[si];
                if (!st) return;
                copyTextToClipboard(st.url).then(function(ok) {
                    btn.textContent = ok ? '已复制' : '失败';
                    setTimeout(function() { btn.textContent = '复制'; }, 1500);
                });
            };
        }

        var dlBtns = contentArea.querySelectorAll('.wqt-bv-dl');
        for (var db = 0; db < dlBtns.length; db++) {
            dlBtns[db].onclick = function() {
                var ri = parseInt(this.getAttribute('data-ri'), 10);
                var si = parseInt(this.getAttribute('data-si'), 10);
                var item = validResults[ri];
                var st = item && item.streams[si];
                if (!st) return;
                var fname = makeVideoFilename(courseTitle, item.label, st.label, st.format, item.streams.length);
                downloadUrlDirect(st.url, fname);
            };
        }

        document.getElementById('wqt-bv-copy-all').onclick = function() {
            var btn = this;
            var lines = validResults.map(function(r) { return r.streams[0].url; });
            copyTextToClipboard(lines.join('\n')).then(function(ok) {
                btn.textContent = ok ? '✅ 已复制 ' + lines.length + ' 条' : '⚠️ 复制失败';
                setTimeout(function() { btn.textContent = '📋 复制全部'; }, 2000);
            });
        };

        document.getElementById('wqt-bv-export-txt').onclick = function() {
            var lines = ['# ' + courseTitle + ' — 视频直链列表（导出时间: ' + new Date().toLocaleString() + '）', ''];
            for (var k = 0; k < validResults.length; k++) {
                var it = validResults[k];
                lines.push('【' + it.label + (it.teacher ? ' — ' + it.teacher : '') + (it.duration ? ' (' + it.duration + ')' : '') + '】');
                for (var s = 0; s < it.streams.length; s++) {
                    lines.push('  [' + it.streams[s].format + ' / ' + it.streams[s].label + '] ' + it.streams[s].url);
                }
                lines.push('');
            }
            var safeName = courseTitle.replace(/[\\/:*?"<>|]/g, '_').substring(0, 80) + '_视频直链.txt';
            var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
            triggerDownload(blob, safeName);
        };

        document.getElementById('wqt-bv-export-aria2').onclick = function() {
            var lines = [];
            for (var k = 0; k < validResults.length; k++) {
                var it = validResults[k];
                var primary = it.streams[0];
                if (!primary) continue;
                var fname = makeVideoFilename(courseTitle, it.label, primary.label, primary.format, 1);
                lines.push(primary.url);
                lines.push('  out=' + fname);
            }
            var safeName = courseTitle.replace(/[\\/:*?"<>|]/g, '_').substring(0, 80) + '_aria2.txt';
            var blob = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
            triggerDownload(blob, safeName);
        };

        document.getElementById('wqt-bv-refresh').onclick = function() {
            for (var k = 0; k < validResults.length; k++) {
                resignStreams(validResults[k].streams);
            }
            renderBatchVideoResults(validResults, courseTitle, lessonItems);
        };

        document.getElementById('wqt-bv-back').onclick = function() {
            renderLessonList(lessonItems);
        };
    }

    function sleep(ms) { return new Promise(function(r) { setTimeout(r, ms); }); }

    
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
        var notes = { summary: {}, voice: '', words: '' };
        var tabs = doc.querySelectorAll('.side_tab .tab_span');

        for (var i = 0; i < tabs.length; i++) {
            var name = tabs[i].textContent.trim();
            var li = tabs[i].closest('li');
            if (!li) continue;

            
            try {
                var evt = new MouseEvent('click', { bubbles: true, cancelable: true, view: win });
                li.dispatchEvent(evt);
            } catch(e) {}
            await sleep(2000);

            var wrap = doc.querySelector('.component_wrap');
            if (!wrap) continue;

            
            function getVisibleContent() {
                var children = wrap.children;
                for (var c = 0; c < children.length; c++) {
                    var child = children[c];
                    var style = child.style.display;
                    var computed = win.getComputedStyle(child).display;
                    if (style !== 'none' && computed !== 'none') return child;
                }
                
                for (var c2 = 0; c2 < children.length; c2++) {
                    if (children[c2].textContent.trim().length > 10) return children[c2];
                }
                return wrap;
            }

            if (name === '智能摘要') {
                
                var subTabs = wrap.querySelectorAll('.title-list span');
                var subNames = ['内容摘要','内容关键字','段落总结','重点回顾'];
                var subKeys  = ['contentSummary','keywords','paragraphSummary','keyReview'];

                for (var s = 0; s < subTabs.length; s++) {
                    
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
                    } catch(e) {}
                    await sleep(1000);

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

        return notes;
    }

    
    function formatNotesAsMarkdown(notes, title) {
        var md = '# ' + (title || '课堂笔记') + '\n\n';

        
        var hasSummary = notes.summary.contentSummary || notes.summary.keywords ||
                         notes.summary.paragraphSummary || notes.summary.keyReview;
        if (hasSummary) {
            md += '## 📝 智能摘要\n\n';
            if (notes.summary.contentSummary) {
                md += '### 内容摘要\n\n' + notes.summary.contentSummary + '\n\n';
            }
            if (notes.summary.keywords) {
                md += '### 内容关键字\n\n' + notes.summary.keywords + '\n\n';
            }
            if (notes.summary.paragraphSummary) {
                md += '### 段落总结\n\n' + notes.summary.paragraphSummary + '\n\n';
            }
            if (notes.summary.keyReview) {
                md += '### 重点回顾\n\n' + notes.summary.keyReview + '\n\n';
            }
        }

        
        if (notes.voice) {
            md += '## 🎤 语音识别\n\n' + notes.voice + '\n\n';
        }

        
        if (notes.words) {
            md += '## ☁️ 热词云\n\n' + notes.words + '\n\n';
        }

        return md;
    }

    
    async function extractAndSaveNotes(doc, win, filename) {
        setFooter(
            '<span style="flex:1;font-size:13px;color:#faad14;">⏳ 正在提取课堂笔记...</span>' +
            '<span style="font-size:12px;color:#999;">请稍候</span>'
        );

        var notes = await extractNotesFromPage(doc || document, win || window);
        var pageTitle = (doc || document).title.replace(/回放\s*/g, '').replace(/[_\-]\s*问渠学堂.*$/, '').trim() || '课堂笔记';
        var md = formatNotesAsMarkdown(notes, pageTitle);

        
        var safeName = makePdfFilename().replace(/\.pdf$/, '') + '_笔记';
        var blob = new Blob(['﻿' + md], { type: 'text/markdown;charset=utf-8' });
        triggerDownload(blob, safeName + '.md');

        setFooter(
            '<span style="flex:1;font-size:13px;color:#52c41a;">✅ 笔记已导出: ' + escapeHtml(safeName) + '.md</span>'
        );
    }

    
    function loadLessonInIframeForNotes(url) {
        return new Promise(function(resolve) {
            var iframe = document.createElement('iframe');
            iframe.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;border:none;visibility:hidden;';
            iframe.src = url;

            var resolved = false;
            var hardTimeout = setTimeout(function() {
                if (!resolved) { resolved = true; resolve({ notes: null }); try { iframe.remove(); } catch(e) {} }
            }, 45000);

            iframe.onload = async function() {
                clearTimeout(hardTimeout);
                if (resolved) return;
                try {
                    var doc = iframe.contentDocument || iframe.contentWindow.document;
                    if (!doc || !doc.body || doc.body.innerHTML.trim().length < 100) {
                        resolved = true; resolve({ notes: null });
                        try { iframe.remove(); } catch(e) {}
                        return;
                    }
                    
                    await sleep(5000);
                    if (resolved) return;
                    var notes = await extractNotesFromPage(doc, iframe.contentWindow);
                    resolved = true;
                    resolve({ notes: notes });
                } catch(e) {
                    resolved = true; resolve({ notes: null });
                }
                try { iframe.remove(); } catch(e) {}
            };

            iframe.onerror = function() {
                clearTimeout(hardTimeout);
                if (!resolved) { resolved = true; resolve({ notes: null }); }
            };

            document.body.appendChild(iframe);
        });
    }

    
    
    

    var cachedLessonItems = null;  

    function fetchCourseFromApi() {
        var student = '';
        try {
            var storageKeys = ['account', 'username', 'user', 'loginName', 'student', 'userName', 'login_name'];
            for (var sk = 0; sk < storageKeys.length; sk++) {
                var v = localStorage.getItem(storageKeys[sk]);
                if (v) { student = v; break; }
            }
            if (!student) {
                for (var sk2 = 0; sk2 < storageKeys.length; sk2++) {
                    var v2 = sessionStorage.getItem(storageKeys[sk2]);
                    if (v2) { student = v2; break; }
                }
            }
        } catch(e) {}

        var apiBase = (window.CONFIG && window.CONFIG.YJAPI) || 'https://yjapi.wqxt.cdut.edu.cn';
        var query = '?course_id=' + courseId + '&sub_type=';
        if (student) query += '&student=' + encodeURIComponent(student);

        var urls = [
            apiBase + '/courseapi/v3/multi-search/get-course-detail' + query,
            'https://yjapi.wqxt.cdut.edu.cn/courseapi/v3/multi-search/get-course-detail' + query
        ];

        return (async function() {
            for (var u = 0; u < urls.length; u++) {
                try {
                    var result = await new Promise(function(resolve) {
                        var xhr = new XMLHttpRequest();
                        xhr.open('GET', urls[u], true);
                        xhr.withCredentials = true;
                        xhr.timeout = 8000;
                        xhr.onload = function() {
                            if (xhr.status >= 200 && xhr.status < 300) {
                                try { resolve(JSON.parse(xhr.responseText)); } catch(e) { resolve(null); }
                            } else { resolve(null); }
                        };
                        xhr.onerror = function() { resolve(null); };
                        xhr.ontimeout = function() { resolve(null); };
                        xhr.send();
                    });
                    if (result && result.code === 0 && result.data) {
                        var payload = result.data;
                        
                        function flattenSubs(obj, out) {
                            if (!obj || typeof obj !== 'object') return;
                            if (Array.isArray(obj)) {
                                for (var i = 0; i < obj.length; i++) {
                                    if (obj[i] && typeof obj[i] === 'object') {
                                        
                                        if (obj[i].id && obj[i].sub_title) {
                                            out.push(obj[i]);
                                        } else {
                                            flattenSubs(obj[i], out);
                                        }
                                    }
                                }
                            } else {
                                for (var k in obj) {
                                    if (obj.hasOwnProperty(k)) flattenSubs(obj[k], out);
                                }
                            }
                        }

                        var flat = [];
                        var source = (payload.auto_chapter && payload.origin_sub_list)
                            ? payload.origin_sub_list : payload.sub_list;
                        if (source) flattenSubs(source, flat);

                        
                        var seen = {};
                        var result2 = [];
                        for (var fi = 0; fi < flat.length; fi++) {
                            var e = flat[fi];
                            if (!e.id) continue;
                            if (e.type === 'chapter') continue;
                            if (seen[e.id]) continue;
                            seen[e.id] = true;
                            result2.push(e);
                        }
                        if (result2.length > 0) return result2;
                    }
                } catch(e) {}
            }
            return null;
        })();
    }

    function extractFromVueState() {
        function flattenLiveObj(obj) {
            var items = [];
            function walk(val) {
                if (Array.isArray(val)) {
                    for (var i = 0; i < val.length; i++) {
                        if (val[i] && typeof val[i] === 'object' && val[i].type !== 'chapter') {
                            items.push(val[i]);
                        }
                    }
                } else if (typeof val === 'object' && val !== null) {
                    var keys = Object.keys(val);
                    for (var j = 0; j < keys.length; j++) { walk(val[keys[j]]); }
                }
            }
            walk(obj);
            return items.length > 0 ? items : null;
        }

        var globalKeys = Object.keys(window).filter(function(k) {
            return !k.startsWith('_') && !k.startsWith('on') && typeof window[k] === 'object' && window[k] !== null;
        });
        for (var g = 0; g < globalKeys.length; g++) {
            try {
                var val = window[globalKeys[g]];
                if (!val) continue;
                if (val.state && typeof val.commit === 'function') {
                    var st = val.state;
                    if (st.subList && Array.isArray(st.subList)) {
                        return st.subList.filter(function(e) { return e.type !== 'chapter'; });
                    }
                    if (st.courseLiveObj) { return flattenLiveObj(st.courseLiveObj); }
                    var stateKeys = Object.keys(st);
                    for (var sk = 0; sk < stateKeys.length; sk++) {
                        var sv = st[stateKeys[sk]];
                        if (sv && sv.subList && Array.isArray(sv.subList)) {
                            return sv.subList.filter(function(e) { return e.type !== 'chapter'; });
                        }
                        if (sv && sv.courseLiveObj) { return flattenLiveObj(sv.courseLiveObj); }
                    }
                }
                if (val.subList && Array.isArray(val.subList) && val.subList.length > 0) {
                    return val.subList.filter(function(e) { return e.type !== 'chapter'; });
                }
                if (val.courseLiveObj && typeof val.courseLiveObj === 'object') {
                    return flattenLiveObj(val.courseLiveObj);
                }
            } catch(e) {}
        }

        
        function searchVm(vm) {
            if (!vm || typeof vm !== 'object') return null;
            if (vm.subList && Array.isArray(vm.subList) && vm.subList.length > 0) {
                return vm.subList.filter(function(e) { return e.type !== 'chapter'; });
            }
            if (vm.courseLiveObj && typeof vm.courseLiveObj === 'object') {
                var items = flattenLiveObj(vm.courseLiveObj);
                if (items) return items;
            }
            if (vm.$children && vm.$children.length > 0) {
                for (var k = 0; k < vm.$children.length; k++) {
                    var result = searchVm(vm.$children[k]);
                    if (result) return result;
                }
            }
            return null;
        }

        var allEls = document.querySelectorAll('*');
        for (var i2 = 0; i2 < allEls.length; i2++) {
            var el = allEls[i2];
            if (el.__vue__) {
                var r = searchVm(el.__vue__);
                if (r) return r;
            }
            if (el._vnode && el._vnode.component) {
                var r2 = searchVm(el._vnode.component);
                if (r2) return r2;
            }
        }
        return null;
    }

    function extractFromDom() {
        var lessons = [];
        var replaySpans = document.querySelectorAll('.colorStatus');
        for (var i = 0; i < replaySpans.length; i++) {
            var span = replaySpans[i];
            if (span.textContent.trim() !== '回放') continue;
            var row = span.closest('p') || span.parentElement;
            if (!row) continue;
            var spans = row.querySelectorAll('span');
            var dateText = '', teacherText = '', roomText = '';
            for (var j = 0; j < spans.length; j++) {
                var txt = spans[j].textContent.trim();
                if (/\d{4}-\d{2}-\d{2}第\d+-\d+节/.test(txt)) { dateText = txt; }
                else if (txt && !txt.match(/智播|回放|上次学到|^\d{2}:\d{2}:\d{2}$/)) {
                    if (!teacherText && txt.length <= 4) { teacherText = txt; }
                    else if (txt.indexOf('主校区') !== -1 || txt.indexOf('教') !== -1) { roomText = txt; }
                }
            }
            if (dateText) {
                lessons.push({
                    id: null, sub_title: dateText, lecturer_name: teacherText,
                    room_name: roomText, sub_status: 6, type: 'course_live', _domOnly: true
                });
            }
        }
        if (lessons.length > 0) {
            var vueItems = extractFromVueState();
            if (vueItems && vueItems.length === lessons.length) {
                for (var k = 0; k < lessons.length; k++) {
                    if (vueItems[k]) {
                        lessons[k].id = vueItems[k].id;
                        lessons[k].type = vueItems[k].type || 'course_live';
                        lessons[k]._domOnly = false;
                    }
                }
            }
        }
        return lessons.length > 0 ? lessons : null;
    }

    function getLessonUrl(item) {
        var subId = item.id;
        var params = 'course_id=' + courseId + '&sub_id=' + subId + '&tenant_code=' + tenantCode;
        var type = item.type || 'course_live';
        if (type === 'video') return '/videoroom?' + params;
        return '/livingroom?' + params;
    }

    
    function diagnoseIframe(iframe) {
        try {
            var doc = iframe.contentDocument || iframe.contentWindow.document;
            if (!doc) return { ok: false, reason: 'blocked', doc: null, detail: 'contentDocument 为 null，可能被 X-Frame-Options 或 CSP 拦截' };
            var body = doc.body;
            if (!body || body.innerHTML.trim().length < 100) {
                return { ok: false, reason: 'loaded', doc: doc, detail: '页面内容极少，可能为空白页或重定向' };
            }
            return { ok: true, reason: 'loaded', doc: doc, detail: '页面已加载' };
        } catch(e) {
            return { ok: false, reason: 'cross-origin', doc: null, detail: '跨域错误: ' + e.message };
        }
    }

    function extractPptFromDoc(doc, win, alreadyTriedClick) {
        var imgs = doc.querySelectorAll('img[data-src*="/ppt/"]');
        var urlSet = {};
        for (var i = 0; i < imgs.length; i++) {
            var src = normalizeWqxtUrl(imgs[i].getAttribute('data-src'));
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
                    } catch(e) {}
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

    function loadLessonInIframe(url) {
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
                try { iframe.remove(); } catch(e) {}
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

                var attempts = 0;
                function pollForPpt() {
                    if (resolved || !window.__wqt_batch_active) {
                        clearTimeout(renderTimeout);
                        if (!resolved) done([], '用户取消');
                        return;
                    }
                    attempts++;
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
                        var bodyLen = diag.doc.body ? diag.doc.body.innerHTML.length : 0;
                        var hasApp = diag.doc.querySelector('#app') || diag.doc.querySelector('[data-v-]');
                        var hasVideo = diag.doc.querySelector('video') || diag.doc.querySelector('.cmcPlayer_container');
                        lastStatus = '未找到PPT(页面' + bodyLen + 'B, ' +
                            (hasApp ? '有Vue' : '无Vue') + ', ' +
                            (hasVideo ? '有播放器' : '无播放器') + ')';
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
        for (var i = 0; i < validLessons.length; i++) { totalSlides += validLessons[i].pptUrls.length; }

        var html = '<!DOCTYPE html><html><head>' +
            '<meta charset="UTF-8">' +
            '<title>' + escapeHtml(courseTitle) + ' - 全部课件 (' + validLessons.length + '节课, ' + totalSlides + '页)</title>' +
            '<style>' +
            '@page { size: 256mm 144mm; margin: 0; }' +
            '@media print { body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }' +
            '  .lesson-header { display: none !important; } #wqt-print-btn { display: none !important; }' +
            '  .lesson-section { page-break-after: always; } .lesson-section:last-child { page-break-after: auto; } }' +
            'body { margin: 0; padding: 0; background: #2b2b2b; font-family: "Microsoft YaHei", "PingFang SC", sans-serif; }' +
            '.lesson-section { margin-bottom: 0; }' +
            '.lesson-header { background: #1890ff; color: #fff; padding: 12px 24px; font-size: 16px; font-weight: bold;' +
            '  display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 10; }' +
            '.ppt-page { width: 100vw; height: 100vh; display: flex; justify-content: center; align-items: center;' +
            '  margin: 0; padding: 0; background: #000; }' +
            '.ppt-page img { width: 100%; height: 100%; object-fit: contain; display: block; }' +
            '#wqt-print-btn { position: fixed; top: 20px; right: 30px; z-index: 99999; padding: 10px 24px; font-size: 15px;' +
            '  color: #fff; background: #1890ff; border: none; border-radius: 4px; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.15); }' +
            '#wqt-print-btn:hover { background: #40a9ff; }' +
            '</style></head><body>' +
            '<button id="wqt-print-btn" onclick="window.print()">调用系统打印 (' + totalSlides + ' 页 / ' + validLessons.length + ' 节课)</button>';

        for (var li = 0; li < validLessons.length; li++) {
            var lesson = validLessons[li];
            html += '<div class="lesson-section">' +
                '<div class="lesson-header"><span>' + escapeHtml(lesson.label) + '</span>' +
                '<span style="font-weight:normal;font-size:14px;">共 ' + lesson.pptUrls.length + ' 页</span></div>';
            for (var si = 0; si < lesson.pptUrls.length; si++) {
                html += '<div class="ppt-page"><img src="' + escapeHtml(lesson.pptUrls[si]) + '" /></div>';
            }
            html += '</div>';
        }
        html += '</body></html>';

        printWindow.document.write(html);
        printWindow.document.close();
    }

    
    function renderBatchTab() {
        if (!isCoursePage) {
            
            contentArea.innerHTML =
                '<div style="text-align:center;padding:40px 20px;color:#999;">' +
                '<div style="font-size:48px;margin-bottom:16px;">📦</div>' +
                '<p style="font-size:16px;margin-bottom:8px;">批量下载需要在<strong>课程目录页</strong>使用</p>' +
                '<p style="font-size:13px;">当前页面: ' + escapeHtml(pageUrl) + '</p>' +
                '<p style="font-size:13px;">请导航至问渠学堂的课程详情页后重试</p>' +
                (isLessonPage && courseId ?
                    '<a href="/coursedetail?course_id=' + courseId + '&tenant_code=' + tenantCode +
                    '" style="display:inline-block;margin-top:12px;padding:8px 20px;background:#1890ff;' +
                    'color:#fff;text-decoration:none;border-radius:6px;">前往课程目录页</a>' : '') +
                '</div>';
            setFooter('<button onclick="document.getElementById(\'wqt-close-btn\').click()" ' +
                'style="padding:6px 20px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            return;
        }

        
        contentArea.innerHTML =
            '<div style="text-align:center;padding:30px;color:#1890ff;">' +
            '<div style="font-size:32px;margin-bottom:8px;">⏳</div>正在加载课程...</div>';
        setFooter('');

        
        loadBatchLessons();
    }

    async function loadBatchLessons() {
        
        contentArea.innerHTML =
            '<div style="text-align:center;padding:30px;color:#1890ff;">⏳ 正在获取课程...</div>';

        var lessonItems = await fetchCourseFromApi();

        if (!lessonItems || lessonItems.length === 0) {
            contentArea.innerHTML =
                '<div style="text-align:center;padding:30px;color:#faad14;">⏳ 正在读取页面数据...</div>';
            lessonItems = extractFromVueState();
        }

        if (!lessonItems || lessonItems.length === 0) {
            contentArea.innerHTML =
                '<div style="text-align:center;padding:30px;color:#faad14;">⏳ 正在读取课程信息...</div>';
            lessonItems = extractFromDom();
        }

        if (!lessonItems || lessonItems.length === 0) {
            contentArea.innerHTML =
                '<div style="text-align:center;padding:40px 20px;color:#ff4d4f;">' +
                '<div style="font-size:32px;margin-bottom:8px;">❌</div>未获取到课程数据<br>' +
                '<span style="font-size:13px;color:#999;">请确认当前是课程详情页（URL 含 coursedetail），刷新后重试</span></div>';
            setFooter('<button id="wqt-batch-retry" style="padding:6px 20px;cursor:pointer;color:#fff;' +
                'background:#1890ff;border:none;border-radius:4px;">重试</button>' +
                '<button id="wqt-batch-close" style="padding:6px 20px;cursor:pointer;color:#666;' +
                'background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            document.getElementById('wqt-batch-retry').onclick = loadBatchLessons;
            document.getElementById('wqt-batch-close').onclick = closePopup;
            return;
        }

        cachedLessonItems = lessonItems;  

        
        renderLessonList(lessonItems);
    }

    function renderLessonList(lessonItems) {
        var hasIdCount = 0;
        var noIdCount = 0;
        for (var i = 0; i < lessonItems.length; i++) {
            if (lessonItems[i].id) hasIdCount++; else noIdCount++;
        }

        var rows = '';
        for (var r = 0; r < lessonItems.length; r++) {
            var item = lessonItems[r];
            var title = item.sub_title || ('课节 #' + item.id);
            var teacher = item.lecturer_name || '';
            var room = item.room_name || '';
            var subIdDisplay = item.id ? (' [ID:' + item.id + ']') : ' <span style="color:#ff7875;">[缺ID]</span>';

            rows +=
                '<tr style="border-bottom:1px solid #f5f5f5;">' +
                '<td style="padding:6px 8px;"><input type="checkbox" class="wqt-lesson-chk" checked data-index="' + r + '"' +
                (!item.id ? ' disabled title="缺少 sub_id，无法下载"' : '') + '></td>' +
                '<td style="padding:6px 8px;">' + escapeHtml(title) + '<span style="color:#aaa;font-size:11px;">' + subIdDisplay + '</span></td>' +
                '<td style="padding:6px 8px;">' + escapeHtml(teacher) + '</td>' +
                '<td style="padding:6px 8px;font-size:12px;color:#999;">' + escapeHtml(room) + '</td>' +
                '<td style="padding:6px 8px;" class="wqt-status-cell">⏳ 待处理</td>' +
                '</tr>';
        }

        var infoNote = '';
        if (noIdCount > 0) {
            infoNote = '<div style="font-size:12px;color:#faad14;margin-bottom:8px;">⚠️ 有 ' + noIdCount +
                ' 节课无法下载（缺少必要信息）</div>';
        }

        contentArea.innerHTML =
            '<div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">' +
            '<span style="font-weight:bold;">📚 共 ' + lessonItems.length + ' 节课</span>' +
            '<label style="font-size:13px;cursor:pointer;color:#1890ff;">' +
            '<input type="checkbox" id="wqt-select-all" checked style="margin-right:4px;">全选</label>' +
            '</div>' +
            infoNote +
            '<div style="max-height:300px;overflow-y:auto;border:1px solid #f0f0f0;border-radius:6px;">' +
            '<table style="width:100%;border-collapse:collapse;text-align:left;font-size:13px;">' +
            '<thead><tr style="background:#fafafa;position:sticky;top:0;">' +
            '<th style="padding:6px 8px;width:36px;"></th>' +
            '<th style="padding:6px 8px;">课节</th>' +
            '<th style="padding:6px 8px;">教师</th>' +
            '<th style="padding:6px 8px;">教室</th>' +
            '<th style="padding:6px 8px;width:140px;">状态</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table></div>';

        
        var downloadableCount = hasIdCount;
        setFooter(
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;width:100%;">' +
            '<span style="font-size:13px;color:#999;">可选: ' + downloadableCount + ' 节</span>' +
            '<select id="wqt-merge-mode" style="padding:4px 6px;border:1px solid #d9d9d9;border-radius:4px;' +
            'font-size:12px;color:#666;background:#fff;cursor:pointer;">' +
            '<option value="merge">合并PDF</option>' +
            '<option value="separate">分开PDF</option>' +
            '</select>' +
            '<span style="flex:1;"></span>' +
            '<button id="wqt-toggle-all" style="padding:5px 12px;cursor:pointer;color:#666;' +
            'background:#fff;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;">反选</button>' +
            '<button id="wqt-batch-ppt" style="padding:7px 14px;cursor:pointer;color:#fff;' +
            'background:#1890ff;border:none;border-radius:4px;font-size:13px;font-weight:bold;">📄 导出PPT</button>' +
            '<button id="wqt-batch-video-btn" style="padding:7px 14px;cursor:pointer;color:#fff;' +
            'background:#722ed1;border:none;border-radius:4px;font-size:13px;font-weight:bold;">🎬 视频直链</button>' +
            '<button id="wqt-batch-notes-btn" style="padding:7px 14px;cursor:pointer;color:#fff;' +
            'background:#fa8c16;border:none;border-radius:4px;font-size:13px;font-weight:bold;">📝 导出笔记</button>' +
            '<button id="wqt-cancel-batch" style="padding:5px 12px;cursor:pointer;color:#666;' +
            'background:#fff;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;">关闭</button>' +
            '</div>'
        );

        
        var selectAllCb = document.getElementById('wqt-select-all');
        var checkboxes = document.querySelectorAll('.wqt-lesson-chk');

        selectAllCb.onchange = function() {
            for (var i = 0; i < checkboxes.length; i++) {
                if (!checkboxes[i].disabled) checkboxes[i].checked = selectAllCb.checked;
            }
        };

        document.getElementById('wqt-toggle-all').onclick = function() {
            var allChecked = true;
            for (var i = 0; i < checkboxes.length; i++) {
                if (!checkboxes[i].disabled && !checkboxes[i].checked) { allChecked = false; break; }
            }
            for (var i = 0; i < checkboxes.length; i++) {
                if (!checkboxes[i].disabled) checkboxes[i].checked = !allChecked;
            }
            selectAllCb.checked = !allChecked;
        };

        
        for (var i = 0; i < checkboxes.length; i++) {
            checkboxes[i].onchange = function() {
                var allChecked = true;
                var cbs = document.querySelectorAll('.wqt-lesson-chk');
                for (var j = 0; j < cbs.length; j++) {
                    if (!cbs[j].disabled && !cbs[j].checked) { allChecked = false; break; }
                }
                selectAllCb.checked = allChecked;
            };
        }

        document.getElementById('wqt-cancel-batch').onclick = closePopup;

        document.getElementById('wqt-batch-ppt').onclick = function() {
            batchExportPpt(lessonItems);
        };

        document.getElementById('wqt-batch-video-btn').onclick = function() {
            batchExportVideos(lessonItems);
        };

        document.getElementById('wqt-batch-notes-btn').onclick = function() {
            batchExportNotes(lessonItems);
        };
    }

    
    function getSelectedLessons(lessonItems) {
        var checkboxes = document.querySelectorAll('.wqt-lesson-chk');
        var selected = [];
        for (var i = 0; i < checkboxes.length; i++) {
            if (checkboxes[i] && checkboxes[i].checked && !checkboxes[i].disabled) {
                var idx = parseInt(checkboxes[i].getAttribute('data-index'), 10);
                selected.push({ item: lessonItems[idx], idx: idx });
            }
        }
        return selected;
    }

    
    async function runParallel(tasks, concurrency, onProgress) {
        var results = new Array(tasks.length);
        var running = 0;
        var cursor = 0;
        var done = 0;

        return new Promise(function(resolve) {
            function next() {
                while (running < concurrency && cursor < tasks.length && window.__wqt_batch_active) {
                    (function(idx) {
                        running++;
                        tasks[idx]().then(function(r) {
                            results[idx] = r;
                            done++;
                            if (onProgress) onProgress(done, tasks.length);
                            running--;
                            if (done >= tasks.length || !window.__wqt_batch_active) {
                                resolve(results);
                            } else {
                                next();
                            }
                        });
                    })(cursor++);
                }
                if (cursor >= tasks.length && running === 0) resolve(results);
            }
            next();
        });
    }

    
    async function batchExportPpt(lessonItems) {
        var selected = getSelectedLessons(lessonItems);
        if (selected.length === 0) { alert('请至少选择一节课。'); return; }

        var mergeSelect = document.getElementById('wqt-merge-mode');
        window.__wqt_merge_mode = mergeSelect ? mergeSelect.value : 'merge';

        disableBatchButtons();
        window.__wqt_batch_active = true;
        var total = selected.length;

        var tasks = selected.map(function(s) {
            return async function() {
                updateBatchStatus(s.idx, '🔄 加载中...', '#faad14');
                var title = s.item.sub_title || ('课节 #' + s.item.id);
                if (!s.item.id && s.item._domOnly) {
                    updateBatchStatus(s.idx, '⚠️ 缺少ID', '#ff7875');
                    return { label: title, pptUrls: [], _failed: true };
                }
                
                var apiUrls = await fetchPptUrlsByApi(s.item.id);
                var pptUrls = [];
                var failReason = '无';
                if (apiUrls && apiUrls.length > 0) {
                    pptUrls = apiUrls;
                } else {
                    var result = await loadLessonInIframe(getLessonUrl(s.item));
                    pptUrls = result.urls || [];
                    failReason = result.status || '无';
                }
                updateBatchStatus(s.idx, pptUrls.length > 0 ? '✅ ' + pptUrls.length + ' 页' : '❌ ' + failReason,
                    pptUrls.length > 0 ? '#52c41a' : '#ff7875');
                return { label: title + (s.item.lecturer_name ? ' — ' + s.item.lecturer_name : ''), pptUrls: pptUrls };
            };
        });

        var results = await runParallel(tasks, 3, function(done, total) {
            setFooter('<span style="flex:1;font-size:13px;">⏳ 导出PPT: ' + done + '/' + total + ' 节 (最多3节并行)</span>');
        });

        if (!window.__wqt_batch_active) { resetBatchFooter(); return; }

        var validResults = results.filter(function(r) { return r && r.pptUrls && r.pptUrls.length > 0; });
        if (validResults.length === 0) {
            setFooter('<span style="flex:1;font-size:13px;color:#ff4d4f;">❌ 没有找到可下载的课件</span>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            window.__wqt_batch_active = false;
            return;
        }
        var courseTitle = (document.title || '问渠学堂导出课件').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        batchGenerateAndSave(validResults, courseTitle);
        window.__wqt_batch_active = false;
    }

    
    async function batchExportNotes(lessonItems) {
        var selected = getSelectedLessons(lessonItems);
        if (selected.length === 0) { alert('请至少选择一节课。'); return; }

        var valid = selected.filter(function(s) { return s.item.id; });
        if (valid.length === 0) { alert('所选课节无法提取笔记。'); return; }

        disableBatchButtons();
        window.__wqt_batch_active = true;

        var mdParts = new Array(valid.length);

        var tasks = valid.map(function(s) {
            return async function() {
                updateBatchStatus(s.idx, '🔄 提取中...', '#faad14');
                var result = await loadLessonInIframeForNotes(getLessonUrl(s.item));
                var label = s.item.sub_title || ('课节 #' + s.item.id);
                if (result && result.notes) {
                    updateBatchStatus(s.idx, '✅ 已提取', '#52c41a');
                    return { label: label, md: formatNotesAsMarkdown(result.notes, label) };
                } else {
                    updateBatchStatus(s.idx, '⚠️ 无内容', '#ff7875');
                    return null;
                }
            };
        });

        var results = await runParallel(tasks, 2, function(done, total) {
            setFooter('<span style="flex:1;font-size:13px;">⏳ 导出笔记: ' + done + '/' + total + ' 节 (最多2节并行)</span>');
        });

        var successResults = results.filter(function(r) { return r; });
        if (successResults.length === 0) {
            setFooter('<span style="flex:1;font-size:13px;color:#ff4d4f;">❌ 未提取到任何笔记</span>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            window.__wqt_batch_active = false;
            return;
        }

        var courseTitle = (document.title || '课程笔记').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        var allMd = '# ' + courseTitle + '\n\n';
        for (var i = 0; i < valid.length; i++) {
            if (results[i]) allMd += '\n---\n\n' + results[i].md;
        }

        var safeName = courseTitle.replace(/[\\/:*?"<>|]/g, '_').substring(0, 80) + '_全部笔记';
        var blob = new Blob(['﻿' + allMd], { type: 'text/markdown;charset=utf-8' });
        triggerDownload(blob, safeName + '.md');

        setFooter(
            '<span style="flex:1;font-size:13px;color:#52c41a;">✅ 笔记已保存 (' + successResults.length + '/' + valid.length + '节)</span>' +
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
        );
        window.__wqt_batch_active = false;
    }

    function disableBatchButtons() {
        var btns = footer.querySelectorAll('button');
        for (var b = 0; b < btns.length; b++) {
            if (btns[b].id !== 'wqt-cancel-batch') { btns[b].disabled = true; btns[b].style.opacity = '0.5'; btns[b].style.cursor = 'not-allowed'; }
        }
    }

    function updateBatchStatus(index, text, color) {
        var cells = contentArea.querySelectorAll('.wqt-status-cell');
        if (cells[index]) { cells[index].textContent = text; cells[index].style.color = color; }
    }

    function resetBatchFooter() {
        setFooter('<span style="font-size:13px;color:#999;">已终止</span>' +
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
    }

    
    
    

    var pendingTarget = null;
    var autoClickerTimer = null;
    var clickerCollectedMap = {};

    
    function extractPptFromCurrentPage(alreadyTriedClick) {
        var imgs = document.querySelectorAll('img[data-src*="/ppt/"]');
        var urlSet = {};
        for (var i = 0; i < imgs.length; i++) {
            var src = normalizeWqxtUrl(imgs[i].getAttribute('data-src'));
            if (src && /\/ppt\/.*\.jpg$/.test(src)) { urlSet[src] = true; }
        }
        var urls = Object.keys(urlSet);

        
        if (urls.length === 0 && !alreadyTriedClick) {
            var tabSpans = document.querySelectorAll('.side_tab .tab_span, .side_tab_wrap li span, .side_tab_wrap .tab_span');
            for (var t = 0; t < tabSpans.length; t++) {
                if (tabSpans[t].textContent.trim() === 'PPT') {
                    var clickTarget = tabSpans[t].closest('li') || tabSpans[t];
                    try {
                        var evt = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
                        clickTarget.dispatchEvent(evt);
                    } catch(e) {}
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

    function getPptUrls() {
        var allResources = window.performance.getEntriesByType('resource').map(function(r) { return r.name; });
        for (var i = 0; i < allResources.length; i++) {
            var url = normalizeWqxtUrl(allResources[i]);
            if (url.indexOf('/ppt/') !== -1 && /\/(\d+)\.jpg$/.test(url)) {
                clickerCollectedMap[url] = true;
            }
        }
        var domImgs = document.querySelectorAll('img[src*="/ppt/"], img[data-src*="/ppt/"]');
        for (var j = 0; j < domImgs.length; j++) {
            var s1 = normalizeWqxtUrl(domImgs[j].getAttribute('src'));
            var s2 = normalizeWqxtUrl(domImgs[j].getAttribute('data-src'));
            if (s1 && s1.indexOf('/ppt/') !== -1 && /\/(\d+)\.jpg$/.test(s1)) clickerCollectedMap[s1] = true;
            if (s2 && s2.indexOf('/ppt/') !== -1 && /\/(\d+)\.jpg$/.test(s2)) clickerCollectedMap[s2] = true;
        }
        return Object.keys(clickerCollectedMap);
    }

    function clickHandler(e) {
        
        if (e.target.closest('#wqt-popup') || e.target.closest('#wqt-backdrop')) return;
        if (e.target.id === 'wqt-cancel-single') return;

        e.preventDefault();
        e.stopPropagation();

        if (!pendingTarget) {
            pendingTarget = e.target;
            updateSingleStatus('⚠️ 已锁定目标！请<b>再点击一次</b>同一按钮以确认启动。', '#faad14');
        } else if (pendingTarget === e.target) {
            document.removeEventListener('click', clickHandler, true);
            startAutoClicker(e.target);
        } else {
            pendingTarget = e.target;
            updateSingleStatus('🔄 目标已变更！请<b>再点击一次</b>当前按钮以确认启动。', '#faad14');
        }
    }

    function startAutoClicker(nextBtn) {
        if (window.performance && window.performance.setResourceTimingBufferSize) {
            try { window.performance.setResourceTimingBufferSize(5000); } catch (e) {}
        }
        clickerCollectedMap = {};
        var currentCount = getPptUrls().length;
        var lastCount = currentCount;
        var idleTicks = 0;

        updateSingleStatus('正在后台静默缓存幻灯片，请稍候... (已缓存: ' + currentCount + ' 页)', '#faad14');

        autoClickerTimer = setInterval(function() {
            var evt = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
            nextBtn.dispatchEvent(evt);

            currentCount = getPptUrls().length;
            if (currentCount > lastCount) {
                lastCount = currentCount;
                idleTicks = 0;
                updateSingleStatus('正在后台静默缓存幻灯片，请稍候... (已缓存: ' + currentCount + ' 页)', '#faad14');
            } else {
                idleTicks++;
            }

            if (idleTicks >= 20) {
                clearInterval(autoClickerTimer);
                autoClickerTimer = null;
                var urls = getPptUrls();
                updateSingleStatus('✅ 缓存完成！共提取 ' + urls.length + ' 页课件。', '#52c41a');
                setFooter(
                    '<span style="flex:1;font-size:13px;color:#52c41a;">已缓存 ' + urls.length + ' 页</span>' +
                    '<button id="wqt-open-preview" style="padding:6px 20px;cursor:pointer;color:#fff;' +
                    'background:#1890ff;border:none;border-radius:4px;font-weight:bold;">📄 预览并导出</button>' +
                    '<button id="wqt-save-pdf-clicker" style="padding:6px 16px;cursor:pointer;color:#fff;' +
                    'background:#52c41a;border:none;border-radius:4px;font-weight:bold;">💾 直接保存 PDF</button>' +
                    '<button id="wqt-export-notes-clicker" style="padding:6px 16px;cursor:pointer;color:#fff;' +
                    'background:#fa8c16;border:none;border-radius:4px;font-weight:bold;">📝 导出笔记</button>' +
                    '<button id="wqt-single-close" style="padding:6px 14px;cursor:pointer;color:#666;' +
                    'background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
                );
                document.getElementById('wqt-open-preview').onclick = function() {
                    buildPdfPage(urls);
                };
                document.getElementById('wqt-save-pdf-clicker').onclick = function() {
                    generateAndSavePdf(urls, makePdfFilename());
                };
                document.getElementById('wqt-export-notes-clicker').onclick = function() {
                    extractAndSaveNotes(document, window);
                };
                document.getElementById('wqt-single-close').onclick = closePopup;
            }
        }, 150);

        window.__wqt_auto_timer = autoClickerTimer;
    }

    function buildPdfPage(pptUrls) {
        pptUrls.sort(function(a, b) {
            var timeA = parseInt((a.match(/\/(\d+)\.jpg$/) || [0, 0])[1], 10);
            var timeB = parseInt((b.match(/\/(\d+)\.jpg$/) || [0, 0])[1], 10);
            return timeA - timeB;
        });

        if (pptUrls.length === 0) {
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
            '<meta charset="UTF-8"><title>' + escapeHtml(pageTitle) + '</title>' +
            '<style>' +
            '@page { size: 256mm 144mm; margin: 0; }' +
            '@media print { body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }' +
            '  #wqt-print-btn { display: none !important; } }' +
            'body { margin: 0; padding: 0; background: #2b2b2b; font-family: sans-serif; }' +
            '.ppt-page { width: 100vw; height: 100vh; page-break-after: always; display: flex;' +
            '  justify-content: center; align-items: center; margin: 0; padding: 0; }' +
            '.ppt-page img { width: 100%; height: 100%; object-fit: cover; display: block; }' +
            '.ppt-page .placeholder { color: #999; font-size: 20px; }' +
            '#wqt-print-btn { position: fixed; top: 20px; right: 30px; z-index: 99999; padding: 10px 24px;' +
            '  font-size: 15px; color: white; background-color: #1890ff; border: none; border-radius: 4px;' +
            '  cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.15); }' +
            '#wqt-print-btn:hover { background-color: #40a9ff; }' +
            '</style></head><body>' +
            '<button id="wqt-print-btn" onclick="window.print()">调用系统打印 (共 ' + pptUrls.length + ' 页)</button>';

        for (var i = 0; i < pptUrls.length; i++) {
            html += '<div class="ppt-page" id="wqt-page-' + i + '">' +
                '<span class="placeholder">加载中 ' + (i + 1) + '/' + pptUrls.length + '…</span></div>';
        }
        html += '</body></html>';

        printWindow.document.write(html);
        printWindow.document.close();

        
        var completed = 0;
        function fillOne(i) {
            if (i >= pptUrls.length) return;
            imageUrlToDataUrlWithRetry(pptUrls[i]).then(function(dataUrl) {
                var pageEl = printWindow.document.getElementById('wqt-page-' + i);
                if (pageEl && dataUrl) {
                    pageEl.innerHTML = '<img src="' + dataUrl + '" />';
                } else if (pageEl) {
                    pageEl.innerHTML = '<span class="placeholder" style="color:#ff7875;">加载失败 ' + (i + 1) + '</span>';
                }
                completed++;
                fillOne(i + 1);
            });
        }
        fillOne(0);
    }

    function updateSingleStatus(msg, bgColor) {
        var statusEl = document.getElementById('wqt-single-status');
        if (statusEl) {
            statusEl.innerHTML = msg;
            if (bgColor) statusEl.style.background = bgColor;
        }
    }

    
    function renderSingleTab() {
        if (!isLessonPage) {
            
            var html =
                '<div style="text-align:center;padding:40px 20px;color:#999;">' +
                '<div style="font-size:48px;margin-bottom:16px;">📄</div>' +
                '<p style="font-size:16px;margin-bottom:8px;">单节下载需要在<strong>课节播放页</strong>使用</p>' +
                '<p style="font-size:13px;">当前页面: ' + escapeHtml(pageUrl) + '</p>';

            if (isCoursePage && cachedLessonItems && cachedLessonItems.length > 0) {
                html += '<div style="margin-top:20px;text-align:left;max-height:250px;overflow-y:auto;' +
                    'border:1px solid #f0f0f0;border-radius:6px;padding:8px;">' +
                    '<div style="font-weight:bold;margin-bottom:8px;color:#333;">📋 点击课节跳转至播放页：</div>';
                for (var i = 0; i < cachedLessonItems.length; i++) {
                    var item = cachedLessonItems[i];
                    if (!item.id) continue;
                    var href = getLessonUrl(item);
                    var title = item.sub_title || ('课节 #' + item.id);
                    var teacher = item.lecturer_name || '';
                    html += '<a href="' + href + '" target="_blank" style="display:block;padding:6px 8px;' +
                        'color:#1890ff;text-decoration:none;border-bottom:1px solid #f5f5f5;font-size:13px;">' +
                        escapeHtml(title) + (teacher ? ' — ' + escapeHtml(teacher) : '') + '</a>';
                }
                html += '</div>';
            } else {
                html += '<p style="font-size:13px;">请导航至问渠学堂的课节播放页后重试</p>';
            }

            html += '</div>';
            contentArea.innerHTML = html;
            setFooter('<button onclick="document.getElementById(\'wqt-close-btn\').click()" ' +
                'style="padding:6px 20px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            return;
        }

        
        var method = localStorage.getItem('wqt_single_method') || 'silent';
        var methodLabel = method === 'silent' ? '🚀 一键提取' : '🖱 翻页提取';
        var voiceOn = localStorage.getItem('wqt_notes_voice') !== 'false';

        contentArea.innerHTML =
            '<div style="text-align:center;padding:20px 0;">' +
            '<div style="font-size:40px;margin-bottom:16px;">📄</div>' +
            '<p style="font-size:16px;margin-bottom:24px;color:#333;">选择导出内容</p>' +
            '<div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;">' +
            '<button id="wqt-single-ppt" style="padding:14px 24px;cursor:pointer;color:#fff;' +
            'background:#1890ff;border:none;border-radius:8px;font-size:16px;font-weight:bold;">' +
            '📄 导出PPT</button>' +
            '<button id="wqt-single-video" style="padding:14px 24px;cursor:pointer;color:#fff;' +
            'background:#722ed1;border:none;border-radius:8px;font-size:16px;font-weight:bold;">' +
            '🎬 视频直链</button>' +
            '<button id="wqt-single-notes" style="padding:14px 24px;cursor:pointer;color:#fff;' +
            'background:#fa8c16;border:none;border-radius:8px;font-size:16px;font-weight:bold;">' +
            '📝 导出笔记</button>' +
            '</div>' +
            '<div style="margin-top:20px;font-size:12px;color:#999;">' +
            'PPT: ' + methodLabel + ' · 笔记: ' + (voiceOn ? '🎤 含语音' : '不含语音') +
            ' · <a href="#" id="wqt-quick-settings" style="color:#1890ff;">更改</a>' +
            '</div></div>';

        setFooter(
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" ' +
            'style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
        );

        document.getElementById('wqt-single-ppt').onclick = function() {
            if (method === 'silent') startSilentMode();
            else startClickerMode();
        };
        document.getElementById('wqt-single-video').onclick = function() {
            startSingleVideoExtract();
        };
        document.getElementById('wqt-single-notes').onclick = function() {
            
            var currentUrl = window.location.href;
            setFooter('<span style="flex:1;font-size:13px;color:#faad14;">⏳ 正在提取笔记...</span>');
            loadLessonInIframeForNotes(currentUrl).then(function(result) {
                if (result && result.notes) {
                    var pageTitle = document.title.replace(/回放\s*/g, '').replace(/[_\-]\s*问渠学堂.*$/, '').trim() || '课堂笔记';
                    var md = formatNotesAsMarkdown(result.notes, pageTitle);
                    var safeName = makePdfFilename().replace(/\.pdf$/, '') + '_笔记';
                    var blob = new Blob(['﻿' + md], { type: 'text/markdown;charset=utf-8' });
                    triggerDownload(blob, safeName + '.md');
                    setFooter(
                        '<span style="flex:1;font-size:13px;color:#52c41a;">✅ 笔记已保存</span>' +
                        '<button onclick="document.getElementById(\'wqt-close-btn\').click()" ' +
                        'style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
                    );
                } else {
                    setFooter(
                        '<span style="flex:1;font-size:13px;color:#ff4d4f;">❌ 未提取到笔记</span>' +
                        '<button onclick="document.getElementById(\'wqt-close-btn\').click()" ' +
                        'style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
                    );
                }
            });
        };
        document.getElementById('wqt-quick-settings').onclick = function(e) {
            e.preventDefault();
            settingsPanel.style.display = settingsPanel.style.display === 'none' ? 'block' : 'none';
        };
    }

    
    function startSilentMode() {
        window.__wqt_single_active = false;  
        document.removeEventListener('click', clickHandler, true);
        if (autoClickerTimer) { clearInterval(autoClickerTimer); autoClickerTimer = null; }

        contentArea.innerHTML =
            '<div id="wqt-single-status" style="padding:14px 16px;background:#e6f7ff;border-radius:8px;' +
            'color:#333;font-size:14px;line-height:1.6;margin-bottom:12px;transition:background 0.3s;">' +
            '🚀 正在提取课件...</div>';

        setFooter(
            '<span style="flex:1;font-size:13px;color:#999;">提取中...</span>' +
            '<button id="wqt-cancel-single" style="padding:6px 14px;cursor:pointer;color:#666;' +
            'background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
        );
        document.getElementById('wqt-cancel-single').onclick = closePopup;

        
        var curSubId = subId || (new URLSearchParams(window.location.search)).get('sub_id');
        if (curSubId) {
            fetchPptUrlsByApi(curSubId).then(function(apiUrls) {
                if (apiUrls && apiUrls.length > 0) {
                    
                    finishSilentWithUrls(apiUrls, true);
                } else {
                    
                    updateSingleStatus('⚠️ API 未取到，回退到页面提取...', '#fff7e6');
                    setTimeout(pollSilentLegacy, 500);
                }
            });
        } else {
            
            setTimeout(pollSilentLegacy, 500);
        }

        
        function finishSilentWithUrls(urls, fromApi) {
            updateSingleStatus('✅ 成功提取 <b>' + urls.length + '</b> 页课件！', '#f6ffed');
            contentArea.innerHTML +=
                '<div style="font-size:13px;color:#999;margin-top:8px;padding:0 4px;">' +
                (fromApi
                    ? '已获取全部 PPT 原图。'
                    : '已从页面提取 PPT。') + '</div>';
            setFooter(
                '<span style="flex:1;font-size:13px;color:#52c41a;">已提取 ' + urls.length + ' 页</span>' +
                '<button id="wqt-open-preview" style="padding:6px 20px;cursor:pointer;color:#fff;' +
                'background:#1890ff;border:none;border-radius:4px;font-weight:bold;">📄 预览并导出</button>' +
                '<button id="wqt-save-pdf-silent" style="padding:6px 16px;cursor:pointer;color:#fff;' +
                'background:#52c41a;border:none;border-radius:4px;font-weight:bold;">💾 直接保存 PDF</button>' +
                '<button id="wqt-export-notes-silent" style="padding:6px 16px;cursor:pointer;color:#fff;' +
                'background:#fa8c16;border:none;border-radius:4px;font-weight:bold;">📝 导出笔记</button>' +
                '<button id="wqt-single-close" style="padding:6px 14px;cursor:pointer;color:#666;' +
                'background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            document.getElementById('wqt-open-preview').onclick = function() {
                buildPdfPage(urls);
            };
            document.getElementById('wqt-save-pdf-silent').onclick = function() {
                
                if (curSubId) {
                    fetchSubTitle(curSubId).then(function(subTitle) {
                        generateAndSavePdf(urls, makePdfFilename(subTitle || undefined));
                    });
                } else {
                    generateAndSavePdf(urls, makePdfFilename());
                }
            };
            document.getElementById('wqt-export-notes-silent').onclick = function() {
                extractAndSaveNotes(document, window);
            };
            document.getElementById('wqt-single-close').onclick = closePopup;
        }

        
        var clickedTab = false;
        var legacyStartTime = Date.now();
        function pollSilentLegacy() {
            var result = extractPptFromCurrentPage(clickedTab);

            if (result.clickedTab && !clickedTab) {
                clickedTab = true;
                updateSingleStatus('🔄 已点击 PPT 标签页，等待渲染...', '#fff7e6');
                setTimeout(pollSilentLegacy, 1500);
                return;
            }

            if (result.urls.length > 0) {
                finishSilentWithUrls(result.urls, false);
                return;
            }

            if (Date.now() - legacyStartTime > 8000) {
                updateSingleStatus('⚠️ 未在页面中找到 PPT 缩略图。<br>可能需要在播放器中打开侧边栏的 PPT 标签页。', '#fff2f0');
                setFooter(
                    '<button id="wqt-switch-clicker2" style="padding:6px 20px;cursor:pointer;color:#fff;' +
                    'background:#faad14;border:none;border-radius:4px;font-weight:bold;">🖱 切换到翻页提取</button>' +
                    '<button id="wqt-retry-silent" style="padding:6px 14px;cursor:pointer;color:#1890ff;' +
                    'background:#fff;border:1px solid #1890ff;border-radius:4px;">重试</button>' +
                    '<button id="wqt-single-close2" style="padding:6px 14px;cursor:pointer;color:#666;' +
                    'background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
                );
                document.getElementById('wqt-switch-clicker2').onclick = function() {
                    localStorage.setItem('wqt_single_method', 'clicker');
                    startClickerMode();
                };
                document.getElementById('wqt-retry-silent').onclick = startSilentMode;
                document.getElementById('wqt-single-close2').onclick = closePopup;
                return;
            }

            setTimeout(pollSilentLegacy, 800);
        }
    }

    
    function startClickerMode() {
        window.__wqt_single_active = true;
        pendingTarget = null;
        if (autoClickerTimer) { clearInterval(autoClickerTimer); autoClickerTimer = null; }

        contentArea.innerHTML =
            '<div id="wqt-single-status" style="padding:14px 16px;background:#e6f7ff;border-radius:8px;' +
            'color:#333;font-size:14px;line-height:1.6;margin-bottom:12px;transition:background 0.3s;">' +
            '🖱 就绪：请找到页面上的<b>「下一页 (>)」</b>按钮并<b>连续点击两次</b>以启动自动翻页缓存。</div>' +
            '<div style="font-size:13px;color:#999;padding:0 4px;">' +
            '<p>• 第一步：点击「下一页」按钮 → 状态变黄，锁定目标</p>' +
            '<p>• 第二步：再次点击同一按钮 → 确认启动，自动翻页开始</p>' +
            '<p>• 自动翻页每 150ms 翻一页，连续 20 次无新图片时判定完成</p>' +
            '<p>• 中途可随时点击下方终止按钮停止</p>' +
            '<p style="margin-top:8px;"><a href="#" id="wqt-switch-silent-link" ' +
            'style="color:#1890ff;text-decoration:none;">切换到一键提取</a></p></div>';

        setFooter(
            '<span style="flex:1;font-size:13px;color:#999;">等待点击确认...</span>' +
            '<button id="wqt-cancel-single" style="padding:6px 14px;cursor:pointer;color:#666;' +
            'background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
        );

        document.getElementById('wqt-switch-silent-link').onclick = function(e) {
            e.preventDefault();
            localStorage.setItem('wqt_single_method', 'silent');
            startSilentMode();
        };

        document.getElementById('wqt-cancel-single').onclick = function() {
            document.removeEventListener('click', clickHandler, true);
            window.__wqt_single_active = false;
            if (autoClickerTimer) { clearInterval(autoClickerTimer); autoClickerTimer = null; }
            closePopup();
        };

        
        document.addEventListener('click', clickHandler, true);
    }

    
    
    
    
    var isWqxtPage = pageUrl.indexOf('wqxt.cdut.edu.cn') !== -1;
    if (!isWqxtPage) {
        contentArea.innerHTML =
            '<div style="text-align:center;padding:44px 20px;color:#333;">' +
            '<div style="font-size:52px;margin-bottom:16px;">🚀</div>' +
            '<p style="font-size:17px;font-weight:bold;margin-bottom:8px;">当前不在问渠学堂页面</p>' +
            '<p style="font-size:13px;color:#999;margin-bottom:20px;">请先进入问渠学堂，再使用课件下载 / 笔记导出功能</p>' +
            '<a href="https://education.wqxt.cdut.edu.cn/?tenant_code=21" target="_blank" ' +
            'style="display:inline-block;padding:12px 28px;background:#1890ff;color:#fff;' +
            'text-decoration:none;border-radius:8px;font-size:15px;font-weight:bold;margin-bottom:12px;">' +
            '进入问渠学堂</a>' +
            '<br>' +
            '<a href="https://classroom.wqxt.cdut.edu.cn/" target="_blank" ' +
            'style="display:inline-block;padding:8px 20px;background:#fff;color:#1890ff;' +
            'text-decoration:none;border:1px solid #1890ff;border-radius:8px;font-size:13px;">' +
            '进入课堂</a>' +
            '</div>';
        setFooter('<button onclick="document.getElementById(\'wqt-close-btn\').click()" ' +
            'style="padding:6px 20px;cursor:pointer;color:#666;background:#f5f5f5;' +
            'border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
        return;
    }

    switchTab(activeTab);

})();
