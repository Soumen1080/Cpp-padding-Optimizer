import * as vscode from 'vscode';
import { analysisCache } from './diagnosticProvider';
import { rewriteStruct } from '../formatter/rewriter';

/**
 * CodeActionProvider that offers a "quick fix" to reorder struct members
 * when a cpp-pad-optimize diagnostic is present on the current line.
 */
export class PaddingCodeActionProvider implements vscode.CodeActionProvider {
    public static readonly providedCodeActionKinds = [
        vscode.CodeActionKind.QuickFix,
    ];

    provideCodeActions(
        document: vscode.TextDocument,
        range: vscode.Range | vscode.Selection,
        context: vscode.CodeActionContext,
        _token: vscode.CancellationToken
    ): vscode.CodeAction[] | undefined {
        const actions: vscode.CodeAction[] = [];

        try {
            // Find cpp-pad-optimize diagnostics in the context
            const paddingDiagnostics = context.diagnostics.filter(
                (d) => d.code === 'cpp-pad-optimize'
            );

            for (const diagnostic of paddingDiagnostics) {
                // Find the matching cached analysis
                for (const [name, cached] of analysisCache) {
                    if (cached.struct.startLine === diagnostic.range.start.line) {
                        const title = `⚡ Optimize struct member order (save ${cached.analysis.savedBytes} byte${cached.analysis.savedBytes !== 1 ? 's' : ''})`;
                        const action = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
                        action.diagnostics = [diagnostic];
                        action.isPreferred = true;

                        // Build the workspace edit
                        action.edit = rewriteStruct(document, cached.struct, cached.analysis.optimizedOrder);

                        actions.push(action);
                        break;
                    }
                }
            }
        } catch {
            // Fail silently
        }

        return actions;
    }
}
