// ============================================================
// PseudoCode GI1-2 — Code Editor Controller
// Pr. TAHA Anass — FSAT
// ============================================================

var PseudoCode = PseudoCode || {};

(function () {
    'use strict';

    class EditorController {
        constructor(options) {
            this.textarea = options.textarea;
            this.highlightEl = options.highlightEl;
            this.lineNumbersEl = options.lineNumbersEl;
            this.currentLineMarker = options.currentLineMarker;
            this.activeLine = null;
            this.breakpoints = new Set();
            this.onChangeCallback = options.onChange || null;
            this.onCursorChangeCallback = options.onCursorChange || null;

            // Robust History Manager for Undo (Ctrl+Z) and Redo (Ctrl+Shift+Z / Ctrl+Y)
            this.history = [];
            this.historyIndex = -1;
            this.maxHistory = 200;
            this.isUndoRedoOp = false;
            this.typingTimer = null;

            this.initListeners();
            this.render();
            // Record initial state
            this.recordHistory(true);
        }

        initListeners() {
            // Synchronize scrolling
            this.textarea.addEventListener('scroll', () => {
                this.syncScroll();
            });

            // Input changes: record history on edits
            this.textarea.addEventListener('input', (e) => {
                const isBoundary = e.inputType === 'insertLineBreak' || e.inputType === 'insertFromPaste';
                this.recordHistory(isBoundary);
                this.render();
                this.notifyCursorChange();
                if (this.onChangeCallback) this.onChangeCallback(this.getValue());
            });

            // Key handling: Ctrl+Z (Undo), Ctrl+Shift+Z / Ctrl+Y (Redo), Tab, Auto-closing
            this.textarea.addEventListener('keydown', (e) => {
                this.handleKeyDown(e);
            });

            this.textarea.addEventListener('keyup', () => this.notifyCursorChange());
            this.textarea.addEventListener('click', () => this.notifyCursorChange());
            this.textarea.addEventListener('focus', () => this.notifyCursorChange());

            // Click line numbers for breakpoints
            if (this.lineNumbersEl) {
                this.lineNumbersEl.addEventListener('click', (e) => {
                    const lineItem = e.target.closest('.line-number-item');
                    if (lineItem) {
                        const lineNum = parseInt(lineItem.dataset.line, 10);
                        if (!isNaN(lineNum)) {
                            this.toggleBreakpoint(lineNum);
                        }
                    }
                });
            }
        }

        syncScroll() {
            if (this.highlightEl) {
                this.highlightEl.scrollTop = this.textarea.scrollTop;
                this.highlightEl.scrollLeft = this.textarea.scrollLeft;
            }
            if (this.lineNumbersEl) {
                this.lineNumbersEl.scrollTop = this.textarea.scrollTop;
            }
            this.updateActiveLineMarker();
        }

        recordHistory(immediate = false) {
            if (this.isUndoRedoOp) return;

            const currentState = {
                value: this.textarea.value,
                selectionStart: this.textarea.selectionStart,
                selectionEnd: this.textarea.selectionEnd
            };

            const save = () => {
                if (this.historyIndex >= 0 && this.history[this.historyIndex].value === currentState.value) {
                    this.history[this.historyIndex].selectionStart = currentState.selectionStart;
                    this.history[this.historyIndex].selectionEnd = currentState.selectionEnd;
                    return;
                }

                // Discard any redo states ahead of current position
                if (this.historyIndex < this.history.length - 1) {
                    this.history = this.history.slice(0, this.historyIndex + 1);
                }

                this.history.push(currentState);
                if (this.history.length > this.maxHistory) {
                    this.history.shift();
                } else {
                    this.historyIndex++;
                }
            };

            if (immediate) {
                if (this.typingTimer) {
                    clearTimeout(this.typingTimer);
                    this.typingTimer = null;
                }
                save();
            } else {
                if (this.typingTimer) clearTimeout(this.typingTimer);
                this.typingTimer = setTimeout(() => {
                    this.typingTimer = null;
                    save();
                }, 300);
            }
        }

        undo() {
            // Save pending typing first so redo can return to it
            if (this.typingTimer) {
                clearTimeout(this.typingTimer);
                this.typingTimer = null;
                const currentVal = this.textarea.value;
                if (!this.history[this.historyIndex] || this.history[this.historyIndex].value !== currentVal) {
                    this.history.push({
                        value: currentVal,
                        selectionStart: this.textarea.selectionStart,
                        selectionEnd: this.textarea.selectionEnd
                    });
                    this.historyIndex++;
                }
            }

            if (this.historyIndex > 0) {
                this.historyIndex--;
                const state = this.history[this.historyIndex];
                this.applyHistoryState(state);
                return true;
            }
            return false;
        }

        redo() {
            if (this.historyIndex < this.history.length - 1) {
                this.historyIndex++;
                const state = this.history[this.historyIndex];
                this.applyHistoryState(state);
                return true;
            }
            return false;
        }

        applyHistoryState(state) {
            if (!state) return;
            this.isUndoRedoOp = true;
            this.textarea.value = state.value;
            this.textarea.selectionStart = state.selectionStart;
            this.textarea.selectionEnd = state.selectionEnd;
            this.textarea.focus();
            this.render();
            if (this.onChangeCallback) this.onChangeCallback(this.getValue());
            this.isUndoRedoOp = false;
        }

        handleKeyDown(e) {
            const isCtrlOrMeta = e.ctrlKey || e.metaKey;
            const key = e.key.toLowerCase();

            // Undo: Ctrl+Z (without shift)
            if (isCtrlOrMeta && !e.shiftKey && key === 'z') {
                e.preventDefault();
                this.undo();
                return;
            }

            // Redo: Ctrl+Shift+Z OR Ctrl+Y
            if (isCtrlOrMeta && ((e.shiftKey && key === 'z') || key === 'y')) {
                e.preventDefault();
                this.redo();
                return;
            }

            // Tab key support
            if (e.key === 'Tab') {
                e.preventDefault();
                this.recordHistory(true);
                const start = this.textarea.selectionStart;
                const end = this.textarea.selectionEnd;
                const val = this.textarea.value;

                if (e.shiftKey) {
                    // Un-indent current line
                    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
                    if (val.substr(lineStart, 4) === '    ') {
                        this.textarea.value = val.substring(0, lineStart) + val.substring(lineStart + 4);
                        this.textarea.selectionStart = Math.max(lineStart, start - 4);
                        this.textarea.selectionEnd = Math.max(lineStart, end - 4);
                    }
                } else {
                    // Indent with 4 spaces
                    this.textarea.value = val.substring(0, start) + '    ' + val.substring(end);
                    this.textarea.selectionStart = this.textarea.selectionEnd = start + 4;
                }
                this.render();
                if (this.onChangeCallback) this.onChangeCallback(this.getValue());
                this.recordHistory(true);
                return;
            }

            // Auto-closing quotes & brackets
            const pairs = {
                '(': ')',
                '[': ']',
                '{': '}',
                '"': '"',
                "'": "'"
            };

            if (pairs[e.key]) {
                const start = this.textarea.selectionStart;
                const end = this.textarea.selectionEnd;
                const val = this.textarea.value;

                // If text selected, wrap it
                if (start !== end) {
                    e.preventDefault();
                    this.recordHistory(true);
                    const selected = val.substring(start, end);
                    const wrapped = e.key + selected + pairs[e.key];
                    this.textarea.value = val.substring(0, start) + wrapped + val.substring(end);
                    this.textarea.selectionStart = start + 1;
                    this.textarea.selectionEnd = end + 1;
                    this.render();
                    if (this.onChangeCallback) this.onChangeCallback(this.getValue());
                    this.recordHistory(true);
                }
            }
        }

        getValue() {
            return this.textarea.value;
        }

        resetHistory(initialText) {
            if (this.typingTimer) {
                clearTimeout(this.typingTimer);
                this.typingTimer = null;
            }
            const val = initialText !== undefined ? initialText : this.textarea.value;
            this.history = [{
                value: val,
                selectionStart: 0,
                selectionEnd: 0
            }];
            this.historyIndex = 0;
            this.isUndoRedoOp = false;
        }

        setValue(text, resetUndoHistory = false) {
            if (resetUndoHistory) {
                this.textarea.value = text;
                this.resetHistory(text);
                this.render();
                if (this.onChangeCallback) this.onChangeCallback(text);
            } else {
                this.recordHistory(true);
                this.textarea.value = text;
                this.render();
                if (this.onChangeCallback) this.onChangeCallback(text);
                this.recordHistory(true);
            }
        }

        getCurrentLineIndent() {
            const start = this.textarea.selectionStart;
            const val = this.textarea.value;
            const lineStart = val.lastIndexOf('\n', start - 1) + 1;
            const line = val.substring(lineStart, start);
            const match = line.match(/^(\s*)/);
            return match ? match[1] : '';
        }

        insertTextWithIndentAndSelection(snippet, selectTarget) {
            this.recordHistory(true);
            this.textarea.focus();
            const start = this.textarea.selectionStart;
            const end = this.textarea.selectionEnd;
            const val = this.textarea.value;

            this.textarea.value = val.substring(0, start) + snippet + val.substring(end);
            
            if (selectTarget) {
                const offset = snippet.indexOf(selectTarget);
                if (offset !== -1) {
                    this.textarea.selectionStart = start + offset;
                    this.textarea.selectionEnd = start + offset + selectTarget.length;
                } else {
                    this.textarea.selectionStart = this.textarea.selectionEnd = start + snippet.length;
                }
            } else {
                this.textarea.selectionStart = this.textarea.selectionEnd = start + snippet.length;
            }

            this.render();
            if (this.onChangeCallback) this.onChangeCallback(this.getValue());
            this.recordHistory(true);
        }

        insertTextWithCursorOffset(snippet, offset) {
            this.recordHistory(true);
            this.textarea.focus();
            const start = this.textarea.selectionStart;
            const end = this.textarea.selectionEnd;
            const val = this.textarea.value;

            this.textarea.value = val.substring(0, start) + snippet + val.substring(end);
            this.textarea.selectionStart = this.textarea.selectionEnd = start + offset;

            this.render();
            if (this.onChangeCallback) this.onChangeCallback(this.getValue());
            this.recordHistory(true);
        }

        insertSnippet(options) {
            this.textarea.focus();
            const start = this.textarea.selectionStart;
            const end = this.textarea.selectionEnd;
            const val = this.textarea.value;
            const hasSelection = start !== end;
            const selectedText = hasSelection ? val.substring(start, end) : '';

            // Case A: Wrapping selection (e.g. quotes or brackets)
            if (hasSelection && options.wrapBefore && options.wrapAfter) {
                this.recordHistory(true);
                const wrapped = options.wrapBefore + selectedText + options.wrapAfter;
                this.textarea.value = val.substring(0, start) + wrapped + val.substring(end);
                this.textarea.selectionStart = start;
                this.textarea.selectionEnd = start + wrapped.length;
                this.render();
                if (this.onChangeCallback) this.onChangeCallback(this.getValue());
                this.recordHistory(true);
                return;
            }

            // Case B: Blank Algorithm Skeleton
            if (options.action === 'skeleton') {
                const skeleton = `Algorithme MonAlgorithme\nConstantes\n    \nVariables\n    \nDébut\n    \nFin`;
                if (!val.trim()) {
                    this.recordHistory(true);
                    this.textarea.value = skeleton;
                    this.textarea.selectionStart = 11; // after "Algorithme "
                    this.textarea.selectionEnd = 24;   // select "MonAlgorithme"
                    this.render();
                    if (this.onChangeCallback) this.onChangeCallback(this.getValue());
                    this.recordHistory(true);
                } else {
                    this.insertTextWithIndentAndSelection(skeleton, 'MonAlgorithme');
                }
                return;
            }

            // Case C: Variable Declaration Template
            if (options.action === 'var') {
                this.insertTextWithIndentAndSelection('nom : type', 'nom');
                return;
            }

            // Case D: Constant Declaration Template
            if (options.action === 'const') {
                this.insertTextWithIndentAndSelection('NOM ← valeur : type', 'NOM');
                return;
            }

            // Control Structures: Si...Finsi
            if (options.action === 'if') {
                const indent = this.getCurrentLineIndent();
                const snippet = `Si condition Alors\n${indent}    \n${indent}Finsi`;
                this.insertTextWithIndentAndSelection(snippet, 'condition');
                return;
            }

            // Control Structures: Si...Sinon...Finsi
            if (options.action === 'ifelse') {
                const indent = this.getCurrentLineIndent();
                const snippet = `Si condition Alors\n${indent}    \n${indent}Sinon\n${indent}    \n${indent}Finsi`;
                this.insertTextWithIndentAndSelection(snippet, 'condition');
                return;
            }

            // Control Structures: Selon...FinSelon
            if (options.action === 'case') {
                const indent = this.getCurrentLineIndent();
                const snippet = `Selon variable Faire\n${indent}    1, 2, 3 : \n${indent}    Sinon : \n${indent}FinSelon`;
                this.insertTextWithIndentAndSelection(snippet, 'variable');
                return;
            }

            // Repetitive Structures: Pour...FinPour
            if (options.action === 'for') {
                const indent = this.getCurrentLineIndent();
                const snippet = `Pour i ← 1 à N [1] Faire\n${indent}    \n${indent}FinPour`;
                this.insertTextWithIndentAndSelection(snippet, 'i ← 1 à N [1]');
                return;
            }

            // Repetitive Structures: TantQue...FinTantQue
            if (options.action === 'while') {
                const indent = this.getCurrentLineIndent();
                const snippet = `TantQue condition Faire\n${indent}    \n${indent}FinTantQue`;
                this.insertTextWithIndentAndSelection(snippet, 'condition');
                return;
            }

            // Repetitive Structures: Répéter...Jusqu'à
            if (options.action === 'repeat') {
                const indent = this.getCurrentLineIndent();
                const snippet = `Répéter\n${indent}    \n${indent}Jusqu'à (condition)`;
                this.insertTextWithIndentAndSelection(snippet, 'condition');
                return;
            }

            // I/O Instructions: Ecrire("")
            if (options.action === 'write') {
                this.insertTextWithCursorOffset('Ecrire("")', 8);
                return;
            }

            // I/O Instructions: Lire()
            if (options.action === 'read') {
                this.insertTextWithCursorOffset('Lire()', 5);
                return;
            }

            // Math functions: rand, min, max, sqrt, abs, arrondi
            if (options.action === 'rand') {
                this.insertTextWithIndentAndSelection('rand(min, max)', 'min, max');
                return;
            }
            if (options.action === 'min') {
                this.insertTextWithIndentAndSelection('min(a, b)', 'a, b');
                return;
            }
            if (options.action === 'max') {
                this.insertTextWithIndentAndSelection('max(a, b)', 'a, b');
                return;
            }
            if (options.action === 'sqrt') {
                this.insertTextWithIndentAndSelection('sqrt(x)', 'x');
                return;
            }
            if (options.action === 'abs') {
                this.insertTextWithIndentAndSelection('abs(x)', 'x');
                return;
            }
            if (options.action === 'arrondi') {
                this.insertTextWithIndentAndSelection('arrondi(x)', 'x');
                return;
            }

            // Standard text insertion with optional cursor offset
            this.recordHistory(true);
            const insertStr = options.val || options.text || '';
            this.textarea.value = val.substring(0, start) + insertStr + val.substring(end);
            
            let newPos = start + insertStr.length;
            if (typeof options.cursorOffset === 'number') {
                newPos = start + options.cursorOffset;
            } else if (insertStr.endsWith('()')) {
                newPos -= 1;
            }
            this.textarea.selectionStart = this.textarea.selectionEnd = newPos;

            this.render();
            if (this.onChangeCallback) this.onChangeCallback(this.getValue());
            this.recordHistory(true);
        }

        insertTextAtCursor(text) {
            this.insertSnippet({ val: text });
        }

        toggleBreakpoint(lineNum) {
            if (this.breakpoints.has(lineNum)) {
                this.breakpoints.delete(lineNum);
            } else {
                this.breakpoints.add(lineNum);
            }
            this.renderLineNumbers();
        }

        setActiveLine(lineNum) {
            this.activeLine = lineNum;
            this.renderLineNumbers();
            this.updateActiveLineMarker();
        }

        clearActiveLine() {
            this.activeLine = null;
            this.renderLineNumbers();
            this.updateActiveLineMarker();
        }

        render() {
            this.renderLineNumbers();
            this.renderHighlight();
            this.updateActiveLineMarker();
        }

        renderLineNumbers() {
            if (!this.lineNumbersEl) return;
            const lines = this.textarea.value.split('\n');
            const count = lines.length;

            let html = '';
            for (let i = 1; i <= count; i++) {
                const isActive = this.activeLine === i ? ' active-line-num' : '';
                const hasBp = this.breakpoints.has(i) ? ' has-breakpoint' : '';
                html += `<div class="line-number-item${isActive}${hasBp}" data-line="${i}">${i}</div>`;
            }
            this.lineNumbersEl.innerHTML = html;
        }

        updateActiveLineMarker() {
            if (!this.currentLineMarker) return;
            if (!this.activeLine) {
                this.currentLineMarker.style.display = 'none';
                return;
            }

            const computed = window.getComputedStyle(this.textarea);
            const lineHeight = parseFloat(computed.lineHeight) || 22;
            const paddingTop = parseFloat(computed.paddingTop) || 14;
            const top = paddingTop + (this.activeLine - 1) * lineHeight - this.textarea.scrollTop;
            this.currentLineMarker.style.display = 'block';
            this.currentLineMarker.style.top = `${top}px`;
            this.currentLineMarker.style.height = `${lineHeight}px`;

            // Auto-scroll if active line is outside visible editor window
            const editorHeight = this.textarea.clientHeight;
            const lineTop = paddingTop + (this.activeLine - 1) * lineHeight;
            if (lineTop < this.textarea.scrollTop || lineTop > this.textarea.scrollTop + editorHeight - lineHeight * 2) {
                this.textarea.scrollTop = Math.max(0, lineTop - editorHeight / 3);
                this.syncScroll();
            }
        }

        notifyCursorChange() {
            if (!this.onCursorChangeCallback) return;
            const pos = this.textarea.selectionStart || 0;
            const before = this.textarea.value.slice(0, pos);
            const lines = before.split('\n');
            const line = lines.length;
            const col = lines[lines.length - 1].length + 1;
            this.onCursorChangeCallback(line, col);
        }

        renderHighlight() {
            if (!this.highlightEl) return;
            const code = this.textarea.value;
            this.highlightEl.innerHTML = this.highlightCode(code) + '<br>';
        }

        escapeHtml(text) {
            return text
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        }

        highlightCode(code) {
            // Regex-based tokenizer for beautiful real-time syntax highlighting
            const tokenRegex = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b(?:Algorithme|Variables|Variable|Constantes|Constante|D[ée]but|Fin|Si|Alors|Sinon|Finsi|Pour|Faire|FinPour|TantQue|FinTantQue|R[ée]p[ée]ter|Jusqu'[àa]|Selon|FinSelon|Lire|Ecrire|[ÉE]crire|Vrai|Faux|ET|OU|NON|MOD|DIV|len|length|substring|ucase|lcase|int|round|abs|sqrt|racine|min|max|rand|alea|arrondi|puissance|pow)\b)|(\b(?:entier|int|r[ée]els?|float|caract[èe]re?|char|cha[îi]nes?(?: de caract[èe]res?)?|string|bool[ée]ens?|bool|tableau|array)\b)|(\b\d+(?:\.\d+)?\b)|(←|<-|<=|>=|!=|≠|≤|≥|\^|[+\-*/%=<>&|])/gi;

            let result = '';
            let lastIndex = 0;
            let match;

            while ((match = tokenRegex.exec(code)) !== null) {
                // Non-matched plain text before token
                if (match.index > lastIndex) {
                    result += this.escapeHtml(code.substring(lastIndex, match.index));
                }

                const [full, comment, stringLit, keyword, typeKw, numberLit, operator] = match;

                if (comment) {
                    result += `<span class="tok-comment">${this.escapeHtml(full)}</span>`;
                } else if (stringLit) {
                    result += `<span class="tok-string">${this.escapeHtml(full)}</span>`;
                } else if (keyword) {
                    const lk = keyword.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                    if (lk === 'lire' || lk === 'ecrire') {
                        result += `<span class="tok-io">${this.escapeHtml(full)}</span>`;
                    } else if (lk === 'vrai' || lk === 'faux') {
                        result += `<span class="tok-bool">${this.escapeHtml(full)}</span>`;
                    } else {
                        result += `<span class="tok-keyword">${this.escapeHtml(full)}</span>`;
                    }
                } else if (typeKw) {
                    result += `<span class="tok-type">${this.escapeHtml(full)}</span>`;
                } else if (numberLit) {
                    result += `<span class="tok-number">${this.escapeHtml(full)}</span>`;
                } else if (operator) {
                    result += `<span class="tok-operator">${this.escapeHtml(full)}</span>`;
                } else {
                    result += this.escapeHtml(full);
                }

                lastIndex = tokenRegex.lastIndex;
            }

            if (lastIndex < code.length) {
                result += this.escapeHtml(code.substring(lastIndex));
            }

            return result;
        }
    }

    PseudoCode.EditorController = EditorController;
})();
