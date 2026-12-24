import { marked } from 'marked';
import { href } from './paths';

const withBase = (html: string) => html.replace(/href="(\/[^"/][^"]*|\/)"/g, (_, path: string) => `href="${href(path)}"`);

/** Renders a Markdown text field (from a data file) to HTML; internal links get the base path. */
export const md = (text: string): string => withBase(marked.parse(text, { async: false }));

/** Same, without the wrapping paragraph: for one-line fields. */
export const mdInline = (text: string): string => withBase(marked.parseInline(text, { async: false }));
