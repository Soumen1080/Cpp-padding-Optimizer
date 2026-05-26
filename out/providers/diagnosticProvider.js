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
exports.analysisCache = void 0;
exports.initDiagnosticProvider = initDiagnosticProvider;
exports.analyzeDocument = analyzeDocument;
exports.getDiagnosticCollection = getDiagnosticCollection;
const vscode = __importStar(require("vscode"));
const cppParser_1 = require("../parser/cppParser");
const paddingAnalyzer_1 = require("../analyzer/paddingAnalyzer");
/** Cached analysis results for the active document, keyed by struct name. */
exports.analysisCache = new Map();
let debounceTimer;
let diagnosticCollection;
/**
 * Initialize the diagnostic provider.
 * Sets up the DiagnosticCollection and registers document change listeners
 * with a 500ms debounce.
 */
function initDiagnosticProvider(context) {
    diagnosticCollection = vscode.languages.createDiagnosticCollection('cpp-pad-optimizer');
    context.subscriptions.push(diagnosticCollection);
    // Analyze on document change (debounced)
    context.subscriptions.push(vscode.workspace.onDidChangeTextDocument((event) => {
        if (event.document.languageId !== 'cpp') {
            return;
        }
        const config = vscode.workspace.getConfiguration('cppPadOptimizer');
        if (!config.get('enabled', true)) {
            return;
        }
        debouncedAnalyze(event.document);
    }));
    // Analyze on editor switch
    context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor((editor) => {
        if (editor && editor.document.languageId === 'cpp') {
            const config = vscode.workspace.getConfiguration('cppPadOptimizer');
            if (!config.get('enabled', true)) {
                return;
            }
            analyzeDocument(editor.document);
        }
    }));
    // Analyze on document open
    context.subscriptions.push(vscode.workspace.onDidOpenTextDocument((document) => {
        if (document.languageId === 'cpp') {
            const config = vscode.workspace.getConfiguration('cppPadOptimizer');
            if (!config.get('enabled', true)) {
                return;
            }
            analyzeDocument(document);
        }
    }));
    // Analyze current editor on activation
    if (vscode.window.activeTextEditor?.document.languageId === 'cpp') {
        analyzeDocument(vscode.window.activeTextEditor.document);
    }
    return diagnosticCollection;
}
/**
 * Debounce wrapper — waits 500ms after the last keystroke before analyzing.
 */
function debouncedAnalyze(document) {
    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
        analyzeDocument(document);
    }, 500);
}
/**
 * Run full analysis on a document and update diagnostics.
 * Returns the total wasted bytes (used by the status bar).
 */
function analyzeDocument(document) {
    const config = vscode.workspace.getConfiguration('cppPadOptimizer');
    const minSavings = config.get('minSavingsToWarn', 1);
    // Clear caches
    exports.analysisCache.clear();
    const diagnostics = [];
    let totalWasted = 0;
    try {
        const text = document.getText();
        const structs = (0, cppParser_1.parseStructs)(text);
        for (const structInfo of structs) {
            // Skip trivial structs
            if (!(0, paddingAnalyzer_1.isOptimizationWorthwhile)(structInfo.members)) {
                continue;
            }
            const analysis = (0, paddingAnalyzer_1.analyzeStruct)(structInfo.members);
            // Cache for use by hover provider and code action provider
            exports.analysisCache.set(structInfo.name, { struct: structInfo, analysis });
            if (analysis.savedBytes >= minSavings) {
                totalWasted += analysis.savedBytes;
                const range = new vscode.Range(structInfo.startLine, 0, structInfo.startLine, document.lineAt(structInfo.startLine).text.length);
                const diagnostic = new vscode.Diagnostic(range, `Suboptimal struct layout: wastes ~${analysis.savedBytes} byte${analysis.savedBytes !== 1 ? 's' : ''}. Click 💡 to optimize.`, vscode.DiagnosticSeverity.Warning);
                diagnostic.code = 'cpp-pad-optimize';
                diagnostic.source = 'cpp-pad-optimizer';
                diagnostics.push(diagnostic);
            }
        }
    }
    catch {
        // Fail silently — the user is typing, code may be malformed
    }
    diagnosticCollection.set(document.uri, diagnostics);
    return totalWasted;
}
/**
 * Get the diagnostic collection (for use by other providers).
 */
function getDiagnosticCollection() {
    return diagnosticCollection;
}
//# sourceMappingURL=diagnosticProvider.js.map