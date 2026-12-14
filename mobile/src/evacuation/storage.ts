import * as SQLite from 'expo-sqlite';
import type { Area } from './engine';
import type { Shelter } from './engine';
export type ShelterArrivalSummary = {
  shelterId: string;
  count: number;
  capacity: number;
  remaining: number;
  registered: boolean;
  full: boolean;
};
let connection: Promise<SQLite.SQLiteDatabase> | undefined;
async function database() {
  if (!connection) connection = SQLite.openDatabaseAsync('aei-offline.db').then(async db => {
    await db.execAsync('CREATE TABLE IF NOT EXISTS packages (id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL)');
    await db.execAsync('CREATE TABLE IF NOT EXISTS shelter_arrivals (scenario_id TEXT NOT NULL, shelter_id TEXT NOT NULL, session_id TEXT NOT NULL, recorded_at TEXT NOT NULL, PRIMARY KEY(scenario_id,shelter_id,session_id))');
    return db;
  });
  return connection;
}
function scenarioId(area: Area) {
  const disaster = area.hazards.find(hazard => hazard.active)?.type || 'unknown';
  return `${area.origin.lat.toFixed(2)}:${area.origin.lon.toFixed(2)}:${disaster}`;
}
function sameScenario(recordedId: string, area: Area) {
  const [lat, lon, disaster] = recordedId.split(':');
  const currentId = scenarioId(area).split(':');
  return Number(lat).toFixed(2) === currentId[0] &&
    Number(lon).toFixed(2) === currentId[1] &&
    disaster === currentId[2];
}
type ArrivalReader = Pick<SQLite.SQLiteDatabase, 'getAllAsync'>;
async function matchingArrivals(db: ArrivalReader, area: Area, shelter: Shelter) {
  const records = await db.getAllAsync<{scenario_id:string;session_id:string}>(
    'SELECT scenario_id, session_id FROM shelter_arrivals WHERE shelter_id=?',
    shelter.id,
  );
  return records.filter(record => sameScenario(record.scenario_id, area));
}
function summary(shelter: Shelter, count: number, registered: boolean): ShelterArrivalSummary {
  const capacity = Math.max(0, Math.floor(shelter.capacity));
  return {
    shelterId: shelter.id,
    count,
    capacity,
    remaining: Math.max(0, capacity - count),
    registered,
    full: count >= capacity,
  };
}
export async function loadArea(): Promise<Area | null> {
  const row = await (await database()).getFirstAsync<{data:string}>('SELECT data FROM packages WHERE id=1');
  if (!row) return null;
  const area = JSON.parse(row.data) as Area;
  if (!area.simulated || !Array.isArray(area.nodes) || !Array.isArray(area.roads)) throw Error('Invalid offline package');
  return area;
}
export async function saveArea(area: Area) {
  await (await database()).runAsync('INSERT OR REPLACE INTO packages(id,data) VALUES(1,?)', JSON.stringify(area));
}
export async function getShelterArrivalSummary(area: Area, shelter: Shelter): Promise<ShelterArrivalSummary> {
  const records = await matchingArrivals(await database(), area, shelter);
  return summary(shelter, records.length, false);
}
export async function recordShelterArrival(area: Area, shelter: Shelter, sessionId: string): Promise<ShelterArrivalSummary> {
  if (!sessionId || !Number.isFinite(shelter.capacity) || shelter.capacity <= 0) {
    throw new Error('Cannot record arrival without a valid trip ID and shelter capacity.');
  }
  const db = await database();
  const id = scenarioId(area);
  let count = 0;
  let registered = false;
  await db.withExclusiveTransactionAsync(async transaction => {
    const records = await matchingArrivals(transaction, area, shelter);
    count = records.length;
    if (records.some(record => record.session_id === sessionId)) {
      registered = true;
      return;
    }
    if (count >= shelter.capacity) return;
    await transaction.runAsync(
      'INSERT INTO shelter_arrivals(scenario_id,shelter_id,session_id,recorded_at) VALUES(?,?,?,?)',
      id,
      shelter.id,
      sessionId,
      new Date().toISOString(),
    );
    count += 1;
    registered = true;
  });
  return summary(shelter, count, registered);
}
