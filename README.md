# Complaint Hub - A Complaint Management System

**Queensland University of Technology · Team project**

[Launch Complaint Hub](https://complaint-management-system-demo.netlify.app/) · [Explore the React interface](frontend/src/) · [Explore the Express API](backend/) · [Run locally](#run-locally)

Complaint Hub brings customer reports, staff assignments and resolution updates into one place. Our team built the application with React, Express, Node.js and MongoDB.

## The business problem

When complaints move between teams, customers can lose track of progress and staff can lose sight of who is responsible. Complaint Hub gives each case a reference number and a timeline that follows it through every handover.

## [Try the portfolio demo](https://complaint-management-system-demo.netlify.app/)

Create a complaint, edit its details and switch roles to follow it through to resolution.

![Create a complaint and update its description](https://raw.githubusercontent.com/ahmadsaif24/ahmadsaif24.github.io/main/previews/complaint-hub.gif)

> [!NOTE]
> The data shown is provided for demo purposes only and does not come from a production database.

The demo runs the React interface with a browser-only data adapter. It starts with three sample complaints. No account, MongoDB connection or email delivery is involved.

1. As **Customer**, register a complaint and note its reference.
2. Choose **Admin**, find the complaint and assign it to Jordan Reed.
3. Choose **Staff** and change the status to **In Progress**, then **Resolved**.
4. Return to **Customer** to see the updated timeline. **Reset demo** restores the sample records.

Changes stay in this tab through refreshes. The [Netlify configuration](netlify.toml) sets `REACT_APP_DEMO=true` for this build only. Leave it unset to run the full application locally or on EC2.

## How a complaint moves through the system

| Status | What happens |
| --- | --- |
| Pending | A customer submits a subject, description, category and priority. The system generates a reference such as `CMP-123456-AB12CD`. |
| Assigned | An administrator selects a staff member. The complaint records the assignee and assignment date. |
| In Progress | Staff begin working on the complaint. The system records the start date. |
| Resolved | Staff mark the complaint as resolved and the system records the resolution date. |

Administrators also manage staff accounts and complaint categories. Inactive categories stay out of the submission form.

## Project team

**Team members** · [@ahmadsaif24](https://github.com/ahmadsaif24) · [@TiuDepZai](https://github.com/TiuDepZai) · [@ScarlettRojas](https://github.com/ScarlettRojas) · [@Eliardr](https://github.com/Eliardr)

**Tutor** · [@rajuiit](https://github.com/rajuiit)

**Muhammad Ahmad Saif** worked on complaint assignment and status tracking, the staff dashboard, complaint list rendering and automated tests. See the [contributor history](https://github.com/ahmadsaif24/complaint-management-system/graphs/contributors) for the team's individual contributions.

## Architecture

- **Web client** — [React and Tailwind CSS](frontend/src) provide the dashboards and forms. Axios sends requests to the API.
- **REST API** — [Express routes](backend/routes) handle authentication, categories, complaints and administration. Middleware checks JSON Web Tokens and role permissions.
- **Data layer** — [Mongoose models](backend/models) link complaints to users and categories in MongoDB. The complaint model generates references and stores status timestamps.
- **Business rules** — [Controllers](backend/controllers) and the [access proxy](backend/src/core/proxy) handle complaint operations. [Observers](backend/observers) handle logging and notifications.

## Run locally

Use Node.js 22 with npm and a running MongoDB instance. From the repository root, install the dependencies for both applications.

```sh
git clone https://github.com/ahmadsaif24/complaint-management-system.git
cd complaint-management-system
npm ci --prefix backend
npm ci --prefix frontend
```

Create `backend/.env` using the following keys. Replace both placeholders with separate, randomly generated values before starting the server. Use a fresh local database and keep this file out of Git.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/complaints_local
JWT_SECRET=<your-random-signing-key>
PORT=5001
adminEmail=admin@example.test
adminPassword=<your-local-admin-password>
```

If both admin settings are supplied, the server creates an administrator if the configured email is absent. Changing the password in this file does not reset an existing account. For email notifications, configure `EMAIL_USER` and `EMAIL_PASS` separately.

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
npm test --prefix frontend -- --watchAll=false --runInBand
npm run build --prefix frontend
```

The [demo tests](frontend/src/App.test.js) check assignment, status transitions, reset and category visibility. The [controller tests](backend/test/example_test.js) use Mocha, Chai and Sinon to check category operations, complaint access, assignment rules and error responses. They stub data access, so they do not require MongoDB or verify the full browser workflow.

For a manual check, create an active category and staff account as the administrator. Register a customer, submit a complaint, then assign it as the administrator. Sign in as the assigned staff member and verify the status changes. The Postman collection in the repository root provides additional API examples.

## API quick reference

Send the login token as `Authorization: Bearer <token>` on protected requests.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Register or sign in |
| GET | `/api/categories/active` | Populate the customer form |
| POST | `/api/categories` | Create a category as an administrator |
| GET, POST | `/api/complaints` | List visible complaints or submit a new one |
| PUT, DELETE | `/api/complaints/:id` | Update or remove a complaint subject to role checks |
| GET, POST | `/api/admin/staff` | List or create staff accounts as an administrator |
| PUT | `/api/complaints/:id/assign` | Assign a staff member using `staffId` |

## AWS EC2 and PM2

The university project used an EC2 host with a self-hosted GitHub Actions runner and PM2. The [workflow](.github/workflows/ci.yml) runs on pushes to `main`, installs dependencies, builds React, runs the backend tests and writes the production environment file from GitHub secrets. The original PM2 commands affect every managed process on that runner. Use a dedicated host. This deployment is separate from the Netlify demo.

### Reproduce the full-stack setup

On an Ubuntu EC2 instance, install Git, Node.js 22, npm and Nginx. Use a non-root deployment account. Allow HTTPS and HTTP to Nginx, restrict SSH to trusted addresses and keep MongoDB and port 5001 off the public internet.

1. Clone the repository and install dependencies as above. Set up `backend/.env` with a dedicated MongoDB connection, a fresh signing key and initial administrator credentials. Restrict access with `chmod 600 backend/.env`.
2. Install PM2 with `npm install -g pm2` under your Node.js user account. Then run the following from the project root. Replace the example origin with the HTTPS address of your EC2 site.

```bash
npm test --prefix backend
REACT_APP_API_URL=https://complaints.example.org npm run build --prefix frontend
sudo mkdir -p /var/www/complaints
sudo cp -R frontend/build/. /var/www/complaints/
cd backend
pm2 start server.js --name complaints-api
pm2 save
pm2 startup
```

3. Run the startup command PM2 prints for the deployment account. In the Nginx server block for your domain, configure these paths and enable TLS with a certificate for that domain.

```nginx
root /var/www/complaints;
location / { try_files $uri $uri/ /index.html; }
location /api/ { proxy_pass http://127.0.0.1:5001; }
location = /ping { proxy_pass http://127.0.0.1:5001; }
```

4. Run `sudo nginx -t && sudo systemctl reload nginx`. Check `curl http://127.0.0.1:5001/ping`, then check the public HTTPS health endpoint. Use `pm2 logs complaints-api` for diagnostics and `pm2 restart complaints-api --update-env` after backend changes.

The manual setup serves the copied build through Nginx. Repeat the build and copy steps after frontend changes. The original workflow does not copy files into this example Nginx directory.
