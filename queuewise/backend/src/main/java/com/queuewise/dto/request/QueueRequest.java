package com.queuewise.dto.request;

import com.queuewise.model.Queue.QueueStatus;
import jakarta.validation.constraints.*;
import lombok.Data;

public class QueueRequest {

    @Data
    public static class Create {
        @NotBlank(message = "Queue name is required")
        @Size(max = 200)
        private String name;

        @Size(max = 300)
        private String location;

        @Size(max = 500)
        private String description;

        @Min(value = 1, message = "Must have at least 1 active counter")
        @Max(value = 50)
        private int activeCounters = 1;
    }

    @Data
    public static class Update {
        @Size(max = 200)
        private String name;

        @Size(max = 300)
        private String location;

        @Size(max = 500)
        private String description;

        @Min(1) @Max(50)
        private Integer activeCounters;

        private QueueStatus status;
    }
}
