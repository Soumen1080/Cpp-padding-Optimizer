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
exports.PaddingHoverProvider = void 0;
const vscode = __importStar(require("vscode"));
const diagnosticProvider_1 = require("./diagnosticProvider");
/**
 * HoverProvider that shows a detailed padding analysis table
 * when the user hovers over a struct/class name with a warning.
 */
class PaddingHoverProvider {
    provideHover(document, position, _token) {
        try {
            const line = document.lineAt(position.line).text;
            // Check if we're hovering over a struct/class name
            for (const [name, cached] of diagnosticProvider_1.analysisCache) {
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
        }
        catch {
            // Fail silently
        }
        return undefined;
    }
}
exports.PaddingHoverProvider = PaddingHoverProvider;
/**
 * Build a Markdown hover with a detailed padding table.
 */
function buildHover(structName, analysis) {
    const { paddingDetails, currentSize, optimizedSize, savedBytes } = analysis;
    const lines = [];
    lines.push(`### 📐 Padding Analysis: \`${structName}\``);
    lines.push('');
    lines.push('| Member | Type | Size | Padding Before |');
    lines.push('|--------|------|------|----------------|');
    for (const detail of paddingDetails) {
        const paddingStr = detail.paddingBefore > 0
            ? `⚠️ ${detail.paddingBefore}`
            : '0';
        lines.push(`| \`${detail.member.varName}\` | \`${detail.member.typeName}\` | ${detail.member.typeSize} | ${paddingStr} |`);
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
//# sourceMappingURL=hoverProvider.js.map