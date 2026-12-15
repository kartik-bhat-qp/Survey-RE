# Respondent integrity — Custom option

Help file for testers reviewing the **Custom** respondent integrity flow in the Surveys prototype.

**Prototype path:** Settings → Respondent integrity → **Custom**  
**Example survey:** Opinium (`/surveys/22/settings?tab=respondent-integrity`)  
**Shareable HTML:** open `/help/respondent-integrity-custom.html` while the local app is running

---

## What Custom does

Use **Custom** when you want to score respondents with your own security platform account (for example ReDem) instead of QuestionPro’s built-in Respondent integrity checks.

At the end of the survey, the request is built and sent to the connected platform. The score is stored with the response.

---

## 1. Choose Custom

1. Open the survey → **Settings** → **Respondent integrity**.
2. Select **Custom** — *Use your own security platform account.*

![Custom option selected](screenshots/01-custom-option.png)

| Field | What to do |
| --- | --- |
| **Platform** | Choose **ReDem** (Dtect is coming soon). |
| **Endpoint** | Pre-filled for ReDem (`https://api.redem.io/v3/addRespondent`). Read-only for ReDem. |
| **ReDem API key** | Enter the survey’s ReDem api-key. Use **Show** to reveal it. |

The key stays with this survey.

---

## 2. Quality checks

Toggle which checks are sent with the response. Empty answers, short grids, and missing timings are left out so one blank does not reject the whole request.

![Quality checks](screenshots/02-quality-checks.png)

| Code | Check | Notes |
| --- | --- | --- |
| **TS** | Section timing | Pick which blocks send duration. |
| **OES** | Open ends | Pick open-ended questions; optional **Duplicate detection**. |
| **CHS** | Coherence | Pick questions included in the coherence check. |
| **GQS** | Matrix patterns | Pick matrix questions (patterns need enough rows). |
| **BAS** | Typing behaviour | Keystrokes and pastes on open ends. |

### Selecting questions or blocks

Open the **Questions** or **Blocks** menu:

- When there are **more than 5** items: **Search**, **Select all**, and **Deselect all** appear.
- Truncated labels show the **full text after hovering for 3 seconds**.

![Question picker with search and select all](screenshots/03-question-picker.png)

---

## 3. Action on score

![Action on score and failed call](screenshots/04-action-on-score.png)

| Setting | Options / meaning |
| --- | --- |
| **Action on score** | **Quality terminate** — external sample leaves with Quality terminate and the supplier’s quality-terminate link. **Record the score only** — store the score and do not route anyone out. |
| **Terminate if lower than or equal to** | Pass mark (default **60**). A score of 60 or below terminates. A score of **−999** means that check could not be evaluated. |
| **When the call fails or times out** | **Pass and flag as −999** — do not treat a bad request or timeout as a low score. **Quality terminate** — treat a missing score as a fail. |

![Failed-call options](screenshots/05-failed-call-options.png)

---

## 4. Test connection and Save

1. Enter an API key.
2. Click **Test connection** — prototype shows a success toast when the key is present.
3. Click **Save** — settings are kept for this survey in the prototype (local persistence).

---

## Test checklist

Use this list when sharing the help file for QA:

- [ ] **Custom** vs **Respondent integrity** switch correctly.
- [ ] Platform = ReDem; endpoint locked; API key Show/Hide works.
- [ ] Each quality check toggle on/off updates the count links (for example `8 of 8 questions`).
- [ ] Question/block menus: search + select all/deselect all only when **more than 5** items.
- [ ] Truncated question: hover **3 seconds** → full text near the row; no horizontal scroll in the menu.
- [ ] Action on score, terminate threshold, and **Pass and flag as −999** options match the labels above.
- [ ] **Test connection** without a key shows an error toast; with a key shows success.
- [ ] **Save** shows a success toast and persists after refresh.

---

## Screenshots (for sharing)

All PNGs live in [`screenshots/`](screenshots/):

1. `01-custom-option.png` — Custom selected + platform / API key  
2. `02-quality-checks.png` — Quality checks list  
3. `03-question-picker.png` — Multi-select with Search / Select all  
4. `04-action-on-score.png` — Score actions and threshold  
5. `05-failed-call-options.png` — Pass and flag as −999  

Zip the `docs/respondent-integrity-custom/` folder or send the HTML URL when the prototype is running.
