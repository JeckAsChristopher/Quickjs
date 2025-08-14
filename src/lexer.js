class Lexer {
  constructor(input) {
    this.input = input;
    this.pos = 0;
    this.currentChar = input[this.pos];
  }

  advance() {
    this.pos++;
    this.currentChar = this.pos < this.input.length ? this.input[this.pos] : null;
  }

  peek() {
    return this.pos + 1 < this.input.length ? this.input[this.pos + 1] : null;
  }

  skipWhitespace() {
    while (this.currentChar && /\s/.test(this.currentChar)) {
      this.advance();
    }
  }

  peekNextToken() {
    const pos = this.pos;
    const char = this.currentChar;
    const token = this.getNextToken();
    this.pos = pos;
    this.currentChar = char;
    return token;
  }

  getNextToken() {
    this.skipWhitespace();

    if (this.currentChar === null) return { type: "EOF" };

    // Identifiers & keywords
    if (/[a-zA-Z_]/.test(this.currentChar)) {
      let id = "";
      while (this.currentChar && /[a-zA-Z0-9_]/.test(this.currentChar)) {
        id += this.currentChar;
        this.advance();
      }
      switch (id) {
        case "show": return { type: "SHOW" };
        case "and": return { type: "AND" };
        case "input": return { type: "INPUT" };
        case "if": return { type: "IF" };
        case "else": return { type: "ELSE" };
        case "while": return { type: "WHILE" };
        case "func": return { type: "FUNC" };
        case "return": return { type: "RETURN" };
        case "for": return { type: "FOR" };
        case "to": return { type: "TO" };
        case "step": return { type: "STEP" };
        case "end": return { type: "END" };
        case "delay": return { type: "DELAY" };
        case "cut": return { type: "CUT" };
        case "case": return { type: "CASE" };
        case "when": return { type: "WHEN" };
        case "FROM": return { type: "FROM" };
        case "IMPORT": return { type: "IMPORT" };
        default: return { type: "IDENTIFIER", value: id };
      }
    }

    // Numbers
    if (/\d/.test(this.currentChar)) {
      let num = "";
      while (this.currentChar && /\d/.test(this.currentChar)) {
        num += this.currentChar;
        this.advance();
      }
      return { type: "NUMBER", value: Number(num) };
    }

    // Strings
    if (this.currentChar === '"') {
      this.advance();
      let str = "";
      while (this.currentChar && this.currentChar !== '"') {
        if (this.currentChar === "\\") {
          this.advance();
          if (this.currentChar) {
            str += this.currentChar;
            this.advance();
          }
        } else {
          str += this.currentChar;
          this.advance();
        }
      }
      if (this.currentChar === '"') {
        this.advance();
        return { type: "STRING", value: str };
      } else {
        throw new Error("Unterminated string literal");
      }
    }

    // Multi-character operators (must come first)
    if (this.currentChar === "!" && this.peek() === "=") {
      this.advance(); this.advance();
      return { type: "NOT_EQUALS" };
    }
    if (this.currentChar === "=" && this.peek() === "=") {
      this.advance(); this.advance();
      return { type: "EQUALS" };
    }
    if (this.currentChar === "<" && this.peek() === "=") {
      this.advance(); this.advance();
      return { type: "LESS_EQUAL" };
    }
    if (this.currentChar === ">" && this.peek() === "=") {
      this.advance(); this.advance();
      return { type: "GREATER_EQUAL" };
    }

    // Single-character operators
    switch (this.currentChar) {
      case "=": this.advance(); return { type: "ASSIGN" };
      case "+": this.advance(); return { type: "PLUS" };
      case "-": this.advance(); return { type: "MINUS" };
      case "*": this.advance(); return { type: "MULTIPLY" };
      case "/": this.advance(); return { type: "DIVIDE" };
      case "%": this.advance(); return { type: "MODULO" };
      case "<": this.advance(); return { type: "LESS_THAN" };
      case ">": this.advance(); return { type: "GREATER_THAN" };
      case ":": this.advance(); return { type: "COLON" };
      case ";": this.advance(); return { type: "SEMICOLON" };
      case "(": this.advance(); return { type: "LPAREN" };
      case ")": this.advance(); return { type: "RPAREN" };
      case ".": this.advance(); return { type: "DOT" };
      case ",": this.advance(); return { type: "COMMA" };
    }

    throw new Error(`Unknown character: ${this.currentChar}`);
  }
}

module.exports = Lexer;
