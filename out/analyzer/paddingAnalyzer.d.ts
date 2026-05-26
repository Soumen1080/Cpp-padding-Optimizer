import { MemberInfo, AnalysisResult } from '../types';
/**
 * Analyze struct member layout to determine padding waste and suggest an optimized order.
 *
 * Padding rules (simplified, matching typical 64-bit ABI):
 *  - Each member of size S must be aligned to S bytes
 *  - If current offset % S !== 0, insert (S - offset % S) padding bytes
 *  - After all members, the total size is rounded up to the alignment of the largest member
 */
export declare function analyzeStruct(members: MemberInfo[]): AnalysisResult;
/**
 * Check if optimization is worthwhile for a set of members.
 * Returns false if:
 *  - Fewer than 2 members
 *  - All members have the same size (no reordering possible)
 */
export declare function isOptimizationWorthwhile(members: MemberInfo[]): boolean;
//# sourceMappingURL=paddingAnalyzer.d.ts.map