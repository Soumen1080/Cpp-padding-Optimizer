import { StructInfo } from '../types';
/**
 * Parse all struct and class definitions from a C++ document.
 *
 * Strategy:
 *  1. Scan line-by-line to find `struct` or `class` keywords with an opening brace.
 *  2. Track brace depth to find the matching closing brace.
 *  3. Within the body, identify access specifiers and member declarations.
 *  4. Skip nested struct/class/union/enum bodies.
 *
 * This approach is more robust than a single multi-line regex because
 * it handles nested braces, multi-line bodies, and incomplete code.
 */
export declare function parseStructs(documentText: string): StructInfo[];
//# sourceMappingURL=cppParser.d.ts.map