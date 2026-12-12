This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## 1. Package Management

- Always use pnpm.
- Never use npm or yarn.
- Use `pnpm install` to install dependencies.
- Use `pnpm add` to add dependencies.
- Use `pnpm remove` to remove dependencies.

## 2. Validation

- Use the `react-hook-form` library for forms.
- Always use `Zod` for runtime data validation.
- Never rely exclusively on TypeScript types for runtime validation.
- Validate API request bodies, environment variables, and external data.
- Infer TypeScript types from Zod schemas using z.infer.

## 3. TypeScript

- Use TypeScript for all application code.
- Avoid `any`.
- Prefer explicit types and interfaces.
- Enable strict TypeScript checks.
- Never suppress TypeScript errors without a documented reason.

## 4. Code Quality

- Follow existing project architecture and conventions.
- Prefer small, reusable functions.
- Avoid unnecessary dependencies.
- Do not duplicate existing functionality.
- Keep implementations simple and maintainable.

## 5. Testing

- Add tests for new functionality.
- Update existing tests when behavior changes.
- Run relevant tests before considering a task complete.
- Never claim tests passed without actually running them.
- use `node:test`

## 6. Before Completing a Task

- Run the relevant lint command.
- Run TypeScript type checking.
- Run relevant tests.
- Summarize changed files and decisions.
- Report any checks that could not be completed.

## Commands

Use `npx` and `pnpm` for package

```bash
pnx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
pnx expo start              # start the dev server
pnx expo lint               # lint
pnx tsc --noEmit            # typecheck
pnx expo-doctor             # diagnose dependency and config issues
pnx expo install --fix      # fix incompatible package versions
```

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
