# ListenAI Contacts — Rebuild Spec for Cursor

Source: live walkthrough of `listenai.questionpro.com/ui/contacts` on 2026-12-06 (test list created, exercised end to end, then deleted). Screenshots in `screens/`, referenced as `[NN]`.

---

## Cursor prompt (paste this)

> Rebuild the ListenAI Contacts module exactly as specified in `CONTACTS_REBUILD_SPEC.md`. Use existing Wick UI / QuestionPro Design System components only (Storybook: https://wick-ui.questionpro.com) — no new CSS, components or packages; replace the bespoke `ai-contacts-*` styles with Wick equivalents (Button, Modal, Drawer, Table, Tabs, Input, Textarea, Select, Radio card, Checkbox, Chip/Badge, Stepper, Dropzone/File upload, Menu, Toast, Empty state). Keep routes, API contracts, copy and validation as written. Fix every item in §9 Known issues. Build in the order in §10 and stop after each step for review.

---

## 1. Routes and IA

| Route | Screen |
|---|---|
| `/ui/contacts` | Contact lists (grid or empty state) |
| `/ui/contacts/:listId` | List detail with tabs Contacts · Fields · Imports · Settings (tabs are local state today, no URL param) |
| `/ui/contacts/:listId/upload` | CSV import wizard, full page, 4 steps |
| `/ui/error` | Generic error page (400/403/404/500/503) |

Shell: Wick header (product switcher "ListenAI", breadcrumb `Contacts › {List} › Upload CSV`, bug-report, help, avatar). Left nav: Studies, Contacts, Research Library; bottom: Recycle Bin, My profile; collapsible to icon rail.

## 2. Data model (from API responses)

**ContactList** `id, userId, name, description, contactCount, customFieldCount, lastUsedInCollectorAt|null, createdByUserId, createdByName, createdAt, updatedAt`

**Contact** `id, contactListId, name, email, phone ("+1 5550100" string), company|null, role|null, status, customFieldValues {key: value}, lastInvitedAt|null, lastCompletedInterviewAt|null, createdAt, updatedAt`
Status enum: `active | invalid | bounced | unsubscribed` (labels Active, Invalid, Bounced, Unsubscribed).

**CustomField** `id, contactListId, label, key (snake_case), type, required, options[] , createdAt, updatedAt`
Type enum: `text | number | date | single_select` (labels Text, Number, Date, Single Select).

**Import** `id, contactListId, fileName, uploadedByUserId, uploadedByName, totalRows, importedRows, duplicateRows, invalidRows, status (e.g. partially_imported → "Partially Imported"), errorSummary, createdAt, completedAt, hasInvalidRows`

## 3. API (base `/api/`)

| Action | Method & path |
|---|---|
| List lists | GET `contact-lists` |
| Create list | POST `contact-lists` → 201, then navigate to detail |
| Get / update / delete list | GET · PATCH · DELETE `contact-lists/:id` |
| List contacts (params: search, status) | GET `contact-lists/:id/contacts` |
| Create / update / delete contact | POST `…/contacts` · PATCH · DELETE `…/contacts/:cid` |
| Bulk delete `{contactIds}` | POST `…/contacts/bulk-delete` |
| Bulk status | POST `…/contacts/bulk-status` |
| Export | POST `…/contacts/export` |
| Fields CRUD | GET · POST `…/fields`, PATCH · DELETE `…/fields/:fid` |
| Import history | GET `…/imports` |
| Import preview / commit | POST `…/imports/preview` · POST `…/imports/commit` |
| Studies for collector | GET `contact-lists/studies-for-collector` |
| Use in collector | POST `…/use-in-collector` |

Other app calls on load: GET `api/user`, GET `api/customer/questionpro-header/session`.

## 4. Lists page `/ui/contacts`

Header: H1 "Contacts" (28/700, gray-lead), subtitle "Create and manage participant lists for interview recruitment." Actions right: secondary "Upload Contacts" (upload_file icon), primary "+ Create Contact List".

Empty state [01]: card with group icon, "No contact lists yet", "Create your first contact list to add participants and invite them to AI interview studies.", buttons "+ Create Contact List" / "Upload CSV".

Populated [05]: count label "1 list", grid of fixed-width cards (≈304px, gap 14, 4 per row at 1320px max content). Card: list icon tile, name, description (2-line clamp), kebab "List actions", stats strip (contacts count · custom field count · "Updated Today / Created by {name}"), buttons "Open List" (secondary) and "Use in Collector" (accent outline). Whole card click opens list. Kebab menu [06]: Upload Contacts, Use in Collector, Rename, Delete (danger).

Loading: "Loading contact lists…". Error: "Unable to load contact lists…" (rewrite, see §9).

## 5. Modals

| Modal | Content | Notes |
|---|---|---|
| Create Contact List [02][03] | List Name* (placeholder "e.g. Trial Users - June 2026"), Description (textarea, "Optional description…"), "Add contacts now?" radio cards: Create empty list (playlist_add) · Add contact manually (person_add) · Upload CSV (upload_file). Footer Cancel / Create List | Empty name → inline "List name is required." On create: go to detail; "manually" auto-opens Add Contact drawer; "CSV" goes to wizard |
| Upload Contacts — no lists [04] | "You need a contact list before uploading contacts. Create a list first, then upload your CSV." Cancel / Create Contact List | |
| Upload Contacts — picker [09] | "Select contact list" select. Cancel / Continue to Upload | → `/upload` |
| Rename List [07] | List Name*, Description. Cancel / Save | PATCH list |
| Delete Contact List [08] | "This will permanently delete **{name}** and all contacts, custom fields, and import history in this list. This cannot be undone." Input "Type the list name to confirm". Cancel / Delete List (danger, disabled until exact match) | Toast "Contact list deleted", back to lists |
| Use in Collector [29] | "Select a study to create an Email Invitation Collector with **{list}** preselected as recipients." Study select ("— Select a study —"); empty "No studies available. Create a study first."; "Loading studies…". Cancel / Create Collector (disabled until study chosen) | |

Modal: 480px, radius 14, header/body/footer with dividers, close ×.

## 6. List detail `/ui/contacts/:id`

Header: "← Back to Lists", list name (H1), meta "{n} contacts · {n} custom fields · Updated {relative}", description. Actions: primary "Add Contact", secondary "Upload Contacts", "Use in Collector", "List Settings" (jumps to Settings tab). Tabs: Contacts · Fields · Imports · Settings.

### 6.1 Contacts tab [13]–[20]
Toolbar: search "Search by name, email, company…", status filter (All statuses, Active, Invalid, Bounced, Unsubscribed), primary "Add Contact". Empty: "No contacts yet" / "Add a contact or upload a CSV to get started."

Table: checkbox, NAME, EMAIL, PHONE, COMPANY, ROLE, STATUS (chip), then one column per custom field (e.g. PLAN TIER) [20]; nulls render "—". Header 10.5px/700 uppercase gray-subtle; rows 57px, 13px. Gear "Choose columns" popover [16]: checkboxes per column, Name locked. Row hover reveals edit (pencil) and delete (trash) icons [14]; row click does nothing today.

Bulk bar replaces header when any row is selected [15]: "{n} selected", "Export", "Update status" select (4 statuses), "Delete" (danger). Toasts "Contacts deleted", "Status updated".

### 6.2 Add / Edit Contact drawer [10]–[12][18][19]
Right drawer ≈420px, header icon + title ("Add Contact" / "Edit Contact"), sticky footer Cancel / "Save Contact" or "Save Changes". Fields: Name* ("Full name"), Email* ("email@company.com"), Phone = country select (≈40 countries, label "US +1", option "United States (+1)") + number input, Company, Role / Title, Status (default Active), then each custom field rendered by type (single select shows "—" + options). Edit only: read-only meta rows CREATED, UPDATED (plus LAST INVITED, LAST COMPLETED when set). Validation: "Name is required.", "Email is required.", "Enter a valid email address." Toast "Contact saved".

### 6.3 Fields tab [21]–[24]
Primary "+ Add Custom Field". Empty: "No custom fields yet. Add fields to capture extra data on contacts." + button. Row: label, key (mono), type chip, Edit, Delete (danger outline).
Drawer "Add Custom Field" / "Edit Custom Field": Label, Key (auto-slugged from label, e.g. "Plan Tier" → `plan_tier`, editable), Type (Text/Number/Date/Single Select), "Required field" checkbox, "Options (one per line)" textarea shown for Single Select. Footer Cancel / Save Field (+ Delete Field in edit). Delete copy: "Deleting this field will remove its values from contacts in this list. This action cannot be undone." Toast "Field saved".

### 6.4 Imports tab [26][27]
Empty "No imports yet." Table: FILE, UPLOADED, TOTAL, IMPORTED, DUPLICATES, INVALID, STATUS.

### 6.5 Settings tab [28]
List name, Description, "Save Changes". Divider, "Danger zone": "Permanently delete this list and all its contacts, fields, and import history." + "Delete List" (opens Delete modal).

## 7. Import wizard `/ui/contacts/:id/upload`

Stepper: 1 Upload CSV · 2 Map Fields · 3 Review · 4 Complete (circles: active blue, done blue ✓, pending outline; connector fills when done).

**Step 1 [30][31]** "Upload Contacts" / "Upload a CSV file to import contacts into **{list}**." Dropzone (accept `.csv,text/csv`): "Drag & drop your CSV here" / "or click to browse files"; drag state; uploaded state green "{file} uploaded" / "{n} columns · Click to replace". Card "EXPECTED CSV COLUMNS": "Required: email · Recommended: name, phone, company, role · Custom fields: {keys}" + "Download sample CSV". Footer Cancel / "Continue →" (disabled until file). CSV is parsed client-side for headers.

**Step 2 [32]–[34]** "Map Fields" / "Match CSV columns to contact fields. Email mapping is required." Table CSV COLUMN (mono chip, "Required" tag on email row) → CONTACT FIELD select: — Ignore column —, Email, Name, Phone, Company, Role / Title, Status, Custom: {label} (value `custom:{key}`), Create new custom field (shows inline "Field label" input prefilled with header). Auto-map by header synonyms (Email Address→Email, Full Name→Name, Mobile→Phone, Org→Company). Unmapped rows tinted yellow with "Unmapped". No email mapping → "Map at least one column to Email to continue." and Continue disabled. Back / Continue.

**Step 3 [35]** Calls preview. "Review Contacts" / "Review the import summary before importing." Stat tiles: "{n} rows found", "{n} valid contacts", "{n} duplicates", "{n} invalid emails". "Handle duplicates ({n} found)" radio cards: Skip duplicates — keep existing contacts (default) · Update existing contacts with new data · Create new contact only if email is unique. "Invalid rows ({n})" list with reason "Invalid email format" + "Download invalid rows". Back / "Import {n} Contacts".

**Step 4 [36]** Calls commit. Check icon, "Import Complete", "{n} contacts imported · {n} duplicates skipped · {n} invalid rows". Buttons View Contacts (primary) · Upload More · Use List in Collector.

## 8. Visual tokens observed

Font Fira Sans; Material Icons Outlined. Primary #1B87E6; text gray-lead rgb(84,94,107); subtle rgb(155,155,155); border rgb(216,216,216); page bg #F5F5F5. Buttons 38px, radius 8, 13.5px/500. Cards radius 14, border #EEE, shadow 0 4 12 rgba(0,0,0,.08). Chips 11px pill: Active text #227700 on #DFF2BF. Toast: dark pill bottom-right with check icon. All of this should come from Wick tokens, not literals.

## 9. Known issues to fix in the rebuild

1. Saving a custom field with an empty label sends POST and the 400 throws the user to the full-page `/ui/error` [25]. Validate inline ("Label is required.") and keep API errors inside the drawer.
2. Row delete (trash icon) deletes instantly — no confirm, no undo. Add confirm or undo toast.
3. A search with no matches shows "No contacts yet" [17]. Use a no-results state ("No contacts match "{q}"" + Clear search).
4. Bounced chip is orange on orange (#F58300 on #F5A300), unreadable. Use Wick warning chip tokens; check Invalid/Unsubscribed too.
5. Pluralisation everywhere: "1 contacts", "1 custom fields", "1 valid contacts", "1 duplicates", "Import 1 Contacts".
6. Mapping a column to "Create new custom field" silently drops it: no field is created and the values aren't imported.
7. Phone format is inconsistent: manual entry stores "+1 5550100", CSV import stores "5550111" without a country code. Normalise to E.164 on both paths.
8. After saving, the header count updates 1–2 s before the table, which briefly shows the stale or empty state. Update the table optimistically or show a skeleton.
9. Review step invalid rows show "—" and "(empty)" instead of the row number and the bad value.
10. Duplicate options 1 and 3 overlap in meaning. Clarify them or cut to two.
11. "List Settings" button just duplicates the Settings tab. Drop it or put it in a menu.
12. Row click does nothing. Open the Edit drawer.
13. Error copy "Check that the backend is running and refresh." is dev-facing. Replace with user copy + Retry.
14. Imports table has no "Download invalid rows" action even when `hasInvalidRows` is true.
15. Tabs aren't deep-linkable. Add `?tab=fields|imports|settings`.

## 10. Build sequence

1. API client + types (§2–3).
2. Lists page, empty/loading/error, card, menu (§4).
3. Create / Rename / Delete / Upload-picker / Use-in-Collector modals (§5).
4. Detail shell, header, tabs with URL param (§6).
5. Contacts table, search, filter, columns popover, bulk bar, export (§6.1).
6. Contact drawer with dynamic custom fields and validation (§6.2).
7. Fields tab + field drawer (§6.3).
8. Import wizard steps 1–4 (§7), then Imports and Settings tabs (§6.4–6.5).
9. Sweep §9, then QA against screenshots.
