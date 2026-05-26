import * as vscode from 'vscode';
import { parseStructs } from '../parser/cppParser';
import { analyzeStruct, isOptimizationWorthwhile } from '../analyzer/paddingAnalyzer';
import { StructInfo, AnalysisResult } from '../types';

/** Cached analysis results for the active document, keyed by struct name. */
export const analysisCache: Map<string, { struct: StructInfo; analysis: AnalysisResult }> = new Map();

let debounceTimer: ReturnType<typeof setTimeout> | undefined;
let diagnosticCollection: vscode.DiagnosticCollection;

/**
 * Initialize the diagnostic provider.
 * Sets up the DiagnosticCollection and registers document change listeners
 * with a 500ms debounce.
 */
export function initDiagnosticProvider(context: vscode.ExtensionContext): vscode.DiagnosticCollection {
    diagnosticCollection = vscode.languages.createDiagnosticCollection('cpp-pad-optimizer');
    context.subscriptions.push(diagnosticCollection);

    // Analyze on document change (debounced)
    context.subscriptions.push(
        vscode.workspace.onDidChangeTextDocument((event) => {
            if (event.document.languageId !== 'cpp') {
                return;
            }
            const config = vscode.workspace.getConfiguration('cppPadOptimizer');
            if (!config.get<boolean>('enabled', true)) {
                return;
            }
            debouncedAnalyze(event.document);
        })
    );

    // Analyze on editor switch
    context.subscriptions.push(
        vscode.window.onDidChangeActiveTextEditor((editor) => {
            if (editor && editor.document.languageId === 'cpp') {
                const config = vscode.workspace.getConfiguration('cppPadOptimizer');
                if (!config.get<boolean>('enabled', true)) {
                    return;
                }
                analyzeDocument(editor.document);
            }
        })
    );

    // Analyze on document open
    context.subscriptions.push(
        vscode.workspace.onDidOpenTextDocument((document) => {
            if (document.languageId === 'cpp') {
                const config = vscode.workspace.getConfiguration('cppPadOptimizer');
                if (!config.get<boolean>('enabled', true)) {
                    return;
                }
                analyzeDocument(document);
            }
        })
    );

    // Analyze current editor on activation
    if (vscode.window.activeTextEditor?.document.languageId === 'cpp') {
        analyzeDocument(vscode.window.activeTextEditor.document);
    }

    return diagnosticCollection;
}

/**
 * Debounce wrapper — waits 500ms after the last keystroke before analyzing.
 */
function debouncedAnalyze(document: vscode.TextDocument): void {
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
export function analyzeDocument(document: vscode.TextDocument): number {
    const config = vscode.workspace.getConfiguration('cppPadOptimizer');
    const minSavings = config.get<number>('minSavingsToWarn', 1);

    // Clear caches
    analysisCache.clear();
    const diagnostics: vscode.Diagnostic[] = [];
    let totalWasted = 0;

    try {
        const text = document.getText();
        const structs = parseStructs(text);

        for (const structInfo of structs) {
            // Skip trivial structs
            if (!isOptimizationWorthwhile(structInfo.members)) {
                continue;
            }

            const analysis = analyzeStruct(structInfo.members);

            // Cache for use by hover provider and code action provider
            analysisCache.set(structInfo.name, { struct: structInfo, analysis });

            if (analysis.savedBytes >= minSavings) {
                totalWasted += analysis.savedBytes;

                const range = new vscode.Range(
                    structInfo.startLine, 0,
                    structInfo.startLine, document.lineAt(structInfo.startLine).text.length
                );

                const diagnostic = new vscode.Diagnostic(
                    range,
                    `Suboptimal struct layout: wastes ~${analysis.savedBytes} byte${analysis.savedBytes !== 1 ? 's' : ''}. Click 💡 to optimize.`,
                    vscode.DiagnosticSeverity.Warning
                );
                diagnostic.code = 'cpp-pad-optimize';
                diagnostic.source = 'cpp-pad-optimizer';
                diagnostics.push(diagnostic);
            }
        }
    } catch {
        // Fail silently — the user is typing, code may be malformed
    }

    diagnosticCollection.set(document.uri, diagnostics);
    return totalWasted;
}

/**
 * Get the diagnostic collection (for use by other providers).
 */
export function getDiagnosticCollection(): vscode.DiagnosticCollection {
    return diagnosticCollection;
}
