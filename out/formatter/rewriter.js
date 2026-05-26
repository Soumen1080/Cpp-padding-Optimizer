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
exports.rewriteStruct = rewriteStruct;
const vscode = __importStar(require("vscode"));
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
function rewriteStruct(document, structInfo, optimizedOrder) {
    const edit = new vscode.WorkspaceEdit();
    try {
        if (structInfo.sections.length === 0) {
            // Fallback: simple member-only rewrite
            rewriteSimple(document, structInfo, optimizedOrder, edit);
        }
        else {
            // Section-aware rewrite
            rewriteSectioned(document, structInfo, optimizedOrder, edit);
        }
    }
    catch {
        // Fail silently — return empty edit
    }
    return edit;
}
/**
 * Simple rewrite for structs without access specifier sections.
 * Replaces each member line with the corresponding line from the optimized order,
 * preserving the original indentation.
 */
function rewriteSimple(document, structInfo, optimizedOrder, edit) {
    const originalMembers = structInfo.members;
    // Map each original member to its optimized replacement
    for (let i = 0; i < originalMembers.length && i < optimizedOrder.length; i++) {
        const original = originalMembers[i];
        const optimized = optimizedOrder[i];
        // Skip if same member (no change needed)
        if (original.line === optimized.line && original.varName === optimized.varName) {
            continue;
        }
        // Get the indentation of the original line
        const originalLineText = document.lineAt(original.line).text;
        const indentation = originalLineText.match(/^(\s*)/)?.[1] || '';
        // Get the content of the optimized member, with the original's indentation
        const optimizedContent = optimized.originalText.trim();
        const newLineText = indentation + optimizedContent;
        const range = new vscode.Range(original.line, 0, original.line, originalLineText.length);
        edit.replace(document.uri, range, newLineText);
    }
}
/**
 * Section-aware rewrite that respects access specifier boundaries.
 * Only reorders members within each access section independently.
 */
function rewriteSectioned(document, structInfo, _optimizedOrder, edit) {
    // We need to sort each section's members independently
    for (const section of structInfo.sections) {
        if (section.members.length < 2) {
            continue;
        }
        // Sort members within this section by typeSize descending (stable)
        // Keep unknown-type members in place
        const sortedMembers = sortSectionMembers(section.members);
        // Check if the order actually changed
        let changed = false;
        for (let i = 0; i < section.members.length; i++) {
            if (section.members[i].varName !== sortedMembers[i].varName) {
                changed = true;
                break;
            }
        }
        if (!changed) {
            continue;
        }
        // Replace each member line with the corresponding sorted member
        for (let i = 0; i < section.members.length; i++) {
            const original = section.members[i];
            const replacement = sortedMembers[i];
            if (original.varName === replacement.varName) {
                continue; // Same member, no edit needed
            }
            const originalLineText = document.lineAt(original.line).text;
            const indentation = originalLineText.match(/^(\s*)/)?.[1] || '';
            const newContent = indentation + replacement.originalText.trim();
            const range = new vscode.Range(original.line, 0, original.line, originalLineText.length);
            edit.replace(document.uri, range, newContent);
        }
    }
}
/**
 * Sort members within a section by typeSize descending.
 * Members with typeSize === 0 (unknown) stay in their original positions.
 */
function sortSectionMembers(members) {
    const unknownPositions = new Map();
    const knownMembers = [];
    members.forEach((member, index) => {
        if (member.typeSize === 0) {
            unknownPositions.set(index, member);
        }
        else {
            knownMembers.push(member);
        }
    });
    // Stable sort descending by typeSize
    knownMembers.sort((a, b) => b.typeSize - a.typeSize);
    // Reconstruct
    const result = [];
    let knownIdx = 0;
    for (let i = 0; i < members.length; i++) {
        if (unknownPositions.has(i)) {
            result.push(unknownPositions.get(i));
        }
        else {
            result.push(knownMembers[knownIdx++]);
        }
    }
    return result;
}
//# sourceMappingURL=rewriter.js.map