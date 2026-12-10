# HackTrack

A MERN stack web application for tracking internship applications and hackathon deadlines in one place, complete with a weekly upcoming deadlines view.

## Problem It Solves

Students applying to dozens of internships and hackathons often scatter links, deadlines, and application statuses across browser bookmarks, spreadsheets, and email threads. HackTrack centralizes every opportunity so nothing slips past its deadline.

## Features

- **Dashboard Overview**: Displays application counts across every status stage (`wishlist`, `applied`, `in-progress`, `shortlisted`, `rejected`, `selected`) and highlights deadlines due in the next 7 days sorted chronologically.
- **Filterable Applications List**: Browse all entries as responsive cards, filter by `type` (`internship` or `hackathon`) and `status`, and search case-insensitively by `title` or `organization`.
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
        StatusBadge.jsx            # Type and status pill badges
        applicationMeta.js         # UI labels, date formatters, and URL helper
      pages/
        DashboardPage.jsx          # Status counts + Upcoming Deadlines (next 7 days)
        ApplicationsPage.jsx       # Searchable and filterable list view
      App.jsx                      # Top-level view, modal, and refresh coordination
      index.css                    # Responsive plain CSS styles
      main.jsx                     # React DOM mount
    .env.example                   # Sample frontend API base URL
    index.html
    vite.config.js
    package.json
  .gitignore
  README.md
```

### Request Flow (React -> Express -> MongoDB)

1. A user interacts with a React page or component (for example, submitting `ApplicationForm` or changing a filter on `ApplicationsPage`).
2. The page calls a helper in `client/src/api/applications.js`, which sends an HTTP `fetch` request to the Express server (`VITE_API_URL`, defaulting to `http://localhost:5000/api`).
3. `server/src/app.js` applies `cors` (allowing the React dev origin) and `express.json()`, then routes `/api/applications/*` to `applicationRoutes.js`.
4. Route middleware in `validate.js` validates request payloads and `:id` ObjectId format, returning `400` with per-field errors immediately if invalid.
5. `applicationController.js` executes queries/mutations through the Mongoose `Application` model against MongoDB Atlas.
6. Successful responses return `{ success: true, ... }` JSON; missing records (`404`), Mongoose errors, or unexpected failures flow via `next(error)` into `errorHandler.js`, returning `{ success: false, message, errors }`.
7. `client/src/api/applications.js` parses the JSON response (or throws an `ApiError` containing field errors), and React updates the UI state.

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

The test suite uses Jest, Supertest, and `mongodb-memory-server` (no external MongoDB connection required):

```bash
cd server
npm test
```

## API Endpoints

Base path: `/api/applications` (plus `/api/health`)

| Method | Endpoint | Description | Query / Body | Success Status |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Health check | — | `200` |
| `GET` | `/api/applications` | List all applications | `?type=&status=&search=` | `200` |
| `GET` | `/api/applications/upcoming` | Deadlines due in the next 7 days across all statuses (sorted ascending) | — | `200` |
| `GET` | `/api/applications/:id` | Get a single application by ID | `:id` (ObjectId) | `200` |
| `POST` | `/api/applications` | Create a new application | JSON body (`title`, `type`, `organization`, `deadline`, optional `status`, `link`, `notes`) | `201` |
| `PUT` | `/api/applications/:id` | Update an existing application | `:id` + JSON fields to update | `200` |
| `DELETE` | `/api/applications/:id` | Delete an application | `:id` (ObjectId) | `200` |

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

> Add your screenshots here after running the application locally.

- **Dashboard View (Status Counts & Upcoming Deadlines):** `![Dashboard Screenshot](./screenshots/dashboard.png)`
- **Applications List & Filters:** `![Applications List Screenshot](./screenshots/applications-list.png)`
- **Add / Edit Application Form:** `![Application Form Screenshot](./screenshots/application-form.png)`

## Using Code0

### Entry 1
- **Task:** Add priority field (low, medium, high) with filter and badge
- **How Code0 helped:** Generated the priority field across model, validation, API filter and UI, then added query validation for invalid type, status and priority with tests.
- **What I verified independently:** Ran tests, checked create, edit, filter and default Medium in the browser, confirmed invalid priority returns 400
- **Outcome:** 18 of 18 tests passing, priority live with filter and badge.

### Entry 2
- **Task:** Add sort by deadline and created date
- **How Code0 helped:** Built a whitelist map for sort values so user input never reaches Mongoose directly, and wired the sort dropdown into the existing filters.
- **What I verified independently:** Ran the tests, checked all three sort options with filters in the browser, confirmed sort=title returns 400.
- **Outcome:** 23 of 23 tests passing, sorting live.

### Entry 3
- **Task:** Review test coverage and add edge case tests
- **How Code0 helped:** Reviewed the existing suite, listed untested cases, and wrote one isolated test per edge case.
- **What I verified independently:** Read the coverage list, checked each new test matches a real gap, ran the full suite.
- **Outcome:** 38 tests passing.

### Entry 4
- **Task:**
- **How Code0 helped:**
- **What I verified independently:**
- **Outcome:**

## Known Limitations

- **No Authentication / Single-User Scope**: There is no user login or multi-user data isolation; all entries live in a single shared collection.
- **No Reminders or Notifications**: Upcoming deadlines are highlighted on the Dashboard, without email, calendar, or push notifications.
- **No Pagination**: All matching applications are returned in one response, which works well for personal lists but would need pagination for very large datasets.
- **Client Automated Tests Not Included**: Backend routes and validation have automated Jest + Supertest coverage; frontend flows are verified manually and via Vite production build checks.
