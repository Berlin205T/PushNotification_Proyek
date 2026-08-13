// @ts-check

/*
DOMAIN SERVICES

All stuff that the inner core uses to do their business, contains business logic that is pure to the core
which means any services written here MUST NOT depend on anything from external world, practically: no
intefaces specified as parameters or return types here
*/

export const NewsDomainService = {
    /**
     * check and deduplicates news, returns the same news entity but without duplicates
     * @param {import("./entities").NewsEntity} news
     * @param {(newsItem: any) => string} getKeyStrategy function to get the key to deduplicate
     */
    deduplicateNews: (news, getKeyStrategy) => {
        if (!news.jsonContent)
            return news

        if (!Array.isArray(news.jsonContent))
            return news

        const seen = new Set()
        const deduped = news.jsonContent.filter((item) => {
            const key = getKeyStrategy(item)
            if (seen.has(key)) return false
            seen.add(key)
            return true
        })

        return { ...news, jsonContent: deduped }
    }
}