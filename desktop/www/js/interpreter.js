// ============================================================
// PseudoCode GI1-2 — Interpreter (Step-by-step Executor)
// Pr. TAHA Anass — FSA-Taroudant
// ============================================================

var PseudoCode = PseudoCode || {};

(function () {
    'use strict';

    // ── Deep clone helper ────────────────────────────────────
    function deepClone(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        if (Array.isArray(obj)) return obj.map(deepClone);
        const clone = {};
        for (const k of Object.keys(obj)) clone[k] = deepClone(obj[k]);
        return clone;
    }

    // ── Type helpers ─────────────────────────────────────────
    function defaultValue(typeName) {
        switch (typeName) {
            case 'entier': return 0;
            case 'reel': return 0.0;
            case 'chaine': return '';
            case 'caractere': return ' ';
            case 'booleen': return false;
            default: return 0;
        }
    }

    function typeLabel(typeName) {
        const labels = {
            'entier': 'Entier', 'reel': 'Réel', 'chaine': 'Chaîne',
            'caractere': 'Caractère', 'booleen': 'Booléen', 'tableau': 'Tableau'
        };
        return labels[typeName] || typeName;
    }

    function coerceInput(raw, typeName) {
        const s = (raw !== null && raw !== undefined) ? String(raw).trim() : '';
        switch (typeName) {
            case 'entier': {
                if (!/^-?\d+$/.test(s)) {
                    throw new PseudoCode.PseudoCodeError(`"${s}" n'est pas un entier valide (ex: 42, -5).`, 0, 0);
                }
                const v = parseInt(s, 10);
                if (isNaN(v)) throw new PseudoCode.PseudoCodeError(`Impossible de convertir "${s}" en entier.`, 0, 0);
                return v;
            }
            case 'reel': {
                if (!/^-?\d+(\.\d+)?$/.test(s)) {
                    throw new PseudoCode.PseudoCodeError(`"${s}" n'est pas un réel valide (ex: 3.14, 10).`, 0, 0);
                }
                const v = parseFloat(s);
                if (isNaN(v)) throw new PseudoCode.PseudoCodeError(`Impossible de convertir "${s}" en réel.`, 0, 0);
                return v;
            }
            case 'chaine': return s;
            case 'caractere': {
                let charVal = s;
                if (s === '\\n') charVal = '\n';
                else if (s === '\\t') charVal = '\t';
                else if (s === '\\r') charVal = '\r';
                else if (s === '\\\\') charVal = '\\';
                if (charVal.length !== 1) throw new PseudoCode.PseudoCodeError(`Un caractère doit comporter exactement 1 symbole, reçu "${s}".`, 0, 0);
                return charVal;
            }
            case 'booleen': {
                const l = s.toLowerCase();
                if (l === 'vrai' || l === 'true' || l === '1') return true;
                if (l === 'faux' || l === 'false' || l === '0') return false;
                throw new PseudoCode.PseudoCodeError(`Valeur booléenne invalide (attendu VRAI ou FAUX).`, 0, 0);
            }
            default: return s;
        }
    }

    function valueToString(v, typeName) {
        if (v === true) return 'VRAI';
        if (v === false) return 'FAUX';
        if (v === null || v === undefined) return '?';
        if (Array.isArray(v)) {
            return '[' + v.map(item => valueToString(item, typeName)).join(', ') + ']';
        }

        const isReel = typeName && (
            typeName === 'reel' ||
            typeName === 'réel' ||
            typeName === 'Réel' ||
            typeName === 'reels' ||
            typeName === 'réels' ||
            typeName === 'float'
        );

        if (isReel) {
            const num = Number(v);
            if (!isNaN(num) && Number.isFinite(num)) {
                if (Number.isInteger(num)) {
                    return num.toFixed(1);
                }
                return String(num);
            }
        }

        return String(v);
    }

    // ── Environment (variable scope) ─────────────────────────
    class Environment {
        constructor() {
            this.vars = {};      // { name: { value, type, isConst, isArray, dimensions } }
        }

        declare(name, typeName, isConst, isArray, dimensions) {
            if (isArray) {
                const totalDims = dimensions.map(d => d);
                let arr;
                if (totalDims.length === 1) {
                    arr = new Array(totalDims[0]).fill(null).map(() => defaultValue(typeName));
                } else if (totalDims.length === 2) {
                    arr = [];
                    for (let i = 0; i < totalDims[0]; i++) {
                        arr.push(new Array(totalDims[1]).fill(null).map(() => defaultValue(typeName)));
                    }
                }
                this.vars[name] = { value: arr, type: typeName, isConst, isArray: true, dimensions: totalDims };
            } else {
                this.vars[name] = { value: defaultValue(typeName), type: typeName, isConst, isArray: false, dimensions: [] };
            }
        }

        has(name) { return name in this.vars; }

        get(name, line) {
            if (!this.has(name))
                throw new PseudoCode.PseudoCodeError(`Variable ou constante non déclarée : '${name}'`, line || 0, 0);
            return this.vars[name];
        }

        set(name, value, line) {
            const v = this.get(name, line);
            if (v.isConst)
                throw new PseudoCode.PseudoCodeError(`Impossible de modifier la constante '${name}'`, line || 0, 0);

            if (v.isArray) {
                if (!Array.isArray(value)) {
                    throw new PseudoCode.PseudoCodeError(
                        `Impossible d'affecter une valeur scalaire au tableau '${name}'. Attendu une liste entre crochets [ ... ].`,
                        line || 0, 0
                    );
                }
                this._validateAndCopyArray(name, v, value, line);
                return;
            }

            if (Array.isArray(value)) {
                throw new PseudoCode.PseudoCodeError(
                    `Impossible d'affecter un tableau à la variable scalaire '${name}'.`,
                    line || 0, 0
                );
            }

            v.value = value;
        }

        _validateAndCopyArray(name, v, value, line) {
            if (v.dimensions.length === 1) {
                const expected = v.dimensions[0];
                if (value.length !== expected) {
                    throw new PseudoCode.PseudoCodeError(
                        `Taille de tableau incompatible : le tableau '${name}' attend exactement ${expected} élément(s), mais a reçu ${value.length}.`,
                        line || 0, 0
                    );
                }
                for (let i = 0; i < expected; i++) {
                    if (Array.isArray(value[i])) {
                        throw new PseudoCode.PseudoCodeError(
                            `Élément ${i} incompatible : le tableau 1D '${name}' ne peut pas contenir de sous-tableau.`,
                            line || 0, 0
                        );
                    }
                    v.value[i] = value[i];
                }
            } else if (v.dimensions.length === 2) {
                const rows = v.dimensions[0];
                const cols = v.dimensions[1];
                if (value.length !== rows) {
                    throw new PseudoCode.PseudoCodeError(
                        `Dimensions de matrice incompatibles : la matrice '${name}' attend ${rows} ligne(s), mais a reçu ${value.length}.`,
                        line || 0, 0
                    );
                }
                for (let r = 0; r < rows; r++) {
                    if (!Array.isArray(value[r]) || value[r].length !== cols) {
                        const got = Array.isArray(value[r]) ? value[r].length : 0;
                        throw new PseudoCode.PseudoCodeError(
                            `Ligne ${r} incompatible : la matrice '${name}' attend ${cols} colonne(s), mais a reçu ${got}.`,
                            line || 0, 0
                        );
                    }
                    for (let c = 0; c < cols; c++) {
                        v.value[r][c] = value[r][c];
                    }
                }
            }
        }

        getArrayElement(name, indices, line) {
            const v = this.get(name, line);
            if (!v.isArray)
                throw new PseudoCode.PseudoCodeError(`'${name}' n'est pas un tableau.`, line || 0, 0);
            this._checkBounds(name, v, indices, line);
            if (indices.length === 1) return v.value[indices[0]];
            return v.value[indices[0]][indices[1]];
        }

        setArrayElement(name, indices, value, line) {
            const v = this.get(name, line);
            if (!v.isArray)
                throw new PseudoCode.PseudoCodeError(`'${name}' n'est pas un tableau.`, line || 0, 0);
            if (v.isConst)
                throw new PseudoCode.PseudoCodeError(`Impossible de modifier le tableau constant '${name}'.`, line || 0, 0);
            this._checkBounds(name, v, indices, line);
            if (indices.length === 1) v.value[indices[0]] = value;
            else v.value[indices[0]][indices[1]] = value;
        }

        _checkBounds(name, v, indices, line) {
            if (indices.length === 1) {
                if (indices[0] < 0 || indices[0] >= v.dimensions[0])
                    throw new PseudoCode.PseudoCodeError(
                        `Indice hors limites : ${name}[${indices[0]}] (taille : ${v.dimensions[0]}, indices valides : 0..${v.dimensions[0] - 1}).`, line || 0, 0);
            } else if (indices.length === 2) {
                if (indices[0] < 0 || indices[0] >= v.dimensions[0])
                    throw new PseudoCode.PseudoCodeError(
                        `Indice ligne hors limites : ${name}[${indices[0]}][...] (lignes : 0..${v.dimensions[0] - 1}).`, line || 0, 0);
                if (indices[1] < 0 || indices[1] >= v.dimensions[1])
                    throw new PseudoCode.PseudoCodeError(
                        `Indice colonne hors limites : ${name}[...][${indices[1]}] (colonnes : 0..${v.dimensions[1] - 1}).`, line || 0, 0);
            }
        }

        // Snapshot for the variables panel
        getSnapshot() {
            const snap = {};
            for (const [name, v] of Object.entries(this.vars)) {
                snap[name] = {
                    type: typeLabel(v.type),
                    rawType: v.type,
                    value: deepClone(v.value),
                    isArray: v.isArray,
                    dimensions: v.dimensions.slice(),
                    isConst: v.isConst,
                };
            }
            return snap;
        }
    }

    // ── Interpreter ──────────────────────────────────────────
    class Interpreter {
        constructor(ast, inputCallback, stepCallback, onBeforeRead) {
            this.ast = ast;
            this.inputCallback = inputCallback; // async (varName, varType, lastOutput) => string
            this.stepCallback = stepCallback;   // async (snapshot, stepIndex) => void
            this.onBeforeRead = onBeforeRead;   // async (line, varName, varType) => void
            this.env = new Environment();
            this.snapshots = [];
            this.outputText = '';
            this.maxSteps = 100000; // safety limit
            this.stepCount = 0;
            this.isAborted = false;
        }

        abort() {
            this.isAborted = true;
        }

        async addSnapshot(line, instruction, isInput, inputMeta) {
            if (this.isAborted) {
                throw new Error('EXECUTION_ABORTED');
            }
            const snap = {
                line: line,
                variables: this.env.getSnapshot(),
                output: this.outputText,
                instruction: instruction || '',
                isInput: isInput || false,
                inputMeta: inputMeta || null,
            };
            this.snapshots.push(snap);
            if (this.stepCallback) {
                await this.stepCallback(snap, this.snapshots.length - 1);
            }
            return snap;
        }

        checkStepLimit(line) {
            this.stepCount++;
            if (this.stepCount > this.maxSteps)
                throw new PseudoCode.PseudoCodeError(
                    `Limite de ${this.maxSteps} étapes dépassée. Boucle infinie probable.`, line, 0);
        }

        async run() {
            try {
                // 1. Algorithme header step (Line 1)
                if (this.ast.headerLine) {
                    await this.addSnapshot(this.ast.headerLine, `Algorithme ${this.ast.name}`);
                }

                // 2. Declarations (in exact source order)
                if (this.ast.declarations && this.ast.declarations.length > 0) {
                    for (const decl of this.ast.declarations) {
                        if (decl.type === 'SectionHeader') {
                            await this.addSnapshot(decl.line, decl.section);
                        } else if (decl.type === 'ConstDecl') {
                            const val = this.evalExpr(decl.value, decl.line);
                            this.env.declare(decl.name, decl.varType, true, false, []);
                            this.env.vars[decl.name].value = val;
                            await this.addSnapshot(decl.line, `Constante ${decl.name} ← ${valueToString(val)} : ${typeLabel(decl.varType)}`);
                        } else if (decl.type === 'VarGroup') {
                            for (const v of decl.vars) {
                                const dims = v.dimensions.map(d => this.evalExpr(d, v.line));
                                this.env.declare(v.name, v.varType, false, v.isArray, dims);
                            }
                            const names = decl.vars.map(v => `${v.name} : ${typeLabel(v.varType)}`).join(', ');
                            await this.addSnapshot(decl.line, `Déclaration : ${names}`);
                        }
                    }
                } else {
                    // Fallback for legacy ASTs without declarations array
                    if (this.ast.constants && this.ast.constants.length > 0) {
                        for (const c of this.ast.constants) {
                            const val = this.evalExpr(c.value, c.line);
                            this.env.declare(c.name, c.varType, true, false, []);
                            this.env.vars[c.name].value = val;
                            await this.addSnapshot(c.line, `Constante ${c.name} ← ${valueToString(val)} : ${typeLabel(c.varType)}`);
                        }
                    }

                    if (this.ast.variables && this.ast.variables.length > 0) {
                        for (const v of this.ast.variables) {
                            const dims = v.dimensions.map(d => this.evalExpr(d, v.line));
                            this.env.declare(v.name, v.varType, false, v.isArray, dims);
                        }
                        const varLine = (this.ast.variables[0] && this.ast.variables[0].line) || this.ast.variablesLine || 2;
                        const names = this.ast.variables.map(v => v.name).join(', ');
                        await this.addSnapshot(varLine, `Déclaration des variables : ${names}`);
                    }
                }

                // 4. Début step
                if (this.ast.debutLine) {
                    await this.addSnapshot(this.ast.debutLine, 'Début');
                }

                // 5. Body statements
                for (const stmt of this.ast.body) {
                    await this.execStmt(stmt);
                }

                // 6. Fin step
                const endLine = this.ast.finLine || (this.ast.body.length > 0 ? this.ast.body[this.ast.body.length - 1].line + 1 : 0);
                if (this.outputText.length > 0 && !this.outputText.endsWith('\n')) {
                    this.outputText += '\n';
                }
                this.outputText += '✓ Fin de l\'algorithme.\n';
                await this.addSnapshot(endLine, 'Fin de l\'algorithme');
            } catch (err) {
                if (err.message === 'EXECUTION_ABORTED') {
                    return this.snapshots;
                }
                if (err instanceof PseudoCode.PseudoCodeError) {
                    this.outputText += `\n❌ Erreur ligne ${err.line} : ${err.message}`;
                    await this.addSnapshot(err.line, `Erreur : ${err.message}`);
                } else {
                    this.outputText += `\n❌ Erreur interne : ${err.message}`;
                    await this.addSnapshot(0, `Erreur interne : ${err.message}`);
                }
            }
            return this.snapshots;
        }

        // ─── Statement execution ─────────────────────────────
        async execStmt(stmt) {
            this.checkStepLimit(stmt.line);

            switch (stmt.type) {
                case 'Assign': return await this.execAssign(stmt);
                case 'Write': return await this.execWrite(stmt);
                case 'Read': return await this.execRead(stmt);
                case 'If': return await this.execIf(stmt);
                case 'For': return await this.execFor(stmt);
                case 'While': return await this.execWhile(stmt);
                case 'Repeat': return await this.execRepeat(stmt);
                case 'Case': return await this.execCase(stmt);
                default:
                    throw new PseudoCode.PseudoCodeError(`Instruction inconnue : ${stmt.type}`, stmt.line, 0);
            }
        }

        async execAssign(stmt) {
            const val = this.evalExpr(stmt.value, stmt.line);
            const targetVar = this.env.has(stmt.target.name) ? this.env.get(stmt.target.name, stmt.line) : null;
            const targetType = targetVar ? targetVar.type : null;
            if (stmt.target.type === 'ArrayAccess') {
                const indices = stmt.target.indices.map(i => this.evalExpr(i, stmt.line));
                this.env.setArrayElement(stmt.target.name, indices, val, stmt.line);
                const idxStr = indices.map(i => `[${i}]`).join('');
                await this.addSnapshot(stmt.line, `${stmt.target.name}${idxStr} ← ${valueToString(val, targetType)}`);
            } else {
                this.env.set(stmt.target.name, val, stmt.line);
                await this.addSnapshot(stmt.line, `${stmt.target.name} ← ${valueToString(val, targetType)}`);
            }
        }

        async execWrite(stmt) {
            if (stmt.args.length === 0) {
                this.outputText += '\n';
                await this.addSnapshot(stmt.line, 'Ecrire (saut de ligne)');
                return;
            }
            const parts = stmt.args.map(a => {
                const v = this.evalExpr(a, stmt.line);
                let typeHint = null;
                if (a.type === 'Identifier' && this.env.has(a.name)) {
                    typeHint = this.env.get(a.name, stmt.line).type;
                } else if (a.type === 'ArrayAccess' && this.env.has(a.name)) {
                    typeHint = this.env.get(a.name, stmt.line).type;
                }
                if (Array.isArray(v) && v.length > 0 && Array.isArray(v[0])) {
                    return v.map(row => valueToString(row, typeHint)).join('\n');
                }
                return valueToString(v, typeHint);
            });
            const text = parts.join('');
            this.outputText += text;
            const label = text.length > 0 ? `Ecrire : ${text.replace(/\n/g, ' ↵ ')}` : 'Ecrire';
            await this.addSnapshot(stmt.line, label);
        }

        async execRead(stmt) {
            for (const target of stmt.targets) {
                let varType = 'chaine';
                if (target.type === 'Identifier' && this.env.has(target.name)) {
                    varType = this.env.get(target.name, stmt.line).type;
                } else if (target.type === 'ArrayAccess' && this.env.has(target.name)) {
                    varType = this.env.get(target.name, stmt.line).type;
                }

                const targetStr = target.type === 'ArrayAccess'
                    ? `${target.name}[${target.indices.map(i => this.evalExpr(i, stmt.line)).join(', ')}]`
                    : target.name;

                // Notify UI that we reached the Lire instruction before showing the modal
                if (this.onBeforeRead) {
                    await this.onBeforeRead(stmt.line, targetStr, varType);
                }

                // Extract last non-empty line of console output as context hint
                const lines = this.outputText.trim().split('\n');
                const lastOutput = lines.length > 0 ? lines[lines.length - 1] : '';

                // Call input callback (shows prominent popup dialog!)
                const rawInput = await this.inputCallback(targetStr, varType, lastOutput);
                const val = coerceInput(rawInput, varType);

                if (target.type === 'ArrayAccess') {
                    const indices = target.indices.map(i => this.evalExpr(i, stmt.line));
                    this.env.setArrayElement(target.name, indices, val, stmt.line);
                } else {
                    this.env.set(target.name, val, stmt.line);
                }

                // Append user input echo to console output
                this.outputText += `> ${valueToString(val, varType)}\n`;
                await this.addSnapshot(stmt.line, `Lire(${targetStr}) ← ${valueToString(val, varType)}`);
            }
        }

        async execIf(stmt) {
            const cond = this.evalExpr(stmt.condition, stmt.line);
            await this.addSnapshot(stmt.line, `Si ${valueToString(cond)} alors...`);

            if (cond) {
                for (const s of stmt.thenBody) await this.execStmt(s);
            } else {
                let handled = false;
                for (const eif of stmt.elseIfClauses) {
                    const ec = this.evalExpr(eif.condition, stmt.line);
                    await this.addSnapshot(stmt.line, `Sinon si ${valueToString(ec)} alors...`);
                    if (ec) {
                        for (const s of eif.body) await this.execStmt(s);
                        handled = true;
                        break;
                    }
                }
                if (!handled && stmt.elseBody) {
                    await this.addSnapshot(stmt.line, 'Sinon...');
                    for (const s of stmt.elseBody) await this.execStmt(s);
                }
            }
        }

        async execFor(stmt) {
            const startVal = this.evalExpr(stmt.start, stmt.line);
            const endVal = this.evalExpr(stmt.end, stmt.line);
            let stepVal = stmt.step ? this.evalExpr(stmt.step, stmt.line) : (startVal <= endVal ? 1 : -1);

            if (stepVal === 0) throw new PseudoCode.PseudoCodeError("Le pas d'une boucle Pour ne peut pas être 0.", stmt.line, 0);

            this.env.set(stmt.varName, startVal, stmt.line);
            await this.addSnapshot(stmt.line, `Pour ${stmt.varName} ← ${startVal} à ${endVal} [${stepVal}]`);

            let current = startVal;
            while (stepVal > 0 ? current < endVal : current > endVal) {
                this.env.set(stmt.varName, current, stmt.line);
                await this.addSnapshot(stmt.line, `${stmt.varName} = ${current}`);

                for (const s of stmt.body) await this.execStmt(s);

                current += stepVal;
                this.checkStepLimit(stmt.line);
            }
        }

        async execWhile(stmt) {
            while (true) {
                const cond = this.evalExpr(stmt.condition, stmt.line);
                await this.addSnapshot(stmt.line, `TantQue (${valueToString(cond)})`);
                if (!cond) break;
                for (const s of stmt.body) await this.execStmt(s);
                this.checkStepLimit(stmt.line);
            }
        }

        async execRepeat(stmt) {
            while (true) {
                for (const s of stmt.body) await this.execStmt(s);
                const cond = this.evalExpr(stmt.condition, stmt.line);
                await this.addSnapshot(stmt.line, `Jusqu'à (${valueToString(cond)})`);
                if (cond) break;
                this.checkStepLimit(stmt.line);
            }
        }

        async execCase(stmt) {
            const selVal = this.evalExpr(stmt.selector, stmt.line);
            await this.addSnapshot(stmt.line, `Selon ${valueToString(selVal)}...`);

            let matched = false;
            for (const c of stmt.cases) {
                const exprList = c.values || (c.value ? [c.value] : []);
                let caseMatch = false;
                for (const valExpr of exprList) {
                    const caseVal = this.evalExpr(valExpr, c.line || stmt.line);
                    if (selVal === caseVal) {
                        caseMatch = true;
                        break;
                    }
                }
                if (caseMatch) {
                    for (const s of c.body) await this.execStmt(s);
                    matched = true;
                    break;
                }
            }
            if (!matched && stmt.otherwise) {
                await this.addSnapshot(stmt.line, 'Sinon (par défaut)...');
                for (const s of stmt.otherwise) await this.execStmt(s);
            }
        }

        // ─── Expression evaluation ───────────────────────────
        evalExpr(node, line) {
            if (!node) throw new PseudoCode.PseudoCodeError("Expression manquante.", line || 0, 0);

            switch (node.type) {
                case 'Literal': return node.value;
                case 'ArrayLiteral': return node.elements.map(e => this.evalExpr(e, line));
                case 'Identifier': return this.env.get(node.name, node.line || line).value;
                case 'ArrayAccess': {
                    const indices = node.indices.map(i => this.evalExpr(i, line));
                    return this.env.getArrayElement(node.name, indices, node.line || line);
                }
                case 'FuncCall': return this.evalFunc(node, line);
                case 'UnaryExpr': return this.evalUnary(node, line);
                case 'BinaryExpr': return this.evalBinary(node, line);
                default:
                    throw new PseudoCode.PseudoCodeError(`Nœud d'expression inconnu : ${node.type}`, line, 0);
            }
        }

        evalUnary(node, line) {
            const val = this.evalExpr(node.operand, line);
            switch (node.op) {
                case '-': return -val;
                case 'non': return !val;
                default:
                    throw new PseudoCode.PseudoCodeError(`Opérateur unaire inconnu : ${node.op}`, line, 0);
            }
        }

        evalBinary(node, line) {
            const l = this.evalExpr(node.left, line);
            const r = this.evalExpr(node.right, line);

            switch (node.op) {
                case '+': return (typeof l === 'string' || typeof r === 'string') ? String(l) + String(r) : l + r;
                case '-': return l - r;
                case '*': return l * r;
                case '/':
                    if (r === 0) throw new PseudoCode.PseudoCodeError('Division par zéro.', line, 0);
                    return l / r;
                case 'div':
                    if (r === 0) throw new PseudoCode.PseudoCodeError('Division entière par zéro.', line, 0);
                    return Math.trunc(l / r);
                case 'mod':
                case '%':
                    if (r === 0) throw new PseudoCode.PseudoCodeError('Modulo par zéro.', line, 0);
                    return l % r;
                case '&': return String(l) + String(r);
                case '^': return Math.pow(l, r);
                case '=':
                case '==': return l === r;
                case '<>':
                case '!=': return l !== r;
                case '<': return l < r;
                case '>': return l > r;
                case '<=': return l <= r;
                case '>=': return l >= r;
                case 'et': return l && r;
                case 'ou': return l || r;
                default:
                    throw new PseudoCode.PseudoCodeError(`Opérateur binaire inconnu : ${node.op}`, line, 0);
            }
        }

        evalFunc(node, line) {
            const name = node.name.toLowerCase();
            const args = node.args.map(a => this.evalExpr(a, line));

            switch (name) {
                case 'len': {
                    if (args.length !== 1) throw new PseudoCode.PseudoCodeError("len() attend exactement 1 argument.", line, 0);
                    const varName = node.args[0].type === 'Identifier' ? node.args[0].name : null;
                    if (varName && this.env.has(varName)) {
                        const v = this.env.get(varName, line);
                        if (v.isArray) return v.dimensions[0];
                    }
                    if (typeof args[0] === 'string') return args[0].length;
                    if (Array.isArray(args[0])) return args[0].length;
                    throw new PseudoCode.PseudoCodeError("len() : argument invalide.", line, 0);
                }
                case 'length': {
                    if (args.length !== 1) throw new PseudoCode.PseudoCodeError("LENGTH() attend exactement 1 argument.", line, 0);
                    if (typeof args[0] === 'string') return args[0].length;
                    throw new PseudoCode.PseudoCodeError("LENGTH() : l'argument doit être une chaîne.", line, 0);
                }
                case 'substring': {
                    if (args.length < 2 || args.length > 3) throw new PseudoCode.PseudoCodeError("SUBSTRING() attend 2 ou 3 arguments.", line, 0);
                    const str = String(args[0]);
                    const start = args[1];
                    const length = args.length === 3 ? args[2] : str.length - start;
                    return str.substr(start, length);
                }
                case 'ucase': return String(args[0]).toUpperCase();
                case 'lcase': return String(args[0]).toLowerCase();
                case 'int':
                case 'tronc':
                    return Math.trunc(args[0]);
                case 'arrondi':
                case 'round':
                    if (args.length !== 1) throw new PseudoCode.PseudoCodeError("arrondi() attend exactement 1 argument.", line, 0);
                    return Math.round(args[0]);
                case 'abs':
                    if (args.length !== 1) throw new PseudoCode.PseudoCodeError("abs() attend exactement 1 argument.", line, 0);
                    return Math.abs(args[0]);
                case 'sqrt':
                case 'racine': {
                    if (args.length !== 1) throw new PseudoCode.PseudoCodeError("sqrt() attend exactement 1 argument.", line, 0);
                    if (args[0] < 0) throw new PseudoCode.PseudoCodeError("sqrt() : la racine carrée d'un nombre négatif est impossible dans les réels.", line, 0);
                    return Math.sqrt(args[0]);
                }
                case 'min': {
                    if (args.length < 2) throw new PseudoCode.PseudoCodeError("min() attend au moins 2 arguments (ex: min(a, b)).", line, 0);
                    return Math.min(...args);
                }
                case 'max': {
                    if (args.length < 2) throw new PseudoCode.PseudoCodeError("max() attend au moins 2 arguments (ex: max(a, b)).", line, 0);
                    return Math.max(...args);
                }
                case 'rand':
                case 'alea': {
                    if (args.length !== 2) throw new PseudoCode.PseudoCodeError("rand() attend 2 arguments : borne inférieure et borne supérieure (ex: rand(1, 10)).", line, 0);
                    const min = Math.min(args[0], args[1]);
                    const max = Math.max(args[0], args[1]);
                    return Math.floor(Math.random() * (max - min + 1)) + min;
                }
                case 'puissance':
                case 'pow': {
                    if (args.length !== 2) throw new PseudoCode.PseudoCodeError("puissance() attend 2 arguments : base et exposant (ex: puissance(2, 3)).", line, 0);
                    return Math.pow(args[0], args[1]);
                }
                default:
                    throw new PseudoCode.PseudoCodeError(`Fonction inconnue : '${node.name}'`, line, 0);
            }
        }
    }

    PseudoCode.Interpreter = Interpreter;
    PseudoCode.Environment = Environment;
    PseudoCode.valueToString = valueToString;
    PseudoCode.typeLabel = typeLabel;
    PseudoCode.coerceInput = coerceInput;
})();
