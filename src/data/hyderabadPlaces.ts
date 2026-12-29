import { PlaceSuggestion } from '../types/trip';
import { HYDERABAD_METRO } from './hyderabadMetro';

// Greater Hyderabad HMDA bounding box (Shamshabad RGIA to Medchal, Patancheru to Ghatkesar)
export const HYDERABAD_BOUNDS = {
  minLat: 17.15,
  maxLat: 17.65,
  minLng: 78.15,
  maxLng: 78.75,
  center: { lat: 17.385, lng: 78.4867 },
};

export function isWithinHyderabad(lat: number, lng: number): boolean {
  return (
    lat >= HYDERABAD_BOUNDS.minLat &&
    lat <= HYDERABAD_BOUNDS.maxLat &&
    lng >= HYDERABAD_BOUNDS.minLng &&
    lng <= HYDERABAD_BOUNDS.maxLng
  );
}

// High-congestion Hyderabad traffic corridors (used for realistic peak-hour speed boost)
export const TRAFFIC_HOTSPOTS: { name: string; lat: number; lng: number; radiusKm: number }[] = [
  { name: 'HITEC City / Cyber Towers', lat: 17.4504, lng: 78.3808, radiusKm: 2.5 },
  { name: 'Gachibowli Junction', lat: 17.4401, lng: 78.3489, radiusKm: 2.5 },
  { name: 'Panjagutta / Ameerpet', lat: 17.4312, lng: 78.4482, radiusKm: 2.0 },
  { name: 'Jubilee Hills / Madhapur', lat: 17.4342, lng: 78.4045, radiusKm: 2.2 },
  { name: 'Mehdipatnam / Tolichowki', lat: 17.395, lng: 78.4312, radiusKm: 2.0 },
  { name: 'LB Nagar Crossroads', lat: 17.3497, lng: 78.5479, radiusKm: 2.0 },
  { name: 'Secunderabad Paradise', lat: 17.4418, lng: 78.4882, radiusKm: 2.0 },
];

const CURATED_LANDMARKS: PlaceSuggestion[] = [
  // IT Hubs & Business Districts
  { id: 'hitec-cyber-towers', name: 'HITEC City (Cyber Towers)', area: 'Madhapur', category: 'it', lat: 17.4504, lng: 78.3808 },
  { id: 'mindspace-raheja', name: 'Raheja Mindspace IT Park', area: 'HITEC City', category: 'it', lat: 17.4416, lng: 78.3806 },
  { id: 'gachibowli-junction', name: 'Gachibowli Junction', area: 'Gachibowli', category: 'it', lat: 17.4401, lng: 78.3489 },
  { id: 'financial-district', name: 'Financial District (Nanakramguda)', area: 'Gachibowli', category: 'it', lat: 17.4226, lng: 78.3422 },
  { id: 'waverock-sez', name: 'Waverock SEZ', area: 'Nanakramguda', category: 'it', lat: 17.4191, lng: 78.3412 },
  { id: 'dlf-cyber-city', name: 'DLF Cyber City', area: 'Gachibowli', category: 'it', lat: 17.4478, lng: 78.3563 },
  { id: 'kokapet-neopolis', name: 'Kokapet / Neopolis', area: 'West Hyderabad', category: 'it', lat: 17.3895, lng: 78.3324 },
  { id: 'kondapur-amb', name: 'Kondapur (AMB Cinemas / Sarath City Mall)', area: 'Kondapur', category: 'hub', lat: 17.4573, lng: 78.3637 },
  { id: 'madhapur-100ft', name: 'Madhapur (100 Feet Road)', area: 'Madhapur', category: 'it', lat: 17.4483, lng: 78.3915 },
  { id: 'knowledge-city', name: 'Knowledge City (T-Hub)', area: 'Raidurg', category: 'it', lat: 17.4345, lng: 78.3792 },
  { id: 'inorbit-mall', name: 'Inorbit Mall Cyberabad', area: 'Madhapur', category: 'landmark', lat: 17.4348, lng: 78.3866 },
  { id: 'ikea-hyderabad', name: 'IKEA Hyderabad', area: 'Raidurg', category: 'landmark', lat: 17.4392, lng: 78.3756 },

  // Airports, Railway & Bus Hubs
  { id: 'rgia-airport', name: 'Rajiv Gandhi International Airport (RGIA)', area: 'Shamshabad', category: 'transit', lat: 17.2403, lng: 78.4294 },
  { id: 'secunderabad-rly', name: 'Secunderabad Railway Station', area: 'Secunderabad', category: 'transit', lat: 17.4344, lng: 78.5013 },
  { id: 'nampally-rly', name: 'Hyderabad Deccan (Nampally) Station', area: 'Nampally', category: 'transit', lat: 17.3905, lng: 78.4682 },
  { id: 'kacheguda-rly', name: 'Kacheguda Railway Station', area: 'Kacheguda', category: 'transit', lat: 17.3887, lng: 78.4987 },
  { id: 'lingampally-rly', name: 'Lingampally Railway Station', area: 'Lingampally', category: 'transit', lat: 17.4832, lng: 78.3168 },
  { id: 'mgbs-bus', name: 'Mahatma Gandhi Bus Station (MGBS)', area: 'Imlibun', category: 'transit', lat: 17.3782, lng: 78.4846 },
  { id: 'jbs-bus', name: 'Jubilee Bus Station (JBS)', area: 'Secunderabad', category: 'transit', lat: 17.4494, lng: 78.4979 },

  // Central & Heritage Landmarks
  { id: 'charminar', name: 'Charminar', area: 'Old City', category: 'landmark', lat: 17.3616, lng: 78.4747 },
  { id: 'golconda-fort', name: 'Golconda Fort', area: 'Ibrahim Bagh', category: 'landmark', lat: 17.3833, lng: 78.4011 },
  { id: 'tank-bund', name: 'Tank Bund / Hussain Sagar', area: 'Central Hyderabad', category: 'landmark', lat: 17.4239, lng: 78.4738 },
  { id: 'banjara-hills', name: 'Banjara Hills (Road No. 12)', area: 'Banjara Hills', category: 'hub', lat: 17.4126, lng: 78.4426 },
  { id: 'jubilee-hills', name: 'Jubilee Hills (Road No. 36)', area: 'Jubilee Hills', category: 'hub', lat: 17.4319, lng: 78.4071 },
  { id: 'somajiguda', name: 'Somajiguda Circle', area: 'Central Hyderabad', category: 'hub', lat: 17.4265, lng: 78.4596 },
  { id: 'begumpet-airport', name: 'Begumpet (Shoppers Stop)', area: 'Begumpet', category: 'hub', lat: 17.4418, lng: 78.4631 },
  { id: 'abids', name: 'Abids GPO', area: 'Central Hyderabad', category: 'hub', lat: 17.3895, lng: 78.4762 },
  { id: 'himayatnagar', name: 'Himayatnagar', area: 'Central Hyderabad', category: 'locality', lat: 17.402, lng: 78.4847 },
  { id: 'koti', name: 'Koti Women\'s College', area: 'Koti', category: 'hub', lat: 17.3849, lng: 78.484 },
  { id: 'birla-mandir', name: 'Birla Mandir', area: 'Khairatabad', category: 'landmark', lat: 17.4062, lng: 78.4691 },
  { id: 'ramoji-film-city', name: 'Ramoji Film City Gate', area: 'Abdullapurmet', category: 'landmark', lat: 17.2543, lng: 78.6808 },

  // Major Residential & Suburban Localities
  { id: 'ameerpet-hub', name: 'Ameerpet (Maitrivanam)', area: 'Ameerpet', category: 'hub', lat: 17.4375, lng: 78.4483 },
  { id: 'mehdipatnam', name: 'Mehdipatnam (Rethibowli)', area: 'Mehdipatnam', category: 'hub', lat: 17.395, lng: 78.4312 },
  { id: 'tolichowki', name: 'Tolichowki', area: 'West Hyderabad', category: 'locality', lat: 17.3992, lng: 78.4148 },
  { id: 'manikonda', name: 'Manikonda', area: 'West Hyderabad', category: 'locality', lat: 17.4048, lng: 78.3826 },
  { id: 'attapur', name: 'Attapur (PVNR Expressway)', area: 'South-West Hyderabad', category: 'locality', lat: 17.3676, lng: 78.4317 },
  { id: 'narsingi', name: 'Narsingi', area: 'West Hyderabad', category: 'locality', lat: 17.3854, lng: 78.3619 },
  { id: 'tellapur', name: 'Tellapur', area: 'West Hyderabad', category: 'locality', lat: 17.4622, lng: 78.2921 },
  { id: 'nallagandla', name: 'Nallagandla', area: 'Serilingampally', category: 'locality', lat: 17.4666, lng: 78.3137 },
  { id: 'chandanagar', name: 'Chandanagar', area: 'North-West Hyderabad', category: 'locality', lat: 17.4945, lng: 78.3277 },
  { id: 'patancheru', name: 'Patancheru', area: 'North-West Hyderabad', category: 'locality', lat: 17.5287, lng: 78.2644 },
  { id: 'bachupally', name: 'Bachupally', area: 'North-West Hyderabad', category: 'locality', lat: 17.5459, lng: 78.3825 },
  { id: 'nizampet', name: 'Nizampet Crossroads', area: 'Kukatpally', category: 'locality', lat: 17.5159, lng: 78.3827 },
  { id: 'pragathi-nagar', name: 'Pragathi Nagar', area: 'Kukatpally', category: 'locality', lat: 17.5174, lng: 78.3977 },
  { id: 'kukatpally-forum', name: 'Nexus Hyderabad Mall (KPHB)', area: 'Kukatpally', category: 'landmark', lat: 17.4841, lng: 78.3894 },
  { id: 'kompally', name: 'Kompally', area: 'North Hyderabad', category: 'locality', lat: 17.543, lng: 78.4864 },
  { id: 'alwal', name: 'Alwal', area: 'Secunderabad', category: 'locality', lat: 17.5034, lng: 78.5048 },
  { id: 'bowenpally', name: 'Bowenpally', area: 'Secunderabad', category: 'locality', lat: 17.4694, lng: 78.477 },
  { id: 'trimulgherry', name: 'Trimulgherry Crossroads', area: 'Secunderabad', category: 'locality', lat: 17.4754, lng: 78.5076 },
  { id: 'sainikpuri', name: 'Sainikpuri', area: 'North-East Hyderabad', category: 'locality', lat: 17.4898, lng: 78.5504 },
  { id: 'ec-il', name: 'ECIL X Roads', area: 'North-East Hyderabad', category: 'hub', lat: 17.4716, lng: 78.5724 },
  { id: 'malkajgiri', name: 'Malkajgiri', area: 'Secunderabad', category: 'locality', lat: 17.4488, lng: 78.5327 },
  { id: 'uppal-x-roads', name: 'Uppal Ring Road', area: 'East Hyderabad', category: 'hub', lat: 17.4058, lng: 78.5591 },
  { id: 'boduppal', name: 'Boduppal', area: 'East Hyderabad', category: 'locality', lat: 17.4126, lng: 78.5892 },
  { id: 'pocharam-infosys', name: 'Pocharam (Infosys Campus)', area: 'East Hyderabad', category: 'it', lat: 17.4342, lng: 78.6471 },
  { id: 'dilsukhnagar-hub', name: 'Dilsukhnagar Bus Stand', area: 'South-East Hyderabad', category: 'hub', lat: 17.3688, lng: 78.5247 },
  { id: 'kothapet', name: 'Kothapet', area: 'South-East Hyderabad', category: 'locality', lat: 17.3724, lng: 78.5456 },
  { id: 'vanasthalipuram', name: 'Vanasthalipuram', area: 'South-East Hyderabad', category: 'locality', lat: 17.3292, lng: 78.5679 },
  { id: 'santosh-nagar', name: 'Santosh Nagar', area: 'South Hyderabad', category: 'locality', lat: 17.3484, lng: 78.5071 },
  { id: 'shamshabad-town', name: 'Shamshabad Town', area: 'South Hyderabad', category: 'locality', lat: 17.2615, lng: 78.3879 },
  { id: 'rajendranagar', name: 'Rajendranagar', area: 'South-West Hyderabad', category: 'locality', lat: 17.3269, lng: 78.4017 },
  { id: 'osmania-univ', name: 'Osmania University', area: 'Tarnaka', category: 'landmark', lat: 17.4135, lng: 78.5287 },
  { id: 'uoh-gachibowli', name: 'University of Hyderabad (HCU)', area: 'Gachibowli', category: 'landmark', lat: 17.4569, lng: 78.3264 },
  { id: 'iiit-hyderabad', name: 'IIIT Hyderabad', area: 'Gachibowli', category: 'landmark', lat: 17.445, lng: 78.3498 },
  { id: 'isb-hyderabad', name: 'ISB Hyderabad', area: 'Gachibowli', category: 'landmark', lat: 17.4357, lng: 78.3407 },
  { id: 'apollo-jubilee', name: 'Apollo Hospitals Jubilee Hills', area: 'Jubilee Hills', category: 'landmark', lat: 17.4152, lng: 78.4128 },
  { id: 'aig-hospitals', name: 'AIG Hospitals', area: 'Gachibowli', category: 'landmark', lat: 17.4437, lng: 78.366 },
];

const METRO_AS_PLACES: PlaceSuggestion[] = HYDERABAD_METRO.stations.map((s) => ({
  id: `metro-${s.id}`,
  name: `${s.name} Metro Station`,
  area: `${s.lines.join(' & ')} Line`,
  category: 'metro',
  lat: s.lat,
  lng: s.lng,
}));

export const ALL_LOCAL_PLACES: PlaceSuggestion[] = [...CURATED_LANDMARKS, ...METRO_AS_PLACES];

export function searchLocalPlaces(query: string, limit = 8): PlaceSuggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return CURATED_LANDMARKS.slice(0, limit);
  }
  const scored = ALL_LOCAL_PLACES.map((p) => {
    const nameL = p.name.toLowerCase();
    const areaL = p.area.toLowerCase();
    let score = 0;
    if (nameL === q) score = 100;
    else if (nameL.startsWith(q)) score = 80;
    else if (nameL.includes(q)) score = 60;
    else if (areaL.includes(q)) score = 40;
    else {
      // Token match
      const tokens = q.split(/\s+/).filter(Boolean);
      if (tokens.length > 1 && tokens.every((t) => nameL.includes(t) || areaL.includes(t))) {
        score = 50;
      }
    }
    return { p, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.p.name.localeCompare(b.p.name));

  return scored.slice(0, limit).map((item) => item.p);
}
