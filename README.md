# QuickJS

A lightweight **Quick JavaScript-inspired interpreter** with extended features like `show cut`, `delay`, `case` statements, and module imports. Designed for simple scripting with readable syntax and powerful constructs.

---

## **Installation**

1. Clone the repository:

```bash
git clone https://github.com/JeckAsChristopher/Quickjs
cd Quickjs
```

2. Install dependencies:

```bash
npm install readline-sync
```

3. Run QuickJS scripts:

```bash
node index.js <script>.qjs
```

---

## **Basic Syntax**

### **Variables**

```quick
x = 10;
name = "Alice";
```

* Variables can store numbers or strings.
* Assignment uses `=`.

---

### **Input**

```quick
input "Enter a number: ";  // stored in default variable 'input'
x = input;                 // assign to variable
```

* `input` reads user input.
* Optional prompt is displayed.

---

### **Show**

```quick
show x;                    // prints value
show "Hello, " and name;   // concatenate multiple values
show x cut;                 // print in same line, replace previous output
show x cut 2;               // cut last 2 characters/numbers
```

* `cut` replaces previous output in the same line.
* `cut N` removes last N characters or digits.

---

### **Delay**

```quick
delay 10;   // 10 ms
delay 100;  // 100 ms
delay 1000; // 1 second
```

* Works well in loops to create pauses between prints.

---

### **Loops**

#### While Loop

```quick
while x < 10:
    show x;
    x = x + 1;
end
```

#### For Loop

```quick
for i = 1 to 10 step 2:
    show i;
end
```

* Supports negative steps:

```quick
for i = 10 to 1 step -1:
    show i cut;
    delay 100;
end
```

---

### **If / Else / Else If**

```quick
if x == 1:
    show "One";
else if x == 2:
    show "Two";
else:
    show "Other";
end
```

* Supports multiple `else if` clauses.

---

### **Case Statement**

```quick
case input:
    when 1:
        show "One!";
    when 2:
        show "Two!";
    else:
        show "Other!";
end
```

* Acts like a switch-case structure.
* Optional `else` for default case.

---

### **Functions**

```quick
func greet:
    show "Hello World!";
end

greet;  // call function
```

* Functions defined with `func name:` and closed with `end`.
* Supports zero or more statements.

---

### **From / Import**

```quick
from test         // load test.qjs
import test       // import function `test`

show "Unpacking Package...";
test;
```

* `from` loads the file and executes it in the current interpreter scope.
* `import` registers functions or variables from the module for later use.

---

### **Comments**

```quick
# This is a comment
```

* Lines starting with `#` are ignored.

---

### **Binary Operations**

```quick
x + y
x - y
x * y
x / y
x % y
x == y
x != y
x < y
x <= y
x > y
x >= y
```

* Standard arithmetic and comparison operators.

---

### **Example Script**

```quick
input "Enter a number: ";
case input:
    when 1:
        show "One!";
    when 2:
        show "Two!";
    else:
        show "Other!";
end

func countdown:
    for i = input to 1 step -1:
        show i cut;
        delay 100;
    end
    show "Done!";
end

countdown;
```

**Output (example for input=5):**

```
Enter a number: 5
Other!
54321Done!
```

---

QuickJS is designed for **easy scripting with real-time output updates** and is extendable with functions and modules.

---

**Author:** Jeck Christopher Anog
**License:** MIT

## Note
**Some syntax are not working fine properly this is only v1.0**
**Other syntax will be release soon!**
