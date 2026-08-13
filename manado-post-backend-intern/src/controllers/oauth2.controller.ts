import crypto from 'crypto'
import { NextFunction, Request, Response } from "express"
import { config } from "../config"

export const oAuth2Gen = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { secretWord } = req.query

        if (secretWord !== config.simsalabim.secretWord)
            return res.send('mwehehe ;3')

        if (!req.globalOAuth2State)
            throw new Error('[oAuth2Gen] nda bisa ambe/simpan oauth2 state! cek init!')

        req.globalOAuth2State.state = crypto.randomBytes(32).toString('hex')

        if (!req.oauth2Client)
            throw new Error('[oAuth2Gen] nda ada client oauth2 di Request!')

        const authUrl = req.oauth2Client.generateAuthUrl({
            access_type: 'offline',
            scope: ['https://www.googleapis.com/auth/youtube.force-ssl'],
            include_granted_scopes: true,
            state: req.globalOAuth2State.state
        })

        req.log.info('[oAuth2Gen] new auth url generated!')
        res.send(authUrl)
    } catch (err) {
        next(err)
    }
}