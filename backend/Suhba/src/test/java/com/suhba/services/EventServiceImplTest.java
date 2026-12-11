package com.suhba.services;

import com.suhba.exception.BLException;
import com.suhba.persistence.entities.EventEntity;
import com.suhba.persistence.entities.PrayerTimeEntity;
import com.suhba.persistence.repositories.EventRepository;
import com.suhba.persistence.repositories.PrayerTimeRepository;
import com.suhba.services.dto.EventDto;
import com.suhba.services.dto.NearbyQueryDto;
import com.suhba.services.impl.EventServiceImpl;
import com.suhba.services.mapper.EventMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EventServiceImplTest {

    private static final ZoneId VIENNA = ZoneId.of("Europe/Vienna");

    @Mock private EventRepository repository;
    @Mock private PrayerTimeRepository prayerTimes;
    @Mock private EventMapper mapper;
    @InjectMocks private EventServiceImpl service;

    @Test
    void getAll_returnsApprovedEventsOrderedByStartTime() {
        EventEntity entity = buildEntity(48.2, 16.37);
        when(repository.findAllByStatusOrderByStartTimeAsc(EventEntity.ApprovalStatus.APPROVED))
            .thenReturn(List.of(entity));
        when(mapper.entityToDto(entity)).thenReturn(buildDto(48.2, 16.37));

        List<EventDto> result = service.getAll();

        assertThat(result).hasSize(1);
        verify(repository).findAllByStatusOrderByStartTimeAsc(EventEntity.ApprovalStatus.APPROVED);
    }

    @Test
    void getUpcoming_returnsUpcomingEvents() {
        EventEntity entity = buildEntity(48.2, 16.37);
        when(repository.findUpcoming(any(Instant.class), any(LocalDate.class)))
            .thenReturn(List.of(entity));
        when(mapper.entityToDto(entity)).thenReturn(buildDto(48.2, 16.37));

        List<EventDto> result = service.getUpcoming();

        assertThat(result).hasSize(1);
        verify(repository).findUpcoming(any(Instant.class), any(LocalDate.class));
    }

    @Test
    void submit_savesPendingWithZeroUpvotes() {
        EventDto input = buildDto(48.2, 16.37);
        EventEntity entity = buildEntity(48.2, 16.37);
        EventEntity saved = buildEntity(48.2, 16.37);
        saved.setStatus(EventEntity.ApprovalStatus.PENDING);
        saved.setUpvotes(0);
        saved.setSubmittedBy("user1");

        when(mapper.dtoToEntity(input)).thenReturn(entity);
        when(repository.save(any())).thenReturn(saved);
        when(mapper.entityToDto(saved)).thenReturn(input);

        service.submit(input, "user1");

        verify(repository).save(argThat(e ->
            e.getStatus() == EventEntity.ApprovalStatus.PENDING &&
            e.getUpvotes() == 0 &&
            "user1".equals(e.getSubmittedBy())
        ));
    }

    @Test
    void submit_defaultsRequiresRegistrationToFalseWhenTheClientOmitsIt() {
        EventDto input = buildDto(48.2, 16.37);
        input.setRequiresRegistration(null);
        EventEntity entity = buildEntity(48.2, 16.37);

        when(mapper.dtoToEntity(input)).thenReturn(entity);
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(entity)).thenReturn(input);

        service.submit(input, "user1");

        verify(repository).save(argThat(e -> Boolean.FALSE.equals(e.getRequiresRegistration())));
    }

    @Test
    void submit_keepsRequiresRegistrationWhenSet() {
        EventDto input = buildDto(48.2, 16.37);
        input.setRequiresRegistration(true);
        EventEntity entity = buildEntity(48.2, 16.37);

        when(mapper.dtoToEntity(input)).thenReturn(entity);
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(entity)).thenReturn(input);

        service.submit(input, "user1");

        verify(repository).save(argThat(e -> Boolean.TRUE.equals(e.getRequiresRegistration())));
    }

    @Test
    void submit_rejectsAPriceOnAFreeEvent() {
        EventDto input = buildDto(48.2, 16.37);
        input.setIsFree(true);
        input.setPriceCents(1500);

        assertThatThrownBy(() -> service.submit(input, "user1"))
            .isInstanceOf(BLException.class)
            .hasMessageContaining("free event cannot carry a price");

        verify(repository, never()).save(any());
    }

    @Test
    void submit_rejectsAFromPriceWithoutAnAmountToQualify() {
        EventDto input = buildDto(48.2, 16.37);
        input.setIsFree(false);
        input.setPriceFrom(true);

        assertThatThrownBy(() -> service.submit(input, "user1"))
            .isInstanceOf(BLException.class)
            .hasMessageContaining("priceFrom needs a priceCents");

        verify(repository, never()).save(any());
    }

    @Test
    void submit_defaultsPriceFromToFalseWhenTheClientOmitsIt() {
        EventDto input = buildDto(48.2, 16.37);
        input.setIsFree(false);
        input.setPriceCents(13900);
        input.setPriceFrom(null);
        EventEntity entity = buildEntity(48.2, 16.37);

        when(mapper.dtoToEntity(input)).thenReturn(entity);
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(entity)).thenReturn(input);

        service.submit(input, "user1");

        verify(repository).save(argThat(e -> Boolean.FALSE.equals(e.getPriceFrom())));
    }

    @Test
    void submit_withStartPrayer_takesTheTimeOfDayFromThePrayerCalendar() {
        EventDto input = buildDto(48.2, 16.37);
        // Only the date of startTime matters once a prayer is given; 00:00 stands for
        // "16 October", the way the submit form sends a date-only pick.
        input.setStartTime(Instant.parse("2026-10-16T00:00:00Z"));
        input.setStartPrayer(EventEntity.StartPrayer.MAGHRIB);
        EventEntity entity = buildEntity(48.2, 16.37);

        when(prayerTimes.findByDate(LocalDate.of(2026, 10, 16)))
            .thenReturn(Optional.of(buildPrayerTimes(LocalTime.of(18, 7))));
        when(mapper.dtoToEntity(input)).thenReturn(entity);
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(entity)).thenReturn(input);

        service.submit(input, "user1");

        // 18:07 Vienna in October is 16:07 UTC.
        verify(repository).save(argThat(e ->
            e.getStartTime().equals(Instant.parse("2026-10-16T16:07:00Z"))
        ));
    }

    @Test
    void submit_withoutStartPrayer_keepsTheSubmittedStartTime() {
        EventDto input = buildDto(48.2, 16.37);
        EventEntity entity = buildEntity(48.2, 16.37);

        when(mapper.dtoToEntity(input)).thenReturn(entity);
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(entity)).thenReturn(input);

        service.submit(input, "user1");

        verify(prayerTimes, never()).findByDate(any());
        verify(repository).save(argThat(e ->
            e.getStartTime().equals(Instant.parse("2026-06-05T12:00:00Z"))
        ));
    }

    @Test
    void submit_withStartPrayer_throwsWhenTheCalendarHasNoSuchDay() {
        EventDto input = buildDto(48.2, 16.37);
        input.setStartTime(Instant.parse("2030-10-16T00:00:00Z"));
        input.setStartPrayer(EventEntity.StartPrayer.MAGHRIB);

        when(prayerTimes.findByDate(LocalDate.of(2030, 10, 16))).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.submit(input, "user1"))
            .isInstanceOf(BLException.class)
            .hasMessageContaining("No prayer times");
    }

    @Test
    void getById_throwsBLExceptionWhenNotFound() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getById(999L))
            .isInstanceOf(BLException.class)
            .hasMessageContaining("999");
    }

    @Test
    void getById_returnsDto_whenFound() {
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setId(1L);
        EventDto dto = buildDto(48.2, 16.37);

        when(repository.findById(1L)).thenReturn(Optional.of(entity));
        when(mapper.entityToDto(entity)).thenReturn(dto);

        EventDto result = service.getById(1L);
        assertThat(result).isNotNull();
    }

    @Test
    void approve_setsStatusToApproved() {
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setId(1L);
        entity.setStatus(EventEntity.ApprovalStatus.PENDING);

        when(repository.findById(1L)).thenReturn(Optional.of(entity));
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(any())).thenReturn(buildDto(48.2, 16.37));

        service.approve(1L);

        verify(repository).save(argThat(e ->
            e.getStatus() == EventEntity.ApprovalStatus.APPROVED
        ));
    }

    @Test
    void reject_setsStatusToRejected() {
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setId(1L);
        entity.setStatus(EventEntity.ApprovalStatus.PENDING);

        when(repository.findById(1L)).thenReturn(Optional.of(entity));
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(any())).thenReturn(buildDto(48.2, 16.37));

        service.reject(1L);

        verify(repository).save(argThat(e ->
            e.getStatus() == EventEntity.ApprovalStatus.REJECTED
        ));
    }

    @Test
    void upvote_incrementsUpvotesByOne() {
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setId(1L);
        entity.setUpvotes(2);

        when(repository.findById(1L)).thenReturn(Optional.of(entity));
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(any())).thenReturn(buildDto(48.2, 16.37));

        service.upvote(1L);

        verify(repository).save(argThat(e -> e.getUpvotes() == 3));
    }

    @Test
    void findNearby_sortsByStartTimeAscending() {
        Instant earlier = Instant.parse("2026-06-01T10:00:00Z");
        Instant later   = Instant.parse("2026-06-01T15:00:00Z");

        EventEntity e1 = buildEntity(48.2, 16.37);
        e1.setStartTime(later);
        EventEntity e2 = buildEntity(48.201, 16.371);
        e2.setStartTime(earlier);

        EventDto dto1 = buildDto(48.2, 16.37);
        dto1.setStartTime(later);
        EventDto dto2 = buildDto(48.201, 16.371);
        dto2.setStartTime(earlier);

        when(repository.findUpcomingInBoundingBox(
                any(Instant.class), any(LocalDate.class),
                anyDouble(), anyDouble(), anyDouble(), anyDouble()))
            .thenReturn(List.of(e1, e2));
        when(mapper.entityToDto(e1)).thenReturn(dto1);
        when(mapper.entityToDto(e2)).thenReturn(dto2);

        NearbyQueryDto query = NearbyQueryDto.builder()
            .latitude(48.2).longitude(16.37).radiusKm(10.0).build();

        List<EventDto> result = service.findNearby(query);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).getStartTime()).isBefore(result.get(1).getStartTime());
    }

    @Test
    void getPending_returnsOnlyPendingEvents() {
        EventEntity entity = buildEntity(48.2, 16.37);
        when(repository.findAllByStatus(EventEntity.ApprovalStatus.PENDING))
            .thenReturn(List.of(entity));
        when(mapper.entityListToDtoList(anyList())).thenReturn(List.of(buildDto(48.2, 16.37)));

        List<EventDto> result = service.getPending();

        assertThat(result).hasSize(1);
        verify(repository).findAllByStatus(EventEntity.ApprovalStatus.PENDING);
    }

    @Test
    void update_replacesCategoriesWithTheWholeSetFromTheDto() {
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setId(1L);

        EventDto dto = buildDto(48.2, 16.37);
        dto.setCategories(Set.of(
            EventEntity.EventCategory.LECTURE, EventEntity.EventCategory.YOUTH));

        when(repository.findById(1L)).thenReturn(Optional.of(entity));
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(any())).thenReturn(dto);

        service.update(1L, dto);

        verify(repository).save(argThat(e -> e.getCategories().equals(Set.of(
            EventEntity.EventCategory.LECTURE, EventEntity.EventCategory.YOUTH))));
    }

    // ── Recurring series ──────────────────────────────────────────────────────

    @Test
    void getUpcoming_weeklySeries_reportsTheNextOccurrenceInsteadOfTheFirst() {
        EventEntity series = buildSeries(EventEntity.Recurrence.WEEKLY);
        // Anchored on a Saturday far in the past, so every occurrence since has passed.
        series.setStartTime(Instant.parse("2020-01-04T17:00:00Z"));

        when(repository.findUpcoming(any(Instant.class), any(LocalDate.class)))
            .thenReturn(List.of(series));
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));

        List<EventDto> result = service.getUpcoming();

        assertThat(result).hasSize(1);
        Instant next = result.get(0).getStartTime();
        assertThat(next).isAfterOrEqualTo(Instant.now());
        assertThat(next.atZone(VIENNA).getDayOfWeek())
            .isEqualTo(Instant.parse("2020-01-04T17:00:00Z").atZone(VIENNA).getDayOfWeek());
        assertThat(next).isBefore(Instant.now().plus(7, ChronoUnit.DAYS));
    }

    @Test
    void getUpcoming_series_shiftsTheEndTimeByTheSameAmountAsTheStart() {
        EventEntity series = buildSeries(EventEntity.Recurrence.WEEKLY);
        series.setStartTime(Instant.parse("2020-01-04T17:00:00Z"));
        series.setEndTime(Instant.parse("2020-01-04T18:30:00Z"));

        when(repository.findUpcoming(any(Instant.class), any(LocalDate.class)))
            .thenReturn(List.of(series));
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));

        EventDto result = service.getUpcoming().get(0);

        assertThat(Duration.between(result.getStartTime(), result.getEndTime()))
            .isEqualTo(Duration.ofMinutes(90));
    }

    @Test
    void getUpcoming_biweeklySeries_skipsTheWeekInBetween() {
        EventEntity series = buildSeries(EventEntity.Recurrence.BIWEEKLY);
        Instant anchor = Instant.parse("2020-01-04T17:00:00Z");
        series.setStartTime(anchor);

        when(repository.findUpcoming(any(Instant.class), any(LocalDate.class)))
            .thenReturn(List.of(series));
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));

        Instant next = service.getUpcoming().get(0).getStartTime();

        assertThat(next).isAfterOrEqualTo(Instant.now());
        long days = ChronoUnit.DAYS.between(
            anchor.atZone(VIENNA).toLocalDate(), next.atZone(VIENNA).toLocalDate());
        assertThat(days % 14).isZero();
    }

    @Test
    void getUpcoming_monthlySeries_staysOnTheAnchorDayOfMonth() {
        EventEntity series = buildSeries(EventEntity.Recurrence.MONTHLY);
        // The 31st does not exist in every month. Counting from the anchor each time means
        // February clamps to the 28th without dragging every later month back with it.
        series.setStartTime(Instant.parse("2020-01-31T17:00:00Z"));

        when(repository.findUpcoming(any(Instant.class), any(LocalDate.class)))
            .thenReturn(List.of(series));
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));

        Instant next = service.getUpcoming().get(0).getStartTime();
        LocalDate date = next.atZone(VIENNA).toLocalDate();

        assertThat(next).isAfterOrEqualTo(Instant.now());
        assertThat(date.getDayOfMonth()).isEqualTo(date.lengthOfMonth() < 31 ? date.lengthOfMonth() : 31);
    }

    @Test
    void getUpcoming_seriesPastItsLastDate_dropsOutOfTheList() {
        EventEntity series = buildSeries(EventEntity.Recurrence.WEEKLY);
        series.setStartTime(Instant.parse("2020-01-04T17:00:00Z"));
        series.setRecurrenceUntil(LocalDate.of(2020, 3, 1));

        when(repository.findUpcoming(any(Instant.class), any(LocalDate.class)))
            .thenReturn(List.of(series));

        assertThat(service.getUpcoming()).isEmpty();
    }

    @Test
    void getUpcoming_oneOffEvent_keepsItsOwnStartTime() {
        EventEntity oneOff = buildEntity(48.2, 16.37);
        EventDto dto = buildDto(48.2, 16.37);

        when(repository.findUpcoming(any(Instant.class), any(LocalDate.class)))
            .thenReturn(List.of(oneOff));
        when(mapper.entityToDto(oneOff)).thenReturn(dto);

        assertThat(service.getUpcoming().get(0).getStartTime())
            .isEqualTo(Instant.parse("2026-06-05T12:00:00Z"));
        verifyNoInteractions(prayerTimes);
    }

    @Test
    void getUpcoming_prayerAnchoredSeries_takesEachOccurrencesTimeFromItsOwnDate() {
        EventEntity series = buildSeries(EventEntity.Recurrence.WEEKLY);
        series.setStartTime(Instant.parse("2020-01-04T17:00:00Z"));
        series.setStartPrayer(EventEntity.StartPrayer.MAGHRIB);

        when(repository.findUpcoming(any(Instant.class), any(LocalDate.class)))
            .thenReturn(List.of(series));
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));
        // The calendar only covers 2026, so anything later falls back to the anchor time.
        when(prayerTimes.findByDate(any())).thenAnswer(call -> {
            LocalDate date = call.getArgument(0);
            return date.getYear() == 2026
                ? Optional.of(buildPrayerTimes(LocalTime.of(18, 7)))
                : Optional.empty();
        });

        Instant next = service.getUpcoming().get(0).getStartTime();

        assertThat(next).isAfterOrEqualTo(Instant.now());
        // Whether the calendar had the date or not, the occurrence must still be real.
        assertThat(next.atZone(VIENNA).getDayOfWeek())
            .isEqualTo(Instant.parse("2020-01-04T17:00:00Z").atZone(VIENNA).getDayOfWeek());
    }

    @Test
    void getById_seriesPastItsLastDate_stillReturnsTheEventForItsDetailPage() {
        EventEntity series = buildSeries(EventEntity.Recurrence.WEEKLY);
        series.setId(1L);
        series.setStartTime(Instant.parse("2020-01-04T17:00:00Z"));
        series.setRecurrenceUntil(LocalDate.of(2020, 3, 1));

        when(repository.findById(1L)).thenReturn(Optional.of(series));
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));

        assertThat(service.getById(1L)).isNotNull();
    }

    @Test
    void submit_rejectsASeriesThatEndsBeforeItStarts() {
        EventDto input = buildDto(48.2, 16.37);
        input.setRecurrence(EventEntity.Recurrence.WEEKLY);
        input.setRecurrenceUntil(LocalDate.of(2026, 1, 1));

        assertThatThrownBy(() -> service.submit(input, "user1"))
            .isInstanceOf(BLException.class)
            .hasMessageContaining("recurrenceUntil");
    }

    @Test
    void submit_persistsTheRecurrenceAVisitorProposed() {
        EventDto input = buildDto(48.2, 16.37);
        input.setRecurrence(EventEntity.Recurrence.WEEKLY);
        input.setRecurrenceUntil(LocalDate.of(2026, 12, 31));
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setRecurrence(EventEntity.Recurrence.WEEKLY);
        entity.setRecurrenceUntil(LocalDate.of(2026, 12, 31));

        when(mapper.dtoToEntity(input)).thenReturn(entity);
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(entity)).thenReturn(input);

        service.submit(input, "user1");

        verify(repository).save(argThat(e ->
            e.getRecurrence() == EventEntity.Recurrence.WEEKLY &&
            LocalDate.of(2026, 12, 31).equals(e.getRecurrenceUntil()) &&
            e.getStatus() == EventEntity.ApprovalStatus.PENDING
        ));
    }

    @Test
    void update_persistsTheRecurrenceFromTheDto() {
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setId(1L);

        EventDto dto = buildDto(48.2, 16.37);
        dto.setRecurrence(EventEntity.Recurrence.WEEKLY);
        dto.setRecurrenceUntil(LocalDate.of(2026, 12, 31));

        when(repository.findById(1L)).thenReturn(Optional.of(entity));
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(any())).thenReturn(dto);

        service.update(1L, dto);

        verify(repository).save(argThat(e ->
            e.getRecurrence() == EventEntity.Recurrence.WEEKLY &&
            LocalDate.of(2026, 12, 31).equals(e.getRecurrenceUntil())
        ));
    }

    @Test
    void upvote_onASeries_answersWithTheNextOccurrenceNotTheAnchor() {
        EventEntity series = buildSeries(EventEntity.Recurrence.WEEKLY);
        series.setId(1L);
        series.setStartTime(Instant.parse("2020-01-04T17:00:00Z"));

        when(repository.findById(1L)).thenReturn(Optional.of(series));
        when(repository.save(any())).thenReturn(series);
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));

        EventDto result = service.upvote(1L);

        assertThat(result.getStartTime()).isAfterOrEqualTo(Instant.now());
    }

    @Test
    void update_dropsAnEndDateLeftBehindWhenTheSeriesBecomesAOneOff() {
        EventEntity entity = buildSeries(EventEntity.Recurrence.WEEKLY);
        entity.setId(1L);
        entity.setRecurrenceUntil(LocalDate.of(2026, 11, 30));

        EventDto dto = buildDto(48.2, 16.37);
        dto.setRecurrence(null);
        // The admin cleared the pattern but the form still carried the old end date.
        dto.setRecurrenceUntil(LocalDate.of(2026, 11, 30));

        when(repository.findById(1L)).thenReturn(Optional.of(entity));
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(any())).thenReturn(dto);

        service.update(1L, dto);

        verify(repository).save(argThat(e ->
            e.getRecurrence() == null && e.getRecurrenceUntil() == null));
    }

    @Test
    void submit_dropsAnEndDateSentWithoutARecurrence() {
        EventDto input = buildDto(48.2, 16.37);
        input.setRecurrence(null);
        input.setRecurrenceUntil(LocalDate.of(2026, 11, 30));
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setRecurrenceUntil(LocalDate.of(2026, 11, 30));

        when(mapper.dtoToEntity(input)).thenReturn(entity);
        when(repository.save(any())).thenReturn(entity);
        when(mapper.entityToDto(entity)).thenReturn(input);

        service.submit(input, "user1");

        verify(repository).save(argThat(e -> e.getRecurrenceUntil() == null));
    }

    @Test
    void getAllAdmin_projectsTheNextOccurrenceWithoutMovingTheAnchor() {
        // Anchored months ago, still running weekly: exactly the Fajr Club case that used
        // to show up in the admin list as "Vergangen" and vanish under "Bevorstehend".
        EventEntity series = buildSeries(EventEntity.Recurrence.WEEKLY);
        when(repository.findAll(any(org.springframework.data.domain.Sort.class)))
            .thenReturn(List.of(series));
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));

        List<EventDto> result = service.getAllAdmin();

        assertThat(result).hasSize(1);
        // The edit form writes startTime straight back, so it has to stay the anchor.
        assertThat(result.get(0).getStartTime()).isEqualTo(series.getStartTime());
        assertThat(result.get(0).getNextOccurrence()).isAfter(Instant.now());
    }

    @Test
    void getAllAdmin_leavesNextOccurrenceEmptyForAOneOff() {
        EventEntity entity = buildEntity(48.2, 16.37);
        when(repository.findAll(any(org.springframework.data.domain.Sort.class)))
            .thenReturn(List.of(entity));
        when(mapper.entityToDto(entity)).thenReturn(buildDto(48.2, 16.37));

        List<EventDto> result = service.getAllAdmin();

        assertThat(result.get(0).getNextOccurrence()).isNull();
    }

    @Test
    void getAllAdmin_keepsASeriesThatHasEndedButLeavesItWithoutANextOccurrence() {
        EventEntity series = buildSeries(EventEntity.Recurrence.WEEKLY);
        series.setRecurrenceUntil(series.getStartTime().atZone(VIENNA).toLocalDate().plusWeeks(2));
        when(repository.findAll(any(org.springframework.data.domain.Sort.class)))
            .thenReturn(List.of(series));
        when(mapper.entityToDto(series)).thenReturn(buildDto(48.2, 16.37));

        List<EventDto> result = service.getAllAdmin();

        // An expired series still belongs in the admin list, it just is not upcoming.
        assertThat(result).hasSize(1);
        assertThat(result.get(0).getNextOccurrence()).isNull();
    }

    private EventEntity buildSeries(EventEntity.Recurrence recurrence) {
        EventEntity entity = buildEntity(48.2, 16.37);
        entity.setRecurrence(recurrence);
        return entity;
    }

    private EventEntity buildEntity(double lat, double lng) {
        return EventEntity.builder()
            .title("Freitagsgebet")
            .address("Am Bruckhaufen 4")
            .district("1210")
            .latitude(lat)
            .longitude(lng)
            .startTime(Instant.parse("2026-06-05T12:00:00Z"))
            .categories(Set.of(EventEntity.EventCategory.PRAYER))
            .isFree(true)
            .status(EventEntity.ApprovalStatus.APPROVED)
            .submittedBy("tester")
            .upvotes(0)
            .build();
    }

    private PrayerTimeEntity buildPrayerTimes(LocalTime maghrib) {
        return PrayerTimeEntity.builder()
            .date(LocalDate.of(2026, 10, 16))
            .fajr(LocalTime.of(5, 50))
            .shuruq(LocalTime.of(7, 15))
            .dhuhr(LocalTime.of(12, 45))
            .asr(LocalTime.of(15, 37))
            .maghrib(maghrib)
            .isha(LocalTime.of(19, 37))
            .build();
    }

    private EventDto buildDto(double lat, double lng) {
        return EventDto.builder()
            .title("Freitagsgebet")
            .address("Am Bruckhaufen 4")
            .district("1210")
            .latitude(lat)
            .longitude(lng)
            .startTime(Instant.parse("2026-06-05T12:00:00Z"))
            .categories(Set.of(EventEntity.EventCategory.PRAYER))
            .isFree(true)
            .build();
    }
}
