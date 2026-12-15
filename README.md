<p align="center">
  <img src="public/favicon.svg" alt="Axiom Math Studio Logo" width="96" height="96" />
</p>

<h1 align="center">Axiom — Scientific &amp; Graphing Math Studio</h1>

<p align="center">
  A precision <strong>Scientific Calculator, 2D Function Plotter &amp; 64-bit Programmer Studio</strong> built with <strong>React 19</strong> and <strong>Tailwind CSS v4</strong>, powered by a custom zero-dependency <strong>Recursive-Descent AST Math Engine</strong> (zero <code>eval()</code>).
</p>

<p align="center">
  <a href="https://axiom-math-studio.vercel.app"><strong>Live Demo ↗</strong></a>
</p>

---

## Overview

Instead of relying on basic sequential arithmetic or unsafe `eval()` / `new Function()` wrappers, **Axiom** transforms a classic utility into an interactive mathematical workspace built around a handcrafted lexical analyzer and recursive-descent parser.

Switch seamlessly between **Standard**, **Scientific**, **Interactive 2D Graphing**, and **64-bit Programmer** modes in a responsive studio layout—complete with a live **Lexer & AST Inspector**, auto-detected animated parameter sliders, an interactive bit register, and searchable persistent history.

## The 4 Studio Modes

| Mode ID | Shortcut | Title | Focus |
| :--- | :--- | :--- | :--- |
| `standard` | `Alt + 1` | **Standard** | Tactile arithmetic pad, live instant preview, parentheses, and persistent memory registers (`MC`, `MR`, `M+`, `M−`, `MS`) |
| `scientific` | `Alt + 2` | **Scientific** | `2nd` shift layer (`sin⁻¹`, `eˣ`, `∛x`, `log₂`, `mod`), `DEG`/`RAD`, combinatorics (`nCr`, `nPr`), custom variables, and live AST inspector |
| `graphing` | `Alt + 3` | **Graphing** | High-DPI HTML5 Canvas 2D plotter for up to 6 curves with pan/zoom, `π` grid, crosshair trace, animated parameter sliders, and PNG export |
| `programmer` | `Alt + 4` | **Programmer** | Simultaneous `HEX`/`DEC`/`OCT`/`BIN` conversion using `BigInt` (`BYTE` to `QWORD`), bitwise operators, and a clickable bit toggle register |

## Key Features

- **Zero-Dependency Recursive-Descent Math Engine:** Implements a full lexer (`tokenizer.js`), AST builder (`parser.js`), evaluator (`evaluator.js`), and IEEE-754 precision formatter (`formatter.js`) supporting true **PEMDAS** precedence, right-associative exponentiation (`2^3^2 = 512`), unary negation (`-3^2 = -9`), postfix factorial (`5!`) & percent (`50%`), and implicit multiplication (`2pi`, `3(4+5)`, `2sin(x)`).
- **Live Lexer & AST Inspector:** Toggle the **`</> AST`** button directly inside the calculator display to inspect the real-time token stream (including implicit multiplication tags) and color-coded Recursive-Descent AST tree as you type.
- **Interactive 2D Graphing Canvas:** Compiles expressions once into reusable ASTs for smooth 60fps rendering with drag-to-pan, cursor-centered wheel zoom, vertical asymptote discontinuity breaks (`tan(x)`, `1/x`), hover crosshair trace readouts, quick presets, and one-click PNG export.
- **Auto-Detected Parameter Sliders:** Typing free variables such as `a * sin(b * x)` automatically generates live sliders (`-5` to `5`) with Play/Pause animation loops.
- **64-bit BigInt Programmer Workspace:** True 8/16/32/64-bit signed two's complement and unsigned arithmetic without JavaScript `Number` precision loss, paired with a nibble-grouped **Interactive Bit Register** where clicking any bit flips `0 ↔ 1`.
- **Interactive History & Studio UX:** Persistent `localStorage` history with click-to-reuse (expression or result), pin/bookmark filtering, live search, CSV/JSON export, full keyboard navigation (`?` reference modal), and persisted Light/Dark themes.

---

## Requirements

- **Node.js 18+** and `npm`
- A modern browser with HTML5 Canvas & `BigInt` support

---

## Installation

1. **Clone this repository:**

   ```bash
   git clone https://github.com/LuckDay21/axiom-math-studio.git
   cd axiom-math-studio
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Start the local development server:**

   ```bash
   npm run dev
   ```

Open `http://localhost:5173` in your browser to launch Axiom Math Studio.

---

## Usage

### Scientific Formulas, Variables & AST Inspection
- Type expressions directly into the formula bar or use the keypad—for example: `2 + 3 * sin(30)` or `2pi * (3 + 4)`.
- Define reusable variables inline (`r = 7`) or via the **`+ var`** chip bar, then reference them in subsequent formulas (`pi * r^2`, `ans * 2`).
- Click **`</> AST`** in the top-right corner of the display to inspect how the lexer tokenizes and parses your expression in real time.

### Plotting & Animating 2D Curves
- Switch to **Graphing** (`Alt + 3`) and add up to 6 simultaneous `f(x)` expressions.
- Drag the canvas to pan, scroll to zoom around the cursor, toggle **`π Grid`** for trigonometric ticks, hover anywhere to trace exact `(x, f(x))` coordinates, and click **Play** on any auto-detected parameter slider (`a`, `b`, etc.) to animate the wave.

### Bitwise Math & Interactive Bit Register
- Switch to **Programmer** (`Alt + 4`), choose a word width (`BYTE`, `WORD`, `DWORD`, `QWORD`), and click `HEX`, `DEC`, `OCT`, or `BIN` to set the active input base.
- Click individual bits in the **Interactive Bit Register** to toggle `0 ↔ 1` and watch all four bases update instantaneously.

### History & Shortcuts
- Press **`?`** anywhere (outside text inputs) to view the full keyboard shortcuts and parser syntax reference.
- Click any saved expression or result in the **History** panel to reuse it, pin important entries, filter by keyword, or export the log as **CSV** or **JSON**.

---

## Development & Architecture

Run static linting and build the production bundle with Vite:

```bash
npm run lint
npm run build
npm run preview
```

All mathematical evaluation is isolated under `src/engine/` as pure JavaScript modules with zero React dependencies, making the parser and evaluator independently testable and reusable across both calculator evaluation and real-time canvas graphing.

### Repository Structure

```text
axiom-math-studio/
├── index.html                      # Document shell & Inter / JetBrains Mono fonts
├── package.json                    # React 19, Vite 8, Tailwind CSS v4, Framer Motion
├── public/
│   └── favicon.svg                 # Axiom Studio geometric brand mark
└── src/
    ├── main.jsx                    # Application entrypoint
    ├── App.jsx                     # Root component mounting StudioShell
    ├── index.css                   # Tailwind v4 theme tokens & tactile keypad styles
    ├── engine/
    │   ├── tokenizer.js            # Lexical analyzer & implicit multiplication pass
    │   ├── parser.js               # Recursive-descent AST builder (PEMDAS)
    │   ├── evaluator.js            # AST evaluator, compiler & free-variable extractor
    │   ├── formatter.js            # IEEE-754 precision cleanup & display formatting
    │   ├── programmerMath.js       # 64-bit BigInt two's complement & bitwise engine
    │   └── index.js                # Public math engine exports
    ├── hooks/
    │   ├── useCalculator.js        # Expression state, live AST preview, memory & vars
    │   ├── useHistory.js           # Searchable, pinnable, CSV/JSON exportable history
    │   └── useTheme.js             # Persisted Light/Dark mode controller
    ├── utils/
    │   └── mathUtils.js            # Backward-compatible re-export of math engine
    └── components/
        ├── StudioShell.jsx         # Responsive studio header, mode tabs & shortcuts
        ├── CalcDisplay.jsx         # Editable formula bar, vars & live AST inspector
        ├── StandardKeypad.jsx      # Standard keypad & persistent memory toolbar
        ├── ScientificKeypad.jsx    # Scientific keypad with 2nd shift layer
        ├── GraphingStudio.jsx      # High-DPI 2D Canvas plotter & animated sliders
        ├── ProgrammerView.jsx      # Multi-base display & interactive bit register
        ├── HistoryPanel.jsx        # Desktop side panel & mobile slide-over drawer
        └── ShortcutsModal.jsx      # Keyboard shortcuts & parser syntax guide
```

---

## License

MIT © [LuckDay21](https://github.com/LuckDay21)
