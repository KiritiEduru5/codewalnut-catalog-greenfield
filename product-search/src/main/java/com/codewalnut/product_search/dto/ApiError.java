package com.codewalnut.product_search.dto;

public record ApiError(int status,String error,String message) {
}
