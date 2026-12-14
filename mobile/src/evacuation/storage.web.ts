import type {Area} from './engine';
import type {Shelter} from './engine';
export type ShelterArrivalSummary = {
  shelterId: string;
  count: number;
  capacity: number;
  remaining: number;
  registered: boolean;
  full: boolean;
};
type Arrival = {scenarioId:string;shelterId:string;sessionId:string;recordedAt:string};
const ARRIVALS_KEY='aei-shelter-arrivals-v1';
function scenarioId(area:Area) {
  const disaster=area.hazards.find(hazard=>hazard.active)?.type||'unknown';
  return `${area.origin.lat.toFixed(2)}:${area.origin.lon.toFixed(2)}:${disaster}`;
}
function sameScenario(recordedId:string,area:Area) {
  const [lat,lon,disaster]=recordedId.split(':');
  const currentId=scenarioId(area).split(':');
  return Number(lat).toFixed(2)===currentId[0]&&Number(lon).toFixed(2)===currentId[1]&&disaster===currentId[2];
}
function arrivals():Arrival[] {
  const value=localStorage.getItem(ARRIVALS_KEY);
  return value?JSON.parse(value) as Arrival[]:[];
}
function summary(shelter:Shelter,count:number,registered:boolean):ShelterArrivalSummary {
  const capacity=Math.max(0,Math.floor(shelter.capacity));
  return {shelterId:shelter.id,count,capacity,remaining:Math.max(0,capacity-count),registered,full:count>=capacity};
}
export async function loadArea():Promise<Area|null> {
  const value=localStorage.getItem('aei-mobile-preview');
  if (!value) return null;
  const area=JSON.parse(value) as Area;
  if (!area.simulated || !Array.isArray(area.nodes) || !Array.isArray(area.roads)) throw Error('Invalid package');
  return area;
}
export async function saveArea(area:Area) { localStorage.setItem('aei-mobile-preview',JSON.stringify(area)); }
export async function getShelterArrivalSummary(area:Area,shelter:Shelter):Promise<ShelterArrivalSummary> {
  const count=arrivals().filter(arrival=>sameScenario(arrival.scenarioId,area)&&arrival.shelterId===shelter.id).length;
  return summary(shelter,count,false);
}
export async function recordShelterArrival(area:Area,shelter:Shelter,sessionId:string):Promise<ShelterArrivalSummary> {
  if(!sessionId||!Number.isFinite(shelter.capacity)||shelter.capacity<=0)throw new Error('Cannot record arrival without a valid trip ID and shelter capacity.');
  const all=arrivals(),id=scenarioId(area);
  const matching=all.filter(arrival=>sameScenario(arrival.scenarioId,area)&&arrival.shelterId===shelter.id);
  const existing=matching.some(arrival=>arrival.sessionId===sessionId);
  if(!existing&&matching.length<shelter.capacity){
    all.push({scenarioId:id,shelterId:shelter.id,sessionId,recordedAt:new Date().toISOString()});
    localStorage.setItem(ARRIVALS_KEY,JSON.stringify(all));
  }
  const count=existing?matching.length:Math.min(matching.length+(matching.length<shelter.capacity?1:0),shelter.capacity);
  return summary(shelter,count,existing||matching.length<shelter.capacity);
}
