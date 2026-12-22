/** The twelve months, in order. Month 1 is the first. */
export const MONTHS = [
  { name: "Dergálmath", meaning: "Deep-winter" },
  { name: "Tilenmot", meaning: "Melting" },
  { name: "Gradakhmath", meaning: "Storms" },
  { name: "Calith", meaning: "Greening" },
  { name: "Súnarast", meaning: "Closest shining-one" },
  { name: "Telenith", meaning: "Flowering" },
  { name: "Mélinmot", meaning: "Warmth-height" },
  { name: "Calencail", meaning: "Greenleaf" },
  { name: "Pérúnmot", meaning: "Harvest" },
  { name: "Yrnaes", meaning: "Fading" },
  { name: "Cailmaen", meaning: "Leaf-fall" },
  { name: "Gálrác", meaning: "Cold-claw" },
] as const;

/** The nine days of the week, in order. Nyxis is the rest day. */
export const WEEKDAYS = [
  "Amphimis",
  "Sulamis",
  "Sudmis",
  "Vertmis",
  "Fyrmis",
  "Andrumis",
  "Elarmis",
  "Islamis",
  "Nyxis",
] as const;

/** The ten cycles that belong to no month, in the order they fall. Calibration Day comes only in leap years. */
export const INTERCALARIES = [
  "Yearsdawn Day",
  "1st Sparking",
  "2nd Sparking",
  "1st Periast",
  "Midyear's Day",
  "Calibration Day",
  "2nd Periast",
  "2nd Embers",
  "1st Embers",
  "Yearsend Day",
] as const;

/** The six seasons, beginning with the one in which the year begins. */
export const SEASONS = [
  { name: "Gálráhas", english: "Winter", element: "Stone" },
  { name: "Léthalhas", english: "Stirring", element: "Air" },
  { name: "Cállahas", english: "Spring", element: "Water" },
  { name: "Mélihas", english: "Summer", element: "Fire" },
  { name: "Leirhas", english: "Autumn", element: "Wood" },
  { name: "Yrnaehas", english: "Fading", element: "Metal" },
] as const;

/** The twelve hours of the day, in order from dawn, with the tokens that stand in for their ideographs. */
export const HOURS = [
  { name: "Mistful", token: "MST" },
  { name: "Mornbright", token: "MBR" },
  { name: "Wakening", token: "WKN" },
  { name: "Midmorn", token: "MMN" },
  { name: "Highmorn", token: "HMN" },
  { name: "Sunheight", token: "SHT" },
  { name: "Interlude", token: "INT" },
  { name: "Waterclock", token: "WCK" },
  { name: "Courtly", token: "CRT" },
  { name: "Studious", token: "STD" },
  { name: "Nightingale", token: "NGT" },
  { name: "Twilight", token: "TWI" },
] as const;

/** The six watches of the night, in order from dusk, with the tokens that stand in for their ideographs. */
export const WATCHES = [
  { name: "Wineglass", token: "WGL" },
  { name: "Candleglass", token: "CDL" },
  { name: "Restful", token: "RST" },
  { name: "Highnight", token: "HNT" },
  { name: "Moonheight", token: "MHT" },
  { name: "Foredawn", token: "FDN" },
] as const;

export type MonthName = (typeof MONTHS)[number]["name"];
export type Weekday = (typeof WEEKDAYS)[number];
export type Intercalary = (typeof INTERCALARIES)[number];
export type SeasonName = (typeof SEASONS)[number]["name"];
export type HourName = (typeof HOURS)[number]["name"];
export type WatchName = (typeof WATCHES)[number]["name"];
/** An hour of the day or a watch of the night. */
export type HourOrWatch = HourName | WatchName;
