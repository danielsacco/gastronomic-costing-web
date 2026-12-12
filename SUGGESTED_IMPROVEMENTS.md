# Suggested Improvements

Use this document to record proposed improvements for the web application. Add
one entry per suggestion and update its status as work progresses.

| ID | Area | Suggested improvement | Expected benefit | Priority | Status | Dependencies |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-001 | Ingredient prices / units | When recording a package price, fetch and display only the units compatible with that ingredient's original package unit. | Prevent users from recording prices that later cannot be converted for recipe costing. | High | Proposed | API: IMP-001 |
| IMP-002 | Localization / authentication | Preserve the language selected by the user before login after the login flow completes. | Keep the interface consistent with the user's chosen language across authentication. | Medium | Proposed | None |
| IMP-003 | Navigation / layout | Evaluate using tabs to organize content and avoid excessively long pages. | Make content easier to navigate and reduce scrolling on pages with many sections. | Medium | Proposed | None |
| IMP-004 | User profile | Let users view and edit profile details such as their photo and phone number. | Allow users to manage their personal details from the web application. | Medium | Proposed | API: IMP-002 |
| IMP-005 | Business navigation | When the user belongs to exactly one business, open its catalog directly and show the business name instead of the selection view. Show a create-business action only when the user has permission; retain the selection view when there are multiple businesses. | Remove an unnecessary navigation step while keeping business creation available to eligible users. | Medium | Proposed | API: IMP-003 |

## Status and priority

- **Status:** Proposed, Planned, In progress, Completed, or Deferred.
- **Priority:** Low, Medium, or High.

## Evaluation notes

- **IMP-001:** The current price-entry selector shows every supported unit,
  regardless of the ingredient. Consume the API's compatible-units list for
  the selected ingredient and handle its loading and error states before
  allowing a price to be submitted. See the API repository's **IMP-001** for
  the endpoint and server-side validation.
- **IMP-005:** The current screen always shows the business list and creation
  form, then opens the catalog after selection. The API currently exposes
  per-business roles, not a separate permission to create/manage businesses;
  use the capability from API **IMP-003** rather than inferring it from a
  membership role.
