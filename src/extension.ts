import * as vscode from 'vscode';
import { initDiagnosticProvider, analyzeDocument, analysisCache } from './providers/diagnosticProvider';
import { PaddingCodeActionProvider } from './providers/codeActionProvider';
import { PaddingHoverProvider } from './providers/hoverProvider';
import { rewriteStruct } from './formatter/rewriter';
import { parseStructs } from './parser/cppParser';
import { analyzeStruct, isOptimizationWorthwhile } from './analyzer/paddingAnalyzer';
import { showPaddingReport } from './webview/reportView';

let statusBarItem: vscode.StatusBarItem;

/**
 * Extension activation — called when VS Code loads a C++ file.
 */
export function activate(context: vscode.ExtensionContext): void {
    console.log('cpp-pad-optimizer: activating...');

    // ─── Diagnostic Provider ─────────────────────────────────────────
    const diagnosticCollection = initDiagnosticProvider(context);

    // ─── Code Action Provider (QuickFix / Lightbulb) ─────────────────
    const codeActionProvider = vscode.languages.registerCodeActionsProvider(
        { language: 'cpp', scheme: 'file' },
        new PaddingCodeActionProvider(),
        { providedCodeActionKinds: PaddingCodeActionProvider.providedCodeActionKinds }
    );
    context.subscriptions.push(codeActionProvider);

    // ─── Hover Provider ──────────────────────────────────────────────
    const hoverProvider = vscode.languages.registerHoverProvider(
        { language: 'cpp', scheme: 'file' },
        new PaddingHoverProvider()
    );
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
        for (const [, cached] of analysisCache) {
            totalWasted += cached.analysis.savedBytes;
        }

        if (totalWasted > 0) {
            statusBarItem.text = `$(warning) ${totalWasted}B padding waste`;
            statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
        } else {
            statusBarItem.text = `$(check) No padding waste`;
            statusBarItem.backgroundColor = undefined;
        }
        statusBarItem.show();
    };

    // Listen for document changes to update status bar
    context.subscriptions.push(
        vscode.workspace.onDidChangeTextDocument(() => {
            // Small delay to let diagnostics update first
            setTimeout(updateStatusBar, 600);
        })
    );
    context.subscriptions.push(
        vscode.window.onDidChangeActiveTextEditor(() => {
            setTimeout(updateStatusBar, 100);
        })
    );

    // ─── Command: Optimize All Structs in File ───────────────────────
    const optimizeFileCmd = vscode.commands.registerCommand(
        'cpp-pad-optimizer.optimizeFile',
        async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor || editor.document.languageId !== 'cpp') {
                vscode.window.showWarningMessage('No active C++ file found.');
                return;
            }

            try {
                const document = editor.document;
                const structs = parseStructs(document.getText());
                let totalEdits = 0;
                let totalSaved = 0;

                // Collect all edits first, then apply as a single WorkspaceEdit
                const combinedEdit = new vscode.WorkspaceEdit();

                for (const structInfo of structs) {
                    if (!isOptimizationWorthwhile(structInfo.members)) {
                        continue;
                    }

                    const analysis = analyzeStruct(structInfo.members);
                    if (analysis.savedBytes <= 0) {
                        continue;
                    }

                    const structEdit = rewriteStruct(document, structInfo, analysis.optimizedOrder);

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
                    vscode.window.showInformationMessage(
                        `⚡ Optimized ${totalEdits} struct${totalEdits !== 1 ? 's' : ''}, saving ~${totalSaved} bytes total!`
                    );
                } else {
                    vscode.window.showErrorMessage('Failed to apply optimizations.');
                }
            } catch (error) {
                vscode.window.showErrorMessage(`Error optimizing structs: ${error}`);
            }
        }
    );
    context.subscriptions.push(optimizeFileCmd);

    // ─── Command: Show Padding Report ────────────────────────────────
    const showReportCmd = vscode.commands.registerCommand(
        'cpp-pad-optimizer.showReport',
        () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor || editor.document.languageId !== 'cpp') {
                vscode.window.showWarningMessage('Open a C++ file first to see the padding report.');
                return;
            }

            // Ensure analysis is up to date
            analyzeDocument(editor.document);
            showPaddingReport(context);
        }
    );
    context.subscriptions.push(showReportCmd);

    // Initial update
    setTimeout(updateStatusBar, 500);

    console.log('cpp-pad-optimizer: activated successfully!');
}

/**
 * Extension deactivation.
 */
export function deactivate(): void {
    analysisCache.clear();
}
