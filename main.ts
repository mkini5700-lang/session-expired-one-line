import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The line is built from its three beats, each a named constant, so the
// composition is visible and checkable instead of one opaque string —
// a rewrite of the "your session has expired" notice:
// - notice: the session has expired;
// - prompt: please log in again;
// - punch: the unsaved work has already moved on — it is seeing
//   other users now.
// The joke is the breakup: the notice is not a system message, it is
// a Dear John letter from your own work. The work did not crash or
// vanish politely — it left you, and it is already with someone else.
// That is what stings: the login screen is not the problem, the
// abandonment is. The punchline lands on the final words, the setup
// never hints at it, and nothing is padded or explained.
const NOTICE_BEAT = "Your session has expired.";
const LOGIN_BEAT = "Please log in again.";
const PUNCH_BEAT =
  "Your unsaved work has already moved on \u2014 it is seeing other users now.";

// The beats join on exactly one space; the separator is a named
// constant so the composer and the validator can never drift apart
// (a beat edited to carry a trailing space would otherwise silently
// double the gap, and the validator would have to guess the join).
const BEAT_SEPARATOR = " ";

function buildLine(): string {
  return [NOTICE_BEAT, LOGIN_BEAT, PUNCH_BEAT].join(BEAT_SEPARATOR);
}

// Entry gate: /output/entry.txt must be UTF-8 text of 1 to 199
// characters, not only white space. This line is 117 chars.
const MIN_CHARS = 1;
const MAX_CHARS = 199;

const LINE = buildLine();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function validate(line: string): void {
  if (line.length < MIN_CHARS || line.length > MAX_CHARS) {
    fail(`entry is ${line.length} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (line.includes("\n") || line.includes("\r")) {
    fail("entry must be a single line");
  }
  if (line.trim().length === 0) {
    fail("entry must not be blank");
  }
  // The three beats must compose exactly: the line is nothing more
  // and nothing less than the beats joined with single spaces, in
  // order, each appearing exactly once. A startsWith check would let
  // trailing junk or a duplicated beat slip through the length gate.
  if (line !== buildLine()) {
    fail("entry is not exactly the composed beats");
  }
  // The join itself is checked, not just the result: each beat must
  // sit exactly on a separator boundary — notice at the start followed
  // by one separator, login framed by one separator on each side,
  // punch at the end preceded by one separator. This catches a beat
  // that smuggles in its own separator or a separator that drifted
  // from the single space buildLine uses. (Splitting on the separator
  // would not work here: the beats themselves contain spaces.)
  if (!line.startsWith(NOTICE_BEAT + BEAT_SEPARATOR)) {
    fail("entry notice beat is not followed by one separator");
  }
  if (
    line.indexOf(BEAT_SEPARATOR + LOGIN_BEAT + BEAT_SEPARATOR) !==
    NOTICE_BEAT.length
  ) {
    fail("entry login beat is not framed by one separator each side");
  }
  if (!line.endsWith(BEAT_SEPARATOR + PUNCH_BEAT)) {
    fail("entry punch beat is not preceded by one separator");
  }
  const noticeAt = line.indexOf(NOTICE_BEAT);
  const loginAt = line.indexOf(LOGIN_BEAT);
  const punchAt = line.indexOf(PUNCH_BEAT);
  if (
    noticeAt !== 0 ||
    loginAt <= noticeAt + NOTICE_BEAT.length ||
    punchAt <= loginAt + LOGIN_BEAT.length
  ) {
    fail("entry beats are out of order");
  }
  if (line.indexOf(NOTICE_BEAT, noticeAt + 1) !== -1) {
    fail("entry repeats the notice beat");
  }
  if (line.indexOf(LOGIN_BEAT, loginAt + 1) !== -1) {
    fail("entry repeats the login beat");
  }
  if (line.indexOf(PUNCH_BEAT, punchAt + 1) !== -1) {
    fail("entry repeats the punch beat");
  }
  if (!line.endsWith(".")) {
    fail("entry must end with a period");
  }
  if (line.includes("  ")) {
    fail("entry contains a double space");
  }
  if (!line.includes("session")) {
    fail("entry must hold the concrete anchor: the expired session");
  }
  if (!line.includes("log in")) {
    fail("entry must hold the concrete anchor: the login prompt");
  }
  if (!line.includes("unsaved work")) {
    fail("entry must hold the concrete anchor: the lost unsaved work");
  }
}

function main(): void {
  validate(LINE);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, LINE, "utf8");
  const written = readFileSync(target, "utf8");
  if (written !== LINE) {
    fail("read-back mismatch: entry.txt does not hold the line");
  }
  console.log(`wrote ${LINE.length} chars to ${target}`);
}

main();
