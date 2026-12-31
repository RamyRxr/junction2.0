import type { Base, Basin, Centre, Incident, User, WaterType } from "./types";

export const CENTRES: Centre[] = [
  {
    id: "ouargla",
    name: "Centre aquacole de Ouargla",
    region: "Ouargla",
    description: "Pisciculture saharienne en eau douce et saumâtre",
    manager: "Ali Meziane",
    email: "ouargla@aquadz.dz",
    phone: "+213 29 00 00 01",
    status: "active",
  },
  {
    id: "oran",
    name: "Centre aquacole d'Oran",
    region: "Oran",
    description: "Élevage marin en bassins à terre",
    manager: "Fatima Zahra",
    email: "oran@aquadz.dz",
    phone: "+213 41 00 00 02",
    status: "active",
  },
  {
    id: "alger",
    name: "Centre aquacole d'Alger",
    region: "Alger",
    description: "Aquaculture marine et continentale",
    manager: "Ahmed Benali",
    email: "alger@aquadz.dz",
    phone: "+213 21 00 00 03",
    status: "active",
  },
  {
    id: "constantine",
    name: "Centre aquacole de Constantine",
    region: "Constantine",
    description: "Aquaculture continentale, ouverture prévue",
    manager: "Karim Boukhelifa",
    email: "constantine@aquadz.dz",
    phone: "+213 31 00 00 04",
    status: "construction",
  },
];

export const BASES: Base[] = [
  { id: "hassi", centreId: "ouargla", name: "Hassi Ben Abdellah", location: "Ouargla" },
  { id: "guemar", centreId: "ouargla", name: "Guemar", location: "El Oued" },
  { id: "falcon", centreId: "oran", name: "Cap Falcon", location: "Oran" },
  { id: "arzew", centreId: "oran", name: "Arzew", location: "Oran" },
  { id: "reghaia", centreId: "alger", name: "Réghaïa", location: "Alger" },
  { id: "tipaza", centreId: "alger", name: "Tipaza", location: "Tipaza" },
];

const basin = (
  baseId: string,
  code: string,
  type: WaterType,
  species: string,
  volume: number,
  depth: number
): Basin => ({
  id: `${baseId}-${code.toLowerCase()}`,
  baseId,
  name: `Bassin ${code}`,
  type,
  species,
  volume,
  depth,
});

export const BASINS: Basin[] = [
  basin("hassi", "H1", "freshwater", "Tilapia du Nil", 600, 2.5),
  basin("hassi", "H2", "freshwater", "Tilapia du Nil", 600, 2.5),
  basin("hassi", "H3", "brackish", "Crevette", 450, 2),
  basin("guemar", "G1", "freshwater", "Tilapia du Nil", 500, 2.4),
  basin("guemar", "G2", "freshwater", "Poisson-chat", 380, 2.2),
  basin("guemar", "G3", "brackish", "Mulet", 420, 2.2),
  basin("falcon", "F1", "saltwater", "Daurade royale", 1200, 3.5),
  basin("falcon", "F2", "saltwater", "Loup de mer", 1200, 3.5),
  basin("falcon", "F3", "saltwater", "Daurade royale", 900, 3),
  basin("arzew", "A1", "saltwater", "Loup de mer", 1000, 3.2),
  basin("arzew", "A2", "saltwater", "Daurade royale", 1000, 3.2),
  basin("reghaia", "R1", "freshwater", "Carpe", 700, 2.6),
  basin("reghaia", "R2", "freshwater", "Carpe", 700, 2.6),
  basin("reghaia", "R3", "brackish", "Mulet", 520, 2.3),
  basin("tipaza", "T1", "saltwater", "Loup de mer", 1500, 3.8),
  basin("tipaza", "T2", "saltwater", "Daurade royale", 1500, 3.8),
];

export const INCIDENTS: Incident[] = [
  { basinId: "guemar-g2", parameter: "oxygen", delta: -3.6, fromHour: -5, toHour: null },
  { basinId: "guemar-g2", parameter: "ammonia", delta: 0.12, fromHour: -3, toHour: null },
  { basinId: "hassi-h1", parameter: "temperature", delta: 3.6, fromHour: -9, toHour: null },
  { basinId: "falcon-f3", parameter: "turbidity", delta: 24, fromHour: -7, toHour: null },
  { basinId: "tipaza-t1", parameter: "ph", delta: 0.55, fromHour: -52, toHour: -43 },
  { basinId: "reghaia-r3", parameter: "nitrite", delta: 0.28, fromHour: -81, toHour: -70 },
  { basinId: "arzew-a2", parameter: "oxygen", delta: -2, fromHour: -112, toHour: -104 },
  { basinId: "hassi-h3", parameter: "waterLevel", delta: -0.75, fromHour: -136, toHour: -121 },
  { basinId: "falcon-f1", parameter: "temperature", delta: 7.5, fromHour: -390, toHour: -374 },
  { basinId: "guemar-g1", parameter: "nitrate", delta: 22, fromHour: -520, toHour: -495 },
];

/** Basins whose probe stopped transmitting, in hours relative to the anchor. */
export const OFFLINE_SINCE: Readonly<Record<string, number>> = { "arzew-a1": -6 };

export interface DemoAccount extends User {
  password: string;
}

/** Public demo accounts. They only unlock simulated data in the browser. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "admin",
    email: "admin@aquadz.dz",
    password: "admin123",
    firstName: "Rachid",
    lastName: "Bendebka",
    role: "ADMIN",
    baseIds: null,
  },
  {
    id: "tech",
    email: "tech.ouargla@aquadz.dz",
    password: "Tech@123",
    firstName: "Ali",
    lastName: "Meziane",
    role: "TECHNICIAN",
    baseIds: ["hassi", "guemar"],
  },
  {
    id: "farmer",
    email: "karim.belkacem@aquadz.dz",
    password: "Chief@123",
    firstName: "Karim",
    lastName: "Belkacem",
    role: "FARMER",
    baseIds: ["guemar"],
  },
  {
    id: "viewer",
    email: "nora.boukhalfa@aquadz.dz",
    password: "Viewer@123",
    firstName: "Nora",
    lastName: "Boukhalfa",
    role: "VIEWER",
    baseIds: ["falcon", "arzew", "reghaia", "tipaza"],
  },
];
