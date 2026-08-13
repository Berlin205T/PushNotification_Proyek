import { NextFunction, Request, Response } from "express"
import { config } from "../config"
import { GhSessionV1 } from "../types/mparcade"

export const submitGameSession = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { sessionData, mpUserId }: { sessionData: GhSessionV1, mpUserId: string } = req.body

        if (!req.gamingHubService)
            throw new Error('gamingHubService nda ada di request!')

        const gamingHubService = req.gamingHubService

        req.log.info({ mpUserId, sessionData }, '[submitGameSession] Game session data received')

        await gamingHubService.submitGameSession(mpUserId, sessionData)

        res.json({ status: 'success', message: 'Game Session received!' })
    } catch (err) {
        next(err)
    }
}

export const adminTriggerLeaderboardsUpdate = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { secretWord } = req.query

        if (secretWord !== config.gemink.secretWord)
            return res.send('mwehehe ;3')

        if (!req.gamingHubService)
            throw new Error('gamingHubService nda ada di request!')

        const gamingHubService = req.gamingHubService

        req.log.info('[adminTriggerLeaderboardUpdate] Triggering leaderboard update')

        await gamingHubService.triggerLeaderboardRebuild()

        res.json({ status: 'success', message: 'Leaderboard update triggered!' })
    } catch (err) {
        next(err)
    }
}

export const adminTriggerBackupAndLeaderboardsSeasonReset = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { secretWord } = req.query

        if (secretWord !== config.gemink.secretWord)
            return res.send('mwehehe ;3')

        if (!req.gamingHubService)
            throw new Error('gamingHubService nda ada di request!')

        const gamingHubService = req.gamingHubService

        req.log.info('[adminTriggerBackupAndResetLeaderboards] Triggering backup and reset leaderboard')

        await gamingHubService.triggerSeasonReset()

        res.json({ status: 'success', message: 'Backup and reset leaderboard triggered!' })
    } catch (err) {
        next(err)
    }
}