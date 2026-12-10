# HackTrack

A MERN stack web application for tracking internship applications and hackathon deadlines in one place, complete with a weekly upcoming deadlines view.

## Problem It Solves

Students applying to dozens of internships and hackathons often scatter links, deadlines, and application statuses across browser bookmarks, spreadsheets, and email threads. HackTrack centralizes every opportunity so nothing slips past its deadline.

## Features

- **Dashboard Overview**: Displays application counts across every status stage (`wishlist`, `applied`, `in-progress`, `shortlisted`, `rejected`, `selected`) and highlights deadlines due in the next 7 days sorted chronologically.
- **Filterable & Sortable Applications List**: Browse all entries as responsive cards with `priority` badges (`low`, `medium`, `high`), filter by `type`, `status`, and `priority`, search case-insensitively by `title` or `organization`, and sort by newest added, deadline soonest, or deadline latest.
- **Add & Edit Form**: Validates required fields, URL format, and 500-character notes limit on the client while displaying per-field validation errors returned by the backend API.
- **Safe Delete**: Requires an explicit confirmation dialog before deleting an entry.
- **Consistent UI States**: Loading, empty, and retryable error states across every view.
- **Validated REST API & Central Error Handling**: Consistent `{ success, message, errors }` JSON responses for validation failures, invalid MongoDB ObjectIds, missing records, and unknown routes.

## Technologies Used

- **Database**: MongoDB Atlas with Mongoose
- **Backend**: Node.js, Express.js, CORS, dotenv
- **Frontend**: React.js (Vite), plain CSS
- **Testing**: Jest, Supertest, `mongodb-memory-server`

## Architecture

### Folder Structure

```text
hacktrack/
  server/
    src/
      config/
        db.js                      # Mongoose connection setup
      models/
        Application.js             # Application schema, enums, and URL validator
      routes/
        applicationRoutes.js       # /api/applications route definitions
      controllers/
        applicationController.js   # CRUD, filter, and 7-day upcoming handlers
      middleware/
        validate.js                # Request body & ObjectId validation
        errorHandler.js            # 404 fallback & central JSON error formatter
      app.js                       # Express app configuration (CORS, JSON, routes)
    tests/
      applications.test.js         # Jest + Supertest API integration tests
    server.js                      # Entry point: loads .env, connects DB, starts server
    .env.example                   # Sample backend environment variables
    package.json
  client/
    src/
      api/
        applications.js            # Centralized fetch wrapper & API endpoint helpers
      components/
        ApplicationCard.jsx        # Card display for an internship or hackathon
        ApplicationForm.jsx        # Reusable Add/Edit modal form with validation
        ConfirmDialog.jsx          # Delete confirmation modal
        Navbar.jsx                 # Top navigation bar & Add button
        StateMessage.jsx           # Shared loading, empty, and error state UI
        StatusBadge.jsx            # Type, status, and priority pill badges
        applicationMeta.js         # UI labels, date formatters, and URL helper
      pages/
        DashboardPage.jsx          # Status counts + Upcoming Deadlines (next 7 days)
        ApplicationsPage.jsx       # Searchable, filterable, and sortable list view
      App.jsx                      # Top-level view, modal, and refresh coordination
      index.css                    # Responsive plain CSS styles
      main.jsx                     # React DOM mount
    .env.example                   # Sample frontend API base URL
    index.html
    vite.config.js
    package.json
  docs/
    screenshots/                   # Project screenshots for README
  .gitignore
  README.md
```

## How a request flows

Here is the 7-step lifecycle for `POST /api/applications` (with the same pattern used across all endpoints):

1. **Global middleware (`server/src/app.js`)**: An incoming request passes through `cors(...)` (allowing the React dev origin) and `express.json()` (parsing the JSON body into `req.body`; malformed JSON triggers a `SyntaxError` straight into `errorHandler` with `400`).
2. **Router (`server/src/routes/applicationRoutes.js`)**: Express matches `/api/applications` + `POST /` and chains `validateCreateApplication` followed by `createApplication`.
3. **Validation middleware (`server/src/middleware/validate.js`)**: Checks required strings (`title`, `organization`), enums (`type`, `status`, `priority`), calendar date (`deadline`), optional `http/https` URL (`link`), and max 500-char `notes`. Invalid input returns `400 { success: false, message: 'Validation failed', errors }` immediately; valid input calls `next()`.
4. **Controller (`server/src/controllers/applicationController.js`)**: `createApplication` extracts only `ALLOWED_FIELDS` with `buildApplicationPayload(req.body)`, normalizes any `YYYY-MM-DD` `deadline` to noon UTC (`T12:00:00.000Z`), and calls `Application.create(payload)`.
5. **Model & Database (`server/src/models/Application.js` + MongoDB Atlas)**: Mongoose applies defaults (`status: 'wishlist'`, `priority: 'medium'`), trims strings, runs schema validation, adds `createdAt` / `updatedAt` timestamps, and inserts the document into MongoDB.
6. **Success Response**: The controller sends `201 { success: true, message: 'Application created successfully', data: application }`.
7. **Error Handling (`server/src/middleware/errorHandler.js`)**: Any error thrown or forwarded via `next(error)` (caught by `asyncHandler`) flows into the 4-argument `errorHandler(err, req, res, next)`, which maps `ValidationError`, `CastError`, duplicate keys (`11000`), `404` missing records, or `500` server errors into consistent `{ success: false, message, errors }` JSON.

## Setup and Installation

### Prerequisites

- **Node.js**: v18 or higher (tested on Node `v22.18.0` and npm `10.9.3`)
- **MongoDB Atlas** account (free M0 cluster)

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/uday30380/HackTrack.git
cd HackTrack

cd server
npm install

cd ../client
npm install
```

### 2. Configure MongoDB Atlas & Environment Variables

1. In MongoDB Atlas, create a cluster, add a database user (username + password), and allow network access from your IP address (or `0.0.0.0/0` for local development).
2. Copy your Atlas connection string and create `server/.env` from `server/.env.example`:

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/hacktrack?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

3. Optionally create `client/.env` from `client/.env.example` if your backend runs on a non-default URL:

```env
VITE_API_URL=http://localhost:5000/api
```

## Running the Application & Tests

### Run the Backend Server

```bash
cd server
npm run dev      # Development with nodemon
# or
npm start        # Production start with node
```

The API listens on `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### Run the Frontend Client

In a second terminal:

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

### Run Backend Tests

The test suite uses Jest, Supertest, and `mongodb-memory-server` (`38` integration tests, no external MongoDB connection required):

```bash
cd server
npm test
```

## API Endpoints

Base path: `/api/applications` (plus `/api/health`)

| Method | Endpoint | Description | Query / Body | Success Status |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check | — | `200` |
| `GET` | `/api/applications` | List all applications with filtering & sorting | `?type=&status=&priority=&sort=&search=` | `200` |
| `GET` | `/api/applications/upcoming` | Deadlines due in the next 7 local days across all statuses (sorted ascending) | — | `200` |
| `GET` | `/api/applications/:id` | Get a single application by ID | `:id` (ObjectId) | `200` |
| `POST` | `/api/applications` | Create a new application | JSON body (`title`, `type`, `organization`, `deadline`, optional `status`, `priority`, `link`, `notes`) | `201` |
| `PUT` | `/api/applications/:id` | Update an existing application | `:id` + JSON fields to update | `200` |
| `DELETE` | `/api/applications/:id` | Delete an application | `:id` (ObjectId) | `200` |

- Allowed `sort` values on `GET /api/applications`: `deadline`, `-deadline`, `-createdAt` (default `-createdAt`).
- `/api/applications/upcoming` intentionally filters only by the 7-day local deadline window across all statuses (including `rejected` or `selected` entries).

Error responses follow a consistent JSON structure:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": {
    "title": "Title is required"
  }
}
```

## Screenshots

> Screenshots use sample data to show the features; the entries are not real application records.

### Dashboard View (Status Counts & Upcoming Deadlines)
![Dashboard Screenshot](docs/screenshots/dashboard.png)

### Applications List, Filters & Sort
![Applications List Screenshot](docs/screenshots/list-filters.png)

### Add / Edit Application Form & Validation
![Application Form Screenshot](docs/screenshots/form-validation.png)

### Delete Confirmation Dialog
![Delete Confirmation Screenshot](docs/screenshots/delete-dialog.png)

## Using Code0

> Note: Much of the implementation for these tasks was generated with Google Antigravity, an AI coding agent, alongside Code0. Each entry below describes the AI-assisted work and what I verified myself.

### Entry 1
- **Task:** Add priority field (low, medium, high) with filter and badge
- **How the AI tools helped:** Generated the priority field across model, validation, API filter and UI, then added query validation for invalid type, status and priority with tests.
- **What I verified independently:** Ran tests, checked create, edit, filter and default Medium in the browser, confirmed invalid priority returns 400
- **Outcome:** 18 of 18 tests passing, priority live with filter and badge.

### Entry 2
- **Task:** Add sort by deadline and created date
- **How the AI tools helped:** Built a whitelist map for sort values so user input never reaches Mongoose directly, and wired the sort dropdown into the existing filters.
- **What I verified independently:** Ran the tests, checked all three sort options with filters in the browser, confirmed sort=title returns 400.
- **Outcome:** 23 of 23 tests passing, sorting live.

### Entry 3
- **Task:** Review test coverage and add edge case tests
- **How the AI tools helped:** Reviewed the existing suite, listed untested cases, and wrote one isolated test per edge case.
- **What I verified independently:** Read the coverage list, checked each new test matches a real gap, ran the full suite.
- **Outcome:** 38 tests passing.

### Entry 4
- **Task:** Review and refactor the controller and error handler
- **How the AI tools helped:** Reviewed the controller, validation and error handler, found duplicated field lists and repeated try/catch, explained the request flow, then extracted asyncHandler, createHttpError and query helpers, and added duplicate key handling.
- **What I verified independently:** Read the review before approving edits, confirmed the same 38 tests pass, ran the app in the browser.
- **Outcome:** 38 of 38 tests passing, no API changes, cleaner controller.

## Known Limitations

- **No Authentication / Single-User Scope**: There is no user login or multi-user data isolation; all entries live in a single shared collection.
- **No Reminders or Notifications**: Upcoming deadlines are highlighted on the Dashboard, without email, calendar, or push notifications.
- **No Pagination**: All matching applications are returned in one response, which works well for personal lists but would need pagination for very large datasets.
- **Client Automated Tests Not Included**: Backend routes and validation have automated Jest + Supertest coverage; frontend flows are verified manually and via Vite production build checks.
