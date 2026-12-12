# Complaint Management System

**Queensland University of Technology · IFN636 final project · Team project**

A customer submits a complaint and gets a reference number. An administrator assigns it to a staff member, who can then track the work through to resolution. The system records when each handover happens so the team can see who owns a complaint and how far it has progressed.

## How a complaint moves through the system

| Status | What happens |
| --- | --- |
| Pending | A customer submits a subject, description, category and priority. The system generates a reference such as `CMP-123456-AB12CD`. |
| Assigned | An administrator selects a staff member. The complaint records the assignee and assignment date. |
| In Progress | Staff begin working on the complaint. The system records the start date. |
| Resolved | Staff mark the complaint as resolved and the system records the resolution date. |

Administrators also manage staff accounts and complaint categories. Inactive categories stay out of the submission form.

## Team and contributions

This repository brings together the original project and the team's work in [Tiu's fork](https://github.com/TiuDepZai/complaint-management-system) through [pull request #31](https://github.com/ahmadsaif24/complaint-management-system/pull/31).

**Muhammad Ahmad Saif** worked on complaint assignment and status tracking, the staff dashboard, complaint list rendering and automated tests. See the [contributor history](https://github.com/ahmadsaif24/complaint-management-system/graphs/contributors) for the team's individual contributions.

## Architecture

- **Web client** — [React and Tailwind CSS](frontend/src) provide the dashboards and forms. Axios sends requests to the API.
- **REST API** — [Express routes](backend/routes) handle authentication, categories, complaints and administration. Middleware checks JSON Web Tokens and role permissions.
- **Data layer** — [Mongoose models](backend/models) link complaints to users and categories in MongoDB. The complaint model generates references and stores status timestamps.
- **Business rules** — [Controllers](backend/controllers) and the [access proxy](backend/src/core/proxy) handle complaint operations. [Observers](backend/observers) handle logging and notifications.

## Run locally

Use Node.js 22 with npm and a running MongoDB instance. From the repository root, install the dependencies for both applications.

```sh
npm ci --prefix backend
npm ci --prefix frontend
```

Create `backend/.env` using the following keys. Replace both placeholders with separate, randomly generated values before starting the server. Use a fresh local database and keep this file out of Git.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/ifn636_local
JWT_SECRET=<your-random-signing-key>
PORT=5001
adminEmail=admin@example.test
adminPassword=<your-local-admin-password>
```

On startup the server creates an administrator if the configured email is absent. Changing the password in this file does not reset an existing account. For email notifications, configure `EMAIL_USER` and `EMAIL_PASS` separately.

Start the API and client in separate terminals from the repository root.

```sh
npm start --prefix backend
```

```sh
npm start --prefix frontend
```

Open [the client](http://localhost:3000) and check that [the API health endpoint](http://localhost:5001/ping) returns `pong`. To use another API host, set `REACT_APP_API_URL` in `frontend/.env.local` before starting or building the client.

## Testing and verification

```sh
npm test --prefix backend
npm run build --prefix frontend
```

The [controller tests](backend/test/example_test.js) use Mocha, Chai and Sinon to check category operations, complaint access, assignment rules and error responses. They stub data access, so they do not require MongoDB or verify the full browser workflow.

For a manual check, create an active category and staff account as the administrator. Register a customer, submit a complaint, then assign it as the administrator. Sign in as the assigned staff member and verify the status changes. The [Postman collection](IFN636.postman_collection.json) provides additional API examples.

## Deployment

The [GitHub Actions workflow](.github/workflows/ci.yml) targets a self-hosted runner on pushes to `main`. It controls PM2 processes on that host. Review the runner, environment secrets and process scope before using it on a shared machine.
