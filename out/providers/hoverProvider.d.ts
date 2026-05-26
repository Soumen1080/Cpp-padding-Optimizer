import * as vscode from 'vscode';
/**
 * HoverProvider that shows a detailed padding analysis table
 * when the user hovers over a struct/class name with a warning.
 */
export declare class PaddingHoverProvider implements vscode.HoverProvider {
    provideHover(document: vscode.TextDocument, position: vscode.Position, _token: vscode.CancellationToken): vscode.Hover | undefined;
}
//# sourceMappingURL=hoverProvider.d.ts.map