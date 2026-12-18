import { sql } from "drizzle-orm";
import {
  check,
  integer,
  index,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import type {
  ReminderMode,
  ReminderTriggerType,
  ExpenseType,
  FuelTank,
  FuelType,
  LanguageType,
  ServiceType,
  TripStatus,
  VehicleType,
} from "@/types/interfaces";
import {
  DEFAULT_CURRENCY_SYMBOL,
  DEFAULT_DISTANCE_UNIT,
  DEFAULT_FUEL_UNIT,
  DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS,
} from "@/constants/default-values";

export const profileRecords = sqliteTable("profile", {
  id: integer("id").primaryKey(),
  fullName: text("full_name").default("-"),
  activeVehicleId: integer("active_vehicle_id").notNull().default(1),
  language: text("language").$type<LanguageType>().default("fa"),
  onboarding: integer("onboarding", { mode: "boolean" })
    .notNull()
    .default(false),
  maintenanceNotificationsEnabled: integer(
    "maintenance_notifications_enabled",
    {
      mode: "boolean",
    },
  )
    .notNull()
    .default(false),
  maintenanceNotificationIntervalDays: integer(
    "maintenance_notification_interval_days",
  )
    .notNull()
    .default(4),
  maintenanceNotificationTime: text("maintenance_notification_time")
    .notNull()
    .default("10:00"),
  maintenanceNotificationNextAt: integer("maintenance_notification_next_at"),
  reminderNotificationsEnabled: integer("reminder_notifications_enabled", {
    mode: "boolean",
  })
    .notNull()
    .default(true),
  tripSamplingIntervalSeconds: integer("trip_sampling_interval_seconds")
    .notNull()
    .default(DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS),
  keepScreenAwakeDuringTrip: integer("keep_screen_awake_during_trip", {
    mode: "boolean",
  })
    .notNull()
    .default(true),
});

export const vehiclesRecords = sqliteTable("vehicles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  customName: text("custom_name").notNull(),
  makeModel: text("make_model"),
  year: integer("year"),
  purchaseDate: integer("purchase_date", { mode: "timestamp" }),
  purchasePrice: real("purchase_price"),
  purchaseOdometer: integer("purchase_odometer"),
  type: text("type").$type<VehicleType>(),
  fuelType: text("fuel_type").$type<FuelType>().notNull().default("Gasoline"),
  fuelUnit: text("fuel_unit").default(DEFAULT_FUEL_UNIT),
  capacity: real("capacity"),
  secondFuel: integer("second_fuel", { mode: "boolean" })
    .notNull()
    .default(false),
  secondFuelType: text("second_fuel_type").$type<FuelType>(),
  secondFuelUnit: text("second_fuel_unit").default(DEFAULT_FUEL_UNIT),
  secondCapacity: real("second_capacity"),
  distanceUnit: text("distance_unit").default(DEFAULT_DISTANCE_UNIT),
  currencySymbol: text("currency_symbol").default(DEFAULT_CURRENCY_SYMBOL),
  sold: integer("sold", { mode: "boolean" }).notNull().default(false),
  soldDate: integer("sold_date", { mode: "timestamp" }),
  soldPrice: real("sold_price"),
  soldOdometer: integer("sold_odometer"),
});

export const tripsRecords = sqliteTable(
  "trips",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    vehicleId: integer("vehicle_id").notNull().default(1),
    startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
    endedAt: integer("ended_at", { mode: "timestamp" }),
    name: text("name"),
    startOdometer: integer("start_odometer"),
    endOdometer: integer("end_odometer"),
    startLocationName: text("start_location_name"),
    endLocationName: text("end_location_name"),
    note: text("note"),
    status: text("status").$type<TripStatus>().notNull().default("active"),
    distanceMeters: real("distance_meters").notNull().default(0),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    movingSeconds: integer("moving_seconds").notNull().default(0),
    stoppedSeconds: integer("stopped_seconds").notNull().default(0),
    averageSpeedMps: real("average_speed_mps").notNull().default(0),
    maxSpeedMps: real("max_speed_mps").notNull().default(0),
    stopCount: integer("stop_count").notNull().default(0),
    samplingIntervalSeconds: integer("sampling_interval_seconds")
      .notNull()
      .default(DEFAULT_TRIP_SAMPLING_INTERVAL_SECONDS),
  },
  (table) => [
    index("trips_status_started_at_idx").on(table.status, table.startedAt),
    index("trips_vehicle_started_at_idx").on(table.vehicleId, table.startedAt),
  ],
);

export const tripPointsRecords = sqliteTable(
  "trip_points",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tripId: integer("trip_id")
      .notNull()
      .references(() => tripsRecords.id, { onDelete: "cascade" }),
    recordedAt: integer("recorded_at", { mode: "timestamp" }).notNull(),
    latitude: real("latitude").notNull(),
    longitude: real("longitude").notNull(),
    speedMps: real("speed_mps").notNull().default(0),
    accuracyMeters: real("accuracy_meters"),
    altitudeMeters: real("altitude_meters"),
    heading: real("heading"),
    distanceFromPreviousMeters: real("distance_from_previous_meters")
      .notNull()
      .default(0),
    deltaSeconds: integer("delta_seconds").notNull().default(0),
    isMoving: integer("is_moving", { mode: "boolean" })
      .notNull()
      .default(false),
  },
  (table) => [
    index("trip_points_trip_recorded_at_idx").on(
      table.tripId,
      table.recordedAt,
    ),
  ],
);

export const servicesRecords = sqliteTable("services", {
  id: integer("id").primaryKey({
    autoIncrement: true,
  }),
  type: text("type", { mode: "json" }).$type<ServiceType[]>().notNull(),
  date: integer("date", { mode: "timestamp" }).notNull(),
  odometer: integer("odometer").notNull(),
  cost: real("cost").notNull(),
  note: text("note"),
  vehicleId: integer("vehicle_id").notNull().default(1),
});

export const fuelsRecords = sqliteTable("fuels", {
  id: integer("id").primaryKey({
    autoIncrement: true,
  }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  odometer: integer("odometer").notNull(),
  liters: real("liters").notNull(),
  pricePerLiter: real("price_per_liter").notNull(),
  totalCost: real("total_cost").notNull(),
  fuelTank: text("fuel_tank").$type<FuelTank>().notNull().default("First"),
  fullTank: integer("full_tank", { mode: "boolean" }).notNull(),
  station: text("station"),
  note: text("note"),
  vehicleId: integer("vehicle_id").notNull().default(1),
});

export const expensesRecords = sqliteTable("expenses", {
  id: integer("id").primaryKey({
    autoIncrement: true,
  }),
  type: text("type").$type<ExpenseType>().notNull(),
  date: integer("date", { mode: "timestamp" }).notNull(),
  odometer: integer("odometer").notNull(),
  amount: real("amount").notNull(),
  note: text("note"),
  vehicleId: integer("vehicle_id").notNull().default(1),
});

export const remindersRecords = sqliteTable(
  "reminders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),

    serviceId: integer("service_id").references(() => servicesRecords.id, {
      onDelete: "cascade",
    }),
    expenseId: integer("expense_id").references(() => expensesRecords.id, {
      onDelete: "cascade",
    }),
    serviceType: text("service_type").$type<ServiceType>(),
    expenseType: text("expense_type").$type<ExpenseType>(),

    // one-time | recurring
    mode: text("mode").$type<ReminderMode>().notNull().default("OneTime"),

    // mileage | date | either
    triggerType: text("trigger_type")
      .$type<ReminderTriggerType>()
      .notNull()
      .default("Either"),

    // How many km until next reminder
    odometerInterval: integer("odometer_interval"),

    // How many months/days until next reminder.
    // More on this below.
    dateIntervalMonths: integer("date_interval_months"),

    active: integer("active", {
      mode: "boolean",
    })
      .notNull()
      .default(true),

    note: text("note"),
    vehicleId: integer("vehicle_id").notNull().default(1),
  },
  (table) => [
    index("reminders_service_id_idx").on(table.serviceId),
    index("reminders_expense_id_idx").on(table.expenseId),
    index("reminders_vehicle_service_type_idx").on(
      table.vehicleId,
      table.serviceType,
    ),
    index("reminders_vehicle_expense_type_idx").on(
      table.vehicleId,
      table.expenseType,
    ),
    check(
      "reminders_single_source_check",
      sql`(${table.serviceId} IS NOT NULL AND ${table.expenseId} IS NULL AND ${table.serviceType} IS NOT NULL AND ${table.expenseType} IS NULL) OR (${table.serviceId} IS NULL AND ${table.expenseId} IS NOT NULL AND ${table.serviceType} IS NULL AND ${table.expenseType} IS NOT NULL)`,
    ),
  ],
);
