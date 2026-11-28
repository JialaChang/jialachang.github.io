// A handscroll is written without punctuation, so each clause becomes its own column.
const CLAUSE_BREAK = /[，。、；：？！]/;

export function toColumns(lines: readonly string[]): string[] {
  return lines.flatMap((line) =>
    line
      .split(CLAUSE_BREAK)
      .map((clause) => clause.trim())
      .filter(Boolean),
  );
}
