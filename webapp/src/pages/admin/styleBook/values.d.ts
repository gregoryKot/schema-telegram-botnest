declare module 'virtual:style-book-values' {
  const values: Record<string, { light: string | null; dark: string | null; phone: string | null }>;
  export default values;
}
