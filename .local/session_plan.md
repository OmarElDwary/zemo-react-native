# Objective
Deep review of ZEMO revealed 25+ issues across auth, UX, data integrity, and code quality. Fix all critical and important issues to make the app enterprise-ready for launch.

# Tasks

### T001: Auto-redirect logged-in users past Intro/Login screens
- **Blocked By**: []
- **Details**:
  - In `app/index.tsx` (intro screen), check `isLoggedIn` from UserContext. If true, redirect to `/(tabs)` immediately
  - Prevents logged-in users from seeing the intro/login screens on every app restart
  - Files: `app/index.tsx`
  - Acceptance: Logged-in user goes straight to home tab on app launch

### T002: Auth guard — protect tab routes from unauthenticated access
- **Blocked By**: []
- **Details**:
  - In `app/(tabs)/_layout.tsx`, check `isLoggedIn` from UserContext. If not logged in and not loading, redirect to `/login`
  - Prevents deep-linking into tabs without being authenticated
  - Files: `app/(tabs)/_layout.tsx`
  - Acceptance: Unauthenticated users are redirected to login when trying to access tabs

### T003: Fix create-trip wizard — fetch real vehicles from API instead of hardcoded SAVED_VEHICLES
- **Blocked By**: []
- **Details**:
  - Replace `SAVED_VEHICLES` constant in `app/(tabs)/create-trip.tsx` with a `useQuery` call to `GET /api/vehicles?phone=X`
  - Use vehicles from user's saved vehicles in the vehicle selection step
  - Add "Add new vehicle" link that navigates to `/my-vehicle`
  - Files: `app/(tabs)/create-trip.tsx`
  - Acceptance: Step 5 shows user's real saved vehicles from API

### T004: Fix create-trip wizard — show error alert on submission failure + better date inputs
- **Blocked By**: []
- **Details**:
  - In `handleCreate`, show `Alert.alert` with error message when API call fails
  - In `addDriver` catch block, show alert instead of silently swallowing error
  - Fix date/time inputs: add placeholder formatting hints (DD/MM/YYYY, HH:MM)
  - Files: `app/(tabs)/create-trip.tsx`
  - Acceptance: User sees clear error messages on failures

### T005: Fix join-trip flow — validate pickup/dropoff inputs + prevent double-submit
- **Blocked By**: []
- **Details**:
  - In `join-trip-pickup.tsx`: require non-empty pickup input before proceeding (don't silently default to "My Location")
  - In `join-trip-dropoff.tsx`: require non-empty dropoff input, add early return if `isSubmitting` is already true in the submit handler
  - Files: `app/join-trip-pickup.tsx`, `app/join-trip-dropoff.tsx`
  - Acceptance: Empty inputs show validation error; double-submit prevented

### T006: Backend — normalize phone on registration + validate join code lookup + seat capacity check
- **Blocked By**: []
- **Details**:
  - In `/api/auth/register`, strip non-digit chars from phone before storing
  - In `/api/trips/lookup`, reject empty/null code strings explicitly
  - In `/api/join-requests/:id/accept`, add seat capacity check (count accepted requests vs total seats)
  - Files: `server/routes.ts`
  - Acceptance: Phone normalization consistent; empty join codes rejected; overbooking prevented

### T007: Backend — add trip status lifecycle + delete trip authorization
- **Blocked By**: []
- **Details**:
  - Add `status` field to Trip type ("active" | "completed" | "cancelled") with default "active"
  - Add `POST /api/trips/:id/complete` and `POST /api/trips/:id/cancel` endpoints
  - Trip join code lookup should only return active trips
  - `DELETE /api/trips/:id` should verify requester phone matches organizerPhone
  - Files: `server/routes.ts`, `server/storage.ts`
  - Acceptance: Trips have lifecycle states; deletion requires organizer phone

### T008: Fix RouteMap compact mode + clean unused props
- **Blocked By**: []
- **Details**:
  - Implement compact mode for RouteMap (smaller markers, reduced spacing, hide legend)
  - Files: `components/RouteMap.tsx`
  - Acceptance: compact prop actually changes the rendering

### T009: Trip detail page — edit trip name, delete confirmation, capacity display
- **Blocked By**: [T007]
- **Details**:
  - Replace "Coming Soon" on Edit Trip with inline name editing via Alert.prompt or TextInput
  - Add confirmation dialog before deleting a trip
  - Show rider count / seat capacity on trip detail
  - Files: `app/trip/[id].tsx`
  - Acceptance: Edit trip name works; delete has confirmation; capacity shown

### T010: Notifications — derive from real trip/join request data + empty states
- **Blocked By**: []
- **Details**:
  - Replace hardcoded sample notifications with data from join requests and trip updates
  - Add backend endpoint `GET /api/notifications?phone=X` that aggregates recent join requests for user's trips
  - Show proper empty state when no notifications exist
  - Files: `app/(tabs)/notifications.tsx`, `server/routes.ts`
  - Acceptance: Notifications reflect real activity; clean empty state

### T011: Forgot-password flow — wire to backend
- **Blocked By**: []
- **Details**:
  - Add `POST /api/auth/reset-password` endpoint that updates user password by phone
  - Wire forgot-password screen's final step to call the API
  - Files: `app/forgot-password.tsx`, `server/routes.ts`
  - Acceptance: Password reset updates the stored password

### T012: Server-side join code generation with collision checking
- **Blocked By**: []
- **Details**:
  - Move join code generation to `POST /api/trips` in backend
  - Generate unique alphanumeric code, check for collisions before storing
  - Frontend uses code returned from API instead of generating locally
  - Files: `server/routes.ts`, `app/(tabs)/create-trip.tsx`
  - Acceptance: Join codes are unique and generated server-side
