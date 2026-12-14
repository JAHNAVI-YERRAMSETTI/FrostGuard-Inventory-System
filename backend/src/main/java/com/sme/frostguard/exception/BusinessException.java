package com.sme.frostguard.exception;

/** A rule violation the user can fix (invalid quantity, expired batch, duplicate code ...). Returns HTTP 400. */
public class BusinessException extends RuntimeException {
    public BusinessException(String message) { super(message); }
}
