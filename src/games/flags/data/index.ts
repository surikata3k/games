import type { Continent, Country } from './types';
import { africa } from './africa';
import { americas } from './americas';
import { asia } from './asia';
import { europe } from './europe';
import { oceania } from './oceania';

export const CONTINENTS: Continent[] = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

/** All 193 UN member states, sorted by name. */
export const countries: Country[] = [...africa, ...americas, ...asia, ...europe, ...oceania].sort((a, b) =>
  a.name.localeCompare(b.name),
);
