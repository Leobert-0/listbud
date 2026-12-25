import type { en } from "./resources/en";

/** The same keys with any text. */
export type Translation<T> = { readonly [Key in keyof T]: T[Key] extends string ? string : Translation<T[Key]> };

/** "ahead_one" and "ahead_other" are used as "ahead". */
type WithoutPlural<Key extends string> = Key extends `${infer Base}_${"one" | "other"}` ? Base : Key;
type Paths<T> = {
  [Key in keyof T & string]: T[Key] extends string ? WithoutPlural<Key> : `${Key}.${Paths<T[Key]>}`;
}[keyof T & string];

type Resources = typeof en;
export type Namespace = keyof Resources;
/** Every translation key, with its namespace: "bills:status.paid". */
export type I18nKey = { [Name in Namespace]: `${Name}:${Paths<Resources[Name]>}` }[Namespace];
export type ErrorKey = Extract<I18nKey, `errors:${string}`>;
