package com.codewalnut.product_search.service;

public class InvalidSearchException extends RuntimeException{
    public InvalidSearchException(String message){
        super(message);
    }
}
