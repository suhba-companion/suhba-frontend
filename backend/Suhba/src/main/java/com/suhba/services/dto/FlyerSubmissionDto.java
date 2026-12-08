package com.suhba.services.dto;

import lombok.*;

import java.time.Instant;

/** Metadata of a parked flyer. The bytes are fetched separately, never listed. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FlyerSubmissionDto {

    private Long id;
    private String contentType;
    private String caption;
    private String submittedBy;
    private Instant createdAt;
    private int sizeBytes;
}
