declare module "all-the-cities" {
  const cities: Array<{
    cityId: number;
    name: string;
    altName: string;
    country: string;
    adminCode: string;
    population: number;
    loc: { coordinates: [lng: number, lat: number] };
  }>;
  export default cities;
}

declare module "tz-lookup" {
  export default function tzLookup(lat: number, lng: number): string;
}
