// Google's free AI may not be used for people in the European Economic Area, the UK and Switzerland.
// The time zone of the browser is enough to be careful: nothing is looked up, and the server only hears "no AI".
// He then has only his own lines.

const EUROPE = /^(?:Europe|Arctic)\/|^Atlantic\/(?:Azores|Canary|Faroe|Madeira|Reykjavik)$|^(?:Africa\/Ceuta|Asia\/(?:Famagusta|Nicosia))$/u;

export const mayUseAi = (zone = Intl.DateTimeFormat().resolvedOptions().timeZone) => !EUROPE.test(zone ?? "");
