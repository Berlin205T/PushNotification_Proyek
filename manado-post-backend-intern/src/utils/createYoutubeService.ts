import fs from "fs"
import path from "path"
import { youtube_v3 } from "googleapis"
import pino from "pino"
import { MPVisionVideoInfo, YoutubeService } from "../types/mpvision"
import MemCache from "./memCache"

const createYoutubeService = (
    log: pino.Logger,
    memCache: MemCache<string>,
    yt?: youtube_v3.Youtube,
): YoutubeService => {
    try {
        if (!log)
            throw new Error('logger nda ada pas init!')

        // if (!yt)
        //     throw new Error('YouTube API v3 client nda ada pas init!')

        if (!memCache)
            throw new Error('MemCache nda ada pas init!')

        log.info('[createYoutubeService] Membuat layanan YouTube API v3')

        const getAllVideos = async (contextualLogger: pino.Logger) => {
            const log = contextualLogger
            log.debug('[YoutubeService.getAllVideos] Memulai memuat daftar video dari videos_list.txt')

            //FOR MAGANG: list videos is returned from a hardcoded file in videos_list.txt
            //real production server grabs the entire list of videos thru YouTube API V3
            const videosListPath = path.join(process.cwd(), 'videos_list.txt')
            const videosList = JSON.parse(
                await fs.promises.readFile(videosListPath, 'utf8'),
            ) as MPVisionVideoInfo[]

            log.debug('[YoutubeService.getAllVideos] Berhasil memuat daftar video dengan jumlah total: ' + videosList.length)
            return videosList
        }

        log.info('[createYoutubeService] Berhasil membuat layanan YouTube API v3')
        return { getAllVideos }
    } catch (err) {
        if (err instanceof Error) {
            err.message = `[createYoutubeService] Gagal membuat layanan YouTube API v3: ${err.message}`
            throw err
        }

        const wrappedError = new Error(`[createYoutubeService] Gagal membuat layanan YouTube API v3: ${String(err)}`);
        (wrappedError as Error & { cause?: unknown }).cause = err;

        throw wrappedError
    }
}

export default createYoutubeService