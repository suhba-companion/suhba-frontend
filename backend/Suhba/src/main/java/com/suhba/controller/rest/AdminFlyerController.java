package com.suhba.controller.rest;

import com.suhba.services.FlyerService;
import com.suhba.services.dto.FlyerSubmissionDto;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * The drain side of the flyer queue: scripts/fetch-flyers.sh lists what is parked,
 * downloads each poster into the local flyers/ folder, and deletes the row. There is no
 * admin screen for this on purpose — the posters are read in Claude Code, where the seed
 * migration gets written.
 */
@RestController
@RequestMapping("/api/admin/flyers")
@RequiredArgsConstructor
@Tag(name = "Admin", description = "Admin-only endpoints — require an active admin session")
public class AdminFlyerController {

    private final FlyerService service;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<FlyerSubmissionDto> getAll() {
        return service.getAll();
    }

    @GetMapping("/{id}/image")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<byte[]> getImage(@PathVariable Long id) {
        FlyerService.Image image = service.getImage(id);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(image.contentType()))
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"flyer-" + id + "\"")
            .body(image.bytes());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(org.springframework.http.HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
