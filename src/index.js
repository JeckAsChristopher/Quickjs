// index.js
const fs = require("fs");
const readline = require("readline");
const Parser = require("./parser");
const Interpreter = require("./interpreter");

function run(source) {
  try {
    const parser = new Parser(source);
    const ast = parser.parse();
    const interpreter = new Interpreter(ast);
    interpreter.interpret();
  } catch (e) {
    console.error("Error:", e.message);
  }
}

if (process.argv.length > 2) {
  // Run file
  const filename = process.argv[2];
  fs.readFile(filename, "utf8", (err, data) => {
    if (err) {
      console.error("Error reading file:", err.message);
      process.exit(1);
    }
    run(data);
  });
} else {
  // REPL mode
  console.log("Welcome to Quick.js REPL!");
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "Quick.js> ",
  });

  let buffer = "";

  rl.prompt();

  rl.on("line", (line) => {
    // Support multiline by appending until a semicolon is found
    buffer += line.trim() + " ";
    if (buffer.includes(";")) {
      run(buffer);
      buffer = "";
    }
    rl.prompt();
  }).on("close", () => {
    console.log("Goodbye!");
    process.exit(0);
  });
}
