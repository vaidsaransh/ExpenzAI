# Expenz AI 💎

> **Fluid Personal Ledger, Category Watch Rings & Expensz AI Financial Copilot**  
> Engineered with Apple design aesthetics, Emil Kowalski craft motion principles, and direct Excel ledger synchronization.

---

## ✨ Overview

**Expenz AI** is a modern personal financial tracking platform and AI copilot designed with the craft standards of Apple Human Interface Guidelines and Emil Kowalski’s fluid UI engineering:

- **🍎 Apple Titanium Design System**: Frosted glass surfaces (`backdrop-filter: blur(28px)`), dark mode & calibrated light mode, titanium wallet hero card, and liquid category watch rings.
- **✨ Expensz AI Financial Copilot**: Markdown parser, instant financial summaries, anomaly detection, and natural language ledger Q&A powered by Google Gemini.
- **📄 AI Statement Dropzone**: Drag-and-drop bank and credit card PDF statements (Amex, Chase, etc.) with automatic optical transaction extraction, categorization, and batch commit review.
- **📱 Native iOS Mobile UI**: Fixed iOS bottom floating tab bar, one-thumb floating action button (FAB), swipe-to-dismiss bottom sheet drawers, and touch-drag spending curve inspection.
- **📊 Direct Excel Synchronization**: Instant multi-threaded Excel database read/write with multi-user workspace vault isolation (`user_data/expenses_<vault>.xlsx`).
- **⌨️ ⌘K Command Palette**: Global spotlight search and keyboard-driven quick actions (`N` for new expense, `B` for budget limits, `T` for light/dark theme, `E` for excel export, `D` for clear month).

---

## 📸 Core Features

### 1. Dashboard & Spending Spline Trajectory
- Continuous cubic spline burn curve with dynamic hover and mobile touch inspection.
- Live Pace Assessment and Smart AI Recommendations.

### 2. Category Budgets & Activity Watch Rings
- 12 financial categories with customizable monthly target budget limits.
- SVG watch rings displaying real-time percentage consumption and capacity warnings.
- Instant modal budget editor with live total summation.

### 3. Light & Dark Themes (Emil Kowalski Craft)
- **Dark Mode**: Deep space obsidian (`#0D0F14`) with glowing cyan/indigo ambient mesh glows.
- **Light Mode**: Porcelain canvas (`#F7F8FA`) with multi-layered semi-transparent shadows over solid borders, zinc typography (`#18181B`), and platinum titanium card sheen.
- Fast toggle in the header navigation or via `⌘K` &rarr; `T`.

### 4. Apple iOS Mobile Experience
- Fixed bottom frosted glass tab bar with safe-area support (`env(safe-area-inset-bottom)`).
- Floating `+` action button for single-thumb expense entry.
- Modals transform into bottom sheet drawers with touch drag gesture to dismiss.

---

## 🚀 Quickstart

### Prerequisites
- Python 3.10+
- (Optional) Google Gemini API Key for AI statement parsing and Copilot chat.

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/vaidsaransh/ExpenzAI.git
   cd ExpenzAI
   ```

2. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment variables**:
   ```bash
   cp .env.example .env
   # Add your GEMINI_API_KEY in .env
   ```

4. **Launch the server**:
   ```bash
   python run.py
   ```
   Open **`http://127.0.0.1:5001`** in your browser (or on your phone).

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python 3, Flask, OpenPyXL, Pandas, Gunicorn |
| **AI Engine** | Google Gemini Generative AI (Structured Tool Calling & Multimodal OCR) |
| **Frontend** | Semantic HTML5, Vanilla CSS Design System, Vanilla ES6+ Javascript |
| **Motion Primitives** | Emil Kowalski Craft Standards, Sonner Stacked Toasts, Dynamic Island HUD |
| **Data Storage** | Microsoft Excel Workbook (`.xlsx`) with Multi-User Vault Partitions |

---

## ⌨️ Keyboard Shortcuts (⌘K Palette)

| Shortcut | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Open Command Palette |
| `N` | Log New Expense |
| `B` | Edit Monthly Budgets |
| `S` | Upload Statement (AI Parser) |
| `C` | Open Expensz AI Copilot |
| `E` | Export Excel Spreadsheet |
| `T` | Toggle Light / Dark Mode |
| `D` | Clear Filtered Month Expenses |
| `W` | Switch Workspace Vault |
| `ESC` | Dismiss any Modal or Sheet |

---

## 📄 License
MIT License. Created by [Saransh Vaid](https://github.com/vaidsaransh).