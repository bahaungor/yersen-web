import { api } from '@/lib/http';
import { queryOptions } from '@tanstack/react-query';

// --- DEFINE & EXPORT TYPES ---
export type Vehicle = {
  id: string;
  bodyNo: string;
  assyNo: string;
  model: string;
  ngCount: number;
  inspectionCount: number;
  cvqsErrorCount: number;
};

export type Inspection = {
  part: string;
  std: string;
  pred: string;
  judgement: 'OK' | 'NG' | '';
};

export type VehicleDetail = Vehicle & {
  inspections: Inspection[];
  prevBodyNo: string | null;
  nextBodyNo: string | null;
};

// -- DEFINE SERVER CALLS & ADD OPTIONAL CANCEL SIGNAL TO GET REQUESTS --
export const getVehicles = (signal?: AbortSignal) =>
  api<Vehicle[]>('/vehicles', { signal });

export type VehicleFilters = Partial<Pick<Vehicle, 'bodyNo' | 'assyNo' | 'model'>>;

export const getFilteredVehicles = (filters: VehicleFilters, signal?: AbortSignal) => {
  const query = new URLSearchParams(
    Object.entries(filters).filter((e): e is [string, string] => !!e[1]),
  );
  return api<Vehicle[]>(`/vehicles?${query}`, { signal });
};

export const getVehicle = (bodyNo: string, signal?: AbortSignal) =>
  api<VehicleDetail>(`/vehicles/${encodeURIComponent(bodyNo)}`, { signal });

export const judge = ({
  bodyNo,
  part,
  judgement,
}: {
  bodyNo: string;
  part: string;
  judgement: 'OK' | 'NG';
}) =>
  api<VehicleDetail>(
    `/vehicles/${encodeURIComponent(bodyNo)}/inspections/${encodeURIComponent(part)}`,
    {
      method: 'PATCH',
      json: { judgement },
    },
  );

//-- DEFINE QUERIES FOR READS (CACHED/RETRIED/REFRESHED. USED BY LOADER) --
export const vehiclesQuery = () =>
  queryOptions({
    queryKey: ['vehicles'],
    queryFn: ({ signal }) => getVehicles(signal),
  });

export const vehicleQuery = (bodyNo: string) =>
  queryOptions({
    queryKey: ['vehicles', bodyNo],
    queryFn: ({ signal }) => getVehicle(bodyNo, signal),
  });

export const filteredVehiclesQuery = (filters: VehicleFilters) =>
  queryOptions({
    queryKey: ['vehicles', filters],
    queryFn: ({ signal }) => getFilteredVehicles(filters, signal),
  });