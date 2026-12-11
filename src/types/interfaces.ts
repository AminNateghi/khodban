import type {
  expensesRecords,
  fuelsRecords,
  remindersRecords,
  servicesRecords,
  tripPointsRecords,
  tripsRecords,
  vehiclesRecords,
} from "@/db/schema";
import type { TranslationKey } from "@/languages/useTranslation";

export type ServiceDto = typeof servicesRecords.$inferSelect;
export type FuelDto = typeof fuelsRecords.$inferSelect;
export type ExpenseDto = typeof expensesRecords.$inferSelect;
export type ReminderRecordDto = typeof remindersRecords.$inferSelect;
export type ReminderDto = ReminderRecordDto & {
  service: ServiceDto | null;
  expense: ExpenseDto | null;
  startDate: Date | null;
  startOdometer: number | null;
};
export type ReminderSettingsDto = Pick<
  ReminderRecordDto,
  | "serviceType"
  | "expenseType"
  | "mode"
  | "triggerType"
  | "odometerInterval"
  | "dateIntervalMonths"
  | "active"
  | "note"
>;
export type VehicleDto = typeof vehiclesRecords.$inferSelect;
export type VehicleInsert = typeof vehiclesRecords.$inferInsert;
export type TripStatus = "active" | "completed";
export type TripDto = typeof tripsRecords.$inferSelect;
export type TripPointDto = typeof tripPointsRecords.$inferSelect;

export type ServiceType =
  | "Other"
  | "GroupEngine"
  | "GroupGearbox"
  | "GroupBody"
  | "GroupUndercarriage"
  | "GroupSuspension"
  | "GroupSteeringSystem"
  | "GroupRadiatorSystem"
  | "GroupElectrical"
  | "GroupOthers"
  | "FuelAdditive"
  | "EngineRepair"
  | "EngineOil"
  | "TimingBelt"
  | "CylinderHeadGasket"
  | "SparkPlug"
  | "AirFilter"
  | "FuelFilter"
  | "CabinFilter"
  | "GearboxRepair"
  | "GearboxOil"
  | "ClutchPlate"
  | "DifferentialOil"
  | "BodySmoothing"
  | "BodyPainting"
  | "BumperMaking"
  | "Glass"
  | "Wiper"
  | "CarWash"
  | "BodyCover"
  | "SeatRepair"
  | "Silencing"
  | "FrontSystem"
  | "AxlesSystem"
  | "SuspensionSystem"
  | "ExhaustSystem"
  | "Catalyst"
  | "FrontBrakePads"
  | "BackBrakePads"
  | "BrakeOil"
  | "Tires"
  | "TiresRepair"
  | "Ring"
  | "SteeringRepair"
  | "HydraulicOil"
  | "RadiatorRepair"
  | "AirConditioning"
  | "Coolant"
  | "Thermostat"
  | "GasCharging"
  | "ElectricalRepair"
  | "Battery"
  | "Alternator"
  | "AlternatorBelt"
  | "Lamp"
  | "VideoSound"
  | "Tuning";

export type ExpenseType =
  | "Reimbursement"
  | "Fine"
  | "Tolls"
  | "Tax"
  | "Parking"
  | "Registration"
  | "CertificateRenewal"
  | "TechnicalInspection"
  | "InsuranceSecondPerson"
  | "InsuranceBody"
  | "Other";

export type ReminderDependent = "Service" | "Expense";
export type ReminderMode = "OneTime" | "Recurring";
export type ReminderTriggerType = "Odometer" | "Date" | "Either";
export type FuelTank = "First" | "Second";
export type FuelType =
  | "Gasoline"
  | "Diesel"
  | "CNG/LPG"
  | "Electric"
  | "Hybrid"
  | "Other";
export type VehicleType =
  | "Car"
  | "Motorcycle"
  | "Truck"
  | "Bus"
  | "Tractor"
  | "Other";
export type FuelUnit =
  | "GroupEn"
  | "Liters"
  | "L"
  | "Gallons"
  | "gal"
  | "Kilowatt"
  | "Kilogram"
  | "Kg"
  | "GroupFa"
  | "faLiters"
  | "faL"
  | "faGallons"
  | "faGal"
  | "faKilowatt"
  | "faKilogram"
  | "faKg";
export type CurrencySymbol =
  | "GroupEn"
  | "DollarSign"
  | "EuroSign"
  | "GroupFa"
  | "faToman"
  | "faRial"
  | "faDollar"
  | "faEuro";
export type DistanceUnit =
  | "GroupEn"
  | "Kilometers"
  | "km"
  | "Miles"
  | "mi"
  | "GroupFa"
  | "faKilometers"
  | "faKm"
  | "faMiles"
  | "faMi";

export interface CarStats {
  totalKm: number;
  avgKmPerLiter: number;
  totalFuelCost: number;
  totalServiceCost: number;
  totalExpenses: number;
  nextServiceDue: string | null;
}

export interface ServiceOptionProps {
  value: ServiceType;
  label: string;
  isGroup?: boolean;
}

export interface ExpenseOptionProps {
  value: ExpenseType;
  label: string;
  isGroup?: boolean;
}

export interface ReminderModeOptionProps {
  value: ReminderMode;
  label: string;
  isGroup?: boolean;
}

export interface ReminderDependentOptionProps {
  value: "Service" | "Expense";
  label: string;
  isGroup?: boolean;
}

export interface ReminderDateIntervalMonthsProps {
  value: string;
  label: string;
  isGroup?: boolean;
}

export interface ReminderTriggerTypeProps {
  value: ReminderTriggerType;
  label: string;
  isGroup?: boolean;
}

export interface VehicleFuelOptionProps {
  value: FuelType;
  label: string;
  isGroup?: boolean;
}

export interface VehicleTypeOptionProps {
  value: VehicleType;
  label: string;
  isGroup?: boolean;
}

export interface FuelUnitOptionProps {
  value: FuelUnit;
  label: string;
  isGroup?: boolean;
}

export interface CurrencySymbolOptionProps {
  value: CurrencySymbol;
  label: string;
  isGroup?: boolean;
}
export interface DistanceUnitOptionProps {
  value: DistanceUnit;
  label: string;
  isGroup?: boolean;
}

export function serviceTypeOptions(
  t: (key: TranslationKey) => string,
): ServiceOptionProps[] {
  return [
    {
      value: "GroupEngine",
      label: t("serviceType.GroupEngine"),
      isGroup: true,
    },
    { value: "EngineRepair", label: t("serviceType.EngineRepair") },
    { value: "EngineOil", label: t("serviceType.EngineOil") },
    { value: "TimingBelt", label: t("serviceType.TimingBelt") },
    { value: "CylinderHeadGasket", label: t("serviceType.CylinderHeadGasket") },
    { value: "SparkPlug", label: t("serviceType.SparkPlug") },
    { value: "FuelAdditive", label: t("serviceType.FuelAdditive") },

    { value: "AirFilter", label: t("serviceType.AirFilter") },
    { value: "FuelFilter", label: t("serviceType.FuelFilter") },
    { value: "CabinFilter", label: t("serviceType.CabinFilter") },

    {
      value: "GroupGearbox",
      label: t("serviceType.GroupGearbox"),
      isGroup: true,
    },
    { value: "GearboxRepair", label: t("serviceType.GearboxRepair") },
    { value: "GearboxOil", label: t("serviceType.GearboxOil") },
    { value: "ClutchPlate", label: t("serviceType.ClutchPlate") },
    { value: "DifferentialOil", label: t("serviceType.DifferentialOil") },

    { value: "GroupBody", label: t("serviceType.GroupBody"), isGroup: true },
    { value: "BodySmoothing", label: t("serviceType.BodySmoothing") },
    { value: "BodyPainting", label: t("serviceType.BodyPainting") },
    { value: "BumperMaking", label: t("serviceType.BumperMaking") },
    { value: "Glass", label: t("serviceType.Glass") },
    { value: "Wiper", label: t("serviceType.Wiper") },
    { value: "CarWash", label: t("serviceType.CarWash") },
    { value: "BodyCover", label: t("serviceType.BodyCover") },
    { value: "SeatRepair", label: t("serviceType.SeatRepair") },
    { value: "Silencing", label: t("serviceType.Silencing") },

    {
      value: "GroupUndercarriage",
      label: t("serviceType.GroupUndercarriage"),
      isGroup: true,
    },
    { value: "FrontSystem", label: t("serviceType.FrontSystem") },
    { value: "AxlesSystem", label: t("serviceType.AxlesSystem") },
    { value: "SuspensionSystem", label: t("serviceType.SuspensionSystem") },
    { value: "ExhaustSystem", label: t("serviceType.ExhaustSystem") },
    { value: "Catalyst", label: t("serviceType.Catalyst") },

    {
      value: "GroupSuspension",
      label: t("serviceType.GroupSuspension"),
      isGroup: true,
    },
    { value: "FrontBrakePads", label: t("serviceType.FrontBrakePads") },
    { value: "BackBrakePads", label: t("serviceType.BackBrakePads") },
    { value: "BrakeOil", label: t("serviceType.BrakeOil") },

    {
      value: "GroupRadiatorSystem",
      label: t("serviceType.GroupRadiatorSystem"),
      isGroup: true,
    },
    { value: "RadiatorRepair", label: t("serviceType.RadiatorRepair") },
    { value: "AirConditioning", label: t("serviceType.AirConditioning") },
    { value: "Coolant", label: t("serviceType.Coolant") },
    { value: "Thermostat", label: t("serviceType.Thermostat") },
    { value: "GasCharging", label: t("serviceType.GasCharging") },

    {
      value: "GroupSteeringSystem",
      label: t("serviceType.GroupSteeringSystem"),
      isGroup: true,
    },
    { value: "SteeringRepair", label: t("serviceType.SteeringRepair") },
    { value: "HydraulicOil", label: t("serviceType.HydraulicOil") },
    { value: "Tires", label: t("serviceType.Tires") },
    { value: "TiresRepair", label: t("serviceType.TiresRepair") },
    { value: "Ring", label: t("serviceType.Ring") },

    {
      value: "GroupElectrical",
      label: t("serviceType.GroupElectrical"),
      isGroup: true,
    },
    { value: "Battery", label: t("serviceType.Battery") },
    { value: "Alternator", label: t("serviceType.Alternator") },
    { value: "AlternatorBelt", label: t("serviceType.AlternatorBelt") },
    { value: "Lamp", label: t("serviceType.Lamp") },
    { value: "VideoSound", label: t("serviceType.VideoSound") },
    { value: "ElectricalRepair", label: t("serviceType.ElectricalRepair") },

    {
      value: "GroupOthers",
      label: t("serviceType.GroupOthers"),
      isGroup: true,
    },
    { value: "Tuning", label: t("serviceType.Tuning") },
    { value: "Other", label: t("serviceType.Other") },
  ];
}

export function expenseTypeOptions(
  t: (key: TranslationKey) => string,
): ExpenseOptionProps[] {
  return [
    { value: "Reimbursement", label: t("expenseType.Reimbursement") },
    { value: "Fine", label: t("expenseType.Fine") },
    { value: "Tolls", label: t("expenseType.Tolls") },
    { value: "Tax", label: t("expenseType.Tax") },
    { value: "Parking", label: t("expenseType.Parking") },
    { value: "Registration", label: t("expenseType.Registration") },
    { value: "CertificateRenewal", label: t("expenseType.CertificateRenewal") },
    {
      value: "TechnicalInspection",
      label: t("expenseType.TechnicalInspection"),
    },
    {
      value: "InsuranceSecondPerson",
      label: t("expenseType.InsuranceSecondPerson"),
    },
    { value: "InsuranceBody", label: t("expenseType.InsuranceBody") },
    { value: "Other", label: t(`expenseType.Other`) },
  ];
}

export function reminderModeOptions(
  t: (key: TranslationKey) => string,
): ReminderModeOptionProps[] {
  return [
    { value: "OneTime", label: t("reminderMode.OneTime") },
    { value: "Recurring", label: t("reminderMode.Recurring") },
  ];
}

export function reminderDependentOptions(
  t: (key: TranslationKey) => string,
): ReminderDependentOptionProps[] {
  return [
    { value: "Service", label: t("reminderDependent.Service") },
    { value: "Expense", label: t("reminderDependent.Expense") },
  ];
}

export function reminderTriggerTypeOptions(
  t: (key: TranslationKey) => string,
): ReminderTriggerTypeProps[] {
  return [
    { value: "Date", label: t("reminderTriggerType.Date") },
    { value: "Odometer", label: t("reminderTriggerType.Odometer") },
    { value: "Either", label: t("reminderTriggerType.Either") },
  ];
}

export function reminderDateIntervalMonths(
  t: (key: TranslationKey) => string,
): ReminderDateIntervalMonthsProps[] {
  return [
    { value: "1", label: t("reminderDateInterval.m1") },
    { value: "3", label: t("reminderDateInterval.m3") },
    { value: "6", label: t("reminderDateInterval.m6") },
    { value: "9", label: t("reminderDateInterval.m9") },
    { value: "12", label: t("reminderDateInterval.m12") },
    { value: "18", label: t("reminderDateInterval.m18") },
    { value: "24", label: t("reminderDateInterval.m24") },
    { value: "36", label: t("reminderDateInterval.m36") },
    { value: "48", label: t("reminderDateInterval.m48") },
    { value: "60", label: t("reminderDateInterval.m60") },
  ];
}

export function vehicleFuelTypeOptions(
  t: (key: TranslationKey) => string,
): VehicleFuelOptionProps[] {
  return [
    { value: "Gasoline", label: t("vehicles.gasoline") },
    { value: "Diesel", label: t("vehicles.diesel") },
    { value: "CNG/LPG", label: t("vehicles.cng-lpg") },
    { value: "Electric", label: t("vehicles.electric") },
    { value: "Hybrid", label: t("vehicles.hybrid") },
    { value: "Other", label: t("vehicles.otherFuel") },
  ];
}

export function vehicleTypeOptions(
  t: (key: TranslationKey) => string,
): VehicleTypeOptionProps[] {
  return [
    { value: "Car", label: t("vehicles.car") },
    { value: "Motorcycle", label: t("vehicles.motorcycle") },
    { value: "Truck", label: t("vehicles.truck") },
    { value: "Bus", label: t("vehicles.bus") },
    { value: "Tractor", label: t("vehicles.tractor") },
    { value: "Other", label: t("vehicles.otherVehicle") },
  ];
}

export function fuelUnitOptions(
  t: (key: TranslationKey) => string,
): FuelUnitOptionProps[] {
  return [
    {
      value: "GroupEn",
      label: t("fuelUnit.GroupEn"),
      isGroup: true,
    },
    { value: "Liters", label: t("fuelUnit.Liters") },
    { value: "L", label: t("fuelUnit.L") },
    { value: "Gallons", label: t("fuelUnit.Gallons") },
    { value: "gal", label: t("fuelUnit.gal") },
    { value: "Kilowatt", label: t("fuelUnit.Kilowatt") },
    { value: "Kilogram", label: t("fuelUnit.Kilogram") },
    { value: "Kg", label: t("fuelUnit.Kg") },
    {
      value: "GroupFa",
      label: t("fuelUnit.GroupFa"),
      isGroup: true,
    },
    { value: "faLiters", label: t("fuelUnit.faLiters") },
    { value: "faL", label: t("fuelUnit.faL") },
    { value: "faGallons", label: t("fuelUnit.faGallons") },
    { value: "faGal", label: t("fuelUnit.faGal") },
    { value: "faKilowatt", label: t("fuelUnit.faKilowatt") },
    { value: "faKilogram", label: t("fuelUnit.faKilogram") },
    { value: "faKg", label: t("fuelUnit.faKg") },
  ];
}

export function currencySymbolOptions(
  t: (key: TranslationKey) => string,
): CurrencySymbolOptionProps[] {
  return [
    {
      value: "GroupEn",
      label: t("currencySymbol.GroupEn"),
      isGroup: true,
    },
    { value: "DollarSign", label: t("currencySymbol.DollarSign") },
    { value: "EuroSign", label: t("currencySymbol.EuroSign") },
    {
      value: "GroupFa",
      label: t("currencySymbol.GroupFa"),
      isGroup: true,
    },
    { value: "faToman", label: t("currencySymbol.faToman") },
    { value: "faRial", label: t("currencySymbol.faRial") },
    { value: "faDollar", label: t("currencySymbol.faDollar") },
    { value: "faEuro", label: t("currencySymbol.faEuro") },
  ];
}

export function distanceUnitOptions(
  t: (key: TranslationKey) => string,
): DistanceUnitOptionProps[] {
  return [
    {
      value: "GroupEn",
      label: t("distanceUnit.GroupEn"),
      isGroup: true,
    },
    { value: "Kilometers", label: t("distanceUnit.Kilometers") },
    { value: "km", label: t("distanceUnit.km") },
    { value: "Miles", label: t("distanceUnit.Miles") },
    { value: "mi", label: t("distanceUnit.mi") },
    {
      value: "GroupFa",
      label: t("distanceUnit.GroupFa"),
      isGroup: true,
    },
    { value: "faKilometers", label: t("distanceUnit.faKilometers") },
    { value: "faKm", label: t("distanceUnit.faKm") },
    { value: "faMiles", label: t("distanceUnit.faMiles") },
    { value: "faMi", label: t("distanceUnit.faMi") },
  ];
}

export type LanguageType = "en" | "fa";

export const LANGUAGE_TYPE: { value: LanguageType; label: string }[] = [
  { value: "fa", label: "Persian (فارسی)" },
  { value: "en", label: "English" },
];

export const getServiceTypeTitle = (
  serviceType: string | string[],
  t: (key: TranslationKey) => string,
) => {
  const options = serviceTypeOptions(t);
  const serviceTypes = Array.isArray(serviceType) ? serviceType : [serviceType];
  return (
    serviceTypes
      .map((type) => options.find((option) => option.value === type)?.label)
      .filter((label): label is string => !!label)
      .join(", ") || "-"
  );
};

export const getExpenseTypeTitle = (
  expenseType: string,
  t: (key: TranslationKey) => string,
) => expenseTypeOptions(t).find((s) => s.value === expenseType)?.label || "-";
