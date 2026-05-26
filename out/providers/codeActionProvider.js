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
exports.PaddingCodeActionProvider = void 0;
const vscode = __importStar(require("vscode"));
const diagnosticProvider_1 = require("./diagnosticProvider");
const rewriter_1 = require("../formatter/rewriter");
/**
 * CodeActionProvider that offers a "quick fix" to reorder struct members
 * when a cpp-pad-optimize diagnostic is present on the current line.
 */
class PaddingCodeActionProvider {
    provideCodeActions(document, range, context, _token) {
        const actions = [];
        try {
            // Find cpp-pad-optimize diagnostics in the context
            const paddingDiagnostics = context.diagnostics.filter((d) => d.code === 'cpp-pad-optimize');
            for (const diagnostic of paddingDiagnostics) {
                // Find the matching cached analysis
                for (const [name, cached] of diagnosticProvider_1.analysisCache) {
                    if (cached.struct.startLine === diagnostic.range.start.line) {
                        const title = `⚡ Optimize struct member order (save ${cached.analysis.savedBytes} byte${cached.analysis.savedBytes !== 1 ? 's' : ''})`;
                        const action = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
                        action.diagnostics = [diagnostic];
                        action.isPreferred = true;
                        // Build the workspace edit
                        action.edit = (0, rewriter_1.rewriteStruct)(document, cached.struct, cached.analysis.optimizedOrder);
                        actions.push(action);
                        break;
                    }
                }
            }
        }
        catch {
            // Fail silently
        }
        return actions;
    }
}
exports.PaddingCodeActionProvider = PaddingCodeActionProvider;
PaddingCodeActionProvider.providedCodeActionKinds = [
    vscode.CodeActionKind.QuickFix,
];
//# sourceMappingURL=codeActionProvider.js.map