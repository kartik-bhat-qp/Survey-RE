# Contacts page — context & use cases

Org-level Contacts in Field Ranger. Route: `/contacts`.

Contacts are **predefined people to interview** on Assigned projects. Managers organize them into lists, then assign them to field agents when creating or managing a project.

Field Team capacity / “agent pool” is **out of scope here** for now — that will be added later on the Field Team page.

---

## Why this page exists

On **Assigned** projects, collection uses a known respondent list (not intercept walk-ups). Managers need a place to:

1. Keep reusable lists of predefined contacts
2. Add people (manually or via project wizard upload)
3. Assign those people to field agents on a project

This page is the org directory for (1) and (2). Assignment to agents happens mainly in:

- Project wizard → **Contacts** step (**Add from Contacts** → assign agent / auto-assign)
- Project → **Contacts** tab (after create)

---

## Page structure

### Landing — `/contacts`

- Title: **Contacts**
- Subtitle: use predefined contacts and assign them to field agents on Assigned projects
- Action: **+ Create** (modal tabs: Add contact default, Create list second)
- Table of contact lists (Default sticky first)
- Search by name / description

### List detail — `/contacts/:listId`

- Back to Contacts
- People table (name, email, phone, status)
- **Add contact**, **Assign to Project** (with optional row selection)
- Edit / delete people

---

## Core rules

1. One system **Default** list (`clist-default`) — always present; cannot be deleted.
2. New contacts without another list choice land on **Default**.
3. Wizard / project “add respondent” flows mirror people onto Default.
4. Project Contacts import only from these org contact lists.
5. Unassigned contacts are allowed (soft info in wizard / project UX).

---

## Possible use cases

| Use case | What the manager does | Outcome |
|----------|------------------------|---------|
| **Build a panel for an Assigned study** | Create a named list, add people | List ready to assign/import onto a project |
| **Quick add** | **Add contact** → leave Default selected | Person on Default |
| **Create project with contacts** | Wizard Contacts step: Add from Contacts lists / assign agents | Project contacts pulled from org lists |
| **Assign list to a live project** | Open list → **Assign to Project** | Contacts become project contacts |
| **Import into an existing project** | Project → Contacts → import from org lists | People added to the project |
| **Redistribute workload** | Wizard or project Contacts → assign / auto-assign | Agents get respondents |
| **Clean up** | Edit / delete on a list | Directory stays current |

---

## Wizard Contacts step (related UX)

Assigned-mode create-project step is **project assignment**, not list management. It uses the same wizard `formCard` shell as other steps (no nested page cards):

- Primary action: **Add from Contacts** (pick an org list + people)
- **Manage Contacts** opens `/contacts` for building lists
- Table of project contacts with **Assigned Agent** dropdown (Unassigned allowed)
- Toolbar **Auto-assign** distributes unassigned contacts across Field Agents
- Continue even if some contacts are unassigned

Open / Intercept mode hides this step. CSV/manual create lives on the Contacts page, not the wizard.

---

## What this page is *not*

- **Not** Field Team (`/agents`) — active collectors live there
- **Not** an agent / capacity pool — deferred to Field Team later
- **Not** project-only storage — org lists are reusable across projects

---

## Key routes

| Route | Screen |
|-------|--------|
| `/contacts` | Contact lists |
| `/contacts/:listId` | List detail |
| `/projects/new` (wizard step Contacts) | Add + assign for a new Assigned project |
| `/projects/:id/contacts` | Project contacts after create |

---

## Data sketch (prototype)

```
ContactList
  purpose: 'respondents'   // only purpose used in UI today
  isDefault?: boolean

Contact
  contactListId
  poolType: 'respondent'
```

---

## Related docs

- `docs/field-ranger/PROJECT_SUMMARY.md`
- Implementation: `src/apps/field-ranger/modules/contacts/`
- Wizard step: `src/apps/field-ranger/modules/projectWizard/WizardContactsStep.tsx`
- Mock API: `src/apps/listenai-contacts/`
