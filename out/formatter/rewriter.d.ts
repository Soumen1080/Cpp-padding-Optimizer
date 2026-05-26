import * as vscode from 'vscode';
import { StructInfo, MemberInfo } from '../types';
/**
 * Build a WorkspaceEdit that rewrites the member declarations inside a struct
 * to the optimized order, respecting access-specifier section boundaries.
 *
 * Rules:
 *  - Only replace member declaration lines inside the struct body
 *  - Preserve indentation of each line
 *  - Preserve access specifiers in their original positions
 *  - Preserve comments and blank lines between sections
 *  - Do NOT touch the struct name line or closing brace
 */
export declare function rewriteStruct(document: vscode.TextDocument, structInfo: StructInfo, optimizedOrder: MemberInfo[]): vscode.WorkspaceEdit;
//# sourceMappingURL=rewriter.d.ts.map