# CLAUDE.md — Suhba Backend

REST API for a Vienna-focused Muslim community PWA. Crowd-sourced prayer spots + halal food directory.

---

## Stack

- Java **17**, Spring Boot 3.3.4, Maven
- PostgreSQL 15 (Flyway migrations, `ddl-auto: validate`)
- MapStruct 1.6.2 + Lombok 1.18.34 (Lombok **before** MapStruct in `annotationProcessorPaths`)
- SpringDoc OpenAPI 2.5.0
- H2 in-memory for tests (`@ActiveProfiles("test")`)

---

## Package layout

```
com.suhba/
├── SuhbaApplication.java
├── configuration/SpringDocConfiguration.java
├── controller/rest/PrayerSpotController.java, HalalSpotController.java
├── exception/BLException.java, DALException.java, GlobalExceptionHandler.java
├── services/
│   ├── PrayerSpotService.java, HalalSpotService.java   ← interfaces
│   ├── impl/PrayerSpotServiceImpl.java, HalalSpotServiceImpl.java
│   ├── dto/PrayerSpotDto.java, HalalSpotDto.java, NearbyQueryDto.java
│   └── mapper/PrayerSpotMapper.java, HalalSpotMapper.java
└── persistence/
    ├── entities/PrayerSpotEntity.java, HalalSpotEntity.java
    └── repositories/PrayerSpotRepository.java, HalalSpotRepository.java
```

---

## Key rules

1. `jakarta.*` everywhere — never `javax.*`
2. Entities never leave the service layer — controllers use DTOs only
3. `distanceKm` is computed in service (haversine), never stored in DB
4. New spots always start `PENDING`; service sets `status`, `upvotes`, `featured` — never the caller
5. Flyway manages schema — never use `ddl-auto: create/update`
6. Every admin route carries `@PreAuthorize("hasRole('ADMIN')")` (session auth, CSRF on `/api/admin/**`). Keep it that way when adding endpoints
7. Never read the client IP from the request directly. Use `ClientIpFilter.resolve()`, which takes the rightmost `X-Forwarded-For` hop; the leftmost is caller-supplied and spoofable
8. Every public-facing text field needs a `@Size` cap, and every field rendered as a link needs the `^(https?://.*)?$` pattern
9. `haversine()` and `boundingBox()` are private methods in each ServiceImpl — no shared util class

---

## Data model

**prayer_spots**: `id, name, description, address, district, latitude, longitude, type (MOSQUE/MUSALLA/PUBLIC/OFFICE/OTHER), wudu_available, sistan_available, friday_prayer, status (PENDING/APPROVED/REJECTED), submitted_by, created_at, updated_at, upvotes`

**halal_spots**: same base fields + `category (RESTAURANT/GROCERY/BUTCHER/CAFE/BAKERY/OTHER), phone, website, certified, certification_body, featured` + child table `halal_spot_cuisines(spot_id, cuisine)`

**flyer_submissions**: `id, image (bytea), content_type, caption, submitted_by, created_at`
— a queue, not storage. Rows live until the flyer script drains them, which is why the
bytes may sit in a database behind a 3-connection pool.

`cuisines` on `HalalSpotEntity` uses `FetchType.EAGER` to avoid `LazyInitializationException` outside transaction.

---

## API endpoints

Both resources follow the same pattern under `/api/v1/{prayer-spots,halal-spots}`:

- `GET /nearby?latitude=&longitude=&radiusKm=` — `@ModelAttribute`, not `@RequestBody`
- `GET /pending` — admin queue
- `GET /{id}`
- `POST /` — `X-User-Id` header → `submittedBy`
- `POST /{id}/upvote`
- `PATCH /{id}/approve`
- `PATCH /{id}/reject`

Halal spots also have `GET /featured`.

**Flyers** (`/api/v1/flyers`) are the short path into the event pipeline: `POST` takes a
multipart `photo` (plus optional `caption`) and parks it. The claimed content type is
ignored — `FlyerServiceImpl` sniffs the magic bytes and takes only JPEG, PNG and WebP.
Uploads have their own caps in `PublicWriteGuardFilter`: 4MB a request, five an hour per
address. The admin side (`/api/admin/flyers`: list, `/{id}/image`, `DELETE`) exists for
`scripts/fetch-app-flyers.sh`, which downloads each poster into the repo's `flyers/`
folder and deletes the row. No image is ever served to a reader.

`findNearby` sorts by `distanceKm` asc; featured halal spots bubble up within same distance band.

---

## Local dev

```bash
# Start DB only
docker compose up -d db

# Run app
SPRING_PROFILES_ACTIVE=local mvn spring-boot:run

# Swagger UI
open http://localhost:8080/swagger-ui.html
```

Credentials: `suhba / suhba`, DB `suhba` on port 5432.

---

## Out of scope (not yet implemented)

- Public user accounts (only admins authenticate)
- Durable upvote dedupe: it is in-memory per instance, so it resets on deploy and does not
  survive scaling to more than one container. Same for the login lockout.
