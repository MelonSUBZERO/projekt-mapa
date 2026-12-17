import { haversineKm, calcScore } from "../src/lib/geo";
const d = haversineKm(52.2297, 21.0122, 50.0647, 19.945);
console.log("Warszawa-Krakow km:", d.toFixed(1), "(oczekiwane ~250)");
for (const km of [0, 50, 100, 300]) console.log(km, "km ->", calcScore(km));
