import { KeyPair } from "../types/utils/obfuscateData"
import fs from 'fs'

let PemKeys: KeyPair | null = null

const loadPemKeys = async (keyFilePath: string) => {
    if (!PemKeys) {
        try {
            PemKeys = JSON.parse(await fs.promises.readFile(keyFilePath, 'utf8'))
        } catch (err) {
            throw new Error(`Nda bisa muat PEM keys dari ${keyFilePath}: ${err}`)
        }
    }

    return PemKeys
}

export default loadPemKeys