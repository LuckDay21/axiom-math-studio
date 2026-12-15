# Axiom — Scientific & Graphing Math Studio

> **Live Demo:** [axiom-math-studio.vercel.app](https://axiom-math-studio.vercel.app)

An upgraded, portfolio-grade scientific calculator, 2D function plotter, and 64-bit programmer workspace built with **React 19**, **Tailwind CSS v4**, and a **custom zero-dependency Recursive-Descent AST Math Engine** (no `eval()` or `new Function()`).

---

## Highlights & Engineering Decisions

### 1. Custom Zero-Dependency Math Engine (`src/engine/`)
Instead of delegating evaluation to JavaScript's `eval()` or `new Function()`, Axiom implements a full expression pipeline from scratch:
- **Lexical Analyzer (`tokenizer.js`)**: Tokenizes numbers (including scientific notation), functions, constants (`π`, `e`, `τ`, `φ`), variables, and operators — automatically inserting **implicit multiplication** (`2pi` → `2 * pi`, `3(4+5)` → `3 * (4+5)`, `2sin(x)` → `2 * sin(x)`).
- **Recursive-Descent Parser (`parser.js`)**: Builds an explicit **Abstract Syntax Tree (AST)** enforcing true **PEMDAS** precedence, right-associative exponentiation (`2^3^2 = 512`), unary negation (`-3^2 = -9` vs `(-3)^2 = 9`), postfix factorial (`5!`) and percent (`50%`), and variable assignments (`r = 7`).
- **Evaluator & Precision Formatter (`evaluator.js`, `formatter.js`)**: Evaluates ASTs in `DEG`/`RAD` modes, cleans IEEE-754 floating-point noise (`0.1 + 0.2 = 0.3`, `cos(90°) = 0`), and supports compiling expressions once into ASTs for 60fps canvas graphing.
- **Live AST & Token Inspector**: Built directly into the Scientific & Standard display so users and reviewers can inspect the live lexer token stream and recursive-descent parse tree in real time.

### 2. Four Integrated Modes
- **Standard**: Tactile keypad, live instant preview, full expression editing, parentheses, and persistent memory registers (`MC`, `MR`, `M+`, `M−`, `MS`).
- **Scientific**: `2nd` shift layer (`sin⁻¹`, `cos⁻¹`, `tan⁻¹`, `eˣ`, `10ˣ`, `x³`, `∛x`, `log₂`, `mod`), `DEG/RAD` toggle, combinatorics (`nCr`, `nPr`), direct formula input, and interactive custom variables (`r = 7`, `pi * r^2`).
- **Interactive 2D Graphing Studio**: High-DPI HTML5 `<canvas>` plotter supporting up to 6 simultaneous curves, smooth mouse/touch pan & cursor-centered wheel zoom, π-scaled trig grid, vertical asymptote discontinuity detection (`tan(x)`, `1/x`), live crosshair coordinate trace, **auto-detected parameter sliders with Play/Pause animation** (`a * sin(b * x)`), and one-click **PNG export**.
- **Programmer (64-bit `BigInt`)**: Simultaneous `HEX`, `DEC`, `OCT`, `BIN` conversion across `BYTE (8)`, `WORD (16)`, `DWORD (32)`, and `QWORD (64)` widths (Signed Two's Complement / Unsigned), bitwise operators (`AND`, `OR`, `XOR`, `NAND`, `NOR`, `NOT`, `<<`, `>>`), and an **Interactive Bit Toggle Register** where clicking any individual bit flips `0 ↔ 1`.

### 3. Interactive History & Studio UX
- Persistent calculation history (`localStorage`) with **click-to-reuse** (expression or result), **pin/bookmark**, **live search**, **copy**, and **export to CSV / JSON**.
- Responsive studio layout with an integrated desktop side panel and mobile slide-over drawer.
- Full keyboard navigation (`Alt+1`–`Alt+4` mode switching, `?` shortcuts & engine reference modal) and persisted Light/Dark themes.

---

## Tech Stack

- **Framework**: React 19 + Vite 8
- **Styling**: Tailwind CSS v4 (`@custom-variant dark`)
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Typography**: Inter + JetBrains Mono

---

## Project Structure

```text
src/
├── engine/
│   ├── tokenizer.js        # Lexer & implicit multiplication pass
│   ├── parser.js           # Recursive-descent AST builder (PEMDAS)
│   ├── evaluator.js        # AST evaluator, compiler & free-variable extractor
│   ├── formatter.js        # IEEE-754 precision cleanup & display formatting
│   ├── programmerMath.js   # 64-bit BigInt two's complement & bitwise engine
│   └── index.js
├── hooks/
│   ├── useCalculator.js    # Expression state, live AST analysis, memory, variables
│   ├── useHistory.js       # Searchable, pinnable, exportable history store
│   └── useTheme.js         # Persisted Light/Dark mode controller
└── components/
    ├── StudioShell.jsx     # Responsive navigation, shortcuts, and workspace grid
    ├── CalcDisplay.jsx     # Editable formula display, variables bar & AST inspector
    ├── StandardKeypad.jsx  # Standard mode keypad & memory strip
    ├── ScientificKeypad.jsx# Scientific keypad with 2nd shift layer
    ├── GraphingStudio.jsx  # High-DPI 2D Canvas plotter + animated parameter sliders
    ├── ProgrammerView.jsx  # Multi-base display + interactive bit register
    ├── HistoryPanel.jsx    # Desktop side panel + mobile slide-over drawer
    └── ShortcutsModal.jsx  # Keyboard shortcuts & parser syntax reference
```

---

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run lint
npm run build
```
