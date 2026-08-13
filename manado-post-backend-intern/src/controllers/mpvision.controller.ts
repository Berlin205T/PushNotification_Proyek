import { NextFunction, Request, Response } from "express"

export const getVideosList = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const yt = req.youtubeService
        const log = req.log

        const limit = parseInt(req.query.limit as string ?? '10')
        const offset = parseInt(req.query.offset as string ?? '0')

        if (!yt)
            throw new Error("YouTube Service nda tersedia di request! cek proses init!")

        log.info(
            { limit, offset },
            '[getVideosList] permintaan daftar video'
        )

        const allVideos = await yt.getAllVideos(log)
        const pagedVideos = allVideos.slice(offset, offset + limit)

        // log.debug('[getVideosList] mengirim daftar video ke klien')
        log.info({ limit, offset, count: pagedVideos.length }, '[getVideosList] mengirim daftar video ke klien')

        res.status(200).json({
            meta: {
                total: allVideos.length,
                count: pagedVideos.length,
                offset,
                limit,
            },
            data: pagedVideos
        })
    } catch (err) {
        next(err)
    }
}