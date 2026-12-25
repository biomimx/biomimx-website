// Checks that the editing panel's forms (.pages.yml) and the content files agree.
//
// Pages CMS rewrites a file from its form on every save. "settings.content.merge" keeps the keys a form
// does not describe, but not inside lists and not in files whose root is a list. This script fails when
// a key that would be lost exists in the content, or when an existing entry holds a value its form would
// refuse (the entry could then no longer be saved from the panel).
//
// Usage: npm run check:cms

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

// fileURLToPath, not URL.pathname: the latter keeps a space in a folder name as "%20".
const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const config = parse(read('.pages.yml'));

const merge = config.settings?.content?.merge === true;
const libraries = Array.isArray(config.media) ? config.media : [];
const errors = [];
const keptByMerge = new Set();
let current = '';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isEmpty = (value) => value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
const flatten = (items) => items.flatMap((item) => (item.type === 'group' ? flatten(item.items ?? []) : [item]));

function checkMedia(field, value, where) {
  const library = libraries.find((item) => item.name === field.options?.media) ?? libraries[0];
  if (!library) return errors.push(`${where}: no media library for this field`);
  const output = library.output.replace(/\/$/, '');
  if (!value.startsWith(`${output}/`)) {
    return errors.push(`${where}: "${value}" is outside the "${library.name}" library (${output}/); the form cannot save this entry`);
  }
  const file = join(library.input, value.slice(output.length + 1));
  if (!existsSync(join(root, file))) errors.push(`${where}: ${file} does not exist`);
  const allowed = field.options?.extensions ?? library.extensions;
  if (allowed && !allowed.includes(extname(value).slice(1).toLowerCase())) {
    errors.push(`${where}: "${value}" has an extension the form does not accept (${allowed.join(', ')})`);
  }
}

function checkLeaf(field, value, where, mergeApplies) {
  const options = field.options ?? {};
  switch (field.type) {
    case 'object':
      if (!isObject(value)) return errors.push(`${where}: expected a group of fields`);
      return checkFields(field.fields ?? [], value, where, mergeApplies);
    case 'number':
      if (typeof value !== 'number') return errors.push(`${where}: expected a number`);
      if (typeof options.min === 'number' && value < options.min) errors.push(`${where}: ${value} is below ${options.min}`);
      if (typeof options.max === 'number' && value > options.max) errors.push(`${where}: ${value} is above ${options.max}`);
      return;
    case 'boolean':
      if (typeof value !== 'boolean') errors.push(`${where}: expected true or false`);
      return;
    case 'select': {
      const values = (options.values ?? []).map((item) => (isObject(item) ? item.value : item));
      if (!values.includes(value)) errors.push(`${where}: "${value}" is not one of the form's choices`);
      return;
    }
    case 'image':
    case 'file':
      if (typeof value !== 'string') return errors.push(`${where}: expected a file path`);
      return checkMedia(field, value, where);
    default: {
      if (typeof value !== 'string') return errors.push(`${where}: expected text`);
      if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) errors.push(`${where}: "${value}" is not a date (YYYY-MM-DD)`);
      const pattern = isObject(field.pattern) ? field.pattern.regex : field.pattern;
      if (pattern && !new RegExp(pattern).test(value)) errors.push(`${where}: "${value}" does not match the form's rule ${pattern}`);
      if (typeof options.maxlength === 'number' && value.length > options.maxlength) {
        errors.push(`${where}: ${value.length} characters, the form allows ${options.maxlength}`);
      }
    }
  }
}

function checkField(field, value, where, mergeApplies) {
  if (isEmpty(value)) {
    if (field.required) errors.push(`${where}: required by the form but missing`);
    return;
  }
  if (field.list || field.options?.multiple) {
    if (!Array.isArray(value)) return errors.push(`${where}: expected a list`);
    // Pages CMS replaces lists as a whole: nothing inside them is kept by merge.
    value.forEach((item, index) => checkLeaf(field, item, `${where}[${index}]`, false));
    return;
  }
  checkLeaf(field, value, where, mergeApplies);
}

function checkFields(fields, data, where, mergeApplies) {
  const names = new Set(fields.map((field) => field.name));
  const at = (key) => (where.endsWith(': ') ? `${where}${key}` : `${where}.${key}`);
  for (const key of Object.keys(data)) {
    if (names.has(key)) continue;
    if (mergeApplies) keptByMerge.add(`${current}: ${at(key).replace(/^.*: /, '')}`);
    else errors.push(`${at(key)}: not in the form, it would be lost on the next save from the panel`);
  }
  for (const field of fields) checkField(field, data[field.name], at(field.name), mergeApplies);
}

function parseFile(path, format) {
  const source = read(path);
  if (format === 'yaml') return parse(source, { schema: 'core' });
  const match = /^---\r?\n(?:([\s\S]*?)\r?\n)??---(?:\r?\n([\s\S]*))?$/.exec(source);
  if (!match) throw new Error('front matter not found');
  const body = (match[2] ?? '').trim();
  return { ...parse(match[1] ?? '', { schema: 'core' }), ...(body ? { body } : {}) };
}

for (const library of libraries) {
  if (!existsSync(join(root, library.input))) errors.push(`media "${library.name}": folder ${library.input} does not exist`);
}

let checked = 0;
for (const entry of flatten(config.content ?? [])) {
  current = entry.name;
  const fields = entry.fields ?? [];
  const template = entry.type === 'file' ? entry.path : (entry.filename?.template ?? entry.filename ?? '.md');
  const extension = extname(template);
  const format = entry.format ?? (['.yaml', '.yml'].includes(extension) ? 'yaml' : 'yaml-frontmatter');
  if (!existsSync(join(root, entry.path))) {
    errors.push(`${entry.name}: ${entry.path} does not exist`);
    continue;
  }
  const paths = entry.type === 'file' ? [entry.path] : readdirSync(join(root, entry.path)).filter((name) => name.endsWith(extension)).map((name) => `${entry.path}/${name}`);
  for (const path of paths) {
    checked += 1;
    let data;
    try {
      data = parseFile(path, format);
    } catch (error) {
      errors.push(`${path}: cannot be read (${error.message})`);
      continue;
    }
    if (entry.list) {
      if (!Array.isArray(data)) errors.push(`${path}: expected a list at the top of the file`);
      // Files whose root is a list are never merged.
      else data.forEach((row, index) => checkFields(fields, row, `${path}: [${index}]`, false));
    } else if (!isObject(data)) {
      errors.push(`${path}: expected fields at the top of the file`);
    } else {
      checkFields(fields, data, `${path}: `, merge);
    }
  }
}

if (keptByMerge.size > 0) {
  console.log(`Kept by settings.content.merge (not shown in the forms): ${[...keptByMerge].sort().join(', ')}`);
}
if (errors.length > 0) {
  console.error(`\n${errors.length} problem(s) between .pages.yml and the content:\n`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`.pages.yml agrees with the content: ${checked} files checked.`);
