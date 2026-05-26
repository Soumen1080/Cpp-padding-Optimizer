import { getTypeSize } from '../utils/typeSize';
import { StructInfo, MemberInfo, AccessSection } from '../types';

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
export function parseStructs(documentText: string): StructInfo[] {
    const results: StructInfo[] = [];
    const lines = documentText.split('\n');

    try {
        let i = 0;
        while (i < lines.length) {
            const structMatch = matchStructOrClassStart(lines[i]);
            if (structMatch) {
                const parsed = parseOneStruct(lines, i, structMatch.name, structMatch.keyword);
                if (parsed) {
                    results.push(parsed);
                    i = parsed.endLine + 1;
                    continue;
                }
            }
            i++;
        }
    } catch {
        // Fail silently on malformed code — the user may be actively typing
    }

    return results;
}

/**
 * Check if a line starts a struct or class definition.
 * Returns the name and keyword, or null if no match.
 */
function matchStructOrClassStart(line: string): { name: string; keyword: string } | null {
    // Match patterns like:
    //   struct Foo {
    //   struct Foo
    //   class Bar : public Base {
    //   struct __attribute__((packed)) Baz {
    const pattern = /^\s*(?:typedef\s+)?(struct|class)\s+(?:__attribute__\s*\(\([^)]*\)\)\s*)?(\w+)/;
    const match = line.match(pattern);
    if (match) {
        return { keyword: match[1], name: match[2] };
    }
    return null;
}

/**
 * Parse a single struct/class starting at the given line index.
 * Returns null if the struct body can't be fully parsed (e.g., no closing brace found).
 */
function parseOneStruct(
    lines: string[],
    startLineIdx: number,
    name: string,
    keyword: string
): StructInfo | null {
    // Find the opening brace
    let openBraceLine = -1;
    let braceDepth = 0;
    let searchLine = startLineIdx;

    // The opening brace might be on the same line or a subsequent line
    while (searchLine < lines.length) {
        const line = lines[searchLine];
        for (const ch of line) {
            if (ch === '{') {
                if (braceDepth === 0) {
                    openBraceLine = searchLine;
                }
                braceDepth++;
            } else if (ch === '}') {
                braceDepth--;
                if (braceDepth === 0 && openBraceLine >= 0) {
                    // Found the complete struct body
                    const endLine = searchLine;
                    const { members, sections } = parseStructBody(lines, openBraceLine, endLine);
                    return {
                        name,
                        startLine: startLineIdx,
                        endLine,
                        openBraceLine,
                        members,
                        sections,
                    };
                }
            }
        }
        searchLine++;

        // Safety: don't scan more than 500 lines for a single struct
        if (searchLine - startLineIdx > 500) {
            return null;
        }
    }

    return null; // No closing brace found (incomplete code)
}

/**
 * Parse the body of a struct/class between the opening and closing brace lines.
 * Identifies access specifiers and member declarations.
 */
function parseStructBody(
    lines: string[],
    openBraceLine: number,
    endLine: number
): { members: MemberInfo[]; sections: AccessSection[] } {
    const allMembers: MemberInfo[] = [];
    const sections: AccessSection[] = [];

    // Start with a default section (implicit public for struct, private for class)
    let currentSection: AccessSection = {
        specifier: '',
        specifierLine: '',
        specifierLineNumber: -1,
        members: [],
        otherLines: [],
    };

    let nestedDepth = 0; // Track nested struct/class/union/enum bodies

    for (let i = openBraceLine + 1; i < endLine; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // Skip empty lines but preserve them
        if (trimmed === '') {
            currentSection.otherLines.push({ line: i, text: line });
            continue;
        }

        // Track nested braces (skip inner struct/class/union/enum bodies)
        const openBraces = (line.match(/{/g) || []).length;
        const closeBraces = (line.match(/}/g) || []).length;

        if (nestedDepth > 0) {
            nestedDepth += openBraces - closeBraces;
            currentSection.otherLines.push({ line: i, text: line });
            continue;
        }

        // Check for nested struct/class/union/enum start
        if (/^\s*(?:struct|class|union|enum)\s+/.test(trimmed) && openBraces > 0) {
            nestedDepth += openBraces - closeBraces;
            currentSection.otherLines.push({ line: i, text: line });
            continue;
        }

        // Check for access specifier
        const accessMatch = trimmed.match(/^(public|private|protected)\s*:/);
        if (accessMatch) {
            // Save current section if it has any content
            if (currentSection.members.length > 0 || currentSection.otherLines.length > 0 || currentSection.specifierLineNumber >= 0) {
                sections.push(currentSection);
            }
            currentSection = {
                specifier: accessMatch[1],
                specifierLine: line,
                specifierLineNumber: i,
                members: [],
                otherLines: [],
            };
            continue;
        }

        // Skip lines that are pure comments
        if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
            currentSection.otherLines.push({ line: i, text: line });
            continue;
        }

        // Skip method declarations/definitions, constructors, destructors, friend, using, typedef, static_assert
        if (isNonMemberLine(trimmed)) {
            currentSection.otherLines.push({ line: i, text: line });
            continue;
        }

        // Try to parse as a member declaration
        const member = parseMemberLine(line, i);
        if (member) {
            currentSection.members.push(member);
            allMembers.push(member);
        } else {
            currentSection.otherLines.push({ line: i, text: line });
        }
    }

    // Push the last section
    if (currentSection.members.length > 0 || currentSection.otherLines.length > 0 || currentSection.specifierLineNumber >= 0) {
        sections.push(currentSection);
    }

    return { members: allMembers, sections };
}

/**
 * Determine if a line is definitely NOT a member variable declaration.
 */
function isNonMemberLine(trimmed: string): boolean {
    // Method declarations/definitions (has parentheses)
    if (/\(/.test(trimmed) && !/\[/.test(trimmed)) {
        return true;
    }
    // Constructor/destructor patterns
    if (/^~?\w+\s*\(/.test(trimmed)) {
        return true;
    }
    // friend declarations
    if (trimmed.startsWith('friend ')) {
        return true;
    }
    // using declarations
    if (trimmed.startsWith('using ')) {
        return true;
    }
    // typedef
    if (trimmed.startsWith('typedef ')) {
        return true;
    }
    // static_assert
    if (trimmed.startsWith('static_assert')) {
        return true;
    }
    // preprocessor directives
    if (trimmed.startsWith('#')) {
        return true;
    }
    // template declarations
    if (trimmed.startsWith('template')) {
        return true;
    }
    return false;
}

/**
 * Try to parse a single line as a member variable declaration.
 *
 * Matches patterns like:
 *   int x;
 *   unsigned long long count;
 *   double* ptr;
 *   int arr[10];
 *   const int value;
 *   static int s_count; (skipped — static members don't affect layout)
 *   char name; // inline comment preserved
 */
function parseMemberLine(line: string, lineNumber: number): MemberInfo | null {
    const trimmed = line.trim();

    // Skip static members — they don't affect struct layout
    if (/^\s*static\s+/.test(trimmed)) {
        return null;
    }

    // Remove inline comments for parsing, but preserve original text
    const withoutComment = trimmed.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//, '').trim();

    // Remove trailing semicolon
    const withoutSemicolon = withoutComment.replace(/;\s*$/, '').trim();
    if (withoutSemicolon === withoutComment) {
        // No semicolon found — not a declaration
        return null;
    }

    // Try to extract type and variable name
    // Handle: const/volatile qualifiers, multi-word types, pointers, references, arrays
    const memberPattern = /^(?:(?:const|volatile|mutable|constexpr)\s+)?((unsigned\s+long\s+long|signed\s+long\s+long|unsigned\s+long|unsigned\s+short|unsigned\s+int|unsigned\s+char|signed\s+char|long\s+long|long\s+double|\w[\w:<>]*)\s*[*&]*)\s+(\w+)(\s*\[[\w\d]*\])?\s*(?:=\s*[^;]*)?$/;

    const match = withoutSemicolon.match(memberPattern);
    if (!match) {
        return null;
    }

    let typeName = match[1].trim();
    const varName = match[3];
    const arrayPart = match[4]; // e.g., "[10]"

    // For arrays, the type for size purposes is the base type (array doesn't change alignment)
    // But we keep the display type as-is
    let lookupType = typeName;
    if (arrayPart) {
        // Strip pointer/reference suffix for the lookup if array
        lookupType = typeName.replace(/[*&]+\s*$/, '').trim();
    } else {
        lookupType = typeName;
    }

    // Remove const/volatile for size lookup
    lookupType = lookupType.replace(/\b(const|volatile|mutable|constexpr)\b/g, '').trim();

    const typeSize = getTypeSize(lookupType);

    return {
        line: lineNumber,
        typeName,
        varName,
        originalText: line,
        typeSize,
    };
}
