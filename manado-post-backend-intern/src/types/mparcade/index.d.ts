export interface GhGameV1 {
    schemaVersion: number,
    active: boolean,
    gameId: string,
    name: string,
    url: string,
    genre: string,
    assets: {
        banner: string,
        icon: string,
    },
    config?: { [configField: string]: unknown },
    migration?: { [schemaVersion: string]: unknown }
}

export interface GhSessionV1Round {
    roundIdx: number;
    startedAt: string;
    endedAt: string;
    won: boolean;
    score: number;
    events: {
        type: string;
        timestamp: string;
        data: unknown;
    }[],
    rewardsGranted: {
        type: string;
        timestamp: string;
        data: unknown;
    }[]
}

export interface GhSessionV1 {
    schemaVersion: number;
    sessionId: string;
    userId: string;
    gameId: string;
    launchDate: string;
    endDate: string;
    durationSec: number;
    metadata: {
        appVersion: string;
        deviceOs: string;
        deviceModel: string;
        deviceRamGb: number;
        ip: string;
        country: string;
        regionName: string;
        city: string;
    },
    rounds: GhSessionV1Round[],
    migrations?: { [schemaVersion: number]: unknown }
}

export interface GhSeasonalUserStatisticsV1 {
    schemaVersion: number;
    active: boolean;
    userId: string;
    seasonalUserStatisticsId: string;
    gamesPlayedById?: string[];
    totalPlaytimeByGame?: { [gameId: string]: number };
    highestScoreByGame?: { [gameId: string]: number };
    totalScoreByGame?: { [gameId: string]: number };
    totalPlaytimeDuration: number;
    totalCumulativeScore: number;
    createDate: string;
    modifyDate?: string;
    migration?: { [schemaVersion: string]: unknown };
}

export interface LeaderboardMetadata {
    title?: string;
    subtitle?: string;
    eventId?: string;
    resetDate?: string;
}

export interface GhLeaderboardV1 {
    schemaVersion: number;
    active: boolean;
    leaderboardId: string;
    leaderboardRankingsId: string;
    gameId: string;
    metadata?: LeaderboardMetadata;
    createDate: string;
    modifyDate?: string;
    migration?: { [schemaVersion: string]: unknown };
}

export interface GhEventV1 {
    schemaVersion: number;
    active: boolean;
    eventId: string;
    analyticEventName: string;
    analyticEventDescription: string;
    analyticEventType: string;
    description: string;
    type: string;
    metadata?: { type: string } & { [field: string]: object | null | undefined }
    createDate: string;
    modifyDate?: string;
    migration?: { [schemaVersion: string]: unknown };
}

export interface GhUserEventDataV1 {
    schemaVersion: number;
    active: boolean;
    userEventDataId: string;
    eventId: string;
    userId: string;
    eventSpecificData: { type: string } & { [field: string]: object | null | undefined }
    createDate: string;
    modifyDate?: string;
    migration?: { [schemaVersion: string]: unknown }
}

export interface GhLeaderboardRankingsV1 {
    schemaVersion: number;
    active: boolean;
    leaderboardRankingsId: string;
    leaderboardId: string;
    rankings: {
        //top100 will contain the top 100 players only
        top100: { rank: number, userId: string, score: number }[];
        //for the rest of the players, we can lookup their rank and score by userId
        //to avoid expensive processing when looking for a specific player's rank
        byUserId: { [userId: string]: { rank: number, userId: string, score: number } };
    };
    createDate: string;
    modifyDate?: string;
    migration?: { [schemaVersion: string]: unknown };
}

export interface GamingHubService {
    submitGameSession: (mpUserId: string, sessionData: GhSessionV1) => Promise<GhSessionV1>;
    triggerLeaderboardRebuild: () => Promise<void>;
    triggerSeasonReset: () => Promise<void>;
}

export type GamesListCache = {
    get: (gameId: string) => Promise<GhGameV1 | null | undefined>;
    getAll: () => Promise<{ [gameId: string]: GhGameV1 }>;
}

export interface SeasonalDataRepository {
    /**
     * Performs a full, safe recalculation of all leaderboards from the source of truth.
     */
    rebuildAllLeaderboards(gamesCache: GamesListCache): Promise<void>;
    /**
     * Archive all seasonal data (statistics and leaderboards) to filesystem then clears
     * all data from live database to start a new season.
     */
    archiveAndResetSeason(): Promise<void>;
}