// ============================================================
// PseudoCode GI1-2 — Lexer (Tokenizer)
// Pr. TAHA Anass — FSAT
// ============================================================

var PseudoCode = PseudoCode || {};

(function () {
    'use strict';

    // ── Token Types ──────────────────────────────────────────
    const TokenType = {
        NUMBER: 'NUMBER',
        STRING: 'STRING',
        CHAR_LITERAL: 'CHAR_LITERAL',
        IDENTIFIER: 'IDENTIFIER',
        KEYWORD: 'KEYWORD',
        TYPE_KEYWORD: 'TYPE_KEYWORD',
        ASSIGN: 'ASSIGN',
        PLUS: 'PLUS',
        MINUS: 'MINUS',
        STAR: 'STAR',
        SLASH: 'SLASH',
        PERCENT: 'PERCENT',
        CARET: 'CARET',
        EQ: 'EQ',
        NEQ: 'NEQ',
        LT: 'LT',
        GT: 'GT',
        LTE: 'LTE',
        GTE: 'GTE',
        AMPERSAND: 'AMPERSAND',
        LPAREN: 'LPAREN',
        RPAREN: 'RPAREN',
        LBRACKET: 'LBRACKET',
        RBRACKET: 'RBRACKET',
        COMMA: 'COMMA',
        COLON: 'COLON',
        NEWLINE: 'NEWLINE',
        EOF: 'EOF',
    };

    // ── Keyword sets ─────────────────────────────────────────
    const KEYWORDS_SET = new Set([
        'algorithme',
        'variables', 'variable',
        'constantes', 'constante',
        'début', 'debut',
        'fin',
        'si', 'alors', 'sinon', 'finsi',
        'pour', 'faire', 'finpour',
        'tantque', 'fintantque',
        'répéter', 'repeter',
        'selon', 'finselon',
        'lire', 'ecrire', 'écrire',
        'et', 'ou', 'non',
        'mod', 'div',
        'vrai', 'faux',
        'input', 'output',
        'len',
        // Context words recognized as keywords
        'à', 'par', 'pas', 'de',
    ]);

    const TYPE_KEYWORDS_SET = new Set([
        'entier', 'entiers', 'int',
        'réel', 'reel', 'réels', 'reels', 'float',
        'caractère', 'caractere', 'caractères', 'caracteres', 'char',
        'chaîne', 'chaine', 'chaînes', 'chaines', 'string',
        'booléen', 'booleen', 'booléens', 'booleens', 'bool',
        'tableau', 'tableaux', 'array',
    ]);

    // ── Helper: is letter (including accented) ───────────────
    function isLetter(ch) {
        return /[a-zA-ZÀ-ÿ_]/.test(ch);
    }
    function isDigit(ch) {
        return /[0-9]/.test(ch);
    }
    function isAlphaNum(ch) {
        return isLetter(ch) || isDigit(ch);
    }

    // ── Token constructor ────────────────────────────────────
    function token(type, value, line, col) {
        return { type, value, line, col };
    }

    // ── Lexer Class ──────────────────────────────────────────
    class Lexer {
        constructor(source) {
            this.source = source;
            this.pos = 0;
            this.line = 1;
            this.col = 1;
            this.tokens = [];
        }

        peek() {
            return this.pos < this.source.length ? this.source[this.pos] : null;
        }
        peekAt(offset) {
            const i = this.pos + offset;
            return i < this.source.length ? this.source[i] : null;
        }
        advance() {
            const ch = this.source[this.pos];
            this.pos++;
            if (ch === '\n') {
                this.line++;
                this.col = 1;
            } else {
                this.col++;
            }
            return ch;
        }

        // Main tokenize entry point
        tokenize() {
            this.tokens = [];
            while (this.pos < this.source.length) {
                this.skipWhitespace();
                if (this.pos >= this.source.length) break;

                const ch = this.peek();
                const startLine = this.line;
                const startCol = this.col;

                // Newlines
                if (ch === '\n') {
                    this.advance();
                    // Collapse consecutive newlines, but only emit if last token wasn't a NEWLINE
                    if (this.tokens.length > 0 && this.tokens[this.tokens.length - 1].type !== TokenType.NEWLINE) {
                        this.tokens.push(token(TokenType.NEWLINE, '\\n', startLine, startCol));
                    }
                    continue;
                }
                // Carriage return
                if (ch === '\r') {
                    this.advance();
                    continue;
                }

                // Comments
                if (ch === '/' && this.peekAt(1) === '/') {
                    this.skipLineComment();
                    continue;
                }
                if (ch === '/' && this.peekAt(1) === '*') {
                    this.skipBlockComment();
                    continue;
                }

                // String literals "..."
                if (ch === '"') {
                    this.tokens.push(this.readString(startLine, startCol));
                    continue;
                }

                // Char literals '...'
                if (ch === '\'') {
                    // Check if this could be part of "jusqu'à"
                    // If previous token is an identifier ending in "jusqu", this is part of it
                    // We handle this in readIdentifier instead
                    this.tokens.push(this.readCharLiteral(startLine, startCol));
                    continue;
                }

                // Numbers
                if (isDigit(ch)) {
                    this.tokens.push(this.readNumber(startLine, startCol));
                    continue;
                }

                // Identifiers & keywords
                if (isLetter(ch)) {
                    this.tokens.push(this.readIdentifier(startLine, startCol));
                    continue;
                }

                // Special Unicode operators
                if (ch === '←') {
                    this.advance();
                    this.tokens.push(token(TokenType.ASSIGN, '←', startLine, startCol));
                    continue;
                }
                if (ch === '≠') {
                    this.advance();
                    this.tokens.push(token(TokenType.NEQ, '≠', startLine, startCol));
                    continue;
                }
                if (ch === '≤') {
                    this.advance();
                    this.tokens.push(token(TokenType.LTE, '≤', startLine, startCol));
                    continue;
                }
                if (ch === '≥') {
                    this.advance();
                    this.tokens.push(token(TokenType.GTE, '≥', startLine, startCol));
                    continue;
                }

                // Two-character operators
                if (ch === '!') {
                    this.advance();
                    if (this.peek() === '=') {
                        this.advance();
                        this.tokens.push(token(TokenType.NEQ, '!=', startLine, startCol));
                    } else {
                        this.tokens.push(token(TokenType.NEQ, '!', startLine, startCol));
                    }
                    continue;
                }
                if (ch === '<') {
                    this.advance();
                    if (this.peek() === '-') {
                        this.advance();
                        this.tokens.push(token(TokenType.ASSIGN, '<-', startLine, startCol));
                    } else if (this.peek() === '>') {
                        this.advance();
                        this.tokens.push(token(TokenType.NEQ, '<>', startLine, startCol));
                    } else if (this.peek() === '=') {
                        this.advance();
                        this.tokens.push(token(TokenType.LTE, '<=', startLine, startCol));
                    } else {
                        this.tokens.push(token(TokenType.LT, '<', startLine, startCol));
                    }
                    continue;
                }
                if (ch === '>') {
                    this.advance();
                    if (this.peek() === '=') {
                        this.advance();
                        this.tokens.push(token(TokenType.GTE, '>=', startLine, startCol));
                    } else {
                        this.tokens.push(token(TokenType.GT, '>', startLine, startCol));
                    }
                    continue;
                }

                // Single-character operators & delimiters
                switch (ch) {
                    case '+': this.advance(); this.tokens.push(token(TokenType.PLUS, '+', startLine, startCol)); continue;
                    case '-': this.advance(); this.tokens.push(token(TokenType.MINUS, '-', startLine, startCol)); continue;
                    case '*': this.advance(); this.tokens.push(token(TokenType.STAR, '*', startLine, startCol)); continue;
                    case '/': this.advance(); this.tokens.push(token(TokenType.SLASH, '/', startLine, startCol)); continue;
                    case '%': this.advance(); this.tokens.push(token(TokenType.PERCENT, '%', startLine, startCol)); continue;
                    case '=':
                        this.advance();
                        if (this.peek() === '=') {
                            this.advance();
                            this.tokens.push(token(TokenType.EQ, '==', startLine, startCol));
                        } else {
                            this.tokens.push(token(TokenType.EQ, '=', startLine, startCol));
                        }
                        continue;
                    case '&': this.advance(); this.tokens.push(token(TokenType.AMPERSAND, '&', startLine, startCol)); continue;
                    case '(': this.advance(); this.tokens.push(token(TokenType.LPAREN, '(', startLine, startCol)); continue;
                    case ')': this.advance(); this.tokens.push(token(TokenType.RPAREN, ')', startLine, startCol)); continue;
                    case '[': this.advance(); this.tokens.push(token(TokenType.LBRACKET, '[', startLine, startCol)); continue;
                    case ']': this.advance(); this.tokens.push(token(TokenType.RBRACKET, ']', startLine, startCol)); continue;
                    case ',': this.advance(); this.tokens.push(token(TokenType.COMMA, ',', startLine, startCol)); continue;
                    case ':': this.advance(); this.tokens.push(token(TokenType.COLON, ':', startLine, startCol)); continue;
                    case '^': this.advance(); this.tokens.push(token(TokenType.CARET, '^', startLine, startCol)); continue;
                }

                // Unknown character — skip with a warning
                this.advance();
            }

            this.tokens.push(token(TokenType.EOF, '', this.line, this.col));
            return this.tokens;
        }

        skipWhitespace() {
            while (this.pos < this.source.length) {
                const ch = this.peek();
                if (ch === ' ' || ch === '\t') {
                    this.advance();
                } else {
                    break;
                }
            }
        }

        skipLineComment() {
            this.advance(); // /
            this.advance(); // /
            while (this.pos < this.source.length && this.peek() !== '\n') {
                this.advance();
            }
        }

        skipBlockComment() {
            const startLine = this.line;
            this.advance(); // /
            this.advance(); // *
            while (this.pos < this.source.length) {
                if (this.peek() === '*' && this.peekAt(1) === '/') {
                    this.advance(); // *
                    this.advance(); // /
                    return;
                }
                this.advance();
            }
            throw new PseudoCode.PseudoCodeError(
                `Commentaire bloc non fermé (ouvert à la ligne ${startLine})`,
                startLine, 0
            );
        }

        readString(startLine, startCol) {
            this.advance(); // opening "
            let value = '';
            while (this.pos < this.source.length && this.peek() !== '"') {
                if (this.peek() === '\n') {
                    throw new PseudoCode.PseudoCodeError(
                        'Chaîne de caractères non fermée (retour à la ligne direct interdit, utilisez \\n pour un saut de ligne)',
                        startLine, startCol
                    );
                }
                if (this.peek() === '\\') {
                    this.advance(); // consume '\'
                    if (this.pos >= this.source.length || this.peek() === '\n') {
                        throw new PseudoCode.PseudoCodeError(
                            "Chaîne de caractères non fermée (séquence d'échappement incomplète en fin de ligne)",
                            startLine, startCol
                        );
                    }
                    const esc = this.advance();
                    switch (esc) {
                        case 'n': value += '\n'; break;
                        case 't': value += '\t'; break;
                        case 'r': value += '\r'; break;
                        case '\\': value += '\\'; break;
                        case '"': value += '"'; break;
                        case '\'': value += '\''; break;
                        case '0': value += '\0'; break;
                        default:
                            value += '\\' + esc;
                            break;
                    }
                } else {
                    value += this.advance();
                }
            }
            if (this.pos >= this.source.length) {
                throw new PseudoCode.PseudoCodeError(
                    'Chaîne de caractères non fermée (guillemet fermant " manquant)',
                    startLine, startCol
                );
            }
            this.advance(); // closing "
            return token(TokenType.STRING, value, startLine, startCol);
        }

        readCharLiteral(startLine, startCol) {
            this.advance(); // opening '
            if (this.pos >= this.source.length || this.peek() === '\n') {
                throw new PseudoCode.PseudoCodeError(
                    "Caractère non fermé (apostrophe fermante ' manquante)",
                    startLine, startCol
                );
            }

            let ch;
            if (this.peek() === '\\') {
                this.advance(); // consume '\'
                if (this.pos >= this.source.length || this.peek() === '\n') {
                    throw new PseudoCode.PseudoCodeError(
                        "Caractère non fermé (séquence d'échappement incomplète)",
                        startLine, startCol
                    );
                }
                const esc = this.advance();
                switch (esc) {
                    case 'n': ch = '\n'; break;
                    case 't': ch = '\t'; break;
                    case 'r': ch = '\r'; break;
                    case '\\': ch = '\\'; break;
                    case '\'': ch = '\''; break;
                    case '"': ch = '"'; break;
                    case '0': ch = '\0'; break;
                    default:
                        ch = esc;
                        break;
                }
            } else {
                ch = this.advance();
            }

            if (this.peek() !== '\'') {
                throw new PseudoCode.PseudoCodeError(
                    "Un littéral caractère doit contenir exactement un caractère entre apostrophes (ex: 'A', '\\n', '\\t')",
                    startLine, startCol
                );
            }
            this.advance(); // closing '
            return token(TokenType.CHAR_LITERAL, ch, startLine, startCol);
        }

        readNumber(startLine, startCol) {
            let num = '';
            while (this.pos < this.source.length && isDigit(this.peek())) {
                num += this.advance();
            }
            // Check for decimal point
            if (this.peek() === '.' && isDigit(this.peekAt(1))) {
                num += this.advance(); // .
                while (this.pos < this.source.length && isDigit(this.peek())) {
                    num += this.advance();
                }
            }
            return token(TokenType.NUMBER, num, startLine, startCol);
        }

        readIdentifier(startLine, startCol) {
            let word = '';
            while (this.pos < this.source.length && isAlphaNum(this.peek())) {
                word += this.advance();
            }

            // Special case: "jusqu'à" / "jusqu'a"
            const wordLower = word.toLowerCase();
            if ((wordLower === 'jusqu' || wordLower === 'jusque') && this.peek() === '\'') {
                // Peek ahead: if next char after ' is 'à' or 'a', it's the keyword "jusqu'à"
                const nextChar = this.peekAt(1);
                if (nextChar && (nextChar === 'à' || nextChar.toLowerCase() === 'a')) {
                    this.advance(); // consume '
                    const accent = this.advance(); // consume à or a
                    word += "'" + accent;
                }
            }

            // Classify the token
            const lower = word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            const lowerAccented = word.toLowerCase();

            // Check type keywords first
            if (TYPE_KEYWORDS_SET.has(lowerAccented)) {
                return token(TokenType.TYPE_KEYWORD, word, startLine, startCol);
            }
            // Check language keywords
            if (KEYWORDS_SET.has(lowerAccented)) {
                return token(TokenType.KEYWORD, word, startLine, startCol);
            }
            // Also check without accents for flexibility
            if (KEYWORDS_SET.has(lower)) {
                return token(TokenType.KEYWORD, word, startLine, startCol);
            }
            if (TYPE_KEYWORDS_SET.has(lower)) {
                return token(TokenType.TYPE_KEYWORD, word, startLine, startCol);
            }

            return token(TokenType.IDENTIFIER, word, startLine, startCol);
        }
    }

    // ── Error class ──────────────────────────────────────────
    class PseudoCodeError extends Error {
        constructor(message, line, col) {
            super(message);
            this.name = 'PseudoCodeError';
            this.line = line;
            this.col = col;
        }
    }

    // ── Exports ──────────────────────────────────────────────
    PseudoCode.TokenType = TokenType;
    PseudoCode.Lexer = Lexer;
    PseudoCode.PseudoCodeError = PseudoCodeError;
    PseudoCode.KEYWORDS_SET = KEYWORDS_SET;
    PseudoCode.TYPE_KEYWORDS_SET = TYPE_KEYWORDS_SET;
})();
