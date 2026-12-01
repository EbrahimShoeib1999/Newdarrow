# API Migration Reference

## Backend API Base URL

`http://localhost:3005/api/v1`

## Migrated Endpoints (NestJS)

### Auth
| Method | Path | Status |
|---|---|---|
| POST | `/auth/login` | VERIFIED |
| POST | `/auth/register` | VERIFIED |
| POST | `/auth/refresh` | VERIFIED |
| POST | `/auth/logout` | VERIFIED |
| GET | `/auth/me` | VERIFIED |
| PATCH | `/auth/profile` | IMPLEMENTED |
| GET | `/auth/my-entitlements` | VERIFIED |

### Companies
| Method | Path | Status |
|---|---|---|
| GET | `/companies` | VERIFIED |
| GET | `/companies/:id` | VERIFIED |
| POST | `/companies` | VERIFIED |
| PATCH | `/companies/:id` | VERIFIED |

### Branches
| Method | Path | Status |
|---|---|---|
| GET | `/branches` | VERIFIED |
| POST | `/branches` | VERIFIED |
| PATCH | `/branches/:id` | VERIFIED |
| DELETE | `/branches/:id` | VERIFIED |

### CRM
| Method | Path | Status |
|---|---|---|
| GET/POST/PATCH/DELETE | `/crm/leads/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/crm/contacts/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/crm/deals/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/crm/tasks/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/crm/notes/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/crm/quotations/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/crm/contracts/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/crm/activities/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/crm/attachments/*` | VERIFIED |

### Tasks
| Method | Path | Status |
|---|---|---|
| GET/POST/PATCH/DELETE | `/tasks/*` | VERIFIED |
| GET/POST/PATCH/DELETE | `/tasks/:id/comments/*` | VERIFIED |

### Settings
| Method | Path | Status |
|---|---|---|
| GET/PATCH | `/settings/*` | VERIFIED |

### Platform (48 routes)
See `docs/platform/PLATFORM-API-INVENTORY.md` for complete list.

### HR (backend verified)
| Method | Path | Status |
|---|---|---|
| GET/POST/PATCH/DELETE | `/hr/*` | VERIFIED MIGRATED (backend — employees, attendance, leave-requests; 42 e2e tests passing) |

### Finance (backend verified)
| Method | Path | Status |
|---|---|---|
| GET/POST/PATCH/DELETE | `/finance/*` | VERIFIED MIGRATED (backend — invoices CRUD, 7 e2e tests passing) |

## Not Yet Migrated (No NestJS Endpoints)

The following domains have NO NestJS backend endpoints and are entirely Firebase-dependent:

- People/HR frontend (attendance, daily reports, work schedules, performance)
- Meetings
- Notifications (tenant-level)
- Chat
- Projects
- Facilities
- Real Estate
- School
- Custom Modules
- Marketing/Agency
- Automation
- Companies Pricing
- Auth Profile
- Auth OTP

## Frontend API Client

- Location: `src/lib/api-client.ts`
- Base URL: `API_BASE_URL` from `src/lib/constants.ts` = `/api` (proxied to `http://localhost:3005/api/v1` in dev)
- Authentication: Bearer token via request interceptor
- Token refresh: Automatic on 401 via refresh token rotation

## Frontend Service Migration Pattern

Migrated services use `apiClient` from `src/lib/api-client.ts`:
```typescript
import { apiClient } from "@/lib/api-client";
const response = await apiClient.get("/domain/endpoint");
```

Not-yet-migrated services use Firebase SDK directly:
```typescript
import { getFirestore, collection, getDocs } from "firebase/firestore";
```
