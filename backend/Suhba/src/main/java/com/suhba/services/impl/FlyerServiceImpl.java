package com.suhba.services.impl;

import com.suhba.exception.BLException;
import com.suhba.persistence.entities.FlyerSubmissionEntity;
import com.suhba.persistence.repositories.FlyerSubmissionRepository;
import com.suhba.services.FlyerService;
import com.suhba.services.dto.FlyerSubmissionDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FlyerServiceImpl implements FlyerService {

    // The app downscales before uploading, so a real poster lands well under this. The cap
    // only exists so a crafted request cannot park megabytes in a database that sits behind
    // a 3-connection pool.
    static final int MAX_BYTES = 3 * 1024 * 1024;
    static final int MAX_CAPTION_LENGTH = 500;
    private static final int MAX_SUBMITTED_BY_LENGTH = 100;

    private static final byte[] JPEG = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF };
    private static final byte[] PNG = { (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A };
    private static final byte[] RIFF = { 'R', 'I', 'F', 'F' };
    private static final byte[] WEBP = { 'W', 'E', 'B', 'P' };

    private final FlyerSubmissionRepository repository;

    @Override
    @Transactional
    public FlyerSubmissionDto submit(byte[] image, String caption, String submittedBy) {
        if (image == null || image.length == 0) {
            throw new BLException("Flyer image is empty");
        }
        if (image.length > MAX_BYTES) {
            throw new BLException("Flyer image is too large");
        }
        if (caption != null && caption.length() > MAX_CAPTION_LENGTH) {
            throw new BLException("Caption is too long");
        }

        FlyerSubmissionEntity saved = repository.save(FlyerSubmissionEntity.builder()
            .image(image)
            // The browser's Content-Type is whatever the client typed; the magic bytes are
            // what the file actually is, and only they decide whether this is an image.
            .contentType(sniff(image))
            .caption(blankToNull(caption))
            .submittedBy(trim(submittedBy, MAX_SUBMITTED_BY_LENGTH))
            .createdAt(Instant.now())
            .build());

        return toDto(saved, image.length);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FlyerSubmissionDto> getAll() {
        return repository.findAllByOrderByCreatedAtAsc().stream()
            .map(entity -> toDto(entity, entity.getImage().length))
            .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Image getImage(Long id) {
        FlyerSubmissionEntity entity = repository.findById(id)
            .orElseThrow(() -> new BLException("Flyer not found: " + id));
        return new Image(entity.getImage(), entity.getContentType());
    }

    @Override
    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new BLException("Flyer not found: " + id);
        }
        repository.deleteById(id);
    }

    private static String sniff(byte[] image) {
        if (startsWith(image, JPEG)) return "image/jpeg";
        if (startsWith(image, PNG)) return "image/png";
        if (startsWith(image, RIFF) && image.length >= 12
                && Arrays.equals(Arrays.copyOfRange(image, 8, 12), WEBP)) {
            return "image/webp";
        }
        throw new BLException("Only JPEG, PNG and WebP images are accepted");
    }

    private static boolean startsWith(byte[] image, byte[] magic) {
        if (image.length < magic.length) return false;
        return Arrays.equals(Arrays.copyOf(image, magic.length), magic);
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }

    private static String trim(String value, int max) {
        String cleaned = blankToNull(value);
        if (cleaned == null) return null;
        return cleaned.length() > max ? cleaned.substring(0, max) : cleaned;
    }

    private static FlyerSubmissionDto toDto(FlyerSubmissionEntity entity, int sizeBytes) {
        return FlyerSubmissionDto.builder()
            .id(entity.getId())
            .contentType(entity.getContentType())
            .caption(entity.getCaption())
            .submittedBy(entity.getSubmittedBy())
            .createdAt(entity.getCreatedAt())
            .sizeBytes(sizeBytes)
            .build();
    }
}
