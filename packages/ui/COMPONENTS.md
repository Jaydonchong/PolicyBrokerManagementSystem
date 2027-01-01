# Shared component registry

Import components and TypeScript types from `@qbe/ui`.
Import `@qbe/ui/styles.scss` once in the application entry point.
Components receive values and report changes through callbacks where applicable.

| Component                                                                                                                          | Purpose                                                             | Key props                                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| [`TextFilter`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/TextFilter/TextFilter.tsx)                         | Search input for filtering records.                                 | `label`, `value`, `onChange`, `variant`                                                                            |
| [`Select`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/Select/Select.tsx)                                     | Single selection for options or relationships.                      | `label`, `options`, `value`, `onChange`, `searchable`, `display`                                                   |
| [`MultiSelect`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/MultiSelect/MultiSelect.tsx)                      | Select multiple options as chips.                                   | `label`, `options`, `value`, `onChange`, `searchable`                                                              |
| [`StringListInput`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/StringListInput/StringListInput.tsx)          | Add, remove and clear a list of strings.                            | `label`, `itemLabel`, `value`, `maxItems`, `onChange`                                                              |
| [`DatePicker`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/DatePicker/DatePicker.tsx)                         | Type a date or select a date from a calendar.                       | `label`, `value`, `onChange`, `renderFooter`                                                                       |
| [`DateRangePicker`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/DateRangePicker/DateRangePicker.tsx)          | Select a date range in a calendar popover with quick ranges.        | `value`, `onChange`, `quick`, `today`                                                                              |
| [`TableList`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/TableList/TableList.tsx)                            | Render records with field visibility and filters.                   | `rows`, `columns`, `rowKey`, `visibleKeys`, `onVisibleKeysChange`, `emptyMessage`, `searchValue`, `onSearchChange` |
| [`SubmissionForm`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/SubmissionForm/SubmissionForm.tsx)             | Render a form around caller-provided fields and submission actions. | `title`, `values`, `errors`, `onSubmit`, `onCancel`, `children`                                                    |
| [`EnumEditor`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/EnumEditor/EnumEditor.tsx)                         | Add and remove configurable option values.                          | `options`, `onAdd`, `onRemove`                                                                                     |
| [`StatusBadge`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/StatusBadge/StatusBadge.tsx)                      | Display a status with a semantic tone.                              | `label`, `tone`                                                                                                    |
| [`ValueChip`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/ValueChip/ValueChip.tsx)                            | Display a value with a preset color and optional details popover.   | `label`, `color`, `variant`, `detailsTitle`, `details`, `popoverContent`, `onView`                                 |
| [`ChipColorSelect`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/ValueChip/ValueChip.tsx)                      | Select a chip color from a square picker.                           | `label`, `value`, `onChange`, `variant`                                                                            |
| [`Banner`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/Banner/Banner.tsx)                                     | Display an informational, warning or error message.                 | `variant`, `title`, `subtext`, `action`                                                                            |
| [`DocumentList`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/DocumentList/DocumentList.tsx)                   | Display document metadata and add, download or remove documents.    | `documents`, `headingLevel`, `onUpload`, `onDownloadAll`, `onDownload`, `onRemove`                                 |
| [`KpiCard`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/KpiCard/KpiCard.tsx)                                  | Display a metric and optional detail.                               | `label`, `value`, `detail`                                                                                         |
| [`AnalyticsChart`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/AnalyticsChart/AnalyticsChart.tsx)             | Display a line, bar or pie chart with a data table.                 | `title`, `titleContent`, `headerContent`, `kind`, `points`, `valuePrefix`, `yAxisStep`                             |
| [`Dialog`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/Dialog/Dialog.tsx)                                     | Display a modal or mobile bottom drawer.                            | `open`, `onOpenChange`, `title`, `description`, `children`, `footer`, `className`, `variant`                       |
| [`ConfirmationDialog`](/Users/jaydonchong/repos/policySystem/packages/ui/src/components/ConfirmationDialog/ConfirmationDialog.tsx) | Confirm a destructive action in a modal or mobile bottom drawer.    | `open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `onConfirm`                                        |

## Component behavior

- `StringListInput` adds trimmed strings with the add button or Enter.
  Select an entry to remove it, or use Clear to remove all entries.
  `maxItems` limits the number of entries.
  Set `disabled` to disable editing controls.
- `Select` supports text, chip and user displays.
  Supply `renderOption` for non-interactive content in the menu and selected value.
  Searchable linked options show the name, ID and reference ID on separate rows.
  Set `linked` to retain the linked input height when no options are available.
  Set `disabled` to display a read-only selector.
  Set `autoFocus` to focus a newly mounted searchable selector.
  Set `searchable` for type-to-search and use `description` for a user's alias.
  Supply `details` with an ID and optional reference ID to display and search record details.
  Set `details.showId` to `false` to hide the ID while keeping ID search available.
  Set `alwaysVisible` on an option to keep an action available while searching.
- `MultiSelect` toggles options on selection.
  Inputs show up to three chips and a remaining count.
  Type in the input to search option labels when `searchable` is enabled.
  Supply `renderOption` to render non-interactive content in options and selected values.
  Select all selects every supplied option, including options outside the current search.
  Clear all removes every selection.
- `DatePicker` displays and accepts DD/MM/YYYY and emits YYYY-MM-DD or `null`.
  The input and calendar share a width of 290px, shrinking to fit narrower containers.
- `DateRangePicker` accepts `from` and `to` dates.
  The `quick.forward`, `quick.backward` and `quick.current` booleans control the presets shown inside the calendar.
  Supply `today` to make preset calculations deterministic.
- The range input displays DD/MM/YYYY dates and emits YYYY-MM-DD values.
- Select two calendar dates and use Apply, or select a quick range to apply immediately.
- The calendar shows one month on narrow screens and two months on wider screens.
- `TableList` uses `TableColumn<T>` render functions.
  The Columns icon opens an anchored popover on desktop and tablet and a bottom drawer on phones.
  Supply `columnOrder` and `onColumnLayoutChange` to persist layouts externally.
  Name stays first and Actions stays last when present.
  Supply `searchValue` and `onSearchChange` to control the search input.
  Set `showColumnPicker` to `false` to hide the visible fields control.
  Set `surface` to `false` to omit the table surface.
  Set `showToolbar` to `false` to omit the table toolbar.
  Set a column's `ariaLabel` to name a header without visible text.
  Supply `onRowClick` to open a row when clicking outside its interactive controls.
  Supply `rowDetails` with a heading, per-row label and render function to add expandable details below each row.
  Set `align` on a column to align the column header and cells together.
  Set `tone` to `warning`, `success` or `danger` to tint the column header and cells.
  Set a column's `fixedWidth` to keep its width constant while a remaining column absorbs extra space.
  Table rows dim on hover while preserving column tints.
  Supply `sortValue` on a column to cycle between default, descending and ascending order.
  Set `minWidth` on a column to reserve space for long values.
  Set `stickyHeader` to keep the header visible while scrolling the table.
  Set `hideable: false` for columns that must remain visible.
  Supply `filters` with an applied count and content to display the filter control in the toolbar.
  Supply `searchFields` with row accessors to search the returned values.
- `TextFilter` supports `hideLabel` to visually hide the accessible label.
- `SubmissionForm` receives field content as children and displays the caller's validation state.
  The caller owns field values and persistence.
  Set `embedded` to omit the surface and heading when a surrounding dialog supplies them.
- `StatusBadge` accepts `neutral`, `info`, `success`, `warning` or `danger` tones.
- `ValueChip` supports single-line `soft`, `outline` and `solid` treatments.
  Presets include `neutral`, `blue`, `green`, `amber`, `red`, `purple`, `yellow`, `orange`, `teal`, `pink`, `focus-blue`, `gray` and `ink`.
  Supply `popoverContent` to render custom noninteractive profile content on hover or focus.
  Supplying details or `onView` enables a popover on hover, focus and click.
  Set `detailsTitle` to show a different title in the popover.
  Click pins the popover and click again, Escape or an outside click dismisses the popover.
- `ChipColorSelect` shows eight presets for the selected `variant`.
  Focus or hover over a square to preview the sample chip, then select the square to apply the color.
- `EnumEditor` accepts `colors` and `onColorChange` to configure option presets.
  The `onAdd` callback receives the selected color when color configuration is enabled.
- `Banner` accepts React content for `subtext` and an optional `action`.
  Use `<strong>` and `<em>` in `subtext` for bold and italic text.
- `DocumentList` delegates file handling to the caller.
  Supply `onUpload` to open the caller’s upload form.
  The table displays categories and creation dates and resolves \`createdBy\` IDs through \`creators\`.
  Set `headingLevel` to display the Documents heading beside the upload button.
  Supply `onDownloadAll` to display the section download icon.
  Each document has download and remove icons.
- `AnalyticsChart` accepts `line`, `bar` or `pie` and exposes chart values in a table.
  Set `yAxisStep` to space bar chart ticks at a fixed interval.
  Supply `headerContent` to render a custom chart header with controls.
  Set `valuePrefix` to display a unit before values in the data table and pie legend.
  Supply `titleContent` to render a custom chart heading while retaining the accessible title.
- `Dialog` opens as a centered modal above 560px and a content-height bottom drawer at 560px and below.
  Set `variant="form"` for a full-height phone drawer or `variant="action"` for a bottom action drawer at every width.
  Phone drawers slide in and out unless reduced motion is requested.
  The caller owns `open` and handles dismissal through `onOpenChange`.
  Escape, the close button and the backdrop request dismissal.
  The body scrolls when content exceeds the available height.
  Phone form drawers keep the header and form actions visible while fields scroll.

- `ConfirmationDialog` focuses Cancel when opened and calls `onConfirm` when the confirmation button is selected.
  The caller controls `open` and closes the dialog after confirmation.

## Public types

| Group    | Exported types                                                                                                                                                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Controls | `TextFilterProps`, `SelectOption`, `SelectProps`, `MultiSelectProps`                                                                                                                                                                             |
| Dates    | `ISODate`, `DatePickerProps`, `DateRange`, `DateRangePickerProps`                                                                                                                                                                                |
| Display  | `TableColumn`, `TableListProps`, `SubmissionFormProps`, `EnumEditorProps`, `StatusBadgeProps`, `BannerProps`, `DocumentItem`, `DocumentListProps`, `KpiCardProps`, `ChartPoint`, `AnalyticsChartProps`, `DialogProps`, `ConfirmationDialogProps` |
| Chips    | `ValueChipProps`, `ChipColor`                                                                                                                                                                                                                    |

Before adding a component, check the registry for a component that can be reused or extended.
Update the registry when a shared component or its public props change.
