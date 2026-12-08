package com.suhba.services;

import com.suhba.services.dto.FlyerSubmissionDto;

import java.util.List;

public interface FlyerService {

    /** Parks an uploaded poster. The declared content type is ignored: the bytes decide. */
    FlyerSubmissionDto submit(byte[] image, String caption, String submittedBy);

    List<FlyerSubmissionDto> getAll();

    Image getImage(Long id);

    void delete(Long id);

    /** Raw poster, handed to the admin download route and nowhere else. */
    record Image(byte[] bytes, String contentType) { }
}
