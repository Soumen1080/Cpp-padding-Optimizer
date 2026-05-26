"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.showPaddingReport = showPaddingReport;
const vscode = __importStar(require("vscode"));
const diagnosticProvider_1 = require("../providers/diagnosticProvider");
/**
 * Create and show a WebviewPanel with a detailed padding report for all structs
 * in the current file.
 */
function showPaddingReport(context) {
    const panel = vscode.window.createWebviewPanel('cppPadReport', '📐 C++ Padding Report', vscode.ViewColumn.Beside, {
        enableScripts: true,
        retainContextWhenHidden: true,
    });
    panel.webview.html = generateReportHTML();
}
/**
 * Generate the full HTML content for the padding report webview.
 */
function generateReportHTML() {
    const entries = Array.from(diagnosticProvider_1.analysisCache.entries());
    let structCards = '';
    if (entries.length === 0) {
        structCards = `
            <div class="empty-state">
                <div class="empty-icon">📭</div>
                <h2>No Structs Found</h2>
                <p>Open a C++ file with struct or class definitions to see padding analysis.</p>
            </div>
        `;
    }
    else {
        for (const [name, cached] of entries) {
            structCards += generateStructCard(name, cached.struct, cached.analysis);
        }
    }
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>C++ Padding Report</title>
    <style>
        :root {
            --bg-primary: #0d1117;
            --bg-secondary: #161b22;
            --bg-card: #1c2333;
            --border-color: #30363d;
            --text-primary: #e6edf3;
            --text-secondary: #8b949e;
            --accent-blue: #58a6ff;
            --accent-green: #3fb950;
            --accent-red: #f85149;
            --accent-orange: #d29922;
            --accent-purple: #bc8cff;
            --gradient-start: #1a1b4b;
            --gradient-end: #0d1117;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
            background: linear-gradient(135deg, var(--gradient-start) 0%, var(--gradient-end) 100%);
            color: var(--text-primary);
            min-height: 100vh;
            padding: 24px;
        }

        .header {
            text-align: center;
            margin-bottom: 32px;
            padding: 24px;
            background: var(--bg-secondary);
            border-radius: 16px;
            border: 1px solid var(--border-color);
        }

        .header h1 {
            font-size: 28px;
            font-weight: 700;
            background: linear-gradient(135deg, var(--accent-blue), var(--accent-purple));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 8px;
        }

        .header .subtitle {
            color: var(--text-secondary);
            font-size: 14px;
        }

        .summary-bar {
            display: flex;
            gap: 16px;
            margin-bottom: 24px;
            flex-wrap: wrap;
        }

        .summary-stat {
            flex: 1;
            min-width: 150px;
            background: var(--bg-secondary);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 16px;
            text-align: center;
        }

        .summary-stat .value {
            font-size: 32px;
            font-weight: 700;
            margin-bottom: 4px;
        }

        .summary-stat .label {
            font-size: 12px;
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 1px;
        }

        .struct-card {
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: 12px;
            margin-bottom: 20px;
            overflow: hidden;
            transition: border-color 0.2s ease;
        }

        .struct-card:hover {
            border-color: var(--accent-blue);
        }

        .card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 16px 20px;
            background: var(--bg-secondary);
            border-bottom: 1px solid var(--border-color);
        }

        .card-header h2 {
            font-size: 18px;
            font-weight: 600;
        }

        .card-header .badge {
            padding: 4px 12px;
            border-radius: 16px;
            font-size: 12px;
            font-weight: 600;
        }

        .badge-savings {
            background: rgba(63, 185, 80, 0.15);
            color: var(--accent-green);
            border: 1px solid rgba(63, 185, 80, 0.3);
        }

        .badge-optimal {
            background: rgba(88, 166, 255, 0.15);
            color: var(--accent-blue);
            border: 1px solid rgba(88, 166, 255, 0.3);
        }

        .size-comparison {
            display: flex;
            align-items: center;
            gap: 16px;
            padding: 16px 20px;
            background: var(--bg-secondary);
            border-bottom: 1px solid var(--border-color);
        }

        .size-box {
            flex: 1;
            text-align: center;
            padding: 12px;
            border-radius: 8px;
        }

        .size-box.current {
            background: rgba(248, 81, 73, 0.1);
            border: 1px solid rgba(248, 81, 73, 0.2);
        }

        .size-box.optimized {
            background: rgba(63, 185, 80, 0.1);
            border: 1px solid rgba(63, 185, 80, 0.2);
        }

        .size-box .size-value {
            font-size: 24px;
            font-weight: 700;
        }

        .size-box .size-label {
            font-size: 11px;
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 1px;
        }

        .arrow {
            font-size: 24px;
            color: var(--accent-green);
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        th {
            text-align: left;
            padding: 10px 20px;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: var(--text-secondary);
            background: var(--bg-secondary);
            border-bottom: 1px solid var(--border-color);
        }

        td {
            padding: 10px 20px;
            font-size: 14px;
            border-bottom: 1px solid rgba(48, 54, 61, 0.5);
        }

        tr:last-child td {
            border-bottom: none;
        }

        .padding-cell {
            font-weight: 600;
        }

        .padding-cell.waste {
            color: var(--accent-red);
        }

        .padding-cell.ok {
            color: var(--text-secondary);
        }

        .type-cell {
            color: var(--accent-purple);
            font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
        }

        .var-cell {
            color: var(--accent-blue);
            font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
        }

        .empty-state {
            text-align: center;
            padding: 64px 24px;
        }

        .empty-icon {
            font-size: 48px;
            margin-bottom: 16px;
        }

        .empty-state h2 {
            color: var(--text-secondary);
            margin-bottom: 8px;
        }

        .empty-state p {
            color: var(--text-secondary);
            font-size: 14px;
        }

        .padding-bar {
            height: 4px;
            border-radius: 2px;
            margin-top: 4px;
        }

        .padding-bar.waste-bar {
            background: linear-gradient(90deg, var(--accent-red), var(--accent-orange));
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>📐 C++ Padding Report</h1>
        <div class="subtitle">Struct memory layout analysis • ${entries.length} struct${entries.length !== 1 ? 's' : ''} analyzed</div>
    </div>

    ${generateSummaryBar(entries)}

    ${structCards}
</body>
</html>`;
}
function generateSummaryBar(entries) {
    const totalStructs = entries.length;
    const totalWasted = entries.reduce((sum, [, cached]) => sum + cached.analysis.savedBytes, 0);
    const suboptimal = entries.filter(([, cached]) => cached.analysis.savedBytes > 0).length;
    return `
    <div class="summary-bar">
        <div class="summary-stat">
            <div class="value" style="color: var(--accent-blue);">${totalStructs}</div>
            <div class="label">Structs Analyzed</div>
        </div>
        <div class="summary-stat">
            <div class="value" style="color: ${suboptimal > 0 ? 'var(--accent-orange)' : 'var(--accent-green)'};">${suboptimal}</div>
            <div class="label">Suboptimal Layouts</div>
        </div>
        <div class="summary-stat">
            <div class="value" style="color: ${totalWasted > 0 ? 'var(--accent-red)' : 'var(--accent-green)'};">${totalWasted}B</div>
            <div class="label">Total Wasted</div>
        </div>
    </div>
    `;
}
function generateStructCard(name, structInfo, analysis) {
    const { currentSize, optimizedSize, savedBytes, paddingDetails } = analysis;
    const badge = savedBytes > 0
        ? `<span class="badge badge-savings">Save ${savedBytes}B</span>`
        : `<span class="badge badge-optimal">✓ Optimal</span>`;
    let rows = '';
    for (const detail of paddingDetails) {
        const paddingClass = detail.paddingBefore > 0 ? 'waste' : 'ok';
        const paddingText = detail.paddingBefore > 0 ? `+${detail.paddingBefore}B wasted` : '0';
        rows += `
        <tr>
            <td class="var-cell">${escapeHtml(detail.member.varName)}</td>
            <td class="type-cell">${escapeHtml(detail.member.typeName)}</td>
            <td>${detail.member.typeSize}B</td>
            <td class="padding-cell ${paddingClass}">${paddingText}</td>
        </tr>
        `;
    }
    return `
    <div class="struct-card">
        <div class="card-header">
            <h2>struct <span style="color: var(--accent-blue)">${escapeHtml(name)}</span></h2>
            ${badge}
        </div>
        <div class="size-comparison">
            <div class="size-box current">
                <div class="size-value" style="color: var(--accent-red);">${currentSize}B</div>
                <div class="size-label">Current Size</div>
            </div>
            <div class="arrow">→</div>
            <div class="size-box optimized">
                <div class="size-value" style="color: var(--accent-green);">${optimizedSize}B</div>
                <div class="size-label">Optimized Size</div>
            </div>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Member</th>
                    <th>Type</th>
                    <th>Size</th>
                    <th>Padding Before</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
            </tbody>
        </table>
    </div>
    `;
}
function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
//# sourceMappingURL=reportView.js.map