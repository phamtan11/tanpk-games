/** The little of Node's `process` that the batch script and the random tests read. */
declare const process: {
  readonly argv: readonly string[];
  readonly env: Readonly<Record<string, string | undefined>>;
  exitCode?: number;
};
