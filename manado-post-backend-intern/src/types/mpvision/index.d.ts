export interface MPVisionVideoInfo {
    videoId: string;
    videoTitle: string;
    videoDescription: string;
    videoThumbnails: youtube_v3.Schema$ThumbnailDetails;
    videoDurationStrEncoded: string;
    videoDurationSec: number;
    videoHtmlEmbed: string;
    embeddable?: boolean;
    privacyStatus?: string;
}

export interface YoutubeService {
    getAllVideos(contextualLogger: pino.Logger): Promise<MPVisionVideoInfo[]>;
}