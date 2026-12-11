package com.suhba.services.dto;

import com.suhba.persistence.entities.EventEntity;
import jakarta.validation.constraints.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Set;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventDto {

    private Long id;

    @NotBlank
    @Size(max = 200)
    private String title;

    @Size(max = 5000)
    private String description;

    @NotBlank
    @Size(max = 300)
    private String address;

    @NotBlank
    @Size(max = 50)
    private String district;

    @NotNull
    @DecimalMin("-90.0") @DecimalMax("90.0")
    private Double latitude;

    @NotNull
    @DecimalMin("-180.0") @DecimalMax("180.0")
    private Double longitude;

    @NotNull
    private Instant startTime;

    private Instant endTime;

    // When set, startTime's time-of-day is overwritten with that prayer's time
    // from the prayer_times calendar, and clients show the prayer, not a clock time.
    private EventEntity.StartPrayer startPrayer;

    // When set, the event is a series. On the public reads startTime/endTime carry the
    // next occurrence that has not passed yet, not the first one the organiser gave.
    private EventEntity.Recurrence recurrence;

    // Inclusive last date the series still runs on. null means open-ended.
    private LocalDate recurrenceUntil;

    // Admin reads only. The public reads project the next occurrence onto startTime, but
    // the admin form writes startTime straight back, so there it has to stay the anchor
    // the organiser gave. The occurrence a series should be judged by rides along here:
    // null for a one-off, and null for a series that has no occurrence left.
    private Instant nextOccurrence;

    @NotEmpty
    private Set<EventEntity.EventCategory> categories;

    // Empty or null means the announcement did not state a language.
    private Set<EventEntity.EventLanguage> languages;

    @Size(max = 200)
    private String organizer;

    @Size(max = 200)
    private String contactInfo;

    private Boolean isFree;

    // Entry price in euro cents. null means the announcement named no price, which is
    // not the same as free: a ticketed event whose price nobody knows stays null too.
    // Capped at 10_000_000 cents (100.000 EUR) so a stray keystroke cannot store a
    // nonsense amount.
    @Min(0)
    @Max(10_000_000)
    private Integer priceCents;

    // True when priceCents is the cheapest of several tiers, rendered as "ab 99 €".
    private Boolean priceFrom;

    @Size(max = 500)
    @Pattern(regexp = "^(https?://.*)?$", message = "googleMapsUrl must start with http:// or https://")
    private String googleMapsUrl;

    @Size(max = 500)
    @Pattern(regexp = "^https?://.*", message = "registrationUrl must start with http:// or https://")
    private String registrationUrl;

    private Boolean requiresRegistration;

    // null means the event is open to everyone.
    private EventEntity.Audience audience;

    private EventEntity.ApprovalStatus status;
    private Integer upvotes;
    private Double distanceKm;
}
