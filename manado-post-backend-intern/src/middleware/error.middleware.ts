import { NextFunction, Request, Response } from "express";
import { config } from "../config";
import { ApiError } from "../utils/ApiError";

//we override this eslint rule because error handlers in express.js specifically needs
//the complete (err, req, res, next) arguments as its function parameter, even if we
//don't use the 'next` part of the argument anywhere in the code. this justifies the
//need to override the rule so as to not make it show up as error/warning during 'npm run lint'
//
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
    let statusCode = 500
    let message = 'Terjadi ralat di server'

    if (err instanceof ApiError) {
        statusCode = err.statusCode
        message = err.message
    }

    const errorResp = {
        message,
        ...(config.nodeEnv === 'development' && { stack: err.stack })
    }

    req.log.error(err)

    res.status(statusCode).json(errorResp)
}