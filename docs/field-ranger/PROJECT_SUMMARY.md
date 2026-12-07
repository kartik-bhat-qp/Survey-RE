# Field Ranger — Project Summary & Flow Guide

**Product area:** Field / Offline (Field Ranger prototype inside QuestionPro Suite)  
**Scope:** Frontend UX prototype only (mock data, no real APIs)  
**Primary users:** Managers (field ops), QC reviewers, Field agents  
**Last updated:** Dec 2026  

---

## 1. What the product does

Field Ranger helps research teams run **offline / in-person data collection**:

1. **Set up** a project (survey, agents, locations, audit, QC)
2. **Staff** sites by assigning agents to locations (and a reserve pool)
3. **Run the field day** with check-in, live presence, sync, and geofence signals
4. **Review** responses (approve / not approve / reflag) and handle disputes

Core scenario (from ops feedback): *20 agents across 2 malls — who showed up, where are they, what did they collect, who needs redeploying?*

---

## 2. Roles & entry points

| Role | Default landing | Can access |
|------|-----------------|------------|
| **Manager** | `/projects` | Full project create + all project tabs, org Agents / Locations / Reviewers |
| **QC reviewer** | Project QC | Quality Control + Disputes only |
| **Field agent** | `/my` | Own projects, check-in, responses, disputes |

Dev role switcher in the shell footer simulates these roles.

---

## 3. End-to-end flow (high level)

```mermaid
flowchart TB
  subgraph setup [Create project wizard]
    B[Basic Details]
    S[Survey / Waves]
    A[Audit]
    AG[Agents]
    L[Locations]
    Q[Quality Control]
    R[Review]
    B --> S --> A --> AG --> L --> Q --> R
  end

  R --> Active[Project ACTIVE]

  subgraph ops [Post-create operations]
    LocBoard[Locations board]
    Live[Live fielding cockpit]
    QC[QC review]
    LocBoard --> Live
    Live --> QC
  end

  Active --> LocBoard
  Active --> Live

  subgraph agentDay [Agent portal]
    CI[Check in]
    Collect[Collect / sync]
    CO[Check out]
    CI --> Collect --> CO
  end

  Live -.-> CI
```

---

## 4. Create project wizard

**URL:** `/projects/create` (resume draft: `/projects/create?draft=:id`)  
**Shell:** Breadcrumb `Projects / Create project` → stepper → form + **Project summary** (right) → sticky footer  

### 4.1 Steps

| # | Step | What the user does | Continues when |
|---|------|--------------------|----------------|
| 1 | **Basic Details** | Project name*, dates, description, study type (Single / Longitudinal), collection mode (Open / Assigned) | Name is non-empty |
| 2 | **Survey/Waves** | Pick a QuestionPro survey from My Surveys / Temporary | Survey selected |
| 3 | **Audit** | Toggle audit; configure audio / picture / location capture | Always (optional) |
| 4 | **Agents** | Select / add field agents | Always (can proceed empty) |
| 5 | **Locations** | Add project locations; optionally narrow each agent to locations | Always (optional) |
| 6 | **Contacts** | Assigned mode: **Add from Contacts** (org lists), then assign to Field Agents (optional). Open mode: step hidden | Always (unassigned OK) |
| 7 | **Quality Control** | Toggle AI QC; autonomy, flags, callback, etc. | Always (optional) |
| 8 | **Review** | Confirm config; **Create project** | Name + survey valid |

### 4.2 Basic Details details

- **Study type:** Single survey · Longitudinal / Case-Based (both selectable)
- **Collection mode:** Open / Intercept · Assigned  
  - Open shows WickUI info alert: *Contacts are hidden for Open / Intercept.*
- **Dates:** WickUI `WuDatePicker` (start / end linked min/max)
- **Description:** Always-visible textarea

### 4.3 Project summary panel (live, right column)

Always shown (except full-width review layout nuances):

| Row | Behavior |
|-----|----------|
| **Project name** | Default `Untitled`; updates as user types; ellipsis truncate, no wrap |
| **Survey type** | Always shows current study type |
| **Collection mode** | Always shows current mode |
| **Survey** | Survey name once chosen, else `–` |
| **Audit** | `On` if enabled; `Off` after step reached while disabled; else `–` |
| **Agents / Locations / QC** | Filled as configured / passed |

### 4.4 Persistence

- **Autosave draft** → localStorage wizard draft (includes `agentLocationMap`)
- **Save as Draft** → mock store project `DRAFT` + draft file
- **Create project** → mock store project `ACTIVE`, clears draft, navigates to **`/projects/:id/locations`**

`agentLocationMap` (agentId → locationId[]) is **persisted** on the project. Empty array = **unassigned / reserve pool**.

### 4.5 Footer actions

- Step 0: **Cancel** → projects list  
- Later steps: **Back**  
- **Save as Draft**  
- **Continue** / on Review: **Create project**

---

## 5. Project workspace (after create)

**URL pattern:** `/projects/:projectId/:tab`  
**Chrome:** Breadcrumb, status, survey meta, Sync Responses, Edit Project, last synced, underline tabs  

### 5.1 Manager tabs

| Tab | Purpose |
|-----|---------|
| **Overview** | Metrics, quotas (assigned), agent performance, contacts list; shortcuts to Live / Locations / QC |
| **Live** | Day-of cockpit (see §6) |
| **Locations** | Locations-first assignment board + reserve pool (see §7) |
| **Agents** | Project agent roster; add / remove |
| **Quality Control** | Manual review + AI QC |
| **Disputes** | Agent disputes on rejected responses |
| **Contacts** | Assigned-mode predefined respondents / assign to Field Agents (hidden for Open) |
| **Settings** | Audit toggles, location list + link to board, QC reviewers |

### 5.2 Edit after create

- **Edit Project** modal: name, description, start/end dates  
- Agents, locations, assignment, audit/QC: managed on their tabs (not wizard-only)

---

## 6. Live fielding cockpit

**URL:** `/projects/:id/live`  
**Audience:** Managers during an active field day  

### 6.1 Hero metrics

- Checked in / expected  
- Online now  
- Responses today  
- In geofence / Outside geofence  

### 6.2 Per-location cards

For each project location:

- Checked in / expected  
- Collecting count  
- Responses today (+ outside count)  
- Last sync  

### 6.3 Response treatment strip

Deep-links into QC review:

| Treatment | Maps to review status |
|-----------|----------------------|
| Flagged / waiting | `UNVERIFIED` |
| Approved | `APPROVED` |
| Not approved | `REJECTED` |

### 6.4 Agents table

Per agent: status, connectivity, geofence chip, last seen, last sync, today’s responses, **Check in** (manager simulate) when not checked in.

### 6.5 Fielding statuses

```
NOT_CHECKED_IN → CHECKED_IN → COLLECTING → CHECKED_OUT
```

Also tracked: connectivity (`ONLINE` / `OFFLINE`), geofence (`IN` / `OUT` / `UNKNOWN`), survey ready, response in/out counts.

---

## 7. Locations board (staffing)

**URL:** `/projects/:id/locations`  

### 7.1 Layout

- One column per project location: agent count, geofence radius, roster  
- **Unassigned · Reserve** column: agents with no location assignment  

### 7.2 Actions

| Action | Effect |
|--------|--------|
| **Move** | Move agent to another location or back to reserve |
| **Deploy** (reserve) | Assign to one location + mock “invite sent” toast |
| **Add location** | Attach an org location to the project |

This is the primary fix for “agent ↔ location UX is confusing” — **locations first**, editable anytime after create.

---

## 8. Agent portal (field day)

**URLs:** `/my` → `/my/projects/:projectId`  

### 8.1 Field day card (ACTIVE projects)

Checklist:

1. Survey downloaded on device  
2. Checked in at site  
3. Collecting responses  

Actions:

- **Mark survey ready**  
- **Check in** (uses assigned location, or first project location)  
- **Start collecting**  
- **Check out**  

### 8.2 Responses

Table of synced responses with treatment labels (Flagged / waiting, Approved, Not approved) and dispute flow for rejections.

---

## 9. Quality Control flow

**URL:** `/projects/:id/quality-control/review` (+ `/ai`)  

1. Responses land as **Flagged / waiting**  
2. Reviewer **Accept** → Approved  
3. Reviewer **Reject** (+ reason, e.g. GPS outside area) → Not approved  
4. **Reflag** returns a decided item to Flagged / waiting  
5. Agents may **dispute** a rejection → Disputes tab  

Geofence policy in prototype: **flag first** (do not hard-block submit by default). Live cockpit surfaces in vs out of fence counts.

---

## 10. Org-level surfaces (manager)

| Route | Purpose |
|-------|---------|
| `/projects` | Project list, create, resume drafts |
| `/agents` | Org Field Team directory |
| `/reviewers` | QC reviewer directory |
| `/contacts` | Org predefined contact lists (Default + custom). Used for Assigned projects; assign to field agents in wizard / project Contacts. |
| `/locations` | Org location CRUD + map + radius (geofence) |
| `/settings` | App / role settings |

**Contacts model:** Org Contacts = predefined people for Assigned projects (lists + Default). Project Contacts = those people on a project, optionally assigned to Field Agents. Field Team (`/agents`) = active collectors. Wizard/project adds mirror to Default; assignment to agents is optional (soft info if unassigned). Agent-capacity / pool UX is deferred to Field Team later.

---

## 11. Key data concepts (mock)

| Concept | Meaning |
|---------|---------|
| `collectionMode` | `OPEN` (intercept) vs `ASSIGNED` (predefined respondents) |
| `purpose` | Contact list purpose; UI uses `respondents` only today |
| `poolType` | Always `respondent` for Contacts lists today |
| `studyType` | `SINGLE` vs `LONGITUDINAL` |
| `agentLocationMap` | agent → location ids; `[]` = reserve |
| `fielding[]` | Per project+agent day-of presence |
| `reviewItems` | QC queue |
| `fieldAgentResponses` | Agent-visible synced responses |
| `Location.radiusKm` | Geofence radius used in UI copy / flags |

---

## 12. Demo path (mall story)

1. Open **Camp Area Intercept Study** → `/projects/prj-2`  
2. **Locations** — see Camp vs Shaniwar Wada rosters + Siddharth in **Reserve** → Deploy  
3. **Live** — checked-in counts, online/offline, outside-geofence chips, open QC  
4. Switch Dev role → **Field Agent** → open Camp project → **Check in** / collect / check out  
5. Manager returns to **Quality Control** → approve / not approve / reflag  

---

## 13. Explicitly later (not built)

- Real GPS / device sync / payments (UPI, PayPal)  
- Hard geofence submit lock as default  
- Full WhatsApp-style presence messaging  
- Production auth / APIs  

---

## 14. Main code map

| Area | Path |
|------|------|
| Wizard | `src/apps/field-ranger/modules/projectWizard/CreateProjectScreen.tsx` |
| Wizard steps config | `src/apps/field-ranger/modules/projectWizard/wizardHelpers.ts` |
| Project shell / tabs | `src/apps/field-ranger/modules/projects/ProjectLayout.tsx` |
| Locations board | `src/apps/field-ranger/modules/projects/tabs/ProjectLocationsTab.tsx` |
| Live cockpit | `src/apps/field-ranger/modules/projects/tabs/ProjectLiveTab.tsx` |
| Agent portal | `src/apps/field-ranger/modules/agentPortal/MyProjectScreen.tsx` |
| Mock store / types | `src/apps/field-ranger/data/mock-store.ts`, `src/apps/field-ranger/types/models.ts` |
| Routes | `src/apps/field-ranger/AppRoutes.tsx` |

---

## 15. Product principles (from ops feedback)

1. Create wizard = **bootstrap**, not the only place to configure.  
2. Everything important must be **editable after create**.  
3. Agent ↔ location must be **simple and dynamic** (move, deploy, reserve).  
4. Optimize for the **day of fielding** (check-in, cockpit, geofence visibility).  
5. Understand the **operations problem** first; features follow the use case.
