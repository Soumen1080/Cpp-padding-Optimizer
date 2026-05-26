import { MemberInfo, AnalysisResult, PaddingDetail } from '../types';
import { getAlignment } from '../utils/typeSize';

/**
 * Analyze struct member layout to determine padding waste and suggest an optimized order.
 *
 * Padding rules (simplified, matching typical 64-bit ABI):
 *  - Each member of size S must be aligned to S bytes
 *  - If current offset % S !== 0, insert (S - offset % S) padding bytes
 *  - After all members, the total size is rounded up to the alignment of the largest member
 */
export function analyzeStruct(members: MemberInfo[]): AnalysisResult {
    // Calculate current layout size and padding details
    const currentDetails = calculateLayout(members);
    const currentSize = currentDetails.totalSize;

    // Build optimized order: stable sort by typeSize descending, unknown (size=0) stay in place
    const optimizedOrder = buildOptimizedOrder(members);
    const optimizedDetails = calculateLayout(optimizedOrder);
    const optimizedSize = optimizedDetails.totalSize;

    const savedBytes = currentSize - optimizedSize;

    return {
        currentSize,
        optimizedSize,
        savedBytes: Math.max(0, savedBytes),
        optimizedOrder,
        paddingDetails: currentDetails.details,
    };
}

/**
 * Calculate the total struct size and per-member padding for a given member order.
 */
function calculateLayout(members: MemberInfo[]): { totalSize: number; details: PaddingDetail[] } {
    if (members.length === 0) {
        return { totalSize: 0, details: [] };
    }

    let offset = 0;
    let maxAlignment = 1;
    const details: PaddingDetail[] = [];

    for (const member of members) {
        const size = member.typeSize;
        if (size === 0) {
            // Unknown type — assume 1-byte, no alignment requirement
            details.push({ member, paddingBefore: 0, offsetAfter: offset + 1 });
            offset += 1;
            continue;
        }

        const alignment = getAlignment(size);
        maxAlignment = Math.max(maxAlignment, alignment);

        // Calculate padding needed for alignment
        let padding = 0;
        if (offset % alignment !== 0) {
            padding = alignment - (offset % alignment);
        }

        offset += padding;
        details.push({ member, paddingBefore: padding, offsetAfter: offset + size });
        offset += size;
    }

    // Round up total size to alignment of largest member (struct alignment)
    if (offset % maxAlignment !== 0) {
        offset += maxAlignment - (offset % maxAlignment);
    }

    return { totalSize: offset, details };
}

/**
 * Build an optimized member order by sorting members with known types (size > 0)
 * by descending type size, using a stable sort. Members with unknown types (size === 0)
 * remain in their original positions.
 */
function buildOptimizedOrder(members: MemberInfo[]): MemberInfo[] {
    // Separate known and unknown members
    const unknownPositions: Map<number, MemberInfo> = new Map();
    const knownMembers: MemberInfo[] = [];

    members.forEach((member, index) => {
        if (member.typeSize === 0) {
            unknownPositions.set(index, member);
        } else {
            knownMembers.push(member);
        }
    });

    // Stable sort known members by typeSize descending
    knownMembers.sort((a, b) => b.typeSize - a.typeSize);

    // Reconstruct the array: insert unknown members back at their original indices
    const result: MemberInfo[] = [];
    let knownIdx = 0;

    for (let i = 0; i < members.length; i++) {
        if (unknownPositions.has(i)) {
            result.push(unknownPositions.get(i)!);
        } else {
            result.push(knownMembers[knownIdx++]);
        }
    }

    return result;
}

/**
 * Check if optimization is worthwhile for a set of members.
 * Returns false if:
 *  - Fewer than 2 members
 *  - All members have the same size (no reordering possible)
 */
export function isOptimizationWorthwhile(members: MemberInfo[]): boolean {
    const known = members.filter(m => m.typeSize > 0);
    if (known.length < 2) {
        return false;
    }

    const firstSize = known[0].typeSize;
    if (known.every(m => m.typeSize === firstSize)) {
        return false; // All same size — no savings possible
    }

    return true;
}
