package com.codewalnut.product_search.web;

import com.codewalnut.product_search.dto.ApiError;
import com.codewalnut.product_search.service.InvalidSearchException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@ControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiError> invalid(MethodArgumentTypeMismatchException e){
        return badRequest(e.getName()+"must be valid integer");
    }
    @ExceptionHandler(InvalidSearchException.class)
    public ResponseEntity<ApiError> typeMismatch(InvalidSearchException e){
        return badRequest(e.getMessage());
    }

    private static ResponseEntity<ApiError> badRequest(String message){
       return ResponseEntity.badRequest().body(new ApiError(HttpStatus.BAD_REQUEST.value(),"Bad request",message));
    }
}
