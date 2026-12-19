import type { Record, WeightUnits } from "../../../../db";

export interface RecordsBottomSheetData {
  records: Record[];
  units: WeightUnits;
}