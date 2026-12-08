package com.suhba.controller.rest;

import com.suhba.exception.BLException;
import com.suhba.services.FlyerService;
import com.suhba.services.dto.FlyerSubmissionDto;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

/**
 * Takes a photo of a poster and parks it for review. The app offers this instead of the
 * long event form: most people are standing in front of the poster with a phone, and the
 * details are on the paper already.
 *
 * Nothing uploaded here is ever served back to readers. A human reads the poster and
 * writes the seed migration; this endpoint only moves the picture.
 */
@RestController
@RequestMapping("/api/v1/flyers")
@RequiredArgsConstructor
@Tag(name = "Flyers", description = "Poster photos submitted from the app")
public class FlyerController {

    private final FlyerService service;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public FlyerSubmissionDto submit(
            @RequestPart("photo") MultipartFile photo,
            @RequestPart(value = "caption", required = false) String caption,
            @RequestHeader(value = "X-User-Id", defaultValue = "anonymous") String userId) {
        try {
            return service.submit(photo.getBytes(), caption, userId);
        } catch (IOException e) {
            throw new BLException("Flyer image could not be read");
        }
    }
}
