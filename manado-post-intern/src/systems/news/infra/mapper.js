// @ts-check

/*
MAPPERS

Used to convert data from one form to another form. Typically from domain <-> dto

This is useful for abstracting the domain and dto shapes so that they can be changed independently

Why we put it on infra folder? Because mapper is not a core business logic, it's just a utility
to convert data from one form to another form.
*/

/** @typedef {import('../core/entities').NewsEntity} NewsEntity */

export const NewsMapper = {
    /**
     * @param {any} jsonContent 
     * @param {string} source 
     * @param {number} fetchUnixtime
     */
    toDomain: (jsonContent, source, fetchUnixtime) => {
        //currently the domain and real remote shape/structure is the same but there's a potential
        //future where they're going to start to drift away and differs, so this ensures we're
        //future-proofing
        /** @type {NewsEntity} */
        const domain = ({ jsonContent, source, fetchUnixtime })

        return domain
    },

    /** @param {NewsEntity} newsEntity */
    toDTO: newsEntity => {
        /** @type {{jsonContent: any, source: string, fetchUnixtime: number}} */
        const dto = {
            jsonContent: newsEntity.jsonContent,
            source: newsEntity.source,
            fetchUnixtime: newsEntity.fetchUnixtime
        }

        return dto
    }
}