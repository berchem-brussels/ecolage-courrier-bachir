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

## Checks played at every version

| Check | Command | Scope |
| --- | --- | --- |
| Static rules | `npm run a11y` in `frontend/` | All the screen code, with `eslint-plugin-jsx-a11y`; 0 error required |
| Audit of rendered screens | `npm test` in `frontend/` | `axe-core` on the screens and dialogs rendered by the tests; no violation tolerated |
| Labels | `npm test` in `frontend/` | Every label targets a field; no field without a name |
| Browser remarks | `frontend/help-capture/recette.mjs` | On the installed instance: no remark from Chrome on the labels and fields of the screens visited |

## Limits of the checks

- The tests render the screens in `jsdom`, which does not compute colours: contrast is not measured by the automatic audit. It relies on the palette of the standard and on a visual check.
- The `region` rule of `axe-core` is disabled in the tests that render a dialog alone, outside the full page.
- An automatic audit finds only part of the defects. No test with a screen reader has been done, nor any test with the people concerned.
- The complete keyboard journey is not replayed by a script at every version.

## Known limits of the application

- The preview of an uploaded file is displayed by the browser's PDF viewer: its accessibility depends on the browser and on the file. A scanned letter is an image without text; the application does no character recognition.
- The PDF letters and lists produced by the application are not tagged PDFs.
- Statistics are a table with bars drawn in CSS; the values are in the table, readable without the bars.
- The guided tour and the keyboard shortcuts exist on part of the screens only.
- The Dutch texts of the interface and of the help are to be proofread by a native speaker.

## What remains to be done before production

1. Measure the contrast of both themes on the built interface, in a browser.
2. Play the main journeys with the keyboard alone and with a screen reader: register a mail, assign it, process it, answer it.
3. Publish the accessibility statement of the administration, with the contact to report a defect. The application already forwards a report through the "Report" button.
