export type Continent = 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania';

export interface Country {
  /** ISO 3166-1 alpha-2 code, lowercase (matches the flag-icons file name). */
  code: string;
  /** English name. */
  name: string;
  /** Catalan name. */
  nameCa: string;
  /** English name of the capital. */
  capital: string;
  /** Catalan name of the capital. */
  capitalCa: string;
  /** Extra detail when a country has more than one capital or a special case. */
  capitalNote?: string;
  continent: Continent;
  /** Approximate population of the country (UN estimate, rounded). */
  population: number;
  /** Approximate population of the capital city proper (rounded). */
  capitalPopulation: number;
}
