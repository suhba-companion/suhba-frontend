# Übergabe (Stand 2026-12-05)

Diese Datei ist der Wiedereinstieg nach einem Limit-Reset.
Lies sie, prüf den Stand mit `git status`, mach dann weiter.

## Branch
`main`, letzter Commit `0a71fd3 feat(azkar): drei belegte Sammlungen statt Azkar/Duaa-Tabs`

## Was offen in der Working Tree liegt
97 Einträge, 71 Dateien geändert (+1411 / -276), nichts davon committed.
Grob zwei Stränge:

1. **Mehrsprachigkeit (i18n, Deutsch/Englisch)**
   - neu: `frontend/suhba/src/components/LanguageSwitcher.tsx` (+ Test)
   - neu: `frontend/suhba/src/data/azkarEnglish.test.ts`, `features/azkar/localizeDhikr.test.ts`
   - neu: `features/azkar/DhikrDetails.tsx`, `components/InfoToggleButton.tsx`, `components/ErrorFallback.tsx`
   - geändert: `src/i18n.ts`, `src/locales/de.json`, fast alle Feature-Seiten
   - Backend: neue Migration `V38__add_event_languages.sql` (noch untracked),
     `EventEntity.java` und `EventDto.java` angefasst
   - Doku: `docs/azkar-en-pruefblatt.md`

2. **React-Native-Port** (`suhba-rn/`, `docs/react-native/`)
   - `suhba-rn/src/types/index.ts`, `suhba-rn/store/app-review-notes.txt`

## Nächste Schritte
- [ ] Prüfen, ob die i18n-Arbeit vollständig ist, dann in sinnvollen Häppchen committen
      (nicht alles in einen Commit).
- [ ] Frontend-Tests laufen lassen: `cd frontend/suhba && npm test`
- [ ] Backend bauen, dabei JAVA_HOME auf Java 17 pinnen (sonst crasht Lombok den Compiler).
- [ ] Migration `V38` gegen die laufende DB gegenprüfen, bevor sie rausgeht.

## Dauerhafte Regeln (nicht vergessen)
- Azkar/Duas nur aus Qur'an oder sahih Hadith. Hasan reicht nicht.
- Backend deployt aus eigenem Repo via Render. Ein Push im Monorepo deployt nur das Frontend.
- Nie eine ganze Card klickbar machen. Explizite Icon-Buttons, Icon muss das Objekt zeigen.
- Nichts in `suhba ios/` portieren, solange nicht ausdrücklich gewünscht.
