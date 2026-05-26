# C++ Padding Optimizer (`cpp-pad-optimizer`)

A VS Code extension that analyzes C++ `struct` and `class` member variable declarations in real time and suggests an optimized ordering to minimize memory padding waste.

**No compiler required** — uses regex-based parsing and a static type-size map.

---

## Features

| Feature | Description |
|---------|-------------|
| 🔍 **Live Analysis** | Parses structs on every keystroke (debounced 500ms) |
| ⚠️ **Inline Warnings** | Shows diagnostics on suboptimal struct layouts |
| 💡 **One-Click Fix** | Code Actions (lightbulb) to reorder members automatically |
| 📐 **Hover Details** | Hover over a struct name to see a detailed padding table |
| 📊 **Padding Report** | Webview dashboard showing all structs and their savings |
| 📈 **Status Bar** | Shows total wasted bytes in the active file |

---

## How the Greedy Layout Algorithm Works

The extension uses a **greedy descending-size** algorithm, which is the optimal strategy for minimizing padding in structs with simple (non-nested) member types.

### The Problem: Padding Waste

C++ compilers insert invisible "padding bytes" between struct members to satisfy alignment requirements. Each type must be placed at a memory address that is a multiple of its size:

- `char` (1 byte) → aligned to 1-byte boundary
- `short` (2 bytes) → aligned to 2-byte boundary
- `int` / `float` (4 bytes) → aligned to 4-byte boundary
- `double` / pointer (8 bytes) → aligned to 8-byte boundary

Additionally, the struct's total size must be a multiple of its largest member's alignment.

### Before/After Example

```cpp
// ❌ BEFORE: Suboptimal layout (24 bytes)
struct SensorData {
    char  status;     // offset 0, size 1  → 7 padding bytes after
    double reading;   // offset 8, size 8  → 0 padding
    short  id;        // offset 16, size 2 → 2 padding bytes after
    int    timestamp; // offset 20, size 4 → 0 padding
};
// Total: 24 bytes (7 bytes wasted on padding)
```

Memory layout (each cell = 1 byte):
```
┌────────────────────────────────────────────────┐
│ s │ . │ . │ . │ . │ . │ . │ . │  ← status + 7 padding
│ r │ r │ r │ r │ r │ r │ r │ r │  ← reading (8 bytes)
│ i │ i │ . │ . │ t │ t │ t │ t │  ← id + 2 padding + timestamp
└────────────────────────────────────────────────┘
Total: 24 bytes
```

```cpp
// ✅ AFTER: Optimized layout (16 bytes)
struct SensorData {
    double reading;   // offset 0, size 8
    int    timestamp; // offset 8, size 4
    short  id;        // offset 12, size 2
    char   status;    // offset 14, size 1 → 1 padding byte at end
};
// Total: 16 bytes (1 byte wasted = 33% smaller!)
```

Memory layout:
```
┌────────────────────────────────────────────────┐
│ r │ r │ r │ r │ r │ r │ r │ r │  ← reading (8 bytes)
│ t │ t │ t │ t │ i │ i │ s │ . │  ← timestamp + id + status + 1 padding
└────────────────────────────────────────────────┘
Total: 16 bytes (saved 8 bytes = 33% reduction)
```

### Algorithm Steps

1. **Parse** — Find all `struct` and `class` definitions using line-by-line scanning
2. **Classify** — Map each member's C++ type to its byte size using a static lookup table
3. **Simulate** — Walk members in order, calculating alignment padding at each step
4. **Sort** — Stable sort by type size (largest first, smallest last)
5. **Respect boundaries** — Only reorder within access-specifier sections (`public:`, `private:`, `protected:`)
6. **Preserve unknowns** — Members with unrecognized types stay in place

---

## Supported Types

| Types | Size |
|-------|------|
| `double`, `long double` | 8 bytes |
| `long long`, `unsigned long long`, `int64_t`, `uint64_t` | 8 bytes |
| `int`, `unsigned int`, `long`, `unsigned long`, `float`, `int32_t`, `uint32_t` | 4 bytes |
| `short`, `unsigned short`, `int16_t`, `uint16_t` | 2 bytes |
| `char`, `unsigned char`, `signed char`, `bool`, `int8_t`, `uint8_t` | 1 bytes |
| Pointer types (`T*`) | 8 bytes (64-bit) |
| Unknown/custom types | Skipped (0) |

---

## Configuration

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `cppPadOptimizer.enabled` | boolean | `true` | Enable/disable the extension |
| `cppPadOptimizer.minSavingsToWarn` | number | `1` | Minimum bytes saved before showing a warning |
| `cppPadOptimizer.assumePointerSize` | number | `8` | Pointer size in bytes (8 for 64-bit, 4 for 32-bit) |

---

## Commands

| Command | Description |
|---------|-------------|
| `C++ Pad Optimizer: Optimize All Structs in File` | Applies optimized ordering to all structs in the current file |
| `C++ Pad Optimizer: Show Padding Report` | Opens a webview panel with a detailed padding analysis dashboard |

---

## Constraints & Design Decisions

- **No cross-section reordering** — Members are never moved across `public:`/`private:`/`protected:` boundaries
- **Unknown types preserved** — Custom types (size 0) remain in place
- **Comments preserved** — All inline comments and blank lines are kept exactly as-is
- **Fail-safe** — All parsing is wrapped in try/catch; malformed code never crashes the extension
- **No external tools** — Works purely with regex and static analysis, no compiler needed

---

## Development

```bash
# Install dependencies
npm install

# Compile
npm run compile

# Watch mode (auto-recompile on save)
npm run watch

# Package as .vsix
npx @vscode/vsce package
```

To test locally, press **F5** in VS Code to launch the Extension Development Host.

---

## License

MIT

## Created & Published By

**Soumen Mandal**  
[GitHub: Soumen1080](https://github.com/Soumen1080)

Project repository: [https://github.com/Soumen1080/Cpp-padding-Optimizer](https://github.com/Soumen1080/Cpp-padding-Optimizer)
