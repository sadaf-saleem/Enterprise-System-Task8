# Modernized Enterprise Operations & Asset System
**Allied Software Engineers – Web & DevOps Task 6**

A web-based enterprise operations management system developed using **Node.js**, **Express**, and **asynchronous SQLite**. The application replaces manual spreadsheet-based workflows by providing secure role-based access, audit logging, and containerized deployment using Docker.

---

## 🛠 Key Features

- **Role-Based Access Control (RBAC):** Separate access levels for Admin, Operations Manager, and Staff users.
- **Audit Logging:** Records important system activities while protecting sensitive information.
- **Asynchronous SQLite Database:** Lightweight database implementation using the pure JavaScript `sqlite3` driver.
- **Docker Support:** Includes `Dockerfile` and `docker-compose.yml` for consistent deployment across environments.
- **CI/CD Ready:** GitHub Actions workflow for automated build and deployment.

---

## 🚀 Quick Start Guide

### Installation

1. Open a terminal inside the project directory:

   ```bash
   cd ase_web_devops_internship_task6
   ```

2. Install the required dependencies:

   ```bash
   npm install
   ```

3. Start the application:

   ```bash
   npm start
   ```

4. Open your browser and visit:

   ```
   http://localhost:3000
   ```

---

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@enterprise.com` | `Password@123` |
| Operations Manager | `manager@enterprise.com` | `Password@123` |
| Staff | `staff@enterprise.com` | `Password@123` |

---

## 🛠 Technology Stack

- Node.js
- Express.js
- SQLite (`sqlite3`)
- HTML5
- CSS3
- JavaScript (ES6)
- Docker
- GitHub Actions

---

## 📌 Project Overview

This project demonstrates the implementation of a secure enterprise operations management system with role-based authorization, audit logging, database persistence, and DevOps deployment practices. It was developed as part of the **Allied Software Engineers – Web & DevOps Task 6**.