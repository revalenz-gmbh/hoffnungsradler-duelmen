/**
 * Aktuelle Saison-Daten für Hoffnungsradler Dülmen e.V.
 * 
 * Diese Datei dient als Single Source of Truth für den aktuellen Spendenstand.
 * Sie wird manuell aktualisiert, wenn neue Spenden eingehen oder Ausgaben getätigt werden.
 * 
 * ANLEITUNG ZUM AKTUALISIEREN:
 * 1. Öffne diese Datei
 * 2. Aktualisiere den Wert `kontostand` mit dem aktuellen Kontostand aus der Buchhaltung
 * 3. Aktualisiere das `lastUpdated` Datum
 * 4. Wurde Geld an eine Organisation überwiesen: unter `uebergaben` eine Zeile ergänzen
 * 5. Committe und pushe die Änderung
 * 6. Nach dem Vercel-Deployment ist der neue Stand live
 * 
 * HINWEIS: Der Fortschrittsbalken nutzt primär die API-Felder `saldo` (C23) und
 * `basisAbsicherung` (E4), also max(0, C23 − E4). Ohne `basisAbsicherung`: Fallback
 * `verfuegbarFuerWebsite` (G4), sonst C23 minus `stilleReserve` aus dieser Datei.
 */

export interface Uebergabe {
  /** Datum der Überweisung (YYYY-MM-DD) */
  datum: string;
  /** Wer das Geld bekommen hat */
  empfaenger: string;
  /** Betrag in Euro */
  betrag: number;
}

export interface CurrentSeasonData {
  /** Aktuelles Jahr der Saison */
  year: number;
  /** Aktueller Kontostand in Euro (aus Buchhaltung) */
  kontostand: number;
  /** Spendenziel für das aktuelle Jahr in Euro (null = kein Ziel auf der Website anzeigen) */
  spendenziel: number | null;
  /** Spenden, die im aktuellen Jahr schon an Organisationen übergeben (überwiesen) wurden */
  uebergaben: Uebergabe[];
  /** Datum der letzten Aktualisierung (YYYY-MM-DD) */
  lastUpdated: string;
  /** Stille Reserve die nicht im Fortschrittsbalken angezeigt wird */
  stilleReserve: number;
}

/**
 * Aktuelle Saison-Daten
 * 
 * Stand: 22.11.2026
 * Quelle: täglicher Bankabruf vom 22.11.2026 (3.685,04 € Spendenstand + 300 € Basisabsicherung)
 */
export const CURRENT_SEASON: CurrentSeasonData = {
  year: 2026,
  kontostand: 3985.04,      // Aktueller Kontostand aus Buchhaltung
  spendenziel: null,        // kein Spendenziel anzeigen (Zahl eintragen, z.B. 5000, um es wieder anzuzeigen)
  // Bereits übergebene Spenden 2026: für jede Überweisung eine Zeile ergänzen
  uebergaben: [
    { datum: '2026-12-07', empfaenger: 'Elterninitiative krebskranker Kinder Datteln', betrag: 2500 },
    { datum: '2026-12-11', empfaenger: 'Kinderkrebshilfe Münster', betrag: 1235 },
  ],
  lastUpdated: '2026-11-22', // Datum der letzten Aktualisierung
  stilleReserve: 300,       // Fixer Reservebetrag
};

/**
 * Berechnet den für den Fortschrittsbalken verfügbaren Betrag
 * (Kontostand minus stille Reserve)
 */
export function getVerfuegbarerBetrag(): number {
  return Math.max(0, CURRENT_SEASON.kontostand - CURRENT_SEASON.stilleReserve);
}

/**
 * Summe der im aktuellen Jahr bereits übergebenen Spenden
 */
export function getUebergebenAktuellesJahr(): number {
  return CURRENT_SEASON.uebergaben.reduce((summe, u) => summe + u.betrag, 0);
}

/**
 * Summe der Übergaben am selben Kalendertag wie `stichtag` oder später.
 * Der Bankabruf läuft frühmorgens; eine Überweisung von heute ist darin noch nicht enthalten.
 */
export function getUebergabenSeit(stichtag: Date): number {
  const tag = stichtag.toLocaleDateString('sv-SE', { timeZone: 'Europe/Berlin' }); // YYYY-MM-DD
  return CURRENT_SEASON.uebergaben
    .filter((u) => u.datum >= tag)
    .reduce((summe, u) => summe + u.betrag, 0);
}

/**
 * Berechnet den Fortschritt zum Spendenziel in Prozent (0-100); 0 ohne Spendenziel
 */
export function getFortschrittProzent(): number {
  if (!CURRENT_SEASON.spendenziel) return 0;
  const verfuegbar = getVerfuegbarerBetrag();
  return Math.min(100, (verfuegbar / CURRENT_SEASON.spendenziel) * 100);
}
