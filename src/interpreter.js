const readlineSync = require("readline-sync");
const fs = require("fs");

class Interpreter {
  constructor(ast) {
    this.ast = ast;
    this.vars = {};
  }

  async interpret() {
    for (const stmt of this.ast.body) {
      await this.execStatement(stmt);
    }
  }

  async execStatement(node) {
    switch(node.type) {
      case "Assignment":
        this.vars[node.name] = await this.evalExpr(node.value);
        break;

      case "AssignmentExpression":
        this.vars[node.name] = await this.evalExpr(node.value);
        return this.vars[node.name];

      case "InputStatement":
        if (node.prompt) process.stdout.write(node.prompt);
        this.vars[node.name] = readlineSync.question("");
        break;

      case "DelayStatement":
        const ms = await this.evalExpr(node.duration);
        await new Promise(resolve => setTimeout(resolve, ms));
        break;

     case "ShowStatement": {
  const results = [];
  for (const expr of node.expressions) {
    let value;
    if (expr.type === "AssignmentExpression") {
      this.vars[expr.name] = await this.evalExpr(expr.value);
      value = this.vars[expr.name];
    } else {
      value = await this.evalExpr(expr);
    }
    // Auto-call functions if needed
    if (value && value.type === "FuncStatement") {
      await this.execCall({ type: "FuncCall", name: value.name, args: [] });
    } else {
      results.push(value);
    }
  }

  const output = results.join("");

  if (node.cut) {
    const pad = node.cutSize > 0 ? node.cutSize : 20; // default 20
    process.stdout.write("\r" + output.toString().padEnd(pad, " "));
  } else {
    console.log(output);
  }

  break;
}

    case "FromStatement": {
    const modulePath = `${node.moduleName}.qjs`;
    if (!fs.existsSync(modulePath))
        throw new Error(`Module not found: ${modulePath}`);
    
    const moduleCode = fs.readFileSync(modulePath, "utf8");
    const Parser = require("./parser");
    const moduleAst = new Parser(moduleCode).parse();

    // Interpret in the current scope
    for (const stmt of moduleAst.body) {
        await this.execStatement(stmt);
    }
    break;
}

    case "ImportStatement": {
    if (!(node.importName in this.vars))
        throw new Error(`Function not found: ${node.importName}`);
    break;
}

      case "IfStatement":
        if (await this.evalExpr(node.condition)) {
          for (const stmt of node.consequent) await this.execStatement(stmt);
        } else {
          let executed = false;
          for (const clause of node.elseIfClauses) {
            if (await this.evalExpr(clause.condition)) {
              for (const stmt of clause.consequent) await this.execStatement(stmt);
              executed = true;
              break;
            }
          }
          if (!executed && node.alternate) {
            for (const stmt of node.alternate) await this.execStatement(stmt);
          }
        }
        break;

      case "WhileStatement":
        while (await this.evalExpr(node.condition)) {
          for (const stmt of node.body) await this.execStatement(stmt);
        }
        break;

      case "ForStatement": {
        let start = Number(await this.evalExpr(node.start));
        let end = Number(await this.evalExpr(node.end));
        let step = node.step ? Number(await this.evalExpr(node.step)) : (start <= end ? 1 : -1);
        if (step === 0) throw new Error("for: step cannot be 0");
        if (step > 0) {
          for (let i = start; i <= end; i += step) {
            this.vars[node.iterator] = i;
            for (const stmt of node.body) await this.execStatement(stmt);
          }
        } else {
          for (let i = start; i >= end; i += step) {
            this.vars[node.iterator] = i;
            for (const stmt of node.body) await this.execStatement(stmt);
          }
        }
        break;
      }

      case "CaseStatement": {
  const value = await this.evalExpr(node.expr);
  let executed = false;

  for (const branch of node.branches) {
    const match = await this.evalExpr(branch.value);
    if (value === match) {
      for (const stmt of branch.body) await this.execStatement(stmt);
      executed = true;
      break;
    }
  }

  if (!executed && node.elseBranch) {
    for (const stmt of node.elseBranch) await this.execStatement(stmt);
  }

  break;
}

      case "FuncStatement":
        this.vars[node.name] = node;
        break;

      case "FuncCall":
        await this.execCall(node);
        break;

      case "ReturnStatement":
        throw { type: "Return", value: await this.evalExpr(node.value) };

      case "ExpressionStatement":
        if (node.expression.type === "FuncCall") return await this.execCall(node.expression);
        else await this.evalExpr(node.expression);
        break;

      default:
        throw new Error(`Unknown statement type: ${node.type}`);
    }
  }

  async execCall(node) {
    if (!(node.name in this.vars)) throw new Error(`Function not defined: ${node.name}`);
    const func = this.vars[node.name];
    if (func.type !== "FuncStatement") throw new Error(`${node.name} is not a function`);

    const prevVars = { ...this.vars };

    // Evaluate arguments
    const argValues = (node.args || []).map(arg => this.evalExpr(arg));
    func.params.forEach((param, i) => this.vars[param] = argValues[i]);

    let ret = undefined;
    try {
      for (const stmt of func.body) {
        await this.execStatement(stmt);
      }
    } catch(e) {
      if (e.type === "Return") ret = e.value;
      else throw e;
    }

    this.vars = prevVars;
    return ret;
  }

  async evalExpr(node) {
    switch(node.type) {
      case "Literal":
      case "NumberLiteral":
        return node.value;

      case "Identifier":
        if (!(node.name in this.vars)) throw new Error(`Undefined variable: ${node.name}`);
        return this.vars[node.name];

      case "BinaryExpression":
        if (node.operator === "=" && node.left.type === "Identifier") {
          const val = await this.evalExpr(node.right);
          this.vars[node.left.name] = val;
          return val;
        }
        const left = await this.evalExpr(node.left);
        const right = await this.evalExpr(node.right);
        switch(node.operator) {
          case "+": return left + right;
          case "-": return left - right;
          case "*": return left * right;
          case "/": if (right === 0) throw new Error("Division by zero"); return left / right;
          case "%": if (right === 0) throw new Error("Modulo by zero"); return left % right;
          case "==": return left == right;
          case "!=": return left != right;
          case "<": return left < right;
          case "<=": return left <= right;
          case ">": return left > right;
          case ">=": return left >= right;
          default: throw new Error(`Unsupported operator: ${node.operator}`);
        }

      case "AssignmentExpression":
        this.vars[node.name] = await this.evalExpr(node.value);
        return this.vars[node.name];

      case "FuncCall":
        return await this.execCall(node);

      case "MemberExpression":
  const path = require("path");
  const fs = require("fs");
  let obj = await this.evalExpr(node.object);
  const prop = node.property.name;

  if (prop === "open") {
    // Resolve relative to current script file
    const scriptDir = path.dirname(require.main.filename);
    const fullPath = path.resolve(scriptDir, obj);
    return fs.readFileSync(fullPath, "utf8");
  }

  throw new Error(`Unknown property: ${prop}`);

      default:
        throw new Error(`Unknown expression type: ${node.type}`);
    }
  }
}

module.exports = Interpreter;
