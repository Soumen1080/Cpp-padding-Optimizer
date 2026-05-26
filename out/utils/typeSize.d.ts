/**
 * Returns the size in bytes for a given C++ type string.
 *
 * Resolution order:
 *  1. Pointer types (ending with '*') → assumed pointer size (default 8)
 *  2. Exact match in the primitive type map
 *  3. Multi-word match (e.g. "unsigned int") via normalized lookup
 *  4. Unknown → 0 (caller should not reorder these)
 */
export declare function getTypeSize(typeName: string): number;
/**
 * Returns the alignment requirement for a given type size.
 * In most ABIs, alignment equals the type size for fundamental types.
 */
export declare function getAlignment(typeSize: number): number;
//# sourceMappingURL=typeSize.d.ts.map