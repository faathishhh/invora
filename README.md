
# INVORA – Invoice Management System

A modern, full-stack invoice management application designed to simplify business invoicing, client management, payment tracking, and financial reporting.

## Overview

**INVORA** is a full-stack invoice management system built with React and Django REST Framework. It provides a centralized platform for managing clients, creating professional invoices, recording payments, and monitoring business performance.

The application features a minimal luxury interface with a clean dashboard and an interactive invoice designer.

## Features

### 1. Authentication
- User registration and login.
- JWT-based authentication.
- Access and refresh token handling.
- Protected application routes.

### 2. Dashboard
- Overview of business revenue.
- Total clients and invoices.
- Payment statistics.
- Recent invoices.
- Monthly revenue charts.
- Invoice status summaries.

### 3. Client Management
- Add new clients.
- Edit client information.
- View client details.
- Delete clients.
- Search and manage client records.

### 4. Invoice Management
- Create and edit invoices.
- Automatic invoice numbering.
- Select clients.
- Add multiple invoice items.
- Calculate subtotal, discounts, taxes, and grand total.
- Manage invoice statuses.
- View and delete invoices.

### 5. Invoice Designer
- Interactive invoice editor powered by Craft.js.
- A4 invoice layout.
- Editable business and client details.
- Editable payment and bank information.
- Custom invoice sections.
- Business details loaded from Business Settings.
- Invoice-specific business information snapshots.

### 6. Payment Management
- Record payments against invoices.
- Support multiple payment methods.
- Maintain payment history.
- Automatically update paid amount and outstanding balance.
- Update invoice payment status.

### 7. Reports
- Revenue summaries.
- Monthly financial charts.
- Invoice status distribution.
- Recent invoice information.
- CSV report export.

### 8. Business Settings
- Business name and contact information.
- Business address and website.
- GST/tax registration number.
- Business logo.
- Bank account information.
- IFSC and UPI details.
- Default payment terms and invoice footer.

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Craft.js
- Recharts
- Lucide React
- React Hot Toast
- html2canvas-pro
- jsPDF

### Backend
- Python
- Django
- Django REST Framework
- PostgreSQL
- Psycopg
- Simple JWT
- Django CORS Headers
- DRF Spectacular
- Pillow
- ReportLab
- Python Decouple

## Project Structure

```text
invora/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── features/
│       │   ├── auth/
│       │   ├── business/
│       │   ├── clients/
│       │   ├── invoices/
│       │   └── payments/
│       ├── layouts/
│       ├── pages/
│       ├── services/
│       └── ...
│
├── server/
│   ├── accounts/
│   ├── business/
│   ├── clients/
│   ├── config/
│   ├── invoices/
│   ├── payments/
│   ├── manage.py
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

Make sure the following are installed:

- Node.js and npm
- Python
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd invora
```

### 2. Backend Setup

```powershell
cd server
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a `.env` file inside the `server` directory and configure your database and Django environment variables.

Example:

```env
SECRET_KEY=your_django_secret_key
DEBUG=True
DB_NAME=invora_db
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_HOST=localhost
DB_PORT=5432
```

Create the PostgreSQL database and configure the environment variables according to your Django settings.

Run database migrations:

```bash
python manage.py migrate
```

Start the backend server:

```bash
python manage.py runserver
```

Backend runs at:

`http://127.0.0.1:8000/`

### 3. Frontend Setup

Open another terminal:

```bash
cd client
npm install
```

Configure the frontend API URL if required by the project configuration.

Start the development server:

```bash
npm run dev
```

Frontend runs at the local URL displayed by Vite, usually:

`http://localhost:5173/`

## API Modules

| Module | Endpoint |
|---|---|
| Authentication | `/api/auth/` |
| Clients | `/api/clients/` |
| Invoices | `/api/invoices/` |
| Payments | `/api/payments/` |
| Business Settings | `/api/business/` |

Authentication endpoints include login, current-user profile, and token refresh.

## Invoice Statuses

- Draft
- Pending
- Paid
- Partially Paid
- Overdue
- Cancelled

## PDF Generation

INVORA uses `html2canvas-pro` and `jsPDF` to generate downloadable invoice PDFs.

The PDF generation process captures the invoice layout and converts it into a downloadable PDF document, with page-break handling for multi-page invoices.

## Design

INVORA follows a minimal luxury design approach.

| Element | Color |
|---|---|
| Primary | `#171916` |
| Background | `#F7F6F2` |
| Accent | `#B49A72` |

## Security Notes

- JWT authentication is used for protected API access.
- User-specific records are scoped to the authenticated user.
- Environment variables are used for sensitive configuration.
- Never commit `.env` files, database credentials, or secret keys.

## Project Status

Core modules have been implemented and integrated. Final testing, deployment configuration, and further improvements may still be required.

## Author

**Fathima Sakira P T**

GitHub: [faathishhh](https://github.com/faathishhh)

---

*INVORA – Manage Your Business. Simplify Your Invoices.*
