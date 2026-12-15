export class PionError extends Error {
  type: string;
  line: number;
  column: number;
  sourceLine: string;

  constructor(
    type: string,
    message: string,
    line: number,
    column: number = 1,
    sourceLine: string = "",
  ) {
    super(`PION ${type} at ${line}:${column}: ${message}`);
    this.name = "PionError";
    this.type = type;
    this.line = line;
    this.column = column;
    this.sourceLine = sourceLine;
  }
}