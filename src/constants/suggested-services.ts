import type { ReminderMode, ServiceType } from "@/types/interfaces";

type SuggestedReminderSchedule =
  | {
      mode: ReminderMode;
      triggerType: "Odometer";
      odometerInterval: number;
    }
  | {
      mode: ReminderMode;
      triggerType: "Date";
      dateIntervalMonths: number;
    }
  | {
      mode: ReminderMode;
      triggerType: "Either";
      odometerInterval: number;
      dateIntervalMonths: number;
    };

export interface SuggestedService {
  serviceType: ServiceType;
  reminder?: SuggestedReminderSchedule;
}

export const SUGGESTED_SERVICES: readonly SuggestedService[] = [
  {
    serviceType: "EngineOil",
    reminder: {
      mode: "Recurring",
      triggerType: "Either",
      odometerInterval: 5000,
      dateIntervalMonths: 6,
    },
  },
  {
    serviceType: "TimingBelt",
    reminder: {
      mode: "Recurring",
      triggerType: "Odometer",
      odometerInterval: 50000,
    },
  },
  {
    serviceType: "GearboxOil",
    reminder: {
      mode: "Recurring",
      triggerType: "Odometer",
      odometerInterval: 80000,
    },
  },
  {
    serviceType: "AlternatorBelt",
    reminder: {
      mode: "Recurring",
      triggerType: "Odometer",
      odometerInterval: 80000,
    },
  },
  {
    serviceType: "FrontBrakePads",
    reminder: {
      mode: "Recurring",
      triggerType: "Odometer",
      odometerInterval: 40000,
    },
  },
  {
    serviceType: "BackBrakePads",
    reminder: {
      mode: "Recurring",
      triggerType: "Odometer",
      odometerInterval: 60000,
    },
  },
  {
    serviceType: "Coolant",
    reminder: {
      mode: "Recurring",
      triggerType: "Either",
      odometerInterval: 100000,
      dateIntervalMonths: 36,
    },
  },
  {
    serviceType: "Thermostat",
    reminder: {
      mode: "Recurring",
      triggerType: "Odometer",
      odometerInterval: 150000,
    },
  },
  {
    serviceType: "Battery",
    reminder: {
      mode: "Recurring",
      triggerType: "Date",
      dateIntervalMonths: 24,
    },
  },
  {
    serviceType: "SparkPlug",
    reminder: {
      mode: "Recurring",
      triggerType: "Odometer",
      odometerInterval: 30000,
    },
  },
];
