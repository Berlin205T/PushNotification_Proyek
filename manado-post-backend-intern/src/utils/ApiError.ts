export class ApiError extends Error {
    public readonly statusCode: number

    constructor(statusCode: number, message: string) {
        super(message)

        this.statusCode = statusCode
        Object.setPrototypeOf(this, new.target.prototype)
    }
}

export class NotFoundError extends ApiError {
    constructor(message: string = 'Resource not found') {
        super(404, message)
    }
}

export class BadRequestError extends ApiError {
    constructor(message: string = 'Bad request') {
        super(400, message)
    }
}

export class UnauthorizedError extends ApiError {
    constructor(message: string = 'Unauthorized') {
        super(401, message)
    }
}

export class ExternalServiceError extends ApiError {
    constructor(message: string = 'External Service Error') {
        super(500, message)
    }
}