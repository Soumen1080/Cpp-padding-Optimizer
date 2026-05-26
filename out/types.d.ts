/**
 * Shared type interfaces for the C++ Padding Optimizer.
 */
/** Information about a single member variable in a struct/class. */
export interface MemberInfo {
    /** 0-based line number in the document */
    line: number;
    /** The resolved C++ type name (e.g. "int", "double", "char*") */
    typeName: string;
    /** The variable name */
    varName: string;
    /** The full original line text, preserved exactly */
    originalText: string;
    /** Size of the type in bytes (0 = unknown) */
    typeSize: number;
}
/** An access-specifier section within a struct/class body. */
export interface AccessSection {
    /** The specifier keyword: "public", "private", "protected", or "" for default */
    specifier: string;
    /** The original line text of the access specifier (empty for implicit default) */
    specifierLine: string;
    /** 0-based line number of the specifier (-1 for implicit default) */
    specifierLineNumber: number;
    /** Members within this access section */
    members: MemberInfo[];
    /** Non-member lines (comments, blank lines) associated with this section, in order */
    otherLines: {
        line: number;
        text: string;
    }[];
}
/** Parsed struct/class information. */
export interface StructInfo {
    /** The struct or class name */
    name: string;
    /** 0-based line number of the struct/class keyword line */
    startLine: number;
    /** 0-based line number of the closing brace */
    endLine: number;
    /** 0-based line number of the opening brace */
    openBraceLine: number;
    /** All members across all access sections */
    members: MemberInfo[];
    /** Members grouped by access-specifier section */
    sections: AccessSection[];
}
/** Result of padding analysis. */
export interface AnalysisResult {
    /** Estimated size with current member layout */
    currentSize: number;
    /** Estimated size after optimal reordering */
    optimizedSize: number;
    /** Bytes saved by reordering */
    savedBytes: number;
    /** Members in their optimized order */
    optimizedOrder: MemberInfo[];
    /** Per-member padding info for hover display */
    paddingDetails: PaddingDetail[];
}
/** Padding detail for a single member (used in hover info). */
export interface PaddingDetail {
    member: MemberInfo;
    paddingBefore: number;
    offsetAfter: number;
}
//# sourceMappingURL=types.d.ts.map