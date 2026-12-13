import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SKIP_DIRS = new Set(['.git', 'node_modules', '.cache', 'reports']);
const SOURCE_EXTENSIONS = new Set(['.js', '.mjs', '.css', '.html']);
const REGEX_PREFIX_KEYWORDS = new Set([
  'await', 'case', 'catch', 'delete', 'do', 'else', 'extends', 'in', 'instanceof',
  'new', 'of', 'return', 'throw', 'typeof', 'void', 'yield', 'if', 'while', 'for',
  'with', 'switch', 'default', 'export', 'import'
]);

function javascriptCommentRanges(source) {
  const ranges = [];
  const scanCode = (start, templateExpression = false) => {
    let index = start;
    let braceDepth = templateExpression ? 1 : 0;
    let canStartRegex = true;
    while (index < source.length) {
      const character = source[index];
      const next = source[index + 1];
      if (character === '"' || character === "'") {
        const quote = character;
        index++;
        while (index < source.length) {
          if (source[index] === '\\') index += 2;
          else if (source[index++] === quote) break;
        }
        canStartRegex = false;
        continue;
      }
      if (character === '`') {
        index++;
        while (index < source.length) {
          if (source[index] === '\\') { index += 2; continue; }
          if (source[index] === '`') { index++; break; }
          if (source[index] === '$' && source[index + 1] === '{') {
            index = scanCode(index + 2, true);
            continue;
          }
          index++;
        }
        canStartRegex = false;
        continue;
      }
      if (character === '/' && next === '/') {
        const begin = index;
        index += 2;
        while (index < source.length && source[index] !== '\n' && source[index] !== '\r') index++;
        ranges.push({ start: begin, end: index, kind: 'line' });
        continue;
      }
      if (character === '/' && next === '*') {
        const begin = index;
        index += 2;
        while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) index++;
        index = Math.min(source.length, index + 2);
        ranges.push({ start: begin, end: index, kind: 'block' });
        continue;
      }
      if (character === '/' && canStartRegex) {
        index++;
        let inCharacterClass = false;
        while (index < source.length) {
          const item = source[index++];
          if (item === '\\') { index++; continue; }
          if (item === '[') inCharacterClass = true;
          else if (item === ']') inCharacterClass = false;
          else if (item === '/' && !inCharacterClass) break;
          else if (item === '\n' || item === '\r') break;
        }
        while (/[a-z]/i.test(source[index] || '')) index++;
        canStartRegex = false;
        continue;
      }
      if (character === '{' && templateExpression) {
        braceDepth++;
        index++;
        canStartRegex = true;
        continue;
      }
      if (character === '}' && templateExpression) {
        braceDepth--;
        index++;
        if (braceDepth === 0) return index;
        canStartRegex = false;
        continue;
      }
      if (/[A-Za-z_$]/.test(character)) {
        const begin = index++;
        while (/[A-Za-z0-9_$]/.test(source[index] || '')) index++;
        canStartRegex = REGEX_PREFIX_KEYWORDS.has(source.slice(begin, index));
        continue;
      }
      if (/[0-9]/.test(character)) {
        index++;
        while (/[A-Za-z0-9_.]/.test(source[index] || '')) index++;
        canStartRegex = false;
        continue;
      }
      if (character === '+' && next === '+' || character === '-' && next === '-') {
        index += 2;
        canStartRegex = false;
        continue;
      }
      if (character === ')' || character === ']' || character === '.') canStartRegex = false;
      else if (/\s/.test(character)) { index++; continue; }
      else canStartRegex = true;
      index++;
    }
    return index;
  };
  scanCode(0);
  return ranges;
}

function cssCommentRanges(source) {
  const ranges = [];
  let quote = '';
  let escaped = false;
  for (let index = 0; index < source.length; index++) {
    const character = source[index];
    const next = source[index + 1];
    if (quote) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === quote) quote = '';
      continue;
    }
    if (character === '"' || character === "'") { quote = character; continue; }
    if (character === '/' && next === '*') {
      const begin = index;
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) index++;
      index = Math.min(source.length, index + 1);
      ranges.push({ start: begin, end: index + 1, kind: 'block' });
    }
  }
  return ranges;
}

function htmlCommentRanges(source) {
  const ranges = [];
  let index = 0;
  while (index < source.length) {
    if (source[index] === '<' && source[index + 1] === '!' && source[index + 2] === '-' && source[index + 3] === '-') {
      const start = index;
      index += 4;
      while (index < source.length && !(source[index] === '-' && source[index + 1] === '-' && source[index + 2] === '>')) index++;
      index = Math.min(source.length, index + 3);
      ranges.push({ start, end: index, kind: 'html' });
    } else index++;
  }
  return ranges;
}

function findCommentRanges(file, source) {
  const extension = path.extname(file).toLowerCase();
  if (extension === '.js' || extension === '.mjs') return javascriptCommentRanges(source);
  if (extension === '.css') return cssCommentRanges(source);
  if (extension === '.html') return htmlCommentRanges(source);
  return [];
}

function removeRanges(source, ranges) {
  if (!ranges.length) return source;
  const ordered = [...ranges].sort((a, b) => b.start - a.start);
  let output = source;
  for (const range of ordered) {
    const original = output.slice(range.start, range.end);
    const replacement = original.replace(/[^\r\n]/g, ' ');
    output = output.slice(0, range.start) + replacement + output.slice(range.end);
  }
  return output;
}

async function walk(directory, relative = '') {
  const entries = await fs.readdir(path.join(directory, relative), { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const next = path.posix.join(relative.split(path.sep).join('/'), entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) files.push(...await walk(directory, next));
    } else if (entry.isFile() && SOURCE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) files.push(next);
  }
  return files;
}

function lineNumber(source, offset) {
  let line = 1;
  for (let index = 0; index < offset; index++) if (source[index] === '\n') line++;
  return line;
}

export async function inspectComments(root = ROOT) {
  const files = await walk(root);
  const findings = [];
  for (const file of files) {
    const source = await fs.readFile(path.join(root, file), 'utf8');
    for (const range of findCommentRanges(file, source)) findings.push({ file, line: lineNumber(source, range.start), kind: range.kind });
  }
  return { files: files.length, findings };
}

export async function stripComments(root = ROOT) {
  const files = await walk(root);
  const changed = [];
  for (const file of files) {
    const target = path.join(root, file);
    const source = await fs.readFile(target, 'utf8');
    const ranges = findCommentRanges(file, source);
    if (!ranges.length) continue;
    await fs.writeFile(target, removeRanges(source, ranges), 'utf8');
    changed.push({ file, comments: ranges.length });
  }
  return { files: files.length, changed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const write = process.argv.includes('--write');
  const report = write ? await stripComments() : await inspectComments();
  if (write) {
    process.stdout.write(`Removed ${report.changed.reduce((total, item) => total + item.comments, 0)} comments from ${report.changed.length} files.\n`);
    for (const item of report.changed) process.stdout.write(`${item.file}: ${item.comments}\n`);
  } else {
    process.stdout.write(`${report.findings.length} comment(s) found across ${report.files} source files.\n`);
    for (const item of report.findings) process.stdout.write(`${item.file}:${item.line} ${item.kind}\n`);
    if (report.findings.length) process.exitCode = 1;
  }
}
