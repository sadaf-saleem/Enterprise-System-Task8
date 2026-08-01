# Enterprise System Test Cases Matrix (Task 7)
**Project Name:** Enterprise Operations & Asset Modernization System  
**Total Test Cases:** 40  

---

### Module 1: Authentication & Access Control (TC-01 to TC-08)
| ID | Test Scenario | Steps | Expected Result | Result |
|---|---|---|---|---|
| TC-01 | Valid Staff Login | Input `staff@enterprise.com` + `Password@123` | Redirects to Staff Dashboard | PASS |
| TC-02 | Valid Supervisor Login | Input `supervisor@enterprise.com` + `Password@123` | Redirects to Supervisor Dashboard | PASS |
| TC-03 | Valid Manager Login | Input `manager@enterprise.com` + `Password@123` | Redirects to Manager Dashboard | PASS |
| TC-04 | Valid Admin Login | Input `admin@enterprise.com` + `Password@123` | Redirects to Admin Dashboard | PASS |
| TC-05 | Invalid Password Test | Input `admin@enterprise.com` + `WrongPass` | Rejection with HTTP 401 Unauthorized | PASS |
| TC-06 | Non-existent User | Input `fake@enterprise.com` | Rejection with HTTP 401 User Not Found | PASS |
| TC-07 | SQL Injection Attempt in Login | Input `' OR 1=1 --` into email field | Input sanitized, Authentication Failed | PASS |
| TC-08 | Rate Limiting Enforcement | Trigger >200 API requests within 15 mins | HTTP 429 Too Many Requests response | PASS |

---

### Module 2: Business Rules & Validations (TC-09 to TC-16)
| ID | Test Scenario | Steps | Expected Result | Result |
|---|---|---|---|---|
| TC-09 | Short Request Title | Submit title with <5 characters | HTTP 400 Validation Error | PASS |
| TC-10 | Negative Cost Validation | Submit `estimated_cost = -500` | Rejection: Cost must be > 0 | PASS |
| TC-11 | Zero Quantity Validation | Submit `quantity = 0` | Rejection: Quantity must be positive | PASS |
| TC-12 | Executive Budget Cap Rule | Submit `estimated_cost = 60000` | Rejection: Exceeds $50,000 threshold | PASS |
| TC-13 | Incomplete Justification | Submit justification with <15 chars | Rejection: Minimum length rule failed | PASS |
| TC-14 | Critical Urgency Validation | Submit Urgency='Critical' with short text | Rejection: Critical needs >30 chars | PASS |
| TC-15 | Invalid Category Validation | Submit `category = 'Electronics'` | Rejection: Category not in allowed list | PASS |
| TC-16 | Upper Quantity Constraint | Submit `quantity = 600` | Rejection: Exceeds 500 units limit | PASS |

---

### Module 3: Multi-Level Approval Workflow (TC-17 to TC-24)
| ID | Test Scenario | Steps | Expected Result | Result |
|---|---|---|---|---|
| TC-17 | Initial Request Submission | Staff submits new request | Initial status set to 'Pending Supervisor' | PASS |
| TC-18 | Supervisor Approval Step | Supervisor approves request | Status transitions to 'Pending Manager' | PASS |
| TC-19 | Manager Final Approval | Manager approves 'Pending Manager' request | Status transitions to 'Approved' | PASS |
| TC-20 | Supervisor Direct Bypass | Manager attempts approval on 'Pending Supervisor' | HTTP 403 Unauthorized State Transition | PASS |
| TC-21 | Staff Approval Attempt | Staff user calls `/workflow` approval API | HTTP 403 Forbidden Access | PASS |
| TC-22 | Supervisor Rejection | Supervisor rejects request | Status transitions directly to 'Rejected' | PASS |
| TC-23 | Manager Rejection | Manager rejects request | Status transitions directly to 'Rejected' | PASS |
| TC-24 | Re-Approval of Rejected Request | Attempt workflow on already 'Rejected' item | Rejection: Terminal state reached | PASS |

---

### Module 4: Secure File Uploads (TC-25 to TC-28)
| ID | Test Scenario | Steps | Expected Result | Result |
|---|---|---|---|---|
| TC-25 | Valid PDF Attachment | Upload a `.pdf` file (<5MB) | File saved in `/public/uploads` | PASS |
| TC-26 | Valid Image Attachment | Upload `.png` or `.jpg` file | File saved successfully | PASS |
| TC-27 | Executable File Rejection | Attempt uploading `.exe` file | Rejection with HTTP 400 Invalid File Type | PASS |
| TC-28 | Oversized File Rejection | Attempt uploading file >5MB | Rejection: File size limit exceeded | PASS |

---

### Module 5: Soft Delete, Trash & Recovery (TC-29 to TC-32)
| ID | Test Scenario | Steps | Expected Result | Result |
|---|---|---|---|---|
| TC-29 | Staff Soft Delete Execution | Manager calls soft-delete on request | Flag `is_deleted = 1` set | PASS |
| TC-30 | Exclude Soft Deleted Items | Fetch active requests list | Soft-deleted items hidden from view | PASS |
| TC-31 | Admin Restoration Process | Admin executes restore on trash item | Flag `is_deleted = 0` restored | PASS |
| TC-32 | Unauthorized Restoration | Staff user calls restore endpoint | HTTP 403 Forbidden | PASS |

---

### Module 6: Audit Logs & System Settings (TC-33 to TC-36)
| ID | Test Scenario | Steps | Expected Result | Result |
|---|---|---|---|---|
| TC-33 | Automated Action Logging | Create new request item | Audit log entry created with IP & payload | PASS |
| TC-34 | Audit Trail Visibility | Staff attempts to view audit logs | HTTP 403 Access Denied | PASS |
| TC-35 | Admin Audit Log Query | Admin fetches `/api/admin/audit-logs` | HTTP 200 Returns 100 recent entries | PASS |
| TC-36 | Settings Configuration | Admin updates company name | DB updated & reflected system-wide | PASS |

---

### Module 7: DevOps, Containers & Health (TC-37 to TC-40)
| ID | Test Scenario | Steps | Expected Result | Result |
|---|---|---|---|---|
| TC-37 | System Health Endpoint | Access `GET /api/health` | Returns `{"status": "UP"}` with HTTP 200 | PASS |
| TC-38 | Docker Build Verification | Run `docker build -t app .` | Image builds successfully with 0 errors | PASS |
| TC-39 | Docker Compose Orchestration | Run `docker-compose up` | Container runs with port 3000 mapped | PASS |
| TC-40 | Database Backup Script Execution | Run `node scripts/backup.js` | Backup database generated in `/backups` | PASS |