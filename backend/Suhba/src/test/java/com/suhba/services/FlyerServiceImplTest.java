package com.suhba.services;

import com.suhba.exception.BLException;
import com.suhba.persistence.entities.FlyerSubmissionEntity;
import com.suhba.persistence.repositories.FlyerSubmissionRepository;
import com.suhba.services.dto.FlyerSubmissionDto;
import com.suhba.services.impl.FlyerServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class FlyerServiceImplTest {

    // Mirrors the caps in FlyerServiceImpl; they are package-private there and this test
    // deliberately asserts the limit the service actually enforces.
    private static final int MAX_BYTES = 3 * 1024 * 1024;
    private static final int MAX_CAPTION_LENGTH = 500;

    private static final byte[] JPEG = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x42 };
    private static final byte[] PNG = { (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 1 };
    private static final byte[] WEBP = { 'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P' };

    private FlyerSubmissionRepository repository;
    private FlyerServiceImpl service;

    @BeforeEach
    void setUp() {
        repository = mock(FlyerSubmissionRepository.class);
        service = new FlyerServiceImpl(repository);
        when(repository.save(any())).thenAnswer(invocation -> {
            FlyerSubmissionEntity entity = invocation.getArgument(0);
            entity.setId(1L);
            return entity;
        });
    }

    @Test
    void submit_storesJpegAndReturnsMetadata() {
        FlyerSubmissionDto dto = service.submit(JPEG, "  Samstag 18 Uhr  ", "anonymous");

        assertThat(dto.getContentType()).isEqualTo("image/jpeg");
        assertThat(dto.getCaption()).isEqualTo("Samstag 18 Uhr");
        assertThat(dto.getSizeBytes()).isEqualTo(JPEG.length);
        assertThat(dto.getCreatedAt()).isNotNull();
    }

    @Test
    void submit_acceptsPngAndWebp() {
        assertThat(service.submit(PNG, null, null).getContentType()).isEqualTo("image/png");
        assertThat(service.submit(WEBP, null, null).getContentType()).isEqualTo("image/webp");
    }

    @Test
    void submit_ignoresTheClaimedTypeAndRejectsNonImages() {
        assertThatThrownBy(() -> service.submit("MZ\u0000executable".getBytes(), null, null))
            .isInstanceOf(BLException.class)
            .hasMessageContaining("JPEG");
        verify(repository, never()).save(any());
    }

    @Test
    void submit_rejectsEmptyAndOversizedImages() {
        assertThatThrownBy(() -> service.submit(new byte[0], null, null))
            .isInstanceOf(BLException.class);

        byte[] huge = new byte[MAX_BYTES + 1];
        System.arraycopy(JPEG, 0, huge, 0, JPEG.length);
        assertThatThrownBy(() -> service.submit(huge, null, null))
            .isInstanceOf(BLException.class)
            .hasMessageContaining("too large");
    }

    @Test
    void submit_rejectsAnOverlongCaption() {
        String caption = "x".repeat(MAX_CAPTION_LENGTH + 1);
        assertThatThrownBy(() -> service.submit(JPEG, caption, null))
            .isInstanceOf(BLException.class)
            .hasMessageContaining("Caption");
    }

    @Test
    void submit_blankCaptionBecomesNull() {
        assertThat(service.submit(JPEG, "   ", "  ").getCaption()).isNull();
        assertThat(service.submit(JPEG, null, "   ").getSubmittedBy()).isNull();
    }

    @Test
    void getAll_listsOldestFirstWithoutBytes() {
        when(repository.findAllByOrderByCreatedAtAsc()).thenReturn(List.of(
            FlyerSubmissionEntity.builder().id(1L).image(JPEG).contentType("image/jpeg")
                .createdAt(Instant.parse("2026-12-01T10:00:00Z")).build()));

        List<FlyerSubmissionDto> all = service.getAll();

        assertThat(all).singleElement()
            .satisfies(dto -> assertThat(dto.getSizeBytes()).isEqualTo(JPEG.length));
    }

    @Test
    void getImage_returnsBytes_andDeleteRemovesTheRow() {
        when(repository.findById(1L)).thenReturn(Optional.of(FlyerSubmissionEntity.builder()
            .id(1L).image(JPEG).contentType("image/jpeg").createdAt(Instant.now()).build()));
        when(repository.existsById(1L)).thenReturn(true);

        assertThat(service.getImage(1L).bytes()).isEqualTo(JPEG);
        service.delete(1L);
        verify(repository).deleteById(1L);
    }

    @Test
    void getImage_andDelete_failLoudlyForAnUnknownId() {
        when(repository.findById(99L)).thenReturn(Optional.empty());
        when(repository.existsById(99L)).thenReturn(false);

        assertThatThrownBy(() -> service.getImage(99L)).isInstanceOf(BLException.class);
        assertThatThrownBy(() -> service.delete(99L)).isInstanceOf(BLException.class);
        verify(repository, never()).deleteById(any());
    }
}
