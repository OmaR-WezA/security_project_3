# Secure Messaging Application (Project 3)

A high-security, end-to-end encrypted (E2EE) messaging platform built with Node.js, Express, SQLite, and React. 

## Tech Stack
- **Backend**: Node.js, Express, **MySQL** (`mysql2`).
- **Frontend**: Plain HTML, CSS, and Vanilla JS (Modern Glassmorphism).
- **Security**: 
  - `bcrypt` for password hashing.
  - `node-forge` for RSA (E2EE).

## Prerequisites
- Node.js & npm
- **MySQL Server** (Ensure it is running)

## Project Structure
```
security_project_3/
├── public/          # Static frontend files (HTML/CSS/JS)
├── src/
│   ├── index.js     # Main entry point
│   ├── db.js        # Database connection & init
│   ├── middleware/  # Auth & security middle wares
│   └── routes/      # Modular API endpoints
├── .env             # Environment variables
└── package.json     # Dependencies & scripts
```

## Setup & Run
1. **Configure Database**:
   Update `.env` with your MySQL credentials.
2. **Install & Run**:
   ```bash
   npm install
   npm run dev
   ```
3. **Initialize Tables**:
   Visit `http://localhost:3000/api/init`.

### How it works:
1. **Registration**: 
   - The browser generates a 1024-bit RSA key pair.
   - The **Public Key** is stored on the server.
   - The **Private Key** is saved in `localStorage` and never leaves the client.
2. **Messaging**:
   - Messages are encrypted with the recipient's public key before transmission.
   - Only the recipient can decrypt the message locally.

## How to Run
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the server**:
   ```bash
   node server.js
   ```
3. **Access the app**:
   Open `http://localhost:3000` in your browser. (Note: You can also use `http://localhost:3000/api/init` to manually ensure the database is initialized).

### 4. Usage
- Open `http://localhost:3000` in your browser.
- Create an account (Registration).
- Log in and start sending secure, encrypted messages.
