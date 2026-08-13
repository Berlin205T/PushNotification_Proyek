import crypto from 'crypto';
import { Database } from "firebase-admin/database";
import fs from 'fs';
import moment from "moment";
import path from 'path';
import pino from "pino";
import { GamesListCache, GamingHubService, GhGameV1, GhLeaderboardRankingsV1, GhLeaderboardV1, GhSeasonalUserStatisticsV1, GhSessionV1, SeasonalDataRepository } from "../types/mparcade";
import MemCache from './memCache';
import createPromiseQueue from './promiseQueue';

export const denseRank = (scoresByPlayerIds: { userId: string, score: number }[]) => {
    const sortedScoresByPlayerIds = scoresByPlayerIds.sort((a, b) => b.score - a.score)
    const ranked = [] as { rank: number, userId: string, score: number }[]
    let rank = 1

    for (let i = 0; i < sortedScoresByPlayerIds.length; i++) {
        const currentPlayerScore = sortedScoresByPlayerIds[i].score
        const prevPlayerScore = sortedScoresByPlayerIds[i - 1]?.score ?? 0

        if (i > 0 && currentPlayerScore < prevPlayerScore)
            rank++

        ranked.push({ rank, userId: sortedScoresByPlayerIds[i].userId, score: sortedScoresByPlayerIds[i].score })
    }

    return ranked
}

export const createFirebaseSeasonalRepository = (rtdb: Database, log: pino.Logger, ghRootPath: string, backupsPath: string): SeasonalDataRepository => {
    const rebuildAllLeaderboards: SeasonalDataRepository['rebuildAllLeaderboards'] = async (gamesList) => {
        const lockRef = rtdb.ref(`${ghRootPath}backendConfig/lock`)

        try {
            const lockTransaction = await lockRef.transaction(currentLock => {
                if (currentLock === null)
                    return { jobStartDate: moment().utc().toISOString() }

                if (moment().utc().diff(moment(currentLock.jobStartDate), 'hours') > 1) {
                    log.warn('[FirebaseSeasonalRepository] overwriting stale lock.')

                    return { jobStartDate: moment().utc().toISOString() }
                }

                return
            })

            if (!lockTransaction.committed) {
                log.info('[FirebaseSeasonalRepository] there\'s an already running rebuild job. exiting')
                return
            }

            const seasonalUserStatistics = await (async () => {
                const seasonalUserStatsRef = rtdb.ref(`${ghRootPath}seasonalUserStatistics`)

                return await seasonalUserStatsRef.once('value').then(snapshot => {
                    if (!snapshot.exists()) {
                        log.warn('[FirebaseSeasonalRepository] Seasonal user statistics not found, returning empty object')
                        return {}
                    }

                    const val = snapshot.val()

                    if (val === null || typeof val !== 'object')
                        throw new Error('Seasonal user statistics is not an object')

                    return val as { [userId: string]: GhSeasonalUserStatisticsV1 }
                }).catch(err => {
                    err.message = `[gamingHubService] [calculateLeaderboards] Error fetching seasonal user statistics: ${err.message}`
                    throw err
                })
            })()

            const totalScorePerGameByPlayerIds = Object.values(seasonalUserStatistics)
                .reduce((finalList, currUsrSeasonalStats) => {
                    const userId = currUsrSeasonalStats.userId
                    const totalScoreByGame = currUsrSeasonalStats.totalScoreByGame ?? {}

                    for (const gameId of Object.keys(totalScoreByGame))
                        finalList[gameId] = finalList[gameId] ?
                            { ...finalList[gameId], [userId]: totalScoreByGame[gameId] } :
                            { [userId]: totalScoreByGame[gameId] }

                    return finalList
                }, {} as { [gameId: string]: { [playerId: string]: number } })

            const rankedScoreByGameId = Object.keys(totalScorePerGameByPlayerIds)
                .reduce((finalList, currGameId) => {
                    finalList[currGameId] = denseRank(Object.keys(totalScorePerGameByPlayerIds[currGameId])
                        .map(userId => ({ userId, score: totalScorePerGameByPlayerIds[currGameId][userId] })))

                    return finalList
                }, {} as { [gameId: string]: { rank: number, userId: string, score: number }[] })

            //take into account games with no user's playing to ensure there's a bucket for any future processed sessions
            //for those games
            for (const gameId of Object.keys(await gamesList.getAll()))
                if (!rankedScoreByGameId[gameId])
                    rankedScoreByGameId[gameId] = []

            const existingLeaderboards = await (async () => {
                const leaderboardsRef = rtdb.ref(`${ghRootPath}leaderboards`)

                return await leaderboardsRef.once('value').then(snapshot => {
                    if (!snapshot.exists())
                        return {} //we don't throw an error because maybe this is the first time leaderboards are being created

                    const val = snapshot.val()

                    if (val === null || typeof val !== 'object')
                        throw new Error('Leaderboards is not an object')

                    return val as { [leaderboardId: string]: GhLeaderboardV1 }
                }).catch(err => {
                    err.message = `[gamingHubService] [calculateLeaderboards] Error fetching existing leaderboards: ${err.message}`
                    throw err
                })
            })()

            const leaderboardsAndRankings = await Promise.all(Object.keys(rankedScoreByGameId).map(async gameId => {
                const existingLeaderboard = Object.values(existingLeaderboards).find(lb => lb.gameId === gameId)
                const leaderboardId = existingLeaderboard?.leaderboardId ?? crypto.randomUUID()
                const leaderboardRankingsId = existingLeaderboard?.leaderboardRankingsId ?? crypto.randomUUID()
                const game = await gamesList.get(gameId)

                const leaderboard: GhLeaderboardV1 = {
                    schemaVersion: 1,
                    active: existingLeaderboard?.active ?? true,
                    leaderboardId,
                    leaderboardRankingsId,
                    gameId,
                    metadata: {
                        resetDate: existingLeaderboard?.metadata?.resetDate ?? moment().utc().add(7, 'days').toISOString(),
                        title: game?.name,
                        subtitle: `Urutan Total Skor Terbanyak yang dikumpul`
                    },
                    createDate: existingLeaderboard?.createDate ?? moment().utc().toISOString(),
                    modifyDate: moment().utc().toISOString()
                }

                const leaderboardRankings: GhLeaderboardRankingsV1 = {
                    schemaVersion: 1,
                    active: existingLeaderboard?.active ?? true,
                    leaderboardRankingsId,
                    leaderboardId,
                    rankings: {
                        top100: [],
                        byUserId: {}
                    },
                    createDate: existingLeaderboard?.createDate ?? moment().utc().toISOString(),
                    modifyDate: moment().utc().toISOString()
                }

                const rankedScores = rankedScoreByGameId[gameId]

                for (const rank of rankedScores) {
                    if (rank.rank <= 100)
                        leaderboardRankings.rankings.top100.push(rank)

                    leaderboardRankings.rankings.byUserId[rank.userId] = rank
                }

                return { leaderboard, leaderboardRankings }
            }))

            //save leaderboards and leaderboards rankings to RTDB in chunks of 5
            for (let i = 0; i < leaderboardsAndRankings.length; i += 5) {
                const chunk = leaderboardsAndRankings.slice(i, i + 5)
                const leaderboardRef = rtdb.ref(`${ghRootPath}leaderboards`)
                const leaderboardRankingsRef = rtdb.ref(`${ghRootPath}leaderboardRankings`)

                const leaderboardPayloads = {} as { [leaderboardId: string]: GhLeaderboardV1 }
                const leaderboardRankingsPayloads = {} as { [leaderboardRankingsId: string]: GhLeaderboardRankingsV1 }

                chunk.forEach(({ leaderboard, leaderboardRankings }) => {
                    leaderboardPayloads[leaderboard.leaderboardId] = leaderboard
                    leaderboardRankingsPayloads[leaderboardRankings.leaderboardRankingsId] = leaderboardRankings
                })

                await leaderboardRef.update(leaderboardPayloads)
                //wait 1 second
                await new Promise(resolve => setTimeout(resolve, 1000))

                await leaderboardRankingsRef.update(leaderboardRankingsPayloads)
                //wait 1 second
                await new Promise(resolve => setTimeout(resolve, 1000))
            }

            log.info(
                {
                    leaderboards: leaderboardsAndRankings.map(leaderboard =>
                        leaderboard.leaderboard.leaderboardId)
                },
                '[FirebaseSeasonalRepository] Leaderboards created/rebuilt'
            )
        } catch (err: unknown) {
            if (err instanceof Error) {
                err.message = `[FirebaseSeasonalRepository] Error rebuilding all leaderboards: ${err.message}`
                throw err
            }

            // If it's not an Error, wrap it so we still provide context and preserve the original as the cause.
            const wrappedError = new Error(`[FirebaseSeasonalRepository] Error rebuilding all leaderboards: ${String(err)}`);
            (wrappedError as Error & { cause?: unknown }).cause = err;

            throw wrappedError
        } finally {
            try {
                await lockRef.remove()
            } catch (err) {
                log.error({ err }, '[FirebaseSeasonalRepository] Error removing lock')
            }

            log.info('[FirebaseSeasonalRepository] Lock removed')
        }
    }

    const archiveAndResetSeason: SeasonalDataRepository['archiveAndResetSeason'] = async () => {
        log.info('[FirebaseSeasonalRepository] Archiving last leaderboards to a JSON file and resetting')
        const leaderboardRef = rtdb.ref(`${ghRootPath}leaderboards`)
        const leaderboardRankingsRef = rtdb.ref(`${ghRootPath}leaderboardRankings`)
        const seasonalUserStatisticsRef = rtdb.ref(`${ghRootPath}seasonalUserStatistics`)
        const archiveFolderPath = path.join(backupsPath, moment().format('YYYYMMDD_HHmmss'))

        try {
            if (!fs.existsSync(archiveFolderPath))
                await fs.promises.mkdir(archiveFolderPath, { recursive: true })
        } catch (err) {
            if (err instanceof Error) {
                err.message = `[FirebaseSeasonalRepository] Error creating archive folder: ${err.message}`
                throw err
            }

            const wrappedError = new Error(`[FirebaseSeasonalRepository] Error creating archive folder: ${String(err)}`);
            (wrappedError as Error & { cause?: unknown }).cause = err;

            throw wrappedError
        }

        try {
            const leaderboards = await leaderboardRef.once('value').then(s => {
                if (!s.exists())
                    throw new Error('Leaderboards not found')

                const val = s.val()

                if (val === null || typeof val !== 'object')
                    throw new Error('Leaderboards is not an object')

                return val as { [leaderboardId: string]: GhLeaderboardV1 }
            }).catch(err => {
                err.message = `[FirebaseSeasonalRepository] Error fetching leaderboards: ${err.message}`
                throw err
            })

            await fs.promises.writeFile(path.join(archiveFolderPath, 'leaderboards.json'), JSON.stringify(leaderboards, null, 2))

            for (const lb of Object.values(leaderboards ?? {})) {
                try {
                    const leaderboardRankings = await leaderboardRankingsRef.child(lb.leaderboardRankingsId).once('value').then(s => {
                        if (!s.exists())
                            throw new Error('Leaderboard rankings not found')

                        const val = s.val()

                        if (val === null || typeof val !== 'object')
                            throw new Error('Leaderboard rankings is not an object')

                        return val as GhLeaderboardRankingsV1
                    }).catch(err => {
                        err.message = `[FirebaseSeasonalRepository] Error fetching leaderboard rankings for ${lb.leaderboardRankingsId}: ${err.message}`
                        throw err
                    })

                    await fs.promises.writeFile(
                        path.join(archiveFolderPath, `leaderboardRankings_${lb.leaderboardRankingsId}.json`),
                        JSON.stringify(leaderboardRankings, null, 2)
                    )
                } catch (err) {
                    log.error({ err }, `[FirebaseSeasonalRepository] Error archiving leaderboard rankings for ${lb.leaderboardRankingsId}`)
                }
            }
        } catch (err) {
            if (err instanceof Error) {
                err.message = `[FirebaseSeasonalRepository] Error archiving last leaderboards and resetting: ${err.message}`
                throw err
            }

            // If it's not an Error, wrap it so we still provide context and preserve the original as the cause.
            const wrappedError = new Error(`[FirebaseSeasonalRepository] Error archiving last leaderboards and resetting: ${String(err)}`);
            (wrappedError as Error & { cause?: unknown }).cause = err;

            throw wrappedError
        }

        try {
            const seasonalUserStatistics = await seasonalUserStatisticsRef.once('value').then(s => {
                if (!s.exists())
                    throw new Error('Seasonal user statistics not found')

                const val = s.val()

                if (val === null || typeof val !== 'object')
                    throw new Error('Seasonal user statistics is not an object')

                return val as { [userId: string]: GhSeasonalUserStatisticsV1 }
            }).catch(err => {
                err.message = `[FirebaseSeasonalRepository] Error fetching seasonal user statistics: ${err.message}`
                throw err
            })

            await fs.promises.writeFile(path.join(archiveFolderPath, 'seasonalUserStatistics.json'), JSON.stringify(seasonalUserStatistics, null, 2))
        } catch (err) {
            if (err instanceof Error) {
                err.message = `[FirebaseSeasonalRepository] Error archiving seasonal user statistics: ${err.message}`
                throw err
            }

            const wrappedError = new Error(`[FirebaseSeasonalRepository] Error archiving seasonal user statistics: ${String(err)}`);
            (wrappedError as Error & { cause?: unknown }).cause = err;

            throw wrappedError
        }

        try {
            await leaderboardRef.set({})
            await leaderboardRankingsRef.set({})
            await seasonalUserStatisticsRef.set({})

            log.info('[FirebaseSeasonalRepository] Last leaderboards and seasonal user statistics archived and reset')
        } catch (err) {
            if (err instanceof Error) {
                err.message = `[FirebaseSeasonalRepository] Error resetting leaderboards and seasonal user statistics: ${err.message}`
                throw err
            }

            const wrappedError = new Error(`[FirebaseSeasonalRepository] Error resetting leaderboards and seasonal user statistics: ${String(err)}`);
            (wrappedError as Error & { cause?: unknown }).cause = err;

            throw wrappedError
        }
    }

    return {
        rebuildAllLeaderboards,
        archiveAndResetSeason,
    }
}

//redis seasonal repository will be added later
//export const createRedisSeasonalRepository = (): SeasonalDataRepository => {
//rebuildAllLeaderboards will act as a data integrity function that will fix any discrepancies between the redis sorted sets and the actual user session or seasonal stats
//archiveAndResetSeason will archive and backup data from rtdb and redis
//}

const gamingHubService = (
    rtdb: Database,
    log: pino.Logger,
    ghRootPath: string,
    seasonalRepo: SeasonalDataRepository,
): GamingHubService => {
    const gamesCache = new MemCache<GhGameV1>()
    const gamesGetListHandler = createPromiseQueue()
    let gamesLastFullFetchUnixTimestamp = 0
    const gamesCacheHandler: GamesListCache = {
        get: async (gameId: string) => {
            if (!gamesCache.has(gameId)) {
                log.info({ gameId }, '[gamingHubService] [gamesCacheHandler] Fetching game from RTDB')
                const gameRef = rtdb.ref(`${ghRootPath}games/${gameId}`)

                // const game = await gameRef.once('value').then(s => {
                //     if (!s.exists())
                //         throw new Error(`Game ${gameId} not found`)

                //     const val = s.val()
                //     if (val === null || typeof val !== 'object')
                //         throw new Error(`Game ${gameId} is not an object`)

                //     return val as GhGameV1
                // }).catch(err => {
                //     err.message = `[gamingHubService] [gamesCacheHandler] Error fetching game ${gameId}: ${err.message}`
                //     throw err
                // })
                const game = await gamesGetListHandler.enqueue<GhGameV1>(() => gameRef.once('value').then(s => {
                    if (!s.exists())
                        throw new Error(`Game ${gameId} not found`)

                    const val = s.val()
                    if (val === null || typeof val !== 'object')
                        throw new Error(`Game ${gameId} is not an object`)

                    return val as GhGameV1
                }), {
                    purpose: `fetch game ${gameId}`, onError: err => {
                        if (!(err instanceof Error)) {
                            const wrappedError = new Error(`[gamingHubService] [gamesCacheHandler] Error fetching game ${gameId}: ${String(err)}`);
                            (wrappedError as Error & { cause?: unknown }).cause = err;
                            throw wrappedError
                        }

                        err.message = `[gamingHubService] [gamesCacheHandler] Error fetching game ${gameId}: ${err.message}`
                        throw err
                    }
                })

                if (game)
                    gamesCache.set(gameId, game)

                return game
            }

            return gamesCache.get(gameId)
        },
        getAll: async () => {
            const fullFetchStillWarm = gamesLastFullFetchUnixTimestamp > 0 && moment.unix(gamesLastFullFetchUnixTimestamp).add(24, 'hour').isAfter(moment())

            if (fullFetchStillWarm) {
                //returns from cache
                return gamesCache.getAll()
            }

            //rebuild cache

            log.info('[gamingHubService] [gamesCacheHandler] Rebuilding games cache from RTDB')
            const gamesRef = rtdb.ref(`${ghRootPath}games/`)

            const games = await gamesGetListHandler.enqueue<{ [gameId: string]: GhGameV1 }>(() => gamesRef.once('value').then(s => {
                if (!s.exists())
                    throw new Error('Games list not found')

                const val = s.val()
                if (val === null || typeof val !== 'object')
                    throw new Error('Games list is not an object')

                return val as { [gameId: string]: GhGameV1 }
            }), {
                purpose: 'rebuild games cache',
                onError: err => {
                    if (!(err instanceof Error)) {
                        const wrappedError = new Error(`[gamingHubService] [gamesCacheHandler] Error rebuilding games cache: ${String(err)}`);
                        (wrappedError as Error & { cause?: unknown }).cause = err;
                        throw wrappedError
                    }

                    err.message = `[gamingHubService] [gamesCacheHandler] Error rebuilding games cache: ${err.message}`
                    throw err
                }
            })

            for (const gameId in games)
                gamesCache.set(gameId, games[gameId])

            gamesLastFullFetchUnixTimestamp = moment().unix()

            return games
        }
    }

    return {
        submitGameSession: async (mpUserId: string, sessionData: GhSessionV1) => {
            log.info({ mpUserId, sessionData }, '[gamingHubService] [submitGameSession] Game session data received')

            try {
                const sessionsPath = `${ghRootPath}sessions/${sessionData.sessionId}`
                const sessionsRef = rtdb.ref(sessionsPath)

                await sessionsRef.set(sessionData)

                const seasonalUserStatisticsPath = `${ghRootPath}seasonalUserStatistics/${mpUserId}`
                const seasonalUserStatisticsRef = rtdb.ref(seasonalUserStatisticsPath)

                const result = await seasonalUserStatisticsRef.transaction(currentData => {
                    if (currentData === null) {
                        //we don't log here as it might be part of an optimistic run
                        // log.warn('[gamingHubService] [submitGameSession] Seasonal user statistics not found, creating new one')

                        return {
                            schemaVersion: 1,
                            active: true,
                            userId: mpUserId,
                            seasonalUserStatisticsId: crypto.randomUUID(),
                            gamesPlayedById: [sessionData.gameId],
                            totalPlaytimeByGame: { [sessionData.gameId]: sessionData.durationSec },
                            highestScoreByGame: {
                                [sessionData.gameId]: sessionData.rounds
                                    .reduce((acc, round) => acc + round.score, 0)
                            },
                            totalScoreByGame: {
                                [sessionData.gameId]: sessionData.rounds
                                    .reduce((acc, round) => acc + round.score, 0)
                            },
                            totalPlaytimeDuration: sessionData.durationSec,
                            totalCumulativeScore: sessionData.rounds
                                .reduce((acc, round) => acc + round.score, 0),
                            createDate: moment().utc().toISOString()
                        } as GhSeasonalUserStatisticsV1
                    }

                    // log.info({ sessionData, mpUserId, currentData }, '[gamingHubService] [submitGameSession] Updating existing seasonal user statistics')

                    const seasonalUserStatistics = currentData as GhSeasonalUserStatisticsV1
                    const sessionScore = sessionData.rounds.reduce((acc, round) => acc + round.score, 0)

                    const gamesPlayedById = seasonalUserStatistics.gamesPlayedById ?? []
                    if (!gamesPlayedById.includes(sessionData.gameId))
                        gamesPlayedById.push(sessionData.gameId)

                    const totalPlaytimeByGame = seasonalUserStatistics.totalPlaytimeByGame ?? {}
                    if (!totalPlaytimeByGame[sessionData.gameId])
                        totalPlaytimeByGame[sessionData.gameId] = 0

                    totalPlaytimeByGame[sessionData.gameId] += sessionData.durationSec

                    const highestScoreByGame = seasonalUserStatistics.highestScoreByGame ?? {}
                    if (!highestScoreByGame[sessionData.gameId])
                        highestScoreByGame[sessionData.gameId] = 0

                    highestScoreByGame[sessionData.gameId] = Math.max(
                        highestScoreByGame[sessionData.gameId],
                        sessionScore
                    )

                    const totalScoreByGame = seasonalUserStatistics.totalScoreByGame ?? {}
                    if (!totalScoreByGame[sessionData.gameId])
                        totalScoreByGame[sessionData.gameId] = 0

                    totalScoreByGame[sessionData.gameId] += sessionScore

                    const totalPlaytimeDuration = seasonalUserStatistics.totalPlaytimeDuration ?? 0
                    const totalCumulativeScore = seasonalUserStatistics.totalCumulativeScore ?? 0

                    const updatedSeasonalUserStatistics: GhSeasonalUserStatisticsV1 = {
                        ...seasonalUserStatistics,
                        gamesPlayedById,
                        totalPlaytimeByGame,
                        highestScoreByGame,
                        totalScoreByGame,
                        totalPlaytimeDuration: totalPlaytimeDuration + sessionData.durationSec,
                        totalCumulativeScore: totalCumulativeScore + sessionScore,
                        modifyDate: moment().utc().toISOString()
                    }

                    return updatedSeasonalUserStatistics
                }).catch(err => {
                    err.message = `[gamingHubService] [submitGameSession] Error updating seasonal user statistics: ${err.message}`
                    log.error({ err }, err.message)
                    throw err
                })

                if (!result.committed) {
                    log.error({ result }, '[gamingHubService] [submitGameSession] Transaction failed')
                    throw new Error('Transaction failed')
                }

                log.info({ result }, '[gamingHubService] [submitGameSession] Seasonal user statistics updated')

                return sessionData
            } catch (err) {
                log.error({ err }, '[gamingHubService] [submitGameSession] Error saving game session data')
                throw err
            }
        },
        triggerLeaderboardRebuild: async () => {
            log.info('[gamingHubService] [triggerLeaderboardRebuild] Triggering leaderboard rebuild')

            try {
                await seasonalRepo.rebuildAllLeaderboards(gamesCacheHandler)
            } catch (err) {
                if (err instanceof Error) {
                    err.message = `[gamingHubService] [triggerLeaderboardRebuild] Error triggering leaderboard rebuild: ${err.message}`
                    throw err
                }

                const wrappedError = new Error(`[gamingHubService] [triggerLeaderboardRebuild] Error triggering leaderboard rebuild: ${String(err)}`);
                (wrappedError as Error & { cause?: unknown }).cause = err;

                throw wrappedError
            }
        },
        triggerSeasonReset: async () => {
            log.info('[gamingHubService] [triggerSeasonReset] Triggering season reset')

            try {
                await seasonalRepo.archiveAndResetSeason()
            } catch (err) {
                if (err instanceof Error) {
                    err.message = `[gamingHubService] [triggerSeasonReset] Error triggering season reset: ${err.message}`
                    throw err
                }

                const wrappedError = new Error(`[gamingHubService] [triggerSeasonReset] Error triggering season reset: ${String(err)}`);
                (wrappedError as Error & { cause?: unknown }).cause = err;

                throw wrappedError
            }
        }
    }
}

const createGamingHubService = (
    rtdbInstance: Database,
    loggerInstance: pino.Logger,
    ghRootPath: string,
    leaderboardsBackupPath: string
) => {
    if (!loggerInstance)
        throw new Error('logger nda ada pas init!')

    if (!rtdbInstance)
        throw new Error('rtdb nda ada pas init!')

    if (!ghRootPath)
        throw new Error('ghRootPath nda ada pas init!')

    try {
        const firebaseRepo = createFirebaseSeasonalRepository(rtdbInstance, loggerInstance, ghRootPath, leaderboardsBackupPath)

        return gamingHubService(rtdbInstance, loggerInstance, ghRootPath, firebaseRepo)
    } catch (err) {
        loggerInstance.error({ err }, '[createGamingHubService] nda dapa beking gaming hub service')
        return null
    }
}

export default createGamingHubService