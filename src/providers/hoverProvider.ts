import * as vscode from 'vscode';
import { analysisCache } from './diagnosticProvider';
import { AnalysisResult, StructInfo } from '../types';

/**
 * HoverProvider that shows a detailed padding analysis table
 * when the user hovers over a struct/class name with a warning.
 */
export class PaddingHoverProvider implements vscode.HoverProvider {
    provideHover(
        document: vscode.TextDocument,
        position: vscode.Position,
        _token: vscode.CancellationToken
    ): vscode.Hover | undefined {
        try {
            const line = document.lineAt(position.line).text;

            // Check if we're hovering over a struct/class name
            for (const [name, cached] of analysisCache) {
                if (cached.struct.startLine !== position.line) {
                    continue;
                }

                // Make sure cursor is on or near the struct name
                const nameIndex = line.indexOf(name);
                if (nameIndex < 0) {
                    continue;
                }
                if (position.character < nameIndex || position.character > nameIndex + name.length) {
                    continue;
                }

                // Only show hover if there are savings
                if (cached.analysis.savedBytes <= 0) {
                    continue;
                }

                return buildHover(name, cached.analysis);
            }
        } catch {
            // Fail silently
        }

        return undefined;
    }
}

/**
 * Build a Markdown hover with a detailed padding table.
 */
function buildHover(
    structName: string,
    analysis: AnalysisResult
): vscode.Hover {
    const { paddingDetails, currentSize, optimizedSize, savedBytes } = analysis;

    const lines: string[] = [];

    lines.push(`### 📐 Padding Analysis: \`${structName}\``);
    lines.push('');
    lines.push('| Member | Type | Size | Padding Before |');
    lines.push('|--------|------|------|----------------|');

    for (const detail of paddingDetails) {
        const paddingStr = detail.paddingBefore > 0
            ? `⚠️ ${detail.paddingBefore}`
            : '0';
        lines.push(
            `| \`${detail.member.varName}\` | \`${detail.member.typeName}\` | ${detail.member.typeSize} | ${paddingStr} |`
        );
    }

    lines.push('');
    lines.push(`**Current size:** ${currentSize} bytes`);
    lines.push('');
    lines.push(`**Optimized size:** ${optimizedSize} bytes`);
    lines.push('');
    lines.push(`**Savings:** 🎯 ${savedBytes} bytes`);

    const markdown = new vscode.MarkdownString(lines.join('\n'));
    markdown.isTrusted = true;
    markdown.supportHtml = true;

    return new vscode.Hover(markdown);
}
