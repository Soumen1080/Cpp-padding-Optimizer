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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const diagnosticProvider_1 = require("./providers/diagnosticProvider");
const codeActionProvider_1 = require("./providers/codeActionProvider");
const hoverProvider_1 = require("./providers/hoverProvider");
const rewriter_1 = require("./formatter/rewriter");
const cppParser_1 = require("./parser/cppParser");
const paddingAnalyzer_1 = require("./analyzer/paddingAnalyzer");
const reportView_1 = require("./webview/reportView");
let statusBarItem;
/**
 * Extension activation — called when VS Code loads a C++ file.
 */
function activate(context) {
    console.log('cpp-pad-optimizer: activating...');
    // ─── Diagnostic Provider ─────────────────────────────────────────
    const diagnosticCollection = (0, diagnosticProvider_1.initDiagnosticProvider)(context);
    // ─── Code Action Provider (QuickFix / Lightbulb) ─────────────────
    const codeActionProvider = vscode.languages.registerCodeActionsProvider({ language: 'cpp', scheme: 'file' }, new codeActionProvider_1.PaddingCodeActionProvider(), { providedCodeActionKinds: codeActionProvider_1.PaddingCodeActionProvider.providedCodeActionKinds });
    context.subscriptions.push(codeActionProvider);
    // ─── Hover Provider ──────────────────────────────────────────────
    const hoverProvider = vscode.languages.registerHoverProvider({ language: 'cpp', scheme: 'file' }, new hoverProvider_1.PaddingHoverProvider());
    context.subscriptions.push(hoverProvider);
    // ─── Status Bar Item ─────────────────────────────────────────────
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'cpp-pad-optimizer.showReport';
    statusBarItem.tooltip = 'Click to see C++ padding report';
    context.subscriptions.push(statusBarItem);
    // Update status bar on analysis
    const updateStatusBar = () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document.languageId !== 'cpp') {
            statusBarItem.hide();
            return;
        }
        let totalWasted = 0;
        for (const [, cached] of diagnosticProvider_1.analysisCache) {
            totalWasted += cached.analysis.savedBytes;
        }
        if (totalWasted > 0) {
            statusBarItem.text = `$(warning) ${totalWasted}B padding waste`;
            statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
        }
        else {
            statusBarItem.text = `$(check) No padding waste`;
            statusBarItem.backgroundColor = undefined;
        }
        statusBarItem.show();
    };
    // Listen for document changes to update status bar
    context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(() => {
        // Small delay to let diagnostics update first
        setTimeout(updateStatusBar, 600);
    }));
    context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor(() => {
        setTimeout(updateStatusBar, 100);
    }));
    // ─── Command: Optimize All Structs in File ───────────────────────
    const optimizeFileCmd = vscode.commands.registerCommand('cpp-pad-optimizer.optimizeFile', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document.languageId !== 'cpp') {
            vscode.window.showWarningMessage('No active C++ file found.');
            return;
        }
        try {
            const document = editor.document;
            const structs = (0, cppParser_1.parseStructs)(document.getText());
            let totalEdits = 0;
            let totalSaved = 0;
            // Collect all edits first, then apply as a single WorkspaceEdit
            const combinedEdit = new vscode.WorkspaceEdit();
            for (const structInfo of structs) {
                if (!(0, paddingAnalyzer_1.isOptimizationWorthwhile)(structInfo.members)) {
                    continue;
                }
                const analysis = (0, paddingAnalyzer_1.analyzeStruct)(structInfo.members);
                if (analysis.savedBytes <= 0) {
                    continue;
                }
                const structEdit = (0, rewriter_1.rewriteStruct)(document, structInfo, analysis.optimizedOrder);
                // Merge edits
                for (const [uri, edits] of structEdit.entries()) {
                    for (const textEdit of edits) {
                        combinedEdit.replace(uri, textEdit.range, textEdit.newText);
                    }
                }
                totalEdits++;
                totalSaved += analysis.savedBytes;
            }
            if (totalEdits === 0) {
                vscode.window.showInformationMessage('All structs are already optimally laid out! 🎉');
                return;
            }
            const success = await vscode.workspace.applyEdit(combinedEdit);
            if (success) {
                vscode.window.showInformationMessage(`⚡ Optimized ${totalEdits} struct${totalEdits !== 1 ? 's' : ''}, saving ~${totalSaved} bytes total!`);
            }
            else {
                vscode.window.showErrorMessage('Failed to apply optimizations.');
            }
        }
        catch (error) {
            vscode.window.showErrorMessage(`Error optimizing structs: ${error}`);
        }
    });
    context.subscriptions.push(optimizeFileCmd);
    // ─── Command: Show Padding Report ────────────────────────────────
    const showReportCmd = vscode.commands.registerCommand('cpp-pad-optimizer.showReport', () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor || editor.document.languageId !== 'cpp') {
            vscode.window.showWarningMessage('Open a C++ file first to see the padding report.');
            return;
        }
        // Ensure analysis is up to date
        (0, diagnosticProvider_1.analyzeDocument)(editor.document);
        (0, reportView_1.showPaddingReport)(context);
    });
    context.subscriptions.push(showReportCmd);
    // Initial update
    setTimeout(updateStatusBar, 500);
    console.log('cpp-pad-optimizer: activated successfully!');
}
/**
 * Extension deactivation.
 */
function deactivate() {
    diagnosticProvider_1.analysisCache.clear();
}
//# sourceMappingURL=extension.js.map