import type { Plugin } from 'vite';
export function styleBookValuesPlugin(root?: string): Plugin;
export function bookValues(root: string): Record<string, { light: string | null; dark: string | null; phone: string | null }>;
