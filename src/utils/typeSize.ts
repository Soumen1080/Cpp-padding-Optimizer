import * as vscode from 'vscode';

/**
 * Mapping of C++ primitive type names to their byte sizes.
 * Used for estimating struct padding and alignment.
 */
const PRIMITIVE_TYPE_SIZE_MAP: ReadonlyMap<string, number> = new Map([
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
export function getTypeSize(typeName: string): number {
    const config = vscode.workspace.getConfiguration('cppPadOptimizer');
    const pointerSize = config.get<number>('assumePointerSize', 8);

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
export function getAlignment(typeSize: number): number {
    if (typeSize === 0) {
        return 1; // unknown types get 1-byte alignment to be safe
    }
    return typeSize;
}
