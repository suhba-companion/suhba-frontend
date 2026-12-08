package com.suhba.persistence.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * A poster someone uploaded in the app, parked until the flyer script drains it.
 *
 * The bytes live in the database on purpose: the free tier has no file storage, and an
 * extra bucket would be the only part of Suhba that costs money. Rows are short-lived,
 * so the blobs never accumulate.
 */
@Entity
@Table(name = "flyer_submissions")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FlyerSubmissionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Lazy: the admin list reads every row, and without this each one drags its full
    // image across a 3-connection pool just to show a caption.
    @Basic(fetch = FetchType.LAZY)
    @Column(nullable = false)
    private byte[] image;

    @Column(name = "content_type", nullable = false, length = 40)
    private String contentType;

    @Column(length = 500)
    private String caption;

    @Column(name = "submitted_by", length = 100)
    private String submittedBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
