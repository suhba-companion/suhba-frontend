package com.suhba.controller;

import com.suhba.controller.rest.FlyerController;
import com.suhba.exception.BLException;
import com.suhba.exception.GlobalExceptionHandler;
import com.suhba.services.FlyerService;
import com.suhba.services.dto.FlyerSubmissionDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;

import static org.mockito.AdditionalMatchers.aryEq;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(FlyerController.class)
@Import(GlobalExceptionHandler.class)
@AutoConfigureMockMvc(addFilters = false)
class FlyerControllerTest {

    private static final byte[] JPEG_BYTES = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x11 };

    @Autowired MockMvc mockMvc;
    @MockBean FlyerService service;
    @MockBean UserDetailsService userDetailsService;

    @Test
    void submit_returns201AndPassesBytesAndCaption() throws Exception {
        when(service.submit(any(), any(), any())).thenReturn(FlyerSubmissionDto.builder()
            .id(7L).contentType("image/jpeg").caption("Samstag 18 Uhr")
            .submittedBy("anonymous").createdAt(Instant.parse("2026-12-06T10:00:00Z"))
            .sizeBytes(JPEG_BYTES.length).build());

        mockMvc.perform(multipart("/api/v1/flyers")
                .file(new MockMultipartFile("photo", "poster.jpg", "image/jpeg", JPEG_BYTES))
                .file(new MockMultipartFile("caption", "", "text/plain", "Samstag 18 Uhr".getBytes())))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").value(7))
            .andExpect(jsonPath("$.contentType").value("image/jpeg"));

        verify(service).submit(aryEq(JPEG_BYTES), eq("Samstag 18 Uhr"), eq("anonymous"));
    }

    @Test
    void submit_worksWithoutCaption() throws Exception {
        when(service.submit(any(), any(), any())).thenReturn(FlyerSubmissionDto.builder()
            .id(8L).contentType("image/jpeg").createdAt(Instant.now()).build());

        mockMvc.perform(multipart("/api/v1/flyers")
                .file(new MockMultipartFile("photo", "poster.jpg", "image/jpeg", JPEG_BYTES)))
            .andExpect(status().isCreated());

        verify(service).submit(aryEq(JPEG_BYTES), isNull(), eq("anonymous"));
    }

    @Test
    void submit_passesUserIdHeaderThrough() throws Exception {
        when(service.submit(any(), any(), any())).thenReturn(FlyerSubmissionDto.builder()
            .id(9L).contentType("image/png").createdAt(Instant.now()).build());

        mockMvc.perform(multipart("/api/v1/flyers")
                .file(new MockMultipartFile("photo", "poster.jpg", "image/jpeg", JPEG_BYTES))
                .header("X-User-Id", "schwester-fatima"))
            .andExpect(status().isCreated());

        verify(service).submit(any(), any(), eq("schwester-fatima"));
    }

    @Test
    void submit_returns400WhenServiceRejectsTheFile() throws Exception {
        when(service.submit(any(), any(), any()))
            .thenThrow(new BLException("Only JPEG, PNG and WebP images are accepted"));

        mockMvc.perform(multipart("/api/v1/flyers")
                .file(new MockMultipartFile("photo", "evil.exe", "image/jpeg", "MZ".getBytes())))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.error").value("Only JPEG, PNG and WebP images are accepted"));
    }
}
