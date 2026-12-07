// ============================================================
// PseudoCode GI1-2 — Parser (AST Builder)
// Pr. TAHA Anass — FSAT
// ============================================================

var PseudoCode = PseudoCode || {};

(function () {
    'use strict';

    const TT = PseudoCode.TokenType;

    function normalizeKw(value) {
        return value.toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/'/g, '');
    }

    // ── Parser ───────────────────────────────────────────────
    class Parser {
        constructor(tokens) {
            this.tokens = tokens;
            this.pos = 0;
        }

        // ─── Token navigation ────────────────────────────────
        current() { return this.tokens[this.pos]; }
        peek(offset) { return this.tokens[this.pos + (offset || 1)] || { type: TT.EOF, value: '', line: 0, col: 0 }; }
        advance() { const t = this.tokens[this.pos]; this.pos++; return t; }
        isEOF() { return this.current().type === TT.EOF; }

        expect(type) {
            const t = this.current();
            if (t.type !== type) throw this.error(`Attendu ${type}, mais trouvé '${t.value}' (${t.type})`);
            return this.advance();
        }
        match(type) {
            if (this.current().type === type) { this.advance(); return true; }
            return false;
        }
        skipNL() { while (this.current().type === TT.NEWLINE) this.advance(); }

        isKw(name) {
            const t = this.current();
            return t.type === TT.KEYWORD && normalizeKw(t.value) === normalizeKw(name);
        }
        isKwAny(names) {
            const t = this.current();
            if (t.type !== TT.KEYWORD) return false;
            const n = normalizeKw(t.value);
            return names.some(k => normalizeKw(k) === n);
        }
        // Check if current identifier matches a context word (a, de, par, pas)
        isWord(w) {
            const t = this.current();
            return (t.type === TT.IDENTIFIER || t.type === TT.KEYWORD) && normalizeKw(t.value) === normalizeKw(w);
        }
        consumeKw(name) {
            if (!this.isKw(name) && !this.isWord(name)) throw this.error(`Attendu '${name}', mais trouvé '${this.current().value}'`);
            return this.advance();
        }
        error(msg) {
            const t = this.current();
            return new PseudoCode.PseudoCodeError(msg, t.line, t.col);
        }

        // ─── Top-level ──────────────────────────────────────
        parse() {
            this.skipNL();
            let name = 'SansNom';
            let headerLine = 1;
            // Optional: Algorithme header
            if (this.isKw('algorithme')) {
                headerLine = this.current().line;
                this.advance();
                if (this.current().type === TT.IDENTIFIER || this.current().type === TT.KEYWORD) {
                    name = this.advance().value;
                }
                this.skipNL();
            }

            // Sections: Constantes / Variables (any order, optional)
            let constants = [];
            let variables = [];
            let declarations = [];
            let constantesLine = null;
            let variablesLine = null;

            while (!this.isEOF()) {
                this.skipNL();
                if (this.isKwAny(['constantes', 'constante'])) {
                    if (!constantesLine) constantesLine = this.current().line;
                    this.parseConstantsSection(declarations, constants);
                } else if (this.isKwAny(['variables', 'variable'])) {
                    if (!variablesLine) variablesLine = this.current().line;
                    this.parseVariablesSection(declarations, variables);
                } else {
                    break;
                }
            }

            // Body: Début ... Fin
            this.skipNL();
            let body = [];
            let debutLine = null;
            let finLine = null;
            if (this.isKwAny(['debut', 'début'])) {
                debutLine = this.current().line;
                this.advance();
                this.skipNL();
                body = this.parseStatementList(['fin']);
                if (this.isKw('fin')) {
                    finLine = this.current().line;
                    this.advance();
                }
            }
            this.skipNL();

            return {
                type: 'Program',
                name,
                headerLine,
                constantesLine,
                constants,
                variablesLine,
                variables,
                declarations,
                debutLine,
                finLine,
                body
            };
        }

        // ─── Constants section ──────────────────────────────
        parseConstantsSection(declarations, constantsList) {
            const kwLine = this.current().line;
            this.advance(); // Constantes
            this.skipNL();
            if (!this.isEOF() && this.current().line !== kwLine && !this.isKwAny(['variables', 'variable', 'debut', 'début', 'fin'])) {
                if (declarations) declarations.push({ type: 'SectionHeader', section: 'Constantes', line: kwLine });
            }
            const decls = [];
            while (!this.isEOF() && !this.isKwAny(['variables', 'variable', 'debut', 'début', 'fin'])) {
                if (this.current().type === TT.NEWLINE) { this.skipNL(); continue; }
                const c = this.parseConstantDecl();
                decls.push(c);
                if (constantsList) constantsList.push(c);
                if (declarations) declarations.push(c);
                this.skipNL();
            }
            return decls;
        }

        parseConstantDecl() {
            const line = this.current().line;
            const nameToken = this.expect(TT.IDENTIFIER);
            // ← or = or <-
            if (this.current().type !== TT.ASSIGN && this.current().type !== TT.EQ)
                throw this.error("Attendu '←' ou '=' après le nom de la constante");
            this.advance();
            const value = this.parseExpression();
            this.expect(TT.COLON);
            const varType = this.parseType();
            return { type: 'ConstDecl', name: nameToken.value, value, varType, line };
        }

        // ─── Variables section ──────────────────────────────
        parseVariablesSection(declarations, variablesList) {
            const kwLine = this.current().line;
            this.advance(); // Variables
            this.skipNL();
            if (!this.isEOF() && this.current().line !== kwLine && !this.isKwAny(['constantes', 'constante', 'debut', 'début', 'fin'])) {
                if (declarations) declarations.push({ type: 'SectionHeader', section: 'Variables', line: kwLine });
            }
            const decls = [];
            while (!this.isEOF() && !this.isKwAny(['constantes', 'constante', 'debut', 'début', 'fin'])) {
                if (this.current().type === TT.NEWLINE) { this.skipNL(); continue; }
                if (this.current().type !== TT.IDENTIFIER) break;
                const lineDecls = this.parseVarDeclLine();
                decls.push(...lineDecls);
                if (variablesList) variablesList.push(...lineDecls);
                if (declarations && lineDecls.length > 0) {
                    declarations.push({
                        type: 'VarGroup',
                        vars: lineDecls,
                        line: lineDecls[0].line
                    });
                }
                this.skipNL();
            }
            return decls;
        }

        parseVarDeclLine() {
            const items = [];
            while (true) {
                const line = this.current().line;
                const name = this.expect(TT.IDENTIFIER).value;
                let dimensions = [];
                let isArray = false;

                if (this.match(TT.LBRACKET)) {
                    isArray = true;
                    dimensions.push(this.parseExpression());
                    if (this.match(TT.COMMA)) dimensions.push(this.parseExpression());
                    this.expect(TT.RBRACKET);
                    // second bracket pair: M[3][4]
                    if (this.match(TT.LBRACKET)) {
                        dimensions.push(this.parseExpression());
                        this.expect(TT.RBRACKET);
                    }
                }
                items.push({ name, isArray, dimensions, line });
                if (!this.match(TT.COMMA)) break;
            }
            this.expect(TT.COLON);
            const typeInfo = this.parseTypeInfo();
            return items.map(it => {
                const isArr = it.isArray || typeInfo.isArray;
                const dims = it.isArray ? it.dimensions : (typeInfo.dimensions || []);
                return {
                    type: 'VarDecl',
                    name: it.name,
                    varType: typeInfo.typeName,
                    isArray: isArr,
                    dimensions: dims,
                    line: it.line
                };
            });
        }

        parseTypeInfo() {
            const t = this.current();
            const rawWord = (t.type === TT.TYPE_KEYWORD || t.type === TT.IDENTIFIER) ? normalizeKw(t.value) : '';
            if (rawWord === 'tableau' || rawWord === 'tableaux' || rawWord === 'array') {
                this.advance(); // consume 'tableau'
                const dimensions = [];
                if (this.match(TT.LBRACKET)) {
                    dimensions.push(this.parseExpression());
                    if (this.match(TT.COMMA)) dimensions.push(this.parseExpression());
                    this.expect(TT.RBRACKET);
                    if (this.match(TT.LBRACKET)) {
                        dimensions.push(this.parseExpression());
                        this.expect(TT.RBRACKET);
                    }
                }
                if (dimensions.length === 0) {
                    throw this.error("La taille du tableau doit être spécifiée entre crochets (ex: tableau[10] de entier)");
                }
                if (this.isWord('de') || this.isWord('d')) {
                    this.advance(); // consume 'de' / 'd'
                }
                const elemType = this.parseType();
                return {
                    typeName: elemType,
                    isArray: true,
                    dimensions
                };
            }

            const typeName = this.parseType();
            return {
                typeName,
                isArray: false,
                dimensions: []
            };
        }

        parseType() {
            const t = this.current();
            if (t.type === TT.TYPE_KEYWORD) {
                let typeName = normalizeKw(this.advance().value);
                // "chaîne de caractères"
                if ((typeName === 'chaine' || typeName === 'chaines') && this.isWord('de')) {
                    this.advance(); // de
                    if (this.current().type === TT.TYPE_KEYWORD || this.current().type === TT.IDENTIFIER) {
                        this.advance(); // caractères
                    }
                    typeName = 'chaine';
                }
                return this.normalizeType(typeName);
            }
            // Accept identifiers as types too (flexible)
            if (t.type === TT.IDENTIFIER) {
                let typeName = normalizeKw(this.advance().value);
                if ((typeName === 'chaine' || typeName === 'chaines') && this.isWord('de')) {
                    this.advance();
                    if (this.current().type === TT.TYPE_KEYWORD || this.current().type === TT.IDENTIFIER) this.advance();
                    typeName = 'chaine';
                }
                return this.normalizeType(typeName);
            }
            throw this.error(`Attendu un type (entier, réel, chaîne, booléen, caractère, tableau), mais trouvé '${t.value}'`);
        }

        normalizeType(t) {
            const m = {
                'entier': 'entier', 'entiers': 'entier', 'int': 'entier',
                'reel': 'reel', 'reels': 'reel', 'float': 'reel',
                'caractere': 'caractere', 'caracteres': 'caractere', 'char': 'caractere',
                'chaine': 'chaine', 'chaines': 'chaine', 'string': 'chaine',
                'booleen': 'booleen', 'booleens': 'booleen', 'bool': 'booleen',
                'tableau': 'tableau', 'tableaux': 'tableau', 'array': 'tableau',
            };
            return m[t] || t;
        }

        // ─── Statement list ─────────────────────────────────
        parseStatementList(terminators) {
            const stmts = [];
            this.skipNL();
            while (!this.isEOF()) {
                const t = this.current();
                if (t.type === TT.KEYWORD || t.type === TT.IDENTIFIER) {
                    const n = normalizeKw(t.value);
                    if (terminators.includes(n)) break;
                    if (n === 'fin') {
                        const nx = this.peek(1);
                        if (nx && (nx.type === TT.KEYWORD || nx.type === TT.IDENTIFIER)) {
                            if (terminators.includes('fin' + normalizeKw(nx.value))) break;
                        }
                    }
                }
                if (t.type === TT.NEWLINE) { this.skipNL(); continue; }
                stmts.push(this.parseStatement());
                this.skipNL();
            }
            return stmts;
        }

        // ─── Statement dispatch ─────────────────────────────
        parseStatement() {
            const t = this.current();

            if (t.type === TT.KEYWORD) {
                const kw = normalizeKw(t.value);

                // Reject INPUT / OUTPUT
                if (kw === 'input') throw new PseudoCode.PseudoCodeError(
                    "L'instruction 'INPUT' n'est pas autorisée. Utilisez 'Lire(variable)' conformément au cours GI1-2.", t.line, t.col);
                if (kw === 'output') throw new PseudoCode.PseudoCodeError(
                    "L'instruction 'OUTPUT' n'est pas autorisée. Utilisez 'Ecrire(...)' conformément au cours GI1-2.", t.line, t.col);

                switch (kw) {
                    case 'ecrire': return this.parseWriteStatement();
                    case 'lire': return this.parseReadStatement();
                    case 'si': return this.parseIfStatement();
                    case 'pour': return this.parseForStatement();
                    case 'tantque': return this.parseWhileStatement();
                    case 'repeter': return this.parseRepeatStatement();
                    case 'selon': return this.parseCaseStatement();
                }
            }

            // Assignment: identifier ← expr  OR  identifier[...] ← expr
            if (t.type === TT.IDENTIFIER) {
                return this.parseAssignment();
            }

            throw this.error(`Instruction inattendue : '${t.value}'`);
        }

        // ─── Assignment ─────────────────────────────────────
        parseAssignment() {
            const line = this.current().line;
            const name = this.advance().value; // consume identifier

            let target;
            if (this.current().type === TT.LBRACKET) {
                target = this.parseArrayAccess(name, line);
            } else {
                target = { type: 'Identifier', name, line };
            }

            if (this.current().type !== TT.ASSIGN && this.current().type !== TT.EQ)
                throw this.error(`Attendu '←' ou '=' pour l'affectation après '${name}'`);
            this.advance();

            const value = this.parseExpression();
            return { type: 'Assign', target, value, line };
        }

        // ─── Ecrire ─────────────────────────────────────────
        parseWriteStatement() {
            const line = this.current().line;
            this.advance(); // Ecrire
            let args = [];
            if (this.match(TT.LPAREN)) {
                args = this.parseExprList();
                this.expect(TT.RPAREN);
            }
            return { type: 'Write', args, line };
        }

        // ─── Lire ───────────────────────────────────────────
        parseReadStatement() {
            const line = this.current().line;
            this.advance(); // Lire
            const targets = [];
            if (this.match(TT.LPAREN)) {
                while (true) {
                    const name = this.expect(TT.IDENTIFIER).value;
                    let target;
                    if (this.current().type === TT.LBRACKET) {
                        target = this.parseArrayAccess(name, line);
                    } else {
                        target = { type: 'Identifier', name, line };
                    }
                    targets.push(target);
                    if (!this.match(TT.COMMA)) break;
                }
                this.expect(TT.RPAREN);
            }
            return { type: 'Read', targets, line };
        }

        // ─── Si / Sinon / Finsi ─────────────────────────────
        parseIfStatement() {
            const line = this.current().line;
            this.advance(); // Si
            const condition = this.parseExpression();
            this.consumeKw('alors');
            this.skipNL();

            const thenBody = this.parseStatementList(['sinon', 'finsi']);

            const elseIfClauses = [];
            let elseBody = null;

            while (this.isKw('sinon')) {
                this.advance(); // sinon
                this.skipNL();
                if (this.isKw('si')) {
                    this.advance(); // si
                    const eifCond = this.parseExpression();
                    this.consumeKw('alors');
                    this.skipNL();
                    const eifBody = this.parseStatementList(['sinon', 'finsi']);
                    elseIfClauses.push({ condition: eifCond, body: eifBody });
                } else {
                    elseBody = this.parseStatementList(['finsi']);
                    break;
                }
            }
            this.consumeKw('finsi');
            return { type: 'If', condition, thenBody, elseIfClauses, elseBody, line };
        }

        // ─── Pour / FinPour ─────────────────────────────────
        parseForStatement() {
            const line = this.current().line;
            this.advance(); // Pour
            const varName = this.expect(TT.IDENTIFIER).value;
            if (this.current().type !== TT.ASSIGN && this.current().type !== TT.EQ)
                throw this.error("Attendu '←' après la variable du Pour");
            this.advance();
            const start = this.parseExpression();

            // Expect 'à' or 'a'
            if (!this.isWord('à') && !this.isWord('a'))
                throw this.error("Attendu 'à' (ou 'a') après la valeur initiale du Pour");
            this.advance();
            const end = this.parseExpression();

            // Optional step between brackets [expr] (e.g. [2] or [-1]) or optional 'pas' / 'par'
            let step = null;
            if (this.current().type === TT.LBRACKET) {
                this.advance(); // consume '['
                step = this.parseExpression();
                this.expect(TT.RBRACKET); // consume ']'
            } else if (this.isWord('pas') || this.isWord('par')) {
                this.advance(); // consume pas/par
                if (this.isWord('pas')) this.advance();
                if (this.current().type === TT.LBRACKET) {
                    this.advance(); // consume '['
                    step = this.parseExpression();
                    this.expect(TT.RBRACKET); // consume ']'
                } else {
                    step = this.parseExpression();
                }
            }

            // Expect 'faire'
            if (this.isKw('faire')) this.advance();
            this.skipNL();

            const body = this.parseStatementList(['finpour']);
            this.consumeKw('finpour');
            return { type: 'For', varName, start, end, step, body, line };
        }

        // ─── TantQue / FinTantQue ───────────────────────────
        parseWhileStatement() {
            const line = this.current().line;
            this.advance(); // TantQue
            const condition = this.parseExpression();
            if (this.isKw('faire')) this.advance();
            this.skipNL();
            const body = this.parseStatementList(['fintantque']);
            this.consumeKw('fintantque');
            return { type: 'While', condition, body, line };
        }

        // ─── Répéter / Jusqu'à ──────────────────────────────
        parseRepeatStatement() {
            const line = this.current().line;
            this.advance(); // Répéter
            this.skipNL();
            const body = this.parseStatementList(['jusqua']);
            // Consume "jusqu'à" or "jusqua" etc.
            this.advance();
            const condition = this.parseExpression();
            return { type: 'Repeat', body, condition, line };
        }

        // ─── Selon / FinSelon ───────────────────────────────
        parseCaseStatement() {
            const line = this.current().line;
            this.advance(); // Selon
            const selector = this.parseExpression();
            if (this.isKw('faire')) this.advance();
            this.skipNL();

            const cases = [];
            while (!this.isEOF() && !this.isKw('sinon') && !this.isCaseEnd()) {
                // Parse comma-separated case values: 1, 3, 5, 7, 8, 10, 12 :
                const values = [this.parseExpression()];
                while (this.match(TT.COMMA)) {
                    values.push(this.parseExpression());
                }
                this.expect(TT.COLON);

                // Parse statements for this case (until next case, sinon, or finselon)
                const caseBody = [];
                // Parse inline statements on same line
                while (!this.isEOF() && this.current().type !== TT.NEWLINE) {
                    caseBody.push(this.parseStatement());
                }
                this.skipNL();
                // Continue parsing multi-line statements if next line doesn't look like a case label, sinon, or finselon
                while (!this.isEOF() && !this.isKw('sinon') && !this.isCaseEnd() && !this.looksLikeCaseLabel()) {
                    if (this.current().type === TT.NEWLINE) { this.skipNL(); continue; }
                    caseBody.push(this.parseStatement());
                    this.skipNL();
                }
                cases.push({
                    value: values[0],
                    values: values,
                    body: caseBody,
                    line: values[0].line || line
                });
            }

            let otherwise = null;
            if (this.isKw('sinon')) {
                this.advance();
                if (this.current().type === TT.COLON) this.advance();
                this.skipNL();
                otherwise = this.parseStatementList(['finselon']);
            }
            this.consumeCaseEnd();
            return { type: 'Case', selector, cases, otherwise, line };
        }

        isCaseEnd() {
            if (this.isKw('finselon')) return true;
            if (this.isKw('fin')) {
                const nx = this.peek(1);
                if (nx && (nx.type === TT.KEYWORD || nx.type === TT.IDENTIFIER) && normalizeKw(nx.value) === 'selon') {
                    return true;
                }
            }
            return false;
        }

        consumeCaseEnd() {
            if (this.isKw('finselon')) return this.advance();
            if (this.isKw('fin')) {
                const nx = this.peek(1);
                if (nx && (nx.type === TT.KEYWORD || nx.type === TT.IDENTIFIER) && normalizeKw(nx.value) === 'selon') {
                    this.advance(); // fin
                    return this.advance(); // selon
                }
            }
            throw this.error("Attendu 'FinSelon' (ou 'Fin Selon'), mais trouvé '" + this.current().value + "'");
        }

        looksLikeCaseLabel() {
            const startLine = this.current().line;
            let i = 0;
            while (true) {
                const tok = this.tokens[this.pos + i];
                if (!tok || tok.type === TT.EOF || tok.type === TT.NEWLINE || tok.line !== startLine) {
                    return false;
                }
                if (tok.type === TT.ASSIGN) return false;
                if (tok.type === TT.KEYWORD) {
                    const kw = normalizeKw(tok.value);
                    if (['si', 'alors', 'sinon', 'finsi', 'pour', 'faire', 'finpour',
                         'tantque', 'fintantque', 'repeter', 'selon', 'finselon', 'fin',
                         'ecrire', 'lire'].includes(kw)) {
                        return false;
                    }
                }
                if (tok.type === TT.COLON) {
                    return true;
                }
                i++;
            }
        }

        // ─── Array access ───────────────────────────────────
        parseArrayAccess(name, line) {
            this.advance(); // [
            const indices = [this.parseExpression()];
            if (this.match(TT.COMMA)) indices.push(this.parseExpression());
            this.expect(TT.RBRACKET);
            // second bracket pair: M[i][j]
            if (this.match(TT.LBRACKET)) {
                indices.push(this.parseExpression());
                this.expect(TT.RBRACKET);
            }
            return { type: 'ArrayAccess', name, indices, line };
        }

        // ─── Expression list ────────────────────────────────
        parseExprList() {
            const exprs = [];
            if (this.current().type === TT.RPAREN) return exprs;
            exprs.push(this.parseExpression());
            while (this.match(TT.COMMA)) {
                exprs.push(this.parseExpression());
            }
            return exprs;
        }

        // ─── Expressions (precedence climbing) ──────────────
        parseExpression() { return this.parseOr(); }

        parseOr() {
            let left = this.parseAnd();
            while (this.isKw('ou')) {
                this.advance();
                left = { type: 'BinaryExpr', op: 'ou', left, right: this.parseAnd(), line: left.line };
            }
            return left;
        }
        parseAnd() {
            let left = this.parseComparison();
            while (this.isKw('et')) {
                this.advance();
                left = { type: 'BinaryExpr', op: 'et', left, right: this.parseComparison(), line: left.line };
            }
            return left;
        }
        parseComparison() {
            let left = this.parseAddSub();
            while (true) {
                const t = this.current();
                let op = null;
                if (t.type === TT.EQ) op = '=';
                else if (t.type === TT.NEQ) op = '<>';
                else if (t.type === TT.LT) op = '<';
                else if (t.type === TT.GT) op = '>';
                else if (t.type === TT.LTE) op = '<=';
                else if (t.type === TT.GTE) op = '>=';
                if (!op) break;
                this.advance();
                left = { type: 'BinaryExpr', op, left, right: this.parseAddSub(), line: left.line };
            }
            return left;
        }
        parseAddSub() {
            let left = this.parseMulDiv();
            while (true) {
                const t = this.current();
                let op = null;
                if (t.type === TT.PLUS) op = '+';
                else if (t.type === TT.MINUS) op = '-';
                else if (t.type === TT.AMPERSAND) op = '&';
                if (!op) break;
                this.advance();
                left = { type: 'BinaryExpr', op, left, right: this.parseMulDiv(), line: left.line };
            }
            return left;
        }
        parseMulDiv() {
            let left = this.parsePower();
            while (true) {
                const t = this.current();
                let op = null;
                if (t.type === TT.STAR) op = '*';
                else if (t.type === TT.SLASH) op = '/';
                else if (t.type === TT.PERCENT) op = 'mod';
                else if (this.isKw('mod')) op = 'mod';
                else if (this.isKw('div')) op = 'div';
                if (!op) break;
                this.advance();
                left = { type: 'BinaryExpr', op, left, right: this.parsePower(), line: left.line };
            }
            return left;
        }
        parsePower() {
            let left = this.parseUnary();
            if (this.current().type === TT.CARET) {
                this.advance();
                const right = this.parsePower(); // right-associative exponentiation
                return { type: 'BinaryExpr', op: '^', left, right, line: left.line };
            }
            return left;
        }
        parseUnary() {
            const t = this.current();
            if (t.type === TT.MINUS) {
                this.advance();
                return { type: 'UnaryExpr', op: '-', operand: this.parseUnary(), line: t.line };
            }
            if (this.isKw('non')) {
                this.advance();
                return { type: 'UnaryExpr', op: 'non', operand: this.parseUnary(), line: t.line };
            }
            return this.parsePrimary();
        }
        parsePrimary() {
            const t = this.current();

            // Number literal
            if (t.type === TT.NUMBER) {
                this.advance();
                const v = t.value.includes('.') ? parseFloat(t.value) : parseInt(t.value, 10);
                const lt = t.value.includes('.') ? 'reel' : 'entier';
                return { type: 'Literal', value: v, litType: lt, line: t.line };
            }
            // String literal
            if (t.type === TT.STRING) {
                this.advance();
                return { type: 'Literal', value: t.value, litType: 'chaine', line: t.line };
            }
            // Char literal
            if (t.type === TT.CHAR_LITERAL) {
                this.advance();
                return { type: 'Literal', value: t.value, litType: 'caractere', line: t.line };
            }
            // Boolean literals
            if (this.isKwAny(['vrai', 'faux'])) {
                this.advance();
                const bv = normalizeKw(t.value) === 'vrai';
                return { type: 'Literal', value: bv, litType: 'booleen', line: t.line };
            }
            // len() function
            if (this.isKw('len') && this.peek(1).type === TT.LPAREN) {
                this.advance(); // len
                this.advance(); // (
                const args = this.parseExprList();
                this.expect(TT.RPAREN);
                return { type: 'FuncCall', name: 'len', args, line: t.line };
            }
            // Parenthesized expression
            if (t.type === TT.LPAREN) {
                this.advance();
                const expr = this.parseExpression();
                this.expect(TT.RPAREN);
                return expr;
            }
            // Array literal: [expr1, expr2, ...]
            if (t.type === TT.LBRACKET) {
                this.advance(); // [
                const elements = [];
                if (this.current().type !== TT.RBRACKET) {
                    elements.push(this.parseExpression());
                    while (this.match(TT.COMMA)) {
                        elements.push(this.parseExpression());
                    }
                }
                this.expect(TT.RBRACKET);
                return { type: 'ArrayLiteral', elements, line: t.line };
            }
            // Identifier, array access, or function call
            if (t.type === TT.IDENTIFIER) {
                const name = this.advance().value;
                // Function call
                if (this.current().type === TT.LPAREN) {
                    this.advance(); // (
                    const args = this.parseExprList();
                    this.expect(TT.RPAREN);
                    return { type: 'FuncCall', name, args, line: t.line };
                }
                // Array access
                if (this.current().type === TT.LBRACKET) {
                    return this.parseArrayAccess(name, t.line);
                }
                return { type: 'Identifier', name, line: t.line };
            }

            throw this.error(`Expression inattendue : '${t.value}'`);
        }
    }

    PseudoCode.Parser = Parser;
    PseudoCode.normalizeKw = normalizeKw;
})();
