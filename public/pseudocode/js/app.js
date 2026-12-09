// ============================================================
// PseudoCode GI1-2 — Main Application Controller
// Pr. TAHA Anass — FSA-Taroudant
// ============================================================

var PseudoCode = PseudoCode || {};

(function () {
    'use strict';

    let editor = null;
    let interpreter = null;
    let snapshots = [];
    let currentStep = -1;
    let executionState = 'idle'; // 'idle' | 'running' | 'paused' | 'finished'
    let stepAdvanceResolver = null;
    let pendingLireResolver = null;
    let estimatedSteps = 1;

    const SVG_PLAY = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
    const SVG_PAUSE = '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';
    const SVG_SUN = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
    const SVG_MOON = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>';
    const SVG_FILE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>';
    const SVG_CLOSE = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';

    let openTabs = [];
    let activeTabId = null;
    let scratchCounter = 1;
    let uiZoom = 1;
    let editorFontSize = 13.5;

    // DOM Elements
    let elements = {};

    function init() {
        cacheDOMElements();
        initTheme();
        initZoomAndFont();
        initEditor();
        initExamplesList();
        initShortcuts();
        initSnippetsToggle();
        initHistoryControls();
        initRetractableSidebar();
        initResizers();
        initExecutionControls();
        initLireModal();
        initHelpModal();
        initAboutModal();
        initSettingsModal();
        initGlobalShortcuts();
        initTabs();
    }

    function cacheDOMElements() {
        elements = {
            appContainer: document.getElementById('app-container'),
            sidebar: document.getElementById('sidebar'),
            btnActivityExplorer: document.getElementById('btn-activity-explorer'),
            btnToggleSidebar: document.getElementById('btn-toggle-sidebar'),
            btnOpenSidebar: document.getElementById('btn-open-sidebar'),
            btnUndo: document.getElementById('btn-undo'),
            btnRedo: document.getElementById('btn-redo'),
            examplesList: document.getElementById('examples-list'),
            themeToggle: document.getElementById('theme-toggle'),
            themeIcon: document.getElementById('theme-icon'),
            btnToggleSnippets: document.getElementById('btn-toggle-snippets'),
            shortcutsBar: document.getElementById('shortcuts-bar'),
            editorPane: document.getElementById('editor-pane'),
            editorTabs: document.getElementById('editor-tabs'),
            btnNewTab: document.getElementById('btn-new-tab'),
            codeTextarea: document.getElementById('code-input'),
            codeHighlight: document.getElementById('code-highlight'),
            lineNumbers: document.getElementById('line-numbers'),
            activeLineMarker: document.getElementById('active-line-marker'),
            resizerHorizontal: document.getElementById('resizer-horizontal'),
            outputPane: document.getElementById('output-pane'),
            variablesSection: document.getElementById('variables-section'),
            resizerVertical: document.getElementById('resizer-vertical'),
            consoleSection: document.getElementById('console-section'),
            btnRun: document.getElementById('btn-run'),
            btnPrev: document.getElementById('btn-prev'),
            btnPlay: document.getElementById('btn-play'),
            btnNext: document.getElementById('btn-next'),
            btnReset: document.getElementById('btn-reset'),
            speedSelect: document.getElementById('speed-select'),
            timelineSlider: document.getElementById('timeline-slider'),
            stepBadge: document.getElementById('step-badge'),
            statusCursorPos: document.getElementById('status-cursor-pos'),
            statusExecState: document.getElementById('status-exec-state'),
            variablesContent: document.getElementById('variables-content'),
            consoleOutput: document.getElementById('console-output'),
            btnClearConsole: document.getElementById('btn-clear-console'),
            // LIRE Modal
            modalLire: document.getElementById('modal-lire'),
            modalLireVarName: document.getElementById('modal-lire-var-name'),
            modalLireVarType: document.getElementById('modal-lire-var-type'),
            modalLireLastMsg: document.getElementById('modal-lire-last-msg'),
            modalLireInput: document.getElementById('modal-lire-input-field'),
            modalLireError: document.getElementById('modal-lire-error'),
            btnModalLireSubmit: document.getElementById('btn-modal-lire-submit'),
            // Help Modal
            btnHelp: document.getElementById('btn-help'),
            modalGuide: document.getElementById('modal-guide'),
            modalClose: document.getElementById('modal-close'),
            // About Modal
            btnAbout: document.getElementById('btn-about'),
            modalAbout: document.getElementById('modal-about'),
            modalAboutClose: document.getElementById('modal-about-close'),
            btnCopyGithub: document.getElementById('btn-copy-github'),
            // Settings Modal
            btnSettings: document.getElementById('btn-settings'),
            modalSettings: document.getElementById('modal-settings'),
            modalSettingsClose: document.getElementById('modal-settings-close'),
            btnZoomOut: document.getElementById('btn-zoom-out'),
            btnZoomIn: document.getElementById('btn-zoom-in'),
            btnZoomReset: document.getElementById('btn-zoom-reset'),
            settingZoomValue: document.getElementById('setting-zoom-value'),
            btnThemeDark: document.getElementById('btn-theme-dark'),
            btnThemeLight: document.getElementById('btn-theme-light'),
            btnFontDec: document.getElementById('btn-font-dec'),
            btnFontInc: document.getElementById('btn-font-inc'),
            settingFontValue: document.getElementById('setting-font-value'),
            settingToggleExplorer: document.getElementById('setting-toggle-explorer'),
            settingToggleSnippets: document.getElementById('setting-toggle-snippets'),
            btnSettingsResetAll: document.getElementById('btn-settings-reset-all'),
        };
    }

    // ─── Theme Management ────────────────────────────────────
    function initTheme() {
        const savedTheme = localStorage.getItem('pseudocode_fsat_theme') || 'dark';
        applyTheme(savedTheme);

        if (elements.themeToggle) {
            elements.themeToggle.addEventListener('click', () => {
                const current = document.documentElement.getAttribute('data-theme') || 'dark';
                const next = current === 'dark' ? 'light' : 'dark';
                applyTheme(next);
            });
        }
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('pseudocode_fsat_theme', theme);
        if (elements.themeIcon) {
            elements.themeIcon.innerHTML = theme === 'dark' ? SVG_SUN : SVG_MOON;
        }
        if (elements.themeToggle) {
            elements.themeToggle.title = theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre';
        }
        if (elements.btnThemeDark) {
            elements.btnThemeDark.classList.toggle('active', theme === 'dark');
        }
        if (elements.btnThemeLight) {
            elements.btnThemeLight.classList.toggle('active', theme === 'light');
        }
    }

    // ─── UI Zoom & Editor Font Size ──────────────────────────
    function applyUiZoom(nextZoom) {
        const clamped = Math.min(1.5, Math.max(0.7, Math.round(nextZoom * 10) / 10));
        uiZoom = clamped;
        document.documentElement.style.zoom = String(clamped);
        localStorage.setItem('pseudocode_fsat_ui_zoom', String(clamped));
        if (elements.settingZoomValue) {
            elements.settingZoomValue.textContent = `${Math.round(clamped * 100)}%`;
        }
        if (editor) {
            editor.updateActiveLineMarker();
        }
    }

    function applyEditorFontSize(nextSize) {
        const clamped = Math.min(20, Math.max(11, Math.round(nextSize * 2) / 2));
        editorFontSize = clamped;
        const lineHeight = Math.round(clamped * 1.63);
        document.documentElement.style.setProperty('--editor-font-size', `${clamped}px`);
        document.documentElement.style.setProperty('--editor-line-height', `${lineHeight}px`);
        localStorage.setItem('pseudocode_fsat_font_size', String(clamped));
        if (elements.settingFontValue) {
            elements.settingFontValue.textContent = `${clamped}px`;
        }
        if (editor) {
            editor.updateActiveLineMarker();
        }
    }

    function initZoomAndFont() {
        const savedZoom = parseFloat(localStorage.getItem('pseudocode_fsat_ui_zoom'));
        applyUiZoom(!isNaN(savedZoom) ? savedZoom : 1);

        const savedFont = parseFloat(localStorage.getItem('pseudocode_fsat_font_size'));
        applyEditorFontSize(!isNaN(savedFont) ? savedFont : 13.5);
    }

    // ─── Retractable Sidebar & Activity Rail ─────────────────
    function setSidebarCollapsed(collapsed) {
        if (!elements.sidebar) return;
        elements.sidebar.classList.toggle('collapsed', collapsed);
        if (elements.btnActivityExplorer) {
            elements.btnActivityExplorer.classList.toggle('active', !collapsed);
        }
        if (elements.settingToggleExplorer) {
            elements.settingToggleExplorer.checked = !collapsed;
        }
        localStorage.setItem('pseudocode_sidebar_collapsed', collapsed ? 'true' : 'false');
    }

    function initRetractableSidebar() {
        const isCollapsed = localStorage.getItem('pseudocode_sidebar_collapsed') === 'true';
        setSidebarCollapsed(isCollapsed);

        if (elements.btnActivityExplorer) {
            elements.btnActivityExplorer.addEventListener('click', () => {
                const currentlyCollapsed = elements.sidebar.classList.contains('collapsed');
                setSidebarCollapsed(!currentlyCollapsed);
            });
        }

        if (elements.btnToggleSidebar) {
            elements.btnToggleSidebar.addEventListener('click', () => {
                setSidebarCollapsed(true);
            });
        }

        if (elements.btnOpenSidebar) {
            elements.btnOpenSidebar.addEventListener('click', () => {
                setSidebarCollapsed(false);
            });
        }
    }

    // ─── Resizers (Splitters - Item 4) ───────────────────────
    function initResizers() {
        // Restore saved sizes
        const savedOutputWidth = localStorage.getItem('pseudocode_output_pane_width');
        if (savedOutputWidth && elements.outputPane) {
            elements.outputPane.style.width = `${savedOutputWidth}px`;
        }

        const savedVarsHeight = localStorage.getItem('pseudocode_variables_pane_height');
        if (savedVarsHeight && elements.variablesSection) {
            elements.variablesSection.style.flex = 'none';
            elements.variablesSection.style.height = `${savedVarsHeight}px`;
        }

        // Horizontal Resizer (Editor <-> Output Pane)
        if (elements.resizerHorizontal && elements.outputPane) {
            let isDragging = false;
            let startX = 0;
            let startWidth = 0;

            const onMouseDown = (e) => {
                isDragging = true;
                startX = e.clientX;
                startWidth = elements.outputPane.offsetWidth;
                elements.resizerHorizontal.classList.add('resizing');
                document.body.style.cursor = 'col-resize';
                document.body.style.userSelect = 'none';
            };

            const onMouseMove = (e) => {
                if (!isDragging) return;
                const zoomFactor = uiZoom || 1;
                const newWidth = startWidth - (e.clientX - startX) / zoomFactor;
                const minWidth = 260;
                const maxWidth = elements.appContainer.offsetWidth - 320;

                if (newWidth >= minWidth && newWidth <= maxWidth) {
                    elements.outputPane.style.width = `${newWidth}px`;
                    localStorage.setItem('pseudocode_output_pane_width', Math.round(newWidth));
                }
            };

            const onMouseUp = () => {
                if (isDragging) {
                    isDragging = false;
                    elements.resizerHorizontal.classList.remove('resizing');
                    document.body.style.cursor = '';
                    document.body.style.userSelect = '';
                }
            };

            elements.resizerHorizontal.addEventListener('mousedown', onMouseDown);
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
        }

        // Vertical Resizer (Variables <-> Console)
        if (elements.resizerVertical && elements.variablesSection && elements.outputPane) {
            let isDragging = false;
            let startY = 0;
            let startHeight = 0;

            const onMouseDown = (e) => {
                isDragging = true;
                startY = e.clientY;
                startHeight = elements.variablesSection.offsetHeight;
                elements.resizerVertical.classList.add('resizing');
                document.body.style.cursor = 'row-resize';
                document.body.style.userSelect = 'none';
            };

            const onMouseMove = (e) => {
                if (!isDragging) return;
                const zoomFactor = uiZoom || 1;
                const newHeight = startHeight + (e.clientY - startY) / zoomFactor;
                const minHeight = 90;
                const maxHeight = elements.outputPane.offsetHeight - 90;

                if (newHeight >= minHeight && newHeight <= maxHeight) {
                    elements.variablesSection.style.flex = 'none';
                    elements.variablesSection.style.height = `${newHeight}px`;
                    localStorage.setItem('pseudocode_variables_pane_height', Math.round(newHeight));
                }
            };

            const onMouseUp = () => {
                if (isDragging) {
                    isDragging = false;
                    elements.resizerVertical.classList.remove('resizing');
                    document.body.style.cursor = '';
                    document.body.style.userSelect = '';
                }
            };

            elements.resizerVertical.addEventListener('mousedown', onMouseDown);
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
        }
    }

    // ─── Code Editor ─────────────────────────────────────────
    function initEditor() {
        editor = new PseudoCode.EditorController({
            textarea: elements.codeTextarea,
            highlightEl: elements.codeHighlight,
            lineNumbersEl: elements.lineNumbers,
            currentLineMarker: elements.activeLineMarker,
            onChange: (code) => {
                localStorage.setItem('pseudocode_fsat_code', code);
                const tab = openTabs.find(t => t.id === activeTabId);
                if (tab) {
                    tab.code = code;
                    saveTabsState();
                }
            },
            onCursorChange: (line, col) => {
                if (elements.statusCursorPos) {
                    elements.statusCursorPos.textContent = `Ln ${line}, Col ${col}`;
                }
            }
        });
    }

    function setExecStatusText(label) {
        if (elements.statusExecState) {
            elements.statusExecState.textContent = label;
        }
    }

    function setSnippetsHidden(hidden) {
        if (!elements.shortcutsBar) return;
        elements.shortcutsBar.classList.toggle('hidden', hidden);
        if (elements.btnToggleSnippets) {
            elements.btnToggleSnippets.classList.toggle('active', !hidden);
        }
        if (elements.settingToggleSnippets) {
            elements.settingToggleSnippets.checked = !hidden;
        }
        localStorage.setItem('pseudocode_snippets_hidden', hidden ? 'true' : 'false');
    }

    function initSnippetsToggle() {
        if (!elements.btnToggleSnippets || !elements.shortcutsBar) return;
        const isHidden = localStorage.getItem('pseudocode_snippets_hidden') === 'true';
        setSnippetsHidden(isHidden);

        elements.btnToggleSnippets.addEventListener('click', () => {
            const nextHidden = !elements.shortcutsBar.classList.contains('hidden');
            setSnippetsHidden(nextHidden);
        });
    }

    function initGlobalShortcuts() {
        window.addEventListener('keydown', (e) => {
            const isCtrl = (e.ctrlKey || e.metaKey) && !e.altKey;

            if (isCtrl && e.key === 'Enter') {
                if (!pendingLireResolver) {
                    e.preventDefault();
                    handleRunClick();
                }
                return;
            }

            if (isCtrl && (e.key === '-' || e.key === '_' || e.code === 'Minus' || e.code === 'NumpadSubtract')) {
                e.preventDefault();
                applyUiZoom(uiZoom - 0.1);
                return;
            }

            if (isCtrl && (e.key === '+' || e.key === '=' || e.code === 'Equal' || e.code === 'NumpadAdd')) {
                e.preventDefault();
                applyUiZoom(uiZoom + 0.1);
                return;
            }

            if (isCtrl && (e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0')) {
                e.preventDefault();
                applyUiZoom(1);
                return;
            }

            if (isCtrl && (e.key === ',' || e.code === 'Comma')) {
                e.preventDefault();
                if (elements.modalSettings && elements.modalSettings.classList.contains('active')) {
                    closeSettingsModal();
                } else {
                    openSettingsModal();
                }
                return;
            }

            if (e.key === 'Escape') {
                if (elements.modalGuide && elements.modalGuide.classList.contains('active')) {
                    elements.modalGuide.classList.remove('active');
                }
                if (elements.modalAbout && elements.modalAbout.classList.contains('active')) {
                    closeAboutModal();
                }
                if (elements.modalSettings && elements.modalSettings.classList.contains('active')) {
                    closeSettingsModal();
                }
            }
        });
    }

    // ─── Multi-Tab Editor Management ─────────────────────────
    function saveTabsState() {
        try {
            localStorage.setItem('pseudocode_fsat_tabs', JSON.stringify(openTabs));
            if (activeTabId) {
                localStorage.setItem('pseudocode_fsat_active_tab', activeTabId);
            }
        } catch (_) {
            // Ignore quota issues
        }
    }

    function initTabs() {
        if (elements.btnNewTab) {
            elements.btnNewTab.addEventListener('click', createBlankTab);
        }

        try {
            const rawTabs = localStorage.getItem('pseudocode_fsat_tabs');
            const savedActive = localStorage.getItem('pseudocode_fsat_active_tab');
            if (rawTabs) {
                const parsed = JSON.parse(rawTabs);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    openTabs = parsed;
                    const target = openTabs.find(t => t.id === savedActive) || openTabs[0];
                    activateTab(target.id, true);
                    return;
                }
            }
        } catch (_) {
            // Fallback below
        }

        const savedCode = localStorage.getItem('pseudocode_fsat_code');
        if (savedCode) {
            openTabs = [{ id: 'tab_draft', title: 'algorithme.pseudo', code: savedCode, exampleId: null }];
            activateTab('tab_draft', true);
        } else if (PseudoCode.EXAMPLES && PseudoCode.EXAMPLES.length > 0) {
            const first = PseudoCode.EXAMPLES[0];
            openTabs = [{ id: `ex_${first.id}`, title: `${first.id}.pseudo`, code: first.code, exampleId: first.id }];
            activateTab(openTabs[0].id, true);
        }
    }

    function renderTabs() {
        if (!elements.editorTabs) return;
        elements.editorTabs.innerHTML = '';

        openTabs.forEach((tab) => {
            const tabEl = document.createElement('div');
            tabEl.className = 'editor-tab' + (tab.id === activeTabId ? ' active' : '');
            tabEl.setAttribute('role', 'tab');
            tabEl.setAttribute('aria-selected', tab.id === activeTabId ? 'true' : 'false');
            tabEl.title = tab.title;

            const iconSpan = document.createElement('span');
            iconSpan.className = 'editor-tab-icon';
            iconSpan.innerHTML = SVG_FILE;

            const titleSpan = document.createElement('span');
            titleSpan.textContent = tab.title;

            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'editor-tab-close';
            closeBtn.title = 'Fermer';
            closeBtn.setAttribute('aria-label', `Fermer ${tab.title}`);
            closeBtn.innerHTML = SVG_CLOSE;
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                closeTab(tab.id);
            });

            tabEl.addEventListener('click', () => activateTab(tab.id));
            tabEl.appendChild(iconSpan);
            tabEl.appendChild(titleSpan);
            tabEl.appendChild(closeBtn);
            elements.editorTabs.appendChild(tabEl);
        });
    }

    function activateTab(tabId, skipCurrentSave) {
        if (!skipCurrentSave && activeTabId && editor) {
            const prevTab = openTabs.find(t => t.id === activeTabId);
            if (prevTab) prevTab.code = editor.getValue();
        }

        const nextTab = openTabs.find(t => t.id === tabId);
        if (!nextTab) return;

        activeTabId = nextTab.id;
        abortCurrentExecution();
        editor.setValue(nextTab.code, true);
        editor.notifyCursorChange();
        resetExecutionState();
        localStorage.setItem('pseudocode_fsat_code', nextTab.code);
        saveTabsState();
        renderTabs();
        syncExplorerSelection(nextTab.exampleId);
    }

    function createBlankTab() {
        const id = `scratch_${Date.now()}_${scratchCounter}`;
        const title = `algorithme_${scratchCounter}.pseudo`;
        scratchCounter++;
        const template = `Algorithme NouvelAlgorithme\nVariables\n    \nDébut\n    \nFin`;
        openTabs.push({ id, title, code: template, exampleId: null });
        activateTab(id);
    }

    function closeTab(tabId) {
        const idx = openTabs.findIndex(t => t.id === tabId);
        if (idx === -1) return;

        if (openTabs.length === 1) {
            const template = `Algorithme MonAlgorithme\nVariables\n    \nDébut\n    \nFin`;
            openTabs[0] = { id: 'tab_draft', title: 'algorithme.pseudo', code: template, exampleId: null };
            activateTab('tab_draft', true);
            return;
        }

        openTabs.splice(idx, 1);
        if (activeTabId === tabId) {
            const next = openTabs[Math.min(idx, openTabs.length - 1)];
            activateTab(next.id, true);
        } else {
            saveTabsState();
            renderTabs();
        }
    }

    function syncExplorerSelection(exampleId) {
        document.querySelectorAll('.example-item').forEach((el) => {
            el.classList.toggle('active', Boolean(exampleId && el.dataset.exampleId === exampleId));
        });
    }

    // ─── Examples Sidebar ────────────────────────────────────
    function initExamplesList() {
        if (!elements.examplesList || !PseudoCode.EXAMPLES) return;

        elements.examplesList.innerHTML = '';
        PseudoCode.EXAMPLES.forEach((ex, idx) => {
            const li = document.createElement('li');
            li.className = 'example-item' + (idx === 0 ? ' active' : '');
            li.dataset.exampleId = ex.id;
            li.title = ex.description;
            li.innerHTML = `
                <span class="example-file-icon">${SVG_FILE}</span>
                <div class="example-item-text">
                    <span class="example-title">${ex.title}</span>
                    <span class="example-meta">${ex.badge}</span>
                </div>
            `;
            li.addEventListener('click', () => {
                loadExample(ex.id);
            });
            elements.examplesList.appendChild(li);
        });
    }

    function loadExample(id) {
        const found = PseudoCode.EXAMPLES.find(e => e.id === id);
        if (!found) return;

        const tabId = `ex_${found.id}`;
        const existing = openTabs.find(t => t.id === tabId);
        if (existing) {
            activateTab(tabId);
        } else {
            openTabs.push({
                id: tabId,
                title: `${found.id}.pseudo`,
                code: found.code,
                exampleId: found.id
            });
            activateTab(tabId);
        }
        printConsole(`Exemple chargé : ${found.title}`, 'info');
    }

    // ─── Undo / Redo History Controls ─────────────────────────
    function initHistoryControls() {
        if (elements.btnUndo) {
            elements.btnUndo.addEventListener('click', () => {
                if (editor) editor.undo();
            });
        }
        if (elements.btnRedo) {
            elements.btnRedo.addEventListener('click', () => {
                if (editor) editor.redo();
            });
        }
    }

    // ─── Shortcuts Bar (Panneau Vertical 2 Colonnes) ─────────
    function initShortcuts() {
        if (!elements.shortcutsBar) return;
        elements.shortcutsBar.innerHTML = '';

        const sections = [
            {
                title: 'Modèles & Variables',
                items: [
                    { label: 'Squelette', fullWidth: true, title: "Squelette officiel complet d'un algorithme canonique", action: 'skeleton', category: 'template' },
                    { label: '+ Variable', title: "Déclaration d'une variable : nom : type", action: 'var', category: 'template' },
                    { label: '+ Constante', title: "Déclaration d'une constante : NOM ← valeur : type", action: 'const', category: 'template' },
                ]
            },
            {
                title: 'Structures de Contrôle',
                items: [
                    { label: 'Si...Finsi', title: "Structure conditionnelle : Si condition Alors ... Finsi", action: 'if', category: 'ctrl' },
                    { label: 'Si...Sinon', title: "Structure alternative : Si condition Alors ... Sinon ... Finsi", action: 'ifelse', category: 'ctrl' },
                    { label: 'Selon...FinSelon', fullWidth: true, title: "Sélection multiple : Selon variable Faire ... FinSelon", action: 'case', category: 'ctrl' },
                ]
            },
            {
                title: 'Structures Répétitives',
                items: [
                    { label: 'Pour...Fin', title: "Boucle Pour (borne de fin exclue comme range en Python) : Pour i ← 0 à N [1] Faire ... FinPour", action: 'for', category: 'loop' },
                    { label: 'TantQue...Fin', title: "Boucle TantQue avec condition : TantQue condition Faire ... FinTantQue", action: 'while', category: 'loop' },
                    { label: "Répéter...Jusqu'à", fullWidth: true, title: "Boucle Répéter ... Jusqu'à (condition)", action: 'repeat', category: 'loop' },
                ]
            },
            {
                title: 'Entrées / Sorties',
                items: [
                    { label: 'Ecrire("")', title: "Sortie écran : Ecrire(\"...\")", action: 'write', category: 'io' },
                    { label: 'Lire()', title: "Entrée clavier : Lire(variable)", action: 'read', category: 'io' },
                ]
            },
            {
                title: 'Affectation & Comparaisons',
                items: [
                    { label: '←', val: ' ← ', title: "Affectation obligatoire de valeur (flèche gauche)", category: 'assign' },
                    { label: '=', val: ' = ', title: "Test d'égalité : = (ou ==)", category: 'comp' },
                    { label: '≠', val: ' ≠ ', title: "Différent de : ≠ (alternatives : != ou <>)", category: 'comp' },
                    { label: '<', val: ' < ', title: "Strictement inférieur : <", category: 'comp' },
                    { label: '>', val: ' > ', title: "Strictement supérieur : >", category: 'comp' },
                    { label: '≤', val: ' ≤ ', title: "Inférieur ou égal : ≤", category: 'comp' },
                    { label: '≥', val: ' ≥ ', title: "Supérieur ou égal : ≥", category: 'comp' },
                    { label: 'len()', val: 'len()', cursorOffset: 4, title: "Taille d'un tableau ou chaîne : len(T)", category: 'fn' },
                ]
            },
            {
                title: 'Mathématiques & Fonctions',
                items: [
                    { label: '^', val: ' ^ ', title: "Puissance / exposant : a ^ b", category: 'math' },
                    { label: 'sqrt()', action: 'sqrt', title: "Racine carrée : sqrt(x)", category: 'math' },
                    { label: 'abs()', action: 'abs', title: "Valeur absolue : abs(x)", category: 'math' },
                    { label: 'arrondi()', action: 'arrondi', title: "Arrondi à l'entier le plus proche : arrondi(x)", category: 'math' },
                    { label: 'min()', action: 'min', title: "Minimum de deux nombres : min(a, b)", category: 'math' },
                    { label: 'max()', action: 'max', title: "Maximum de deux nombres : max(a, b)", category: 'math' },
                    { label: 'rand()', action: 'rand', title: "Nombre entier aléatoire : rand(min, max)", category: 'math' },
                    { label: '//', val: '// ', title: "Commentaire d'une ligne : //", category: 'comment' },
                    { label: 'DIV', val: ' DIV ', title: "Division entière (quotient entier : 7 DIV 2 = 3)", category: 'math' },
                    { label: 'MOD', val: ' MOD ', title: "Modulo (reste entier : 7 MOD 2 = 1, alternative : %)", category: 'math' },
                ]
            },
            {
                title: 'Logique & Délimiteurs',
                items: [
                    { label: 'ET', val: ' ET ', title: "Opérateur logique ET (conjonction)", category: 'logic' },
                    { label: 'OU', val: ' OU ', title: "Opérateur logique OU (disjonction)", category: 'logic' },
                    { label: 'NON', val: ' NON ', title: "Opérateur logique NON (négation)", category: 'logic' },
                    { label: '[ ]', val: '[]', cursorOffset: 1, wrapBefore: '[', wrapAfter: ']', title: "Crochets de tableau ou matrice : [ ]", category: 'delim' },
                    { label: '( )', val: '()', cursorOffset: 1, wrapBefore: '(', wrapAfter: ')', title: "Parenthèses d'expression : ( )", category: 'delim' },
                    { label: '" "', val: '""', cursorOffset: 1, wrapBefore: '"', wrapAfter: '"', title: "Guillemets pour chaîne de caractères : \" \"", category: 'delim' },
                    { label: "' '", val: "''", cursorOffset: 1, wrapBefore: "'", wrapAfter: "'", title: "Apostrophes pour caractère simple : ' '", category: 'delim' },
                ]
            }
        ];

        sections.forEach(sec => {
            const block = document.createElement('div');
            block.className = 'shortcuts-section-block';

            const title = document.createElement('div');
            title.className = 'shortcuts-section-title';
            title.textContent = sec.title;
            block.appendChild(title);

            const grid = document.createElement('div');
            grid.className = 'shortcuts-grid-2col';

            sec.items.forEach(s => {
                const btn = document.createElement('button');
                btn.className = `shortcut-btn shortcut-${s.category || 'default'}${s.fullWidth ? ' shortcut-full' : ''}`;
                btn.textContent = s.label;
                btn.title = s.title || `Insérer ${s.label}`;
                btn.type = 'button';
                btn.addEventListener('click', () => {
                    editor.insertSnippet(s);
                });
                grid.appendChild(btn);
            });

            block.appendChild(grid);
            elements.shortcutsBar.appendChild(block);
        });
    }

    // ─── Modal Popup pour l'instruction LIRE (Items 2 & 5) ───
    function initLireModal() {
        if (!elements.modalLire) return;

        if (elements.btnModalLireSubmit) {
            elements.btnModalLireSubmit.addEventListener('click', submitLireModal);
        }

        if (elements.modalLireInput) {
            elements.modalLireInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    submitLireModal();
                }
            });
        }
    }

    function requestUserInputModal(varName, varType, lastOutput) {
        return new Promise((resolve) => {
            pendingLireResolver = { resolve, varType };

            elements.modalLireVarName.textContent = varName;
            elements.modalLireVarType.textContent = PseudoCode.typeLabel(varType);
            elements.modalLireLastMsg.textContent = lastOutput ? `"${lastOutput}"` : 'Aucun affichage préalable';
            elements.modalLireInput.value = '';
            elements.modalLireError.textContent = '';
            elements.modalLireError.classList.remove('visible');

            elements.modalLire.classList.add('active');
            setTimeout(() => {
                elements.modalLireInput.focus();
            }, 50);

            printConsole(`> [LIRE] En attente de saisie pour ${varName} (${PseudoCode.typeLabel(varType)})...`, 'info');
        });
    }

    function submitLireModal() {
        if (!pendingLireResolver) return;

        const raw = elements.modalLireInput.value;
        const type = pendingLireResolver.varType;

        // Validation en temps réel avec messages clairs en français
        try {
            PseudoCode.coerceInput(raw, type);
        } catch (err) {
            elements.modalLireError.textContent = err.message;
            elements.modalLireError.classList.add('visible');
            elements.modalLireInput.focus();
            return;
        }

        const { resolve } = pendingLireResolver;
        pendingLireResolver = null;
        elements.modalLire.classList.remove('active');
        elements.modalLireError.classList.remove('visible');
        resolve(raw);
    }

    // ─── Execution Stepper & Controls (Item 2) ─────────────────
    function initExecutionControls() {
        if (elements.btnRun) elements.btnRun.addEventListener('click', handleRunClick);
        if (elements.btnPlay) elements.btnPlay.addEventListener('click', handlePlayClick);
        if (elements.btnNext) elements.btnNext.addEventListener('click', handleNextClick);
        if (elements.btnPrev) elements.btnPrev.addEventListener('click', handlePrevClick);
        if (elements.btnReset) elements.btnReset.addEventListener('click', handleResetClick);

        if (elements.timelineSlider) {
            elements.timelineSlider.addEventListener('input', (e) => {
                const step = parseInt(e.target.value, 10);
                jumpToHistoricalStep(step);
            });
        }

        if (elements.btnClearConsole) {
            elements.btnClearConsole.addEventListener('click', () => {
                elements.consoleOutput.textContent = '';
            });
        }
    }

    function abortCurrentExecution() {
        if (interpreter) {
            interpreter.abort();
            interpreter = null;
        }
        if (stepAdvanceResolver) {
            stepAdvanceResolver();
            stepAdvanceResolver = null;
        }
        if (pendingLireResolver) {
            elements.modalLire.classList.remove('active');
            pendingLireResolver = null;
        }
        executionState = 'idle';
    }

    function estimateProgramSteps(ast) {
        let count = 0;
        if (ast.headerLine) count++;
        if (ast.declarations && ast.declarations.length > 0) {
            count += ast.declarations.length;
        } else {
            if (ast.constants && ast.constants.length > 0) count += ast.constants.length;
            if (ast.variables && ast.variables.length > 0) count++;
        }
        if (ast.debutLine) count++;

        function countStmts(stmts) {
            let c = 0;
            for (const s of stmts) {
                c++;
                if (s.type === 'If') {
                    c += countStmts(s.thenBody || []);
                    if (s.elseBody) c += countStmts(s.elseBody);
                } else if (s.type === 'For') {
                    let iters = 1;
                    if (s.start && s.start.type === 'Literal' && s.end && s.end.type === 'Literal') {
                        iters = Math.max(1, Math.abs(s.end.value - s.start.value) + 1);
                    }
                    c += iters * (1 + countStmts(s.body || []));
                } else if (s.type === 'While' || s.type === 'Repeat') {
                    c += 2 * (1 + countStmts(s.body || []));
                } else if (s.type === 'Case') {
                    c += countStmts((s.cases && s.cases[0] && s.cases[0].body) || []);
                }
            }
            return c;
        }

        count += countStmts(ast.body || []);
        if (ast.finLine) count++;
        return Math.max(1, count);
    }

    function resetExecutionState() {
        abortCurrentExecution();
        snapshots = [];
        currentStep = -1;
        estimatedSteps = 1;
        editor.clearActiveLine();
        elements.timelineSlider.value = 0;
        elements.timelineSlider.max = 0;
        elements.stepBadge.textContent = 'Étape 0 / 0';
        elements.btnPrev.disabled = true;
        elements.btnNext.disabled = false;
        elements.btnPlay.disabled = true;
        elements.btnPlay.innerHTML = `${SVG_PLAY}<span>Lecture</span>`;
        elements.btnRun.disabled = false;
        elements.consoleOutput.textContent = '';
        renderVariablesPanel({});
        setExecStatusText('Prêt');
    }

    function handleResetClick() {
        resetExecutionState();
        printConsole("Simulation réinitialisée.", 'info');
    }

    // Click "Exécuter" -> Continuous execution with animated stepping
    async function handleRunClick() {
        if (executionState === 'paused') {
            // Resume continuous execution
            executionState = 'running';
            setExecStatusText('Exécution');
            elements.btnPlay.innerHTML = `${SVG_PAUSE}<span>Pause</span>`;
            elements.btnPlay.disabled = false;
            if (stepAdvanceResolver) {
                const res = stepAdvanceResolver;
                stepAdvanceResolver = null;
                res();
            }
            return;
        }

        resetExecutionState();
        executionState = 'running';
        setExecStatusText('Exécution');
        elements.btnPlay.innerHTML = `${SVG_PAUSE}<span>Pause</span>`;
        elements.btnPlay.disabled = false;
        await startInterpreterExecution();
    }

    // Click "Lecture / Pause"
    function handlePlayClick() {
        if (executionState === 'running') {
            // Pause
            executionState = 'paused';
            setExecStatusText('En pause');
            elements.btnPlay.innerHTML = `${SVG_PLAY}<span>Lecture</span>`;
            printConsole("Simulation en pause. Cliquez sur Suivant ou Lecture pour continuer.", 'info');
        } else if (executionState === 'paused') {
            // Resume
            executionState = 'running';
            setExecStatusText('Exécution');
            elements.btnPlay.innerHTML = `${SVG_PAUSE}<span>Pause</span>`;
            if (stepAdvanceResolver) {
                const res = stepAdvanceResolver;
                stepAdvanceResolver = null;
                res();
            }
        } else if (executionState === 'finished') {
            // Replay from beginning
            jumpToHistoricalStep(0);
            executionState = 'paused';
            setExecStatusText('En pause');
            elements.btnPlay.disabled = false;
        }
    }

    // Click "Suivant" (Step-by-step)
    async function handleNextClick() {
        // If not started yet:
        if (executionState === 'idle') {
            resetExecutionState();
            executionState = 'paused'; // pause after each step
            setExecStatusText('En pause');
            elements.btnPlay.innerHTML = `${SVG_PLAY}<span>Lecture</span>`;
            elements.btnPlay.disabled = false;
            await startInterpreterExecution();
            return;
        }

        // If execution has finished or user is viewing history:
        if (executionState === 'finished' || currentStep < snapshots.length - 1) {
            if (currentStep < snapshots.length - 1) {
                jumpToHistoricalStep(currentStep + 1);
            }
            return;
        }

        // If currently running, pause it:
        if (executionState === 'running') {
            executionState = 'paused';
            setExecStatusText('En pause');
            elements.btnPlay.innerHTML = `${SVG_PLAY}<span>Lecture</span>`;
        }

        // Advance one single step
        if (stepAdvanceResolver) {
            const res = stepAdvanceResolver;
            stepAdvanceResolver = null;
            res();
        }
    }

    // Click "Précédent"
    function handlePrevClick() {
        if (currentStep > 0) {
            jumpToHistoricalStep(currentStep - 1);
        }
    }

    async function startInterpreterExecution() {
        const code = editor.getValue().trim();
        if (!code) {
            printConsole("L'éditeur est vide. Saisissez un algorithme ou sélectionnez un exemple.", 'error');
            executionState = 'idle';
            setExecStatusText('Prêt');
            return;
        }

        printConsole("Exécution démarrée...", 'info');

        try {
            // 1. Lexer
            const lexer = new PseudoCode.Lexer(code);
            const tokens = lexer.tokenize();

            // 2. Parser
            const parser = new PseudoCode.Parser(tokens);
            const ast = parser.parse();

            estimatedSteps = estimateProgramSteps(ast);
            elements.timelineSlider.max = Math.max(1, estimatedSteps - 1);
            elements.timelineSlider.value = 0;
            elements.stepBadge.textContent = `Étape 1 / ${estimatedSteps}`;

            // Highlight Lire line in editor before waiting for user input
            const onBeforeRead = async (line) => {
                editor.setActiveLine(line);
            };

            // 3. Step callback during execution
            const onStepCallback = async (snapshot, stepIndex) => {
                snapshots = interpreter.snapshots;
                jumpToHistoricalStep(stepIndex);

                // If paused, wait until user clicks "Suivant" or "Lecture"
                if (executionState === 'paused') {
                    await new Promise(resolve => {
                        stepAdvanceResolver = resolve;
                    });
                } else if (executionState === 'running') {
                    // Continuous mode: wait delay based on selected speed
                    const speed = parseFloat(elements.speedSelect.value) || 1;
                    const delay = Math.max(40, 360 / speed);
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            };

            // 4. Instantiate Interpreter
            interpreter = new PseudoCode.Interpreter(ast, requestUserInputModal, onStepCallback, onBeforeRead);
            await interpreter.run();

            executionState = 'finished';
            setExecStatusText('Terminé');
            elements.btnPlay.innerHTML = `${SVG_PLAY}<span>Rejouer</span>`;
            elements.btnPlay.disabled = false;
            elements.btnNext.disabled = currentStep >= snapshots.length - 1;
            elements.btnPrev.disabled = currentStep <= 0;


        } catch (err) {
            executionState = 'idle';
            setExecStatusText('Erreur');
            if (err.message === 'EXECUTION_ABORTED') return;
            if (err instanceof PseudoCode.PseudoCodeError) {
                printConsole(`Erreur [Ligne ${err.line}] : ${err.message}`, 'error');
                editor.setActiveLine(err.line);
            } else {
                printConsole(`Erreur : ${err.message}`, 'error');
            }
        }
    }

    function jumpToHistoricalStep(stepIndex) {
        if (!snapshots || snapshots.length === 0) return;
        stepIndex = Math.max(0, Math.min(snapshots.length - 1, stepIndex));
        currentStep = stepIndex;

        const snap = snapshots[stepIndex];

        // 1. Line highlight
        if (snap.line > 0) {
            editor.setActiveLine(snap.line);
        } else {
            editor.clearActiveLine();
        }

        // 2. Timeline slider & badge properly calibrated
        const totalSteps = Math.max(estimatedSteps, snapshots.length);
        elements.timelineSlider.max = Math.max(1, totalSteps - 1);
        elements.timelineSlider.value = stepIndex;
        elements.stepBadge.textContent = `Étape ${stepIndex + 1} / ${totalSteps}`;

        // 3. Buttons states
        elements.btnPrev.disabled = stepIndex <= 0;
        elements.btnNext.disabled = executionState === 'finished' && stepIndex >= snapshots.length - 1;

        // 4. Console text matching this exact step
        elements.consoleOutput.textContent = snap.output;
        elements.consoleOutput.scrollTop = elements.consoleOutput.scrollHeight;

        // 5. Variables & Matrices matching this exact step
        renderVariablesPanel(snap.variables);
    }

    // ─── Variables & Matrix Visualizer ───────────────────────
    function formatVariableValueForDisplay(val, type) {
        if (val === null || val === undefined) return '<span style="color:var(--text-muted);">?</span>';
        const str = PseudoCode.valueToString(val, type);
        const normType = (type || '').toLowerCase();
        if (normType.includes('chaine') || normType.includes('string') || typeof val === 'string') {
            const safe = str
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/\n/g, '<span style="color:var(--tok-keyword); font-weight:700;">\\n</span>')
                .replace(/\t/g, '<span style="color:var(--tok-keyword); font-weight:700;">\\t</span>')
                .replace(/\r/g, '<span style="color:var(--tok-keyword); font-weight:700;">\\r</span>');
            return `"${safe}"`;
        }
        if (normType.includes('caractere') || normType.includes('char')) {
            let esc = str;
            if (str === '\n') esc = '\\n';
            else if (str === '\t') esc = '\\t';
            else if (str === '\r') esc = '\\r';
            else if (str === '\\') esc = '\\\\';
            const safe = esc
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/'/g, '&#039;');
            return `'<span style="color:var(--tok-keyword); font-weight:700;">${safe}</span>'`;
        }
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function renderVariablesPanel(vars) {
        if (!elements.variablesContent) return;

        const keys = Object.keys(vars || {});
        if (keys.length === 0) {
            elements.variablesContent.innerHTML = `<div class="empty-state">Aucune variable active.</div>`;
            return;
        }

        let html = `
            <table class="var-table">
                <thead>
                    <tr>
                        <th>Nom</th>
                        <th>Type</th>
                        <th>Valeur</th>
                    </tr>
                </thead>
                <tbody>
        `;

        const matrices = [];

        keys.forEach(k => {
            const v = vars[k];
            if (v.isArray) {
                matrices.push({ name: k, meta: v });
                const dimStr = v.dimensions.map(d => `[${d}]`).join('');
                html += `
                    <tr>
                        <td class="var-name">${k}</td>
                        <td class="var-type">${v.type}${dimStr}</td>
                        <td class="var-value"><em>Tableau (${v.dimensions.join('×')})</em></td>
                    </tr>
                `;
            } else {
                html += `
                    <tr>
                        <td class="var-name">${k}</td>
                        <td class="var-type">${v.type}</td>
                        <td class="var-value">${formatVariableValueForDisplay(v.value, v.rawType || v.type)}</td>
                    </tr>
                `;
            }
        });

        html += `</tbody></table>`;

        // Render Matrix/Array visualizations if any
        if (matrices.length > 0) {
            html += `<div style="margin-top: 14px;">`;
            matrices.forEach(m => {
                html += renderMatrixGrid(m.name, m.meta);
            });
            html += `</div>`;
        }

        elements.variablesContent.innerHTML = html;
    }

    function renderMatrixGrid(name, meta) {
        if (meta.dimensions.length === 1) {
            // 1D Array
            const len = meta.dimensions[0];
            let cells = '';
            for (let i = 0; i < len; i++) {
                const val = meta.value && meta.value[i] !== undefined ? meta.value[i] : 0;
                cells += `
                    <div style="display: flex; flex-direction: column; align-items: center;">
                        <span style="font-size: 0.65rem; color: var(--text-muted); font-family: var(--font-mono);">${i}</span>
                        <div class="matrix-cell">${PseudoCode.valueToString(val, meta.rawType || meta.type)}</div>
                    </div>
                `;
            }
            return `
                <div class="matrix-container">
                    <div class="matrix-title">
                        <span>Vecteur 1D : <strong>${name}</strong></span>
                        <span>[${len}]</span>
                    </div>
                    <div style="display: flex; gap: 4px; overflow-x: auto; padding: 4px;">
                        ${cells}
                    </div>
                </div>
            `;
        } else if (meta.dimensions.length === 2) {
            // 2D Matrix
            const rows = meta.dimensions[0];
            const cols = meta.dimensions[1];
            let gridHtml = `<div class="matrix-grid" style="grid-template-columns: 24px repeat(${cols}, auto);">`;

            // Top Header row (columns 0..cols-1)
            gridHtml += `<div class="matrix-header-cell"></div>`;
            for (let j = 0; j < cols; j++) {
                gridHtml += `<div class="matrix-cell matrix-header-cell">C${j}</div>`;
            }

            // Grid rows
            for (let i = 0; i < rows; i++) {
                gridHtml += `<div class="matrix-cell matrix-header-cell">L${i}</div>`;
                for (let j = 0; j < cols; j++) {
                    const val = meta.value && meta.value[i] && meta.value[i][j] !== undefined ? meta.value[i][j] : 0;
                    gridHtml += `<div class="matrix-cell" title="${name}[${i}, ${j}]">${PseudoCode.valueToString(val, meta.rawType || meta.type)}</div>`;
                }
            }

            gridHtml += `</div>`;

            return `
                <div class="matrix-container">
                    <div class="matrix-title">
                        <span>Matrice 2D : <strong>${name}</strong></span>
                        <span>${rows} × ${cols}</span>
                    </div>
                    <div style="overflow-x: auto; padding: 4px;">
                        ${gridHtml}
                    </div>
                </div>
            `;
        }
        return '';
    }

    // ─── Console Printing ────────────────────────────────────
    function printConsole(text, type) {
        if (!elements.consoleOutput) return;
        const line = document.createElement('div');
        if (type === 'error') line.className = 'console-line-error';
        else if (type === 'info') line.className = 'console-line-info';
        else line.className = 'console-line-stdout';
        line.textContent = text;
        elements.consoleOutput.appendChild(line);
        elements.consoleOutput.scrollTop = elements.consoleOutput.scrollHeight;
    }

    // ─── Modal Help Guide ────────────────────────────────────
    function initHelpModal() {
        if (elements.btnHelp && elements.modalGuide) {
            elements.btnHelp.addEventListener('click', () => {
                elements.modalGuide.classList.add('active');
            });
        }
        if (elements.modalClose && elements.modalGuide) {
            elements.modalClose.addEventListener('click', () => {
                elements.modalGuide.classList.remove('active');
            });
        }
        if (elements.modalGuide) {
            elements.modalGuide.addEventListener('click', (e) => {
                if (e.target === elements.modalGuide) {
                    elements.modalGuide.classList.remove('active');
                }
            });
        }
    }

    // ─── Modal About & Credits ───────────────────────────────
    function openAboutModal() {
        if (!elements.modalAbout) return;
        elements.modalAbout.classList.add('active');
        if (elements.btnAbout) elements.btnAbout.classList.add('active');
    }

    function closeAboutModal() {
        if (!elements.modalAbout) return;
        elements.modalAbout.classList.remove('active');
        if (elements.btnAbout) elements.btnAbout.classList.remove('active');
    }

    function initAboutModal() {
        if (elements.btnAbout && elements.modalAbout) {
            elements.btnAbout.addEventListener('click', openAboutModal);
        }
        if (elements.modalAboutClose && elements.modalAbout) {
            elements.modalAboutClose.addEventListener('click', closeAboutModal);
        }
        if (elements.modalAbout) {
            elements.modalAbout.addEventListener('click', (e) => {
                if (e.target === elements.modalAbout) {
                    closeAboutModal();
                }
            });
        }
        if (elements.btnCopyGithub) {
            elements.btnCopyGithub.addEventListener('click', async () => {
                const url = 'https://github.com/boujahdyassine';
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(url);
                    }
                    const prev = elements.btnCopyGithub.textContent;
                    elements.btnCopyGithub.textContent = 'Copié';
                    setTimeout(() => {
                        if (elements.btnCopyGithub) {
                            elements.btnCopyGithub.textContent = prev || 'Copier';
                        }
                    }, 1500);
                } catch (_) {
                    // Ignore clipboard permission restrictions
                }
            });
        }
    }

    // ─── Modal Settings ──────────────────────────────────────
    function syncSettingsModalState() {
        const theme = document.documentElement.getAttribute('data-theme') || 'dark';
        if (elements.settingZoomValue) {
            elements.settingZoomValue.textContent = `${Math.round(uiZoom * 100)}%`;
        }
        if (elements.settingFontValue) {
            elements.settingFontValue.textContent = `${editorFontSize}px`;
        }
        if (elements.btnThemeDark) {
            elements.btnThemeDark.classList.toggle('active', theme === 'dark');
        }
        if (elements.btnThemeLight) {
            elements.btnThemeLight.classList.toggle('active', theme === 'light');
        }
        if (elements.settingToggleExplorer && elements.sidebar) {
            elements.settingToggleExplorer.checked = !elements.sidebar.classList.contains('collapsed');
        }
        if (elements.settingToggleSnippets && elements.shortcutsBar) {
            elements.settingToggleSnippets.checked = !elements.shortcutsBar.classList.contains('hidden');
        }
    }

    function openSettingsModal() {
        if (!elements.modalSettings) return;
        syncSettingsModalState();
        elements.modalSettings.classList.add('active');
        if (elements.btnSettings) elements.btnSettings.classList.add('active');
    }

    function closeSettingsModal() {
        if (!elements.modalSettings) return;
        elements.modalSettings.classList.remove('active');
        if (elements.btnSettings) elements.btnSettings.classList.remove('active');
    }

    function initSettingsModal() {
        if (elements.btnSettings && elements.modalSettings) {
            elements.btnSettings.addEventListener('click', openSettingsModal);
        }
        if (elements.modalSettingsClose && elements.modalSettings) {
            elements.modalSettingsClose.addEventListener('click', closeSettingsModal);
        }
        if (elements.modalSettings) {
            elements.modalSettings.addEventListener('click', (e) => {
                if (e.target === elements.modalSettings) {
                    closeSettingsModal();
                }
            });
        }
        if (elements.btnZoomOut) {
            elements.btnZoomOut.addEventListener('click', () => applyUiZoom(uiZoom - 0.1));
        }
        if (elements.btnZoomIn) {
            elements.btnZoomIn.addEventListener('click', () => applyUiZoom(uiZoom + 0.1));
        }
        if (elements.btnZoomReset) {
            elements.btnZoomReset.addEventListener('click', () => applyUiZoom(1));
        }
        if (elements.btnThemeDark) {
            elements.btnThemeDark.addEventListener('click', () => applyTheme('dark'));
        }
        if (elements.btnThemeLight) {
            elements.btnThemeLight.addEventListener('click', () => applyTheme('light'));
        }
        if (elements.btnFontDec) {
            elements.btnFontDec.addEventListener('click', () => applyEditorFontSize(editorFontSize - 1));
        }
        if (elements.btnFontInc) {
            elements.btnFontInc.addEventListener('click', () => applyEditorFontSize(editorFontSize + 1));
        }
        if (elements.settingToggleExplorer) {
            elements.settingToggleExplorer.addEventListener('change', (e) => {
                setSidebarCollapsed(!e.target.checked);
            });
        }
        if (elements.settingToggleSnippets) {
            elements.settingToggleSnippets.addEventListener('change', (e) => {
                setSnippetsHidden(!e.target.checked);
            });
        }
        if (elements.btnSettingsResetAll) {
            elements.btnSettingsResetAll.addEventListener('click', () => {
                applyUiZoom(1);
                applyEditorFontSize(13.5);
                applyTheme('dark');
                setSidebarCollapsed(false);
                setSnippetsHidden(false);
                syncSettingsModalState();
            });
        }
    }

    // Initialize on DOM load
    document.addEventListener('DOMContentLoaded', init);

    PseudoCode.App = {
        init,
        loadExample,
        resetExecutionState
    };
})();
