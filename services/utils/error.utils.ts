/**
 * Error Utilities
 * Helper functions for error handling and formatting
 */

import { ApiError } from '../types/api.types';

export class ErrorUtils {
  /**
   * Create a standardized API error object
   */
  static createApiError(error: any): ApiError {
    // Already an ApiError (the response interceptor makes one, then get/put/services wrap it again):
    // keep it, or the HTTP status and the server body are lost.
    if (ErrorUtils.isApiError(error)) return error;
    if (error.response) {
      // Server responded with error status
      return {
        message: error.response.data?.message || error.response.data?.error || 'Server error occurred',
        status: error.response.status,
        code: error.response.data?.code,
        details: error.response.data,
      };
    } else if (error.request) {
      // Request was made but no response received
      return {
        message: 'Network error - please check your connection',
        status: 0,
        code: 'NETWORK_ERROR',
        details: error.request,
      };
    } else {
      // Something else happened
      return {
        message: error.message || 'An unexpected error occurred',
        status: 0,
        code: 'UNKNOWN_ERROR',
        details: error,
      };
    }
  }

  static isApiError(error: any): error is ApiError {
    return !!error && typeof error === 'object' && !(error instanceof Error) && !error.response && !error.request
      && typeof error.status === 'number' && typeof error.message === 'string';
  }

  /**
   * Get user-friendly error message
   */
  static getErrorMessage(error: any): string {
    const apiError = this.createApiError(error);
    
    // Map common error codes to user-friendly messages
    switch (apiError.code) {
      case 'NETWORK_ERROR':
        return 'Please check your internet connection and try again';
      case 'UNAUTHORIZED':
        return 'Your session has expired. Please log in again';
      case 'FORBIDDEN':
        return 'You do not have permission to perform this action';
      case 'NOT_FOUND':
        return 'The requested resource was not found';
      case 'VALIDATION_ERROR':
        return apiError.message;
      case 'SERVER_ERROR':
        return 'Server error occurred. Please try again later';
      case 'ROLE_NOT_ALLOWED':
        return 'Only delivery personnel are allowed to access this application';
      case 'ACCOUNT_NOT_APPROVED':
        return 'Your account is pending approval. Please contact support';
      case 'ACCOUNT_DELETED':
        return 'Your account has been deleted. Please contact support';
      default:
        return apiError.message;
    }
  }

  /**
   * Check if error is a network error
   */
  static isNetworkError(error: any): boolean {
    return !error.response && error.request;
  }

  /**
   * Check if error is a server error (5xx)
   */
  static isServerError(error: any): boolean {
    return error.response && error.response.status >= 500;
  }

  /**
   * Check if error is a client error (4xx)
   */
  static isClientError(error: any): boolean {
    return error.response && error.response.status >= 400 && error.response.status < 500;
  }

  /**
   * Check if error is an authentication error
   */
  static isAuthError(error: any): boolean {
    return error.response && error.response.status === 401;
  }

  /**
   * Check if error is a forbidden error (role-based)
   */
  static isForbiddenError(error: any): boolean {
    return error.response && error.response.status === 403;
  }

  /**
   * Check if error is a validation error
   */
  static isValidationError(error: any): boolean {
    return error.response && error.response.status === 422;
  }

  /**
   * Check if error is related to delivery person role
   */
  static isRoleError(error: any): boolean {
    const message = error.response?.data?.message || error.message || '';
    return message.toLowerCase().includes('delivery') || 
           message.toLowerCase().includes('role') ||
           this.isForbiddenError(error);
  }

  /**
   * Check if error is related to account approval
   */
  static isApprovalError(error: any): boolean {
    const message = error.response?.data?.message || error.message || '';
    return message.toLowerCase().includes('approval') || 
           message.toLowerCase().includes('pending');
  }
}
