export interface LatLng {
  lat: number;
  lng: number;
}

export interface PlaceSuggestion {
  id: string;
  name: string;
  area: string;
  category: 'hub' | 'metro' | 'it' | 'transit' | 'landmark' | 'locality' | 'search';
  lat: number;
  lng: number;
}

export interface StopPoint {
  id: string;
  name: string;
  area?: string;
  lat: number;
  lng: number;
}

export interface RouteLeg {
  fromIndex: number;
  toIndex: number;
  fromName: string;
  toName: string;
  distanceKm: number;
  freeFlowDurationMin: number;
  geometry: [number, number][]; // [lat, lng][]
  isZeroDistance: boolean;
  passesHotspot: boolean;
}

export interface RouteResult {
  legs: RouteLeg[];
  totalDistanceKm: number;
  totalFreeFlowMin: number;
  source: 'osrm' | 'fallback';
  warnings: string[];
}

export type TimePresetId = 'morning_peak' | 'midday' | 'evening_peak' | 'night' | 'custom';

export type TrafficLevel = 'Low' | 'Moderate' | 'Heavy' | 'Severe';

export interface TrafficProfile {
  departureMinutesFromMidnight: number; // 0 - 1439
  presetId: TimePresetId;
  level: TrafficLevel;
  label: string;
  carSpeedMultiplier: number;
  bikeSpeedMultiplier: number;
  idleFuelBurnFactor: number;
  surgeMin: number;
  surgeMax: number;
}

export type VehicleClass = 'two_wheeler' | 'hatchback' | 'sedan' | 'suv';
export type FuelType = 'petrol' | 'diesel' | 'cng' | 'ev';

export interface FuelSettings {
  petrolPrice: number; // ₹ / L
  dieselPrice: number; // ₹ / L
  cngPrice: number; // ₹ / kg
  electricityRate: number; // ₹ / kWh (Telangana home tariff)
  vehicleClass: VehicleClass;
  twoWheelerMileage: number; // km/L petrol
  evScooterEfficiency: number; // km/kWh
  carPetrolMileage: number; // km/L
  carDieselMileage: number; // km/L
  carCngMileage: number; // km/kg
  evCarEfficiency: number; // km/kWh
  stopWaitMinutes: number; // minutes waited at each intermediate stop (for Uber/Ola)
  includeParking: boolean;
  parkingPerStop: number; // ₹ per stop/destination
  includeOrrToll: boolean;
  orrTollAmount: number; // ₹ flat estimate for ORR segment
  metroSmartCard: boolean; // 10% HMRL smart card discount
  surgeOverride: number | null; // null = auto from time of day
}

export interface TripOptions {
  passengers: 1 | 2 | 3 | 4;
  roundTrip: boolean;
  lockEndDestination: boolean;
}

export type ModeCategory = 'metro' | 'transit' | 'fuel' | 'ride';

export interface MetroLegDetail {
  legIndex: number;
  fromName: string;
  toName: string;
  boardStation: string;
  alightStation: string;
  stationCount: number;
  linesUsed: ('Red' | 'Blue' | 'Green')[];
  interchanges: string[];
  firstMileKm: number;
  firstMileMode: 'Walk' | 'Rapido Bike / Auto';
  firstMileCost: number;
  firstMileMin: number;
  metroTicketCost: number;
  metroRideMin: number;
  lastMileKm: number;
  lastMileMode: 'Walk' | 'Rapido Bike / Auto';
  lastMileCost: number;
  lastMileMin: number;
  totalLegCost: number;
  totalLegMin: number;
  practical: boolean;
  impracticalReason?: string;
}

export interface ModeEstimate {
  id: string;
  category: ModeCategory;
  provider: 'HMRL Metro' | 'TGSRTC' | 'MMTS Rail' | 'Personal Fuel' | 'Uber' | 'Ola' | 'Rapido';
  name: string;
  subtitle: string;
  fuelType?: FuelType;
  /** Cost per person (equals totalCost when passengers === 1) */
  costMin: number;
  costMax: number;
  /** Total group/vehicle cost across all passengers */
  totalCostMin: number;
  totalCostMax: number;
  durationMin: number;
  arrivalTimeFormatted: string; // 12-hour format e.g. "7:34 PM"
  practical: boolean;
  impracticalReason?: string;
  badges: ('Fastest' | 'Cheapest' | 'Best Value')[];
  notes: string[];
  multiStopBehavior: string;
  bookingUrl?: string;
  bookingLabel?: string;
  metroLegs?: MetroLegDetail[];
  legBreakdown: {
    fromName: string;
    toName: string;
    distanceKm: number;
    durationMin: number;
    costMin: number;
    costMax: number;
    note?: string;
  }[];
}

export interface OrderSuggestion {
  originalOrderLabels: string[];
  suggestedOrderLabels: string[];
  suggestedIndices: number[];
  previewCoords: [number, number][];
  originalDistanceKm: number;
  suggestedDistanceKm: number;
  savedKm: number;
  savedMinEstimate: number;
  mode: 'intermediate_only' | 'flexible_end';
}

export interface SavedFavorites {
  home: Omit<StopPoint, 'id'> | null;
  office: Omit<StopPoint, 'id'> | null;
}

export interface RecentTrip {
  id: string;
  label: string;
  stops: StopPoint[];
  savedAt: number;
}
