const Lexer = require("./lexer");

class Parser {
  constructor(input) {
    this.lexer = new Lexer(input);
    this.currentToken = this.lexer.getNextToken();
  }

  eat(type) {
    if (this.currentToken.type === type) {
      this.currentToken = this.lexer.getNextToken();
    } else {
      throw new Error(`Expected token ${type}, got ${this.currentToken.type}`);
    }
  }

  peekNextToken() {
    return this.lexer.peekNextToken();
  }

  parse() {
    const statements = [];
    while (this.currentToken.type !== "EOF") {
      statements.push(this.statement());
    }
    return { type: "Program", body: statements };
  }

  statement() {
    switch (this.currentToken.type) {
      case "IDENTIFIER": {
        const nextToken = this.peekNextToken();
        if (nextToken.type === "ASSIGN") return this.assignment();
        if (nextToken.type === "SEMICOLON") {
          // Function call
          const name = this.currentToken.value;
          this.eat("IDENTIFIER");
          this.eat("SEMICOLON");
          return { type: "FuncCall", name };
        }
        return this.inputStmtLegacy();
      }

      case "INPUT": return this.inputWithPromptStmt();  
      case "SHOW": return this.showStmt();  
      case "WHILE": return this.whileStmt();  
      case "FOR": return this.forStmt();  
      case "IF": return this.ifStmt();  
      case "FUNC": return this.funcStmt();  
      case "RETURN": return this.returnStmt();  
      case "DELAY": return this.delayStmt();  
      case "CASE": return this.caseStmt();
      case "FROM": return this.fromStmt();
      case "IMPORT": return this.importStmt();

      default: {  
        const expr = this.expr();  
        if (expr.type === "BinaryExpression" && expr.operator === "=" && expr.left.type === "Identifier") {  
          return { type: "Assignment", name: expr.left.name, value: expr.right };  
        }  
        if (this.currentToken.type === "SEMICOLON") this.eat("SEMICOLON");  
        return { type: "ExpressionStatement", expression: expr };  
      }
    }
  }

  assignment() {
    const name = this.currentToken.value;
    this.eat("IDENTIFIER");
    this.eat("ASSIGN");
    const value = this.expr();
    if (this.currentToken.type === "SEMICOLON") this.eat("SEMICOLON");
    return { type: "Assignment", name, value };
  }

  inputWithPromptStmt() {
    this.eat("INPUT");
    let prompt = null;
    if (this.currentToken.type === "STRING") {
      prompt = this.currentToken.value;
      this.eat("STRING");
    }
    if (this.currentToken.type === "SEMICOLON") this.eat("SEMICOLON");
    return { type: "InputStatement", prompt, name: "input" };
  }

  inputStmtLegacy() {
    const name = this.currentToken.value;
    this.eat("IDENTIFIER");
    if (this.currentToken.type === "SEMICOLON") this.eat("SEMICOLON");
    return { type: "InputStatement", prompt: null, name };
  }

  showStmt() {
  this.eat("SHOW");
  const expressions = [];
  expressions.push(this.showExpr());

  while (this.currentToken.type === "AND") {
    this.eat("AND");
    expressions.push(this.showExpr());
  }

  let cut = false;
  let cutSize = 0;

  if (this.currentToken.type === "CUT") {
    this.eat("CUT");
    cut = true;

    // Optional cut size: show … cut 2;
    if (this.currentToken.type === "NUMBER") {
      cutSize = Number(this.currentToken.value);
      this.eat("NUMBER");
    }
  }

  if (this.currentToken.type === "SEMICOLON") this.eat("SEMICOLON");

  return { type: "ShowStatement", expressions, cut, cutSize };
}

  showExpr() {
    if (this.currentToken.type === "IDENTIFIER") {
      const name = this.currentToken.value;
      this.eat("IDENTIFIER");
      if (this.currentToken.type === "ASSIGN") {
        this.eat("ASSIGN");
        const value = this.expr();
        return { type: "AssignmentExpression", name, value };
      } else {
        return { type: "Identifier", name };
      }
    } else {
      return this.expr();
    }
  }

  delayStmt() {
  this.eat("DELAY");
  const duration = this.simpleExpr();
  if (this.currentToken.type === "SEMICOLON") this.eat("SEMICOLON");
  return { type: "DelayStatement", duration };
  }

  caseStmt() {
  this.eat("CASE");
  const expr = this.expr();

  if (this.currentToken.type !== "COLON") 
      throw new Error("Expected ':' after case expression");
  this.eat("COLON");  // consume the colon here

  const branches = [];
  while (this.currentToken.type === "WHEN") {
    this.eat("WHEN");
    const matchValue = this.expr();
    if (this.currentToken.type !== "COLON") 
        throw new Error("Expected ':' after when value");
    this.eat("COLON");
    const body = this.blockUntil(["WHEN", "ELSE", "END"]);
    branches.push({ value: matchValue, body });
  }

  let elseBranch = null;
  if (this.currentToken.type === "ELSE") {
    this.eat("ELSE");
    if (this.currentToken.type !== "COLON") 
        throw new Error("Expected ':' after else");
    this.eat("COLON");
    elseBranch = this.blockUntil(["END"]);
  }

  if (this.currentToken.type === "END") this.eat("END");

  return { type: "CaseStatement", expr, branches, elseBranch };
}

  fromStmt() {
    this.eat("FROM");
    if (this.currentToken.type !== "IDENTIFIER")
        throw new Error("Expected module name after 'from'");
    const moduleName = this.currentToken.value;
    this.eat("IDENTIFIER");
    // Optional auto-extension
    return { type: "FromStatement", moduleName };
}

importStmt() {
    this.eat("IMPORT");
    if (this.currentToken.type !== "IDENTIFIER")
        throw new Error("Expected module/function name after 'import'");
    const importName = this.currentToken.value;
    this.eat("IDENTIFIER");
    // Optional semicolon
    if (this.currentToken.type === "SEMICOLON") this.eat("SEMICOLON");
    return { type: "ImportStatement", importName };
}

  blockUntil(stopTokens) {
    const statements = [];
    while (this.currentToken.type !== "EOF" && !stopTokens.includes(this.currentToken.type)) {
      statements.push(this.statement());
    }
    return statements;
  }

  whileStmt() {
    this.eat("WHILE");
    const condition = this.expr();
    if (this.currentToken.type !== "COLON") throw new Error("Expected ':' after while condition");
    this.eat("COLON");
    const body = this.blockUntil(["END"]);
    this.eat("END");
    return { type: "WhileStatement", condition, body };
  }

  forStmt() {
    this.eat("FOR");
    const iterator = this.currentToken.value;
    this.eat("IDENTIFIER");
    this.eat("ASSIGN");
    const start = this.expr();
    this.eat("TO");
    const end = this.expr();

    let step = { type: "Literal", value: 1 };  
    if (this.currentToken.type === "STEP") {  
      this.eat("STEP");  
      step = this.expr();  
    }  

    if (this.currentToken.type !== "COLON") throw new Error("Expected ':' after for range");  
    this.eat("COLON");  
    const body = this.blockUntil(["END"]);  
    this.eat("END");  
    return { type: "ForStatement", iterator, start, end, step, body };
  }

  ifStmt() {
    this.eat("IF");
    const condition = this.expr();
    if (this.currentToken.type !== "COLON") throw new Error("Expected ':' after if condition");
    this.eat("COLON");
    const consequent = this.blockUntil(["ELSE", "ELSEIF", "END"]);

    const elseIfClauses = [];  
    while (this.currentToken.type === "ELSE" && this.peekNextToken().type === "IF") {  
      this.eat("ELSE");  
      this.eat("IF");  
      const elseIfCondition = this.expr();  
      if (this.currentToken.type !== "COLON") throw new Error("Expected ':' after else if condition");  
      this.eat("COLON");  
      elseIfClauses.push({  
        condition: elseIfCondition,  
        consequent: this.blockUntil(["ELSE", "ELSEIF", "END"])  
      });  
    }  

    let alternate = null;  
    if (this.currentToken.type === "ELSE") {  
      this.eat("ELSE");  
      if (this.currentToken.type !== "COLON") throw new Error("Expected ':' after else");  
      this.eat("COLON");  
      alternate = this.blockUntil(["END"]);  
    }  

    if (this.currentToken.type === "END") this.eat("END");  
    return { type: "IfStatement", condition, consequent, elseIfClauses, alternate };
  }

  funcStmt() {
    this.eat("FUNC");
    const name = this.currentToken.value;
    this.eat("IDENTIFIER");

    if (this.currentToken.type !== "COLON")  
      throw new Error("Expected ':' after func name");  
    this.eat("COLON");  

    const body = this.blockUntil(["END"]);  
    this.eat("END");  

    return { type: "FuncStatement", name, params: [], body };  // no params for now
  }

  returnStmt() {
    this.eat("RETURN");
    const value = this.expr();
    if (this.currentToken.type === "SEMICOLON") this.eat("SEMICOLON");
    return { type: "ReturnStatement", value };
  }

  expr() {
    return this.assignmentExpr() || this.comparison();
  }

  simpleExpr() {
    const token = this.currentToken;

    if (token.type === "NUMBER") {  
      this.eat("NUMBER");  
      return { type: "Literal", value: Number(token.value) };  
    }  

    if (token.type === "STRING") {  
      this.eat("STRING");  
      return { type: "Literal", value: token.value };  
    }  

    if (token.type === "IDENTIFIER") {  
      const name = token.value;  
      this.eat("IDENTIFIER");  
      return { type: "Identifier", name };  
    }  

    throw new Error(`Unexpected token ${token.type} in simpleExpr`);
  }

  assignmentExpr() {
    const left = this.comparison();
    if (this.currentToken.type === "ASSIGN" && left.type === "Identifier") {
      this.eat("ASSIGN");
      const right = this.expr();
      return { type: "Assignment", name: left.name, value: right };
    }
    return left;
  }

  comparison() {
    let node = this.term();
    const comparisonOps = ["EQUALS", "NOT_EQUALS", "LESS_THAN", "GREATER_THAN", "LESS_EQUAL", "GREATER_EQUAL"];
    while (comparisonOps.includes(this.currentToken.type)) {
      const token = this.currentToken;
      this.eat(token.type);
      const operatorMap = {
        EQUALS: "==", NOT_EQUALS: "!=", LESS_THAN: "<",
        GREATER_THAN: ">", LESS_EQUAL: "<=", GREATER_EQUAL: ">="
      };
      node = { type: "BinaryExpression", operator: operatorMap[token.type], left: node, right: this.term() };
    }
    return node;
  }

  term() {
    let node = this.factor();
    while (
      this.currentToken.type === "MULTIPLY" ||
      this.currentToken.type === "DIVIDE" ||
      this.currentToken.type === "MODULO"
    ) {
      const token = this.currentToken;
      if (token.type === "MULTIPLY") this.eat("MULTIPLY");
      else if (token.type === "DIVIDE") this.eat("DIVIDE");
      else if (token.type === "MODULO") this.eat("MODULO");

      node = {  
        type: "BinaryExpression",  
        operator: token.type === "MULTIPLY" ? "*" :  
                  token.type === "DIVIDE" ? "/" : "%",  
        left: node,  
        right: this.factor()  
      };
    }
    return node;
  }

  factor() {
    const token = this.currentToken;

    // Unary + / -
    if (token.type === "MINUS" || token.type === "PLUS") {
      this.eat(token.type);
      const valueNode = this.factor();
      if (valueNode.type !== "Literal" || typeof valueNode.value !== "number") {
        throw new Error("Unary sign must be applied to a number");
      }
      return { type: "Literal", value: token.type === "MINUS" ? -valueNode.value : valueNode.value };
    }

    // String literal
    if (token.type === "STRING") {
      this.eat("STRING");
      return { type: "Literal", value: token.value };
    }

    // Number literal
    if (token.type === "NUMBER") {
      this.eat("NUMBER");
      return { type: "Literal", value: Number(token.value) };
    }

    // Identifier or member access
    if (token.type === "IDENTIFIER") {
      const name = token.value;
      this.eat("IDENTIFIER");

      // Handle member access: e.g., file.open  
      if (this.currentToken.type === "DOT") {  
        this.eat("DOT");  
        if (this.currentToken.type !== "IDENTIFIER") {  
          throw new Error("Expected property name after '.'");  
        }  
        const propName = this.currentToken.value;  
        this.eat("IDENTIFIER");  
        return {  
          type: "MemberExpression",  
          object: { type: "Identifier", name },  
          property: { type: "Identifier", name: propName }  
        };  
      }  

      return { type: "Identifier", name };
    }

    // Input keyword
    if (token.type === "INPUT") {
      this.eat("INPUT");
      return { type: "Identifier", name: "input" };
    }

    throw new Error(`Unexpected token ${token.type} in factor`);
  }
}

module.exports = Parser;
