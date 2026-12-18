# Accessibility

The French version prevails; this translation is to be proofread.

Status and limits. The application aims at level AA of the WCAG 2.1 rules. This document says what is checked at every version, what is not, and what remains to be done. The "Accessibility" screen of the application refers to it.

## What is in place

- All components come from Ant Design 5, which handles the keyboard, the focus and the ARIA roles of menus, dialogs, lists and tables.
- A skip link leads to the main content; the focus is visible on buttons, lists and fields.
- The page language follows the language chosen by the person, French or Dutch.
- Each field has a linked label; a group of buttons or checkboxes carries its name through `role="group"` and `aria-labelledby` (component `frontend/src/components/GroupItem.tsx`).
- Each input field carries a name and an `autocomplete` attribute.
- The help screenshots have an alternative text; the help describes each gesture in text, without depending on the image.
- Light and dark themes; display usable from 360 px to a large screen; "Simple" mode that reduces the screen to the essentials.
- Keyboard shortcuts on registration, the queue and the record; the `?` key lists them.
- Side menu (0.11.0): groups that open and close with the keyboard, "Find a screen" field (Enter opens the first proposed screen, Escape clears the field), bar that collapses to icons; header that adapts to the width, with no horizontal scrolling from 360 px to a large screen; what leaves the header keeps its name for the screen reader or moves to the person's menu.
- Names read (0.11.5, E125): an icon is decorative and hidden from the screen reader; the command is read by its label alone ("New letter", no longer "plus New letter"). An icon that carries meaning on its own (paper clip and number of files) has a French or Dutch name. Ant Design commands that only have an icon (pagination, search button, number arrows, clearing a field, overflowing tabs) and the English names hard-coded by Ant Design ("Select all", "segmented control", "Increase Value") receive a name in the person's language (`frontend/src/kit/icon-names.ts`, applied by the language provider to the whole page).

## Checks played at every version

| Check | Command | Scope |
| --- | --- | --- |
| Static rules | `npm run a11y` in `frontend/` | All the screen code, with `eslint-plugin-jsx-a11y`; 0 error required |
| Audit of rendered screens | `npm test` in `frontend/` | `axe-core` on the screens and dialogs rendered by the tests; no violation tolerated |
| Labels | `npm test` in `frontend/` | Every label targets a field; no field without a name |
| Browser remarks | `frontend/help-capture/recette.mjs` | On the installed instance: no remark from Chrome on the labels and fields of the screens visited |
| Contrast and width | `npm run help:contrast` in `frontend/` | In Chrome, on the demonstration instance: `color-contrast` rule of `axe-core` on each screen of the menu, the help centre, the help panel and the open menu, light and dark, at 360, 768 and 1280 px, and no horizontal scrolling; since 0.11.7, a second test on the dialogs and drawers opened from a screen (`help-capture/fenetres.mjs`: a letter's record and its dialogs, records of a contact, an outgoing letter and a ticket, creation forms, dialogs of the personal menu, confirmations), each measured on its own, every text included (even outside the visible part of a drawer), fully within the screen width and with no English name read; 0 defect required |
| Menu, header and help on the instance | `frontend/help-capture/recette-v0110.mjs` | On the installed instance: contrast of the menu, the header and the help centre, light and dark; no horizontal scrolling at 360, 768 and 1280 px |
| Names read on each screen | `npm test` in `frontend/` (`icones.test.tsx`, `pages.test.tsx`) | On each screen rendered by the tests, in French and Dutch: no icon read by its English name, no English Ant Design name, every button named; in the code, every segmented control and every "select all" box named |
| Names read on the instance | `frontend/help-capture/recette-v0115.mjs` | On the installed instance, in Chrome: accessibility tree of each menu screen, of a letter's record and of the header; no icon name or English Ant Design name read, every button named |
| Dialogs and drawers on the instance | `frontend/help-capture/recette-v0117.mjs` | On the installed instance, in Chrome, light and dark: AA contrast of every text of the catalogue's dialogs and drawers (except the « Apply retention » confirmation, measured on the demonstration only) and names read; a count before and after proves nothing is saved |

## Limits of the checks

- The screen tests render the screens in `jsdom`, which does not compute colours. Since 0.11.0, contrast is measured separately, in Chrome, by `npm run help:contrast`; since 0.11.7, the dialogs and drawers opened from a screen are covered too (E124 closed). A dialog missing from the catalogue `help-capture/fenetres.mjs` is not measured: each new dialog is added to it.
- The `region` rule of `axe-core` is disabled in the tests that render a dialog alone, outside the full page.
- An automatic audit finds only part of the defects. No test with a screen reader has been done, nor any test with the people concerned.
- The complete keyboard journey is not replayed by a script at every version.

## Known limits of the application

- The preview of an uploaded file is displayed by the browser's PDF viewer: its accessibility depends on the browser and on the file. A scanned letter is an image without text; the application does no character recognition.
- The PDF letters and lists produced by the application are not tagged PDFs.
- Statistics are a table with bars drawn in CSS; the values are in the table, readable without the bars.
- The guided tour and the keyboard shortcuts exist on part of the screens only.
- The Dutch texts of the interface and of the help are to be proofread by a native speaker.
- Names read are checked automatically on the screens, a letter's record and the header (0.11.5, E125 closed); since 0.11.7, the dialogs and drawers of the catalogue `help-capture/fenetres.mjs` are checked too, on the demonstration and on the instance (action 92); editing windows (opened on existing data) are only checked by the screen tests.

## What remains to be done before production

1. Extend the contrast measurement of both themes to dialogs and drawers (record of a letter, creation forms); the screens of the menu are measured since 0.11.0.
2. Play the main journeys with the keyboard alone and with a screen reader: register a mail, assign it, process it, answer it.
3. Publish the accessibility statement of the administration, with the contact to report a defect. The application already forwards a report through the "Report" button.
