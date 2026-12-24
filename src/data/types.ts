export interface Company {
  cin: string;
  name: string;
  /** null when the CSV has no former name. */
  oldName: string | null;
  state: string;
  /** ISO date (YYYY-MM-DD), kept as text to avoid timezone shifts. */
  incorporated: string;
  status: string;
  paidUpCapitalInr: number;
}
