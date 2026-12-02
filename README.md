<details open>
  <summary>English</summary>

<p align="center">
<img width="260" height="260" src="./assets/images/icon-transparency.png" />
</p>
<h1 align="center">Khodban - Offline Vehicle Maintenance Manager</h1>

[![Latest Release](https://img.shields.io/github/v/release/AminNateghi/khodban)](https://github.com/AminNateghi/khodban/releases/latest)
[![Last Commit](https://img.shields.io/github/last-commit/AminNateghi/khodban)](https://github.com/AminNateghi/khodban/commits/main)
![GitHub Actions Workflow Status](https://img.shields.io/github/actions/workflow/status/AminNateghi/khodban/release.yml)
![GitHub Downloads (all assets, latest release)](https://img.shields.io/github/downloads/AminNateghi/khodban/latest/total)
![GitHub commit activity](https://img.shields.io/github/commit-activity/t/AminNateghi/khodban)
[![Architecture diagram](https://img.shields.io/badge/Architecture-Diagram-bf81fd)](https://gitdiagram.com/aminnateghi/khodban?utm_source=readme&utm_medium=badge)
![GitHub License](https://img.shields.io/github/license/AminNateghi/khodban)
![ReactNativeExpo](https://img.shields.io/badge/-ReactNative_Expo-404040?logo=expo)&nbsp;
![TypeScript](https://img.shields.io/badge/-TypeScript-2f74c0?logo=typescript&logoColor=white)&nbsp;
![SQLite](https://img.shields.io/badge/-SQLite-3446eb?logo=sqlite)&nbsp;
![DrizzleORM](https://img.shields.io/badge/-DrizzleORM-194506?logo=drizzle)&nbsp;
![ReactQuery](https://img.shields.io/badge/-ReactQuery-F47321?logo=reactquery&logoColor=white)&nbsp;

Offline-first React Native app for managing vehicle maintenance.
No registration, no login, no backend. All data stays on-device in SQLite.

Log refueling, periodic services, vehicle expenses, and set odometer/date

<img alt='khodban banner' src='./assets/banner-en.png'/>

## Features

- **Fuel log:** date, odometer, liters, price/liter, total, full-tank flag, station
- **Services:** type, date, odometer, cost, note
- **Expenses:** type (insurance, registration, etc.), date, odometer, amount
- **Reminders:** create one-time or recurring odometer/date reminders while
  logging services and expenses; reminders follow their linked record
- **Multiple vehicles:** register vehicles with fuel type and optional vehicle details; switch between them from the dashboard or drawer
- **Dashboard:** totals + recent records
- **Bilingual FA/EN + RTL:** language stored in `profile` table
- **Offline only:** store all data in sqlite db

# Download

<a href='https://github.com/AminNateghi/khodban/releases/latest'><img height=70 alt='Get it on GitHub' src='https://raw.githubusercontent.com/AminNateghi/khodban/refs/heads/main/assets/github.png'/></a>

## Requirements

- Node LTS + `pnx` (pnpm: package manager) or `npm`
- Expo Go for quick preview, or a dev build for native modules
- No Xcode / Android Studio required unless running `expo run:ios|android`

## Quickstart

```bash
# 1. install
pnpm install

# 2. start dev server
pnpm start
```

## Scripts

```bash
pnpm start          # dev server
pnpm lint           # lint (Biome / Expo)
pnpm typecheck      # typecheck — run before every commit
pnx expo-doctor     # diagnose deps/config
pnx expo install --fix   # fix SDK-incompatible versions
pnpm db:generate    # drizzle-kit generate
pnpm db:migrate     # drizzle-kit migrate (local tooling)
```

> Always install native libs with `pnx expo install <package>` (not plain
> `npm add`) so SDK 57-compatible versions are resolved.

## Project structure

```
src/
  app/                Expo Router screens — every file is a route
    index.tsx         → Redirect to /(tabs)/(home)
    (tabs)/           5 tabs + settings screen
      (home)/         dashboard
      fuel/           fuel page
      services/       services page
      expenses/       expense page
      reminders/      reminders page
      settings/       app settings (hidden in bottom-bar)
  components/         presentational UI (Button, Input, Text, …)
  components/forms/   all project forms
  repositories/       TanStack Query hooks per entity (*-repository.ts)
  db/                 drizzle schema (schema.ts), client (index.ts), 
    migrations/       migration files
  languages/          translation files
  types/              zod schemas + interfaces.ts (DTOs + enums)
  utils/              some of utils files
  hooks/ 
  constants/ 
  assets/
docs/                 project architecture and other documents 
```

## Offline data flow

No auth, no network. `query-client.ts` is a bare `new QueryClient()`.
</details>

<details open>
  <summary>فارسی</summary>

  <div dir="rtl">

<p align="center">
<img width="260" height="260" src="./assets/images/icon-transparency.png" />
</p>
<h1 align="center">خودبان - دستیار شخصی خودرو</h1>

«خودبان» یک دستیار شخصی خودرو است که امکان ثبت سوابق سوخت‌گیری، سرویس‌های دوره‌ای و انواع هزینه‌های متفرقه را می‌دهد، همچنین برنامه امکان یادآوری سرویس‌های دوره‌ای برای جلوگیری از هزینه‌های سنگین تعمیر خودرو، دارد. خودبان اپلیکیشن اندرویدی، کاملا رایگان، آفلاین و بدون نیاز به اینترنت و بدون نیاز به ثبت نام و حق اشتراک است. تمامی داده‌های خودروهای شما بر روی گوشی خود شما ذخیره می‌شود. فقط کافیست به صورت مرتب بعد از هر تعمیر خودرو یا سوخت‌گیری، کیلومتر پشت‌آمپر را در برنامه ثبت کنید تا محاسبات مربوط به سررسید تاریخ‌ها سرویس‌ها انجام شود.

همچنین در بخش گزارشات برنامه می‌توانید انواع اطلاعات از هزینه‌های انجام شده، میزان مصرف سوخت و... را مشاهده کنید.

<img alt='khodban banner' src='./assets/banner-fa.png'/>

# امکانات

**سوابق سوخت‌گیری** : ثبت کیلومتر طی شده به همراه میزان سوخت

**سوابق سرویس‌ها** : ثبت انواع سرویس‌های دوره‌ای و نگهداری از خودرو

**سوابق هزینه‌ها** : ثبت انواع هزینه‌های مربوط به خودرو

**چند خودرو** : ثبت چند وسیله نقلیه با نوع سوخت و جزئیات دلخواه و جابه‌جایی بین آن‌ها

**یادآوری** : نمایش یادآوری سررویس‌های دوره‌ای به همراه تاریخ و کیلومتر مانده

**داشبورد** : نمایش آماری از جمع هزینه‌ها، تعداد دفعات سوخت‌گیری

**چند زبانه** : نمایش برنامه به صورت فارسی و انگلیسی

**آفلاین** : برنامه کاملا به صورت آفلاین کار می‌کند و نیازی به اینترنت ندارد

**اپن-سورس** : برنامه اوپن-سورس و رایگان می‌باشد

# دانلود

<a href='https://github.com/AminNateghi/khodban/releases/latest'><img height=70 alt='Get it on GitHub' src='./assets/github.png'/></a>
<a href='https://cafebazaar.ir/app/xyz.nateghi.khodban'><img height=70 alt='Get it on CafeBazaar' src='./assets/cafebazaar.png'/></a>
<a href='https://myket.ir/app/xyz.nateghi.khodban'><img height=70 alt='Get it on Myket' src='./assets/myket.png'/></a>

  </div>
</details>
