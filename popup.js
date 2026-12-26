(function() {
    if (window.__wqt_popup_running) {
        alert('cdut-wqhelper 已运行中。如需重新打开，请先关闭当前窗口。');
        return;
    }

    var WQT = window.__WQT || {};
    var utils = WQT.utils;
    var ppt = WQT.ppt;
    var video = WQT.video;
    var notesMod = WQT.notes;
    if (!utils || !ppt || !video || !notesMod) {
        alert('cdut-wqhelper 模块未完整加载，请刷新页面并重新点击扩展图标。');
        return;
    }

    window.__wqt_popup_running = true;

    var ctx = utils.getPageContext();
    var courseId = ctx.courseId;
    var subId = ctx.subId;
    var tenantCode = ctx.tenantCode;
    var pageUrl = ctx.pageUrl;
    var isCoursePage = ctx.isCoursePage;
    var isLessonPage = ctx.isLessonPage;
    var activeTab = isLessonPage ? 'single' : 'batch';

    var currentCancelToken = null;
    var cachedLessonItems = null;
    var pendingTarget = null;
    var autoClickerTimer = null;

    function newCancelToken() {
        if (currentCancelToken) currentCancelToken.cancelled = true;
        currentCancelToken = { cancelled: false };
        return currentCancelToken;
    }

    function cancelActiveTasks() {
        if (currentCancelToken) currentCancelToken.cancelled = true;
        window.__wqt_batch_active = false;
        if (autoClickerTimer) {
            clearInterval(autoClickerTimer);
            autoClickerTimer = null;
        }
        if (window.__wqt_auto_timer) {
            clearInterval(window.__wqt_auto_timer);
            window.__wqt_auto_timer = null;
        }
    }

    // ========== 构建主弹窗 ==========
    var backdrop = document.createElement('div');
    backdrop.id = 'wqt-backdrop';
    backdrop.style.cssText =
        'position:fixed;inset:0;background:rgba(0,0,0,0.35);z-index:999998;' +
        'transition:opacity 0.2s;pointer-events:none;';

    var popup = document.createElement('div');
    popup.id = 'wqt-popup';
    popup.style.cssText =
        'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);' +
        'width:680px;max-width:95vw;max-height:85vh;' +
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
        '<span style="font-size:16px;font-weight:bold;">📚 cdut-wqhelper <span style="font-size:11px;font-weight:normal;opacity:0.85;">v4.0</span></span>' +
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
    tabBar.style.cssText = 'display:flex;border-bottom:2px solid #f0f0f0;flex-shrink:0;padding:0 18px;';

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
        '<div style="display:flex;gap:12px;flex-wrap:wrap;">' +
        '<div style="flex:1;min-width:170px;">' +
        '<div style="font-weight:bold;margin-bottom:6px;color:#333;font-size:13px;">📥 课件提取方式</div>' +
        '<div style="background:#fff;border:1px solid #f0f0f0;border-radius:6px;padding:8px 10px;">' +
        '<label style="display:flex;align-items:flex-start;padding:3px 0;cursor:pointer;font-size:12px;">' +
        '<input type="radio" name="wqt-single-method" value="silent" style="margin-top:2px;margin-right:6px;">' +
        '<div>🚀 一键提取<span style="font-size:11px;color:#52c41a;"> 推荐</span>' +
        '<div style="font-size:11px;color:#999;">自动分页获取全部原图</div></div></label>' +
        '<label style="display:flex;align-items:flex-start;padding:3px 0;cursor:pointer;font-size:12px;">' +
        '<input type="radio" name="wqt-single-method" value="clicker" style="margin-top:2px;margin-right:6px;">' +
        '<div>🖱 翻页提取' +
        '<div style="font-size:11px;color:#999;">从页面缓存提取</div></div></label>' +
        '</div></div>' +
        '<div style="flex:1;min-width:185px;">' +
        '<div style="font-weight:bold;margin-bottom:6px;color:#333;font-size:13px;">🗜 PPT 导出优化</div>' +
        '<div style="background:#fff;border:1px solid #f0f0f0;border-radius:6px;padding:8px 10px;">' +
        '<label style="display:flex;align-items:center;padding:3px 0;cursor:pointer;font-size:12px;">' +
        '<input type="checkbox" id="wqt-ppt-dedup" style="margin-right:6px;">' +
        '<div>自动去除重复/相似页</div></label>' +
        '<div style="margin-top:6px;display:flex;align-items:center;gap:6px;font-size:12px;">' +
        '<span style="color:#666;white-space:nowrap;">画质:</span>' +
        '<select id="wqt-ppt-quality" style="flex:1;padding:3px 6px;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;background:#fff;">' +
        '<option value="balanced">均衡 (0.80·推荐)</option>' +
        '<option value="original">原画 (0.92)</option>' +
        '<option value="compact">轻量 (720P)</option>' +
        '</select></div>' +
        '</div></div>' +
        '<div style="flex:1;min-width:150px;">' +
        '<div style="font-weight:bold;margin-bottom:6px;color:#333;font-size:13px;">📝 笔记导出</div>' +
        '<div style="background:#fff;border:1px solid #f0f0f0;border-radius:6px;padding:8px 10px;">' +
        '<label style="display:flex;align-items:center;padding:3px 0;cursor:pointer;font-size:12px;">' +
        '<input type="checkbox" id="wqt-notes-voice" style="margin-right:6px;">' +
        '<div>🎤 包含语音识别</div></label>' +
        '<div style="font-size:11px;color:#999;margin-top:4px;">默认纯 API 直取 + 支持 SRT</div>' +
        '</div></div>' +
        '</div>' +
        '<div style="margin-top:10px;padding-top:8px;border-top:1px solid #f0f0f0;font-size:12px;color:#999;text-align:center;">' +
        '<a href="https://qun.qq.com/universal-share/share?ac=1&authKey=uimlA%2BL1FwMtbHqRkhzDY5F4E2m1M89Ymqd7fyk7%2FjMyXujBhPy3EdSnPeaFIBp%2B&busi_data=eyJncm91cENvZGUiOiIxMDgzNDI1NzYxIiwidG9rZW4iOiJHS24wU0NEYzlrK2hhcllqam1GQlBERU1jZG80REJSUU5zRzhyYkZ6NDNRdnFDZHp6YUIvcFR2dnB3QmZHcmwwIiwidWluIjoiMjM4ODkzMDM4NyJ9&data=QfHaf1AOP4ZCfT-KNwXZcFSrda2rbYJU9WaRHRUt2bqnRvWUmo2LALuf5JrsYb3J5WAz-tBYyjCrFBE8ptAPHA&svctype=4&tempid=h5_group_info" target="_blank" style="color:#1890ff;text-decoration:none;">反馈群</a>' +
        ' · <a href="mailto:chenzy0355@gmail.com?subject=cdut-wqhelper%20%E5%8F%8D%E9%A6%88" style="color:#1890ff;text-decoration:none;">chenzy0355@gmail.com</a></div>';

    var savedMethod = localStorage.getItem('wqt_single_method') || 'silent';
    var methodRadios = settingsPanel.querySelectorAll('input[name="wqt-single-method"]');
    for (var mi = 0; mi < methodRadios.length; mi++) {
        if (methodRadios[mi].value === savedMethod) methodRadios[mi].checked = true;
        methodRadios[mi].addEventListener('change', function() {
            localStorage.setItem('wqt_single_method', this.value);
        });
    }

    var dedupCb = settingsPanel.querySelector('#wqt-ppt-dedup');
    if (dedupCb) {
        dedupCb.checked = ppt.isDedupEnabled();
        dedupCb.addEventListener('change', function() {
            localStorage.setItem('wqt_ppt_dedup', this.checked ? 'true' : 'false');
        });
    }

    var qualitySel = settingsPanel.querySelector('#wqt-ppt-quality');
    if (qualitySel) {
        qualitySel.value = localStorage.getItem('wqt_ppt_quality') || 'balanced';
        qualitySel.addEventListener('change', function() {
            localStorage.setItem('wqt_ppt_quality', this.value);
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
    contentArea.style.cssText = 'flex:1;overflow-y:auto;padding:16px 18px;min-height:200px;max-height:55vh;';

    var footer = document.createElement('div');
    footer.id = 'wqt-footer';
    footer.style.cssText =
        'padding:10px 18px;border-top:1px solid #f0f0f0;display:flex;gap:8px;' +
        'justify-content:flex-end;align-items:center;flex-shrink:0;flex-wrap:wrap;';

    popup.appendChild(titleBar);
    popup.appendChild(tabBar);
    popup.appendChild(settingsPanel);
    popup.appendChild(contentArea);
    popup.appendChild(footer);
    document.body.appendChild(backdrop);
    document.body.appendChild(popup);

    // 拖拽支持
    var isDragging = false, dragStartX = 0, dragStartY = 0, popupStartX = 0, popupStartY = 0;
    titleBar.addEventListener('mousedown', function(e) {
        if (e.target.tagName === 'BUTTON' || e.target.closest('a')) return;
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
        popup.style.left = (popupStartX + e.clientX - dragStartX) + 'px';
        popup.style.top = (popupStartY + e.clientY - dragStartY) + 'px';
        popup.style.transform = 'none';
    });
    document.addEventListener('mouseup', function() {
        if (isDragging) {
            isDragging = false;
            popup.style.transition = '';
        }
    });

    // 最小化
    var isMinimized = false, savedHeight = '', settingsWasVisible = false;
    document.getElementById('wqt-min-btn').addEventListener('click', function() {
        if (isMinimized) {
            backdrop.style.display = '';
            popup.style.pointerEvents = '';
            popup.style.width = '680px';
            popup.style.right = '';
            popup.style.top = '50%';
            popup.style.left = '50%';
            popup.style.transform = 'translate(-50%,-50%)';
            tabBar.style.display = 'flex';
            if (settingsWasVisible) settingsPanel.style.display = 'block';
            contentArea.style.display = '';
            footer.style.display = 'flex';
            popup.style.height = savedHeight || '';
            popup.style.maxHeight = '85vh';
            popup.style.borderRadius = '12px';
            this.textContent = '−';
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
            popup.style.top = '8px';
            popup.style.left = '';
            popup.style.right = '8px';
            popup.style.transform = 'none';
            popup.style.borderRadius = '8px';
            popup.style.pointerEvents = 'auto';
            this.textContent = '+';
            isMinimized = true;
        }
    });

    function closePopup() {
        window.__wqt_popup_running = false;
        if (window.__wqt_single_active) {
            document.removeEventListener('click', clickHandler, true);
            window.__wqt_single_active = false;
        }
        cancelActiveTasks();
        popup.remove();
        backdrop.remove();
    }

    document.getElementById('wqt-close-btn').addEventListener('click', closePopup);
    document.getElementById('wqt-settings-btn').addEventListener('click', function() {
        settingsPanel.style.display = settingsPanel.style.display === 'none' ? 'block' : 'none';
    });

    function setFooter(html) {
        footer.innerHTML = html;
    }

    function switchTab(tab) {
        if (activeTab === 'single' && tab !== 'single') {
            document.removeEventListener('click', clickHandler, true);
            window.__wqt_single_active = false;
            cancelActiveTasks();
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

    // ========== PPT 下载流程封装（含去重、画质、真正中止） ==========
    function formatPdfSummary(pdfRes) {
        var parts = [pdfRes.added + ' 页'];
        if (pdfRes.skippedDedup > 0) parts.push('已去重 ' + pdfRes.skippedDedup + ' 页');
        if (pdfRes.failed > 0) parts.push(pdfRes.failed + ' 页失败');
        return parts.join('，');
    }

    async function generateAndSavePdf(imageUrls, filename) {
        var total = imageUrls.length;
        var token = newCancelToken();
        var qualityCfg = ppt.getQualityConfig();
        var dedup = ppt.isDedupEnabled();

        setFooter(
            '<span id="wqt-dl-progress" style="flex:1;font-size:13px;color:#faad14;">⏳ 正在下载（共 ' + total + ' 页 · ' + utils.escapeHtml(qualityCfg.label) + (dedup ? ' · 去重' : '') + '）...</span>' +
            '<button id="wqt-abort-btn" style="padding:5px 12px;cursor:pointer;color:#ff4d4f;background:#fff;border:1px solid #ff4d4f;border-radius:4px;font-size:12px;">⏹ 中止</button>'
        );
        var abortBtn = document.getElementById('wqt-abort-btn');
        if (abortBtn) {
            abortBtn.onclick = function() {
                token.cancelled = true;
                abortBtn.disabled = true;
                abortBtn.textContent = '中止中...';
            };
        }

        var pdfRes = await ppt.generatePdfResult(imageUrls, function(readyCount, pendingCount) {
            var progEl = document.getElementById('wqt-dl-progress');
            if (progEl && !token.cancelled) {
                progEl.textContent = '⏳ 已下载 ' + readyCount + '/' + total + ' 页' + (pendingCount > 0 ? '（剩余 ' + pendingCount + ' 页…）' : '');
            }
        }, { cancelToken: token, qualityCfg: qualityCfg, dedup: dedup });

        if (!pdfRes || pdfRes.cancelled || token.cancelled) {
            setFooter(
                '<span style="flex:1;font-size:13px;color:#999;">⏹ 已中止下载</span>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            return;
        }

        if (!pdfRes.blob) {
            setFooter('<span style="flex:1;font-size:13px;color:#ff4d4f;">❌ PDF 生成失败（未能加载有效图片）</span>');
            return;
        }

        utils.triggerDownload(pdfRes.blob, filename);
        var summaryText = formatPdfSummary(pdfRes);
        var color = pdfRes.failed > 0 ? '#fa8c16' : '#52c41a';
        setFooter(
            '<span style="flex:1;font-size:13px;color:' + color + ';">✅ 已下载 (' + summaryText + '): ' + utils.escapeHtml(filename) + '</span>' +
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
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
            await generateAndSavePdf(allUrls, utils.makeSafeFilename(courseTitle, 80) + '.pdf');
            return;
        }

        var token = newCancelToken();
        var qualityCfg = ppt.getQualityConfig();
        var dedup = ppt.isDedupEnabled();
        var savedCount = 0;
        var totalDedup = 0;

        for (var j = 0; j < validLessons.length; j++) {
            if (token.cancelled) break;
            var lesson = validLessons[j];
            var safeName = utils.makePdfFilename(lesson.label).replace(/\.pdf$/, '');
            setFooter(
                '<span id="wqt-dl-progress" style="flex:1;font-size:13px;color:#faad14;">⏳ [' + (j + 1) + '/' + validLessons.length + '] 正在生成: ' + utils.escapeHtml(safeName) + '</span>' +
                '<button id="wqt-abort-btn" style="padding:5px 12px;cursor:pointer;color:#ff4d4f;background:#fff;border:1px solid #ff4d4f;border-radius:4px;font-size:12px;">⏹ 中止</button>'
            );
            var ab = document.getElementById('wqt-abort-btn');
            if (ab) {
                ab.onclick = function() { token.cancelled = true; ab.disabled = true; ab.textContent = '中止中...'; };
            }

            var res = await ppt.generatePdfResult(lesson.pptUrls, null, { cancelToken: token, qualityCfg: qualityCfg, dedup: dedup });
            if (token.cancelled || (res && res.cancelled)) break;
            if (res && res.blob) {
                totalDedup += res.skippedDedup || 0;
                await utils.triggerDownloadAsync(res.blob, safeName + '.pdf');
                savedCount++;
            }
        }

        if (token.cancelled) {
            setFooter(
                '<span style="flex:1;font-size:13px;color:#999;">⏹ 已中止（已保存 ' + savedCount + '/' + validLessons.length + ' 个文件）</span>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
        } else {
            setFooter(
                '<span style="flex:1;font-size:13px;color:#52c41a;">✅ 已下载 ' + savedCount + ' 个文件' + (totalDedup > 0 ? '（累计去重 ' + totalDedup + ' 页）' : '') + '</span>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
        }
    }

    // ========== 视频直链界面 ==========
    function startSingleVideoExtract() {
        contentArea.innerHTML =
            '<div style="text-align:center;padding:30px;color:#722ed1;">' +
            '<div style="font-size:32px;margin-bottom:8px;">⏳</div>正在提取视频直链...</div>';
        setFooter(
            '<span style="flex:1;font-size:13px;color:#999;">获取中...</span>' +
            '<button id="wqt-video-back-loading" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">返回</button>'
        );
        document.getElementById('wqt-video-back-loading').onclick = renderSingleTab;

        video.fetchLessonVideos(courseId, subId, true, tenantCode).then(function(res) {
            renderSingleVideoResult(res);
        });
    }

    function renderSingleVideoResult(res) {
        if (!res || !res.streams || res.streams.length === 0) {
            contentArea.innerHTML =
                '<div style="text-align:center;padding:36px 20px;color:#ff4d4f;">' +
                '<div style="font-size:36px;margin-bottom:10px;">🎬</div>' +
                '<p style="font-size:15px;margin-bottom:6px;">未获取到视频直链</p>' +
                '<p style="font-size:12px;color:#999;">' + utils.escapeHtml((res && res.msg) || '该课节可能尚未生成回放或暂不可访问') + '</p></div>';
            setFooter(
                '<button id="wqt-video-retry" style="padding:6px 16px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;">重试</button>' +
                '<button id="wqt-video-back" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">返回</button>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 14px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            document.getElementById('wqt-video-retry').onclick = startSingleVideoExtract;
            document.getElementById('wqt-video-back').onclick = renderSingleTab;
            return;
        }

        var titleLine = (res.courseTitle ? res.courseTitle + ' · ' : '') +
                        (res.title || document.title.replace(/[_\-]\s*问渠学堂.*$/, '').trim());
        var cards = '';
        for (var i = 0; i < res.streams.length; i++) {
            var st = res.streams[i];
            var badgeColor = st.isLive ? '#fa8c16' : '#722ed1';
            var isLiveStream = st.format === 'M3U8' || st.format === 'FLV';
            cards +=
                '<div style="border:1px solid #f0f0f0;border-radius:8px;padding:12px;margin-bottom:10px;background:#fafafa;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;gap:8px;flex-wrap:wrap;">' +
                '  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '    <span style="padding:2px 8px;border-radius:4px;background:' + badgeColor + ';color:#fff;font-size:12px;font-weight:bold;">' + utils.escapeHtml(st.format) + '</span>' +
                '    <span style="font-weight:bold;color:#333;font-size:14px;">' + utils.escapeHtml(st.label) + '</span>' +
                '  </div>' +
                '  <div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;">' +
                '    <button class="wqt-copy-video-btn" data-vidx="' + i + '" style="padding:4px 10px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;font-size:12px;">📋 复制直链</button>' +
                (st.format === 'MP4'
                    ? '<button class="wqt-dl-video-btn" data-vidx="' + i + '" style="padding:4px 10px;cursor:pointer;color:#fff;background:#52c41a;border:none;border-radius:4px;font-size:12px;">⬇️ 直接下载</button>'
                    : '') +
                (isLiveStream
                    ? '<button class="wqt-ffmpeg-btn" data-vidx="' + i + '" style="padding:4px 10px;cursor:pointer;color:#fff;background:#fa8c16;border:none;border-radius:4px;font-size:12px;">📋 复制 FFmpeg</button>'
                    : '') +
                '    <a href="' + utils.escapeHtml(st.url) + '" target="_blank" rel="noreferrer" style="padding:4px 10px;color:#1890ff;background:#fff;border:1px solid #1890ff;border-radius:4px;font-size:12px;text-decoration:none;">▶️ 打开</a>' +
                '  </div>' +
                '</div>' +
                '<input type="text" readonly class="wqt-video-url-input" data-vidx="' + i + '" value="' + utils.escapeHtml(st.url) + '" ' +
                '  style="width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;color:#555;background:#fff;font-family:Consolas,monospace;" />' +
                '</div>';
        }

        var authTip = res.userInfo
            ? '💡 直链已附带鉴权签名（约 2 小时有效，无需 Cookie），可直接粘贴至 IDM / aria2 / PotPlayer / 浏览器使用。'
            : '⚠️ 未读取到当前用户鉴权信息，若直链提示 500/403 请刷新页面后重试。';

        contentArea.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">' +
            '<span style="font-weight:bold;color:#333;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">🎬 ' + utils.escapeHtml(titleLine) + '</span>' +
            (res.duration ? '<span style="font-size:12px;color:#999;white-space:nowrap;">时长 ' + utils.escapeHtml(res.duration) + '</span>' : '') +
            '</div>' + cards +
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
                var st = res.streams[parseInt(btn.getAttribute('data-vidx'), 10)];
                if (!st) return;
                utils.copyTextToClipboard(st.url).then(function(ok) {
                    btn.textContent = ok ? '✅ 已复制' : '⚠️ 失败';
                    setTimeout(function() { btn.textContent = '📋 复制直链'; }, 1800);
                });
            };
        }

        var ffBtns = contentArea.querySelectorAll('.wqt-ffmpeg-btn');
        for (var fi = 0; fi < ffBtns.length; fi++) {
            ffBtns[fi].onclick = function() {
                var btn = this;
                var st = res.streams[parseInt(btn.getAttribute('data-vidx'), 10)];
                if (!st) return;
                var fname = utils.makeVideoFilename(res.courseTitle, res.title, st.label, 'mp4', res.streams.length);
                var cmd = video.buildFfmpegCmd(st.url, fname);
                utils.copyTextToClipboard(cmd).then(function(ok) {
                    btn.textContent = ok ? '✅ 已复制命令' : '⚠️ 失败';
                    setTimeout(function() { btn.textContent = '📋 复制 FFmpeg'; }, 1800);
                });
            };
        }

        var dlBtns = contentArea.querySelectorAll('.wqt-dl-video-btn');
        for (var di = 0; di < dlBtns.length; di++) {
            dlBtns[di].onclick = function() {
                var st = res.streams[parseInt(this.getAttribute('data-vidx'), 10)];
                if (!st) return;
                var fname = utils.makeVideoFilename(res.courseTitle, res.title, st.label, st.format, res.streams.length);
                utils.downloadUrlDirect(st.url, fname);
                var msgEl = document.getElementById('wqt-video-footer-msg');
                if (msgEl) msgEl.textContent = '⬇️ 已发起下载: ' + fname;
            };
        }

        var urlInputs = contentArea.querySelectorAll('.wqt-video-url-input');
        for (var ui = 0; ui < urlInputs.length; ui++) {
            urlInputs[ui].onclick = function() { this.select(); };
        }

        document.getElementById('wqt-video-refresh').onclick = function() {
            res.userInfo = video.resignStreams(res.streams, tenantCode);
            renderSingleVideoResult(res);
            var msgEl = document.getElementById('wqt-video-footer-msg');
            if (msgEl) msgEl.textContent = '✅ 已刷新直链签名（新 2 小时有效期）';
        };
        document.getElementById('wqt-video-back').onclick = renderSingleTab;
    }

    // ========== 单节笔记提取（纯 API + SRT + iframe 兜底） ==========
    async function startSingleNotesExtract() {
        setFooter(
            '<span style="flex:1;font-size:13px;color:#faad14;">⏳ 正在提取课堂笔记...</span>' +
            '<span style="font-size:12px;color:#999;">纯 API 直取</span>'
        );

        var includeVoice = localStorage.getItem('wqt_notes_voice') !== 'false';
        var notesData = null;

        if (subId) {
            notesData = await notesMod.fetchLessonNotesByApi(courseId, subId, {
                includeVoice: includeVoice,
                preferVue: true
            });
        }

        if (!notesData || !notesData.hasContent) {
            setFooter('<span style="flex:1;font-size:13px;color:#faad14;">⏳ API 暂无内容，尝试页面兜底提取...</span>');
            var fallbackRes = await notesMod.loadLessonInIframeForNotes(window.location.href);
            if (fallbackRes && fallbackRes.notes && fallbackRes.notes.hasContent) {
                notesData = fallbackRes.notes;
            }
        }

        if (!notesData || !notesData.hasContent) {
            setFooter(
                '<span style="flex:1;font-size:13px;color:#ff4d4f;">❌ 未提取到笔记内容</span>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            return;
        }

        var pageTitle = (notesData.title ? (notesData.courseTitle + '_' + notesData.title) : document.title)
            .replace(/回放\s*/g, '').replace(/[_\-]\s*问渠学堂.*$/, '').trim() || '课堂笔记';
        var md = notesMod.formatNotesAsMarkdown(notesData, pageTitle, includeVoice);
        var baseName = utils.makePdfFilename(notesData.title || undefined).replace(/\.pdf$/, '');
        var mdBlob = new Blob(['\ufeff' + md], { type: 'text/markdown;charset=utf-8' });
        utils.triggerDownload(mdBlob, baseName + '_笔记.md');

        var hasSrt = Array.isArray(notesData.srtSegments) && notesData.srtSegments.length > 0;
        var srcBadge = notesData.source === 'api' ? '（API 极速）' : '（页面兜底）';
        setFooter(
            '<span style="flex:1;font-size:13px;color:#52c41a;">✅ 笔记已保存' + srcBadge + '</span>' +
            (hasSrt
                ? '<button id="wqt-export-srt-btn" style="padding:5px 12px;cursor:pointer;color:#fff;background:#13c2c2;border:none;border-radius:4px;font-size:12px;font-weight:bold;">💬 导出 SRT 字幕 (' + notesData.srtSegments.length + '条)</button>'
                : '') +
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
        );

        var srtBtn = document.getElementById('wqt-export-srt-btn');
        if (srtBtn) {
            srtBtn.onclick = function() {
                var srt = notesMod.formatNotesAsSrt(notesData.srtSegments);
                var srtBlob = new Blob(['\ufeff' + srt], { type: 'text/plain;charset=utf-8' });
                utils.triggerDownload(srtBlob, baseName + '.srt');
                srtBtn.textContent = '✅ 已导出 SRT';
            };
        }
    }

    // ========== 课程目录获取 ==========
    async function fetchCourseFromApi() {
        var query = '?course_id=' + encodeURIComponent(courseId) + '&sub_type=';
        var apiBase = (window.CONFIG && window.CONFIG.YJAPI) || 'https://yjapi.wqxt.cdut.edu.cn';
        var urls = [
            '/courseapi/v3/multi-search/get-course-detail' + query,
            apiBase + '/courseapi/v3/multi-search/get-course-detail' + query
        ];

        for (var u = 0; u < urls.length; u++) {
            var res = await utils.wqxtFetchJson(urls[u], { maxRetries: 2 });
            var payload = res.ok && res.data && res.data.code === 0 ? res.data.data : null;
            if (!payload) continue;

            var flat = [];
            function flattenSubs(obj) {
                if (!obj || typeof obj !== 'object') return;
                if (Array.isArray(obj)) {
                    for (var i = 0; i < obj.length; i++) {
                        if (obj[i] && typeof obj[i] === 'object') {
                            if (obj[i].id && obj[i].sub_title) flat.push(obj[i]);
                            else flattenSubs(obj[i]);
                        }
                    }
                } else {
                    for (var k in obj) {
                        if (obj.hasOwnProperty(k)) flattenSubs(obj[k]);
                    }
                }
            }

            var source = (payload.auto_chapter && payload.origin_sub_list)
                ? payload.origin_sub_list : payload.sub_list;
            if (source) flattenSubs(source);

            var seen = {};
            var out = [];
            for (var fi = 0; fi < flat.length; fi++) {
                var e = flat[fi];
                if (!e.id || e.type === 'chapter' || seen[e.id]) continue;
                seen[e.id] = true;
                out.push(e);
            }
            if (out.length > 0) return out;
        }
        return null;
    }

    function extractFromVueState() {
        function flattenLiveObj(obj) {
            var items = [];
            function walk(val) {
                if (Array.isArray(val)) {
                    for (var i = 0; i < val.length; i++) {
                        if (val[i] && typeof val[i] === 'object' && val[i].type !== 'chapter') items.push(val[i]);
                    }
                } else if (typeof val === 'object' && val !== null) {
                    var keys = Object.keys(val);
                    for (var j = 0; j < keys.length; j++) walk(val[keys[j]]);
                }
            }
            walk(obj);
            return items.length > 0 ? items : null;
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
                    var r = searchVm(vm.$children[k]);
                    if (r) return r;
                }
            }
            return null;
        }
        var allEls = document.querySelectorAll('*');
        for (var i = 0; i < allEls.length; i++) {
            var el = allEls[i];
            if (el.__vue__) {
                var r = searchVm(el.__vue__);
                if (r) return r;
            }
        }
        return null;
    }

    function getLessonUrl(item) {
        var params = 'course_id=' + courseId + '&sub_id=' + item.id + '&tenant_code=' + tenantCode;
        return (item.type === 'video' ? '/videoroom?' : '/livingroom?') + params;
    }

    // ========== 批量 Tab ==========
    function renderBatchTab() {
        if (!isCoursePage) {
            contentArea.innerHTML =
                '<div style="text-align:center;padding:40px 20px;color:#999;">' +
                '<div style="font-size:48px;margin-bottom:16px;">📦</div>' +
                '<p style="font-size:16px;margin-bottom:8px;">批量下载需要在<strong>课程目录页</strong>使用</p>' +
                '<p style="font-size:13px;">当前页面: ' + utils.escapeHtml(pageUrl) + '</p>' +
                (isLessonPage && courseId
                    ? '<a href="/coursedetail?course_id=' + courseId + '&tenant_code=' + tenantCode +
                      '" style="display:inline-block;margin-top:12px;padding:8px 20px;background:#1890ff;color:#fff;text-decoration:none;border-radius:6px;">前往课程目录页</a>'
                    : '') +
                '</div>';
            setFooter('<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 20px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            return;
        }
        loadBatchLessons();
    }

    async function loadBatchLessons() {
        contentArea.innerHTML = '<div style="text-align:center;padding:30px;color:#1890ff;">⏳ 正在获取课程列表...</div>';
        setFooter('');

        var lessonItems = await fetchCourseFromApi();
        if (!lessonItems || lessonItems.length === 0) {
            lessonItems = extractFromVueState();
        }
        if (!lessonItems || lessonItems.length === 0) {
            contentArea.innerHTML =
                '<div style="text-align:center;padding:40px 20px;color:#ff4d4f;">' +
                '<div style="font-size:32px;margin-bottom:8px;">❌</div>未获取到课程数据<br>' +
                '<span style="font-size:13px;color:#999;">请确认当前是课程详情页（URL 含 coursedetail），刷新后重试</span></div>';
            setFooter(
                '<button id="wqt-batch-retry" style="padding:6px 20px;cursor:pointer;color:#fff;background:#1890ff;border:none;border-radius:4px;">重试</button>' +
                '<button id="wqt-batch-close" style="padding:6px 20px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            document.getElementById('wqt-batch-retry').onclick = loadBatchLessons;
            document.getElementById('wqt-batch-close').onclick = closePopup;
            return;
        }

        cachedLessonItems = lessonItems;
        renderLessonList(lessonItems);
    }

    function renderLessonList(lessonItems) {
        var hasIdCount = 0;
        var rows = '';
        for (var r = 0; r < lessonItems.length; r++) {
            var item = lessonItems[r];
            if (item.id) hasIdCount++;
            var title = item.sub_title || ('课节 #' + item.id);
            var teacher = item.lecturer_name || '';
            var room = item.room_name || '';
            var subIdDisplay = item.id ? (' [ID:' + item.id + ']') : ' <span style="color:#ff7875;">[缺ID]</span>';
            rows +=
                '<tr style="border-bottom:1px solid #f5f5f5;">' +
                '<td style="padding:6px 8px;"><input type="checkbox" class="wqt-lesson-chk" checked data-index="' + r + '"' +
                (!item.id ? ' disabled title="缺少 sub_id"' : '') + '></td>' +
                '<td style="padding:6px 8px;">' + utils.escapeHtml(title) + '<span style="color:#aaa;font-size:11px;">' + subIdDisplay + '</span></td>' +
                '<td style="padding:6px 8px;">' + utils.escapeHtml(teacher) + '</td>' +
                '<td style="padding:6px 8px;font-size:12px;color:#999;">' + utils.escapeHtml(room) + '</td>' +
                '<td style="padding:6px 8px;" class="wqt-status-cell">⏳ 待处理</td>' +
                '</tr>';
        }

        contentArea.innerHTML =
            '<div style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">' +
            '<span style="font-weight:bold;">📚 共 ' + lessonItems.length + ' 节课</span>' +
            '<label style="font-size:13px;cursor:pointer;color:#1890ff;">' +
            '<input type="checkbox" id="wqt-select-all" checked style="margin-right:4px;">全选</label>' +
            '</div>' +
            '<div style="max-height:300px;overflow-y:auto;border:1px solid #f0f0f0;border-radius:6px;">' +
            '<table style="width:100%;border-collapse:collapse;text-align:left;font-size:13px;">' +
            '<thead><tr style="background:#fafafa;position:sticky;top:0;">' +
            '<th style="padding:6px 8px;width:36px;"></th>' +
            '<th style="padding:6px 8px;">课节</th>' +
            '<th style="padding:6px 8px;">教师</th>' +
            '<th style="padding:6px 8px;">教室</th>' +
            '<th style="padding:6px 8px;width:140px;">状态</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table></div>';

        setFooter(
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;width:100%;">' +
            '<span style="font-size:13px;color:#999;">可选: ' + hasIdCount + ' 节</span>' +
            '<select id="wqt-merge-mode" style="padding:4px 6px;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;color:#666;background:#fff;cursor:pointer;">' +
            '<option value="merge">合并PDF</option><option value="separate">分开PDF</option></select>' +
            '<span style="flex:1;"></span>' +
            '<button id="wqt-toggle-all" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;">反选</button>' +
            '<button id="wqt-batch-ppt" style="padding:7px 14px;cursor:pointer;color:#fff;background:#1890ff;border:none;border-radius:4px;font-size:13px;font-weight:bold;">📄 导出PPT</button>' +
            '<button id="wqt-batch-video-btn" style="padding:7px 14px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;font-size:13px;font-weight:bold;">🎬 视频直链</button>' +
            '<button id="wqt-batch-notes-btn" style="padding:7px 14px;cursor:pointer;color:#fff;background:#fa8c16;border:none;border-radius:4px;font-size:13px;font-weight:bold;">📝 导出笔记</button>' +
            '<button id="wqt-cancel-batch" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;font-size:13px;">关闭</button>' +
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
            for (var j = 0; j < checkboxes.length; j++) {
                if (!checkboxes[j].disabled) checkboxes[j].checked = !allChecked;
            }
            selectAllCb.checked = !allChecked;
        };
        for (var c = 0; c < checkboxes.length; c++) {
            checkboxes[c].onchange = function() {
                var allChecked = true;
                for (var j = 0; j < checkboxes.length; j++) {
                    if (!checkboxes[j].disabled && !checkboxes[j].checked) { allChecked = false; break; }
                }
                selectAllCb.checked = allChecked;
            };
        }

        document.getElementById('wqt-cancel-batch').onclick = closePopup;
        document.getElementById('wqt-batch-ppt').onclick = function() { batchExportPpt(lessonItems); };
        document.getElementById('wqt-batch-video-btn').onclick = function() { batchExportVideos(lessonItems); };
        document.getElementById('wqt-batch-notes-btn').onclick = function() { batchExportNotes(lessonItems); };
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

    function disableBatchButtons() {
        var btns = footer.querySelectorAll('button');
        for (var b = 0; b < btns.length; b++) {
            if (btns[b].id !== 'wqt-cancel-batch') {
                btns[b].disabled = true;
                btns[b].style.opacity = '0.5';
                btns[b].style.cursor = 'not-allowed';
            }
        }
    }

    function updateBatchStatus(index, text, color) {
        var cells = contentArea.querySelectorAll('.wqt-status-cell');
        if (cells[index]) {
            cells[index].textContent = text;
            cells[index].style.color = color;
        }
    }

    async function batchExportPpt(lessonItems) {
        var selected = getSelectedLessons(lessonItems);
        if (selected.length === 0) { alert('请至少选择一节课。'); return; }

        var mergeSelect = document.getElementById('wqt-merge-mode');
        window.__wqt_merge_mode = mergeSelect ? mergeSelect.value : 'merge';

        disableBatchButtons();
        window.__wqt_batch_active = true;
        var token = newCancelToken();

        var tasks = selected.map(function(s) {
            return async function() {
                if (token.cancelled || !window.__wqt_batch_active) return null;
                updateBatchStatus(s.idx, '🔄 获取列表...', '#faad14');
                var title = s.item.sub_title || ('课节 #' + s.item.id);
                var apiUrls = await ppt.fetchPptUrlsByApi(s.item.id);
                var pptUrls = [];
                var failReason = '无';
                if (apiUrls && apiUrls.length > 0) {
                    pptUrls = apiUrls;
                } else if (!token.cancelled) {
                    var res = await ppt.loadLessonInIframe(getLessonUrl(s.item), function() { return window.__wqt_batch_active; });
                    pptUrls = res.urls || [];
                    failReason = res.status || '无';
                }
                updateBatchStatus(
                    s.idx,
                    pptUrls.length > 0 ? ('✅ ' + pptUrls.length + ' 页') : ('❌ ' + failReason),
                    pptUrls.length > 0 ? '#52c41a' : '#ff7875'
                );
                return { label: title + (s.item.lecturer_name ? ' — ' + s.item.lecturer_name : ''), pptUrls: pptUrls };
            };
        });

        var results = await utils.runParallel(tasks, 2, function(done, total) {
            setFooter(
                '<span style="flex:1;font-size:13px;">⏳ 拉取PPT列表: ' + done + '/' + total + ' 节</span>' +
                '<button id="wqt-abort-list" style="padding:5px 12px;cursor:pointer;color:#ff4d4f;background:#fff;border:1px solid #ff4d4f;border-radius:4px;font-size:12px;">⏹ 中止</button>'
            );
            var ab = document.getElementById('wqt-abort-list');
            if (ab) ab.onclick = cancelActiveTasks;
        }, function() { return window.__wqt_batch_active && !token.cancelled; });

        if (!window.__wqt_batch_active || token.cancelled) {
            setFooter('<span style="flex:1;font-size:13px;color:#999;">⏹ 已中止</span><button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            return;
        }

        var validResults = results.filter(function(r) { return r && r.pptUrls && r.pptUrls.length > 0; });
        if (validResults.length === 0) {
            setFooter('<span style="flex:1;font-size:13px;color:#ff4d4f;">❌ 没有找到可下载的课件</span><button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            window.__wqt_batch_active = false;
            return;
        }

        var courseTitle = (document.title || '问渠学堂导出课件').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        await batchGenerateAndSave(validResults, courseTitle);
        window.__wqt_batch_active = false;
    }

    async function batchExportVideos(lessonItems) {
        var selected = getSelectedLessons(lessonItems);
        if (selected.length === 0) { alert('请至少选择一节课。'); return; }
        var valid = selected.filter(function(s) { return s.item.id; });
        if (valid.length === 0) { alert('所选课节缺少 ID。'); return; }

        disableBatchButtons();
        window.__wqt_batch_active = true;
        var token = newCancelToken();

        var tasks = valid.map(function(s) {
            return async function() {
                if (token.cancelled || !window.__wqt_batch_active) return null;
                updateBatchStatus(s.idx, '🔄 提取视频...', '#722ed1');
                var label = s.item.sub_title || ('课节 #' + s.item.id);
                var vRes = await video.fetchLessonVideos(courseId, s.item.id, false, tenantCode);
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
                    durationSec: vRes.durationSec || 0,
                    courseTitle: vRes.courseTitle || utils.extractCourseName(),
                    streams: vRes.streams || [],
                    msg: vRes.msg || ''
                };
            };
        });

        var results = await utils.runParallel(tasks, 1, function(done, total) {
            setFooter(
                '<span style="flex:1;font-size:13px;color:#722ed1;">⏳ 提取视频直链: ' + done + '/' + total + ' 节</span>' +
                '<button id="wqt-abort-vid" style="padding:5px 12px;cursor:pointer;color:#ff4d4f;background:#fff;border:1px solid #ff4d4f;border-radius:4px;font-size:12px;">⏹ 中止</button>'
            );
            var ab = document.getElementById('wqt-abort-vid');
            if (ab) ab.onclick = cancelActiveTasks;
        }, function() { return window.__wqt_batch_active && !token.cancelled; });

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

        var currentPref = localStorage.getItem('wqt_video_stream_pref') || 'teacher';

        var rowsHtml = '';
        for (var ri = 0; ri < validResults.length; ri++) {
            var item = validResults[ri];
            var streamLines = '';
            for (var si = 0; si < item.streams.length; si++) {
                var st = item.streams[si];
                var badgeBg = st.isLive ? '#fa8c16' : '#722ed1';
                var isLiveFmt = st.format === 'M3U8' || st.format === 'FLV';
                streamLines +=
                    '<div style="display:flex;align-items:center;gap:6px;margin-top:6px;">' +
                    '<span style="padding:1px 6px;border-radius:3px;background:' + badgeBg + ';color:#fff;font-size:11px;white-space:nowrap;">' + utils.escapeHtml(st.format) + '</span>' +
                    '<span style="font-size:12px;color:#666;white-space:nowrap;">' + utils.escapeHtml(st.label) + '</span>' +
                    '<input type="text" readonly class="wqt-bv-input" value="' + utils.escapeHtml(st.url) + '" ' +
                    '  style="flex:1;min-width:0;padding:4px 6px;border:1px solid #e8e8e8;border-radius:4px;font-size:11px;color:#555;background:#fff;font-family:Consolas,monospace;" />' +
                    '<button class="wqt-bv-copy" data-ri="' + ri + '" data-si="' + si + '" style="padding:3px 8px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;font-size:11px;white-space:nowrap;">复制</button>' +
                    (st.format === 'MP4'
                        ? '<button class="wqt-bv-dl" data-ri="' + ri + '" data-si="' + si + '" style="padding:3px 8px;cursor:pointer;color:#fff;background:#52c41a;border:none;border-radius:4px;font-size:11px;white-space:nowrap;">下载</button>'
                        : '') +
                    (isLiveFmt
                        ? '<button class="wqt-bv-ff" data-ri="' + ri + '" data-si="' + si + '" style="padding:3px 8px;cursor:pointer;color:#fff;background:#fa8c16;border:none;border-radius:4px;font-size:11px;white-space:nowrap;">FFmpeg</button>'
                        : '') +
                    '</div>';
            }
            rowsHtml +=
                '<div style="padding:10px 12px;border-bottom:1px solid #f0f0f0;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                '  <span style="font-weight:bold;color:#333;font-size:13px;">' + utils.escapeHtml(item.label) +
                (item.teacher ? ' <span style="font-weight:normal;color:#999;">— ' + utils.escapeHtml(item.teacher) + '</span>' : '') + '</span>' +
                (item.duration ? '<span style="font-size:11px;color:#999;white-space:nowrap;">' + utils.escapeHtml(item.duration) + '</span>' : '') +
                '</div>' + streamLines + '</div>';
        }

        contentArea.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">' +
            '<span style="font-weight:bold;color:#333;">🎬 已提取 ' + validResults.length + ' 节课（' + totalStreams + ' 条直链）</span>' +
            '<label style="font-size:12px;color:#666;display:flex;align-items:center;gap:6px;">流优先级:' +
            '<select id="wqt-bv-pref" style="padding:3px 6px;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;background:#fff;">' +
            '<option value="teacher"' + (currentPref === 'teacher' ? ' selected' : '') + '>优先教师主画面</option>' +
            '<option value="composite"' + (currentPref === 'composite' ? ' selected' : '') + '>优先 1080P 合成画面</option>' +
            '</select></label>' +
            '</div>' +
            '<div style="max-height:295px;overflow-y:auto;border:1px solid #f0f0f0;border-radius:6px;background:#fff;">' + rowsHtml + '</div>' +
            '<div style="margin-top:8px;font-size:12px;color:#888;">💡 「导出M3U」可直接拖入 PotPlayer / VLC 连续倍速看整门课；「导出aria2」可配合 <code>aria2c -i 文件名.txt</code> 批量下载。</div>';

        setFooter(
            '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;">' +
            '<button id="wqt-bv-back" style="padding:5px 10px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;">← 返回列表</button>' +
            '<button id="wqt-bv-refresh" style="padding:5px 10px;cursor:pointer;color:#722ed1;background:#fff;border:1px solid #722ed1;border-radius:4px;font-size:12px;">🔄 刷新签名</button>' +
            '<span style="flex:1;"></span>' +
            '<button id="wqt-bv-copy-all" style="padding:6px 10px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:4px;font-size:12px;font-weight:bold;">📋 复制全部</button>' +
            '<button id="wqt-bv-export-txt" style="padding:6px 10px;cursor:pointer;color:#fff;background:#1890ff;border:none;border-radius:4px;font-size:12px;">📄 导出TXT</button>' +
            '<button id="wqt-bv-export-aria2" style="padding:6px 10px;cursor:pointer;color:#fff;background:#52c41a;border:none;border-radius:4px;font-size:12px;">📦 导出aria2</button>' +
            '<button id="wqt-bv-export-m3u" style="padding:6px 10px;cursor:pointer;color:#fff;background:#13c2c2;border:none;border-radius:4px;font-size:12px;">🎵 导出M3U</button>' +
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 10px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;font-size:12px;">关闭</button>' +
            '</div>'
        );

        var prefSel = document.getElementById('wqt-bv-pref');
        if (prefSel) {
            prefSel.onchange = function() {
                currentPref = this.value;
                localStorage.setItem('wqt_video_stream_pref', currentPref);
            };
        }

        var inputs = contentArea.querySelectorAll('.wqt-bv-input');
        for (var ii = 0; ii < inputs.length; ii++) {
            inputs[ii].onclick = function() { this.select(); };
        }

        var copyBtns = contentArea.querySelectorAll('.wqt-bv-copy');
        for (var cb = 0; cb < copyBtns.length; cb++) {
            copyBtns[cb].onclick = function() {
                var btn = this;
                var st = validResults[parseInt(btn.getAttribute('data-ri'), 10)].streams[parseInt(btn.getAttribute('data-si'), 10)];
                if (!st) return;
                utils.copyTextToClipboard(st.url).then(function(ok) {
                    btn.textContent = ok ? '已复制' : '失败';
                    setTimeout(function() { btn.textContent = '复制'; }, 1500);
                });
            };
        }

        var dlBtns = contentArea.querySelectorAll('.wqt-bv-dl');
        for (var db = 0; db < dlBtns.length; db++) {
            dlBtns[db].onclick = function() {
                var item = validResults[parseInt(this.getAttribute('data-ri'), 10)];
                var st = item.streams[parseInt(this.getAttribute('data-si'), 10)];
                if (!st) return;
                utils.downloadUrlDirect(st.url, utils.makeVideoFilename(courseTitle, item.label, st.label, st.format, item.streams.length));
            };
        }

        var ffBtns = contentArea.querySelectorAll('.wqt-bv-ff');
        for (var fb = 0; fb < ffBtns.length; fb++) {
            fbBtns[fb].onclick = function() {
                var btn = this;
                var item = validResults[parseInt(btn.getAttribute('data-ri'), 10)];
                var st = item.streams[parseInt(btn.getAttribute('data-si'), 10)];
                if (!st) return;
                var cmd = video.buildFfmpegCmd(st.url, utils.makeVideoFilename(courseTitle, item.label, st.label, 'mp4', item.streams.length));
                utils.copyTextToClipboard(cmd).then(function(ok) {
                    btn.textContent = ok ? '已复制' : '失败';
                    setTimeout(function() { btn.textContent = 'FFmpeg'; }, 1500);
                });
            };
        }

        document.getElementById('wqt-bv-copy-all').onclick = function() {
            var btn = this;
            var lines = validResults.map(function(r) {
                var p = video.pickPreferredStream(r.streams, currentPref);
                return p ? p.url : '';
            }).filter(Boolean);
            utils.copyTextToClipboard(lines.join('\n')).then(function(ok) {
                btn.textContent = ok ? ('✅ 已复制 ' + lines.length + ' 条') : '⚠️ 失败';
                setTimeout(function() { btn.textContent = '📋 复制全部'; }, 2000);
            });
        };

        document.getElementById('wqt-bv-export-txt').onclick = function() {
            var txt = video.buildVideoTxt(validResults, courseTitle);
            utils.triggerDownload(new Blob([txt], { type: 'text/plain;charset=utf-8' }), utils.makeSafeFilename(courseTitle, 80) + '_视频直链.txt');
        };

        document.getElementById('wqt-bv-export-aria2').onclick = function() {
            var content = video.buildVideoAria2(validResults, courseTitle, currentPref);
            utils.triggerDownload(new Blob([content], { type: 'text/plain;charset=utf-8' }), utils.makeSafeFilename(courseTitle, 80) + '_aria2.txt');
        };

        document.getElementById('wqt-bv-export-m3u').onclick = function() {
            var m3u = video.buildVideoM3u(validResults, courseTitle, currentPref);
            utils.triggerDownload(new Blob([m3u], { type: 'audio/x-mpegurl;charset=utf-8' }), utils.makeSafeFilename(courseTitle, 80) + '.m3u');
        };

        document.getElementById('wqt-bv-refresh').onclick = function() {
            for (var k = 0; k < validResults.length; k++) video.resignStreams(validResults[k].streams, tenantCode);
            renderBatchVideoResults(validResults, courseTitle, lessonItems);
        };

        document.getElementById('wqt-bv-back').onclick = function() { renderLessonList(lessonItems); };
    }

    async function batchExportNotes(lessonItems) {
        var selected = getSelectedLessons(lessonItems);
        if (selected.length === 0) { alert('请至少选择一节课。'); return; }
        var valid = selected.filter(function(s) { return s.item.id; });
        if (valid.length === 0) { alert('所选课节无法提取笔记。'); return; }

        disableBatchButtons();
        window.__wqt_batch_active = true;
        var token = newCancelToken();
        var includeVoice = localStorage.getItem('wqt_notes_voice') !== 'false';

        var tasks = valid.map(function(s) {
            return async function() {
                if (token.cancelled || !window.__wqt_batch_active) return null;
                updateBatchStatus(s.idx, '🔄 提取笔记...', '#faad14');
                var label = s.item.sub_title || ('课节 #' + s.item.id);
                var nData = await notesMod.fetchLessonNotesByApi(courseId, s.item.id, { includeVoice: includeVoice });
                if (nData && nData.hasContent) {
                    var tags = [];
                    if (nData.hasSummary) tags.push('摘要');
                    if (nData.hasVoice) tags.push('语音');
                    if (nData.hasWords && tags.length === 0) tags.push('热词');
                    updateBatchStatus(s.idx, '✅ ' + (tags.join('+') || '已提取'), '#52c41a');
                    return {
                        label: label,
                        teacher: s.item.lecturer_name || '',
                        md: notesMod.formatNotesAsMarkdown(nData, label, includeVoice),
                        srtSegments: nData.srtSegments || []
                    };
                }
                updateBatchStatus(s.idx, '⚠️ 无内容', '#ff7875');
                return null;
            };
        });

        var results = await utils.runParallel(tasks, 1, function(done, total) {
            setFooter(
                '<span style="flex:1;font-size:13px;">⏳ 提取笔记 (纯API): ' + done + '/' + total + ' 节</span>' +
                '<button id="wqt-abort-notes" style="padding:5px 12px;cursor:pointer;color:#ff4d4f;background:#fff;border:1px solid #ff4d4f;border-radius:4px;font-size:12px;">⏹ 中止</button>'
            );
            var ab = document.getElementById('wqt-abort-notes');
            if (ab) ab.onclick = cancelActiveTasks;
        }, function() { return window.__wqt_batch_active && !token.cancelled; });

        var successResults = results.filter(function(r) { return !!r; });
        if (successResults.length === 0) {
            setFooter(
                '<span style="flex:1;font-size:13px;color:#ff4d4f;">❌ 未提取到任何笔记</span>' +
                '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            window.__wqt_batch_active = false;
            return;
        }

        var courseTitle = (document.title || '课程笔记').replace(/[_\-]\s*问渠学堂.*$/, '').trim();
        var allMd = '# ' + courseTitle + '\n\n';
        var srtItems = [];
        for (var i = 0; i < successResults.length; i++) {
            allMd += '\n---\n\n' + successResults[i].md;
            if (successResults[i].srtSegments && successResults[i].srtSegments.length > 0) {
                srtItems.push(successResults[i]);
            }
        }

        var safeName = utils.makeSafeFilename(courseTitle, 80) + '_全部笔记.md';
        utils.triggerDownload(new Blob(['\ufeff' + allMd], { type: 'text/markdown;charset=utf-8' }), safeName);

        setFooter(
            '<span style="flex:1;font-size:13px;color:#52c41a;">✅ 笔记已保存 (' + successResults.length + '/' + valid.length + '节)</span>' +
            (srtItems.length > 0
                ? '<button id="wqt-batch-srt-btn" style="padding:5px 10px;cursor:pointer;color:#fff;background:#13c2c2;border:none;border-radius:4px;font-size:12px;">💬 导出全部 SRT (' + srtItems.length + '节)</button>'
                : '') +
            '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:5px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
        );

        var batchSrtBtn = document.getElementById('wqt-batch-srt-btn');
        if (batchSrtBtn) {
            batchSrtBtn.onclick = async function() {
                batchSrtBtn.disabled = true;
                for (var k = 0; k < srtItems.length; k++) {
                    var srt = notesMod.formatNotesAsSrt(srtItems[k].srtSegments);
                    var fname = utils.makeSafeFilename(courseTitle + '_' + srtItems[k].label, 110) + '.srt';
                    await utils.triggerDownloadAsync(new Blob(['\ufeff' + srt], { type: 'text/plain;charset=utf-8' }), fname);
                }
                batchSrtBtn.textContent = '✅ 已导出 ' + srtItems.length + ' 个 SRT';
            };
        }
        window.__wqt_batch_active = false;
    }

    // ========== 单节 Tab ==========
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
        ppt.resetClickerBuffer();
        var currentCount = ppt.collectClickerUrls().length;
        var lastCount = currentCount;
        var idleTicks = 0;

        updateSingleStatus('正在后台静默缓存幻灯片，请稍候... (已缓存: ' + currentCount + ' 页)', '#faad14');

        autoClickerTimer = setInterval(function() {
            var evt = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
            nextBtn.dispatchEvent(evt);

            currentCount = ppt.collectClickerUrls().length;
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
                var urls = ppt.collectClickerUrls();
                updateSingleStatus('✅ 缓存完成！共提取 ' + urls.length + ' 页课件。', '#52c41a');
                setFooter(
                    '<span style="flex:1;font-size:13px;color:#52c41a;">已缓存 ' + urls.length + ' 页</span>' +
                    '<button id="wqt-open-preview" style="padding:6px 14px;cursor:pointer;color:#fff;background:#1890ff;border:none;border-radius:4px;font-weight:bold;">📄 预览并导出</button>' +
                    '<button id="wqt-save-pdf-clicker" style="padding:6px 14px;cursor:pointer;color:#fff;background:#52c41a;border:none;border-radius:4px;font-weight:bold;">💾 直接保存 PDF</button>' +
                    '<button id="wqt-export-notes-clicker" style="padding:6px 14px;cursor:pointer;color:#fff;background:#fa8c16;border:none;border-radius:4px;font-weight:bold;">📝 导出笔记</button>' +
                    '<button id="wqt-single-close" style="padding:6px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
                );
                document.getElementById('wqt-open-preview').onclick = function() { ppt.buildPdfPage(urls); };
                document.getElementById('wqt-save-pdf-clicker').onclick = function() { generateAndSavePdf(urls, utils.makePdfFilename()); };
                document.getElementById('wqt-export-notes-clicker').onclick = startSingleNotesExtract;
                document.getElementById('wqt-single-close').onclick = closePopup;
            }
        }, 150);
        window.__wqt_auto_timer = autoClickerTimer;
    }

    function updateSingleStatus(msg, bgColor) {
        var el = document.getElementById('wqt-single-status');
        if (el) {
            el.innerHTML = msg;
            if (bgColor) el.style.background = bgColor;
        }
    }

    function renderSingleTab() {
        if (!isLessonPage) {
            var html =
                '<div style="text-align:center;padding:40px 20px;color:#999;">' +
                '<div style="font-size:48px;margin-bottom:16px;">📄</div>' +
                '<p style="font-size:16px;margin-bottom:8px;">单节下载需要在<strong>课节播放页</strong>使用</p>' +
                '<p style="font-size:13px;">当前页面: ' + utils.escapeHtml(pageUrl) + '</p>';
            if (isCoursePage && cachedLessonItems && cachedLessonItems.length > 0) {
                html += '<div style="margin-top:20px;text-align:left;max-height:240px;overflow-y:auto;border:1px solid #f0f0f0;border-radius:6px;padding:8px;">' +
                    '<div style="font-weight:bold;margin-bottom:8px;color:#333;">📋 点击课节跳转至播放页：</div>';
                for (var i = 0; i < cachedLessonItems.length; i++) {
                    var item = cachedLessonItems[i];
                    if (!item.id) continue;
                    html += '<a href="' + getLessonUrl(item) + '" target="_blank" style="display:block;padding:6px 8px;color:#1890ff;text-decoration:none;border-bottom:1px solid #f5f5f5;font-size:13px;">' +
                        utils.escapeHtml(item.sub_title || ('课节 #' + item.id)) + (item.lecturer_name ? ' — ' + utils.escapeHtml(item.lecturer_name) : '') + '</a>';
                }
                html += '</div>';
            }
            html += '</div>';
            contentArea.innerHTML = html;
            setFooter('<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 20px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
            return;
        }

        var method = localStorage.getItem('wqt_single_method') || 'silent';
        var methodLabel = method === 'silent' ? '🚀 一键提取' : '🖱 翻页提取';
        var qCfg = ppt.getQualityConfig();
        var dedupOn = ppt.isDedupEnabled();
        var voiceOn = localStorage.getItem('wqt_notes_voice') !== 'false';

        contentArea.innerHTML =
            '<div style="text-align:center;padding:20px 0;">' +
            '<div style="font-size:40px;margin-bottom:16px;">📄</div>' +
            '<p style="font-size:16px;margin-bottom:24px;color:#333;">选择导出内容</p>' +
            '<div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;">' +
            '<button id="wqt-single-ppt" style="padding:14px 24px;cursor:pointer;color:#fff;background:#1890ff;border:none;border-radius:8px;font-size:16px;font-weight:bold;">📄 导出PPT</button>' +
            '<button id="wqt-single-video" style="padding:14px 24px;cursor:pointer;color:#fff;background:#722ed1;border:none;border-radius:8px;font-size:16px;font-weight:bold;">🎬 视频直链</button>' +
            '<button id="wqt-single-notes" style="padding:14px 24px;cursor:pointer;color:#fff;background:#fa8c16;border:none;border-radius:8px;font-size:16px;font-weight:bold;">📝 导出笔记</button>' +
            '</div>' +
            '<div style="margin-top:20px;font-size:12px;color:#999;">' +
            'PPT: ' + methodLabel + ' · ' + qCfg.label + (dedupOn ? ' · 去重开' : ' · 去重关') +
            ' · 笔记: ' + (voiceOn ? '🎤 含语音' : '不含语音') +
            ' · <a href="#" id="wqt-quick-settings" style="color:#1890ff;">设置</a>' +
            '</div></div>';

        setFooter('<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');

        document.getElementById('wqt-single-ppt').onclick = function() {
            if (method === 'silent') startSilentMode();
            else startClickerMode();
        };
        document.getElementById('wqt-single-video').onclick = startSingleVideoExtract;
        document.getElementById('wqt-single-notes').onclick = startSingleNotesExtract;
        document.getElementById('wqt-quick-settings').onclick = function(e) {
            e.preventDefault();
            settingsPanel.style.display = settingsPanel.style.display === 'none' ? 'block' : 'none';
        };
    }

    function startSilentMode() {
        window.__wqt_single_active = false;
        document.removeEventListener('click', clickHandler, true);
        cancelActiveTasks();

        contentArea.innerHTML =
            '<div id="wqt-single-status" style="padding:14px 16px;background:#e6f7ff;border-radius:8px;color:#333;font-size:14px;line-height:1.6;margin-bottom:12px;">' +
            '🚀 正在分页提取全部课件原图...</div>';
        setFooter(
            '<span style="flex:1;font-size:13px;color:#999;">提取中...</span>' +
            '<button id="wqt-cancel-single" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
        );
        document.getElementById('wqt-cancel-single').onclick = closePopup;

        function finishSilentWithUrls(urls, fromApi) {
            updateSingleStatus('✅ 成功提取 <b>' + urls.length + '</b> 页课件！', '#f6ffed');
            contentArea.innerHTML += '<div style="font-size:13px;color:#999;margin-top:8px;padding:0 4px;">' +
                (fromApi ? '已通过 API 分页获取全部 PPT 原图。' : '已从页面提取 PPT。') + '</div>';
            setFooter(
                '<span style="flex:1;font-size:13px;color:#52c41a;">已提取 ' + urls.length + ' 页</span>' +
                '<button id="wqt-open-preview" style="padding:6px 14px;cursor:pointer;color:#fff;background:#1890ff;border:none;border-radius:4px;font-weight:bold;">📄 预览并导出</button>' +
                '<button id="wqt-save-pdf-silent" style="padding:6px 14px;cursor:pointer;color:#fff;background:#52c41a;border:none;border-radius:4px;font-weight:bold;">💾 直接保存 PDF</button>' +
                '<button id="wqt-export-notes-silent" style="padding:6px 14px;cursor:pointer;color:#fff;background:#fa8c16;border:none;border-radius:4px;font-weight:bold;">📝 导出笔记</button>' +
                '<button id="wqt-single-close" style="padding:6px 12px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
            );
            document.getElementById('wqt-open-preview').onclick = function() { ppt.buildPdfPage(urls); };
            document.getElementById('wqt-save-pdf-silent').onclick = function() {
                if (subId) {
                    ppt.fetchSubTitle(subId, courseId).then(function(subTitle) {
                        generateAndSavePdf(urls, utils.makePdfFilename(subTitle || undefined));
                    });
                } else {
                    generateAndSavePdf(urls, utils.makePdfFilename());
                }
            };
            document.getElementById('wqt-export-notes-silent').onclick = startSingleNotesExtract;
            document.getElementById('wqt-single-close').onclick = closePopup;
        }

        if (subId) {
            ppt.fetchPptUrlsByApi(subId).then(function(apiUrls) {
                if (apiUrls && apiUrls.length > 0) finishSilentWithUrls(apiUrls, true);
                else {
                    updateSingleStatus('⚠️ API 未取到，回退到页面提取...', '#fff7e6');
                    setTimeout(pollSilentLegacy, 500);
                }
            });
        } else {
            setTimeout(pollSilentLegacy, 500);
        }

        var clickedTab = false;
        var legacyStart = Date.now();
        function pollSilentLegacy() {
            var res = ppt.extractPptFromCurrentPage(clickedTab);
            if (res.clickedTab && !clickedTab) {
                clickedTab = true;
                updateSingleStatus('🔄 已点击 PPT 标签页，等待渲染...', '#fff7e6');
                setTimeout(pollSilentLegacy, 1500);
                return;
            }
            if (res.urls.length > 0) {
                finishSilentWithUrls(res.urls, false);
                return;
            }
            if (Date.now() - legacyStart > 8000) {
                updateSingleStatus('⚠️ 未在页面中找到 PPT 缩略图。', '#fff2f0');
                setFooter(
                    '<button id="wqt-switch-clicker2" style="padding:6px 16px;cursor:pointer;color:#fff;background:#faad14;border:none;border-radius:4px;font-weight:bold;">🖱 切换到翻页提取</button>' +
                    '<button id="wqt-retry-silent" style="padding:6px 14px;cursor:pointer;color:#1890ff;background:#fff;border:1px solid #1890ff;border-radius:4px;">重试</button>' +
                    '<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
                );
                document.getElementById('wqt-switch-clicker2').onclick = function() {
                    localStorage.setItem('wqt_single_method', 'clicker');
                    startClickerMode();
                };
                document.getElementById('wqt-retry-silent').onclick = startSilentMode;
                return;
            }
            setTimeout(pollSilentLegacy, 800);
        }
    }

    function startClickerMode() {
        window.__wqt_single_active = true;
        pendingTarget = null;
        cancelActiveTasks();

        contentArea.innerHTML =
            '<div id="wqt-single-status" style="padding:14px 16px;background:#e6f7ff;border-radius:8px;color:#333;font-size:14px;line-height:1.6;margin-bottom:12px;">' +
            '🖱 就绪：请找到页面上的<b>「下一页 (>)」</b>按钮并<b>连续点击两次</b>以启动自动翻页缓存。</div>' +
            '<div style="font-size:13px;color:#999;padding:0 4px;">' +
            '<p>• 第一步：点击「下一页」按钮 → 状态变黄，锁定目标</p>' +
            '<p>• 第二步：再次点击同一按钮 → 确认启动，自动翻页开始</p>' +
            '<p style="margin-top:8px;"><a href="#" id="wqt-switch-silent-link" style="color:#1890ff;text-decoration:none;">切换到一键提取</a></p></div>';
        setFooter(
            '<span style="flex:1;font-size:13px;color:#999;">等待点击确认...</span>' +
            '<button id="wqt-cancel-single" style="padding:6px 14px;cursor:pointer;color:#666;background:#fff;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>'
        );
        document.getElementById('wqt-switch-silent-link').onclick = function(e) {
            e.preventDefault();
            localStorage.setItem('wqt_single_method', 'silent');
            startSilentMode();
        };
        document.getElementById('wqt-cancel-single').onclick = closePopup;
        document.addEventListener('click', clickHandler, true);
    }

    if (!ctx.isWqxtPage) {
        contentArea.innerHTML =
            '<div style="text-align:center;padding:44px 20px;color:#333;">' +
            '<div style="font-size:52px;margin-bottom:16px;">🚀</div>' +
            '<p style="font-size:17px;font-weight:bold;margin-bottom:8px;">当前不在问渠学堂页面</p>' +
            '<a href="https://education.wqxt.cdut.edu.cn/?tenant_code=21" target="_blank" style="display:inline-block;padding:12px 28px;background:#1890ff;color:#fff;text-decoration:none;border-radius:8px;font-size:15px;font-weight:bold;">进入问渠学堂</a></div>';
        setFooter('<button onclick="document.getElementById(\'wqt-close-btn\').click()" style="padding:6px 20px;cursor:pointer;color:#666;background:#f5f5f5;border:1px solid #d9d9d9;border-radius:4px;">关闭</button>');
        return;
    }

    switchTab(activeTab);
})();
