import definitions from '../data/forms.json';
import { href } from './paths';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'select' | 'textarea';
  options?: (string | { value: string; label: string })[];
  required?: boolean;
  autocomplete?: string;
  /** Two consecutive "half" fields share a row on wide screens. */
  half?: boolean;
  hint?: string;
  /** Enforced by the form handler; sent to the browser only when the forms are connected. */
  maxLength?: number;
}

export interface FormDefinition {
  id: string;
  name: string;
  page: string;
  confirmation: string;
  submitLabel: string;
  fields: Field[];
}

export type FormKey = keyof typeof definitions;

/** The two forms. The same file is read by the PHP handler (server/api/form.php), so both always agree. */
export const forms = definitions as Record<FormKey, FormDefinition>;

/**
 * The forms send only in a build made with FORMS_BACKEND=php, which is the build for the PHP hosting.
 * Every other build, the GitHub Pages trial included, keeps the notice that nothing is sent.
 */
export const formsEnabled = process.env.FORMS_BACKEND === 'php';

export const formEndpoint = href('/api/form.php');
