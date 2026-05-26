import * as vscode from 'vscode';
import { StructInfo, AnalysisResult } from '../types';
/** Cached analysis results for the active document, keyed by struct name. */
export declare const analysisCache: Map<string, {
    struct: StructInfo;
    analysis: AnalysisResult;
}>;
/**
 * Initialize the diagnostic provider.
 * Sets up the DiagnosticCollection and registers document change listeners
 * with a 500ms debounce.
 */
export declare function initDiagnosticProvider(context: vscode.ExtensionContext): vscode.DiagnosticCollection;
/**
 * Run full analysis on a document and update diagnostics.
 * Returns the total wasted bytes (used by the status bar).
 */
export declare function analyzeDocument(document: vscode.TextDocument): number;
/**
 * Get the diagnostic collection (for use by other providers).
 */
export declare function getDiagnosticCollection(): vscode.DiagnosticCollection;
//# sourceMappingURL=diagnosticProvider.d.ts.map