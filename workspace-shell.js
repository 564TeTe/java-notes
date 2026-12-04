/* One global navigation; context directories contain only the current view's data. */
function workspaceIcon(name, extraClass = '') {
    const paths = {
        bank:'<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Z"/><path d="M12 6v14"/>',
        memorized:'<path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8"/><path d="m9 12 4 4L21 5"/>',
        annotations:'<circle cx="12" cy="12" r="9"/><path d="M16 8v6a2 2 0 0 0 4 0M16 12a4 4 0 1 1-4-4 4 4 0 0 1 4 4"/>',
        personal:'<path d="M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8"/><path d="m16 3 5 5M10 14l-1 4 4-1 9-9a2 2 0 0 0-5-5Z"/>',
        interviews:'<path d="M20 15a3 3 0 0 1-3 3H9l-5 3v-6a3 3 0 0 1-2-3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3Z"/><path d="M7 8h8M7 12h5"/>',
        mindmap:'<rect x="3" y="9" width="6" height="6" rx="2"/><rect x="16" y="3" width="5" height="5" rx="1"/><rect x="16" y="16" width="5" height="5" rx="1"/><path d="M9 12h4V5.5h3M13 12v6.5h3"/>',
        quiz:'<path d="M3 6h3c5 0 7 12 12 12h3M3 18h3c2 0 3-2 5-5m2-2c2-3 3-5 5-5h3"/><path d="m18 3 3 3-3 3m0 6 3 3-3 3"/>',
        more:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
        backup:'<path d="M12 3v12m-4-4 4 4 4-4M5 16v5h14v-5"/>',
        resume:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
        recruitment:'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c6 4 12 4 18 0M12 12v4"/>',
        resources:'<path d="m10 13 4-4m-5 7-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 1 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 -1)"/>',
        trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
        marked:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>',
        timer:'<circle cx="12" cy="14" r="8"/><path d="M12 10v4l2.5 1.5M9.5 2h5M12 2v4m6 2 1.5-1.5"/>',
        play:'<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
        pause:'<path d="M8.5 6.5v11m7-11v11" stroke-width="3"/>',
        close:'<path d="m6 6 12 12M6 18 18 6"/>',
        portrait:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4M10 6h4"/>'
    };
    return `<svg class="workspace-icon${extraClass ? ` ${extraClass}` : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.bank}</svg>`;
}
function currentWorkspacePage() {
    if (typeof showAnnotations !== 'undefined' && showAnnotations) return 'annotations';
    if (showGlossary) return 'glossary';
    if (typeof showXiaolin !== 'undefined' && showXiaolin) return 'xiaolin';
    if (typeof showMindMap !== 'undefined' && showMindMap) return 'mindmap';
    if (showInterviewExp) return 'interviews';
    if (showResumePrep) return 'resume';
    if (showRecruitment) return 'recruitment';
    if (showResources) return 'resources';
    if (showTrash) return 'trash';
    if (showQuiz) return 'quiz';
    if (showMarkedOnly) return 'marked';
    return studySource;
}
function mobileOrientationMessage(status) {
    const messages = {
        idle: '点击“锁定竖屏”后进入全屏。',
        locking: '正在开启竖屏模式…',
        locked: '竖屏已锁定；退出全屏后锁定会结束。',
        'requires-fullscreen': '需要进入全屏才能锁定竖屏。',
        unsupported: '当前浏览器不支持竖屏锁定，可关闭手机自动旋转。',
        failed: '未能锁定竖屏，可关闭手机自动旋转。'
    };
    return messages[status.state] || messages.idle;
}
function renderMobileOrientation(status) {
    const button = document.getElementById('mobileOrientationBtn');
    const label = document.getElementById('mobileOrientationLabel');
    const hint = document.getElementById('mobileOrientationStatus');
    if (!button || !label || !hint) return;
    button.hidden = hint.hidden = !status.mobile;
    button.disabled = status.state === 'locking' || status.state === 'unsupported';
    label.textContent = status.state === 'locked' && status.fullscreen ? '退出全屏' : '锁定竖屏';
    hint.textContent = mobileOrientationMessage(status);
}
function controlMobileOrientation() {
    const controller = window.MobileOrientation;
    if (!controller) return Promise.resolve();
    const before = controller.getStatus();
    const exiting = before.state === 'locked' && before.fullscreen;
    // Start the fullscreen request inside the click handler, before any await.
    return (exiting ? controller.exit() : controller.enable()).then(status => {
        renderMobileOrientation(status);
        toast(exiting && status.state === 'idle' ? '已退出全屏' : mobileOrientationMessage(status));
    });
}
function navigateWorkspace(page) {
    closeMorePanel(); closeCategoryPanel();
    document.querySelector('.sidebar').classList.remove('drawer-open');
    document.getElementById('drawerOverlay').classList.remove('show');
    if (page === 'quiz' && currentWorkspacePage() === 'quiz') return;
    if (page === 'portrait') { controlMobileOrientation(); return; }
    if (page === 'more') { openMorePanel(); return; }
    if (page === 'backup') { openBackupModal(); return; }
    if (page === 'annotations') { openAnnotations(); return; }
    let referenceReturnScroll;
    if (typeof showAnnotations !== 'undefined' && showAnnotations) {
        if (page === annotationState.returnPage) { returnFromAnnotations(); return; }
        referenceReturnScroll = annotationState.returnScroll;
        showAnnotations = false;
    }
    if (page === 'glossary') { openGlossary(referenceReturnScroll); return; }
    if (showGlossary) {
        if (page === glossaryState.returnPage) { returnFromGlossary(); return; }
        showGlossary = false;
    }
    window.GlossaryHighlighter?.close();
    if (page === 'bank' || page === 'personal' || page === 'memorized') { openStudy(page); return; }
    if (page === 'quiz') {
        if (showInterviewExp) startInterviewQuiz(getInterviewFilteredQuestions().map(n => n.id), (interviewCompany === 'all' ? '全部公司' : interviewCompany) + ' 面经');
        else startQuiz(studySource);
        return;
    }
    resetStudyModes(); clearStudyFilters();
    if (typeof showXiaolin !== 'undefined') showXiaolin = page === 'xiaolin';
    if (typeof showMindMap !== 'undefined') showMindMap = page === 'mindmap';
    showInterviewExp = page === 'interviews'; showResumePrep = page === 'resume';
    showRecruitment = page === 'recruitment'; showResources = page === 'resources';
    showTrash = page === 'trash'; showMarkedOnly = page === 'marked';
    buildCategoryBtns(); renderAll(); window.scrollTo({ top: 0 });
}
function renderWorkspaceShell() {
    const page = currentWorkspacePage();
    document.body.dataset.workspace = page;
    document.body.classList.toggle('context-directory', ['bank','personal','memorized','marked'].includes(page));
    document.querySelectorAll('[data-workspace-link]').forEach(button => {
        const key = button.dataset.workspaceLink;
        const active = key === page || (key === 'more' && ['xiaolin','memorized','mindmap','glossary','annotations','resume','recruitment','resources','trash','marked'].includes(page));
        button.classList.toggle('active', active);
        button.setAttribute('aria-current', active ? 'page' : 'false');
    });
    const title = document.getElementById('mainTitle').textContent || 'Java 面试工作台';
    document.getElementById('topbarTitle').textContent = title;
    document.querySelector('.mobile-topbar').setAttribute('aria-label', title);
    const input = document.getElementById('searchInput');
    input.placeholder = showTrash ? '搜索回收站内容' : studySource === 'memorized' ? '搜索已背题目、答案或题号' : studySource === 'bank' ? '搜索题目、答案或题号' : '搜索我的笔记';
    input.setAttribute('aria-label', input.placeholder);
    const categoryTitle = document.querySelector('.category-wrap .label');
    categoryTitle.textContent = '知识分类';
    document.querySelectorAll('#categoryBtns [data-cat]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.cat === activeCategory);
        btn.setAttribute('aria-current', btn.dataset.cat === activeCategory ? 'page' : 'false');
    });
    const badge = document.getElementById('workspaceTrashCount');
    if (badge) { badge.textContent = getDeletedNotes().length || ''; badge.hidden = !getDeletedNotes().length; }
    WorkspaceControls.enhance();
}
function initWorkspaceShell() {
    const header = document.createElement('header');
    header.className = 'workspace-header';
    const topArtwork = '<div class="workspace-top-art" aria-hidden="true"><img src="./assets/themes/tatsumaki-panorama.png" alt="" width="3840" height="1600" decoding="async"></div>';
    const timerControls = `<div class="workspace-timer" data-timer-controls data-state="idle">
        <button type="button" data-timer-open aria-label="设置刷题倒计时" aria-haspopup="dialog" aria-controls="studyTimerDialog" title="设置刷题倒计时">
            ${workspaceIcon('timer')}<span data-timer-readout>25:00</span>
        </button>
        <button type="button" data-timer-toggle title="开始计时">
            ${workspaceIcon('play', 'timer-play')}${workspaceIcon('pause', 'timer-pause')}<span class="visually-hidden" data-timer-action-label>开始计时</span>
        </button>
    </div>`;
    header.innerHTML = `<a class="workspace-brand" href="#" aria-label="面试工作台，返回题库" data-workspace-link="bank"><span><img class="workspace-brand-icon" src="./icon.svg" alt="" width="36" height="36"><img class="workspace-brand-art" src="./assets/themes/tatsumaki-brand.png" alt="" width="539" height="539" decoding="async"></span><strong>面试工作台</strong></a><nav aria-label="功能导航">${[['bank','题库'],['xiaolin','小林java'],['memorized','已背区'],['personal','我的笔记'],['interviews','公司面经'],['quiz','随机抽查'],['resume','简历准备'],['recruitment','秋招专区'],['resources','学习资源'],['mindmap','Java 学习'],['glossary','术语词典'],['annotations','注解专区']].map(([id,label])=>`<button data-workspace-link="${id}">${label}</button>`).join('')}</nav>${topArtwork}${timerControls}<div class="workspace-tools"><button data-workspace-link="trash">回收站 <small id="workspaceTrashCount" hidden></small></button><button data-workspace-link="backup">本地备份</button></div>`;
    document.body.prepend(header);
    const mobileTitle = document.getElementById('topbarTitle');
    mobileTitle.insertAdjacentHTML('beforebegin', topArtwork);
    mobileTitle.insertAdjacentHTML('afterend', timerControls);
    window.WorkspaceTimer?.init();
    const sideTitle = document.createElement('div');
    sideTitle.className = 'workspace-directory-title'; sideTitle.innerHTML = `<h2>知识目录</h2><button class="workspace-marked-link" data-workspace-link="marked">${workspaceIcon('marked')}重点复习</button>`;
    document.querySelector('.sidebar').prepend(sideTitle);
    const search = document.querySelector('.search-wrap');
    document.querySelector('.main-header').appendChild(search);
    const bottom = document.querySelector('.mobile-bottombar');
    bottom.innerHTML = [['bank','题库'],['personal','笔记'],['interviews','面经'],['quiz','抽查'],['more','更多']].map(([id,label])=>`<button class="nav-item" data-workspace-link="${id}"><span class="nav-icon" aria-hidden="true">${workspaceIcon(id)}</span>${label}</button>`).join('');
    document.querySelector('.more-grid').innerHTML = [['xiaolin','小林java'],['memorized','已背区'],['resume','简历准备'],['recruitment','秋招专区'],['resources','学习资源'],['mindmap','Java 学习'],['glossary','术语词典'],['annotations','注解专区'],['trash','回收站'],['marked','重点复习'],['backup','本地备份'],['portrait','锁定竖屏']].map(([id,label])=>`<button data-workspace-link="${id}"${id==='portrait'?' id="mobileOrientationBtn" aria-describedby="mobileOrientationStatus" hidden':''}>${workspaceIcon(id)}${id==='portrait'?`<span id="mobileOrientationLabel">${label}</span>`:label}</button>`).join('');
    window.MobileOrientation?.subscribe?.(renderMobileOrientation);
    document.addEventListener('click', e => {
        const button = e.target.closest('[data-workspace-link]');
        if (!button) return;
        e.preventDefault(); navigateWorkspace(button.dataset.workspaceLink);
    });
    document.querySelector('.backup-status-icon').innerHTML = workspaceIcon('backup');
    const closeEditor = document.createElement('button');
    closeEditor.type = 'button'; closeEditor.className = 'editor-close';
    closeEditor.setAttribute('aria-label', '关闭编辑器');
    closeEditor.innerHTML = workspaceIcon('close');
    closeEditor.addEventListener('click', closeAddModal);
    document.querySelector('#addModal .modal').prepend(closeEditor);
    WorkspaceControls.init();
    updateMobileNavActive = renderWorkspaceShell;
    const previousRender = renderAll;
    renderAll = function() { previousRender(); renderWorkspaceShell(); };
    renderAll();
}
