# INVORA – Client & Invoice Management System

**INVORA** is a modern Client and Invoice Management System designed to help businesses manage their clients, create professional invoices, track payments, and monitor business activity through a clean dashboard.

## ✨ Features

- **Dashboard** – Overview of clients, invoices, revenue, and business activity.
- **Client Management** – Add, view, edit, and manage client information.
- **Invoice Management** – Create, view, and manage invoices.
- **Invoice Designer** – Design professional invoices with an editable Craft.js-based editor.
- **Invoice Details** – Manage invoice dates, due dates, items, taxes, discounts, and totals.
- **Payment Tracking** – Track invoice payment status and outstanding balances.
- **Reports** – View business and invoice summaries.
- **Company Settings** – Manage company information and invoice details.
- **Authentication** – Login page and protected dashboard routes.

## 🛠️ Tech Stack

- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Craft.js
- React Hot Toast
- Lucide React
- Recharts
- Framer Motion
- JavaScript

## 📁 Project Structure

```text
INVORA/
├── public/
├── src/
│   ├── components/
│   ├── context/
│   ├── layouts/
│   ├── pages/
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
```

### 2. Navigate to the project

```bash
cd INVORA
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## 💾 Data Storage

The current frontend version uses browser localStorage for storing application data, including clients, invoices, and company information.

A backend API integration is planned for a future development phase.

## 🔐 Authentication

The application includes a login page and protected routes. Current authentication is part of the frontend implementation and is not yet connected to a production backend authentication service.

## 🎨 Design

INVORA follows a minimal luxury dashboard design approach, featuring:

- Ivory and charcoal color palette
- Champagne gold accents
- DM Sans and Playfair Display typography
- Clean layouts and responsive interface
- Professional invoice presentation