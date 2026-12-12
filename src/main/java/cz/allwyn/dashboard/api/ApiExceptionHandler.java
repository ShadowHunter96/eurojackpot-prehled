package cz.allwyn.dashboard.api;

import cz.allwyn.dashboard.dto.ApiModels.ApiError;
import cz.allwyn.dashboard.service.AllwynSyncException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(AllwynSyncException.class)
    public ResponseEntity<ApiError> handleSync(AllwynSyncException exception) {
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new ApiError(exception.getMessage()));
    }

    @ExceptionHandler({IllegalArgumentException.class, MethodArgumentNotValidException.class})
    public ResponseEntity<ApiError> handleBadRequest(Exception exception) {
        String message = exception instanceof IllegalArgumentException
                ? exception.getMessage()
                : "Zadej 5 různých hlavních čísel (1–50) a 2 různá Euro čísla (1–12).";
        return ResponseEntity.badRequest().body(new ApiError(message));
    }
}
