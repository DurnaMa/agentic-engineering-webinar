# 0002 - oxlint statt ESLint

## Status
Akzeptiert

## Kontext
Spec 2 sieht ESLint inkl. React-Hooks-Regeln vor. Das aktuelle Vite-Template (Vite 8) bringt
TypeScript 7 mit. `typescript-eslint` unterstützt laut npm-Peer-Abhängigkeit nur
TypeScript `>=4.8.4 <6.1.0`, ESLint könnte den TS-Code also nicht zuverlässig parsen.
Ein Downgrade von TypeScript widerspräche „neueste Version“.

## Entscheidung
oxlint (Standard des Vite-Templates) mit den Plugins `react`, `typescript`, `oxc`, `vitest`
und den Regeln `react/rules-of-hooks` sowie `react/exhaustive-deps` als Fehler. Formatierung
übernimmt wie beschlossen Prettier.

## Konsequenzen
- Das Ziel der Spec (Lint inkl. Hooks-Regeln) bleibt erfüllt, mit einem schnelleren Linter.
- Einige ESLint-spezifische Plugins stehen nicht zur Verfügung.
- Sobald `typescript-eslint` TS 7 unterstützt, ist ein Wechsel möglich.
