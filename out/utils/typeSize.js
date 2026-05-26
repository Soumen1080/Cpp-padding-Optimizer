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
exports.getTypeSize = getTypeSize;
exports.getAlignment = getAlignment;
const vscode = __importStar(require("vscode"));
/**
 * Mapping of C++ primitive type names to their byte sizes.
 * Used for estimating struct padding and alignment.
 */
const PRIMITIVE_TYPE_SIZE_MAP = new Map([
    // 8-byte types
    ['double', 8],
    ['long double', 8],
    ['long long', 8],
    ['unsigned long long', 8],
    ['int64_t', 8],
    ['uint64_t', 8],
    // 4-byte types
    ['int', 4],
    ['unsigned int', 4],
    ['long', 4],
    ['unsigned long', 4],
    ['float', 4],
    ['int32_t', 4],
    ['uint32_t', 4],
    // 2-byte types
    ['short', 2],
    ['unsigned short', 2],
    ['int16_t', 2],
    ['uint16_t', 2],
    // 1-byte types
    ['char', 1],
    ['unsigned char', 1],
    ['signed char', 1],
    ['bool', 1],
    ['int8_t', 1],
    ['uint8_t', 1],
]);
/**
 * Returns the size in bytes for a given C++ type string.
 *
 * Resolution order:
 *  1. Pointer types (ending with '*') → assumed pointer size (default 8)
 *  2. Exact match in the primitive type map
 *  3. Multi-word match (e.g. "unsigned int") via normalized lookup
 *  4. Unknown → 0 (caller should not reorder these)
 */
function getTypeSize(typeName) {
    const config = vscode.workspace.getConfiguration('cppPadOptimizer');
    const pointerSize = config.get('assumePointerSize', 8);
    const cleaned = typeName.trim();
    // Pointer check — any type ending with * is a pointer
    if (cleaned.endsWith('*')) {
        return pointerSize;
    }
    // Reference check — references are essentially pointers internally
    if (cleaned.endsWith('&')) {
        return pointerSize;
    }
    // Direct lookup
    const direct = PRIMITIVE_TYPE_SIZE_MAP.get(cleaned);
    if (direct !== undefined) {
        return direct;
    }
    // Normalize whitespace and try again (handles "unsigned  int" etc.)
    const normalized = cleaned.replace(/\s+/g, ' ').toLowerCase();
    for (const [key, size] of PRIMITIVE_TYPE_SIZE_MAP) {
        if (key.toLowerCase() === normalized) {
            return size;
        }
    }
    // Unknown type — return 0 so the caller knows not to reorder
    return 0;
}
/**
 * Returns the alignment requirement for a given type size.
 * In most ABIs, alignment equals the type size for fundamental types.
 */
function getAlignment(typeSize) {
    if (typeSize === 0) {
        return 1; // unknown types get 1-byte alignment to be safe
    }
    return typeSize;
}
//# sourceMappingURL=typeSize.js.map