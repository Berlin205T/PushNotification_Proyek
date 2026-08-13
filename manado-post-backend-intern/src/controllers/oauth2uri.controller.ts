import { NextFunction, Request, Response } from "express"
import { ExternalServiceError } from "../utils/ApiError"

export const oAuth2Callback = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const error = req.query.error

        if (error) {
            req.log.warn({ error }, '[oAuth2Callback] ada error, kiriman dari Google OAuth2')
            throw new ExternalServiceError(String(error))
        }

        const { state, code } = req.query

        req.log.info({ state }, '[oAuth2Callback] state diterima dari Google OAuth2')
        if (req.globalOAuth2State && state !== req.globalOAuth2State.state) {
            req.log.warn({ receivedState: state, expectedState: req.globalOAuth2State.state }, '[oAuth2Callback] state OAuth2 nda sesuai!')
            //TODO: handle the situation where state doesn't match
        }

        if (!req.oauth2Client) {
            req.log.error({}, '[oAuth2Callback] OAuth2Client nda tersedia di request!')
            throw new Error('OAuth2Client nda tersedia di request')
        }

        const { tokens } = await req.oauth2Client.getToken(String(code))
        req.oauth2Client.setCredentials(tokens)

        req.log.info({ tokens, state, code }, '[oAuth2Callback] berhasil tukar code dengan tokens OAuth2 dari Google')
        res.status(200).json({ message: 'OAuth2 callback berhasil' })
    } catch (err) {
        next(err)
    }
}