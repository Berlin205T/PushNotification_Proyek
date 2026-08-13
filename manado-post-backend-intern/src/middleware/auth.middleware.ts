import { NextFunction, Request, Response } from "express";
import { FirebaseUserPayload } from "../types";
import { UnauthorizedError } from "../utils/ApiError";

export const protect = async (req: Request, res: Response, next: NextFunction) => {
    try {
        let token
        const authHeader = req.headers.authorization

        if (authHeader && authHeader.startsWith('Bearer '))
            token = authHeader.split(' ')[1]

        if (!token)
            throw new UnauthorizedError('Akses ditolak, mana token?')

        if (!req.firebaseAdmin)
            throw new Error("firebaseAdmin blm init di ini request!")

        const decodedToken = await req.firebaseAdmin.auth().verifyIdToken(token)
        req.user = decodedToken as FirebaseUserPayload

        req.log.info({uid: req.user.uid }, '[auth.middleware] user terotentikasi')

        next()
    } catch (err) {
        next(err)
    }
}