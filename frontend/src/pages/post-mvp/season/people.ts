import type { RiderType } from "../../../api/profiles";
import type { Country } from "../../../components/Flag";
import { SEASON } from "./calendar";

export interface Team {
  id: string;
  name: string;
  country: Country;
}

export interface Rider {
  id: string;
  /** The same in every race of the made-up season, so that it is enough to know a rider. */
  bib: number;
  name: string;
  team: Team;
  country: Country;
  type: RiderType;
  age: number;
  heightCm: number;
  weightKg: number;
  professionalSince: number;
}

type CountryCode = "BE" | "CZ" | "ES" | "GB" | "IT" | "SE";

const COUNTRY_NAMES: Record<CountryCode, string> = {
  BE: "Belgium",
  CZ: "Czechia",
  ES: "Spain",
  GB: "Great Britain",
  IT: "Italy",
  SE: "Sweden",
};

type RiderRow = [
  name: string,
  country: CountryCode,
  type: RiderType,
  birthYear: number,
  heightCm: number,
  weightKg: number,
  professionalSince: number,
];

/** The teams and riders of the demo. Their bodies and careers are made up too. */
const ROWS: { id: string; name: string; country: CountryCode; riders: RiderRow[] }[] = [
  {
    id: "team-aurora",
    name: "Team Aurora",
    country: "SE",
    riders: [
      ["Matteo Ferrand", "BE", "all_rounder", 1995, 179, 67, 2014],
      ["Ruben Castellane", "BE", "climber", 2002, 173, 60, 2022],
      ["Jonas Lindqvist", "SE", "all_rounder", 1998, 180, 68, 2019],
      ["Tomas Varga", "CZ", "sprinter", 1999, 180, 75, 2018],
      ["Felix Brandauer", "BE", "sprinter", 1993, 184, 76, 2013],
      ["Adrien Morvan", "BE", "all_rounder", 2000, 180, 67, 2021],
      ["Iker Zubiarra", "ES", "climber", 1997, 177, 65, 2016],
      ["Nils Overgaard", "SE", "climber", 2004, 173, 61, 2024],
    ],
  },
  {
    id: "harbour-cycling",
    name: "Harbour Cycling",
    country: "GB",
    riders: [
      ["Callum Thorne", "GB", "sprinter", 1996, 181, 73, 2017],
      ["Diego Salvatierra", "ES", "climber", 1999, 174, 59, 2018],
      ["Bram Oosterling", "BE", "sprinter", 2000, 182, 75, 2020],
      ["Luca Montefalco", "IT", "all_rounder", 1997, 178, 67, 2018],
      ["Emil Strandvik", "SE", "all_rounder", 2004, 187, 75, 2023],
      ["Pavel Dvorsky", "CZ", "climber", 1994, 171, 56, 2014],
      ["Owen Fairweather", "GB", "all_rounder", 1992, 182, 71, 2013],
      ["Mateusz Zielonka", "CZ", "climber", 2001, 170, 55, 2020],
    ],
  },
  {
    id: "northwind",
    name: "Northwind",
    country: "BE",
    riders: [
      ["Henrik Solvang", "SE", "all_rounder", 1996, 179, 68, 2016],
      ["Andres Quintanar", "ES", "climber", 1998, 173, 60, 2019],
      ["Stefan Albrechter", "BE", "climber", 1995, 174, 59, 2014],
      ["Joris Daelmans", "BE", "all_rounder", 2003, 185, 72, 2023],
      ["Marek Sobotka", "CZ", "sprinter", 1997, 184, 77, 2018],
      ["Gonzalo Peralta", "ES", "climber", 2000, 174, 61, 2019],
      ["Rasmus Lykke", "SE", "sprinter", 2002, 185, 76, 2022],
      ["Thibault Marchelle", "BE", "all_rounder", 1994, 179, 67, 2015],
    ],
  },
  {
    id: "granite-peak",
    name: "Granite Peak",
    country: "IT",
    riders: [
      ["Dario Bellandi", "IT", "sprinter", 1998, 184, 78, 2017],
      ["Finn Achterberg", "BE", "sprinter", 2005, 177, 70, 2025],
      ["Julen Etxarri", "ES", "climber", 1996, 170, 56, 2017],
      ["Lukas Steinbacher", "BE", "climber", 1999, 175, 61, 2018],
      ["Miguel Tavora", "ES", "all_rounder", 2001, 184, 71, 2021],
      ["Oscar Wennerholm", "SE", "all_rounder", 1993, 177, 65, 2014],
      ["Patrik Novotka", "CZ", "all_rounder", 1997, 180, 69, 2016],
      ["Samuel Corrigan", "GB", "climber", 2000, 171, 58, 2020],
    ],
  },
  {
    id: "red-kite-racing",
    name: "Red Kite Racing",
    country: "ES",
    riders: [
      ["Toby Ashgrove", "GB", "sprinter", 2001, 183, 76, 2022],
      ["Vincent Delacourt", "BE", "climber", 1992, 175, 59, 2011],
      ["Xabier Olabarri", "ES", "climber", 1998, 178, 63, 2018],
      ["Anton Rydell", "SE", "sprinter", 1995, 187, 80, 2016],
      ["Bastien Lavergne", "BE", "all_rounder", 1999, 180, 68, 2018],
      ["Carlos Medrano", "ES", "all_rounder", 1996, 184, 73, 2016],
      ["Dominik Kesselring", "BE", "climber", 2003, 171, 58, 2024],
      ["Erik Tofteland", "SE", "all_rounder", 2000, 186, 73, 2019],
    ],
  },
  {
    id: "silverline",
    name: "Silverline",
    country: "CZ",
    riders: [
      ["Fabio Montereale", "IT", "climber", 1997, 173, 59, 2017],
      ["Gregor Pintar", "CZ", "sprinter", 1994, 184, 77, 2015],
      ["Hugo Beauvallon", "BE", "all_rounder", 1999, 179, 68, 2018],
      ["Ivan Petrovar", "CZ", "all_rounder", 2002, 178, 67, 2022],
      ["Jakub Wisnia", "CZ", "climber", 1996, 172, 58, 2017],
      ["Kristian Aabye", "SE", "all_rounder", 1998, 184, 72, 2017],
      ["Leo Winterbourne", "GB", "sprinter", 2004, 184, 77, 2024],
      ["Marco Vitalone", "IT", "climber", 1995, 174, 57, 2016],
    ],
  },
  {
    id: "ironbridge",
    name: "Ironbridge",
    country: "GB",
    riders: [
      ["Nicolas Arribal", "ES", "climber", 2000, 174, 58, 2019],
      ["Otto Lindhagen", "SE", "all_rounder", 1997, 182, 71, 2017],
      ["Pedro Almansa", "ES", "climber", 2002, 175, 61, 2023],
      ["Quentin Rousselet", "BE", "climber", 1996, 174, 61, 2015],
      ["Rafael Montalvar", "ES", "all_rounder", 1993, 177, 66, 2013],
      ["Simon Haldane", "GB", "all_rounder", 2005, 179, 68, 2025],
      ["Tibor Kovarik", "CZ", "sprinter", 1998, 181, 73, 2017],
      ["Ulrik Sandmoen", "SE", "sprinter", 1991, 188, 80, 2011],
    ],
  },
  {
    id: "meadowlark",
    name: "Meadowlark",
    country: "BE",
    riders: [
      ["Viktor Blomgren", "SE", "sprinter", 1999, 181, 75, 2020],
      ["William Hartnoll", "GB", "sprinter", 1997, 179, 73, 2016],
      ["Yannick Perrodin", "BE", "all_rounder", 2001, 183, 70, 2021],
      ["Zoran Miladin", "CZ", "climber", 1995, 174, 60, 2016],
      ["Aidan Kilbride", "GB", "all_rounder", 2003, 180, 67, 2022],
      ["Benoit Charlemont", "BE", "all_rounder", 1996, 179, 66, 2016],
      ["Cristian Dragosan", "CZ", "climber", 1994, 178, 62, 2015],
      ["David Eskelund", "SE", "climber", 1998, 169, 55, 2017],
    ],
  },
];

function countryOf(code: CountryCode): Country {
  return { name: COUNTRY_NAMES[code], flag: `/flags/${code.toLowerCase()}.svg` };
}

export const TEAMS: Team[] = ROWS.map(({ id, name, country }) => ({
  id,
  name,
  country: countryOf(country),
}));

export const RIDERS: Rider[] = ROWS.flatMap((row, teamIndex) => {
  const team = { id: row.id, name: row.name, country: countryOf(row.country) };
  return row.riders.map(
    ([name, country, type, birthYear, heightCm, weightKg, professionalSince], index) => ({
      id: name.toLowerCase().replaceAll(" ", "-"),
      bib: teamIndex * 10 + index + 1,
      name,
      team,
      country: countryOf(country),
      type,
      age: SEASON - birthYear,
      heightCm,
      weightKg,
      professionalSince,
    }),
  );
});
