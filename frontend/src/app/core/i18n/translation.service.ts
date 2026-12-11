import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { readJson, writeJson } from '../storage';
import { ar } from './ar';
import { en, Translations } from './en';

export type Lang = 'en' | 'ar';
export type TranslateParams = Record<string, string | number>;

const LANG_KEY = 'dawahub.lang';
const DICTIONARIES: Record<Lang, Translations> = { en, ar };

@Injectable({ providedIn: 'root' })
export class TranslationService {
  private readonly document = inject(DOCUMENT);

  readonly lang = signal<Lang>(readJson<Lang>(LANG_KEY, 'en') === 'ar' ? 'ar' : 'en');
  readonly dir = computed(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));

  constructor() {
    this.applyToDocument();
  }

  toggle(): void {
    this.lang.update((lang) => (lang === 'en' ? 'ar' : 'en'));
    writeJson(LANG_KEY, this.lang());
    this.applyToDocument();
  }

  /** Looks up a dotted key such as `home.title` and fills in `{{name}}` placeholders. */
  t(key: string, params?: TranslateParams): string {
    const text = lookup(DICTIONARIES[this.lang()], key) ?? lookup(en, key) ?? key;
    if (!params) {
      return text;
    }
    return text.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );
  }

  private applyToDocument(): void {
    const html = this.document.documentElement;
    html.lang = this.lang();
    html.dir = this.dir();
  }
}

function lookup(dictionary: Translations, key: string): string | undefined {
  let value: unknown = dictionary;
  for (const part of key.split('.')) {
    if (typeof value !== 'object' || value === null) {
      return undefined;
    }
    value = (value as Record<string, unknown>)[part];
  }
  return typeof value === 'string' ? value : undefined;
}
