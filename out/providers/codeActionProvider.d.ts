import * as vscode from 'vscode';
/**
 * CodeActionProvider that offers a "quick fix" to reorder struct members
 * when a cpp-pad-optimize diagnostic is present on the current line.
 */
export declare class PaddingCodeActionProvider implements vscode.CodeActionProvider {
    static readonly providedCodeActionKinds: vscode.CodeActionKind[];
    provideCodeActions(document: vscode.TextDocument, range: vscode.Range | vscode.Selection, context: vscode.CodeActionContext, _token: vscode.CancellationToken): vscode.CodeAction[] | undefined;
}
//# sourceMappingURL=codeActionProvider.d.ts.map