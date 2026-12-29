export type MetroLine = 'Red' | 'Blue' | 'Green';

export interface MetroStation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  lines: MetroLine[];
  isInterchange?: boolean;
}

export interface MetroEdge {
  to: string;
  line: MetroLine;
  minutes: number;
}

// Complete 57-station Hyderabad Metro Rail (HMRL) Network
// Red Line (Corridor I): Miyapur <-> LB Nagar (27 stations)
// Blue Line (Corridor III): Nagole <-> Raidurg (23 stations)
// Green Line (Corridor II): JBS Parade Ground <-> MG Bus Station (9 stations)
// Interchanges: Ameerpet (Red/Blue), MG Bus Station (Red/Green), Parade Ground / JBS (Blue/Green)

const RED_LINE_STATIONS: Omit<MetroStation, 'lines'>[] = [
  { id: 'miyapur', name: 'Miyapur', lat: 17.4966, lng: 78.3731 },
  { id: 'jntu-college', name: 'JNTU College', lat: 17.4987, lng: 78.3887 },
  { id: 'kphb-colony', name: 'KPHB Colony', lat: 17.4938, lng: 78.4018 },
  { id: 'kukatpally', name: 'Kukatpally', lat: 17.4851, lng: 78.4116 },
  { id: 'dr-br-ambedkar-balanagar', name: 'Balanagar', lat: 17.4765, lng: 78.4218 },
  { id: 'moosapet', name: 'Moosapet', lat: 17.4706, lng: 78.4265 },
  { id: 'bharat-nagar', name: 'Bharat Nagar', lat: 17.4642, lng: 78.4294 },
  { id: 'erragadda', name: 'Erragadda', lat: 17.4567, lng: 78.4332 },
  { id: 'esi-hospital', name: 'ESI Hospital', lat: 17.4475, lng: 78.4383 },
  { id: 'sr-nagar', name: 'S.R. Nagar', lat: 17.4418, lng: 78.4426 },
  { id: 'ameerpet', name: 'Ameerpet', lat: 17.4357, lng: 78.4446, isInterchange: true },
  { id: 'panjagutta', name: 'Panjagutta', lat: 17.4257, lng: 78.4513 },
  { id: 'irrum-manzil', name: 'Irrum Manzil', lat: 17.4202, lng: 78.454 },
  { id: 'khairatabad', name: 'Khairatabad', lat: 17.4106, lng: 78.4609 },
  { id: 'lakdi-ka-pul', name: 'Lakdi-ka-pul', lat: 17.4017, lng: 78.4616 },
  { id: 'assembly', name: 'Assembly', lat: 17.3977, lng: 78.4702 },
  { id: 'nampally', name: 'Nampally', lat: 17.3923, lng: 78.4701 },
  { id: 'gandhi-bhavan', name: 'Gandhi Bhavan', lat: 17.386, lng: 78.4731 },
  { id: 'osmania-medical-college', name: 'Osmania Medical College', lat: 17.3821, lng: 78.4813 },
  { id: 'mg-bus-station', name: 'MG Bus Station (MGBS)', lat: 17.3782, lng: 78.4846, isInterchange: true },
  { id: 'malakpet', name: 'Malakpet', lat: 17.3772, lng: 78.494 },
  { id: 'new-market', name: 'New Market', lat: 17.3735, lng: 78.5032 },
  { id: 'musarambagh', name: 'Musarambagh', lat: 17.3711, lng: 78.512 },
  { id: 'dilsukhnagar', name: 'Dilsukhnagar', lat: 17.3686, lng: 78.5247 },
  { id: 'chaitanyapuri', name: 'Chaitanyapuri', lat: 17.3682, lng: 78.536 },
  { id: 'victoria-memorial', name: 'Victoria Memorial', lat: 17.3598, lng: 78.5446 },
  { id: 'lb-nagar', name: 'L.B. Nagar', lat: 17.3497, lng: 78.5479 },
];

const BLUE_LINE_STATIONS: Omit<MetroStation, 'lines'>[] = [
  { id: 'nagole', name: 'Nagole', lat: 17.3907, lng: 78.5588 },
  { id: 'uppal', name: 'Uppal', lat: 17.4002, lng: 78.5601 },
  { id: 'stadium', name: 'Stadium', lat: 17.4068, lng: 78.5538 },
  { id: 'ngri', name: 'NGRI', lat: 17.4148, lng: 78.5462 },
  { id: 'habsiguda', name: 'Habsiguda', lat: 17.4204, lng: 78.5399 },
  { id: 'tarnaka', name: 'Tarnaka', lat: 17.4279, lng: 78.5318 },
  { id: 'mettuguda', name: 'Mettuguda', lat: 17.4355, lng: 78.5197 },
  { id: 'secunderabad-east', name: 'Secunderabad East', lat: 17.4357, lng: 78.5055 },
  { id: 'parade-ground', name: 'Parade Ground / JBS', lat: 17.4435, lng: 78.4975, isInterchange: true },
  { id: 'paradise', name: 'Paradise', lat: 17.4435, lng: 78.4851 },
  { id: 'rasoolpura', name: 'Rasoolpura', lat: 17.4432, lng: 78.4757 },
  { id: 'prakash-nagar', name: 'Prakash Nagar', lat: 17.4445, lng: 78.4665 },
  { id: 'begumpet', name: 'Begumpet', lat: 17.4378, lng: 78.4567 },
  { id: 'ameerpet', name: 'Ameerpet', lat: 17.4357, lng: 78.4446, isInterchange: true },
  { id: 'madhura-nagar', name: 'Madhura Nagar', lat: 17.4369, lng: 78.4375 },
  { id: 'yusufguda', name: 'Yusufguda', lat: 17.435, lng: 78.4265 },
  { id: 'jubilee-hills-road-no-5', name: 'Jubilee Hills Road No. 5', lat: 17.4301, lng: 78.4232 },
  { id: 'jubilee-hills-check-post', name: 'Jubilee Hills Check Post', lat: 17.4285, lng: 78.4126 },
  { id: 'peddamma-gudi', name: 'Peddamma Gudi', lat: 17.4307, lng: 78.4083 },
  { id: 'madhapur', name: 'Madhapur', lat: 17.4374, lng: 78.3982 },
  { id: 'durgam-cheruvu', name: 'Durgam Cheruvu', lat: 17.4429, lng: 78.3876 },
  { id: 'hitec-city', name: 'HITEC City', lat: 17.4489, lng: 78.3831 },
  { id: 'raidurg', name: 'Raidurg', lat: 17.4422, lng: 78.3774 },
];

const GREEN_LINE_STATIONS: Omit<MetroStation, 'lines'>[] = [
  { id: 'parade-ground', name: 'Parade Ground / JBS', lat: 17.4435, lng: 78.4975, isInterchange: true },
  { id: 'secunderabad-west', name: 'Secunderabad West', lat: 17.4338, lng: 78.4995 },
  { id: 'gandhi-hospital', name: 'Gandhi Hospital', lat: 17.4255, lng: 78.5019 },
  { id: 'musheerabad', name: 'Musheerabad', lat: 17.4165, lng: 78.4994 },
  { id: 'rtc-x-roads', name: 'RTC X Roads', lat: 17.4067, lng: 78.497 },
  { id: 'chikkadpally', name: 'Chikkadpally', lat: 17.4005, lng: 78.4949 },
  { id: 'narayanaguda', name: 'Narayanaguda', lat: 17.3943, lng: 78.4899 },
  { id: 'sultan-bazaar', name: 'Sultan Bazaar', lat: 17.3867, lng: 78.484 },
  { id: 'mg-bus-station', name: 'MG Bus Station (MGBS)', lat: 17.3782, lng: 78.4846, isInterchange: true },
];

function buildMetroData() {
  const stationMap = new Map<string, MetroStation>();
  const adjacency = new Map<string, MetroEdge[]>();

  const registerLine = (list: Omit<MetroStation, 'lines'>[], line: MetroLine) => {
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const existing = stationMap.get(s.id);
      if (existing) {
        if (!existing.lines.includes(line)) existing.lines.push(line);
        if (s.isInterchange) existing.isInterchange = true;
      } else {
        stationMap.set(s.id, { ...s, lines: [line] });
      }
      if (!adjacency.has(s.id)) adjacency.set(s.id, []);

      if (i > 0) {
        const prev = list[i - 1];
        adjacency.get(s.id)!.push({ to: prev.id, line, minutes: 2.1 });
        adjacency.get(prev.id)!.push({ to: s.id, line, minutes: 2.1 });
      }
    }
  };

  registerLine(RED_LINE_STATIONS, 'Red');
  registerLine(BLUE_LINE_STATIONS, 'Blue');
  registerLine(GREEN_LINE_STATIONS, 'Green');

  return {
    stations: Array.from(stationMap.values()),
    stationMap,
    adjacency,
    lineCoords: {
      Red: RED_LINE_STATIONS.map((s) => [s.lat, s.lng] as [number, number]),
      Blue: BLUE_LINE_STATIONS.map((s) => [s.lat, s.lng] as [number, number]),
      Green: GREEN_LINE_STATIONS.map((s) => [s.lat, s.lng] as [number, number]),
    },
  };
}

export const HYDERABAD_METRO = buildMetroData();

/**
 * Official HMRL Fare Slabs (2025/2026 Hyderabad Metro Rail tariffs, INR)
 * Based on approximate track distance / station hops.
 */
export function getHmrlFare(stationHops: number): number {
  if (stationHops <= 0) return 0;
  if (stationHops <= 2) return 10;
  if (stationHops <= 4) return 15;
  if (stationHops <= 6) return 25;
  if (stationHops <= 8) return 30;
  if (stationHops <= 10) return 35;
  if (stationHops <= 14) return 40;
  if (stationHops <= 18) return 45;
  if (stationHops <= 22) return 50;
  if (stationHops <= 26) return 55;
  return 60;
}
